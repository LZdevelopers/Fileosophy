/**
 * Medidas do som final: pico e loudness integrado (ITU-R BS.1770 / EBU R128,
 * o "LUFS" das plataformas de streaming), e o arquivo WAV.
 */
import { TAXA } from './dsp.js'

/** Biquad do filtro K com a forma "alfa por Q" (como na norma, para qualquer taxa). */
function coefK(tipo, f0, q, ganhoDb, taxa) {
  const A = 10 ** (ganhoDb / 40)
  const w0 = (2 * Math.PI * f0) / taxa
  const cw = Math.cos(w0)
  const alfa = Math.sin(w0) / (2 * q)
  let b0
  let b1
  let b2
  let a0
  let a1
  let a2
  if (tipo === 'prateleira') {
    const r = 2 * Math.sqrt(A) * alfa
    b0 = A * (A + 1 + (A - 1) * cw + r)
    b1 = -2 * A * (A - 1 + (A + 1) * cw)
    b2 = A * (A + 1 + (A - 1) * cw - r)
    a0 = A + 1 - (A - 1) * cw + r
    a1 = 2 * (A - 1 - (A + 1) * cw)
    a2 = A + 1 - (A - 1) * cw - r
  } else {
    b0 = (1 + cw) / 2
    b1 = -(1 + cw)
    b2 = (1 + cw) / 2
    a0 = 1 + alfa
    a1 = -2 * cw
    a2 = 1 - alfa
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0]
}

/** Mede pico e loudness integrado de um som que chega em blocos. */
export class Medidor {
  /** `mono`: mede a média dos canais como um canal só (o que um arquivo mono vai ter). */
  constructor(taxa = TAXA, { mono = false } = {}) {
    this.taxa = taxa
    this.mono = mono
    this.k = [coefK('prateleira', 1681.974450955533, 0.7071752369554196, 3.999843853973347, taxa), coefK('passaAlta', 38.13547087602444, 0.5003270373238773, 0, taxa)]
    this.z = [new Float64Array(4), new Float64Array(4), new Float64Array(4), new Float64Array(4)] // [estágio][canal]
    this.sub = Math.round(taxa * 0.1) // sub-blocos de 100 ms
    this.acum = 0
    this.cont = 0
    this.subs = [] // energia média de cada 100 ms
    this.pico = 0
  }

  filtrar(x, s, c) {
    const [b0, b1, b2, a1, a2] = this.k[s]
    const z = this.z[s * 2 + c]
    const y = b0 * x + z[0]
    z[0] = b1 * x - a1 * y + z[1]
    z[1] = b2 * x - a2 * y
    return y
  }

  somar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      if (this.mono) {
        const m = (L[i] + R[i]) * 0.5
        if (Math.abs(m) > this.pico) this.pico = Math.abs(m)
        const km = this.filtrar(this.filtrar(m, 0, 0), 1, 0)
        this.acum += km * km
        this.cont += 1
        if (this.cont === this.sub) {
          this.subs.push(this.acum / this.sub)
          this.acum = 0
          this.cont = 0
        }
        continue
      }
      const l = L[i]
      const r = R[i]
      const a = Math.abs(l) > Math.abs(r) ? Math.abs(l) : Math.abs(r)
      if (a > this.pico) this.pico = a
      const kl = this.filtrar(this.filtrar(l, 0, 0), 1, 0)
      const kr = this.filtrar(this.filtrar(r, 0, 1), 1, 1)
      this.acum += kl * kl + kr * kr
      this.cont += 1
      if (this.cont === this.sub) {
        this.subs.push(this.acum / this.sub)
        this.acum = 0
        this.cont = 0
      }
    }
  }

  /** Loudness integrado (LUFS), com as portas absoluta (−70) e relativa (−10 LU). */
  get lufs() {
    const blocos = []
    for (let i = 0; i + 4 <= this.subs.length; i += 1) blocos.push((this.subs[i] + this.subs[i + 1] + this.subs[i + 2] + this.subs[i + 3]) / 4)
    if (!blocos.length && this.subs.length) blocos.push(this.subs.reduce((s, v) => s + v, 0) / this.subs.length)
    const L = (z) => -0.691 + 10 * Math.log10(Math.max(z, 1e-20))
    const abs = blocos.filter((z) => L(z) > -70)
    if (!abs.length) return -Infinity
    const rel = L(abs.reduce((s, z) => s + z, 0) / abs.length) - 10
    const finais = abs.filter((z) => L(z) > rel)
    return L(finais.reduce((s, z) => s + z, 0) / finais.length)
  }

  get picoDb() {
    return 20 * Math.log10(Math.max(this.pico, 1e-9))
  }
}

/**
 * WAV em pedaços: vai recebendo blocos estéreo e monta um Blob no fim.
 * bits: 16, 24 ou 32 (ponto flutuante). Mono: grava só a média dos canais.
 */
export class EscritorWav {
  constructor({ taxa = TAXA, bits = 16, canais = 2, ganho = 1 } = {}) {
    this.taxa = taxa
    this.bits = bits
    this.canais = canais
    this.ganho = ganho
    this.partes = []
    this.bytes = 0
    this.cap = 1 << 20
    this.buf = new ArrayBuffer(this.cap)
    this.v = new DataView(this.buf)
    this.o = 0
  }

  despejar() {
    if (this.o) {
      this.partes.push(this.buf.slice(0, this.o))
      this.bytes += this.o
      this.o = 0
    }
  }

  escrever(L, R, n) {
    const largura = this.bits / 8
    const g = this.ganho
    for (let i = 0; i < n; i += 1) {
      if (this.o + 8 > this.cap) this.despejar()
      const amostras = this.canais === 1 ? [(L[i] + R[i]) * 0.5 * g] : [L[i] * g, R[i] * g]
      for (const x of amostras) {
        if (this.bits === 32) this.v.setFloat32(this.o, x, true)
        else {
          const c = x > 1 ? 1 : x < -1 ? -1 : x
          if (this.bits === 16) this.v.setInt16(this.o, Math.round(c * 32767), true)
          else {
            const k = Math.round(c * 8388607)
            this.v.setUint8(this.o, k & 0xff)
            this.v.setUint8(this.o + 1, (k >> 8) & 0xff)
            this.v.setUint8(this.o + 2, (k >> 16) & 0xff)
          }
        }
        this.o += largura
      }
    }
  }

  blob() {
    this.despejar()
    const h = new DataView(new ArrayBuffer(44))
    const txt = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)))
    const bloco = this.canais * (this.bits / 8)
    txt(0, 'RIFF')
    h.setUint32(4, 36 + this.bytes, true)
    txt(8, 'WAVE')
    txt(12, 'fmt ')
    h.setUint32(16, 16, true)
    h.setUint16(20, this.bits === 32 ? 3 : 1, true) // 3 = ponto flutuante
    h.setUint16(22, this.canais, true)
    h.setUint32(24, this.taxa, true)
    h.setUint32(28, this.taxa * bloco, true)
    h.setUint16(32, bloco, true)
    h.setUint16(34, this.bits, true)
    txt(36, 'data')
    h.setUint32(40, this.bytes, true)
    return new Blob([h.buffer, ...this.partes], { type: 'audio/wav' })
  }
}

/**
 * Lê um WAV PCM (8/16/24/32 bits inteiro ou 32 float) sem passar pelo
 * decodificador do navegador (para arquivos grandes convertidos pelo ffmpeg).
 * Devolve { taxa, canais: Float32Array[] }.
 */
export async function lerWav(blob) {
  const cab = new DataView(await blob.slice(0, Math.min(blob.size, 4096)).arrayBuffer())
  const txt = (o) => String.fromCharCode(cab.getUint8(o), cab.getUint8(o + 1), cab.getUint8(o + 2), cab.getUint8(o + 3))
  if (txt(0) !== 'RIFF' || txt(8) !== 'WAVE') throw new Error('não é WAV')
  let o = 12
  let fmt = null
  let dados = null
  while (o + 8 <= cab.byteLength) {
    const id = txt(o)
    const tam = cab.getUint32(o + 4, true)
    if (id === 'fmt ') fmt = { formato: cab.getUint16(o + 8, true), canais: cab.getUint16(o + 10, true), taxa: cab.getUint32(o + 12, true), bits: cab.getUint16(o + 22, true) }
    if (id === 'data') {
      dados = { inicio: o + 8, tamanho: Math.min(tam, blob.size - o - 8) }
      break
    }
    o += 8 + tam + (tam % 2)
  }
  if (!fmt || !dados) throw new Error('WAV sem dados')
  const largura = fmt.bits / 8
  const quadros = Math.floor(dados.tamanho / (largura * fmt.canais))
  const canais = Array.from({ length: fmt.canais }, () => new Float32Array(quadros))
  // Lê em pedaços de ~8 MB (sem carregar o arquivo inteiro de uma vez).
  const porPedaco = Math.floor((8 << 20) / (largura * fmt.canais))
  for (let q0 = 0; q0 < quadros; q0 += porPedaco) {
    const q1 = Math.min(quadros, q0 + porPedaco)
    const v = new DataView(await blob.slice(dados.inicio + q0 * largura * fmt.canais, dados.inicio + q1 * largura * fmt.canais).arrayBuffer())
    let p = 0
    for (let q = q0; q < q1; q += 1) {
      for (let c = 0; c < fmt.canais; c += 1) {
        let x
        if (fmt.formato === 3 && fmt.bits === 32) x = v.getFloat32(p, true)
        else if (fmt.bits === 16) x = v.getInt16(p, true) / 32768
        else if (fmt.bits === 24) x = ((v.getUint8(p) | (v.getUint8(p + 1) << 8) | (v.getInt8(p + 2) << 16)) / 8388608)
        else if (fmt.bits === 32) x = v.getInt32(p, true) / 2147483648
        else x = (v.getUint8(p) - 128) / 128
        canais[c][q] = x
        p += largura
      }
    }
  }
  return { taxa: fmt.taxa, canais }
}
