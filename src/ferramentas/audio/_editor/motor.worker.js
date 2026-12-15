/**
 * Worker do motor de áudio: guarda o som das fontes, calcula a mixagem e
 * alimenta o AudioWorklet (prévia ao vivo), e também exporta, mede e tira o
 * perfil de ruído — tudo fora da thread da página.
 */
import { Motor, TAMANHO_BLOCO } from './motor.js'
import { EscritorWav, Medidor } from './medidas.js'
import { TAXA, fft, hann, medirPerfilRuido, N_RUIDO } from './dsp.js'
import { novoProjeto } from './projeto.js'
import { m } from '../../../i18n/index.js'

const motor = new Motor(TAXA)
let saida = null // porta do AudioWorklet
let projeto = null
let ignorarEfeitos = false

// Reprodução
const ADIANTE = Math.round(TAXA * 0.18) // quanto fica na fila do worklet
let tocando = false
let pendente = 0 // quadros mandados e ainda não tocados
let laco = null // [a, b] em quadros
let fimTocar = 0
let geracao = 0
let agendado = false

const cancelados = new Set()

function responder(id, dados, transferir = []) {
  postMessage({ id, ...dados }, transferir)
}

function agendar() {
  if (agendado || !tocando) return
  agendado = true
  setTimeout(alimentar, 0)
}

function alimentar() {
  agendado = false
  if (!tocando || !saida) return
  let vezes = 0
  while (tocando && pendente < ADIANTE && vezes < 16) {
    vezes += 1
    let n = TAMANHO_BLOCO
    if (laco) n = Math.min(n, laco[1] - motor.cursor)
    else n = Math.min(n, fimTocar - motor.cursor)
    if (n <= 0) {
      if (laco) {
        motor.posicionar(laco[0] / TAXA)
        continue
      }
      saida.postMessage({ fim: true })
      tocando = false
      break
    }
    const L = new Float32Array(n)
    const R = new Float32Array(n)
    const t = motor.cursor
    motor.renderizar(L, R, n)
    saida.postMessage({ L, R, t }, [L.buffer, R.buffer])
    pendente += n
  }
  if (tocando && pendente < ADIANTE) agendar()
}

function aoWorklet(e) {
  const m = e.data
  if (m.consumido) {
    pendente = Math.max(0, pendente - m.consumido)
    agendar()
  }
}

/** Fim de tocar: o último som + a cauda dos efeitos. */
function calcularFim(ate) {
  const temEfeitos = projeto && (projeto.mestre?.efeitos?.length || projeto.faixas.some((f) => f.efeitos.length) || projeto.clipes.some((c) => c.efeitos.length))
  return Math.max(ate ?? 0, motor.fim + (temEfeitos && !ignorarEfeitos ? Math.round(TAXA * 2) : Math.round(TAXA * 0.05)))
}

function tocar({ de, laco: l, ate }) {
  geracao += 1
  saida?.postMessage({ limpar: true, id: geracao })
  pendente = 0
  laco = l ? [Math.round(l[0] * TAXA), Math.round(l[1] * TAXA)] : null
  motor.posicionar(de)
  fimTocar = ate != null ? Math.round(ate * TAXA) : calcularFim()
  tocando = true
  agendar()
}

function parar() {
  tocando = false
  geracao += 1
  saida?.postMessage({ limpar: true, id: geracao })
  pendente = 0
}

/** Motor separado (para exportar ou medir sem atrapalhar a prévia). */
function motorSeparado(p, opcoes = {}) {
  const m = new Motor(TAXA)
  m.fontes = motor.fontes
  m.definirProjeto(p, opcoes)
  return m
}

const esperar = () => new Promise((ok) => setTimeout(ok, 0))

const CAUDA_MAX = 15 // s
const LIMIAR_CAUDA = 10 ** (-80 / 20)

/**
 * Renderiza [a, b) em fatias, cedendo a vez (para cancelar e não travar).
 * Com `cauda`, continua depois de b enquanto os efeitos de faixa e do mestre
 * (reverb, eco…) ainda soam — até 1 s seguido abaixo de −80 dB ou CAUDA_MAX —
 * e entrega só até o último som. Devolve os quadros entregues depois de b.
 */
async function renderizarAosPoucos(m, a, b, aoBloco, aoProgresso, id, cauda = false) {
  m.posicionar(a)
  const total = Math.max(0, Math.round((b - a) * TAXA))
  const L = new Float32Array(TAMANHO_BLOCO)
  const R = new Float32Array(TAMANHO_BLOCO)
  let feito = 0
  let desde = 0
  while (feito < total) {
    if (cancelados.has(id)) throw new Error('cancelado')
    const n = Math.min(TAMANHO_BLOCO, total - feito)
    m.renderizar(L, R, n)
    aoBloco(L, R, n)
    feito += n
    desde += n
    if (desde >= TAXA * 2) {
      desde = 0
      aoProgresso?.(feito / total)
      await esperar()
    }
  }
  if (!cauda) return 0
  const blocos = []
  let gerado = 0
  let ultimoSom = -1
  while (gerado < CAUDA_MAX * TAXA && gerado - ultimoSom < TAXA) {
    if (cancelados.has(id)) throw new Error('cancelado')
    const n = TAMANHO_BLOCO
    m.renderizar(L, R, n)
    for (let i = 0; i < n; i += 1) if (Math.abs(L[i]) > LIMIAR_CAUDA || Math.abs(R[i]) > LIMIAR_CAUDA) ultimoSom = gerado + i
    blocos.push([L.slice(0, n), R.slice(0, n)])
    gerado += n
  }
  const usar = ultimoSom + 1
  let entregue = 0
  for (const [bl, br] of blocos) {
    if (entregue >= usar) break
    const n = Math.min(bl.length, usar - entregue)
    aoBloco(bl, br, n)
    entregue += n
  }
  return entregue
}

async function exportar({ id, projeto: p, de, ate, bits = 16, canais = 2, normalizar = null, somenteFaixa = null, cauda = false }) {
  const opcoes = { ignorarEfeitos: false, somenteFaixa }
  const etapas = normalizar ? 2 : 1
  let ganho = 1
  let medidas = null
  if (normalizar) {
    // 1ª passada: mede o resultado (pico e loudness) para achar o ganho.
    const med = new Medidor(TAXA, { mono: canais === 1 })
    await renderizarAosPoucos(motorSeparado(p, opcoes), de, ate, (L, R, n) => med.somar(L, R, n), (v) => responder(id, { progresso: v / etapas, rotulo: m('Medindo o volume') }), id, cauda)
    const lufs = med.lufs
    const alvoPico = 10 ** ((normalizar.pico ?? -1) / 20)
    if (normalizar.tipo === 'lufs' && Number.isFinite(lufs)) ganho = 10 ** ((normalizar.lufs - lufs) / 20)
    else ganho = alvoPico / Math.max(med.pico, 1e-6)
    // Nunca passa do pico pedido.
    ganho = Math.min(ganho, alvoPico / Math.max(med.pico, 1e-6))
    medidas = { lufsAntes: lufs, picoAntes: med.picoDb }
  }
  const w = new EscritorWav({ taxa: TAXA, bits, canais, ganho })
  // Mede o arquivo como ele sai: em mono, o loudness é o do canal único.
  const med = new Medidor(TAXA, { mono: canais === 1 })
  const extra = await renderizarAosPoucos(
    motorSeparado(p, opcoes),
    de,
    ate,
    (L, R, n) => {
      w.escrever(L, R, n)
      if (ganho !== 1) {
        for (let i = 0; i < n; i += 1) {
          L[i] *= ganho
          R[i] *= ganho
        }
      }
      med.somar(L, R, n)
    },
    (v) => responder(id, { progresso: (etapas - 1 + v) / etapas, rotulo: m('Gerando o áudio') }),
    id,
    cauda,
  )
  responder(id, { pronto: true, wav: w.blob(), duracao: ate - de + extra / TAXA, medidas: { ...medidas, lufs: med.lufs, pico: med.picoDb } })
}

/** Som cru de um clipe (sem efeitos), mono, no trecho [de, ate] da linha do tempo. */
async function somDoClipe(clipe, de, ate, id) {
  const p = novoProjeto()
  p.mestre.limitar = false
  p.clipes = [{ ...clipe, faixa: p.faixas[0].id, efeitos: [] }]
  const m = motorSeparado(p, { ignorarEfeitos: true })
  const total = Math.max(0, Math.round((ate - de) * TAXA))
  const mono = new Float32Array(total)
  let k = 0
  await renderizarAosPoucos(
    m,
    de,
    ate,
    (L, R, n) => {
      for (let i = 0; i < n && k < total; i += 1) mono[k++] = (L[i] + R[i]) * 0.5
    },
    null,
    id,
  )
  return mono
}

/** Perfil de ruído automático: média do espectro dos 15% de quadros mais silenciosos. */
function perfilAutomatico(dados) {
  const N = N_RUIDO
  const f = fft(N)
  const w = hann(N)
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  const quadros = []
  for (let ini = 0; ini + N <= dados.length; ini += N / 2) {
    let e = 0
    for (let k = 0; k < N; k += 1) e += dados[ini + k] * dados[ini + k]
    quadros.push([e, ini])
  }
  if (quadros.length < 4) return null
  quadros.sort((a, b) => a[0] - b[0])
  const usar = quadros.slice(0, Math.max(4, Math.round(quadros.length * 0.15)))
  if (usar[usar.length - 1][0] / N < 1e-10) return null // silêncio digital: nada a medir
  // Só vale se os trechos mais baixos forem pausas de verdade (12 dB ou mais abaixo
  // da mediana); senão o "ruído" seria o próprio conteúdo (música sem pausas).
  const mediana = quadros[Math.floor(quadros.length / 2)][0]
  if (usar[usar.length - 1][0] > mediana * 10 ** (-12 / 10)) return null
  const soma = new Float64Array(N / 2 + 1)
  for (const [, ini] of usar) {
    for (let k = 0; k < N; k += 1) {
      re[k] = dados[ini + k] * w[k]
      im[k] = 0
    }
    f.transformar(re, im)
    for (let k = 0; k <= N / 2; k += 1) soma[k] += Math.hypot(re[k], im[k])
  }
  return Array.from(soma, (v) => Math.round((v / usar.length) * 1e5) / 1e5)
}

onmessage = async (e) => {
  const m = e.data
  try {
    switch (m.tipo) {
      case 'fonte':
        motor.adicionarFonte(
          m.fonte,
          m.canais.map((b) => new Float32Array(b)),
          m.frames,
        )
        if (projeto) motor.definirProjeto(projeto, { ignorarEfeitos })
        break
      case 'porta':
        saida = m.porta
        saida.onmessage = aoWorklet
        break
      case 'projeto': {
        projeto = m.projeto
        ignorarEfeitos = Boolean(m.ignorarEfeitos)
        const estrutural = motor.definirProjeto(projeto, { ignorarEfeitos })
        if (tocando) {
          if (!laco) fimTocar = Math.max(fimTocar, calcularFim())
          // Mudou a estrutura: refaz a fila a partir do que está tocando agora.
          if (estrutural && m.agora != null) tocar({ de: m.agora, laco: laco ? [laco[0] / TAXA, laco[1] / TAXA] : null })
        }
        break
      }
      case 'tocar':
        tocar(m)
        break
      case 'parar':
        parar()
        break
      case 'exportar':
        await exportar(m)
        break
      case 'cancelar':
        cancelados.add(m.alvo)
        break
      case 'medir': {
        // Pico e loudness do som cru de um clipe.
        const dados = await somDoClipe(m.clipe, m.de, m.ate, m.id)
        const med = new Medidor(TAXA)
        med.somar(dados, dados, dados.length)
        responder(m.id, { pronto: true, lufs: med.lufs, pico: med.picoDb })
        break
      }
      case 'perfil': {
        const dados = await somDoClipe(m.clipe, m.de, m.ate, m.id)
        const perfil = m.auto ? perfilAutomatico(dados) : medirPerfilRuido(dados)
        responder(m.id, { pronto: true, perfil })
        break
      }
      default:
    }
  } catch (erro) {
    if (m.id) responder(m.id, { erro: erro?.message === 'cancelado' ? 'cancelado' : String(erro?.message ?? erro) })
    else console.error(erro)
  }
}
