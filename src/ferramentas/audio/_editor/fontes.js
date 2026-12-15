/**
 * Fontes de som do editor (arquivos abertos e gravações): decodifica na taxa
 * do projeto (44,1 kHz) e mede o que a tela precisa (picos para a forma de
 * onda, energia para achar silêncios). O som decodificado vai para o worker
 * (transferido, sem cópia); aqui fica só o que se desenha.
 */
import { processarAudio } from '../../../motores/midia'
import { ErroAmigavel, cancelado } from '../../../nucleo/tarefa'
import { TAXA } from './dsp.js'
import { lerWav } from './medidas.js'
import { t } from '../../../i18n/index.js'

export const JANELA = 0.02 // s por janela de energia
export const NIVEIS = [64, 1024, 16384] // amostras por coluna de pico em cada nível
const MAX_DECODIFICAR = 300 * 1024 * 1024
/** Memória máxima do som aberto (todas as fontes): ~115 min em estéreo. */
export const MAX_BYTES = 1.2e9

/** O navegador decodifica direto (resample para 44,1 kHz incluído). */
async function decodificarNavegador(arquivo) {
  const dados = await arquivo.arrayBuffer()
  const ctx = new OfflineAudioContext(2, 1, TAXA)
  const buf = await ctx.decodeAudioData(dados)
  const canais = []
  for (let c = 0; c < Math.min(2, buf.numberOfChannels); c += 1) {
    const a = new Float32Array(buf.length)
    buf.copyFromChannel(a, c)
    canais.push(a)
  }
  return canais
}

/** Formatos que o navegador não lê (WMA, AMR, AIFF…) ou arquivos enormes: o ffmpeg converte para WAV. */
async function decodificarFfmpeg(arquivo, ctx) {
  const wav = await processarAudio(arquivo, { formato: 'wav', canais: 2, taxa: TAXA }, { sinal: ctx?.sinal, progresso: (v) => ctx?.progresso?.(v * 0.9, t('Convertendo o áudio')) })
  const { canais } = await lerWav(wav)
  return canais
}

/** Dois canais iguais = mono (guarda um só: metade da memória). */
function monoSeIgual(canais) {
  if (canais.length < 2) return canais
  const [a, b] = canais
  for (let i = 0; i < a.length; i += 7) if (Math.abs(a[i] - b[i]) > 1e-5) return canais
  return [a]
}

/**
 * Decodifica um arquivo. Devolve { canais: Float32Array[], frames, duracao }.
 * `usado`: bytes já ocupados pelas outras fontes (para o limite de memória).
 */
export async function decodificar(arquivo, { sinal, progresso, usado = 0 } = {}) {
  let canais = null
  if (arquivo.size <= MAX_DECODIFICAR) {
    try {
      progresso?.(null, t('Lendo o áudio'))
      canais = await decodificarNavegador(arquivo)
    } catch {
      canais = null
    }
  }
  cancelado(sinal)
  if (!canais) canais = await decodificarFfmpeg(arquivo, { sinal, progresso })
  cancelado(sinal)
  canais = monoSeIgual(canais)
  const frames = canais[0]?.length ?? 0
  if (!frames) throw new ErroAmigavel(t('Este arquivo não tem áudio.'))
  const bytes = frames * canais.length * 4
  if (usado + bytes > MAX_BYTES) {
    throw new ErroAmigavel(t('Com este arquivo, o projeto passaria de {n} minutos de áudio em estéreo — mais do que o navegador consegue editar de uma vez. Corte o arquivo em partes antes (Juntar e dividir áudios) ou use menos arquivos.', { n: Math.round(MAX_BYTES / (TAXA * 2 * 4 * 60)) }))
  }
  return { canais, frames, duracao: frames / TAXA }
}

/**
 * Picos (mínimo e máximo, Int16) em vários níveis e energia em janelas de
 * 20 ms (média do quadrado, mono). Também o pico geral.
 */
export function analisar(canais) {
  const frames = canais[0].length
  const niveis = NIVEIS.map((porColuna) => {
    const n = Math.ceil(frames / porColuna)
    return { porColuna, min: new Int16Array(n), max: new Int16Array(n) }
  })
  // Nível 0 direto das amostras (juntando os canais), os outros a partir dele.
  const n0 = niveis[0]
  let pico = 0
  for (let col = 0; col < n0.min.length; col += 1) {
    let mi = 0
    let ma = 0
    const a = col * n0.porColuna
    const b = Math.min(frames, a + n0.porColuna)
    for (const ch of canais) {
      for (let i = a; i < b; i += 1) {
        const v = ch[i]
        if (v < mi) mi = v
        if (v > ma) ma = v
      }
    }
    if (-mi > pico) pico = -mi
    if (ma > pico) pico = ma
    n0.min[col] = Math.max(-32767, Math.round(mi * 32767))
    n0.max[col] = Math.min(32767, Math.round(ma * 32767))
  }
  for (let k = 1; k < niveis.length; k += 1) {
    const ant = niveis[k - 1]
    const nv = niveis[k]
    const razao = nv.porColuna / ant.porColuna
    for (let col = 0; col < nv.min.length; col += 1) {
      let mi = 0
      let ma = 0
      const a = col * razao
      const b = Math.min(ant.min.length, a + razao)
      for (let i = a; i < b; i += 1) {
        if (ant.min[i] < mi) mi = ant.min[i]
        if (ant.max[i] > ma) ma = ant.max[i]
      }
      nv.min[col] = mi
      nv.max[col] = ma
    }
  }
  const porJanela = Math.round(JANELA * TAXA)
  const nj = Math.ceil(frames / porJanela)
  const energia = new Float32Array(nj)
  for (let j = 0; j < nj; j += 1) {
    let s = 0
    const a = j * porJanela
    const b = Math.min(frames, a + porJanela)
    for (const ch of canais) for (let i = a; i < b; i += 1) s += ch[i] * ch[i]
    energia[j] = s / Math.max(1, (b - a) * canais.length)
  }
  return { niveis, energia, pico, frames }
}

const db = (p) => 10 * Math.log10(Math.max(p, 1e-12))

/**
 * Pausas (s, na fonte) dentro de [de, ate]: trechos abaixo de `limiar` dB.
 * modo 'pontas': só começo e fim; 'tudo': também as do meio com `minimo` s ou mais.
 */
export function silenciosNaFonte(analise, de, ate, { limiar = -45, modo = 'pontas', minimo = 0.5 } = {}) {
  const { energia } = analise
  const j0 = Math.max(0, Math.floor(de / JANELA))
  const j1 = Math.min(energia.length, Math.ceil(ate / JANELA))
  const mudo = (j) => db(energia[j]) < limiar
  const r = []
  let a = j0
  while (a < j1 && mudo(a)) a += 1
  if (a >= j1) return [[de, ate]]
  if (a > j0) r.push([de, a * JANELA])
  let b = j1 - 1
  while (b > a && mudo(b)) b -= 1
  if (modo === 'tudo') {
    let j = a
    while (j <= b) {
      if (!mudo(j)) {
        j += 1
        continue
      }
      const ini = j
      while (j <= b && mudo(j)) j += 1
      // Deixa um respiro de 0,1 s de cada lado (corte natural, sem engolir o fim da palavra).
      if ((j - ini) * JANELA >= minimo) r.push([ini * JANELA + 0.1, j * JANELA - 0.1])
    }
  }
  if (b < j1 - 1) r.push([(b + 1) * JANELA, ate])
  return r.filter(([x, y]) => y - x > 0.01)
}

/** Pico (0…1) da fonte dentro de [de, ate] (s), pelos picos guardados. */
export function picoNaFonte(analise, de, ate) {
  const nv = analise.niveis[0]
  const a = Math.max(0, Math.floor((de * TAXA) / nv.porColuna))
  const b = Math.min(nv.min.length, Math.ceil((ate * TAXA) / nv.porColuna))
  let p = 0
  for (let i = a; i < b; i += 1) p = Math.max(p, -nv.min[i], nv.max[i])
  return p / 32767
}
