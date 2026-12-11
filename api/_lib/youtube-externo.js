// YouTube por um serviço externo (plano B), quando o YouTube bloqueia o nosso
// servidor.
//
// Dezembro de 2026: na Vercel, a produção sai com IP da AWS e o YouTube pede
// "confirme que não é um robô" em quase todo vídeo; quando passa, os formatos
// separados (HD) cortam depois do primeiro ~1 MB. Este plano B usa a
// "YouTube Info & Download API" do RapidAPI (por trás, o savenow.to):
//  - o serviço prepara o arquivo pronto (MP4 com áudio, ou MP3/M4A) e devolve
//    um link que abre de qualquer IP, como anexo;
//  - o navegador salva direto desse link: nenhum byte passa pela Vercel;
//  - cada preparo gasta unidades da cota (4 por arquivo; o plano grátis dá
//    500 por dia). Consultar o progresso é de graça.
//
// A chave fica só no servidor (variável RAPIDAPI_KEY). Sem ela, o plano B
// fica desligado e nada muda.

import { ErroHttp } from "./http.js";

const HOST = "youtube-info-download-api.p.rapidapi.com";
const PROGRESSO = "https://p.savenow.to/api/progress";
const TEMPO_LIMITE_MS = 15000;

export const externoAtivo = () => Boolean(process.env.RAPIDAPI_KEY) && process.env.YOUTUBE_EXTERNO !== "off";

// Formatos que o serviço aceita e que oferecemos. Num vídeo sem a qualidade
// pedida, ele entrega a melhor que existir (1080p de um vídeo 240p → 240p).
// (Lista, não objeto: chaves numéricas num objeto saem em ordem crescente.)
// `taxa`: bits por segundo do arquivo que o serviço entrega, para estimar o
// tamanho pela duração — medido nos arquivos reais (dez/2026): MP3 a 320 kbps,
// 480p ~0,8 Mbps e 1080p ~3,3 Mbps com o áudio; 720p e 360p interpolados.
const FORMATOS = [
  ["1080", { tipo: "video", extensao: "mp4", rotulo: "Até 1080p", altura: 1080, taxa: 3_200_000 }],
  ["720", { tipo: "video", extensao: "mp4", rotulo: "Até 720p", altura: 720, taxa: 1_700_000 }],
  ["480", { tipo: "video", extensao: "mp4", rotulo: "Até 480p", altura: 480, taxa: 850_000 }],
  ["360", { tipo: "video", extensao: "mp4", rotulo: "360p", altura: 360, taxa: 600_000 }],
  ["mp3", { tipo: "audio", extensao: "mp3", rotulo: "MP3 · 320 kbps", taxa: 320_000 }],
  ["m4a", { tipo: "audio", extensao: "m4a", rotulo: "M4A", taxa: 130_000 }],
];
const VALIDOS = new Set(FORMATOS.map(([formato]) => formato));

export const formatoExternoValido = (formato) => VALIDOS.has(formato);

/**
 * Linhas da tabela preparadas pelo serviço externo. `acima` deixa só os vídeos
 * acima dessa altura (quando o 360p e o MP3 já saem pelo caminho direto).
 * Com a `duracao` (segundos), cada linha leva o tamanho estimado.
 */
export function opcoesExternas(id, { acima = 0, audio = true, duracao = null } = {}) {
  return FORMATOS.filter(([, f]) => (f.tipo === "video" ? f.altura > acima : audio))
    .map(([formato, f]) => ({
      id: `x${formato}`,
      tipo: f.tipo,
      extensao: f.extensao,
      rotulo: f.rotulo,
      detalhe: f.tipo === "video" ? "MP4 com áudio · preparado por um serviço parceiro" : "Preparado por um serviço parceiro",
      ...(f.altura ? { altura: f.altura } : {}),
      tamanho: duracao ? Math.round((f.taxa / 8) * duracao) : null,
      tamanhoEstimado: true,
      externo: true,
      processo: { acao: "externo", v: id, formato },
    }));
}

/**
 * "4:13" ou "1:02:03" → segundos; null se não der para ler. Às vezes (vídeo
 * com `apiIssue` do lado deles) a duração já vem em segundos, como número.
 */
export function lerDuracao(texto) {
  if (typeof texto === "number") return Number.isFinite(texto) && texto > 0 ? Math.round(texto) : null;
  if (typeof texto !== "string" || !/^\d+(:\d{1,2}){1,2}$/.test(texto.trim())) return null;
  const s = texto.trim().split(":").reduce((total, parte) => total * 60 + Number(parte), 0);
  return s > 0 ? s : null;
}

/**
 * Duração do vídeo (segundos) pela consulta de informações do serviço — que
 * não gasta cota. Serve para estimar os tamanhos e recusar vídeos longos
 * demais antes do clique. null se não vier (nunca lança).
 */
export async function duracaoExterna(id) {
  try {
    const resposta = await fetch(`https://${HOST}/ajax/api.php?function=i&u=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, {
      headers: { "x-rapidapi-key": process.env.RAPIDAPI_KEY, "x-rapidapi-host": HOST },
      signal: AbortSignal.timeout(8000),
    });
    if (!resposta.ok) return null;
    const dados = await resposta.json();
    return lerDuracao(dados?.duration);
  } catch {
    return null;
  }
}

const TAREFA = /^[A-Za-z0-9_-]{6,80}$/;
const LINK_FINAL = /^https:\/\/[a-z0-9-]+\.savenow\.to\//;

/** Pede ao serviço que prepare o arquivo. Devolve o id da tarefa. */
export async function iniciarExterno(id, formato) {
  const url = `https://${HOST}/ajax/download.php?format=${encodeURIComponent(formato)}&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
  let resposta;
  try {
    resposta = await fetch(url, {
      headers: { "x-rapidapi-key": process.env.RAPIDAPI_KEY, "x-rapidapi-host": HOST },
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    throw new ErroHttp(502, "indisponivel");
  }
  // 429: cota do dia (ou do mês) esgotada no RapidAPI.
  if (resposta.status === 429) throw new ErroHttp(429, "cota-externa");
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados?.success || !dados.progress_url) {
    console.error(`youtube externo ${id} ${formato}: ${resposta.status} ${JSON.stringify(dados)?.slice(0, 200)}`);
    throw new ErroHttp(502, "indisponivel");
  }
  const tarefa = new URL(dados.progress_url).searchParams.get("id");
  if (!TAREFA.test(tarefa ?? "")) throw new ErroHttp(502, "indisponivel");
  return tarefa;
}

/**
 * Progresso de uma tarefa: { progresso: 0..1, url } — `url` só quando o
 * arquivo está pronto. Não gasta cota.
 */
export async function progressoExterno(tarefa) {
  if (!TAREFA.test(tarefa ?? "")) throw new ErroHttp(400, "parametros");
  let dados;
  try {
    const resposta = await fetch(`${PROGRESSO}?id=${encodeURIComponent(tarefa)}&src=rapidapi`, { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
    dados = await resposta.json();
  } catch {
    throw new ErroHttp(502, "indisponivel");
  }
  const url = typeof dados?.download_url === "string" && LINK_FINAL.test(dados.download_url) ? dados.download_url : null;
  if (url) return { progresso: 1, url };
  // Tarefa que morreu do lado deles. ("not found" logo depois de iniciar pode
  // ser só atraso do registro: o navegador desiste sozinho pelo tempo.)
  if (/error|fail/i.test(dados?.text ?? "")) throw new ErroHttp(502, "falhou");
  const n = Number(dados?.progress);
  return { progresso: Number.isFinite(n) ? Math.min(Math.max(n / 1000, 0), 0.99) : 0, url: null };
}

// ─── Limite por pessoa ───────────────────────────────────────────────────────
// A cota é de todo mundo: ninguém sozinho deve conseguir gastá-la. Contagem
// por instância (sem banco), suficiente para segurar abuso casual.
const POR_HORA = 12;
const pedidos = new Map();

export function registrarPedido(ip) {
  const agora = Date.now();
  const recentes = (pedidos.get(ip) ?? []).filter((t) => agora - t < 60 * 60 * 1000);
  if (recentes.length >= POR_HORA) throw new ErroHttp(429, "limite-pessoa");
  recentes.push(agora);
  if (pedidos.size > 5000) pedidos.clear();
  pedidos.set(ip, recentes);
}
