/**
 * Motor de mixagem do editor de áudio: transforma o projeto (faixas, clipes,
 * efeitos) em som, bloco a bloco. O mesmo código toca a prévia (no worker,
 * alimentando o AudioWorklet) e gera o arquivo exportado — por isso o que se
 * ouve é exatamente o que sai.
 *
 * Cada nível (clipe → faixa → mestre) tem sua cadeia de efeitos; o atraso de
 * cada cadeia é compensado lendo a entrada adiantada, então faixas com e sem
 * efeitos continuam alinhadas.
 */
import { Limitador, TAXA, TomTempo, dbParaGanho } from './dsp.js'
import { criarProcessador, padraoDe } from './efeitos.js'
import { comprimento, fadesEfetivos, valorEnvelope } from './projeto.js'

const BLOCO = 1024
const AQUECER = 1 // segundos tocados (e descartados) antes de um ponto, para reverbs/ecos já estarem soando

/** Cadeia de efeitos com os processadores vivos. */
class CadeiaViva {
  constructor(taxa) {
    this.taxa = taxa
    this.itens = []
    this.assinatura = ''
  }

  /** Atualiza a partir da lista do projeto. Devolve true se a estrutura (e o atraso) mudou. */
  definir(efeitos = [], ignorar = false) {
    const lista = ignorar ? [] : efeitos.filter((e) => e.ativo !== false)
    const assinatura = lista.map((e) => `${e.id}:${e.tipo}`).join('|')
    if (assinatura === this.assinatura) {
      for (let i = 0; i < lista.length; i += 1) {
        const it = this.itens[i]
        const json = JSON.stringify(lista[i].p)
        if (json !== it.json) {
          it.json = json
          it.proc.configurar({ ...padraoDe(it.tipo), ...lista[i].p })
        }
      }
      return false
    }
    // Estrutura nova: reaproveita processadores dos efeitos que continuam.
    const antigos = new Map(this.itens.map((it) => [it.id, it]))
    this.itens = lista
      .map((e) => {
        const velho = antigos.get(e.id)
        if (velho && velho.tipo === e.tipo) {
          const json = JSON.stringify(e.p)
          if (json !== velho.json) {
            velho.json = json
            velho.proc.configurar({ ...padraoDe(e.tipo), ...e.p })
          }
          return velho
        }
        const proc = criarProcessador(e, this.taxa)
        return proc ? { id: e.id, tipo: e.tipo, proc, json: JSON.stringify(e.p) } : null
      })
      .filter(Boolean)
    this.assinatura = assinatura
    return true
  }

  get latencia() {
    let s = 0
    for (const it of this.itens) s += it.proc.latencia ?? 0
    return s
  }

  get vazia() {
    return this.itens.length === 0
  }

  reiniciar() {
    for (const it of this.itens) it.proc.reiniciar?.()
  }

  processar(L, R, n) {
    for (const it of this.itens) it.proc.processar(L, R, n)
  }
}

/** Ganho de fade (0…1) a `x` segundos do começo do fade, de duração `d`. */
const curva = (u, tipo) => (tipo === 'potencia' ? Math.sin((u * Math.PI) / 2) : u)

/** Um clipe tocando: lê a fonte (com tom, tempo, sentido e canais), aplica ganho e fades, e passa na cadeia dele. */
class ClipeVivo {
  constructor(motor, def) {
    this.motor = motor
    this.def = def
    this.taxa = motor.taxa
    this.cadeia = new CadeiaViva(motor.taxa)
    this.tt = new TomTempo((pos, n, L, R) => this.lerFonte(pos, n, L, R), motor.taxa)
    this.pos = null // próximo quadro local (linha do tempo) que sai
    this.tmpL = new Float32Array(BLOCO)
    this.tmpR = new Float32Array(BLOCO)
    this.atualizar(def, null)
  }

  /** Atualiza o que pode mudar sem recomeçar (ganho, fades, parâmetros dos efeitos). */
  atualizar(def, fades) {
    this.def = def
    this.fades = fades ?? { fadeIn: def.fadeIn, fadeOut: def.fadeOut, curvaIn: 'linear', curvaOut: 'linear' }
    this.tamanho = Math.round(comprimento(def) * this.taxa)
    if (this.cadeia.definir(def.efeitos, this.motor.ignorarEfeitos)) this.pos = null
  }

  lerFonte(pos, n, L, R) {
    const fonte = this.motor.fontes.get(this.def.fonte)
    const durF = Math.round(this.def.dur * this.taxa)
    const deF = Math.round(this.def.de * this.taxa)
    if (!fonte) {
      L.fill(0, 0, n)
      R.fill(0, 0, n)
      return
    }
    const [c0, c1 = c0] = fonte.canais
    const inv = this.def.inverter
    const total = fonte.frames
    for (let i = 0; i < n; i += 1) {
      const q = pos + i
      if (q < 0 || q >= durF) {
        L[i] = 0
        R[i] = 0
        continue
      }
      const idx = inv ? deF + durF - 1 - q : deF + q
      if (idx < 0 || idx >= total) {
        L[i] = 0
        R[i] = 0
      } else {
        L[i] = c0[idx]
        R[i] = c1[idx]
      }
    }
  }

  posicionar(local) {
    const d = this.def
    const P = 2 ** (d.tom / 12) * (d.preservarTom ? 1 : d.velocidade)
    this.tt.configurar(d.velocidade, P)
    this.tt.posicionar(local * d.velocidade)
    this.bruto = local
    this.cadeia.reiniciar()
    // Compensa o atraso da cadeia: lê adiantado e descarta o começo.
    let resto = this.cadeia.latencia
    while (resto > 0) {
      const n = Math.min(BLOCO, resto)
      this.gerar(this.tmpL, this.tmpR, n)
      this.cadeia.processar(this.tmpL, this.tmpR, n)
      resto -= n
    }
    this.pos = local
  }

  /** Som "cru" do clipe (antes dos efeitos dele) a partir de this.bruto. */
  gerar(L, R, n) {
    this.tt.ler(L, R, n)
    const d = this.def
    // Canais.
    if (d.canais === 'mono') for (let i = 0; i < n; i += 1) L[i] = R[i] = (L[i] + R[i]) * 0.5
    else if (d.canais === 'esquerdo') R.set(L.subarray(0, n))
    else if (d.canais === 'direito') L.set(R.subarray(0, n))
    else if (d.canais === 'trocar') {
      for (let i = 0; i < n; i += 1) {
        const t = L[i]
        L[i] = R[i]
        R[i] = t
      }
    }
    // Ganho e fades.
    const g = dbParaGanho(d.ganho)
    const { fadeIn, fadeOut, curvaIn, curvaOut } = this.fades
    const fi = fadeIn * this.taxa
    const fo = fadeOut * this.taxa
    const tam = this.tamanho
    for (let i = 0; i < n; i += 1) {
      const q = this.bruto + i
      let k = q < 0 || q >= tam ? 0 : g
      if (k && fi > 0 && q < fi) k *= curva(q / fi, curvaIn)
      if (k && fo > 0 && q > tam - fo) k *= curva((tam - q) / fo, curvaOut)
      L[i] *= k
      R[i] *= k
    }
    this.bruto += n
  }

  ler(L, R, n) {
    this.gerar(L, R, n)
    if (!this.cadeia.vazia) this.cadeia.processar(L, R, n)
    this.pos += n
  }
}

/** Uma faixa tocando: soma os clipes, aplica o envelope de volume, a cadeia, o volume e o pan. */
class FaixaViva {
  constructor(motor) {
    this.motor = motor
    this.taxa = motor.taxa
    this.cadeia = new CadeiaViva(motor.taxa)
    this.vivos = new Map()
    this.clipes = []
    this.pos = null
    this.tmpL = new Float32Array(BLOCO)
    this.tmpR = new Float32Array(BLOCO)
    this.cL = new Float32Array(BLOCO)
    this.cR = new Float32Array(BLOCO)
  }

  /** Devolve true se a cadeia mudou de estrutura. */
  atualizar(def, clipes, fades) {
    this.def = def
    const mudou = this.cadeia.definir(def.efeitos, this.motor.ignorarEfeitos)
    if (mudou) this.pos = null
    this.clipes = clipes.map((c) => ({ c, ini: Math.round(c.inicio * this.taxa), fim: Math.round(c.inicio * this.taxa) + Math.round(comprimento(c) * this.taxa) }))
    const ids = new Set(clipes.map((c) => c.id))
    for (const [id, v] of this.vivos) {
      if (!ids.has(id)) {
        this.vivos.delete(id)
        continue
      }
      const novo = clipes.find((c) => c.id === id)
      if (estruturaClipe(v.def) !== estruturaClipe(novo)) this.vivos.delete(id)
      else v.atualizar(novo, fades.get(id))
    }
    this.fades = fades
    this.fim = this.clipes.reduce((m, x) => Math.max(m, x.fim), 0)
    return mudou
  }

  posicionar(f) {
    this.cadeia.reiniciar()
    this.mix = f
    let resto = this.cadeia.latencia
    while (resto > 0) {
      const n = Math.min(BLOCO, resto)
      this.misturar(this.tmpL, this.tmpR, n)
      this.cadeia.processar(this.tmpL, this.tmpR, n)
      resto -= n
    }
    this.pos = f
  }

  misturar(L, R, n) {
    L.fill(0, 0, n)
    R.fill(0, 0, n)
    const a0 = this.mix
    const b0 = a0 + n
    for (const { c, ini, fim } of this.clipes) {
      const a = Math.max(a0, ini)
      const b = Math.min(b0, fim)
      if (b <= a) continue
      let v = this.vivos.get(c.id)
      if (!v) {
        v = new ClipeVivo(this.motor, c)
        v.atualizar(c, this.fades.get(c.id))
        this.vivos.set(c.id, v)
      }
      const local = a - ini
      if (v.pos !== local) v.posicionar(local)
      const k = b - a
      v.ler(this.cL, this.cR, k)
      const o = a - a0
      for (let i = 0; i < k; i += 1) {
        L[o + i] += this.cL[i]
        R[o + i] += this.cR[i]
      }
    }
    // Clipes que já acabaram liberam a memória.
    for (const [id, v] of this.vivos) {
      const x = this.clipes.find((y) => y.c.id === id)
      if (!x || x.fim <= a0 - BLOCO) this.vivos.delete(id)
      else void v
    }
    // Envelope de volume (dB interpolado a cada 32 amostras).
    const env = this.def.envelope
    if (env?.length) {
      let g0 = dbParaGanho(valorEnvelope(env, a0 / this.taxa))
      for (let i = 0; i < n; i += 32) {
        const j = Math.min(n, i + 32)
        const g1 = dbParaGanho(valorEnvelope(env, (a0 + j) / this.taxa))
        for (let k = i; k < j; k += 1) {
          const g = g0 + ((g1 - g0) * (k - i)) / (j - i)
          L[k] *= g
          R[k] *= g
        }
        g0 = g1
      }
    }
    this.mix += n
  }

  /** Nada para tocar agora e nenhuma cauda de efeito pendente: pode pular. */
  silenciosa(n) {
    if (!this.cadeia.vazia) return false
    const a = this.mix
    return !this.clipes.some(({ ini, fim }) => fim > a && ini < a + n)
  }

  ler(L, R, n) {
    if (this.silenciosa(n)) {
      L.fill(0, 0, n)
      R.fill(0, 0, n)
      this.mix += n
    } else {
      this.misturar(L, R, n)
      if (!this.cadeia.vazia) this.cadeia.processar(L, R, n)
    }
    // Volume e pan (balanço).
    const g = dbParaGanho(this.def.volume ?? 0)
    const pan = this.def.pan ?? 0
    const gl = g * Math.min(1, 1 - pan)
    const gr = g * Math.min(1, 1 + pan)
    if (gl !== 1 || gr !== 1) {
      for (let i = 0; i < n; i += 1) {
        L[i] *= gl
        R[i] *= gr
      }
    }
    this.pos += n
  }
}

/** O que, se mudar, obriga o clipe a recomeçar a leitura. */
const estruturaClipe = (c) => `${c.fonte}|${c.inicio}|${c.de}|${c.dur}|${c.velocidade}|${c.tom}|${c.preservarTom}|${c.inverter}|${c.canais}`

export class Motor {
  constructor(taxa = TAXA) {
    this.taxa = taxa
    this.fontes = new Map()
    this.faixas = new Map()
    this.ordem = []
    this.mestre = new CadeiaViva(taxa)
    this.limitador = new Limitador(taxa, 3)
    this.limitador.configurar({ teto: -0.3, liberacao: 120 })
    this.ignorarEfeitos = false
    this.cursor = 0
    this.entrada = null // próximo quadro que entra na cadeia do mestre
    this.tL = new Float32Array(BLOCO)
    this.tR = new Float32Array(BLOCO)
    this.projeto = null
    this.somenteFaixa = null
  }

  adicionarFonte(id, canais, frames) {
    this.fontes.set(id, { canais, frames })
  }

  removerFonte(id) {
    this.fontes.delete(id)
  }

  /** Define o projeto. Devolve true se algo estrutural mudou (o que já foi calculado não vale mais). */
  definirProjeto(p, { ignorarEfeitos = this.ignorarEfeitos, somenteFaixa = this.somenteFaixa } = {}) {
    let estrutural = ignorarEfeitos !== this.ignorarEfeitos || somenteFaixa !== this.somenteFaixa || !this.projeto
    if (ignorarEfeitos !== this.ignorarEfeitos) {
      this.ignorarEfeitos = ignorarEfeitos
      // Cadeias reconstruídas na atualização abaixo.
      this.faixas.forEach((f) => f.vivos.clear())
    }
    this.somenteFaixa = somenteFaixa
    const antes = this.projeto
    this.projeto = p
    const vistos = new Set()
    for (const def of p.faixas) {
      vistos.add(def.id)
      let f = this.faixas.get(def.id)
      if (!f) {
        f = new FaixaViva(this)
        this.faixas.set(def.id, f)
        estrutural = true
      }
      const clipes = p.clipes.filter((c) => c.faixa === def.id)
      const latAntes = f.cadeia.latencia
      const assinaturaAntes = antes ? JSON.stringify(antes.clipes.filter((c) => c.faixa === def.id).map(estruturaClipe)) : ''
      if (f.atualizar(def, clipes, fadesEfetivos(p, def.id)) || f.cadeia.latencia !== latAntes) estrutural = true
      if (assinaturaAntes !== JSON.stringify(clipes.map(estruturaClipe))) estrutural = true
    }
    for (const id of [...this.faixas.keys()]) {
      if (!vistos.has(id)) {
        this.faixas.delete(id)
        estrutural = true
      }
    }
    this.ordem = p.faixas.map((f) => f.id)
    const latMestre = this.mestre.latencia
    if (this.mestre.definir(p.mestre?.efeitos, this.ignorarEfeitos) || this.mestre.latencia !== latMestre) {
      estrutural = true
      this.entrada = null
    }
    this.limitar = p.mestre?.limitar !== false
    this.volumeMestre = dbParaGanho(p.mestre?.volume ?? 0)
    return estrutural
  }

  /** Último som do projeto, em quadros. */
  get fim() {
    let m = 0
    for (const f of this.faixas.values()) m = Math.max(m, f.fim ?? 0)
    return m
  }

  latenciaMestre() {
    return this.mestre.latencia + (this.limitar ? this.limitador.latencia : 0)
  }

  /** Vai para `segundos`; com `aquecer`, toca (e descarta) o segundo anterior para as caudas de reverb/eco estarem certas. */
  posicionar(segundos, { aquecer = true } = {}) {
    const alvo = Math.max(0, Math.round(segundos * this.taxa))
    const de = aquecer ? Math.max(0, alvo - Math.round(AQUECER * this.taxa)) : alvo
    this.cursor = de
    this.entrada = null
    this.faixas.forEach((f) => {
      f.pos = null
    })
    let resto = alvo - de
    while (resto > 0) {
      const n = Math.min(BLOCO, resto)
      this.renderizar(this.tL, this.tR, n)
      resto -= n
    }
  }

  /** Prepara a cadeia do mestre a partir do cursor (lendo adiantado o atraso dela). */
  prepararMestre() {
    this.mestre.reiniciar()
    this.limitador.reiniciar()
    this.entrada = this.cursor
    let resto = this.latenciaMestre()
    const L = new Float32Array(BLOCO)
    const R = new Float32Array(BLOCO)
    while (resto > 0) {
      const n = Math.min(BLOCO, resto)
      this.somar(L, R, n)
      this.mestre.processar(L, R, n)
      if (this.limitar) this.limitador.processar(L, R, n)
      resto -= n
    }
  }

  /** Soma as faixas audíveis em [entrada, entrada + n). */
  somar(L, R, n) {
    L.fill(0, 0, n)
    R.fill(0, 0, n)
    const p = this.projeto
    if (!p) {
      this.entrada += n
      return
    }
    const solo = p.faixas.some((f) => f.solo)
    for (const id of this.ordem) {
      const f = this.faixas.get(id)
      const def = f?.def
      if (!def) continue
      const audivel = this.somenteFaixa ? id === this.somenteFaixa : solo ? def.solo : !def.mudo
      if (!audivel) {
        f.pos = null
        continue
      }
      if (f.pos !== this.entrada) f.posicionar(this.entrada)
      f.ler(this.tL, this.tR, n)
      for (let i = 0; i < n; i += 1) {
        L[i] += this.tL[i]
        R[i] += this.tR[i]
      }
    }
    this.entrada += n
  }

  /** Os próximos n quadros (n ≤ 1024) a partir do cursor. */
  renderizar(L, R, n) {
    if (this.entrada === null) this.prepararMestre()
    this.somar(L, R, n)
    if (!this.mestre.vazia) this.mestre.processar(L, R, n)
    const g = this.volumeMestre ?? 1
    if (g !== 1) {
      for (let i = 0; i < n; i += 1) {
        L[i] *= g
        R[i] *= g
      }
    }
    if (this.limitar) this.limitador.processar(L, R, n)
    this.cursor += n
  }
}

export const TAMANHO_BLOCO = BLOCO

/**
 * Renderiza [a, b) (segundos) chamando aoBloco(L, R, n) para cada bloco.
 * `aquecer`: começa um segundo antes (descartado), como na prévia.
 */
export function renderizarTrecho(motor, a, b, aoBloco, { aoProgresso, aquecer = true } = {}) {
  motor.posicionar(a, { aquecer })
  const total = Math.max(0, Math.round((b - a) * motor.taxa))
  const L = new Float32Array(BLOCO)
  const R = new Float32Array(BLOCO)
  let feito = 0
  let ultimo = 0
  while (feito < total) {
    const n = Math.min(BLOCO, total - feito)
    motor.renderizar(L, R, n)
    aoBloco(L, R, n)
    feito += n
    if (aoProgresso && feito - ultimo > motor.taxa * 2) {
      ultimo = feito
      aoProgresso(feito / total)
    }
  }
  return total
}
