/**
 * Processamento de sinal do editor de áudio (puro: roda no worker, nos
 * testes do Node e em qualquer lugar). Tudo trabalha em blocos estéreo
 * (L, R: Float32Array) e guarda o próprio estado entre um bloco e outro, para
 * que tocar e exportar deem exatamente o mesmo resultado.
 *
 * Peças:
 *  - FFT e STFT (análise/síntese com sobreposição, qualquer salto);
 *  - biquads (RBJ) e a resposta de frequência deles (curva do equalizador);
 *  - linhas de atraso, osciladores, gerador de ruído determinístico;
 *  - WSOLA (esticar o tempo sem mudar o tom) e reamostragem com sinc
 *    janelada (mudar o tom/velocidade) — juntos dão tom e tempo independentes.
 */

export const TAXA = 44100
const DOIS_PI = Math.PI * 2

export const dbParaGanho = (db) => 10 ** (db / 20)
export const ganhoParaDb = (g) => 20 * Math.log10(Math.max(g, 1e-12))
export const limitar = (v, a, b) => (v < a ? a : v > b ? b : v)

/** Gerador pseudoaleatório com semente (o ruído da prévia e o do arquivo são iguais). */
export function aleatorio(semente = 1) {
  let s = semente >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* ─── FFT ─────────────────────────────────────────────────────────────────── */

const ffts = new Map()
/** FFT complexa radix-2, in-place. Use fft(n) para reaproveitar as tabelas. */
export class FFT {
  constructor(n) {
    this.n = n
    this.rev = new Uint32Array(n)
    const bits = Math.log2(n)
    for (let i = 0; i < n; i += 1) {
      let r = 0
      for (let b = 0; b < bits; b += 1) r |= ((i >> b) & 1) << (bits - 1 - b)
      this.rev[i] = r
    }
    this.cos = new Float64Array(n / 2)
    this.sin = new Float64Array(n / 2)
    for (let i = 0; i < n / 2; i += 1) {
      this.cos[i] = Math.cos((DOIS_PI * i) / n)
      this.sin[i] = -Math.sin((DOIS_PI * i) / n)
    }
  }

  transformar(re, im, inversa = false) {
    const { n, rev } = this
    for (let i = 0; i < n; i += 1) {
      const j = rev[i]
      if (j > i) {
        let t = re[i]
        re[i] = re[j]
        re[j] = t
        t = im[i]
        im[i] = im[j]
        im[j] = t
      }
    }
    const sinal = inversa ? -1 : 1
    for (let tam = 2; tam <= n; tam <<= 1) {
      const meio = tam >> 1
      const passo = n / tam
      for (let i = 0; i < n; i += tam) {
        for (let j = 0, k = 0; j < meio; j += 1, k += passo) {
          const c = this.cos[k]
          const s = this.sin[k] * sinal
          const a = i + j
          const b = a + meio
          const tr = re[b] * c - im[b] * s
          const ti = re[b] * s + im[b] * c
          re[b] = re[a] - tr
          im[b] = im[a] - ti
          re[a] += tr
          im[a] += ti
        }
      }
    }
    if (inversa) {
      for (let i = 0; i < n; i += 1) {
        re[i] /= n
        im[i] /= n
      }
    }
  }
}
export function fft(n) {
  if (!ffts.has(n)) ffts.set(n, new FFT(n))
  return ffts.get(n)
}

export function hann(n, periodica = true) {
  const w = new Float32Array(n)
  const d = periodica ? n : n - 1
  for (let i = 0; i < n; i += 1) w[i] = 0.5 - 0.5 * Math.cos((DOIS_PI * i) / d)
  return w
}

/* ─── Biquads (RBJ Audio EQ Cookbook) ─────────────────────────────────────── */

/**
 * Coeficientes normalizados { b0, b1, b2, a1, a2 }.
 * tipo: passaBaixa | passaAlta | passaBanda | notch | pico | graves (low shelf) | agudos (high shelf) | passaTudo
 */
export function coefBiquad(tipo, freq, q = 0.7071, ganhoDb = 0, taxa = TAXA) {
  const f = limitar(freq, 5, taxa * 0.49)
  const w0 = (DOIS_PI * f) / taxa
  const cw = Math.cos(w0)
  const sw = Math.sin(w0)
  const qq = Math.max(q, 0.05)
  const alfa = sw / (2 * qq)
  const A = 10 ** (ganhoDb / 40)
  let b0
  let b1
  let b2
  let a0
  let a1
  let a2
  switch (tipo) {
    case 'passaBaixa':
      b0 = (1 - cw) / 2
      b1 = 1 - cw
      b2 = (1 - cw) / 2
      a0 = 1 + alfa
      a1 = -2 * cw
      a2 = 1 - alfa
      break
    case 'passaAlta':
      b0 = (1 + cw) / 2
      b1 = -(1 + cw)
      b2 = (1 + cw) / 2
      a0 = 1 + alfa
      a1 = -2 * cw
      a2 = 1 - alfa
      break
    case 'passaBanda':
      b0 = alfa
      b1 = 0
      b2 = -alfa
      a0 = 1 + alfa
      a1 = -2 * cw
      a2 = 1 - alfa
      break
    case 'notch':
      b0 = 1
      b1 = -2 * cw
      b2 = 1
      a0 = 1 + alfa
      a1 = -2 * cw
      a2 = 1 - alfa
      break
    case 'passaTudo':
      b0 = 1 - alfa
      b1 = -2 * cw
      b2 = 1 + alfa
      a0 = 1 + alfa
      a1 = -2 * cw
      a2 = 1 - alfa
      break
    case 'graves':
    case 'agudos': {
      // q aqui é a "inclinação" S do cookbook (1 = a mais íngreme sem bojo).
      const S = Math.min(qq, 1)
      const al = (sw / 2) * Math.sqrt((A + 1 / A) * (1 / S - 1) + 2)
      const ra = 2 * Math.sqrt(A) * al
      if (tipo === 'graves') {
        b0 = A * (A + 1 - (A - 1) * cw + ra)
        b1 = 2 * A * (A - 1 - (A + 1) * cw)
        b2 = A * (A + 1 - (A - 1) * cw - ra)
        a0 = A + 1 + (A - 1) * cw + ra
        a1 = -2 * (A - 1 + (A + 1) * cw)
        a2 = A + 1 + (A - 1) * cw - ra
      } else {
        b0 = A * (A + 1 + (A - 1) * cw + ra)
        b1 = -2 * A * (A - 1 + (A + 1) * cw)
        b2 = A * (A + 1 + (A - 1) * cw - ra)
        a0 = A + 1 - (A - 1) * cw + ra
        a1 = 2 * (A - 1 - (A + 1) * cw)
        a2 = A + 1 - (A - 1) * cw - ra
      }
      break
    }
    case 'pico':
    default:
      b0 = 1 + alfa * A
      b1 = -2 * cw
      b2 = 1 - alfa * A
      a0 = 1 + alfa / A
      a1 = -2 * cw
      a2 = 1 - alfa / A
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 }
}

/** |H| de um biquad na frequência f. */
export function magnitudeBiquad(c, f, taxa = TAXA) {
  const w = (DOIS_PI * f) / taxa
  const c1 = Math.cos(w)
  const s1 = Math.sin(w)
  const c2 = Math.cos(2 * w)
  const s2 = Math.sin(2 * w)
  const nr = c.b0 + c.b1 * c1 + c.b2 * c2
  const ni = -(c.b1 * s1 + c.b2 * s2)
  const dr = 1 + c.a1 * c1 + c.a2 * c2
  const di = -(c.a1 * s1 + c.a2 * s2)
  return Math.sqrt((nr * nr + ni * ni) / (dr * dr + di * di))
}

/** Cascata de biquads em estéreo (forma transposta II). */
export class Biquads {
  constructor(coefs = []) {
    this.definir(coefs)
  }

  /** Troca os coeficientes sem zerar o estado (sem estalo ao mexer no controle). */
  definir(coefs) {
    const antes = this.z ?? []
    this.c = coefs
    this.z = coefs.map((_, i) => antes[i] ?? new Float64Array(4))
  }

  reiniciar() {
    this.z.forEach((z) => z.fill(0))
  }

  processar(L, R, n) {
    for (let s = 0; s < this.c.length; s += 1) {
      const { b0, b1, b2, a1, a2 } = this.c[s]
      const z = this.z[s]
      let z1 = z[0]
      let z2 = z[1]
      let w1 = z[2]
      let w2 = z[3]
      for (let i = 0; i < n; i += 1) {
        const x = L[i]
        const y = b0 * x + z1
        z1 = b1 * x - a1 * y + z2
        z2 = b2 * x - a2 * y
        L[i] = y
        const xr = R[i]
        const yr = b0 * xr + w1
        w1 = b1 * xr - a1 * yr + w2
        w2 = b2 * xr - a2 * yr
        R[i] = yr
      }
      z[0] = Math.abs(z1) < 1e-25 ? 0 : z1
      z[1] = Math.abs(z2) < 1e-25 ? 0 : z2
      z[2] = Math.abs(w1) < 1e-25 ? 0 : w1
      z[3] = Math.abs(w2) < 1e-25 ? 0 : w2
    }
  }
}

/** Filtro de inclinação escolhida (12/24/48 dB por oitava) = cascata de biquads Butterworth. */
export function coefsInclinacao(tipo, freq, dbOitava = 12, taxa = TAXA) {
  const ordem = Math.max(2, Math.round(dbOitava / 6))
  const estagios = Math.ceil(ordem / 2)
  const coefs = []
  for (let k = 0; k < estagios; k += 1) {
    // Q de cada estágio de um Butterworth de ordem 2·estágios.
    const q = 1 / (2 * Math.cos((Math.PI * (2 * k + 1)) / (4 * estagios)))
    coefs.push(coefBiquad(tipo, freq, q, 0, taxa))
  }
  return coefs
}

/* ─── Atraso, osciladores ─────────────────────────────────────────────────── */

/** Linha de atraso circular com leitura fracionária (interpolação linear). */
export class Atraso {
  constructor(maximo) {
    let n = 1
    while (n < maximo + 4) n <<= 1
    this.buf = new Float32Array(n)
    this.mascara = n - 1
    this.pos = 0
  }

  escrever(v) {
    this.buf[this.pos] = v
    this.pos = (this.pos + 1) & this.mascara
  }

  /** Amostra de `atraso` posições atrás da próxima escrita (1 = a última escrita); fracionário interpola. */
  ler(atraso) {
    const p = this.pos - Math.max(1, atraso)
    const i = Math.floor(p)
    const f = p - i
    const a = this.buf[i & this.mascara]
    const b = this.buf[(i + 1) & this.mascara]
    return a + (b - a) * f
  }

  reiniciar() {
    this.buf.fill(0)
  }
}

/** Formas de onda do LFO, fase em [0, 1). */
export const ondaLfo = (forma, fase) => {
  if (forma === 'triangulo') return 1 - 4 * Math.abs(fase - 0.5)
  if (forma === 'quadrada') return fase < 0.5 ? 1 : -1
  return Math.sin(DOIS_PI * fase)
}

/* ─── Reverberação (Freeverb) ─────────────────────────────────────────────── */

const PENTES = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617]
const PASSATUDOS = [556, 441, 341, 225]
const ESPALHAR = 23

class Pente {
  constructor(n) {
    this.buf = new Float32Array(n)
    this.i = 0
    this.filtro = 0
  }

  proc(x, retorno, amortecimento) {
    const y = this.buf[this.i]
    this.filtro = y * (1 - amortecimento) + this.filtro * amortecimento
    this.buf[this.i] = x + this.filtro * retorno
    this.i += 1
    if (this.i >= this.buf.length) this.i = 0
    return y
  }
}
class PassaTudo {
  constructor(n) {
    this.buf = new Float32Array(n)
    this.i = 0
  }

  proc(x) {
    const b = this.buf[this.i]
    const y = -x + b
    this.buf[this.i] = x + b * 0.5
    this.i += 1
    if (this.i >= this.buf.length) this.i = 0
    return y
  }
}

/** Reverb de Schroeder–Moorer (Freeverb) com pré-atraso e filtros no som molhado. */
export class Reverb {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    const k = taxa / 44100
    this.pL = PENTES.map((n) => new Pente(Math.round(n * k)))
    this.pR = PENTES.map((n) => new Pente(Math.round((n + ESPALHAR) * k)))
    this.aL = PASSATUDOS.map((n) => new PassaTudo(Math.round(n * k)))
    this.aR = PASSATUDOS.map((n) => new PassaTudo(Math.round((n + ESPALHAR) * k)))
    this.pre = [new Atraso(taxa * 0.25), new Atraso(taxa * 0.25)]
    this.tom = new Biquads()
    this.wl = new Float32Array(0)
    this.wr = new Float32Array(0)
    this.configurar({})
  }

  configurar({ tamanho = 0.6, amortecimento = 0.5, largura = 1, mistura = 0.3, preAtraso = 20, graves = 120, agudos = 9000, seco = 1 }) {
    this.retorno = 0.7 + limitar(tamanho, 0, 1) * 0.28
    this.amort = limitar(amortecimento, 0, 1) * 0.4
    const molhado = limitar(mistura, 0, 1) * 3
    this.w1 = molhado * (largura / 2 + 0.5)
    this.w2 = molhado * ((1 - largura) / 2)
    this.seco = seco
    this.preAmostras = Math.max(1, (preAtraso / 1000) * this.taxa)
    this.tom.definir([coefBiquad('passaAlta', graves, 0.7, 0, this.taxa), coefBiquad('passaBaixa', agudos, 0.7, 0, this.taxa)])
  }

  reiniciar() {
    for (const p of [...this.pL, ...this.pR]) {
      p.buf.fill(0)
      p.filtro = 0
    }
    for (const a of [...this.aL, ...this.aR]) a.buf.fill(0)
    this.pre.forEach((d) => d.reiniciar())
    this.tom.reiniciar()
  }

  processar(L, R, n) {
    if (this.wl.length < n) {
      this.wl = new Float32Array(n)
      this.wr = new Float32Array(n)
    }
    const { wl, wr, pL, pR, aL, aR, retorno, amort } = this
    const [dl, dr] = this.pre
    for (let i = 0; i < n; i += 1) {
      dl.escrever(L[i])
      dr.escrever(R[i])
      const entrada = (dl.ler(this.preAmostras) + dr.ler(this.preAmostras)) * 0.015
      let ol = 0
      let or = 0
      for (let c = 0; c < 8; c += 1) {
        ol += pL[c].proc(entrada, retorno, amort)
        or += pR[c].proc(entrada, retorno, amort)
      }
      for (let a = 0; a < 4; a += 1) {
        ol = aL[a].proc(ol)
        or = aR[a].proc(or)
      }
      wl[i] = ol
      wr[i] = or
    }
    this.tom.processar(wl, wr, n)
    const { w1, w2, seco } = this
    for (let i = 0; i < n; i += 1) {
      L[i] = L[i] * seco + wl[i] * w1 + wr[i] * w2
      R[i] = R[i] * seco + wr[i] * w1 + wl[i] * w2
    }
  }
}

/* ─── Dinâmica ────────────────────────────────────────────────────────────── */

const coefTempo = (ms, taxa) => (ms <= 0 ? 0 : Math.exp(-1 / ((ms / 1000) * taxa)))

/** Curva de ganho de compressor com joelho suave (tudo em dB). Devolve a redução (≤ 0). */
function reducaoCompressor(x, limiar, razao, joelho) {
  const d = x - limiar
  if (2 * d < -joelho) return 0
  if (joelho > 0 && 2 * Math.abs(d) <= joelho) return ((1 / razao - 1) * (d + joelho / 2) ** 2) / (2 * joelho)
  return d * (1 / razao - 1)
}

/** Compressor estéreo (detector ligado nos dois canais). */
export class Compressor {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    this.env = 0
    this.configurar({})
  }

  configurar({ limiar = -18, razao = 4, ataque = 10, liberacao = 120, joelho = 6, ganho = 0 }) {
    this.limiar = limiar
    this.razao = Math.max(1, razao)
    this.joelho = joelho
    this.ganho = ganho
    this.aA = coefTempo(ataque, this.taxa)
    this.aR = coefTempo(liberacao, this.taxa)
  }

  reiniciar() {
    this.env = 0
  }

  processar(L, R, n) {
    let { env } = this
    const { limiar, razao, joelho, aA, aR, ganho } = this
    for (let i = 0; i < n; i += 1) {
      const nivel = Math.max(Math.abs(L[i]), Math.abs(R[i]))
      const x = nivel > 1e-6 ? 20 * Math.log10(nivel) : -120
      const gr = reducaoCompressor(x, limiar, razao, joelho)
      env = gr < env ? aA * env + (1 - aA) * gr : aR * env + (1 - aR) * gr
      const g = 10 ** ((env + ganho) / 20)
      L[i] *= g
      R[i] *= g
    }
    this.env = env
  }

  /** Redução atual em dB (para o medidor). */
  get reducao() {
    return this.env
  }
}

/** Expansor para baixo: abaixo do limiar, o som cai `razao` vezes mais rápido. */
export class Expansor {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    this.env = 0
    this.configurar({})
  }

  configurar({ limiar = -40, razao = 2, ataque = 5, liberacao = 150, alcance = -40 }) {
    this.limiar = limiar
    this.razao = Math.max(1, razao)
    this.alcance = alcance
    this.aA = coefTempo(ataque, this.taxa)
    this.aR = coefTempo(liberacao, this.taxa)
  }

  reiniciar() {
    this.env = 0
  }

  processar(L, R, n) {
    let { env } = this
    for (let i = 0; i < n; i += 1) {
      const nivel = Math.max(Math.abs(L[i]), Math.abs(R[i]))
      const x = nivel > 1e-6 ? 20 * Math.log10(nivel) : -120
      const gr = x < this.limiar ? Math.max(this.alcance, (x - this.limiar) * (this.razao - 1)) : 0
      // Abre rápido (ataque) e fecha devagar (liberação).
      env = gr > env ? this.aA * env + (1 - this.aA) * gr : this.aR * env + (1 - this.aR) * gr
      const g = 10 ** (env / 20)
      L[i] *= g
      R[i] *= g
    }
    this.env = env
  }
}

/** Noise gate: fecha (abaixa até `alcance`) quando o som fica abaixo do limiar. */
export class Portao {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    this.env = 0
    this.g = 1
    this.segura = 0
    this.configurar({})
  }

  configurar({ limiar = -45, ataque = 2, segurar = 60, liberacao = 120, alcance = -60 }) {
    this.abre = 10 ** (limiar / 20)
    this.fecha = 10 ** ((limiar - 4) / 20) // histerese: não fica abrindo e fechando
    this.piso = 10 ** (alcance / 20)
    this.aA = coefTempo(ataque, this.taxa)
    this.aR = coefTempo(liberacao, this.taxa)
    this.segurarAmostras = Math.round((segurar / 1000) * this.taxa)
    this.det = coefTempo(5, this.taxa)
  }

  reiniciar() {
    this.env = 0
    this.g = 1
    this.segura = 0
    this.aberto = false
  }

  processar(L, R, n) {
    let { env, g, segura } = this
    for (let i = 0; i < n; i += 1) {
      const nivel = Math.max(Math.abs(L[i]), Math.abs(R[i]))
      env = nivel > env ? nivel : this.det * env + (1 - this.det) * nivel
      if (env > this.abre) {
        this.aberto = true
        segura = this.segurarAmostras
      } else if (env < this.fecha) {
        if (segura > 0) segura -= 1
        else this.aberto = false
      }
      const alvo = this.aberto ? 1 : this.piso
      g = alvo > g ? this.aA * g + (1 - this.aA) * alvo : this.aR * g + (1 - this.aR) * alvo
      L[i] *= g
      R[i] *= g
    }
    this.env = env
    this.g = g
    this.segura = segura
  }
}

/**
 * Limitador com antecipação: o ganho começa a cair `antecipacao` ms antes do
 * pico chegar, então nada passa do teto (sem estalo). Atrasa o som nesse tanto.
 */
export class Limitador {
  constructor(taxa = TAXA, antecipacaoMs = 5) {
    this.taxa = taxa
    this.la = Math.max(1, Math.round((antecipacaoMs / 1000) * taxa))
    this.atL = new Float32Array(this.la)
    this.atR = new Float32Array(this.la)
    this.picos = new Float32Array(this.la)
    this.i = 0
    this.g = 1
    this.configurar({})
  }

  get latencia() {
    return this.la
  }

  configurar({ teto = -1, liberacao = 80, ganho = 0 }) {
    this.teto = 10 ** (teto / 20)
    this.entrada = 10 ** (ganho / 20)
    this.aR = coefTempo(liberacao, this.taxa)
    this.aA = coefTempo((this.la / this.taxa) * 1000 * 0.35, this.taxa)
  }

  reiniciar() {
    this.atL.fill(0)
    this.atR.fill(0)
    this.picos.fill(0)
    this.i = 0
    this.g = 1
  }

  processar(L, R, n) {
    const { atL, atR, picos, la, teto, entrada } = this
    let { i: pos, g } = this
    for (let k = 0; k < n; k += 1) {
      const xl = L[k] * entrada
      const xr = R[k] * entrada
      picos[pos] = Math.max(Math.abs(xl), Math.abs(xr))
      // Maior pico da janela de antecipação (janela curta: varredura direta).
      let max = 0
      for (let j = 0; j < la; j += 1) if (picos[j] > max) max = picos[j]
      const alvo = max > teto ? teto / max : 1
      g = alvo < g ? this.aA * g + (1 - this.aA) * alvo : this.aR * g + (1 - this.aR) * alvo
      const sl = atL[pos]
      const sr = atR[pos]
      atL[pos] = xl
      atR[pos] = xr
      pos = pos + 1 === la ? 0 : pos + 1
      // Trava final: a amostra que sai nunca passa do teto.
      const m = Math.max(Math.abs(sl), Math.abs(sr))
      const gg = m * g > teto ? teto / m : g
      L[k] = sl * gg
      R[k] = sr * gg
    }
    this.i = pos
    this.g = g
  }
}

/* ─── STFT (análise e síntese com sobreposição) ───────────────────────────── */

/**
 * Processa o som quadro a quadro no domínio da frequência. `aoQuadro(re, im,
 * canal)` recebe o espectro (n pontos) e pode mudá-lo. Aceita qualquer salto:
 * a saída é dividida pela soma das janelas ao quadrado em cada posição
 * (síntese WOLA exata). Atraso = n amostras.
 */
export class Stft {
  constructor(n, salto, aoQuadro) {
    this.n = n
    this.salto = Math.round(salto)
    this.aoQuadro = aoQuadro
    this.f = fft(n)
    this.janela = hann(n)
    this.entrada = [new Float32Array(n), new Float32Array(n)]
    this.acumulado = [new Float32Array(n), new Float32Array(n)]
    this.soma = new Float32Array(n)
    this.re = new Float64Array(n)
    this.im = new Float64Array(n)
    this.reiniciar()
  }

  get latencia() {
    return this.n
  }

  /** Muda o salto a partir do próximo quadro (a normalização acompanha). */
  mudarSalto(salto) {
    this.saltoNovo = Math.max(16, Math.min(this.n, Math.round(salto)))
  }

  reiniciar() {
    this.entrada.forEach((b) => b.fill(0))
    this.acumulado.forEach((b) => b.fill(0))
    this.soma.fill(0)
    this.preenchido = 0 // amostras novas desde o último quadro
    this.lidos = 0 // amostras já entregues do acumulado
  }

  quadro() {
    const N = this.n
    const h = this.salto
    const { entrada, acumulado, soma, janela, re, im } = this
    // O que já saiu vai embora; o quadro novo entra a partir do começo.
    for (const a of acumulado) {
      a.copyWithin(0, h)
      a.fill(0, N - h)
    }
    soma.copyWithin(0, h)
    soma.fill(0, N - h)
    for (let c = 0; c < 2; c += 1) {
      const e = entrada[c]
      for (let k = 0; k < N; k += 1) {
        re[k] = e[k] * janela[k]
        im[k] = 0
      }
      this.f.transformar(re, im)
      this.aoQuadro(re, im, c)
      this.f.transformar(re, im, true)
      const a = acumulado[c]
      for (let k = 0; k < N; k += 1) a[k] += re[k] * janela[k]
    }
    for (let k = 0; k < N; k += 1) soma[k] += janela[k] * janela[k]
    for (const e of entrada) e.copyWithin(0, h)
    this.preenchido = 0
    this.lidos = 0
    if (this.saltoNovo) {
      this.salto = this.saltoNovo
      this.saltoNovo = 0
    }
  }

  processar(L, R, n) {
    const N = this.n
    const [eL, eR] = this.entrada
    const [aL, aR] = this.acumulado
    const { soma } = this
    for (let i = 0; i < n; i += 1) {
      const pos = N - this.salto + this.preenchido
      eL[pos] = L[i]
      eR[pos] = R[i]
      this.preenchido += 1
      const s = soma[this.lidos]
      const d = s > 0.05 ? s : 0.05
      L[i] = aL[this.lidos] / d
      R[i] = aR[this.lidos] / d
      this.lidos += 1
      if (this.preenchido >= this.salto) this.quadro()
    }
  }
}

/* ─── Reamostragem (sinc janelada) ────────────────────────────────────────── */

const MEIA = 8 // pontos de cada lado do núcleo
const LARGURA = MEIA * 2
const FASES = 512
let tabelaSinc = null
/** Tabela do núcleo: linha f, coluna k ↔ distância x = k − MEIA + 1 − f/FASES. */
function sinc() {
  if (tabelaSinc) return tabelaSinc
  tabelaSinc = new Float32Array((FASES + 1) * LARGURA)
  for (let f = 0; f <= FASES; f += 1) {
    for (let k = 0; k < LARGURA; k += 1) {
      const x = k - MEIA + 1 - f / FASES
      const s = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)
      const t = (x + MEIA) / (2 * MEIA) // janela de Blackman sobre o núcleo
      const w = t <= 0 || t >= 1 ? 0 : 0.42 - 0.5 * Math.cos(DOIS_PI * t) + 0.08 * Math.cos(4 * Math.PI * t)
      tabelaSinc[f * LARGURA + k] = s * w
    }
  }
  return tabelaSinc
}
/** Valor do núcleo a `x` amostras de distância (0 fora dele). */
function nucleo(t, x) {
  const u = x + MEIA - 1
  const k = Math.ceil(u)
  if (k < 0 || k >= LARGURA) return 0
  return t[Math.round((k - u) * FASES) * LARGURA + k]
}

/**
 * Lê uma sequência a outra velocidade: cada amostra de saída avança `fator`
 * amostras da entrada (2 = uma oitava acima, metade do tempo). A entrada vem
 * de `fonte(L, R, n)`, sob demanda. Com fator > 1 o núcleo alarga (corta os
 * agudos que dobrariam).
 */
export class Reamostrador {
  constructor(fonte) {
    this.fonte = fonte
    this.cap = 1 << 15
    this.L = new Float32Array(this.cap)
    this.R = new Float32Array(this.cap)
    this.reiniciar()
  }

  /** Atraso do núcleo, em amostras da entrada. */
  static get meia() {
    return MEIA
  }

  reiniciar() {
    this.L.fill(0)
    this.R.fill(0)
    // Histórico de zeros: antes do começo não há som.
    this.base = -64 // índice absoluto de L[0]
    this.fim = 64 // amostras guardadas
    this.pos = 0 // posição (absoluta, fracionária) da próxima leitura
  }

  garantir(ate) {
    while (this.base + this.fim <= ate) {
      const pedaco = 1024
      if (this.fim + pedaco > this.cap) {
        // Joga fora o que ficou para trás (mantém o histórico do núcleo).
        const manter = Math.max(0, Math.floor(this.pos) - this.base - 256)
        this.L.copyWithin(0, manter, this.fim)
        this.R.copyWithin(0, manter, this.fim)
        this.fim -= manter
        this.base += manter
        if (this.fim + pedaco > this.cap) {
          this.cap *= 2
          const nl = new Float32Array(this.cap)
          const nr = new Float32Array(this.cap)
          nl.set(this.L.subarray(0, this.fim))
          nr.set(this.R.subarray(0, this.fim))
          this.L = nl
          this.R = nr
        }
      }
      this.fonte(this.L.subarray(this.fim, this.fim + pedaco), this.R.subarray(this.fim, this.fim + pedaco), pedaco)
      this.fim += pedaco
    }
  }

  ler(L, R, n, fator) {
    const t = sinc()
    if (fator === 1 && Number.isInteger(this.pos)) {
      // Caso comum (sem mudança): cópia direta.
      this.garantir(this.pos + n + 1)
      const j = this.pos - this.base
      L.set(this.L.subarray(j, j + n))
      R.set(this.R.subarray(j, j + n))
      this.pos += n
      return
    }
    const esticar = fator > 1 ? fator : 1
    const alcance = Math.ceil(MEIA * esticar)
    for (let i = 0; i < n; i += 1) {
      const p = this.pos
      const ip = Math.floor(p)
      const frac = p - ip
      this.garantir(ip + alcance + 1)
      let sl = 0
      let sr = 0
      if (esticar === 1) {
        const o = Math.round(frac * FASES) * LARGURA
        const j0 = ip - MEIA + 1 - this.base
        for (let k = 0; k < LARGURA; k += 1) {
          const w = t[o + k]
          sl += this.L[j0 + k] * w
          sr += this.R[j0 + k] * w
        }
      } else {
        let soma = 0
        for (let k = -alcance + 1; k <= alcance; k += 1) {
          const w = nucleo(t, (k - frac) / esticar)
          if (!w) continue
          const j = ip + k - this.base
          sl += this.L[j] * w
          sr += this.R[j] * w
          soma += w
        }
        if (soma > 1e-9) {
          sl /= soma
          sr /= soma
        }
      }
      L[i] = sl
      R[i] = sr
      this.pos += fator
    }
  }
}

/* ─── WSOLA: esticar o tempo sem mudar o tom ──────────────────────────────── */

/**
 * Overlap-add por similaridade de forma de onda (Verhelst & Roelands). A
 * cada meio quadro de saída, procura perto da posição nominal da entrada o
 * trecho que melhor continua o anterior (correlação) e soma com janela de
 * Hann. `ritmo` > 1 acelera (dura menos), < 1 desacelera; o tom não muda.
 *
 * A entrada é de acesso livre: `ler(pos, n, L, R)` copia n amostras a partir
 * da posição inteira `pos` (fora do som, zeros). A saída m corresponde à
 * entrada origem + m·ritmo.
 */
export class Wsola {
  constructor(ler, taxa = TAXA, { quadroMs = 40, buscaMs = 12 } = {}) {
    this.lerEntrada = ler
    this.N = Math.round((quadroMs / 1000) * taxa) & ~1
    this.H = this.N / 2
    this.busca = Math.round((buscaMs / 1000) * taxa)
    this.janela = hann(this.N)
    const m = this.N + this.busca * 2 + 4
    this.eL = new Float32Array(m)
    this.eR = new Float32Array(m)
    this.mono = new Float32Array(m)
    this.ref = new Float32Array(this.H)
    this.acL = new Float32Array(this.N)
    this.acR = new Float32Array(this.N)
    this.saidaL = new Float32Array(this.H)
    this.saidaR = new Float32Array(this.H)
    this.ritmo = 1
    this.posicionar(0)
  }

  /** Começa a produzir a partir da posição `pos` da entrada (em amostras). */
  posicionar(pos) {
    this.acL.fill(0)
    this.acR.fill(0)
    this.anterior = null
    // Quadro "−1" só para a saída 0 já sair inteira (sem subir do zero).
    this.nominal = pos - this.H * this.ritmo
    this.colocar()
    this.colocar()
  }

  /** Desliza o acumulado meio quadro e soma o próximo quadro; o meio quadro pronto vai para a saída. */
  colocar() {
    const { N, H, acL, acR, janela } = this
    acL.copyWithin(0, H)
    acR.copyWithin(0, H)
    acL.fill(0, N - H)
    acR.fill(0, N - H)
    const nominal = Math.round(this.nominal)
    const real = this.anterior === null || this.busca === 0 ? nominal : this.buscar(nominal)
    this.lerEntrada(real, N, this.eL, this.eR)
    for (let i = 0; i < N; i += 1) {
      acL[i] += this.eL[i] * janela[i]
      acR[i] += this.eR[i] * janela[i]
    }
    this.saidaL.set(acL.subarray(0, H))
    this.saidaR.set(acR.subarray(0, H))
    this.anterior = real
    this.nominal += H * this.ritmo
    this.lido = 0
  }

  /** Posição perto de `nominal` que melhor continua o quadro anterior. */
  buscar(nominal) {
    const { H, busca } = this
    this.lerEntrada(this.anterior + H, H, this.eL, this.eR)
    const ref = this.ref
    for (let i = 0; i < H; i += 1) ref[i] = this.eL[i] + this.eR[i]
    const ini = nominal - busca
    const tot = H + busca * 2
    this.lerEntrada(ini, tot, this.eL, this.eR)
    const mono = this.mono
    for (let i = 0; i < tot; i += 1) mono[i] = this.eL[i] + this.eR[i]
    const avaliar = (d, salto) => {
      let c = 0
      let e = 1e-9
      for (let i = 0; i < H; i += salto) {
        const v = mono[d + i]
        c += v * ref[i]
        e += v * v
      }
      return c / Math.sqrt(e)
    }
    // Busca grossa (de 2 em 2, comparando 1 amostra em 4) e fina em volta do melhor.
    let melhor = busca
    let melhorV = -Infinity
    for (let d = 0; d <= busca * 2; d += 2) {
      const v = avaliar(d, 4)
      if (v > melhorV) {
        melhorV = v
        melhor = d
      }
    }
    const grosso = melhor
    melhorV = -Infinity
    for (let d = Math.max(0, grosso - 2); d <= Math.min(busca * 2, grosso + 2); d += 1) {
      const v = avaliar(d, 1)
      if (v > melhorV) {
        melhorV = v
        melhor = d
      }
    }
    return ini + melhor
  }

  /** Entrega n amostras seguidas da saída esticada. */
  ler(L, R, n) {
    let feito = 0
    while (feito < n) {
      if (this.lido >= this.H) this.colocar()
      const k = Math.min(n - feito, this.H - this.lido)
      L.set(this.saidaL.subarray(this.lido, this.lido + k), feito)
      R.set(this.saidaR.subarray(this.lido, this.lido + k), feito)
      this.lido += k
      feito += k
    }
  }
}

/**
 * Tom e tempo independentes sobre uma entrada de acesso livre:
 *  - `velocidade`: quanto mais rápido o conteúdo passa (2 = metade do tempo);
 *  - `tom`: multiplicador da altura (2 = uma oitava acima).
 * WSOLA estica por velocidade/tom e a reamostragem muda o tom; com tom igual
 * à velocidade (modo "fita"), só reamostra — sem artefato nenhum.
 * A saída m corresponde à entrada inicio + m·velocidade.
 */
export class TomTempo {
  constructor(ler, taxa = TAXA) {
    this.lerEntrada = ler
    this.taxa = taxa
    this.velocidade = 1
    this.tom = 1
    this.wsola = new Wsola(ler, taxa)
    this.res = new Reamostrador((L, R, n) => this.alimentar(L, R, n))
    this.cursor = 0
  }

  get esticar() {
    return Math.abs(this.velocidade / this.tom - 1) > 1e-6
  }

  configurar(velocidade, tom) {
    this.velocidade = velocidade
    this.tom = tom
  }

  posicionar(pos) {
    if (this.esticar) {
      this.wsola.ritmo = this.velocidade / this.tom
      this.wsola.posicionar(pos)
    }
    this.cursor = Math.round(pos)
    this.res.reiniciar()
    // O núcleo da reamostragem centra na amostra: começa já com o histórico certo.
    this.res.pos = 0
  }

  alimentar(L, R, n) {
    if (this.esticar) this.wsola.ler(L, R, n)
    else {
      this.lerEntrada(this.cursor, n, L, R)
      this.cursor += n
    }
  }

  ler(L, R, n) {
    // Esticando: a reamostragem só muda o tom. Sem esticar (tom = velocidade): ela faz tudo.
    this.res.ler(L, R, n, this.tom)
  }
}

/* ─── Efeitos em fluxo construídos sobre as peças acima ───────────────────── */

/**
 * Muda o tom de um som que chega em blocos (sem mudar a duração): WSOLA +
 * reamostragem sobre um histórico da entrada. O atraso é fixo (o do pior
 * caso, duas oitavas abaixo) para a compensação de atraso não mudar quando
 * se mexe no controle.
 */
export class DeslocaTom {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    const N = Math.round(0.04 * taxa)
    this.atraso = Math.ceil(N / 0.25 + N + 0.012 * taxa * 2 + 8 * 4 + 64)
    let cap = 1
    while (cap < this.atraso * 3 + N * 4) cap <<= 1
    this.cap = cap
    this.mask = cap - 1
    this.hL = new Float32Array(cap)
    this.hR = new Float32Array(cap)
    this.escrito = 0 // amostras recebidas
    this.tt = new TomTempo((pos, n, L, R) => this.lerHistorico(pos, n, L, R), taxa)
    this.fator = 1
    this.tt.configurar(1, 1)
    this.tt.posicionar(-this.atraso)
    this.tmpL = new Float32Array(0)
    this.tmpR = new Float32Array(0)
  }

  get latencia() {
    return this.atraso
  }

  lerHistorico(pos, n, L, R) {
    for (let i = 0; i < n; i += 1) {
      const p = pos + i
      if (p < 0 || p >= this.escrito || p < this.escrito - this.cap) {
        L[i] = 0
        R[i] = 0
      } else {
        L[i] = this.hL[p & this.mask]
        R[i] = this.hR[p & this.mask]
      }
    }
  }

  configurar(fator) {
    const f = limitar(fator, 0.25, 4)
    if (Math.abs(f - this.fator) < 1e-6) return
    this.fator = f
    this.tt.configurar(1, f)
    // Recomeça alinhado: a saída seguinte continua correspondendo a (agora − atraso).
    this.tt.posicionar(this.escrito - this.atraso)
  }

  reiniciar() {
    this.hL.fill(0)
    this.hR.fill(0)
    this.escrito = 0
    this.tt.posicionar(-this.atraso)
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      const p = (this.escrito + i) & this.mask
      this.hL[p] = L[i]
      this.hR[p] = R[i]
    }
    this.escrito += n
    if (this.fator === 1) {
      // Sem mudar o tom: só o atraso (mantém a compensação igual).
      this.lerHistorico(this.escrito - n - this.atraso, n, L, R)
      return
    }
    this.tt.ler(L, R, n)
  }
}

/** Envelope espectral (cepstro suavizado) de um espectro de magnitude em log. */
function envelopeCepstral(logm, saida, f, lifter, re, im) {
  const N = f.n
  for (let k = 0; k < N; k += 1) {
    re[k] = logm[k <= N / 2 ? k : N - k]
    im[k] = 0
  }
  f.transformar(re, im, true)
  for (let k = lifter + 1; k < N - lifter; k += 1) {
    re[k] = 0
    im[k] = 0
  }
  f.transformar(re, im)
  for (let k = 0; k <= N / 2; k += 1) saida[k] = re[k]
}

/**
 * Formantes: desloca o "timbre" (a forma do trato vocal) sem mexer no tom.
 * Estima o envelope espectral pelo cepstro e o redesenha esticado por
 * `fator` (> 1 = voz mais "fina"/menor, < 1 = maior/mais "grossa").
 */
export class Formantes {
  constructor(taxa = TAXA) {
    this.N = 2048
    this.fator = 1
    this.lifter = Math.round(0.0008 * taxa)
    const m = this.N / 2 + 1
    this.logm = new Float64Array(m)
    this.env = new Float64Array(m)
    this.re2 = new Float64Array(this.N)
    this.im2 = new Float64Array(this.N)
    this.f = fft(this.N)
    this.stft = new Stft(this.N, this.N / 4, (re, im) => this.quadro(re, im))
  }

  get latencia() {
    return this.stft.latencia
  }

  configurar(fator) {
    this.fator = limitar(fator, 0.5, 2)
  }

  reiniciar() {
    this.stft.reiniciar()
  }

  quadro(re, im) {
    if (Math.abs(this.fator - 1) < 1e-4) return
    const N = this.N
    const meio = N / 2
    const { logm, env } = this
    for (let k = 0; k <= meio; k += 1) logm[k] = Math.log(Math.hypot(re[k], im[k]) + 1e-9)
    envelopeCepstral(logm, env, this.f, this.lifter, this.re2, this.im2)
    const a = this.fator
    for (let k = 0; k <= meio; k += 1) {
      // Envelope novo em k = envelope antigo em k/a (interpolado).
      const x = k / a
      const i = Math.floor(x)
      const novo = i >= meio ? env[meio] : env[i] + (env[i + 1] - env[i]) * (x - i)
      const g = Math.exp(limitar(novo - env[k], -3, 3))
      re[k] *= g
      im[k] *= g
      if (k > 0 && k < meio) {
        re[N - k] *= g
        im[N - k] *= g
      }
    }
  }

  processar(L, R, n) {
    this.stft.processar(L, R, n)
  }
}

/** Robotização: zera as fases a cada quadro; o salto entre quadros vira o tom do robô. */
export class Robo {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    // Fase zerada, mas com o pulso no MEIO do quadro (fase linear de N/2), onde a janela é máxima.
    this.stft = new Stft(1024, taxa / 120, (re, im) => {
      for (let k = 0; k < 1024; k += 1) {
        const m = Math.hypot(re[k], im[k])
        re[k] = k & 1 ? -m : m
        im[k] = 0
      }
    })
  }

  get latencia() {
    return this.stft.latencia
  }

  configurar(hz) {
    this.stft.mudarSalto(this.taxa / limitar(hz, 45, 400))
  }

  reiniciar() {
    this.stft.reiniciar()
  }

  processar(L, R, n) {
    this.stft.processar(L, R, n)
  }
}

export const N_RUIDO = 2048

/**
 * Redução de ruído espectral. Com `perfil` (magnitudes do ruído, N/2+1
 * valores, medidas num trecho só de ruído), subtrai aquele ruído; sem
 * perfil, estima o chão de ruído sozinho (estatística de mínimos). O ganho
 * de cada faixa é suavizado no tempo e na frequência para não sobrar
 * "ruído musical".
 */
export class ReducaoRuido {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    const m = N_RUIDO / 2 + 1
    this.ruido = [new Float32Array(m), new Float32Array(m)]
    // Estatística de mínimos (Martin): magnitude suavizada, mínimo de cada
    // meio segundo e o menor dos últimos 3 s = chão de ruído.
    this.suave = [new Float32Array(m), new Float32Array(m)]
    this.minAtual = [new Float32Array(m), new Float32Array(m)]
    this.minimos = [Array.from({ length: 6 }, () => new Float32Array(m)), Array.from({ length: 6 }, () => new Float32Array(m))]
    this.porJanela = Math.max(4, Math.round((0.5 * taxa) / (N_RUIDO / 4)))
    this.ganho = [new Float32Array(m).fill(1), new Float32Array(m).fill(1)]
    this.limpo = [new Float64Array(m), new Float64Array(m)] // potência limpa estimada no quadro anterior
    this.g = new Float32Array(m)
    this.quadros = 0
    this.stft = new Stft(N_RUIDO, N_RUIDO / 4, (re, im, c) => this.quadro(re, im, c))
    this.configurar({})
    this.reiniciar()
  }

  get latencia() {
    return this.stft.latencia
  }

  configurar({ reducao = 18, sensibilidade = 2, suavizar = 0.6, perfil = null }) {
    this.piso = 10 ** (-reducao / 20)
    this.sens = sensibilidade
    // Suavidade: quanto a estimativa da SNR se apoia no quadro anterior (menos "ruído musical").
    this.alfa = 0.9 + limitar(suavizar, 0, 1) * 0.08
    this.suav = limitar(suavizar, 0, 0.95) * 0.5
    if (perfil && perfil.length === N_RUIDO / 2 + 1) {
      this.perfil = Float32Array.from(perfil)
    } else this.perfil = null
  }

  reiniciar() {
    this.ruido.forEach((r) => r.fill(0))
    this.suave.forEach((r) => r.fill(0))
    this.minAtual.forEach((r) => r.fill(Infinity))
    this.minimos.forEach((l) => l.forEach((r) => r.fill(Infinity)))
    this.ganho.forEach((g) => g.fill(1))
    this.limpo.forEach((g) => g.fill(0))
    this.quadros = 0
    this.stft.reiniciar()
  }

  quadro(re, im, c) {
    const N = N_RUIDO
    const meio = N / 2
    const ruido = this.perfil ?? this.ruido[c]
    const ganho = this.ganho[c]
    const g = this.g
    if (c === 0) this.quadros += 1
    const fecharJanela = !this.perfil && this.quadros % this.porJanela === 0
    for (let k = 0; k <= meio; k += 1) {
      const mag = Math.hypot(re[k], im[k])
      if (!this.perfil) {
        const sv = this.suave[c]
        sv[k] = this.quadros <= 1 ? mag : sv[k] * 0.7 + mag * 0.3
        const ma = this.minAtual[c]
        if (sv[k] < ma[k]) ma[k] = sv[k]
        let menor = ma[k]
        for (const j of this.minimos[c]) if (j[k] < menor) menor = j[k]
        // O mínimo subestima a média do ruído: compensa (≈ 1,5×).
        this.ruido[c][k] = menor * 2
      }
      // Wiener com SNR "decidida pela anterior" (Ephraim–Malah): quase sem ruído musical.
      const pr = ruido[k] * ruido[k] * this.sens + 1e-12
      const pos = (mag * mag) / pr
      const lim = this.limpo[c]
      const prio = this.alfa * (lim[k] / pr) + (1 - this.alfa) * Math.max(pos - 1, 0)
      const alvo = Math.max(this.piso, prio / (1 + prio))
      ganho[k] = alvo > ganho[k] ? alvo : ganho[k] * this.suav + alvo * (1 - this.suav)
      lim[k] = ganho[k] * ganho[k] * mag * mag
    }
    if (fecharJanela) {
      // Meio segundo fechado: o mínimo dele entra na lista dos últimos 3 s.
      const lista = this.minimos[c]
      const velho = lista.shift()
      velho.set(this.minAtual[c])
      lista.push(velho)
      this.minAtual[c].fill(Infinity)
    }
    // Suaviza entre faixas vizinhas.
    for (let k = 0; k <= meio; k += 1) g[k] = (ganho[Math.max(0, k - 1)] + 2 * ganho[k] + ganho[Math.min(meio, k + 1)]) / 4
    for (let k = 0; k <= meio; k += 1) {
      re[k] *= g[k]
      im[k] *= g[k]
      if (k > 0 && k < meio) {
        re[N - k] *= g[k]
        im[N - k] *= g[k]
      }
    }
  }

  processar(L, R, n) {
    this.stft.processar(L, R, n)
  }
}

/** Perfil de ruído (magnitude média por faixa) de um trecho mono só com ruído. */
export function medirPerfilRuido(dados) {
  const N = N_RUIDO
  const f = fft(N)
  const w = hann(N)
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  const soma = new Float64Array(N / 2 + 1)
  let quadros = 0
  for (let ini = 0; ini + N <= dados.length; ini += N / 4) {
    for (let k = 0; k < N; k += 1) {
      re[k] = dados[ini + k] * w[k]
      im[k] = 0
    }
    f.transformar(re, im)
    for (let k = 0; k <= N / 2; k += 1) soma[k] += Math.hypot(re[k], im[k])
    quadros += 1
  }
  if (!quadros) return null
  return Array.from(soma, (v) => Math.round((v / quadros) * 1e5) / 1e5)
}

/**
 * Processa em blocos de B amostras vendo C amostras de cada lado (para
 * detectar algo que cruza a borda do bloco). Atraso fixo de B + C.
 * fn(buffer de B + 2C, C, B) muda o miolo [C, C + B) no lugar.
 */
export class ComContexto {
  constructor(B, C, fn) {
    this.B = B
    this.C = C
    this.fn = fn
    this.e = [new Float32Array(B + 2 * C), new Float32Array(B + 2 * C)]
    this.s = [new Float32Array(B), new Float32Array(B)]
    this.tmp = new Float32Array(B + 2 * C)
    this.reiniciar()
  }

  get latencia() {
    return this.B + this.C
  }

  reiniciar() {
    this.e.forEach((b) => b.fill(0))
    this.s.forEach((b) => b.fill(0))
    this.w = this.C
    this.r = this.B
  }

  processar(L, R, n) {
    const { B, C } = this
    const [eL, eR] = this.e
    for (let i = 0; i < n; i += 1) {
      eL[this.w] = L[i]
      eR[this.w] = R[i]
      this.w += 1
      L[i] = this.r < B ? this.s[0][this.r] : 0
      R[i] = this.r < B ? this.s[1][this.r] : 0
      this.r += 1
      if (this.w === B + 2 * C) {
        for (let c = 0; c < 2; c += 1) {
          this.tmp.set(this.e[c])
          this.fn(this.tmp, C, B)
          this.s[c].set(this.tmp.subarray(C, C + B))
          this.e[c].copyWithin(0, B)
        }
        this.w = 2 * C
        this.r = 0
      }
    }
  }
}

/** Preenche [a, b] com uma curva de Hermite cúbica que continua a inclinação dos lados. */
function emendar(x, a, b) {
  const ya = x[a]
  const yb = x[b]
  const len = b - a
  const m0 = (x[a] - x[a - 1]) * len
  const m1 = (x[b + 1] - x[b]) * len
  for (let i = a + 1; i < b; i += 1) {
    const t = (i - a) / len
    const t2 = t * t
    const t3 = t2 * t
    x[i] = (2 * t3 - 3 * t2 + 1) * ya + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * yb + (t3 - t2) * m1
  }
}

/** Remove cliques e estalos: picos isolados na segunda diferença, refeitos por interpolação. */
export function tirarCliques(x, C, B, { sensibilidade = 5, maximo = 100 } = {}) {
  const fim = C + B
  const n = x.length
  const d = new Float32Array(n)
  let soma = 0
  for (let i = 1; i < n - 1; i += 1) {
    d[i] = Math.abs(x[i + 1] - 2 * x[i] + x[i - 1])
    soma += d[i]
  }
  const media = soma / Math.max(1, n - 2)
  if (media < 1e-7) return
  const limiar = media * (14 - limitar(sensibilidade, 1, 10))
  let i = C
  while (i < fim) {
    if (d[i] <= limiar) {
      i += 1
      continue
    }
    let j = i
    let ultimo = i
    // Junta marcas próximas (um clique tem várias amostras fora da curva).
    while (j < Math.min(n - 3, fim + C - 4) && j - ultimo < 8) {
      if (d[j] > limiar) ultimo = j
      j += 1
    }
    const a = Math.max(2, i - 3)
    const b = Math.min(n - 3, ultimo + 3)
    if (b - a <= maximo) emendar(x, a, b)
    i = ultimo + 1
  }
}

/** Refaz picos cortados (clipping): trechos colados no máximo viram uma curva que passa por cima. */
export function refazerCortes(x, C, B, { tolerancia = 0.002 } = {}) {
  let pico = 0
  for (let i = 0; i < x.length; i += 1) pico = Math.max(pico, Math.abs(x[i]))
  if (pico < 0.05) return
  const nivel = pico * (1 - tolerancia)
  const fim = C + B
  let i = Math.max(2, C - 32)
  while (i < fim) {
    if (Math.abs(x[i]) < nivel) {
      i += 1
      continue
    }
    const sinal = Math.sign(x[i])
    let j = i
    while (j < x.length - 2 && Math.abs(x[j]) >= nivel && Math.sign(x[j]) === sinal) j += 1
    if (j - i >= 2 && i - 1 >= 1 && j < x.length - 1) emendar(x, i - 1, j)
    i = j + 1
  }
}
