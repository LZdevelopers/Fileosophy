/**
 * Exportação do editor de vídeo.
 *
 * Vídeo: cada quadro é desenhado pelo compositor (o mesmo da prévia) num
 * OffscreenCanvas e codificado pelo WebCodecs (Mediabunny), no formato e codec
 * escolhidos. Os quadros dos clipes vêm decodificados pelo WebCodecs, na ordem
 * (trechos ao contrário são lidos para a frente, em blocos, e servidos de trás
 * para a frente).
 * Som: montado pelo ffmpeg (./audio.js) ao mesmo tempo, e intercalado no arquivo.
 * GIF: o vídeo no tamanho do GIF e a paleta otimizada pelo ffmpeg.
 * MP3: só o som.
 */
import { executarFfmpeg } from '../../../motores/ffmpeg'
import { ErroAmigavel } from '../../../nucleo/tarefa'
import { t } from '../../../i18n/index.js'
import { FONTES, MAX_SEGUNDOS_GIF, bitrateVideo, duracaoTotal, quadroGif, tamanhoFinal } from '../_projeto'
import { CODECS_AUDIO, gerarSom } from './audio'
import { desenharQuadro, esquecerGuardados, usosNoTempo } from './compor'

const mediabunny = () => import('mediabunny')

/** Contêineres: codecs de vídeo que cada um aceita (só os que o navegador codifica aparecem) e de áudio (ffmpeg). */
export const CONTEINERES = {
  mp4: { classe: 'Mp4OutputFormat', video: ['avc', 'hevc', 'av1', 'vp9'], audio: ['aac', 'opus'], mime: 'video/mp4' },
  mov: { classe: 'MovOutputFormat', video: ['avc', 'hevc'], audio: ['aac'], mime: 'video/quicktime' },
  mkv: { classe: 'MkvOutputFormat', video: ['avc', 'vp9', 'av1', 'hevc'], audio: ['aac', 'opus', 'vorbis'], mime: 'video/x-matroska' },
  webm: { classe: 'WebMOutputFormat', video: ['vp9', 'vp8', 'av1'], audio: ['opus', 'vorbis'], mime: 'video/webm' },
}
export const NOMES_CODEC = { avc: 'H.264', hevc: 'H.265 (HEVC)', vp9: 'VP9', vp8: 'VP8', av1: 'AV1', aac: 'AAC', opus: 'Opus', vorbis: 'Vorbis', mp3: 'MP3' }

/**
 * Codecs de vídeo que o navegador realmente codifica neste tamanho e bitrate
 * (a janela de exportação só mostra estes).
 */
export async function codecsDisponiveis(formato, w, h, bitrate, fps = 30) {
  const ct = CONTEINERES[formato]
  if (!ct) return []
  if (typeof VideoEncoder === 'undefined') return []
  const mb = await mediabunny()
  const r = []
  for (const codec of ct.video) {
    try {
      if (await mb.canEncodeVideo(codec, { width: w, height: h, bitrate, frameRate: fps })) r.push(codec)
    } catch {
      /* codec desconhecido neste navegador */
    }
  }
  return r
}

/** O navegador tem WebCodecs (codificar vídeo)? */
export const temWebCodecs = () => typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined' && typeof OffscreenCanvas !== 'undefined'

/* ─── Leitura dos quadros (WebCodecs) ───────────────────────────────────── */

/** Devolve a vez ao navegador (desenhar a tela, responder a cliques); funciona até com a aba em segundo plano. */
// O canal nasce no primeiro uso: criado ao importar, ele prenderia o Node do build (pré-renderização).
let canal = null
const filaDeVez = []
const darVez = () =>
  new Promise((ok) => {
    if (typeof MessageChannel === 'undefined') return void setTimeout(ok, 0)
    if (!canal) {
      canal = new MessageChannel()
      canal.port1.onmessage = () => filaDeVez.shift()?.()
    }
    filaDeVez.push(ok)
    canal.port2.postMessage(0)
  })

/**
 * Lê os quadros de uma "chave" (um clipe ou camada) para uma lista de tempos
 * no arquivo, na ordem dos quadros do vídeo final. Trechos em ordem crescente
 * vão direto (decodificando cada pacote uma vez); trechos ao contrário são
 * lidos em blocos de ~1 s para a frente e servidos de trás para a frente.
 */
class Leitor {
  constructor(track, tempos, lado) {
    this.track = track
    this.tempos = tempos
    this.lado = lado
    this.i = 0
    this.blocos = []
    // Divide em corridas: crescente (para a frente) ou decrescente (ao contrário).
    let k = 0
    while (k < tempos.length) {
      let j = k + 1
      const desce = j < tempos.length && tempos[j] < tempos[k] - 1e-6
      while (j < tempos.length && (desce ? tempos[j] <= tempos[j - 1] + 1e-6 : tempos[j] >= tempos[j - 1] - 1e-6)) j += 1
      this.blocos.push({ de: k, ate: j, desce })
      k = j
    }
    this.b = -1
    this.it = null
    this.cache = null
    this.ultimo = null
  }

  async iniciar(mb) {
    this.mb = mb
  }

  /** Desenha a amostra num canvas (com a rotação do arquivo), no tamanho de trabalho. */
  emCanvas(amostra) {
    if (!amostra) return this.ultimo
    const dw = amostra.displayWidth
    const dh = amostra.displayHeight
    const k = Math.min(1, this.lado / Math.max(dw, dh))
    const c = new OffscreenCanvas(Math.max(1, Math.round(dw * k)), Math.max(1, Math.round(dh * k)))
    amostra.draw(c.getContext('2d'), 0, 0, c.width, c.height)
    amostra.close()
    this.ultimo = c
    return c
  }

  async proximo() {
    const i = this.i
    this.i += 1
    if (i >= this.tempos.length) return this.ultimo
    // Entrou numa corrida nova?
    const b = this.blocos.findIndex((x) => i >= x.de && i < x.ate)
    if (b !== this.b) {
      await this.it?.return?.()
      this.it = null
      this.cache = null
      this.b = b
      const bloco = this.blocos[b]
      if (!bloco.desce) {
        const sink = new this.mb.VideoSampleSink(this.track)
        this.it = sink.samplesAtTimestamps(this.tempos.slice(bloco.de, bloco.ate))
      }
    }
    const bloco = this.blocos[b]
    if (!bloco.desce) {
      const { value } = await this.it.next()
      return this.emCanvas(value)
    }
    // Ao contrário: carrega o bloco (~1 s do arquivo) que contém este quadro.
    if (!this.cache || !this.cache.has(i)) {
      const lista = []
      const t0 = this.tempos[i]
      for (let j = i; j < bloco.ate && t0 - this.tempos[j] <= 1; j += 1) lista.push(j)
      const ordem = [...lista].sort((a, b2) => this.tempos[a] - this.tempos[b2])
      const sink = new this.mb.VideoSampleSink(this.track)
      this.cache = new Map()
      let n = 0
      for await (const amostra of sink.samplesAtTimestamps(ordem.map((j) => this.tempos[j]))) {
        this.cache.set(ordem[n], this.emCanvas(amostra))
        n += 1
      }
    }
    const c = this.cache.get(i)
    this.cache.delete(i)
    if (c) this.ultimo = c
    return c ?? this.ultimo
  }

  async fechar() {
    await this.it?.return?.().catch(() => {})
    this.cache = null
    this.ultimo = null
  }
}

/** Abre as fontes de vídeo usadas (Mediabunny) e prepara um leitor por chave. */
async function prepararLeitores(mb, p, fontes, fps, N, lado) {
  const tempos = new Map() // chave → { fonte, lista: [local], quadros: [n] }
  for (let n = 0; n < N; n += 1) {
    for (const u of usosNoTempo(p, fontes, n / fps)) {
      let x = tempos.get(u.chave)
      if (!x) tempos.set(u.chave, (x = { fonte: u.fonte, lista: [], quadros: [] }))
      x.lista.push(Math.max(0, u.local))
      x.quadros.push(n)
    }
  }
  const entradas = new Map()
  const leitores = new Map()
  for (const [chave, x] of tempos) {
    const f = fontes[x.fonte]
    let entrada = entradas.get(x.fonte)
    if (!entrada) {
      const input = new mb.Input({ source: new mb.BlobSource(f.arquivoVideo ?? f.arquivo), formats: mb.ALL_FORMATS })
      const track = await input.getPrimaryVideoTrack().catch(() => null)
      if (!track || !(await track.canDecode().catch(() => false))) throw new ErroAmigavel(t('O navegador não conseguiu decodificar o vídeo “{nome}”. Tente convertê-lo para MP4 (H.264) antes.', { nome: f.arquivo.name }))
      entrada = { input, track }
      entradas.set(x.fonte, entrada)
    }
    const leitor = new Leitor(entrada.track, x.lista, lado)
    await leitor.iniciar(mb)
    leitores.set(chave, { leitor, quadros: x.quadros, pos: 0 })
  }
  return { leitores, entradas }
}

/* ─── Fontes do texto ───────────────────────────────────────────────────── */

async function carregarFontes(p) {
  const usadas = new Set(p.camadas.filter((c) => c.tipo === 'texto').map((c) => `${c.italico ? 'italic' : 'normal'} ${c.peso ?? (c.negrito ? 700 : 500)} 32px ${(FONTES.find((f) => f.id === (c.fonte ?? 'inter')) ?? FONTES[0]).css}`))
  await Promise.all([...usadas].map((f) => document.fonts?.load(f).catch(() => {})))
  await document.fonts?.ready
  esquecerGuardados()
}

/** As imagens usadas como bitmap (o compositor desenha direto delas). */
export async function garantirBitmaps(fontes) {
  for (const f of Object.values(fontes)) {
    if (f.tipo === 'imagem' && !f.bitmap) f.bitmap = await createImageBitmap(f.arquivo)
  }
}

/* ─── Codificar o vídeo ─────────────────────────────────────────────────── */

/**
 * Desenha e codifica o vídeo. `som`: Promise<{ dados, codec }> | null — o som
 * entra no arquivo assim que fica pronto (intercalado com os quadros).
 */
async function codificar({ p, fontes, W, H, fps, T, formato, codec, bitrate, somPromessa, codecSom, progresso, sinal, rotulo }) {
  const mb = await mediabunny()
  const ct = CONTEINERES[formato]
  const N = Math.max(1, Math.round(T * fps))
  const canvas = new OffscreenCanvas(W, H)
  const ctx = canvas.getContext('2d', { willReadFrequently: false })
  let qualidade
  try {
    qualidade = { quality: new mb.Quality({ bitrate, bitrateMode: 'variable' }) }
  } catch {
    qualidade = { bitrate }
  }
  const fonteVideo = new mb.CanvasSource(canvas, { codec, ...qualidade, keyFrameInterval: 2, latencyMode: 'quality' })
  const output = new mb.Output({ format: new mb[ct.classe](formato === 'mp4' || formato === 'mov' ? { fastStart: 'in-memory' } : {}), target: new mb.BufferTarget() })
  output.addVideoTrack(fonteVideo, { frameRate: fps })
  const fonteSom = somPromessa ? new mb.EncodedAudioPacketSource(codecSom) : null
  if (fonteSom) output.addAudioTrack(fonteSom)
  await output.start()

  const aoCancelar = () => output.cancel().catch(() => {})
  sinal?.addEventListener('abort', aoCancelar, { once: true })

  // Som: quando ficar pronto, os pacotes entram intercalados com os quadros.
  let som = null // { it, pendente, meta }
  let erroSom = null
  let somAcabou = !somPromessa
  somPromessa
    ?.then(async (r) => {
      if (!r) {
        somAcabou = true
        return
      }
      if (r.pacotes) {
        // Opus já codificado aqui (WebCodecs): os pacotes estão na memória.
        const lista = r.pacotes[Symbol.iterator]()
        som = { it: { next: async () => lista.next() }, pendente: null, meta: { decoderConfig: r.decoderConfig }, input: null }
        return
      }
      const input = new mb.Input({ source: new mb.BlobSource(new Blob([r.dados], { type: r.mime })), formats: mb.ALL_FORMATS })
      const track = await input.getPrimaryAudioTrack()
      const config = await track.getDecoderConfig()
      const sink = new mb.EncodedPacketSink(track)
      som = { it: sink.packets()[Symbol.asyncIterator](), pendente: null, meta: { decoderConfig: config }, input }
    })
    .catch((e) => (erroSom = e))
  const somAte = async (ate) => {
    if (!som) return
    for (;;) {
      if (!som.pendente) {
        const { value, done } = await som.it.next()
        if (done) {
          somAcabou = true
          som.input?.dispose?.()
          som = null
          return
        }
        som.pendente = value
      }
      if (som.pendente.timestamp > ate) return
      await fonteSom.add(som.pendente, som.meta)
      som.meta = undefined
      som.pendente = null
    }
  }

  const lado = Math.max(W, H) * 1.5
  const { leitores, entradas } = await prepararLeitores(mb, p, fontes, fps, N, lado)
  const quadrosAgora = new Map()
  const obter = (chave) => quadrosAgora.get(chave) ?? null
  const estado = new Map()
  let ultimaVez = performance.now()
  const inicio = performance.now()
  try {
    for (let n = 0; n < N; n += 1) {
      if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
      if (erroSom) throw erroSom
      const instante = n / fps
      quadrosAgora.clear()
      for (const [chave, l] of leitores) {
        // Cada leitor anda só nos quadros em que a chave aparece.
        if (l.quadros[l.pos] === n) {
          quadrosAgora.set(chave, await l.leitor.proximo())
          l.pos += 1
          if (l.pos >= l.quadros.length) await l.leitor.fechar()
        }
      }
      desenharQuadro(ctx, p, fontes, instante, W, H, obter, { fps, estado, duracao: T })
      await fonteVideo.add(instante, 1 / fps)
      if (som) await somAte(instante + 0.5)
      if (performance.now() - ultimaVez > 40) {
        const feito = (n + 1) / N
        const passou = (performance.now() - inicio) / 1000
        const resta = feito > 0.02 ? (passou / feito) * (1 - feito) : null
        progresso?.(feito * 0.95, resta ? t('{etapa} · falta {tempo}', { etapa: rotulo, tempo: resta < 60 ? `${Math.ceil(resta)} s` : `${Math.ceil(resta / 60)} min` }) : rotulo)
        await darVez()
        ultimaVez = performance.now()
      }
    }
    fonteVideo.close()
    // O resto do som (se ainda estiver sendo montado, espera).
    if (fonteSom) {
      progresso?.(0.96, t('Terminando o áudio'))
      while (!somAcabou && !som && !erroSom) await new Promise((ok) => setTimeout(ok, 100))
      if (erroSom) throw erroSom
      await somAte(Infinity)
      fonteSom.close()
    }
    progresso?.(0.98, t('Finalizando o arquivo'))
    await output.finalize()
  } catch (erro) {
    if (output.state !== 'canceled' && output.state !== 'finalized') await output.cancel().catch(() => {})
    if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
    throw erro
  } finally {
    sinal?.removeEventListener('abort', aoCancelar)
    for (const { leitor } of leitores.values()) await leitor.fechar()
    for (const { input } of entradas.values()) input.dispose?.()
  }
  return new Blob([output.target.buffer], { type: ct.mime })
}

/* ─── Exportar ──────────────────────────────────────────────────────────── */

/**
 * Exporta o projeto com as escolhas da janela (formato, resolução, fps,
 * qualidade, codecs). Devolve { blob, detalhe, w, h }.
 */
export async function exportarVideo(p, fontes, { progresso, sinal }) {
  if (!p.clipes.length && !p.camadas.length) throw new ErroAmigavel(t('Adicione pelo menos um vídeo ou imagem.'))
  const T = duracaoTotal(p)
  if (!(T > 0.05)) throw new ErroAmigavel(t('O vídeo está vazio.'))
  await garantirBitmaps(fontes)
  const kbps = p.kbpsAudio || (p.formato === 'webm' ? 128 : p.formato === 'mp3' ? 192 : 160)

  if (p.formato === 'mp3') {
    const r = await gerarSom(p, fontes, { codec: 'mp3', kbps, progresso, sinal, rotulo: t('Exportando o áudio') })
    if (!r) throw new ErroAmigavel(t('Este projeto não tem som para exportar.'))
    return { blob: new Blob([r.dados], { type: 'audio/mpeg' }), detalhe: `MP3 · ${kbps} kbps` }
  }

  if (!temWebCodecs()) throw new ErroAmigavel(t('Este navegador não codifica vídeo (WebCodecs). Use o Chrome, o Edge ou outro navegador atualizado.'))
  await carregarFontes(p)
  const final = tamanhoFinal(p, fontes)

  if (p.formato === 'gif') {
    if (T > MAX_SEGUNDOS_GIF + 0.05) throw new ErroAmigavel(t('GIF só para vídeos de até {max} segundos.', { max: MAX_SEGUNDOS_GIF }))
    const g = quadroGif(p, final)
    const mb = await mediabunny()
    const codec = await mb.getFirstEncodableVideoCodec(['avc', 'vp9', 'vp8'], { width: g.w, height: g.h })
    if (!codec) throw new ErroAmigavel(t('Este navegador não conseguiu codificar o vídeo intermediário do GIF.'))
    const formato = codec === 'avc' ? 'mp4' : 'webm'
    const meio = await codificar({ p, fontes, W: g.w, H: g.h, fps: g.fps, T, formato, codec, bitrate: Math.max(2_000_000, g.w * g.h * g.fps * 0.3), somPromessa: null, progresso: (x, r) => progresso?.(x * 0.8, r), sinal, rotulo: t('Desenhando os quadros do GIF') })
    const nome = `gif-meio.${formato}`
    const dados = await executarFfmpeg({
      entradas: [{ nome, dados: meio }],
      args: ['-i', nome, '-vf', 'split[ga][gb];[ga]palettegen=stats_mode=diff[gp];[gb][gp]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', '-loop', g.loop ? '0' : '-1'],
      saida: 'saida.gif',
      duracao: T,
      aoProgredir: (x) => progresso?.(0.8 + (x ?? 0) * 0.2, t('Otimizando as cores do GIF')),
      sinal,
      rotulo: t('Otimizando as cores do GIF'),
    }).catch((erro) => {
      if (erro?.name === 'AbortError') throw erro
      console.error(erro?.log)
      throw new ErroAmigavel(t('Não foi possível criar o GIF.'))
    })
    return { blob: new Blob([dados], { type: 'image/gif' }), detalhe: `GIF · ${g.w} × ${g.h} px · ${g.fps} fps`, w: g.w, h: g.h }
  }

  const ct = CONTEINERES[p.formato] ?? CONTEINERES.mp4
  const formato = CONTEINERES[p.formato] ? p.formato : 'mp4'
  const fps = p.fps || 30
  const bitrate = bitrateVideo(p, final, T)
  const disponiveis = await codecsDisponiveis(formato, final.w, final.h, bitrate, fps)
  if (!disponiveis.length) throw new ErroAmigavel(t('Este navegador não codifica {formato} em {largura} × {altura}. Escolha outro formato ou uma resolução menor.', { formato: formato.toUpperCase(), largura: final.w, altura: final.h }))
  const codec = p.codecVideo && p.codecVideo !== 'auto' && disponiveis.includes(p.codecVideo) ? p.codecVideo : disponiveis[0]
  const codecSom = p.codecAudio && p.codecAudio !== 'auto' && ct.audio.includes(p.codecAudio) ? p.codecAudio : ct.audio[0]

  // O som começa ao mesmo tempo (ffmpeg, em outra thread).
  let progSom = 0
  let progVideo = 0
  const juntar = (r) => progresso?.(Math.min(0.99, progVideo * 0.88 + progSom * 0.1), r)
  const opusAqui = codecSom === 'opus' && (await opusNoNavegador(kbps))
  const somPromessa = gerarSom(p, fontes, {
    codec: opusAqui ? 'wav' : codecSom,
    kbps,
    progresso: (x) => {
      progSom = x ?? progSom
    },
    sinal,
  }).then((r) => (r && opusAqui ? codificarOpus(r, kbps, sinal) : r))
  somPromessa.catch(() => {})
  const blob = await codificar({
    p,
    fontes,
    W: final.w,
    H: final.h,
    fps,
    T,
    formato,
    codec,
    bitrate,
    somPromessa,
    codecSom,
    progresso: (x, r) => {
      progVideo = x ?? progVideo
      juntar(r)
    },
    sinal,
    rotulo: t('Desenhando e codificando os quadros'),
  })
  const temSom = Boolean(await somPromessa.catch(() => null))
  return { blob, detalhe: `${final.w} × ${final.h} px · ${fps} fps · ${NOMES_CODEC[codec]}${temSom ? ` + ${CODECS_AUDIO[codecSom].rotulo}` : ` · ${t('sem som')}`}`, w: final.w, h: final.h }
}

/** O navegador codifica Opus (WebCodecs) neste formato? */
async function opusNoNavegador(kbps) {
  if (typeof AudioEncoder === 'undefined') return false
  const r = await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: Math.min(kbps, 256) * 1000 }).catch(() => null)
  return Boolean(r?.supported)
}

/**
 * Codifica em Opus o som já mixado (WAV) com o AudioEncoder do navegador. O
 * libopus do ffmpeg.wasm quebra ("memory access out of bounds") com a mixagem,
 * então o Opus é feito aqui; o ffmpeg só mixa.
 */
async function codificarOpus(wav, kbps, sinal) {
  const mb = await mediabunny()
  const input = new mb.Input({ source: new mb.BlobSource(new Blob([wav.dados], { type: wav.mime })), formats: mb.ALL_FORMATS })
  const pacotes = []
  let decoderConfig = null
  let erro = null
  const enc = new AudioEncoder({
    output: (chunk, meta) => {
      pacotes.push(mb.EncodedPacket.fromEncodedChunk(chunk))
      if (!decoderConfig && meta?.decoderConfig) decoderConfig = meta.decoderConfig
    },
    error: (e) => (erro = e),
  })
  try {
    const track = await input.getPrimaryAudioTrack()
    enc.configure({ codec: 'opus', sampleRate: track.sampleRate, numberOfChannels: track.numberOfChannels, bitrate: Math.min(kbps, 256) * 1000 })
    for await (const amostra of new mb.AudioSampleSink(track).samples()) {
      if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
      const dados = amostra.toAudioData()
      enc.encode(dados)
      dados.close()
      amostra.close()
      if (erro) throw erro
      // Não deixa a fila do codificador crescer sem limite.
      while (enc.encodeQueueSize > 32) await new Promise((ok) => setTimeout(ok, 0))
    }
    await enc.flush()
    if (erro) throw erro
    return { pacotes, decoderConfig }
  } finally {
    if (enc.state !== 'closed') enc.close()
    input.dispose?.()
  }
}

/** Um quadro (PNG) do projeto no tamanho final, no instante t — com textos, camadas e efeitos. */
export async function quadroPng(p, fontes, t, obterQuadro) {
  await garantirBitmaps(fontes)
  await carregarFontes(p)
  const { w, h } = tamanhoFinal(p, fontes)
  const mb = await mediabunny()
  const imagens = new Map()
  for (const u of usosNoTempo(p, fontes, t)) {
    const f = fontes[u.fonte]
    const pronto = obterQuadro?.(u.chave)
    if (pronto) {
      imagens.set(u.chave, pronto)
      continue
    }
    const input = new mb.Input({ source: new mb.BlobSource(f.arquivoVideo ?? f.arquivo), formats: mb.ALL_FORMATS })
    try {
      const track = await input.getPrimaryVideoTrack()
      const amostra = await new mb.VideoSampleSink(track).getSample(u.local)
      if (amostra) {
        const c = new OffscreenCanvas(amostra.displayWidth, amostra.displayHeight)
        amostra.draw(c.getContext('2d'), 0, 0)
        amostra.close()
        imagens.set(u.chave, c)
      }
    } finally {
      input.dispose?.()
    }
  }
  const cv = new OffscreenCanvas(w, h)
  desenharQuadro(cv.getContext('2d'), p, fontes, t, w, h, (k) => imagens.get(k) ?? null, { fps: p.fps || 30, estado: new Map(), duracao: duracaoTotal(p) })
  return cv.convertToBlob({ type: 'image/png' })
}
