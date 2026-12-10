// Extração de mídia do YouTube via InnerTube (a API interna que o próprio site
// e os apps usam), com a biblioteca youtubei.js.
//
// ⚠️ Decisão do produto (26/10/2026): baixar do YouTube contraria os Termos de
// Serviço da plataforma. Foi uma escolha consciente da LZdev, e o código fica
// isolado aqui, em po-token-worker.js e em api/youtube.js para poder ser
// desligado sem tocar no resto (YOUTUBE_DOWNLOAD=off na Vercel).
//
// Como funciona:
//  - os links do googlevideo vêm amarrados ao IP de quem os pediu, então o
//    arquivo passa por api/youtube.js em streaming;
//  - os formatos separados (vídeo HD, áudio) exigem um PO token, senão o
//    YouTube corta depois de ~1 minuto de mídia — o token vem do worker;
//  - juntar vídeo + áudio e converter para MP3 acontece no NAVEGADOR
//    (ffmpeg.wasm, src/lib/ffmpeg.js): zero CPU de servidor.

import { Worker } from "node:worker_threads";

import { Innertube, Platform } from "youtubei.js";

import { ErroHttp } from "./http.js";

// A youtubei.js precisa executar um trecho do player do YouTube para decifrar
// as assinaturas dos links. É código do próprio YouTube, rodado no servidor.
Platform.shim.eval = async (data, env) => {
  const props = [];
  if (env.n) props.push(`n: exportedVars.nFunction(${JSON.stringify(env.n)})`);
  if (env.sig) props.push(`sig: exportedVars.sigFunction(${JSON.stringify(env.sig)})`);
  return new Function(`${data.output}\nreturn { ${props.join(", ")} }`)();
};

// Clientes do InnerTube, na ordem de tentativa. [nome, precisa de PO token]
// Dezembro de 2026: o iOS entrega link para TODOS os formatos separados (144p a
// 4K e o áudio) sem token, e o arquivo baixa até o fim; TV_SIMPLY e YTMUSIC
// também, em parte dos vídeos. Os clientes web (MWEB/WEB) só liberam os
// formatos separados com o PO token — ficam por último, e o token só é gerado
// se chegar neles (gerar leva segundos e às vezes falha).
const CLIENTES = [
  ["IOS", false],
  ["TV_SIMPLY", false],
  ["YTMUSIC", false],
  ["MWEB", true],
  ["WEB", true],
];

// Áudio que acompanha o vídeo na junção: AAC no MP4, Opus no WebM.
const AUDIO_MP4 = 140;
const AUDIO_WEBM = 251;
// Único formato com vídeo + áudio no mesmo arquivo: toca e baixa direto.
const PROGRESSIVO_360 = 18;

// Teto do que o navegador consegue juntar/converter: o ffmpeg.wasm guarda as
// entradas e a saída na memória (WebAssembly de 32 bits, ~2 GB no total).
export const LIMITE_PROCESSAMENTO = 700 * 1024 * 1024;

export const downloadAtivo = () => process.env.YOUTUBE_DOWNLOAD !== "off";

/** Limite de duração para download, em segundos (padrão: 2 horas). */
export function duracaoMaxima() {
  const minutos = Number(process.env.YOUTUBE_MAX_MINUTOS);
  return (Number.isFinite(minutos) && minutos > 0 ? minutos : 120) * 60;
}

// ─── Sessão InnerTube ────────────────────────────────────────────────────────
// Uma por instância. Com o Fluid Compute a instância atende vários pedidos
// seguidos, então o player do YouTube não é baixado a cada clique.
let sessao = null;
// Troca de sessão quando o YouTube marca o visitante como robô (ver obterInfo).
const TROCA_MINIMA_MS = 60 * 1000;
let ultimaTroca = 0;
function obterSessao() {
  sessao ??= Innertube.create({ retrieve_player: true, generate_session_locally: true }).catch((erro) => {
    sessao = null;
    throw erro;
  });
  return sessao;
}

// ─── PO token ────────────────────────────────────────────────────────────────
// Um worker por instância, recriado quando o token de integridade vence ou o
// worker morre. Se o BotGuard falhar, seguimos sem token: o MP4 360p continua
// funcionando, e os formatos separados podem falhar no meio.
let gerador = null;

function iniciarGerador() {
  const worker = new Worker(new URL("./po-token-worker.js", import.meta.url));
  worker.unref();
  const pendentes = new Map();
  let contador = 0;
  let validoAte = 0;

  const pronto = new Promise((ok, falha) => {
    const tempo = setTimeout(() => falha(new Error("po token: tempo esgotado")), 10000); // hoje quase sempre falha (o BotGuard pede canvas): não pode segurar a busca
    worker.on("message", (msg) => {
      if (msg.pronto) {
        clearTimeout(tempo);
        // Renova com 10 min de folga antes de o token de integridade vencer.
        validoAte = Date.now() + (Number(msg.validade) || 3600) * 1000 - 10 * 60 * 1000;
        ok();
      } else if (msg.falhou) {
        clearTimeout(tempo);
        falha(new Error(`po token: ${msg.falhou}`));
      } else {
        pendentes.get(msg.n)?.(msg);
        pendentes.delete(msg.n);
      }
    });
    worker.on("error", (erro) => {
      clearTimeout(tempo);
      falha(erro);
    });
  });

  return {
    pronto,
    vencido: () => Date.now() > validoAte,
    encerrar: () => worker.terminate(),
    async gerar(id) {
      await pronto;
      const n = ++contador;
      const resposta = await new Promise((ok) => {
        pendentes.set(n, ok);
        worker.postMessage({ n, id });
      });
      if (!resposta.token) throw new Error(`po token: ${resposta.erro}`);
      return resposta.token;
    },
  };
}

/** PO token do vídeo (ligado ao ID), ou null se o BotGuard falhar. */
export async function obterPoToken(id) {
  try {
    if (!gerador || gerador.vencido()) {
      gerador?.encerrar();
      gerador = iniciarGerador();
    }
    return await gerador.gerar(id);
  } catch (erro) {
    console.error(erro?.message ?? erro);
    gerador?.encerrar();
    gerador = null;
    return null;
  }
}

// ─── Informações e formatos ──────────────────────────────────────────────────
const todosFormatos = (info) => [...(info.streaming_data?.formats ?? []), ...(info.streaming_data?.adaptive_formats ?? [])];

// Modo SABR: formatos listados sem link nenhum. Não servem para baixar.
const temLink = (f) => Boolean(f && (f.url || f.signature_cipher || f.cipher));

/**
 * O formato de um itag. O mesmo itag de áudio pode vir repetido (faixa
 * dublada, faixa com volume normalizado "DRC"): vale a faixa original.
 */
export function formatoDoItag(formatos, itag) {
  const nota = (f) => (temLink(f) ? 0 : 8) + (f.is_drc ? 4 : 0) + (f.is_dubbed || f.is_auto_dubbed ? 2 : 0) + (f.audio_track && !f.audio_track.audio_is_default ? 1 : 0);
  return formatos.filter((f) => f.itag === itag).sort((a, b) => nota(a) - nota(b))[0];
}

// ─── O link baixa até o fim? ─────────────────────────────────────────────────
// De IP de datacenter (Vercel, dezembro de 2026) o YouTube dá link para tudo,
// mas nos formatos separados só entrega o primeiro ~1 MB: depois disso, 403.
// De IP residencial o mesmo link baixa inteiro. Então, antes de usar um
// cliente, um pedido de 1 byte além desse ponto diz se o arquivo vem todo.
const PONTO_DE_CORTE = 2 * 1024 * 1024;
const VEREDITO_MS = 10 * 60 * 1000;
const vereditos = new Map();

async function baixaInteiro(yt, formato, token, chave) {
  const guardado = vereditos.get(chave);
  if (guardado && guardado.expira > Date.now()) return guardado.ok;
  let ok;
  try {
    let url = await formato.decipher(yt.session.player);
    if (token) url += `&pot=${encodeURIComponent(token)}`;
    const tamanho = Number(formato.content_length);
    const ponto = tamanho ? Math.min(PONTO_DE_CORTE, tamanho - 1) : PONTO_DE_CORTE;
    const resposta = await fetch(url, { headers: { Range: `bytes=${ponto}-${ponto}` }, signal: AbortSignal.timeout(8000) });
    await resposta.body?.cancel();
    // 416: o arquivo é menor que o ponto testado (sem tamanho nos metadados).
    ok = resposta.status === 206 || resposta.status === 416;
  } catch {
    // Falha de rede não prova corte: segue com o cliente.
    return true;
  }
  if (vereditos.size > 500) vereditos.clear();
  vereditos.set(chave, { ok, expira: Date.now() + VEREDITO_MS });
  return ok;
}

/**
 * Informações de reprodução, tentando cada cliente até um responder com link
 * para os formatos pedidos (`itags`, padrão: o MP4 360p) — link que baixa o
 * arquivo inteiro. Devolve { yt, info, token } ou lança ErroHttp.
 *
 * Se TODOS os clientes ouvirem "confirme que não é um robô", a marca pode ser
 * da sessão (o visitante que a instância criou e reaproveita), não do IP: na
 * Vercel, em dezembro de 2026, uma instância ficou bloqueada enquanto outra,
 * na mesma região e no mesmo minuto, passava. Então a sessão é trocada e o
 * pedido tentado de novo — no máximo uma troca por minuto por instância.
 */
export async function obterInfo(id, itags = [PROGRESSIVO_360], podeTrocarSessao = true) {
  const yt = await obterSessao();
  let token;
  let motivo = "nao-encontrado";
  let algumPassou = false;
  let pediuRobo = false;
  for (const [client, usaToken] of CLIENTES) {
    if (usaToken && token === undefined) token = await obterPoToken(id);
    const comToken = Boolean(usaToken && token);
    try {
      const info = await yt.getBasicInfo(id, { client, ...(comToken ? { po_token: token } : {}) });
      const status = info.playability_status?.status;
      if (status === "OK") algumPassou = true;
      if (/not a bot|não é um robô/i.test(info.playability_status?.reason ?? "")) pediuRobo = true;
      const formatos = todosFormatos(info);
      const escolhidos = itags.map((itag) => formatoDoItag(formatos, itag));
      if (status === "OK" && escolhidos.every(temLink)) {
        const chave = (f) => `${client}|${comToken}|${id}|${f.itag}`;
        const inteiros = await Promise.all(escolhidos.map((f) => baixaInteiro(yt, f, comToken ? token : null, chave(f))));
        if (inteiros.every(Boolean)) return { yt, info, token: comToken ? token : null };
        console.error(`youtube ${id} ${client}${comToken ? "+token" : ""}: link cortado depois do início`);
        motivo = "youtube-bloqueado";
        continue;
      }
      // LOGIN_REQUIRED: restrição de idade, vídeo privado ou o YouTube pedindo
      // "confirme que não é um robô" ao IP do servidor.
      console.error(`youtube ${id} ${client}${comToken ? "+token" : ""}: ${status} ${info.playability_status?.reason ?? ""}`);
      if (status === "OK") motivo = "indisponivel-youtube";
      else if (status === "LOGIN_REQUIRED") motivo = "youtube-bloqueado";
      else if (status === "UNPLAYABLE" || status === "LIVE_STREAM_OFFLINE") motivo = "indisponivel-youtube";
    } catch (erro) {
      console.error(`youtube ${id} ${client}: erro ${erro?.message ?? erro}`);
      if (!/unavailable/i.test(erro?.message ?? "")) motivo = "youtube-bloqueado";
    }
  }
  if (pediuRobo && !algumPassou && podeTrocarSessao && Date.now() - ultimaTroca > TROCA_MINIMA_MS) {
    console.error(`youtube ${id}: todos pediram "não é um robô"; trocando a sessão`);
    ultimaTroca = Date.now();
    sessao = null;
    return obterInfo(id, itags, false);
  }
  throw new ErroHttp(422, motivo);
}

/**
 * Informações para montar a tabela: exige o áudio separado baixando inteiro
 * (sinal de que os formatos separados — HD, MP3 — servem); se não sair, aceita
 * só o MP4 360p progressivo, com `soProgressivo` — os outros links que vierem
 * junto são cortados e não entram na tabela.
 */
export async function obterInfoParaOpcoes(id) {
  try {
    return await obterInfo(id, [AUDIO_MP4]);
  } catch {
    return { ...(await obterInfo(id)), soProgressivo: true };
  }
}

/** "video/mp4; codecs=..." → { mime, extensao, codec }. */
export function descreverMime(mimeType = "") {
  const [mime] = mimeType.split(";");
  const codec = /codecs="([^".,]+)/.exec(mimeType)?.[1] ?? "";
  const audio = mime.startsWith("audio/");
  const extensao = mime.endsWith("/mp4") ? (audio ? "m4a" : "mp4") : mime.endsWith("/webm") ? "webm" : null;
  return { mime: mime.trim(), extensao, codec };
}

const tamanhoDe = (f, duracao) =>
  Number(f?.content_length) || (f?.bitrate && duracao ? Math.round((f.bitrate / 8) * duracao) : 0);

const urlProxy = (id, itag) => `/api/youtube?v=${id}&itag=${itag}`;

const NOMES_CODEC = { avc1: "H.264", vp9: "VP9", av01: "AV1" };

// O "p" da qualidade é o lado MENOR da imagem: num Short (vertical) 360x640 é
// 360p, não 640p.
const qualidadeDe = (f) => Math.min(f.width || f.height, f.height);

/**
 * Opções de download do vídeo, prontas para a tabela da interface:
 *  - vídeo 360p: o MP4 progressivo, direto;
 *  - demais alturas: vídeo separado + áudio, juntados no navegador. Até 1080p
 *    em MP4/H.264 (toca em qualquer lugar); acima disso só existe VP9, em WebM;
 *  - áudio: MP3 (convertido no navegador a partir do Opus), M4A e WebM diretos.
 * Opções que passariam do limite de memória do navegador saem marcadas.
 * Com `soProgressivo` (os formatos separados não baixam inteiros), fica só o
 * 360p, e o MP3 sai do áudio dele.
 */
export function opcoesDeDownload(id, info, { soProgressivo = false } = {}) {
  const formatos = todosFormatos(info).filter((f) => temLink(f) && (!soProgressivo || f.itag === PROGRESSIVO_360));
  const duracao = info.basic_info?.duration ?? 0;
  const porItag = (itag) => formatoDoItag(formatos, itag);
  const audioMp4 = porItag(AUDIO_MP4);
  const audioWebm = porItag(AUDIO_WEBM);
  const progressivo = porItag(PROGRESSIVO_360);
  const opcoes = [];

  // Melhor vídeo por qualidade: H.264 até 1080p; VP9 acima. Mais fps ganha.
  const somenteVideo = formatos.filter((f) => f.has_video && !f.has_audio && f.height);
  const alturas = [...new Set(somenteVideo.map(qualidadeDe))].sort((a, b) => b - a);
  for (const altura of alturas) {
    if (altura === 360 && progressivo) continue; // coberto pelo progressivo
    const daAltura = somenteVideo.filter((f) => qualidadeDe(f) === altura).map((f) => ({ f, ...descreverMime(f.mime_type) }));
    const melhor = (codec) => daAltura.filter((x) => x.codec === codec).sort((a, b) => (b.f.fps ?? 0) - (a.f.fps ?? 0))[0];
    const escolhido = altura <= 1080 ? melhor("avc1") : (audioWebm && melhor("vp9")) || (audioMp4 && melhor("av01")) || melhor("vp9");
    const audio = escolhido?.extensao === "mp4" ? audioMp4 : audioWebm;
    if (!escolhido || !audio) continue;

    const tamanho = tamanhoDe(escolhido.f, duracao) + tamanhoDe(audio, duracao);
    opcoes.push({
      id: `v${escolhido.f.itag}`,
      tipo: "video",
      extensao: escolhido.extensao,
      rotulo: escolhido.f.quality_label ?? `${altura}p`,
      detalhe: `${escolhido.extensao.toUpperCase()} · ${NOMES_CODEC[escolhido.codec] ?? escolhido.codec}`,
      altura,
      tamanho,
      tamanhoEstimado: !Number(escolhido.f.content_length),
      processo: { acao: "juntar", video: urlProxy(id, escolhido.f.itag), audio: urlProxy(id, audio.itag) },
      ...(tamanho > LIMITE_PROCESSAMENTO ? { indisponivel: "grande-demais" } : {}),
    });
  }

  if (progressivo) {
    opcoes.push({
      id: `v${PROGRESSIVO_360}`,
      tipo: "video",
      extensao: "mp4",
      rotulo: "360p",
      detalhe: "MP4 · H.264",
      altura: 360,
      tamanho: tamanhoDe(progressivo, duracao),
      tamanhoEstimado: true,
      url: urlProxy(id, PROGRESSIVO_360),
    });
  }
  opcoes.sort((a, b) => b.altura - a.altura);
  // Recomendado: a melhor em MP4/H.264 (toca em qualquer aparelho)
  const recomendada = opcoes.find((o) => o.altura <= 1080 && !o.indisponivel);
  if (recomendada) recomendada.recomendado = true;

  // Sem áudio separado, o MP3 sai do 360p (o ffmpeg descarta a imagem).
  if (audioWebm || audioMp4 || progressivo) {
    const fonte = audioWebm ?? audioMp4 ?? progressivo;
    opcoes.push({
      id: "mp3",
      tipo: "audio",
      extensao: "mp3",
      rotulo: "MP3 · 192 kbps",
      detalhe: "Toca em qualquer aparelho",
      recomendado: true,
      // MP3 a 192 kbps: o tamanho sai da duração, não do arquivo de origem.
      tamanho: duracao ? Math.round((192000 / 8) * duracao) : null,
      tamanhoEstimado: true,
      processo: { acao: "mp3", audio: urlProxy(id, fonte.itag) },
      ...(tamanhoDe(fonte, duracao) > LIMITE_PROCESSAMENTO ? { indisponivel: "grande-demais" } : {}),
    });
  }
  for (const [audio, extensao, rotulo, detalhe] of [
    [audioMp4, "m4a", "M4A · 128 kbps", "AAC"],
    [audioWebm, "webm", "WebM · 160 kbps", "Opus"],
  ]) {
    if (!audio) continue;
    opcoes.push({
      id: `a${audio.itag}`,
      tipo: "audio",
      extensao,
      rotulo,
      detalhe,
      tamanho: tamanhoDe(audio, duracao),
      tamanhoEstimado: !Number(audio.content_length),
      url: urlProxy(id, audio.itag),
    });
  }
  return opcoes;
}

/**
 * Link direto (decifrado, com PO token), tipo e tamanho exato de um formato.
 * O tamanho do MP4 360p não vem nos metadados — sai do Content-Range de um
 * pedido de 1 byte.
 */
export async function resolverArquivo(id, itag) {
  const { yt, info, token } = await obterInfo(id, [itag]);
  const formato = formatoDoItag(todosFormatos(info), itag);
  const { mime, extensao } = descreverMime(formato.mime_type);
  if (!extensao) throw new ErroHttp(404, "formato-indisponivel");

  let url = await formato.decipher(yt.session.player);
  if (token) url += `&pot=${encodeURIComponent(token)}`;

  let tamanho = Number(formato.content_length);
  if (!tamanho) {
    const sonda = await fetch(url, { headers: { Range: "bytes=0-0" }, signal: AbortSignal.timeout(8000) });
    tamanho = Number(sonda.headers.get("content-range")?.split("/")[1]);
    await sonda.body?.cancel();
  }
  if (!tamanho) throw new ErroHttp(502, "indisponivel");

  return {
    url,
    tamanho,
    mime,
    extensao,
    titulo: info.basic_info?.title ?? id,
    duracao: info.basic_info?.duration ?? null,
  };
}
