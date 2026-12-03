/* global AudioWorkletProcessor, registerProcessor, sampleRate */
/**
 * AudioWorklet do editor de áudio (roda na thread de áudio, sem imports).
 *
 * hipotetic-saida: toca os blocos que o worker do motor manda (fila), com
 * reamostragem linear se a placa não estiver a 44,1 kHz. Avisa o worker do
 * que já consumiu (controle de fluxo) e a página de onde está tocando.
 *
 * hipotetic-captura: grava o microfone (blocos Float32 para a página) e mede
 * o nível de entrada.
 */
class Saida extends AudioWorkletProcessor {
  constructor(opcoes) {
    super()
    this.razao = opcoes.processorOptions?.razao ?? 1
    this.fila = []
    this.bloco = null
    this.i = 0
    this.a = [0, 0]
    this.b = [0, 0]
    this.frac = 1
    this.tempo = 0 // quadro da linha do tempo da amostra atual
    this.consumido = 0
    this.desdeAviso = 0
    this.worker = null
    this.fim = false
    this.port.onmessage = (e) => {
      if (e.data?.porta) {
        this.worker = e.data.porta
        this.worker.onmessage = (ev) => this.receber(ev.data)
      } else this.receber(e.data)
    }
  }

  receber(m) {
    if (m.limpar) {
      this.fila = []
      this.bloco = null
      this.frac = 1
      this.fim = false
      this.worker?.postMessage({ limpo: true, id: m.id })
      return
    }
    this.fila.push(m)
  }

  /** Próxima amostra da fila (ou null se acabou). */
  proxima() {
    while (!this.bloco || this.i >= this.bloco.L.length) {
      const m = this.fila.shift()
      if (!m) return null
      if (m.fim) {
        this.fim = true
        this.port.postMessage({ fim: true })
        continue
      }
      this.bloco = m
      this.i = 0
    }
    const k = this.i
    this.i += 1
    this.tempo = this.bloco.t + k
    this.consumido += 1
    return [this.bloco.L[k], this.bloco.R[k]]
  }

  process(_entradas, saidas) {
    const out = saidas[0]
    const L = out[0]
    const R = out[1] ?? out[0]
    let faltou = false
    for (let s = 0; s < L.length; s += 1) {
      if (this.razao === 1) {
        const x = this.proxima()
        if (!x) {
          faltou = true
          L[s] = 0
          R[s] = 0
          continue
        }
        L[s] = x[0]
        R[s] = x[1]
        continue
      }
      // Reamostragem linear (placa em 48 kHz, por exemplo).
      while (this.frac >= 1) {
        const x = this.proxima()
        if (!x) {
          faltou = true
          break
        }
        this.a = this.b
        this.b = x
        this.frac -= 1
      }
      if (this.frac >= 1) {
        L[s] = 0
        R[s] = 0
        continue
      }
      L[s] = this.a[0] + (this.b[0] - this.a[0]) * this.frac
      R[s] = this.a[1] + (this.b[1] - this.a[1]) * this.frac
      this.frac += this.razao
    }
    this.desdeAviso += L.length
    if (this.desdeAviso >= 1024 || faltou) {
      this.desdeAviso = 0
      if (this.consumido) this.worker?.postMessage({ consumido: this.consumido })
      this.consumido = 0
      this.port.postMessage({ tempo: this.tempo, faltou })
    }
    return true
  }
}
registerProcessor('hipotetic-saida', Saida)

class Captura extends AudioWorkletProcessor {
  constructor() {
    super()
    this.gravando = false
    this.pico = 0
    this.soma = 0
    this.n = 0
    this.port.onmessage = (e) => {
      if ('gravando' in e.data) this.gravando = e.data.gravando
    }
  }

  process(entradas) {
    const ent = entradas[0]
    if (!ent || !ent.length) return true
    const L = ent[0]
    const R = ent[1] ?? ent[0]
    for (let i = 0; i < L.length; i += 1) {
      const v = Math.max(Math.abs(L[i]), Math.abs(R[i]))
      if (v > this.pico) this.pico = v
      this.soma += L[i] * L[i]
    }
    this.n += L.length
    if (this.gravando) this.port.postMessage({ L: L.slice(), R: R.slice(), canais: ent.length })
    if (this.n >= sampleRate / 30) {
      this.port.postMessage({ nivel: this.pico, rms: Math.sqrt(this.soma / this.n) })
      this.pico = 0
      this.soma = 0
      this.n = 0
    }
    return true
  }
}
registerProcessor('hipotetic-captura', Captura)
