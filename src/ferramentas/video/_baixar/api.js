/**
 * Cliente de /api/midia e textos de erro/indisponibilidade do downloader.
 */
import { baixarUrl, executarFfmpeg } from '../../../motores/ffmpeg'
import { m, t } from '../../../i18n/index.js'

export const PLATAFORMAS = [
  {
    id: 'youtube',
    nome: 'YouTube',
    placeholder: m('Cole o link do YouTube (vídeo ou Shorts)'),
    hosts: ['youtube.com', 'youtu.be', 'music.youtube.com', 'youtube-nocookie.com'],
  },
  {
    id: 'tiktok',
    nome: 'TikTok',
    placeholder: m('Cole o link do TikTok'),
    hosts: ['tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'],
  },
]

/** Plataforma do link colado (pelo host), ou null. */
export function detectarPlataforma(texto) {
  try {
    const host = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`).hostname.replace(/^(www|m|mobile)\./, '')
    return PLATAFORMAS.find((p) => p.hosts.includes(host)) ?? null
  } catch {
    return null
  }
}

const ERROS = {
  'url-ausente': m('Cole um link para começar.'),
  'url-invalida': m('Esse texto não parece um link válido. Confira se copiou o endereço inteiro.'),
  'url-interna': m('Links de rede local ou de endereços internos não são aceitos.'),
  'fonte-nao-suportada': m('Esse link não é do YouTube nem do TikTok, as plataformas suportadas por enquanto.'),
  'fonte-planejada': m('Essa plataforma ainda não é suportada.'),
  'link-sem-video': m('Reconhecemos a plataforma, mas o link não aponta para um vídeo. Copie o link do vídeo (Compartilhar → Copiar link).'),
  'nao-encontrado': m('Não encontramos esse conteúdo. Ele pode ter sido removido ou o link está incompleto.'),
  privado: m('Esse conteúdo é privado ou o autor não permite exibição fora da plataforma.'),
  indisponivel: m('A plataforma não respondeu agora. Tente de novo em alguns segundos.'),
  rede: m('Sem conexão com o servidor. Confira sua internet e tente de novo.'),
  interno: m('Algo deu errado do nosso lado. Tente de novo em instantes.'),
}

export class ErroConsulta extends Error {}

/** Busca as informações de um link. Lança ErroConsulta com mensagem pronta. */
export async function consultarMidia(url, sinal) {
  let resposta
  try {
    resposta = await fetch(`/api/midia?url=${encodeURIComponent(url)}`, { signal: sinal })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new ErroConsulta(ERROS.rede)
  }
  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok || !corpo?.midia) throw new ErroConsulta(ERROS[corpo?.erro] ?? ERROS.interno)
  return corpo.midia
}

/*
 * Textos que a /api/midia manda prontos, em português (api/_lib/fontes/*.js,
 * youtube-cliente.js, youtube-externo.js): o servidor não sabe a língua da
 * página. A interface reconhece cada um pelo texto exato e mostra a tradução;
 * um texto que não está aqui (título de verdade, "MP4 · H.264") sai como veio.
 * Mudou um desses textos na API? Mude aqui também.
 */
const TEXTOS_DA_API = new Set([
  m('Vídeo do YouTube'),
  m('Vídeo do TikTok'),
  m("Sem marca d'água · abre em qualquer aparelho"),
  m("Sem marca d'água · convertido no navegador (demora)"),
  m('Toca em qualquer aparelho'),
  m('MP4 com áudio · preparado por um serviço parceiro'),
  m('Preparado por um serviço parceiro'),
])

/** Texto da API na língua da página (título padrão, rótulo e detalhe de um formato). */
export function textoDaApi(texto) {
  if (typeof texto !== 'string') return texto
  if (TEXTOS_DA_API.has(texto)) return t(texto)
  const ate = /^Até (\d+p)$/.exec(texto)
  if (ate) return t('Até {qualidade}', { qualidade: ate[1] })
  const usuario = /^Vídeo de (@\S+)$/.exec(texto)
  if (usuario) return t('Vídeo de {usuario}', { usuario: usuario[1] })
  return texto
}

/** Por que o download não está disponível, em linguagem de gente. */
export const INDISPONIVEL = {
  'tiktok-bloqueado': {
    titulo: m('O TikTok não liberou este vídeo'),
    texto: m('O TikTok bloqueou temporariamente nosso servidor ou não entregou os arquivos deste vídeo. Tente de novo em alguns minutos.'),
  },
  'foto-tiktok': {
    titulo: m('Post de fotos'),
    texto: m('Esse post do TikTok é um carrossel de fotos, não um vídeo. Por enquanto só baixamos vídeos.'),
  },
  'youtube-bloqueado': {
    titulo: m('O YouTube não liberou este vídeo'),
    texto: m('O vídeo pede login (restrição de idade ou privado) ou o YouTube bloqueou temporariamente nosso servidor. Tente de novo mais tarde.'),
  },
  'ao-vivo': {
    titulo: m('Transmissão ao vivo'),
    texto: m('Lives não podem ser baixadas enquanto estão no ar. Depois que a gravação for publicada, tente de novo.'),
  },
  'muito-longo': {
    titulo: m('Vídeo longo demais'),
    texto: m('Para manter o serviço gratuito, baixamos vídeos de até 2 horas.'),
  },
  'indisponivel-youtube': {
    titulo: m('Vídeo sem formatos disponíveis'),
    texto: m('O YouTube não ofereceu nenhum formato baixável para este vídeo (estreia, gravação de live em processamento ou conteúdo restrito).'),
  },
}

/** Falha do serviço externo, com o código que a linha da tabela traduz. */
export class ErroExterno extends Error {
  constructor(codigo) {
    super(codigo)
    this.codigo = codigo
  }
}

const espera = (ms, sinal) =>
  new Promise((ok, falha) => {
    const relogio = setTimeout(ok, ms)
    sinal?.addEventListener('abort', () => {
      clearTimeout(relogio)
      falha(new DOMException('cancelado', 'AbortError'))
    })
  })

async function pedirExterno(busca, sinal) {
  let resposta
  try {
    resposta = await fetch(`/api/youtube-externo?${busca}`, { signal: sinal })
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro
    throw new ErroExterno('rede')
  }
  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok || !corpo) throw new ErroExterno(corpo?.erro ?? 'interno')
  return corpo
}

// Um 1080p longo leva alguns minutos para ficar pronto do lado do serviço.
const LIMITE_EXTERNO_MS = 10 * 60 * 1000

/**
 * Formato com `processo.acao === 'externo'`: o serviço parceiro prepara o
 * arquivo (gasta cota — só acontece no clique) e devolve o link final, que o
 * navegador salva direto. Devolve a URL do arquivo.
 */
export async function prepararExterno(processo, aoProgredir, sinal) {
  aoProgredir(null, m('Preparando'))
  const { tarefa } = await pedirExterno(`v=${encodeURIComponent(processo.v)}&formato=${encodeURIComponent(processo.formato)}`, sinal)
  const inicio = Date.now()
  let falhasSeguidas = 0
  while (Date.now() - inicio < LIMITE_EXTERNO_MS) {
    await espera(2500, sinal)
    try {
      const { progresso, url } = await pedirExterno(`tarefa=${encodeURIComponent(tarefa)}`, sinal)
      falhasSeguidas = 0
      if (url) return url
      aoProgredir(progresso || null, m('Preparando'))
    } catch (erro) {
      // Um tropeço de rede no meio da espera não derruba o preparo.
      if (erro.name === 'AbortError' || erro.codigo === 'falhou' || ++falhasSeguidas > 3) throw erro
    }
  }
  throw new ErroExterno('falhou')
}

const MIME = { mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg' }

/**
 * Prepara no navegador um formato com `processo`:
 *  - juntar: vídeo HD e áudio chegam separados do YouTube; `-c copy` só troca
 *    o "envelope" (sem recodificar), rápido mesmo em 1080p;
 *  - mp3: recodifica o áudio para MP3 192 kbps;
 *  - h264: recodifica o H.265 do TikTok para H.264, que abre em qualquer player.
 */
export async function prepararFormato(processo, { extensao, titulo }, aoProgredir, sinal) {
  const urls = processo.acao === 'juntar' ? [processo.video, processo.audio] : [processo.video ?? processo.audio]
  const parciais = urls.map(() => 0)
  const dados = await Promise.all(
    urls.map((url, i) =>
      baixarUrl(
        url,
        (v) => {
          parciais[i] = v
          aoProgredir(parciais.reduce((a, b) => a + b, 0) / parciais.length, m('Baixando'))
        },
        sinal,
      ),
    ),
  )

  let entradas
  let args
  if (processo.acao === 'juntar') {
    const ext = extensao === 'mp4' ? ['mp4', 'm4a'] : ['webm', 'weba']
    entradas = [
      { nome: `video.${ext[0]}`, dados: dados[0] },
      { nome: `audio.${ext[1]}`, dados: dados[1] },
    ]
    args = ['-i', entradas[0].nome, '-i', entradas[1].nome, '-map', '0:v:0', '-map', '1:a:0', '-c', 'copy']
    if (extensao === 'mp4') args.push('-movflags', '+faststart')
  } else if (processo.acao === 'h264') {
    entradas = [{ nome: 'video.in', dados: dados[0] }]
    args = ['-i', 'video.in', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart']
  } else {
    entradas = [{ nome: 'audio.in', dados: dados[0] }]
    args = ['-i', 'audio.in', '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '3', '-metadata', `title=${titulo}`]
  }
  const saida = await executarFfmpeg({ entradas, args, saida: `saida.${extensao}`, aoProgredir, sinal, rotulo: m('Convertendo') })
  return new Blob([saida], { type: MIME[extensao] })
}
