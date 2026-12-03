/**
 * Detector de andamento (BPM) — sem bibliotecas, tudo no aparelho.
 *
 *  1. Reduz o som para mono a 11 025 Hz (passa-baixa + reamostragem).
 *  2. Curva de ataques: fluxo espectral (quanto o espectro, em escala log,
 *     SOBE de um quadro para o outro, com filtro de máximo entre bins para
 *     ignorar vibrato), um quadro a cada 128 amostras (~11,6 ms).
 *  3. Autocorrelação normalizada da curva (sem a média local): batidas
 *     regulares dão picos no período e nos múltiplos dele.
 *  4. Cada candidato de 40 a 240 BPM ganha a média da autocorrelação nos
 *     múltiplos 1–4 do período (pente harmônico), pesada por uma preferência
 *     suave por andamentos perto de 130 BPM (desempata metade/dobro).
 *  5. Refino fino do período e da fase: pente de batidas sobre a curva
 *     inteira (a fase também dá onde caem as batidas, para o metrônomo).
 *  6. Confiança = força do pulso (a própria autocorrelação, de 0 a 1) ×
 *     concordância entre janelas de ~10 s analisadas em separado.
 */
import { coefBiquad, fft, hann } from '../_editor/dsp.js'

export const TAXA_ANALISE = 11025
const N = 1024
const SALTO = 128
/** Quadros da curva de ataques por segundo (~86,13). */
export const QPS = TAXA_ANALISE / SALTO
export const BPM_MIN = 40
export const BPM_MAX = 240
/** Menor trecho que dá para analisar. */
export const TRECHO_MINIMO = 4
/** O pico do fluxo espectral sai um pouco antes do ataque real (janela de 93 ms): correção medida com cliques. */
const ATRASO_QUADRO = 0.074
const JANELA_S = 10
const PASSO_JANELA_S = 5

/* ─── 1. Mono a 11 025 Hz ───────────────────────────────────────────────── */

function passaBaixa(x, freq, taxa) {
  // Dois biquads Butterworth em cascata (4ª ordem) antes de reamostrar.
  for (const q of [0.5412, 1.3066]) {
    const { b0, b1, b2, a1, a2 } = coefBiquad('passaBaixa', freq, q, 0, taxa)
    let z1 = 0
    let z2 = 0
    for (let i = 0; i < x.length; i += 1) {
      const e = x[i]
      const s = b0 * e + z1
      z1 = b1 * e - a1 * s + z2
      z2 = b2 * e - a2 * s
      x[i] = s
    }
  }
  return x
}

/** Mistura os canais e reamostra para TAXA_ANALISE. */
export function reduzir(canais, taxa) {
  const n = canais[0].length
  const mono = new Float32Array(n)
  for (const c of canais) for (let i = 0; i < n; i += 1) mono[i] += c[i] / canais.length
  if (taxa === TAXA_ANALISE) return mono
  passaBaixa(mono, TAXA_ANALISE * 0.45, taxa)
  const passo = taxa / TAXA_ANALISE
  const saida = new Float32Array(Math.floor(n / passo))
  for (let k = 0; k < saida.length; k += 1) {
    const p = k * passo
    const i = Math.floor(p)
    const f = p - i
    saida[k] = mono[i] * (1 - f) + (mono[Math.min(n - 1, i + 1)] ?? 0) * f
  }
  return saida
}

/* ─── 2. Curva de ataques ───────────────────────────────────────────────── */

/** Fluxo espectral (log, com filtro de máximo de 3 bins). `aoProgresso(0..1)` opcional. */
export function curvaAtaques(x, aoProgresso) {
  const janela = hann(N)
  const f = fft(N)
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  const nb = N / 2
  let antes = new Float32Array(nb)
  let agora = new Float32Array(nb)
  const quadros = Math.max(0, Math.floor((x.length - N) / SALTO) + 1)
  const curva = new Float32Array(quadros)
  for (let q = 0; q < quadros; q += 1) {
    const o = q * SALTO
    for (let i = 0; i < N; i += 1) {
      re[i] = x[o + i] * janela[i]
      im[i] = 0
    }
    f.transformar(re, im)
    let soma = 0
    for (let k = 1; k < nb; k += 1) {
      const m = Math.log1p(100 * Math.sqrt(re[k] * re[k] + im[k] * im[k]))
      agora[k] = m
      if (q > 0) {
        const ref = Math.max(antes[k - 1], antes[k], k + 1 < nb ? antes[k + 1] : 0)
        if (m > ref) soma += m - ref
      }
    }
    curva[q] = soma
    const t = antes
    antes = agora
    agora = t
    if (aoProgresso && (q & 2047) === 0) aoProgresso(q / quadros)
  }
  return curva
}

/** Tira a média local (~0,4 s) e o que fica abaixo dela: sobram os ataques. */
function realcar(c) {
  const n = c.length
  const r = 17
  const saida = new Float32Array(n)
  let soma = 0
  let cont = 0
  // Janela deslizante [i − r, i + r]
  for (let i = 0; i < Math.min(n, r); i += 1) {
    soma += c[i]
    cont += 1
  }
  for (let i = 0; i < n; i += 1) {
    if (i + r < n) {
      soma += c[i + r]
      cont += 1
    }
    if (i - r - 1 >= 0) {
      soma -= c[i - r - 1]
      cont -= 1
    }
    saida[i] = Math.max(0, c[i] - soma / cont)
  }
  return saida
}

/* ─── 3–4. Autocorrelação e pente harmônico ─────────────────────────────── */

const periodoDe = (bpm) => (60 * QPS) / bpm
const bpmDe = (p) => (60 * QPS) / p
const MAX_ATRASO = Math.ceil(periodoDe(BPM_MIN) * 4) + 2

/** Autocorrelação normalizada (sem a média; 1 no atraso 0). */
function autocorrelacao(e) {
  const n = e.length
  let media = 0
  for (let i = 0; i < n; i += 1) media += e[i]
  media /= n || 1
  const z = new Float32Array(n)
  let energia = 0
  for (let i = 0; i < n; i += 1) {
    z[i] = e[i] - media
    energia += z[i] * z[i]
  }
  const L = Math.min(MAX_ATRASO, n - 1)
  const ac = new Float32Array(MAX_ATRASO + 1)
  if (energia <= 1e-12 || L < 2) return { ac, valido: false }
  const base = energia / n
  for (let l = 0; l <= L; l += 1) {
    let s = 0
    for (let i = 0; i + l < n; i += 1) s += z[i] * z[i + l]
    ac[l] = s / (n - l) / base
  }
  return { ac, valido: true, ateAtraso: L }
}

function lerAc(ac, p, L) {
  if (p > L) return 0
  const i = Math.floor(p)
  const f = p - i
  return ac[i] * (1 - f) + ac[Math.min(L, i + 1)] * f
}

const PESOS = [1, 1, 0.75, 0.5]
/** Força do pulso para um andamento: média pesada da autocorrelação nos múltiplos do período. */
function forca(ac, L, bpm) {
  const p = periodoDe(bpm)
  let s = 0
  let w = 0
  for (let k = 0; k < PESOS.length; k += 1) {
    if ((k + 1) * p > L) break
    s += PESOS[k] * lerAc(ac, (k + 1) * p, L)
    w += PESOS[k]
  }
  // Metade do peso no próprio período: o dobro do andamento real não ganha
  // crédito só por acertar os múltiplos pares.
  return w ? 0.5 * lerAc(ac, p, L) + (0.5 * s) / w : 0
}

/** Preferência suave (log-normal em oitavas) por andamentos perto de 130 BPM. */
export const AJUSTE = { centro: 130, largura: 0.9 }
const preferencia = (bpm) => Math.exp(-0.5 * (Math.log2(bpm / AJUSTE.centro) / AJUSTE.largura) ** 2)

const PASSO_GRADE = 0.1
function varrer(ac, L) {
  const n = Math.round((BPM_MAX - BPM_MIN) / PASSO_GRADE) + 1
  const forcas = new Float32Array(n)
  let melhor = 0
  let melhorNota = -Infinity
  for (let i = 0; i < n; i += 1) {
    const b = BPM_MIN + i * PASSO_GRADE
    forcas[i] = forca(ac, L, b)
    const nota = forcas[i] * preferencia(b)
    if (nota > melhorNota) {
      melhorNota = nota
      melhor = i
    }
  }
  // Refino parabólico do pico na grade
  let bpm = BPM_MIN + melhor * PASSO_GRADE
  if (melhor > 0 && melhor < n - 1) {
    const nota = (j) => forcas[j] * preferencia(BPM_MIN + j * PASSO_GRADE)
    const [a, b, c] = [nota(melhor - 1), nota(melhor), nota(melhor + 1)]
    const d = a - 2 * b + c
    if (d < 0) bpm += ((0.5 * (a - c)) / d) * PASSO_GRADE
  }
  return { bpm, forcas }
}

const forcaNaGrade = (forcas, bpm) => {
  if (bpm < BPM_MIN || bpm > BPM_MAX) return null
  const p = (bpm - BPM_MIN) / PASSO_GRADE
  const i = Math.floor(p)
  const f = p - i
  return forcas[i] * (1 - f) + (forcas[Math.min(forcas.length - 1, i + 1)] ?? 0) * f
}

/* ─── 5. Refino do período e fase ───────────────────────────────────────── */

function suavizar(e) {
  const k = [0.25, 0.5, 1, 0.5, 0.25]
  const s = new Float32Array(e.length)
  for (let i = 0; i < e.length; i += 1) {
    let v = 0
    let w = 0
    for (let j = -2; j <= 2; j += 1) {
      const x = e[i + j]
      if (x !== undefined) {
        v += x * k[j + 2]
        w += k[j + 2]
      }
    }
    s[i] = v / w
  }
  return s
}

function pente(e, p, fase) {
  let s = 0
  let n = 0
  for (let t = fase; t < e.length - 1; t += p) {
    const i = Math.floor(t)
    const f = t - i
    s += e[i] * (1 - f) + e[i + 1] * f
    n += 1
  }
  return n ? s / n : 0
}

/** Procura o período (±1,5%) e a fase que alinham mais ataques ao longo do trecho inteiro. */
function refinar(e, bpm) {
  const s = suavizar(e)
  const p0 = periodoDe(bpm)
  let melhor = { p: p0, fase: 0, v: -Infinity }
  const melhorFase = (p) => {
    let m = { fase: 0, v: -Infinity }
    for (let fase = 0; fase < p; fase += 0.5) {
      const v = pente(s, p, fase)
      if (v > m.v) m = { fase, v }
    }
    return m
  }
  // Grosso (0,1%) e depois fino (0,01%) em volta do melhor.
  for (let r = -0.015; r <= 0.015 + 1e-9; r += 0.001) {
    const p = p0 * (1 + r)
    const m = melhorFase(p)
    if (m.v > melhor.v) melhor = { p, ...m }
  }
  const pg = melhor.p
  for (let r = -0.001; r <= 0.001 + 1e-9; r += 0.0001) {
    const p = pg * (1 + r)
    const m = melhorFase(p)
    if (m.v > melhor.v) melhor = { p, ...m }
  }
  // A fase em passo de meio quadro: ajusta pelo centro de massa em volta.
  return { bpm: bpmDe(melhor.p), fase: melhor.fase, periodo: melhor.p }
}

/* ─── 6. Análise completa de um trecho ──────────────────────────────────── */

function estimar(e) {
  const r = realcar(e)
  const { ac, valido, ateAtraso } = autocorrelacao(r)
  if (!valido) return null
  const { bpm, forcas } = varrer(ac, ateAtraso)
  return { bpm, forcas, forca: forcaNaGrade(forcas, bpm), realcada: r }
}

/** Mesmo andamento (até 3%)? 1; metade/dobro: 0,5; senão 0. */
function parentesco(a, b) {
  const perto = (x, y) => Math.abs(x / y - 1) < 0.03
  if (perto(a, b)) return 1
  if (perto(a, b * 2) || perto(a, b / 2)) return 0.5
  return 0
}

/**
 * Analisa a curva de ataques entre `de` e `ate` (segundos).
 * Devolve { bpm, confianca (0..1), incerto, motivo, forca, acordo, primeiraBatida (s),
 * alternativas: [{ bpm, relacao, apoio }], variacao: { de, ate } | null, janelas }
 * ou { erro: 'curto' | 'semRitmo' }.
 */
export function analisarCurva(curva, de, ate) {
  const q0 = Math.max(0, Math.floor(de * QPS))
  const q1 = Math.min(curva.length, Math.ceil(ate * QPS))
  const duracao = (q1 - q0) / QPS
  if (duracao < TRECHO_MINIMO) return { erro: 'curto', duracao }
  const e = curva.subarray(q0, q1)

  let pico = 0
  let soma = 0
  for (let i = 0; i < e.length; i += 1) {
    pico = Math.max(pico, e[i])
    soma += e[i]
  }
  const geral = estimar(e)
  let somaR = 0
  if (geral) for (let i = 0; i < e.length; i += 1) somaR += geral.realcada[i]
  const contraste = soma > 0 ? somaR / soma : 0
  if (!geral || pico < 1e-6 || soma / e.length < 1e-4) return { erro: 'semRitmo', duracao }

  const { bpm: bpmBruto, fase, periodo } = refinar(geral.realcada, geral.bpm)
  // O refino só vale se ficou perto da estimativa (proteção contra um pico vizinho estranho).
  const bpm = Math.abs(bpmBruto / geral.bpm - 1) < 0.02 ? bpmBruto : geral.bpm
  const forcaPulso = Math.max(0, geral.forca)

  // Janelas de ~10 s: o andamento se repete ao longo do trecho?
  const janelas = []
  const tamJ = Math.round(JANELA_S * QPS)
  const passoJ = Math.round(PASSO_JANELA_S * QPS)
  if (e.length >= tamJ * 1.5) {
    for (let a = 0; a + tamJ <= e.length; a += passoJ) {
      const est = estimar(e.subarray(a, a + tamJ))
      if (est) janelas.push({ t: de + a / QPS, bpm: est.bpm, forca: est.forca })
    }
  }
  const acordo = janelas.length ? janelas.reduce((s, j) => s + parentesco(j.bpm, bpm), 0) / janelas.length : 1

  // Variação de andamento: janelas na mesma "oitava" do resultado.
  let variacao = null
  const mesmas = janelas
    .map((j) => {
      for (const m of [1, 2, 0.5]) if (Math.abs((j.bpm * m) / bpm - 1) < 0.12) return j.bpm * m
      return null
    })
    .filter((x) => x !== null)
  if (mesmas.length >= 3) {
    mesmas.sort((a, b) => a - b)
    const baixo = mesmas[Math.floor(mesmas.length * 0.1)]
    const alto = mesmas[Math.ceil(mesmas.length * 0.9) - 1]
    if ((alto - baixo) / bpm > 0.04) variacao = { de: baixo, ate: alto }
  }

  // Confiança: força do pulso (0,1 = fraco … 0,45+ = muito claro) × concordância.
  const nForca = Math.min(1, Math.max(0, (forcaPulso - 0.08) / 0.32))
  const nCurto = 0.65 + 0.35 * Math.min(1, duracao / 20)
  // Ataques de verdade: som parado (acorde, zumbido) quase não tem fluxo acima da média local.
  const nAtaques = Math.min(1, Math.max(0, (somaR / e.length - 0.9) / 0.8))
  const confianca = Math.min(1, Math.max(0, nForca * (0.3 + 0.7 * acordo) * nCurto * nAtaques))

  // Alternativas: metade, dobro e (se bem apoiadas) 3/2 e 2/3.
  const ref = forcaNaGrade(geral.forcas, geral.bpm) || 1e-9
  const alternativas = []
  for (const [m, relacao] of [
    [0.5, 'metade'],
    [2, 'dobro'],
    [2 / 3, '2/3'],
    [1.5, '3/2'],
  ]) {
    const b = bpm * m
    const f = forcaNaGrade(geral.forcas, b)
    if (f === null) continue
    const apoio = Math.max(0, Math.min(1, f / ref))
    if (m === 0.5 || m === 2 || apoio > 0.6) alternativas.push({ bpm: b, relacao, apoio })
  }

  return {
    bpm,
    confianca,
    incerto: confianca < 0.45,
    // Por que a confiança ficou baixa (o fator que mais pesou).
    motivo: confianca >= 0.45 ? null : nAtaques < 0.5 ? 'continuo' : nForca < 0.5 ? 'fraco' : acordo < 0.6 ? 'muda' : 'curto',
    forca: forcaPulso,
    acordo,
    primeiraBatida: (q0 + fase) / QPS + ATRASO_QUADRO,
    periodo: periodo / QPS,
    alternativas,
    variacao,
    janelas: janelas.map((j) => ({ t: j.t, bpm: j.bpm })),
    duracao,
    contraste,
    nivel: soma / e.length,
  }
}

/** Batidas (s) dentro de [de, ate] para um andamento e uma batida de referência. */
export function batidas(bpm, referencia, de, ate) {
  const p = 60 / bpm
  const lista = []
  let t = referencia - Math.ceil((referencia - de) / p) * p
  for (; t <= ate + 1e-6; t += p) if (t >= de - 1e-6) lista.push(t)
  return lista
}

/** Andamento pelo toque: regressão linear dos instantes (ms) — mais estável que a média dos intervalos. */
export function bpmDoToque(instantes) {
  const n = instantes.length
  if (n < 2) return null
  let sx = 0
  let sy = 0
  let sxx = 0
  let sxy = 0
  for (let i = 0; i < n; i += 1) {
    sx += i
    sy += instantes[i]
    sxx += i * i
    sxy += i * instantes[i]
  }
  const inclinacao = (n * sxy - sx * sy) / (n * sxx - sx * sx)
  return inclinacao > 0 ? 60000 / inclinacao : null
}
