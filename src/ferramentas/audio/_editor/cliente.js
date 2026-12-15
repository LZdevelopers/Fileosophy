/**
 * Lado da página do motor de áudio: conversa com o worker (que mixa) e com o
 * AudioWorklet (que toca). Também cuida do microfone (gravação no editor).
 */
import { TAXA } from './dsp.js'
import codigoWorklet from './saida.worklet.js?raw'
import { t } from '../../../i18n/index.js'

let seq = 0
let urlWorklet = null
/** O AudioWorklet vai por Blob (a CSP aceita blob:; um data: embutido no build seria barrado). */
function moduloWorklet() {
  urlWorklet ??= URL.createObjectURL(new Blob([codigoWorklet], { type: 'text/javascript' }))
  return urlWorklet
}

export class ClienteAudio {
  constructor() {
    this.worker = new Worker(new URL('./motor.worker.js', import.meta.url), { type: 'module' })
    this.pedidos = new Map()
    this.worker.onmessage = (e) => {
      const msg = e.data
      const p = this.pedidos.get(msg.id)
      if (!p) return
      if (msg.progresso != null) p.progresso?.(msg.progresso, msg.rotulo ? t(msg.rotulo) : msg.rotulo)
      else if (msg.erro) {
        this.pedidos.delete(msg.id)
        p.rejeitar(new Error(msg.erro))
      } else if (msg.pronto) {
        this.pedidos.delete(msg.id)
        p.resolver(msg)
      }
    }
    this.ctx = null
    this.no = null
    this.analisador = null
    this.tocando = false
    this.ultimo = { tempo: 0, quando: 0 }
    this.aoFim = null
    this.aoFaltar = null
  }

  pedir(dados, { progresso, sinal } = {}) {
    const id = `p${(seq += 1)}`
    return new Promise((resolver, rejeitar) => {
      this.pedidos.set(id, { resolver, rejeitar, progresso })
      sinal?.addEventListener('abort', () => {
        this.worker.postMessage({ tipo: 'cancelar', alvo: id })
        this.pedidos.delete(id)
        rejeitar(new DOMException('Cancelado', 'AbortError'))
      })
      this.worker.postMessage({ ...dados, id })
    })
  }

  /** Manda o som de uma fonte para o worker (os buffers são transferidos: deixam de valer aqui). */
  enviarFonte(id, canais, frames) {
    this.worker.postMessage(
      { tipo: 'fonte', fonte: id, canais: canais.map((c) => c.buffer), frames },
      canais.map((c) => c.buffer),
    )
  }

  definirProjeto(projeto, { ignorarEfeitos = false } = {}) {
    this.worker.postMessage({ tipo: 'projeto', projeto, ignorarEfeitos, agora: this.tocando ? this.tempo : null })
  }

  /** Contexto de áudio e AudioWorklet (criados no primeiro "tocar", que é um gesto da pessoa). */
  async preparar() {
    if (this.no) return
    let ctx
    try {
      ctx = new AudioContext({ sampleRate: TAXA, latencyHint: 'interactive' })
    } catch {
      ctx = new AudioContext({ latencyHint: 'interactive' })
    }
    await ctx.audioWorklet.addModule(moduloWorklet())
    const no = new AudioWorkletNode(ctx, 'hipotetic-saida', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { razao: TAXA / ctx.sampleRate } })
    const analisador = ctx.createAnalyser()
    analisador.fftSize = 4096
    analisador.smoothingTimeConstant = 0.75
    no.connect(analisador)
    analisador.connect(ctx.destination)
    const canal = new MessageChannel()
    this.worker.postMessage({ tipo: 'porta', porta: canal.port1 }, [canal.port1])
    no.port.postMessage({ porta: canal.port2 }, [canal.port2])
    no.port.onmessage = (e) => {
      const m = e.data
      if (m.tempo != null) this.ultimo = { tempo: m.tempo, quando: ctx.currentTime }
      if (m.faltou) this.aoFaltar?.()
      if (m.fim && this.tocando) {
        this.tocando = false
        this.aoFim?.()
      }
    }
    this.ctx = ctx
    this.no = no
    this.analisador = analisador
  }

  /** Onde está tocando agora (s), já descontado o atraso da saída de som. */
  get tempo() {
    if (!this.ctx) return 0
    const atraso = (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0)
    const desde = this.tocando ? Math.min(0.1, Math.max(0, this.ctx.currentTime - this.ultimo.quando)) : 0
    return Math.max(0, this.ultimo.tempo / TAXA + desde - atraso)
  }

  async tocar({ de, laco = null, ate = null }) {
    await this.preparar()
    await this.ctx.resume()
    this.ultimo = { tempo: Math.round(de * TAXA), quando: this.ctx.currentTime + ((this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0)) }
    this.tocando = true
    this.worker.postMessage({ tipo: 'tocar', de, laco, ate })
  }

  parar() {
    this.tocando = false
    this.worker.postMessage({ tipo: 'parar' })
  }

  /** Exporta [de, ate]: devolve { wav: Blob, medidas }. */
  exportar(opcoes, ctx) {
    return this.pedir({ tipo: 'exportar', ...opcoes }, ctx)
  }

  medir(clipe, de, ate) {
    return this.pedir({ tipo: 'medir', clipe, de, ate })
  }

  perfilRuido(clipe, de, ate, auto = false) {
    return this.pedir({ tipo: 'perfil', clipe, de, ate, auto })
  }

  encerrar() {
    this.worker.terminate()
    this.ctx?.close().catch(() => {})
    this.pedidos.clear()
  }
}

/* ─── Microfone ───────────────────────────────────────────────────────────── */

export async function listarEntradas() {
  if (!navigator.mediaDevices?.enumerateDevices) return []
  const lista = await navigator.mediaDevices.enumerateDevices()
  return lista.filter((d) => d.kind === 'audioinput').map((d, i) => ({ id: d.deviceId, nome: d.label || t('Microfone {n}', { n: i + 1 }) }))
}

/**
 * Gravação pelo microfone: ganho de entrada, nível ao vivo, pausa e
 * continuação. O som chega em blocos Float32 (na taxa da placa) e, no fim,
 * é convertido para 44,1 kHz.
 */
export class Microfone {
  constructor({ aoNivel, aoBloco } = {}) {
    this.aoNivel = aoNivel
    this.aoBloco = aoBloco
    this.blocosL = []
    this.blocosR = []
    this.canais = 1
    this.gravando = false
  }

  async abrir({ dispositivo = '', estereo = false, ruido = false, eco = false, ganhoAuto = false } = {}) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem-microfone')
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: dispositivo ? { exact: dispositivo } : undefined,
        channelCount: estereo ? { ideal: 2 } : { ideal: 1 },
        noiseSuppression: ruido,
        echoCancellation: eco,
        autoGainControl: ganhoAuto,
      },
    })
    const ctx = new AudioContext({ latencyHint: 'interactive' })
    await ctx.audioWorklet.addModule(moduloWorklet())
    const fonte = ctx.createMediaStreamSource(this.stream)
    const ganho = ctx.createGain()
    const no = new AudioWorkletNode(ctx, 'hipotetic-captura', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [1] })
    const monitor = ctx.createGain()
    monitor.gain.value = 0
    fonte.connect(ganho).connect(no).connect(ctx.destination)
    ganho.connect(monitor).connect(ctx.destination)
    no.port.onmessage = (e) => {
      const m = e.data
      if (m.nivel != null) this.aoNivel?.(m.nivel, m.rms)
      if (m.L && this.gravando) {
        this.blocosL.push(m.L)
        this.blocosR.push(m.R)
        this.canais = Math.max(this.canais, m.canais)
        this.aoBloco?.(m.L, m.R)
      }
    }
    const config = this.stream.getAudioTracks()[0]?.getSettings?.() ?? {}
    this.ctx = ctx
    this.no = no
    this.ganho = ganho
    this.monitor = monitor
    this.config = config
    this.estereoPedido = estereo
  }

  /** Atraso aproximado da entrada (s): o que a placa informa, ou 10 ms. */
  get atrasoEntrada() {
    return (this.config?.latency || 0.01) + (this.ctx?.baseLatency || 0)
  }

  set volume(db) {
    if (this.ganho) this.ganho.gain.value = 10 ** (db / 20)
  }

  set ouvir(sim) {
    if (this.monitor) this.monitor.gain.value = sim ? 1 : 0
  }

  iniciar() {
    this.blocosL = []
    this.blocosR = []
    this.continuar()
  }

  pausar() {
    this.gravando = false
    this.no?.port.postMessage({ gravando: false })
  }

  continuar() {
    this.gravando = true
    this.no?.port.postMessage({ gravando: true })
  }

  /** Para e devolve { canais: Float32Array[] a 44,1 kHz, frames }. */
  async terminar() {
    this.pausar()
    const total = this.blocosL.reduce((s, b) => s + b.length, 0)
    const taxa = this.ctx.sampleRate
    const estereo = this.estereoPedido && this.canais > 1
    const juntar = (blocos) => {
      const a = new Float32Array(total)
      let o = 0
      for (const b of blocos) {
        a.set(b, o)
        o += b.length
      }
      return a
    }
    const L = juntar(this.blocosL)
    const R = estereo ? juntar(this.blocosR) : null
    this.blocosL = []
    this.blocosR = []
    if (!total) return { canais: [new Float32Array(0)], frames: 0 }
    if (taxa === TAXA) return { canais: R ? [L, R] : [L], frames: total }
    // Converte para 44,1 kHz com o reamostrador do navegador (alta qualidade).
    const n = Math.ceil((total * TAXA) / taxa)
    const off = new OfflineAudioContext(R ? 2 : 1, n, TAXA)
    const buf = off.createBuffer(R ? 2 : 1, total, taxa)
    buf.copyToChannel(L, 0)
    if (R) buf.copyToChannel(R, 1)
    const src = off.createBufferSource()
    src.buffer = buf
    src.connect(off.destination)
    src.start()
    const saida = await off.startRendering()
    const canais = []
    for (let c = 0; c < saida.numberOfChannels; c += 1) {
      const a = new Float32Array(saida.length)
      saida.copyFromChannel(a, c)
      canais.push(a)
    }
    return { canais, frames: saida.length }
  }

  fechar() {
    this.gravando = false
    this.stream?.getTracks().forEach((t) => t.stop())
    this.ctx?.close().catch(() => {})
    this.stream = null
    this.ctx = null
  }
}
