/**
 * Catálogo de efeitos do editor de áudio: cada um tem parâmetros (com
 * limites, unidade e valor padrão) e cria um processador real (dsp.js).
 * Os efeitos de voz são combinações de peças (tom, formantes, filtros,
 * distorção, reverb…) com controles próprios.
 *
 * Um efeito numa cadeia é { id, tipo, ativo, p: { ...parâmetros } }.
 */
import {
  Atraso,
  Biquads,
  ComContexto,
  Compressor,
  DeslocaTom,
  Expansor,
  Formantes,
  Limitador,
  Portao,
  ReducaoRuido,
  Reverb,
  Robo,
  TAXA,
  aleatorio,
  coefBiquad,
  coefsInclinacao,
  dbParaGanho,
  limitar,
  magnitudeBiquad,
  ondaLfo,
  refazerCortes,
  tirarCliques,
} from './dsp.js'
import { m, mc, t, tagIdioma } from '../../../i18n/index.js'

const DOIS_PI = Math.PI * 2
const st = (s) => 2 ** (s / 12)

/* ─── Processadores simples ───────────────────────────────────────────────── */

/** Vários processadores em série (atraso total = soma). */
class Serie {
  constructor(procs) {
    this.procs = procs
  }

  get latencia() {
    return this.procs.reduce((s, p) => s + (p.latencia ?? 0), 0)
  }

  reiniciar() {
    this.procs.forEach((p) => p.reiniciar?.())
  }

  processar(L, R, n) {
    for (const p of this.procs) p.processar(L, R, n)
  }
}

/** Mistura seco/molhado com o seco atrasado igual ao processado. */
class Misturar {
  constructor(proc, taxa) {
    this.proc = proc
    this.mistura = 1
    this.dL = new Atraso(taxa * 0.5)
    this.dR = new Atraso(taxa * 0.5)
    this.sL = new Float32Array(0)
    this.sR = new Float32Array(0)
  }

  get latencia() {
    return this.proc.latencia ?? 0
  }

  reiniciar() {
    this.proc.reiniciar?.()
    this.dL.reiniciar()
    this.dR.reiniciar()
  }

  processar(L, R, n) {
    const m = this.mistura
    if (this.sL.length < n) {
      this.sL = new Float32Array(n)
      this.sR = new Float32Array(n)
    }
    const lat = this.latencia
    for (let i = 0; i < n; i += 1) {
      this.dL.escrever(L[i])
      this.dR.escrever(R[i])
      this.sL[i] = this.dL.ler(lat + 1)
      this.sR[i] = this.dR.ler(lat + 1)
    }
    if (m <= 0) {
      // Desligado (mistura 0): o processador continua andando para não estalar ao voltar.
      this.proc.processar(L, R, n)
      L.set(this.sL.subarray(0, n))
      R.set(this.sR.subarray(0, n))
      return
    }
    this.proc.processar(L, R, n)
    if (m >= 1) return
    for (let i = 0; i < n; i += 1) {
      L[i] = this.sL[i] * (1 - m) + L[i] * m
      R[i] = this.sR[i] * (1 - m) + R[i] * m
    }
  }
}

/** Ganho fixo. */
class Ganho {
  constructor() {
    this.g = 1
  }

  processar(L, R, n) {
    if (this.g === 1) return
    for (let i = 0; i < n; i += 1) {
      L[i] *= this.g
      R[i] *= this.g
    }
  }
}

/** Eco / delay com retorno filtrado e opção de pingue-pongue. */
class Eco {
  constructor(taxa) {
    this.taxa = taxa
    this.dL = new Atraso(taxa * 2.2)
    this.dR = new Atraso(taxa * 2.2)
    this.lpL = 0
    this.lpR = 0
    this.configurar({})
  }

  configurar({ tempo = 300, retorno = 0.4, mistura = 0.35, pingPong = false, abafar = 6000 }) {
    this.t = limitar((tempo / 1000) * this.taxa, 1, this.taxa * 2)
    this.fb = limitar(retorno, 0, 0.97)
    this.molhado = limitar(mistura, 0, 1)
    this.seco = 1 - Math.max(0, this.molhado - 0.5)
    this.pp = pingPong
    this.a = 1 - Math.exp((-DOIS_PI * abafar) / this.taxa)
  }

  reiniciar() {
    this.dL.reiniciar()
    this.dR.reiniciar()
    this.lpL = 0
    this.lpR = 0
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      const eL = this.dL.ler(this.t)
      const eR = this.dR.ler(this.t)
      this.lpL += this.a * (eL - this.lpL)
      this.lpR += this.a * (eR - this.lpR)
      if (this.pp) {
        this.dL.escrever((L[i] + R[i]) * 0.5 + this.lpR * this.fb)
        this.dR.escrever(this.lpL * this.fb)
      } else {
        this.dL.escrever(L[i] + this.lpL * this.fb)
        this.dR.escrever(R[i] + this.lpR * this.fb)
      }
      L[i] = L[i] * this.seco + eL * this.molhado
      R[i] = R[i] * this.seco + eR * this.molhado
    }
  }
}

/** Atraso modulado: chorus (várias vozes), flanger (curto com retorno) e vibrato (só o molhado). */
class Modulado {
  constructor(taxa, modo) {
    this.taxa = taxa
    this.modo = modo
    this.dL = new Atraso(taxa * 0.08)
    this.dR = new Atraso(taxa * 0.08)
    this.fase = 0
    this.fbL = 0
    this.fbR = 0
    this.configurar({})
  }

  configurar({ taxa = 0.8, profundidade = 0.4, atraso = 20, retorno = 0, mistura = 0.5, forma = 'seno' }) {
    const ms = this.taxa / 1000
    this.inc = taxa / this.taxa
    this.base = Math.max(1, atraso * ms)
    const maxProf = this.modo === 'vibrato' ? 3 : this.modo === 'flanger' ? atraso * 0.95 : 8
    this.prof = limitar(profundidade, 0, 1) * maxProf * ms
    this.fb = limitar(retorno, -0.95, 0.95)
    this.m = limitar(mistura, 0, 1)
    this.forma = forma
  }

  reiniciar() {
    this.dL.reiniciar()
    this.dR.reiniciar()
    this.fase = 0
    this.fbL = 0
    this.fbR = 0
  }

  processar(L, R, n) {
    const vozes = this.modo === 'chorus' ? 3 : 1
    for (let i = 0; i < n; i += 1) {
      const xl = L[i]
      const xr = R[i]
      this.dL.escrever(xl + this.fbL * this.fb)
      this.dR.escrever(xr + this.fbR * this.fb)
      let wl = 0
      let wr = 0
      for (let v = 0; v < vozes; v += 1) {
        const f = (this.fase + v / vozes) % 1
        const ml = ondaLfo(this.forma, f)
        const mr = ondaLfo(this.forma, (f + 0.25) % 1)
        const vb = this.base + (this.modo === 'chorus' ? v * 0.004 * this.taxa : 0)
        wl += this.dL.ler(vb + this.prof * (0.5 + 0.5 * ml) + 1)
        wr += this.dR.ler(vb + this.prof * (0.5 + 0.5 * mr) + 1)
      }
      wl /= vozes
      wr /= vozes
      this.fbL = wl
      this.fbR = wr
      if (this.modo === 'vibrato') {
        L[i] = wl
        R[i] = wr
      } else {
        L[i] = xl * (1 - this.m * 0.5) + wl * this.m
        R[i] = xr * (1 - this.m * 0.5) + wr * this.m
      }
      this.fase += this.inc
      if (this.fase >= 1) this.fase -= 1
    }
  }
}

/** Phaser: passa-tudos de 1ª ordem varridos pelo LFO, com retorno. */
class Phaser {
  constructor(taxa) {
    this.taxa = taxa
    this.estados = [new Float64Array(24), new Float64Array(24)]
    this.fase = 0
    this.ultimo = [0, 0]
    this.configurar({})
  }

  configurar({ taxa = 0.5, profundidade = 0.8, estagios = 6, retorno = 0.4, mistura = 0.5, minimo = 300, maximo = 3500 }) {
    this.inc = taxa / this.taxa
    this.prof = limitar(profundidade, 0, 1)
    this.n = Math.round(limitar(estagios, 2, 12))
    this.fb = limitar(retorno, 0, 0.95)
    this.m = limitar(mistura, 0, 1)
    this.fmin = minimo
    this.fmax = maximo
  }

  reiniciar() {
    this.estados.forEach((e) => e.fill(0))
    this.fase = 0
    this.ultimo = [0, 0]
  }

  processar(L, R, n) {
    const canais = [L, R]
    for (let i = 0; i < n; i += 1) {
      for (let c = 0; c < 2; c += 1) {
        const lfo = 0.5 + 0.5 * Math.sin(DOIS_PI * (this.fase + c * 0.25))
        const f = this.fmin * (this.fmax / this.fmin) ** (lfo * this.prof)
        const t = Math.tan((Math.PI * f) / this.taxa)
        const a = (t - 1) / (t + 1)
        const x = canais[c][i]
        let y = x + this.ultimo[c] * this.fb
        const e = this.estados[c]
        for (let s = 0; s < this.n; s += 1) {
          // y = a·x + x[n−1] − a·y[n−1]
          const sx = e[s * 2]
          const sy = e[s * 2 + 1]
          const out = a * y + sx - a * sy
          e[s * 2] = y
          e[s * 2 + 1] = out
          y = out
        }
        this.ultimo[c] = y
        canais[c][i] = x * (1 - this.m * 0.5) + y * this.m
      }
      this.fase += this.inc
      if (this.fase >= 1) this.fase -= 1
    }
  }
}

/** Distorção (suave, dura ou dobra), com tom e volume de saída. */
class Distorcao {
  constructor(taxa) {
    this.taxa = taxa
    this.tom = new Biquads()
    this.dc = new Biquads([coefBiquad('passaAlta', 20, 0.7, 0, taxa)])
    this.configurar({})
  }

  configurar({ drive = 18, tipo = 'suave', tom = 6000, saida = -6, vies = 0 }) {
    this.k = dbParaGanho(drive)
    this.tipo = tipo
    this.saida = dbParaGanho(saida)
    this.vies = vies
    this.tom.definir([coefBiquad('passaBaixa', tom, 0.7, 0, this.taxa)])
    this.norm = tipo === 'suave' ? 1 / Math.tanh(Math.max(1, this.k * 0.5)) : 1
  }

  reiniciar() {
    this.tom.reiniciar()
    this.dc.reiniciar()
  }

  forma(x) {
    const v = x * this.k + this.vies
    if (this.tipo === 'dura') return limitar(v, -1, 1) - limitar(this.vies, -1, 1)
    if (this.tipo === 'dobra') return Math.sin(v) - Math.sin(this.vies)
    return (Math.tanh(v) - Math.tanh(this.vies)) * this.norm
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      L[i] = this.forma(L[i])
      R[i] = this.forma(R[i])
    }
    this.tom.processar(L, R, n)
    this.dc.processar(L, R, n)
    for (let i = 0; i < n; i += 1) {
      L[i] *= this.saida
      R[i] *= this.saida
    }
  }
}

/** Redução de bits e de taxa de amostragem. */
class Bitcrusher {
  constructor(taxa) {
    this.taxa = taxa
    this.fase = 0
    this.hl = 0
    this.hr = 0
    this.configurar({})
  }

  configurar({ bits = 8, taxa = 11025 }) {
    this.niveis = 2 ** (limitar(bits, 1, 16) - 1)
    this.passo = this.taxa / limitar(taxa, 200, this.taxa)
  }

  reiniciar() {
    this.fase = 0
  }

  processar(L, R, n) {
    const q = this.niveis
    for (let i = 0; i < n; i += 1) {
      this.fase += 1
      if (this.fase >= this.passo) {
        this.fase -= this.passo
        this.hl = Math.round(L[i] * q) / q
        this.hr = Math.round(R[i] * q) / q
      }
      L[i] = this.hl
      R[i] = this.hr
    }
  }
}

/** Tremolo: volume oscilando. */
class Tremolo {
  constructor(taxa) {
    this.taxa = taxa
    this.fase = 0
    this.configurar({})
  }

  configurar({ taxa = 5, profundidade = 0.6, forma = 'seno', estereo = false }) {
    this.inc = taxa / this.taxa
    this.prof = limitar(profundidade, 0, 1)
    this.forma = forma
    this.estereo = estereo
  }

  reiniciar() {
    this.fase = 0
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      const gl = 1 - this.prof * (0.5 - 0.5 * ondaLfo(this.forma, this.fase))
      const gr = this.estereo ? 1 - this.prof * (0.5 - 0.5 * ondaLfo(this.forma, (this.fase + 0.5) % 1)) : gl
      L[i] *= gl
      R[i] *= gr
      this.fase += this.inc
      if (this.fase >= 1) this.fase -= 1
    }
  }
}

/** Modulação em anel (voz de robô/dalek, sinos). */
class Anel {
  constructor(taxa) {
    this.taxa = taxa
    this.fase = 0
    this.configurar({})
  }

  configurar({ frequencia = 30, mistura = 1 }) {
    this.inc = frequencia / this.taxa
    this.m = limitar(mistura, 0, 1)
  }

  reiniciar() {
    this.fase = 0
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      const g = 1 - this.m + this.m * Math.sin(DOIS_PI * this.fase)
      L[i] *= g
      R[i] *= g
      this.fase += this.inc
      if (this.fase >= 1) this.fase -= 1
    }
  }
}

/** Largura estéreo (meio/lados) e atraso de Haas (abre até som mono). */
class Estereo {
  constructor(taxa) {
    this.taxa = taxa
    this.d = new Atraso(taxa * 0.05)
    this.configurar({})
  }

  configurar({ largura = 1.5, haas = 0 }) {
    this.l = limitar(largura, 0, 3)
    this.h = (haas / 1000) * this.taxa
  }

  reiniciar() {
    this.d.reiniciar()
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      const m = (L[i] + R[i]) * 0.5
      const s = (L[i] - R[i]) * 0.5 * this.l
      L[i] = m + s
      let r = m - s
      if (this.h >= 1) {
        this.d.escrever(r)
        r = this.d.ler(this.h + 1)
      }
      R[i] = r
    }
  }
}

/** Filtro em pente com retorno (som metálico, de tubo). */
class Pente {
  constructor(taxa) {
    this.taxa = taxa
    this.dL = new Atraso(taxa * 0.05)
    this.dR = new Atraso(taxa * 0.05)
    this.configurar({})
  }

  configurar({ frequencia = 220, retorno = 0.8 }) {
    this.t = limitar(this.taxa / frequencia, 2, this.taxa * 0.045)
    this.fb = limitar(retorno, 0, 0.97)
    this.norm = 1 - this.fb * 0.6
  }

  reiniciar() {
    this.dL.reiniciar()
    this.dR.reiniciar()
  }

  processar(L, R, n) {
    for (let i = 0; i < n; i += 1) {
      const yl = L[i] + this.dL.ler(this.t) * this.fb
      const yr = R[i] + this.dR.ler(this.t) * this.fb
      this.dL.escrever(yl)
      this.dR.escrever(yr)
      L[i] = yl * this.norm
      R[i] = yr * this.norm
    }
  }
}

/** Lo-fi: banda estreita, bits, oscilação de fita, chiado e estalos de disco. */
class LoFi {
  constructor(taxa) {
    this.taxa = taxa
    this.filtro = new Biquads()
    this.crush = new Bitcrusher(taxa)
    this.wow = new Modulado(taxa, 'vibrato')
    this.rnd = aleatorio(7)
    this.configurar({})
  }

  configurar({ banda = 4000, bits = 10, ruido = 0.2, oscilacao = 0.3, estalos = 0.15 }) {
    this.filtro.definir([...coefsInclinacao('passaBaixa', banda, 24, this.taxa), coefBiquad('passaAlta', 180, 0.7, 0, this.taxa)])
    this.crush.configurar({ bits, taxa: this.taxa })
    this.wow.configurar({ taxa: 0.7, profundidade: limitar(oscilacao, 0, 1) * 0.35, atraso: 4 })
    this.ruido = limitar(ruido, 0, 1) * 0.03
    this.estalos = limitar(estalos, 0, 1) * (6 / this.taxa)
    this.osc = oscilacao
  }

  reiniciar() {
    this.filtro.reiniciar()
    this.crush.reiniciar()
    this.wow.reiniciar()
    this.rnd = aleatorio(7)
  }

  processar(L, R, n) {
    if (this.osc > 0) this.wow.processar(L, R, n)
    this.filtro.processar(L, R, n)
    this.crush.processar(L, R, n)
    for (let i = 0; i < n; i += 1) {
      let v = (this.rnd() * 2 - 1) * this.ruido
      if (this.rnd() < this.estalos) v += (this.rnd() * 2 - 1) * 0.35
      L[i] += v
      R[i] += v
    }
  }
}

/** De-esser: reduz só os agudos (o "s" chiado) quando eles passam do limiar. */
class DeEsser {
  constructor(taxa) {
    this.taxa = taxa
    this.agudo = new Biquads()
    this.env = 0
    this.hl = new Float32Array(0)
    this.hr = new Float32Array(0)
    this.configurar({})
  }

  configurar({ frequencia = 6000, limiar = -28, reducao = 12 }) {
    this.agudo.definir([coefBiquad('passaAlta', frequencia, 0.7, 0, this.taxa)])
    this.limiar = limiar
    this.max = reducao
    this.aA = Math.exp(-1 / (0.001 * this.taxa))
    this.aR = Math.exp(-1 / (0.06 * this.taxa))
  }

  reiniciar() {
    this.agudo.reiniciar()
    this.env = 0
  }

  processar(L, R, n) {
    if (this.hl.length < n) {
      this.hl = new Float32Array(n)
      this.hr = new Float32Array(n)
    }
    const { hl, hr } = this
    hl.set(L.subarray(0, n))
    hr.set(R.subarray(0, n))
    this.agudo.processar(hl, hr, n)
    let { env } = this
    for (let i = 0; i < n; i += 1) {
      const nivel = Math.max(Math.abs(hl[i]), Math.abs(hr[i]))
      const x = nivel > 1e-6 ? 20 * Math.log10(nivel) : -120
      const gr = x > this.limiar ? -Math.min(this.max, (x - this.limiar) * 0.75) : 0
      env = gr < env ? this.aA * env + (1 - this.aA) * gr : this.aR * env + (1 - this.aR) * gr
      const g = 10 ** (env / 20)
      // som = graves + agudos·g (graves = som − agudos).
      L[i] = L[i] - hl[i] * (1 - g)
      R[i] = R[i] - hr[i] * (1 - g)
    }
    this.env = env
  }
}

/** Biquads com coeficientes vindos dos parâmetros (filtros e equalizador). */
class Filtro {
  constructor(taxa, coefs) {
    this.taxa = taxa
    this.coefs = coefs
    this.b = new Biquads()
  }

  configurar(p) {
    this.b.definir(this.coefs(p, this.taxa))
  }

  reiniciar() {
    this.b.reiniciar()
  }

  processar(L, R, n) {
    this.b.processar(L, R, n)
  }
}

/* ─── Equalizador ─────────────────────────────────────────────────────────── */

export const FREQS_GRAFICO = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
export const TIPOS_BANDA = [
  { valor: 'graves', rotulo: m('Graves (prateleira)') },
  { valor: 'pico', rotulo: m('Pico') },
  { valor: 'agudos', rotulo: m('Agudos (prateleira)') },
  { valor: 'passaAlta', rotulo: m('Corta graves') },
  { valor: 'passaBaixa', rotulo: m('Corta agudos') },
  { valor: 'notch', rotulo: m('Corte estreito') },
]
export const bandasPadrao = () => [
  { tipo: 'graves', f: 90, g: 0, q: 0.8, ativo: true },
  { tipo: 'pico', f: 250, g: 0, q: 1, ativo: true },
  { tipo: 'pico', f: 1000, g: 0, q: 1, ativo: true },
  { tipo: 'pico', f: 4000, g: 0, q: 1, ativo: true },
  { tipo: 'agudos', f: 10000, g: 0, q: 0.8, ativo: true },
]

/** Coeficientes do equalizador (paramétrico ou gráfico de 10 faixas). */
export function coefsEq(p, taxa = TAXA) {
  if (p.modo === 'grafico') {
    return FREQS_GRAFICO.map((f, i) => ({ f, g: p.grafico?.[i] ?? 0 }))
      .filter((b) => Math.abs(b.g) > 0.01)
      .map((b) => coefBiquad('pico', b.f, 1.41, b.g, taxa))
  }
  return (p.bandas ?? [])
    .filter((b) => b.ativo !== false && (['passaAlta', 'passaBaixa', 'notch'].includes(b.tipo) || Math.abs(b.g) > 0.01))
    .map((b) => coefBiquad(b.tipo, b.f, b.q, b.g, taxa))
}

/** Curva do equalizador em dB nas frequências pedidas (para desenhar). */
export function respostaEq(p, freqs, taxa = TAXA) {
  const coefs = coefsEq(p, taxa)
  return freqs.map((f) => coefs.reduce((db, c) => db + 20 * Math.log10(Math.max(magnitudeBiquad(c, f, taxa), 1e-6)), 0) + (p.ganho ?? 0))
}

const PRESETS_EQ_BANDAS = {
  plano: { rotulo: m('Plano'), g: [0, 0, 0, 0, 0] },
  graves: { rotulo: m('Graves fortes'), g: [7, 2, 0, 0, 0] },
  clareza: { rotulo: m('Voz clara'), g: [-3, -2, 1, 4, 2], f: [100, 300, 1200, 3500, 11000] },
  podcast: { rotulo: m('Podcast'), g: [-2, -3, 1, 3, 1.5], f: [80, 350, 1500, 4000, 12000] },
  estudio: { rotulo: m('Estúdio'), g: [2, -2, 0, 2, 3], f: [80, 400, 1000, 5000, 12000] },
  agudos: { rotulo: m('Agudos fortes'), g: [0, 0, 0, 3, 7] },
  quente: { rotulo: m('Quente'), g: [3, 2, 0, -2, -3] },
  brilhante: { rotulo: m('Brilhante'), g: [-1, 0, 1, 3, 5] },
}
export const PRESETS_EQ = Object.entries(PRESETS_EQ_BANDAS).map(([id, x]) => ({
  id,
  rotulo: x.rotulo,
  bandas: bandasPadrao().map((b, i) => ({ ...b, g: x.g[i], f: x.f?.[i] ?? b.f })),
  grafico: FREQS_GRAFICO.map((f) => {
    // Gráfico: a mesma curva amostrada nas 10 faixas (arredondada a 0,5 dB).
    const bandas = bandasPadrao().map((b, i) => ({ ...b, g: x.g[i], f: x.f?.[i] ?? b.f }))
    const db = respostaEq({ bandas }, [f])[0]
    return Math.round(db * 2) / 2
  }),
}))

/* ─── O catálogo ──────────────────────────────────────────────────────────── */

export const CATEGORIAS = [
  { id: 'voz', rotulo: m('Voz'), icone: 'microfoneVoz' },
  { id: 'audio', rotulo: m('Efeitos'), icone: 'efeitos' },
  { id: 'eq', rotulo: m('EQ e dinâmica'), icone: 'compressor' },
  { id: 'limpeza', rotulo: m('Limpeza'), icone: 'vassoura' },
]

const pct = { unidade: '%', escala: 100 } // guardado 0–1, mostrado 0–100 %
const num = (id, rotulo, min, max, padrao, extra = {}) => ({ id, rotulo, min, max, padrao, passo: extra.passo ?? (max - min > 50 ? 1 : 0.1), ...extra })
const porc = (id, rotulo, padrao) => ({ id, rotulo, min: 0, max: 1, padrao, passo: 0.01, ...pct })
const opcao = (id, rotulo, padrao, opcoes) => ({ id, rotulo, tipo: 'opcao', padrao, opcoes })
const caixa = (id, rotulo, padrao) => ({ id, rotulo, tipo: 'caixa', padrao })

/** Efeito com mistura seco/molhado em volta de um processador. */
function misturado(criar) {
  return (taxa) => {
    const m = new Misturar(criar(taxa), taxa)
    return {
      get latencia() {
        return m.latencia
      },
      configurar(p) {
        m.mistura = p.mistura ?? 1
        m.proc.configurar(p)
      },
      reiniciar: () => m.reiniciar(),
      processar: (L, R, n) => m.processar(L, R, n),
    }
  }
}

/** Composição: peças em série + função que distribui os parâmetros. */
function composto(montar) {
  return (taxa) => {
    const { pecas, configurar } = montar(taxa)
    const serie = new Serie(pecas)
    const m = new Misturar(serie, taxa)
    return {
      get latencia() {
        return m.latencia
      },
      configurar(p) {
        m.mistura = p.mistura ?? 1
        configurar(p)
      },
      reiniciar: () => m.reiniciar(),
      processar: (L, R, n) => m.processar(L, R, n),
    }
  }
}

/** Deslocamento de tom com correção de formantes (voz natural) e ajuste de "corpo". */
function tomComFormantes(taxa) {
  const tom = new DeslocaTom(taxa)
  const formantes = new Formantes(taxa)
  return {
    pecas: [tom, formantes],
    definir(semitons, corpo = 0, manter = true) {
      const P = st(semitons)
      tom.configurar(P)
      // Mudar o tom leva os formantes junto (×P); corrige para ×st(corpo).
      formantes.configurar(manter ? st(corpo) / P : st(corpo))
    },
  }
}

const EFEITOS_LISTA = [
  /* ─── Voz ─────────────────────────────────────────────────────────── */
  {
    id: 'tom',
    categoria: 'voz',
    nome: m('Mudar tom'),
    icone: 'musica',
    descricao: m('Sobe ou desce a voz em semitons e cents, sem mudar a duração.'),
    params: [num('semitons', m('Semitons'), -24, 24, 0, { passo: 1, unidade: 'st', sinal: true }), num('cents', m('Cents'), -100, 100, 0, { passo: 1, unidade: 'ct', sinal: true }), caixa('manterFormantes', m('Voz natural (mantém os formantes)'), true), porc('mistura', m('Mistura'), 1)],
    criar: composto((taxa) => {
      const t = tomComFormantes(taxa)
      return { pecas: t.pecas, configurar: (p) => t.definir(p.semitons + p.cents / 100, 0, p.manterFormantes) }
    }),
  },
  {
    id: 'formante',
    categoria: 'voz',
    nome: m('Formantes'),
    icone: 'onda',
    descricao: m('Muda o timbre (o "tamanho" da voz) sem mexer no tom.'),
    params: [num('deslocamento', m('Deslocamento'), -12, 12, 3, { passo: 0.5, unidade: 'st', sinal: true }), porc('mistura', m('Mistura'), 1)],
    criar: composto((taxa) => {
      const f = new Formantes(taxa)
      return { pecas: [f], configurar: (p) => f.configurar(st(p.deslocamento)) }
    }),
  },
  {
    id: 'vozGrave',
    categoria: 'voz',
    nome: m('Voz grave'),
    icone: 'volume',
    descricao: m('Mais grossa e encorpada.'),
    params: [num('grave', m('Quanto mais grave'), 0, 12, 5, { passo: 0.5, unidade: 'st' }), num('corpo', m('Corpo (formantes)'), -6, 6, -2, { passo: 0.5, unidade: 'st', sinal: true }), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const t = tomComFormantes(taxa)
      return { pecas: t.pecas, configurar: (p) => t.definir(-p.grave, p.corpo) }
    }),
  },
  {
    id: 'vozAguda',
    categoria: 'voz',
    nome: m('Voz aguda'),
    icone: 'volume',
    descricao: m('Mais fina e leve.'),
    params: [num('agudo', m('Quanto mais aguda'), 0, 12, 5, { passo: 0.5, unidade: 'st' }), num('corpo', m('Corpo (formantes)'), -6, 6, 1, { passo: 0.5, unidade: 'st', sinal: true }), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const t = tomComFormantes(taxa)
      return { pecas: t.pecas, configurar: (p) => t.definir(p.agudo, p.corpo) }
    }),
  },
  {
    id: 'vozRobo',
    categoria: 'voz',
    nome: m('Robótica'),
    icone: 'robo',
    descricao: m('Voz de máquina, num tom só.'),
    params: [num('tom', m('Tom do robô'), 50, 300, 110, { unidade: 'Hz' }), num('metal', m('Zumbido metálico'), 0, 200, 0, { unidade: 'Hz' }), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const r = new Robo(taxa)
      const a = new Anel(taxa)
      return {
        pecas: [r, a],
        configurar: (p) => {
          r.configurar(p.tom)
          a.configurar({ frequencia: p.metal || 1, mistura: p.metal > 0 ? 0.6 : 0 })
        },
      }
    }),
  },
  {
    id: 'vozRadio',
    categoria: 'voz',
    nome: m('Rádio'),
    icone: 'radio',
    descricao: m('Banda estreita e saturada, como num rádio AM.'),
    params: [num('graves', m('Corte dos graves'), 100, 900, 350, { unidade: 'Hz' }), num('agudos', m('Corte dos agudos'), 2000, 8000, 4000, { unidade: 'Hz', passo: 50 }), porc('saturacao', m('Saturação'), 0.35), porc('chiado', m('Chiado'), 0.1), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const f = new Biquads()
      const d = new Distorcao(taxa)
      const c = new Compressor(taxa)
      const ch = new LoFi(taxa)
      return {
        pecas: [f, d, c, ch],
        configurar: (p) => {
          f.definir([...coefsInclinacao('passaAlta', p.graves, 24, taxa), ...coefsInclinacao('passaBaixa', p.agudos, 24, taxa), coefBiquad('pico', 1800, 1, 3, taxa)])
          d.configurar({ drive: 2 + p.saturacao * 22, tipo: 'suave', tom: p.agudos, saida: -2 - p.saturacao * 8 })
          c.configurar({ limiar: -24, razao: 4, ataque: 5, liberacao: 100, ganho: 6 })
          ch.configurar({ banda: 18000, bits: 16, ruido: p.chiado, oscilacao: 0, estalos: 0 })
        },
      }
    }),
  },
  {
    id: 'vozTelefone',
    categoria: 'voz',
    nome: m('Telefone'),
    icone: 'telefone',
    descricao: m('Banda de linha telefônica com compressão digital.'),
    params: [num('graves', m('Corte dos graves'), 200, 600, 300, { unidade: 'Hz' }), num('agudos', m('Corte dos agudos'), 2500, 4500, 3400, { unidade: 'Hz', passo: 50 }), num('bits', m('Qualidade'), 4, 12, 8, { passo: 1, unidade: 'bits' }), porc('distorcao', m('Distorção'), 0.2), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const f = new Biquads()
      const b = new Bitcrusher(taxa)
      const d = new Distorcao(taxa)
      return {
        pecas: [f, d, b],
        configurar: (p) => {
          f.definir([...coefsInclinacao('passaAlta', p.graves, 48, taxa), ...coefsInclinacao('passaBaixa', p.agudos, 48, taxa)])
          d.configurar({ drive: 4 + p.distorcao * 20, tipo: 'dura', tom: p.agudos, saida: -1 - p.distorcao * 6 })
          b.configurar({ bits: p.bits, taxa: 8000 })
        },
      }
    }),
  },
  {
    id: 'vozDistorcida',
    categoria: 'voz',
    nome: m('Distorcida'),
    icone: 'raio',
    descricao: m('Saturada e agressiva.'),
    params: [num('drive', m('Distorção'), 0, 40, 24, { unidade: 'dB' }), num('tom', m('Tom'), 1000, 10000, 4000, { unidade: 'Hz', passo: 50 }), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const d = new Distorcao(taxa)
      return { pecas: [d], configurar: (p) => d.configurar({ drive: p.drive, tipo: 'dura', tom: p.tom, saida: -4 - p.drive * 0.25 }) }
    }),
  },
  {
    id: 'vozMegafone',
    categoria: 'voz',
    nome: m('Megafone'),
    icone: 'megafone',
    descricao: m('Corneta metálica e estourada, com eco curto.'),
    params: [num('drive', m('Distorção'), 0, 40, 20, { unidade: 'dB' }), num('presenca', m('Presença'), 0, 15, 8, { unidade: 'dB' }), porc('eco', m('Eco da rua'), 0.2), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const f = new Biquads()
      const d = new Distorcao(taxa)
      const e = new Eco(taxa)
      return {
        pecas: [f, d, e],
        configurar: (p) => {
          f.definir([...coefsInclinacao('passaAlta', 500, 24, taxa), ...coefsInclinacao('passaBaixa', 4500, 24, taxa), coefBiquad('pico', 2000, 1.4, p.presenca, taxa)])
          d.configurar({ drive: p.drive, tipo: 'dura', tom: 5000, saida: -6 - p.drive * 0.15 })
          e.configurar({ tempo: 90, retorno: 0.25, mistura: p.eco * 0.6, abafar: 3000 })
        },
      }
    }),
  },
  {
    id: 'vozEspacial',
    categoria: 'voz',
    nome: m('Espacial'),
    icone: 'foguete',
    descricao: m('Ambiente enorme, eco e modulação.'),
    params: [porc('espaco', m('Espaço'), 0.85), porc('eco', m('Eco'), 0.4), porc('modulacao', m('Modulação'), 0.5), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const c = new Modulado(taxa, 'chorus')
      const e = new Eco(taxa)
      const r = new Reverb(taxa)
      return {
        pecas: [c, e, r],
        configurar: (p) => {
          c.configurar({ taxa: 0.35, profundidade: p.modulacao, atraso: 18, mistura: p.modulacao * 0.8 })
          e.configurar({ tempo: 420, retorno: 0.45, mistura: p.eco * 0.5, pingPong: true, abafar: 4000 })
          r.configurar({ tamanho: 0.6 + p.espaco * 0.38, amortecimento: 0.25, mistura: p.espaco * 0.45, preAtraso: 40, largura: 1 })
        },
      }
    }),
  },
  {
    id: 'vozMetalica',
    categoria: 'voz',
    nome: m('Metálica'),
    icone: 'cpu',
    descricao: m('Ressonância de tubo e metal.'),
    params: [num('tom', m('Tom do metal'), 80, 1000, 220, { unidade: 'Hz' }), porc('ressonancia', m('Ressonância'), 0.8), porc('anel', m('Brilho metálico'), 0.3), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const pe = new Pente(taxa)
      const a = new Anel(taxa)
      return {
        pecas: [pe, a],
        configurar: (p) => {
          pe.configurar({ frequencia: p.tom, retorno: p.ressonancia * 0.95 })
          a.configurar({ frequencia: p.tom * 2.7, mistura: p.anel * 0.7 })
        },
      }
    }),
  },
  {
    id: 'vozMonstro',
    categoria: 'voz',
    nome: m('Monstro'),
    icone: 'fantasma',
    descricao: m('Bem grave, enorme e rosnando.'),
    params: [num('grave', m('Quanto mais grave'), 3, 15, 8, { passo: 0.5, unidade: 'st' }), num('tamanho', m('Tamanho'), -12, 0, -4, { passo: 0.5, unidade: 'st', sinal: true }), porc('rosnado', m('Rosnado'), 0.3), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const t = tomComFormantes(taxa)
      const d = new Distorcao(taxa)
      const g = new Biquads()
      return {
        pecas: [...t.pecas, d, g],
        configurar: (p) => {
          t.definir(-p.grave, p.tamanho)
          d.configurar({ drive: p.rosnado * 20, tipo: 'suave', tom: 5000, saida: -p.rosnado * 6 })
          g.definir([coefBiquad('graves', 150, 0.8, 4, taxa)])
        },
      }
    }),
  },
  {
    id: 'vozInfantil',
    categoria: 'voz',
    nome: m('Infantil'),
    icone: 'bebe',
    descricao: m('Voz de desenho animado, aguda e pequena.'),
    params: [num('agudo', m('Quanto mais aguda'), 2, 10, 5, { passo: 0.5, unidade: 'st' }), num('tamanho', m('Tamanho'), 0, 8, 4, { passo: 0.5, unidade: 'st' }), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const t = tomComFormantes(taxa)
      return { pecas: t.pecas, configurar: (p) => t.definir(p.agudo, p.tamanho) }
    }),
  },
  {
    id: 'vozLocutor',
    categoria: 'voz',
    nome: m('Locutor'),
    icone: 'microfoneVoz',
    descricao: m('Grave cheio, presença e compressão de rádio FM.'),
    params: [num('corpo', m('Corpo'), 0, 12, 5, { unidade: 'dB' }), num('presenca', m('Presença'), 0, 10, 3, { unidade: 'dB' }), porc('compressao', m('Compressão'), 0.6), num('ar', m('Ar'), 0, 8, 2, { unidade: 'dB' }), porc('mistura', m('Intensidade'), 1)],
    criar: composto((taxa) => {
      const eq = new Biquads()
      const c = new Compressor(taxa)
      return {
        pecas: [eq, c],
        configurar: (p) => {
          eq.definir([coefBiquad('passaAlta', 70, 0.7, 0, taxa), coefBiquad('graves', 130, 0.8, p.corpo, taxa), coefBiquad('pico', 350, 1.2, -2, taxa), coefBiquad('pico', 3500, 1, p.presenca, taxa), coefBiquad('agudos', 11000, 0.8, p.ar, taxa)])
          c.configurar({ limiar: -12 - p.compressao * 18, razao: 2 + p.compressao * 4, ataque: 8, liberacao: 120, joelho: 6, ganho: p.compressao * 8 })
        },
      }
    }),
  },

  /* ─── Efeitos ─────────────────────────────────────────────────────── */
  {
    id: 'reverb',
    categoria: 'audio',
    voz: true,
    nome: m('Reverberação'),
    icone: 'reverb',
    descricao: m('Ambiente: de sala pequena a catedral.'),
    params: [porc('tamanho', m('Tamanho da sala'), 0.6), porc('amortecimento', m('Abafamento'), 0.5), num('preAtraso', m('Pré-atraso'), 0, 200, 20, { unidade: 'ms' }), porc('largura', m('Largura'), 1), porc('mistura', m('Mistura'), 0.3)],
    criar: (taxa) => {
      const r = new Reverb(taxa)
      return {
        configurar: (p) => r.configurar({ ...p, seco: p.mistura > 0.5 ? (1 - p.mistura) * 2 : 1 }),
        reiniciar: () => r.reiniciar(),
        processar: (L, R, n) => r.processar(L, R, n),
      }
    },
  },
  {
    id: 'eco',
    categoria: 'audio',
    voz: true,
    nome: m('Eco'),
    icone: 'eco',
    descricao: m('Repetições que vão sumindo.'),
    params: [num('tempo', m('Tempo'), 50, 1500, 350, { unidade: 'ms' }), porc('retorno', m('Repetições'), 0.4), num('abafar', m('Brilho das repetições'), 1000, 16000, 6000, { unidade: 'Hz', passo: 100 }), porc('mistura', m('Mistura'), 0.35)],
    criar: (taxa) => {
      const e = new Eco(taxa)
      return { configurar: (p) => e.configurar(p), reiniciar: () => e.reiniciar(), processar: (L, R, n) => e.processar(L, R, n) }
    },
  },
  {
    id: 'delay',
    categoria: 'audio',
    voz: true,
    nome: m('Delay'),
    icone: 'delay',
    descricao: m('Atraso com retorno, também em pingue-pongue.'),
    params: [num('tempo', m('Tempo'), 1, 2000, 250, { unidade: 'ms' }), porc('retorno', m('Retorno'), 0.3), caixa('pingPong', m('Pingue-pongue (esquerda e direita)'), false), num('abafar', m('Filtro'), 1000, 20000, 12000, { unidade: 'Hz', passo: 100 }), porc('mistura', m('Mistura'), 0.3)],
    criar: (taxa) => {
      const e = new Eco(taxa)
      return { configurar: (p) => e.configurar(p), reiniciar: () => e.reiniciar(), processar: (L, R, n) => e.processar(L, R, n) }
    },
  },
  {
    id: 'chorus',
    categoria: 'audio',
    voz: true,
    nome: m('Chorus'),
    icone: 'coro',
    descricao: m('Várias cópias levemente desafinadas: som mais cheio.'),
    params: [num('taxa', m('Velocidade'), 0.1, 5, 0.8, { unidade: 'Hz', passo: 0.05 }), porc('profundidade', m('Profundidade'), 0.4), num('atraso', m('Atraso'), 5, 40, 20, { unidade: 'ms' }), porc('mistura', m('Mistura'), 0.5)],
    criar: (taxa) => {
      const m = new Modulado(taxa, 'chorus')
      return { configurar: (p) => m.configurar(p), reiniciar: () => m.reiniciar(), processar: (L, R, n) => m.processar(L, R, n) }
    },
  },
  {
    id: 'flanger',
    categoria: 'audio',
    voz: true,
    nome: m('Flanger'),
    icone: 'flanger',
    descricao: m('Varredura de "avião a jato".'),
    params: [num('taxa', m('Velocidade'), 0.05, 5, 0.25, { unidade: 'Hz', passo: 0.05 }), porc('profundidade', m('Profundidade'), 0.7), num('atraso', m('Atraso'), 0.5, 10, 2, { unidade: 'ms', passo: 0.1 }), num('retorno', m('Retorno'), -0.95, 0.95, 0.5, { passo: 0.01, unidade: '%', escala: 100, sinal: true }), porc('mistura', m('Mistura'), 0.5)],
    criar: (taxa) => {
      const m = new Modulado(taxa, 'flanger')
      return { configurar: (p) => m.configurar(p), reiniciar: () => m.reiniciar(), processar: (L, R, n) => m.processar(L, R, n) }
    },
  },
  {
    id: 'phaser',
    categoria: 'audio',
    voz: true,
    nome: m('Phaser'),
    icone: 'phaser',
    descricao: m('Ondulação de fase psicodélica.'),
    params: [num('taxa', m('Velocidade'), 0.05, 5, 0.5, { unidade: 'Hz', passo: 0.05 }), porc('profundidade', m('Profundidade'), 0.8), opcao('estagios', m('Estágios'), 6, [2, 4, 6, 8, 12].map((v) => ({ valor: v, rotulo: String(v), fixo: true }))), porc('retorno', m('Retorno'), 0.4), porc('mistura', m('Mistura'), 0.5)],
    criar: (taxa) => {
      const ph = new Phaser(taxa)
      return { configurar: (p) => ph.configurar(p), reiniciar: () => ph.reiniciar(), processar: (L, R, n) => ph.processar(L, R, n) }
    },
  },
  {
    id: 'distorcao',
    categoria: 'audio',
    nome: m('Distorção'),
    icone: 'raio',
    descricao: m('Do calor da válvula ao fuzz.'),
    params: [num('drive', m('Distorção'), 0, 40, 18, { unidade: 'dB' }), opcao('tipo', m('Tipo'), 'suave', [{ valor: 'suave', rotulo: m('Suave') }, { valor: 'dura', rotulo: m('Dura') }, { valor: 'dobra', rotulo: m('Dobra') }]), num('tom', m('Tom'), 1000, 16000, 6000, { unidade: 'Hz', passo: 100 }), num('saida', m('Volume de saída'), -24, 6, -6, { unidade: 'dB', sinal: true }), porc('mistura', m('Mistura'), 1)],
    criar: misturado((taxa) => new Distorcao(taxa)),
  },
  {
    id: 'overdrive',
    categoria: 'audio',
    nome: m('Overdrive'),
    icone: 'chama',
    descricao: m('Saturação assimétrica de amplificador.'),
    params: [num('drive', m('Drive'), 0, 30, 12, { unidade: 'dB' }), num('tom', m('Tom'), 1500, 12000, 4500, { unidade: 'Hz', passo: 100 }), num('saida', m('Volume de saída'), -24, 6, -6, { unidade: 'dB', sinal: true }), porc('mistura', m('Mistura'), 1)],
    criar: misturado((taxa) => {
      const d = new Distorcao(taxa)
      return { configurar: (p) => d.configurar({ ...p, tipo: 'suave', vies: 0.25 }), reiniciar: () => d.reiniciar(), processar: (L, R, n) => d.processar(L, R, n) }
    }),
  },
  {
    id: 'bitcrusher',
    categoria: 'audio',
    nome: m('Bitcrusher'),
    icone: 'pixel',
    descricao: m('Som de videogame antigo: menos bits e menos amostras.'),
    params: [num('bits', m('Bits'), 1, 16, 8, { passo: 1, unidade: 'bits' }), num('taxa', m('Taxa'), 500, 44100, 11025, { unidade: 'Hz', passo: 25 }), porc('mistura', m('Mistura'), 1)],
    criar: misturado((taxa) => new Bitcrusher(taxa)),
  },
  {
    id: 'tremolo',
    categoria: 'audio',
    nome: m('Tremolo'),
    icone: 'vibrar',
    descricao: m('Volume pulsando.'),
    params: [num('taxa', m('Velocidade'), 0.5, 20, 5, { unidade: 'Hz', passo: 0.1 }), porc('profundidade', m('Profundidade'), 0.6), opcao('forma', m('Forma'), 'seno', [{ valor: 'seno', rotulo: m('Suave') }, { valor: 'triangulo', rotulo: m('Triângulo') }, { valor: 'quadrada', rotulo: m('Liga/desliga') }]), caixa('estereo', m('Alternar entre os lados'), false)],
    criar: (taxa) => {
      const t = new Tremolo(taxa)
      return { configurar: (p) => t.configurar(p), reiniciar: () => t.reiniciar(), processar: (L, R, n) => t.processar(L, R, n) }
    },
  },
  {
    id: 'vibrato',
    categoria: 'audio',
    voz: true,
    nome: m('Vibrato'),
    icone: 'onda',
    descricao: m('O tom oscilando levemente.'),
    params: [num('taxa', m('Velocidade'), 0.5, 12, 5, { unidade: 'Hz', passo: 0.1 }), porc('profundidade', m('Profundidade'), 0.4)],
    criar: (taxa) => {
      const m = new Modulado(taxa, 'vibrato')
      return { configurar: (p) => m.configurar({ ...p, atraso: 1 }), reiniciar: () => m.reiniciar(), processar: (L, R, n) => m.processar(L, R, n) }
    },
  },
  {
    id: 'estereo',
    categoria: 'audio',
    nome: m('Estéreo largo'),
    icone: 'largura',
    descricao: m('Abre (ou fecha) a imagem estéreo.'),
    params: [num('largura', m('Largura'), 0, 3, 1.6, { passo: 0.01, unidade: '%', escala: 100 }), num('haas', m('Abrir som mono (Haas)'), 0, 30, 0, { unidade: 'ms', passo: 0.5 })],
    criar: (taxa) => {
      const e = new Estereo(taxa)
      return { configurar: (p) => e.configurar(p), reiniciar: () => e.reiniciar(), processar: (L, R, n) => e.processar(L, R, n) }
    },
  },
  {
    id: 'lofi',
    categoria: 'audio',
    nome: m('Lo-fi'),
    icone: 'vinil',
    descricao: m('Fita gasta e disco de vinil.'),
    params: [num('banda', m('Banda'), 1500, 12000, 4000, { unidade: 'Hz', passo: 100 }), num('bits', m('Bits'), 4, 16, 10, { passo: 1, unidade: 'bits' }), porc('ruido', m('Chiado'), 0.2), porc('oscilacao', m('Oscilação da fita'), 0.3), porc('estalos', m('Estalos'), 0.15), porc('mistura', m('Mistura'), 1)],
    criar: misturado((taxa) => new LoFi(taxa)),
  },
  {
    id: 'anel',
    categoria: 'audio',
    nome: m('Modulação em anel'),
    icone: 'circulo',
    descricao: m('Sons metálicos e de sino.'),
    params: [num('frequencia', m('Frequência'), 1, 2000, 30, { unidade: 'Hz' }), porc('mistura', m('Mistura'), 1)],
    criar: (taxa) => {
      const a = new Anel(taxa)
      return { configurar: (p) => a.configurar(p), reiniciar: () => a.reiniciar(), processar: (L, R, n) => a.processar(L, R, n) }
    },
  },

  /* ─── EQ e dinâmica ───────────────────────────────────────────────── */
  {
    id: 'eq',
    categoria: 'eq',
    nome: m('Equalizador'),
    icone: 'equalizador',
    descricao: m('Paramétrico (5 bandas) ou gráfico (10 faixas), com a curva ao vivo.'),
    params: [opcao('modo', m('Modo'), 'parametrico', [{ valor: 'parametrico', rotulo: m('Paramétrico') }, { valor: 'grafico', rotulo: m('Gráfico') }]), num('ganho', m('Ganho geral'), -12, 12, 0, { unidade: 'dB', passo: 0.5, sinal: true })],
    extra: () => ({ bandas: bandasPadrao(), grafico: FREQS_GRAFICO.map(() => 0) }),
    criar: (taxa) => {
      const b = new Biquads()
      const g = new Ganho()
      return {
        configurar: (p) => {
          b.definir(coefsEq(p, taxa))
          g.g = dbParaGanho(p.ganho ?? 0)
        },
        reiniciar: () => b.reiniciar(),
        processar: (L, R, n) => {
          b.processar(L, R, n)
          g.processar(L, R, n)
        },
      }
    },
  },
  {
    id: 'graves',
    categoria: 'eq',
    nome: m('Reforço de graves'),
    icone: 'graves',
    descricao: m('Mais peso no grave.'),
    params: [num('ganho', m('Reforço'), 0, 18, 6, { unidade: 'dB', passo: 0.5 }), num('frequencia', mc('frequência', 'Até'), 40, 250, 100, { unidade: 'Hz' })],
    criar: (taxa) => new Filtro(taxa, (p, t) => [coefBiquad('graves', p.frequencia, 0.9, p.ganho, t)]),
  },
  {
    id: 'agudos',
    categoria: 'eq',
    nome: m('Reforço de agudos'),
    icone: 'brilho',
    descricao: m('Mais brilho e clareza.'),
    params: [num('ganho', m('Reforço'), 0, 18, 5, { unidade: 'dB', passo: 0.5 }), num('frequencia', m('A partir de'), 2000, 12000, 6000, { unidade: 'Hz', passo: 100 })],
    criar: (taxa) => new Filtro(taxa, (p, t) => [coefBiquad('agudos', p.frequencia, 0.9, p.ganho, t)]),
  },
  {
    id: 'passaAlta',
    categoria: 'eq',
    nome: m('Passa-altas'),
    icone: 'passaAlta',
    descricao: m('Corta os graves abaixo da frequência (ronco, vento, pancadas).'),
    params: [num('frequencia', m('Frequência'), 20, 2000, 100, { unidade: 'Hz' }), opcao('inclinacao', mc('eq', 'Inclinação'), 24, [12, 24, 48].map((v) => ({ valor: v, rotulo: m('{n} dB/oit.'), vars: { n: v } })))],
    criar: (taxa) => new Filtro(taxa, (p, t) => coefsInclinacao('passaAlta', p.frequencia, p.inclinacao, t)),
  },
  {
    id: 'passaBaixa',
    categoria: 'eq',
    nome: m('Passa-baixas'),
    icone: 'passaBaixa',
    descricao: m('Corta os agudos acima da frequência (chiado, som abafado).'),
    params: [num('frequencia', m('Frequência'), 300, 20000, 8000, { unidade: 'Hz', passo: 50 }), opcao('inclinacao', mc('eq', 'Inclinação'), 24, [12, 24, 48].map((v) => ({ valor: v, rotulo: m('{n} dB/oit.'), vars: { n: v } })))],
    criar: (taxa) => new Filtro(taxa, (p, t) => coefsInclinacao('passaBaixa', p.frequencia, p.inclinacao, t)),
  },
  {
    id: 'passaBanda',
    categoria: 'eq',
    nome: m('Passa-banda'),
    icone: 'passaBanda',
    descricao: m('Deixa passar só uma faixa de frequências.'),
    params: [num('frequencia', m('Centro'), 100, 8000, 1000, { unidade: 'Hz', passo: 10 }), num('largura', m('Largura'), 0.3, 4, 2, { unidade: 'oit.', passo: 0.1 })],
    criar: (taxa) =>
      new Filtro(taxa, (p, t) => {
        const lo = p.frequencia / 2 ** (p.largura / 2)
        const hi = p.frequencia * 2 ** (p.largura / 2)
        return [...coefsInclinacao('passaAlta', lo, 24, t), ...coefsInclinacao('passaBaixa', hi, 24, t)]
      }),
  },
  {
    id: 'compressor',
    categoria: 'eq',
    nome: m('Compressor'),
    icone: 'compressor',
    descricao: m('Iguala o volume: abaixa o que passa do limiar.'),
    params: [num('limiar', m('Limiar'), -60, 0, -18, { unidade: 'dB' }), num('razao', m('Razão'), 1, 20, 4, { unidade: ':1', passo: 0.5 }), num('ataque', m('Ataque'), 0.1, 100, 10, { unidade: 'ms', passo: 0.1 }), num('liberacao', m('Liberação'), 10, 1000, 120, { unidade: 'ms' }), num('joelho', m('Joelho'), 0, 12, 6, { unidade: 'dB', passo: 0.5 }), num('ganho', m('Ganho de saída'), 0, 24, 4, { unidade: 'dB', passo: 0.5 })],
    criar: (taxa) => {
      const c = new Compressor(taxa)
      return { configurar: (p) => c.configurar(p), reiniciar: () => c.reiniciar(), processar: (L, R, n) => c.processar(L, R, n) }
    },
  },
  {
    id: 'limitador',
    categoria: 'eq',
    nome: m('Limitador'),
    icone: 'teto',
    descricao: m('Nenhum pico passa do teto.'),
    params: [num('teto', m('Teto'), -12, 0, -1, { unidade: 'dB', passo: 0.1 }), num('ganho', m('Ganho de entrada'), 0, 24, 0, { unidade: 'dB', passo: 0.5 }), num('liberacao', m('Liberação'), 10, 500, 80, { unidade: 'ms' })],
    criar: (taxa) => {
      const l = new Limitador(taxa)
      return {
        get latencia() {
          return l.latencia
        },
        configurar: (p) => l.configurar(p),
        reiniciar: () => l.reiniciar(),
        processar: (L, R, n) => l.processar(L, R, n),
      }
    },
  },
  {
    id: 'portao',
    categoria: 'eq',
    nome: m('Noise gate'),
    icone: 'portao',
    descricao: m('Silencia os intervalos entre as falas.'),
    params: [num('limiar', m('Limiar'), -80, -10, -45, { unidade: 'dB' }), num('alcance', m('Quanto abaixa'), -80, 0, -60, { unidade: 'dB' }), num('ataque', m('Ataque'), 0.1, 50, 2, { unidade: 'ms', passo: 0.1 }), num('segurar', m('Segurar'), 0, 500, 60, { unidade: 'ms' }), num('liberacao', m('Liberação'), 10, 1000, 120, { unidade: 'ms' })],
    criar: (taxa) => {
      const g = new Portao(taxa)
      return { configurar: (p) => g.configurar(p), reiniciar: () => g.reiniciar(), processar: (L, R, n) => g.processar(L, R, n) }
    },
  },
  {
    id: 'deesser',
    categoria: 'eq',
    nome: m('De-esser'),
    icone: 'sibilancia',
    descricao: m('Suaviza o "s" chiado.'),
    params: [num('frequencia', m('A partir de'), 3000, 10000, 6000, { unidade: 'Hz', passo: 100 }), num('limiar', m('Limiar'), -50, 0, -28, { unidade: 'dB' }), num('reducao', m('Redução máxima'), 0, 24, 12, { unidade: 'dB' })],
    criar: (taxa) => {
      const d = new DeEsser(taxa)
      return { configurar: (p) => d.configurar(p), reiniciar: () => d.reiniciar(), processar: (L, R, n) => d.processar(L, R, n) }
    },
  },
  {
    id: 'expansor',
    categoria: 'eq',
    nome: m('Expansor'),
    icone: 'expansor',
    descricao: m('Abaixa ainda mais o que já está baixo (ruído entre frases).'),
    params: [num('limiar', m('Limiar'), -70, -10, -40, { unidade: 'dB' }), num('razao', m('Razão'), 1, 8, 2, { unidade: ':1', passo: 0.1 }), num('ataque', m('Ataque'), 0.1, 50, 5, { unidade: 'ms', passo: 0.1 }), num('liberacao', m('Liberação'), 10, 1000, 150, { unidade: 'ms' })],
    criar: (taxa) => {
      const e = new Expansor(taxa)
      return { configurar: (p) => e.configurar(p), reiniciar: () => e.reiniciar(), processar: (L, R, n) => e.processar(L, R, n) }
    },
  },

  /* ─── Limpeza ─────────────────────────────────────────────────────── */
  {
    id: 'ruido',
    categoria: 'limpeza',
    nome: m('Redução de ruído'),
    icone: 'magica',
    descricao: m('Tira chiado e ruído constante. Melhor ainda capturando um trecho só de ruído.'),
    params: [num('reducao', m('Redução'), 6, 40, 18, { unidade: 'dB' }), num('sensibilidade', m('Sensibilidade'), 0.5, 4, 2, { passo: 0.1 }), porc('suavizar', m('Suavidade'), 0.6)],
    extra: () => ({ perfil: null }),
    criar: (taxa) => {
      const r = new ReducaoRuido(taxa)
      return {
        get latencia() {
          return r.latencia
        },
        configurar: (p) => r.configurar(p),
        reiniciar: () => r.reiniciar(),
        processar: (L, R, n) => r.processar(L, R, n),
      }
    },
  },
  {
    id: 'ruidoFundo',
    categoria: 'limpeza',
    nome: m('Remover ruído de fundo'),
    icone: 'vassoura',
    descricao: m('Num clique: ruído constante, ronco grave e o que sobra entre as falas.'),
    params: [porc('forca', m('Força'), 0.6)],
    criar: (taxa) => {
      const f = new Biquads()
      const r = new ReducaoRuido(taxa)
      const g = new Expansor(taxa)
      const s = new Serie([f, r, g])
      return {
        get latencia() {
          return s.latencia
        },
        configurar: (p) => {
          f.definir(coefsInclinacao('passaAlta', 70, 24, taxa))
          r.configurar({ reducao: 10 + p.forca * 22, sensibilidade: 1.4 + p.forca * 1.4, suavizar: 0.6 })
          g.configurar({ limiar: -50, razao: 1.5 + p.forca, alcance: -6 - p.forca * 14 })
        },
        reiniciar: () => s.reiniciar(),
        processar: (L, R, n) => s.processar(L, R, n),
      }
    },
  },
  {
    id: 'zumbido',
    categoria: 'limpeza',
    nome: m('Remover zumbido'),
    icone: 'tomada',
    descricao: m('Tira o zumbido da rede elétrica (60 Hz no Brasil) e os harmônicos.'),
    params: [opcao('frequencia', m('Rede elétrica'), 60, [{ valor: 60, rotulo: m('60 Hz (Brasil, Américas)') }, { valor: 50, rotulo: m('50 Hz (Europa, Ásia)') }]), num('harmonicos', m('Harmônicos'), 1, 10, 6, { passo: 1 }), opcao('largura', m('Precisão'), 30, [{ valor: 60, rotulo: m('Estreita') }, { valor: 30, rotulo: m('Média') }, { valor: 10, rotulo: m('Larga') }])],
    criar: (taxa) => new Filtro(taxa, (p, t) => Array.from({ length: p.harmonicos }, (_, k) => coefBiquad('notch', p.frequencia * (k + 1), p.largura, 0, t)).filter((_, k) => p.frequencia * (k + 1) < t / 2)),
  },
  {
    id: 'cliques',
    categoria: 'limpeza',
    nome: m('Remover cliques'),
    icone: 'clique',
    descricao: m('Estalos de vinil, cliques digitais e da boca.'),
    params: [num('sensibilidade', m('Sensibilidade'), 1, 10, 5, { passo: 0.5 }), num('maximo', mc('duração', 'Tamanho máximo'), 0.5, 5, 2, { unidade: 'ms', passo: 0.1 })],
    criar: (taxa) => {
      let opcoes = {}
      const c = new ComContexto(1024, 192, (b, C, B) => tirarCliques(b, C, B, opcoes))
      return {
        get latencia() {
          return c.latencia
        },
        configurar: (p) => {
          opcoes = { sensibilidade: p.sensibilidade, maximo: Math.round((p.maximo / 1000) * taxa) }
        },
        reiniciar: () => c.reiniciar(),
        processar: (L, R, n) => c.processar(L, R, n),
      }
    },
  },
  {
    id: 'cortes',
    categoria: 'limpeza',
    nome: m('Refazer picos cortados'),
    icone: 'declip',
    descricao: m('Recupera a forma de onda onde o volume estourou (clipping).'),
    params: [num('tolerancia', m('Tolerância'), 0.05, 2, 0.2, { unidade: '%', passo: 0.05 }), num('ganho', m('Abaixar depois'), -12, 0, -3, { unidade: 'dB', passo: 0.5 })],
    criar: (taxa) => {
      let tol = 0.002
      const c = new ComContexto(2048, 256, (b, C, B) => refazerCortes(b, C, B, { tolerancia: tol }))
      const g = new Ganho()
      void taxa
      return {
        get latencia() {
          return c.latencia
        },
        configurar: (p) => {
          tol = p.tolerancia / 100
          g.g = dbParaGanho(p.ganho)
        },
        reiniciar: () => c.reiniciar(),
        processar: (L, R, n) => {
          // Abaixa antes de refazer: o pico refeito passa do nível antigo e não pode estourar de novo.
          g.processar(L, R, n)
          c.processar(L, R, n)
        },
      }
    },
  },
]

export const EFEITOS = Object.fromEntries(EFEITOS_LISTA.map((e) => [e.id, e]))
export const LISTA_EFEITOS = EFEITOS_LISTA

/** Parâmetros padrão de um tipo de efeito. */
export function padraoDe(tipo) {
  const def = EFEITOS[tipo]
  if (!def) return {}
  return { ...Object.fromEntries(def.params.map((p) => [p.id, p.padrao])), ...(def.extra?.() ?? {}) }
}

let seq = 0
export const idEfeito = () => `e${Date.now().toString(36)}${(seq += 1).toString(36)}`

/** Um efeito novo para a cadeia. */
export function novoEfeito(tipo, p = {}) {
  return { id: idEfeito(), tipo, ativo: true, p: { ...padraoDe(tipo), ...p } }
}

/** Cria o processador de um efeito da cadeia (com os parâmetros já aplicados). */
export function criarProcessador(ef, taxa = TAXA) {
  const def = EFEITOS[ef.tipo]
  if (!def) return null
  const proc = def.criar(taxa)
  proc.configurar({ ...padraoDe(ef.tipo), ...ef.p })
  return proc
}

/** Texto de uma opção de parâmetro na língua da página (números ficam como estão). */
export const textoOpcao = (o) => (o.fixo ? o.rotulo : t(o.rotulo, o.vars))

/** Opções de um parâmetro prontas para Seletor/Segmentado (valor fixo, rótulo traduzido). */
export const opcoesTraduzidas = (opcoes) => opcoes.map((o) => ({ ...o, rotulo: textoOpcao(o) }))

/** Valor de um parâmetro como texto ("−6 dB", "350 ms", "40%"). */
export function formatarParam(def, v) {
  if (def.tipo === 'caixa') return v ? t('Sim') : t('Não')
  if (def.tipo === 'opcao') {
    const o = def.opcoes.find((x) => x.valor === v)
    return o ? textoOpcao(o) : String(v)
  }
  const x = def.escala ? v * def.escala : v
  const casas = def.escala ? 0 : def.passo >= 1 ? 0 : def.passo >= 0.1 ? 1 : 2
  // "oit." (oitava) é abreviação em português; as outras unidades valem em qualquer língua.
  let un = def.unidade === 'oit.' ? t('oit.') : (def.unidade ?? '')
  let txt
  if (un === 'Hz' && Math.abs(x) >= 1000) {
    txt = (x / 1000).toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })
    un = 'kHz'
  } else txt = x.toLocaleString(tagIdioma(), { maximumFractionDigits: casas })
  const sep = !un || un === '%' || un === ':1' ? '' : ' '
  return `${def.sinal && x > 0 ? '+' : ''}${txt}${sep}${un}`
}

/* ─── Presets (cadeias prontas) ───────────────────────────────────────────── */

const e = (tipo, p) => ({ tipo, p })
export const PRESETS_VOZ = [
  { id: 'robo', rotulo: m('Robô'), icone: 'robo', cadeia: [e('vozRobo', { tom: 100, metal: 40 })] },
  { id: 'grave', rotulo: m('Grave'), icone: 'volume', cadeia: [e('vozGrave', { grave: 6, corpo: -2 }), e('compressor', { limiar: -20, razao: 3, ganho: 3 })] },
  { id: 'aguda', rotulo: m('Aguda'), icone: 'volume', cadeia: [e('vozAguda', { agudo: 6, corpo: 2 })] },
  { id: 'radio', rotulo: m('Rádio'), icone: 'radio', cadeia: [e('vozRadio', {}), e('limitador', { teto: -1 })] },
  { id: 'telefone', rotulo: m('Telefone'), icone: 'telefone', cadeia: [e('vozTelefone', {})] },
  { id: 'monstro', rotulo: m('Monstro'), icone: 'fantasma', cadeia: [e('vozMonstro', {}), e('reverb', { tamanho: 0.5, mistura: 0.2 })] },
  {
    id: 'estudio',
    rotulo: m('Estúdio'),
    icone: 'microfoneVoz',
    cadeia: [
      e('portao', { limiar: -50, alcance: -25 }),
      e('passaAlta', { frequencia: 80, inclinacao: 24 }),
      e('eq', { modo: 'parametrico', bandas: PRESETS_EQ.find((x) => x.id === 'estudio').bandas }),
      e('compressor', { limiar: -20, razao: 3, ataque: 8, liberacao: 150, ganho: 5 }),
      e('deesser', {}),
      e('reverb', { tamanho: 0.3, amortecimento: 0.6, mistura: 0.12, preAtraso: 10 }),
      e('limitador', { teto: -1 }),
    ],
  },
  {
    id: 'podcast',
    rotulo: m('Podcast'),
    icone: 'fones',
    cadeia: [
      e('ruidoFundo', { forca: 0.5 }),
      e('passaAlta', { frequencia: 80, inclinacao: 24 }),
      e('eq', { modo: 'parametrico', bandas: PRESETS_EQ.find((x) => x.id === 'podcast').bandas }),
      e('compressor', { limiar: -22, razao: 3, ataque: 10, liberacao: 150, ganho: 6 }),
      e('deesser', { limiar: -30 }),
      e('limitador', { teto: -1 }),
    ],
  },
  {
    id: 'vintage',
    rotulo: m('Vintage'),
    icone: 'vinil',
    cadeia: [e('passaBanda', { frequencia: 1400, largura: 2.6 }), e('lofi', { banda: 5000, bits: 12, ruido: 0.15, oscilacao: 0.25, estalos: 0.2 }), e('reverb', { tamanho: 0.35, mistura: 0.15 })],
  },
  { id: 'espacial', rotulo: m('Espacial'), icone: 'foguete', cadeia: [e('vozEspacial', {})] },
]

/** Presets de limpeza (combinações das peças acima). */
export const PRESETS_LIMPEZA = [
  { id: 'reparo', rotulo: m('Reparo rápido'), icone: 'magica', descricao: m('Picos cortados, cliques e ruído de fundo, nessa ordem.'), cadeia: [e('cortes', {}), e('cliques', {}), e('ruidoFundo', { forca: 0.4 })] },
  { id: 'voz', rotulo: m('Voz limpa'), icone: 'microfoneVoz', descricao: m('Ronco, zumbido, ruído e chiado do "s".'), cadeia: [e('passaAlta', { frequencia: 80 }), e('zumbido', {}), e('ruido', {}), e('deesser', {})] },
]

/** Cadeia de um preset, com ids novos. */
export const cadeiaDoPreset = (preset) => preset.cadeia.map((x) => novoEfeito(x.tipo, x.p))
