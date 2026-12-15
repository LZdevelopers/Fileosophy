/**
 * Modelo do projeto do editor de áudio (dados puros: vai para o histórico
 * do Ctrl+Z, para o rascunho salvo e para o motor que toca/exporta).
 *
 *   faixas  [{ id, nome, cor, volume (dB), pan (−1…1), mudo, solo, efeitos, envelope: [{ t, db }] }]
 *   clipes  [{ id, faixa, fonte, inicio (s na linha do tempo), de / dur (s na fonte),
 *              ganho (dB), fadeIn / fadeOut (s), velocidade, tom (semitons),
 *              preservarTom, inverter, canais, efeitos }]
 *   mestre  { volume (dB), efeitos, limitar }
 *
 * Um clipe ocupa dur / velocidade segundos na linha do tempo. Clipes que se
 * sobrepõem na mesma faixa fazem crossfade automático na sobreposição.
 */
import { m, t } from '../../../i18n/index.js'

let seq = 0
export const novoId = (p) => `${p}${Date.now().toString(36)}${(seq += 1).toString(36)}`
const EPS = 1e-6

export const CORES_FAIXA = 6
export const CANAIS = [
  { valor: 'estereo', rotulo: m('Estéreo') },
  { valor: 'mono', rotulo: m('Mono (soma)') },
  { valor: 'esquerdo', rotulo: m('Só o esquerdo') },
  { valor: 'direito', rotulo: m('Só o direito') },
  { valor: 'trocar', rotulo: m('Trocar lados') },
]

export function novaFaixa(projeto, nome) {
  const n = projeto?.faixas?.length ?? 0
  return { id: novoId('f'), nome: nome ?? t('Faixa {n}', { n: n + 1 }), cor: n % CORES_FAIXA, volume: 0, pan: 0, mudo: false, solo: false, efeitos: [], envelope: [] }
}

/** Nome da próxima faixa de gravação: "Gravação N" (N = as que já existem + 1), na língua da página. */
export function nomeGravacao(faixas) {
  const prefixo = t('Gravação {n}', { n: '' }).trim()
  return t('Gravação {n}', { n: faixas.filter((f) => f.nome.startsWith(prefixo)).length + 1 })
}

export function novoProjeto() {
  const p = { versao: 2, faixas: [], clipes: [], mestre: { volume: 0, efeitos: [], limitar: true } }
  p.faixas.push(novaFaixa(p))
  return p
}

export function novoClipe(faixa, fonte, inicio, de, dur, extra = {}) {
  return { id: novoId('c'), faixa, fonte, inicio, de, dur, ganho: 0, fadeIn: 0, fadeOut: 0, velocidade: 1, tom: 0, preservarTom: true, inverter: false, canais: 'estereo', efeitos: [], ...extra }
}

/** Duração do clipe na linha do tempo. */
export const comprimento = (c) => c.dur / c.velocidade
export const fimDe = (c) => c.inicio + comprimento(c)

/** Fim do projeto (último som). */
export const duracaoProjeto = (p) => p.clipes.reduce((m, c) => Math.max(m, fimDe(c)), 0)

export const clipesDaFaixa = (p, faixa) => p.clipes.filter((c) => c.faixa === faixa).sort((a, b) => a.inicio - b.inicio)

/** Cópia do clipe com id e efeitos novos (o estado dos efeitos é de cada clipe). */
const clonar = (c, extra = {}) => ({ ...c, id: novoId('c'), efeitos: c.efeitos.map((e) => ({ ...e, id: novoId('e'), p: { ...e.p } })), ...extra })

/**
 * Corta um clipe no instante t (linha do tempo): devolve [esquerda, direita]
 * ou null se t não cai dentro dele.
 */
export function cortarClipe(c, t) {
  const fim = fimDe(c)
  if (t <= c.inicio + EPS || t >= fim - EPS) return null
  const durEsq = (t - c.inicio) * c.velocidade // na fonte
  const esq = { ...c, dur: durEsq, fadeOut: 0, fadeIn: Math.min(c.fadeIn, t - c.inicio) }
  const dir = clonar(c, { inicio: t, dur: c.dur - durEsq, fadeIn: 0, fadeOut: Math.min(c.fadeOut, fim - t) })
  if (c.inverter) {
    // Invertido: a esquerda toca o FIM do trecho da fonte.
    esq.de = c.de + c.dur - durEsq
    dir.de = c.de
  } else dir.de = c.de + durEsq
  return [esq, dir]
}

/** Corta em t todos os clipes das faixas indicadas (todas, se faixas = null). */
export function dividir(p, t, faixas = null) {
  const clipes = []
  for (const c of p.clipes) {
    const partes = !faixas || faixas.includes(c.faixa) ? cortarClipe(c, t) : null
    if (partes) clipes.push(...partes)
    else clipes.push(c)
  }
  return { ...p, clipes }
}

/** Desloca os pontos do envelope a partir de t. */
const deslocarEnvelope = (env, t, d) => env.map((x) => (x.t >= t ? { ...x, t: x.t + d } : x))

/**
 * Tira o trecho [a, b] das faixas: com `fechar`, o que vem depois anda para
 * trás (sem buraco); sem, fica um silêncio no lugar.
 */
export function removerTrecho(p, a, b, faixas, { fechar = true } = {}) {
  if (b - a < EPS) return p
  let q = dividir(dividir(p, a, faixas), b, faixas)
  const d = b - a
  const alvo = (c) => !faixas || faixas.includes(c.faixa)
  const clipes = q.clipes
    .filter((c) => !(alvo(c) && c.inicio >= a - EPS && fimDe(c) <= b + EPS))
    .map((c) => (fechar && alvo(c) && c.inicio >= b - EPS ? { ...c, inicio: c.inicio - d } : c))
  const faixasNovas = q.faixas.map((f) => {
    if (!fechar || (faixas && !faixas.includes(f.id))) return f
    const env = f.envelope.filter((x) => x.t < a || x.t > b).map((x) => (x.t > b ? { ...x, t: x.t - d } : x))
    return { ...f, envelope: env }
  })
  q = { ...q, clipes, faixas: faixasNovas }
  return q
}

/** Copia o trecho [a, b] das faixas: { duracao, faixas: [[clipes relativos a `a`], …] } na ordem das faixas. */
export function copiarTrecho(p, a, b, faixas) {
  const q = dividir(dividir(p, a, faixas), b, faixas)
  const ordem = p.faixas.map((f) => f.id).filter((id) => faixas.includes(id))
  return {
    duracao: b - a,
    faixas: ordem.map((id) =>
      q.clipes.filter((c) => c.faixa === id && c.inicio >= a - EPS && fimDe(c) <= b + EPS).map((c) => ({ ...clonar(c), inicio: c.inicio - a })),
    ),
  }
}

/**
 * Cola o que foi copiado em t, a partir da faixa `faixa` (as seguintes
 * recebem as outras faixas copiadas; cria faixas se faltar). Abre espaço:
 * o que vinha depois de t nessas faixas anda para frente.
 */
export function colarTrecho(p, copia, t, faixa) {
  let q = { ...p, faixas: [...p.faixas] }
  let idx = q.faixas.findIndex((f) => f.id === faixa)
  if (idx < 0) idx = 0
  while (q.faixas.length < idx + copia.faixas.length) q.faixas.push(novaFaixa(q))
  const alvos = copia.faixas.map((_, k) => q.faixas[idx + k].id)
  q = inserirEspaco(q, t, copia.duracao, alvos)
  const novos = copia.faixas.flatMap((lista, k) => lista.map((c) => ({ ...clonar(c), faixa: alvos[k], inicio: c.inicio + t })))
  return { ...q, clipes: [...q.clipes, ...novos] }
}

/** Abre `d` segundos de espaço em t nas faixas (o que vem depois anda para frente). */
export function inserirEspaco(p, t, d, faixas) {
  const q = dividir(p, t, faixas)
  const alvo = (id) => !faixas || faixas.includes(id)
  return {
    ...q,
    clipes: q.clipes.map((c) => (alvo(c.faixa) && c.inicio >= t - EPS ? { ...c, inicio: c.inicio + d } : c)),
    faixas: q.faixas.map((f) => (alvo(f.id) ? { ...f, envelope: deslocarEnvelope(f.envelope, t, d) } : f)),
  }
}

/** Duplica o clipe logo depois dele (o que vinha depois na faixa anda para frente). */
export function duplicarClipe(p, id) {
  const c = p.clipes.find((x) => x.id === id)
  if (!c) return p
  const fim = fimDe(c)
  const q = inserirEspaco(p, fim, comprimento(c), [c.faixa])
  return { ...q, clipes: [...q.clipes, clonar(c, { inicio: fim })] }
}

export function duplicarFaixa(p, id) {
  const f = p.faixas.find((x) => x.id === id)
  if (!f) return p
  const nova = { ...f, id: novoId('f'), nome: t('{nome} (cópia)', { nome: f.nome }), solo: false, efeitos: f.efeitos.map((e) => ({ ...e, id: novoId('e'), p: { ...e.p } })), envelope: [...f.envelope] }
  const i = p.faixas.indexOf(f)
  return {
    ...p,
    faixas: [...p.faixas.slice(0, i + 1), nova, ...p.faixas.slice(i + 1)],
    clipes: [...p.clipes, ...p.clipes.filter((c) => c.faixa === id).map((c) => clonar(c, { faixa: nova.id }))],
  }
}

export function removerFaixa(p, id) {
  const faixas = p.faixas.filter((f) => f.id !== id)
  const q = { ...p, faixas: faixas.length ? faixas : [novaFaixa({ faixas: [] })], clipes: p.clipes.filter((c) => c.faixa !== id) }
  return q
}

export const mudarClipe = (p, id, mudanca) => ({ ...p, clipes: p.clipes.map((c) => (c.id === id ? { ...c, ...(typeof mudanca === 'function' ? mudanca(c) : mudanca) } : c)) })
export const mudarFaixa = (p, id, mudanca) => ({ ...p, faixas: p.faixas.map((f) => (f.id === id ? { ...f, ...(typeof mudanca === 'function' ? mudanca(f) : mudanca) } : f)) })

/**
 * Crossfade entre dois clipes vizinhos da mesma faixa: o segundo anda `d`
 * segundos para trás e passa a sobrepor o primeiro (a sobreposição vira
 * crossfade); o resto da faixa anda junto.
 */
export function crossfade(p, idA, idB, d) {
  const a = p.clipes.find((c) => c.id === idA)
  const b = p.clipes.find((c) => c.id === idB)
  if (!a || !b || a.faixa !== b.faixa) return p
  const sobra = Math.min(d, comprimento(a) * 0.9, comprimento(b) * 0.9)
  const desloc = b.inicio - (fimDe(a) - sobra)
  if (desloc <= EPS) return p
  return { ...p, clipes: p.clipes.map((c) => (c.faixa === b.faixa && c.inicio >= b.inicio - EPS ? { ...c, inicio: c.inicio - desloc } : c)) }
}

/**
 * Volume de um trecho de uma faixa (envelope): o trecho [a, b] fica em `db`,
 * com rampas curtas nas pontas (sem estalo). Pontos dentro do trecho saem.
 */
export function volumeNoTrecho(p, faixa, a, b, db, rampa = 0.02) {
  return mudarFaixa(p, faixa, (f) => {
    const antes = valorEnvelope(f.envelope, a - rampa)
    const depois = valorEnvelope(f.envelope, b + rampa)
    const fora = f.envelope.filter((x) => x.t < a - rampa || x.t > b + rampa)
    const env = [...fora, { t: Math.max(0, a - rampa), db: antes }, { t: a, db }, { t: b, db }, { t: b + rampa, db: depois }].sort((x, y) => x.t - y.t)
    return { envelope: env }
  })
}

/** Valor do envelope (dB) em t; sem pontos, 0 dB. */
export function valorEnvelope(env, t) {
  if (!env?.length) return 0
  if (t <= env[0].t) return env[0].db
  for (let i = 1; i < env.length; i += 1) {
    if (t <= env[i].t) {
      const a = env[i - 1]
      const b = env[i]
      return b.t - a.t < EPS ? b.db : a.db + ((b.db - a.db) * (t - a.t)) / (b.t - a.t)
    }
  }
  return env[env.length - 1].db
}

/**
 * Fades efetivos de cada clipe de uma faixa: os pedidos e, onde clipes se
 * sobrepõem, o crossfade (curva de potência constante).
 * Devolve Map id → { fadeIn, fadeOut, curvaIn, curvaOut }.
 */
export function fadesEfetivos(p, faixa) {
  const lista = clipesDaFaixa(p, faixa)
  const r = new Map()
  for (let i = 0; i < lista.length; i += 1) {
    const c = lista[i]
    const comp = comprimento(c)
    let fadeIn = Math.min(c.fadeIn, comp)
    let fadeOut = Math.min(c.fadeOut, comp)
    let curvaIn = 'linear'
    let curvaOut = 'linear'
    for (let j = 0; j < lista.length; j += 1) {
      if (j === i) continue
      const o = lista[j]
      const ini = Math.max(c.inicio, o.inicio)
      const fim = Math.min(fimDe(c), fimDe(o))
      if (fim - ini <= EPS) continue
      if (o.inicio <= c.inicio && fimDe(o) < fimDe(c)) {
        // O outro começou antes: este entra em fade na sobreposição.
        if (fim - c.inicio > fadeIn) {
          fadeIn = fim - c.inicio
          curvaIn = 'potencia'
        }
      } else if (o.inicio > c.inicio && fimDe(o) >= fimDe(c)) {
        if (fimDe(c) - ini > fadeOut) {
          fadeOut = fimDe(c) - ini
          curvaOut = 'potencia'
        }
      }
    }
    r.set(c.id, { fadeIn, fadeOut, curvaIn, curvaOut })
  }
  return r
}

/** Fontes que o projeto usa (para salvar e para limpar as que sobraram). */
export const fontesUsadas = (p) => new Set(p.clipes.map((c) => c.fonte))

/**
 * Projeto do editor antigo (um trecho só, com volume/fade/silêncio/velocidade
 * aplicados a vários arquivos em sequência) convertido para faixas e clipes.
 * `fontes`: [{ id, duracao }] na ordem; `silencios(inicio, fim)` devolve as
 * pausas que o "remover silêncio" antigo tirava (já em segundos da sequência).
 */
export function converterAntigo(o, fontes, { ganhoNormalizar, silencios } = {}) {
  let p = novoProjeto()
  const faixa = p.faixas[0].id
  let pos = 0
  for (const f of fontes) {
    p.clipes.push(novoClipe(faixa, f.id, pos, 0, f.duracao))
    pos += f.duracao
  }
  if (!o) return p
  const total = pos
  const inicio = Math.max(0, o.inicio ?? 0)
  const fim = Math.min(total, o.fim || total)
  // Silêncios, de trás para frente (os tempos não mudam enquanto se tira).
  if (o.silencio && silencios) {
    for (const [a, b] of [...silencios(inicio, fim)].sort((x, y) => y[0] - x[0])) p = removerTrecho(p, a, b, [faixa])
  }
  // Corte (o fim andou para trás com o silêncio tirado dentro dele).
  const tirado = o.silencio && silencios ? silencios(inicio, fim).reduce((s, [a, b]) => s + (b - a), 0) : 0
  const fimNovo = fim - tirado
  if (fimNovo < duracaoProjeto(p) - EPS) p = removerTrecho(p, fimNovo, duracaoProjeto(p), [faixa])
  if (inicio > EPS) p = removerTrecho(p, 0, inicio, [faixa])
  const g = o.volume === 'ganho' ? o.ganho : o.volume === 'normalizar' && ganhoNormalizar ? 20 * Math.log10(Math.max(ganhoNormalizar(inicio, fim), 1e-6)) : 0
  const v = o.velocidade ?? 1
  // Velocidade: cada clipe anda proporcionalmente (a sequência continua colada).
  const clipes = clipesDaFaixa(p, faixa).map((c) => ({ ...c, inicio: c.inicio / v, velocidade: v, preservarTom: !o.tom, ganho: Math.round(g * 10) / 10 }))
  if (clipes.length) {
    clipes[0].fadeIn = Math.min(o.fadeIn ?? 0, comprimento(clipes[0]))
    const u = clipes[clipes.length - 1]
    u.fadeOut = Math.min(o.fadeOut ?? 0, comprimento(u))
  }
  return { ...p, clipes }
}
