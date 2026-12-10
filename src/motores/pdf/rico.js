/**
 * Texto com estilos por trecho (um elemento de texto do editor de PDF).
 *
 *   el.texto    o texto todo (continua sendo a fonte da verdade do conteúdo)
 *   el.trechos  opcional: [{ t, ...estilo }] — os pedaços, em ordem, cuja
 *               junção é el.texto. Cada pedaço só guarda o que difere do
 *               estilo do elemento (fonte, tamanho, cor, negrito…).
 *
 * Sem `trechos`, o texto inteiro tem o estilo do elemento (como antes).
 * As posições são em unidades de UTF-16 (as mesmas do DOM e do String).
 */
import { diagramar, medir, pedacoDe } from './fontes.js'

/** O que cada trecho pode ter de diferente. */
export const ESTILO_TRECHO = ['fonte', 'tamanho', 'cor', 'negrito', 'italico', 'sublinhado', 'tachado']

const iguais = (a, b) => ESTILO_TRECHO.every((k) => (a[k] ?? null) === (b[k] ?? null))
const proprio = (tr) => Object.fromEntries(ESTILO_TRECHO.filter((k) => tr[k] !== undefined).map((k) => [k, tr[k]]))

/** Estilo completo do elemento (o que vale onde o trecho não muda nada). */
export function estiloBase(el) {
  return { fonte: el.fonte ?? 'arimo', tamanho: Number(el.tamanho) || 12, cor: el.cor ?? '#000000', negrito: Boolean(el.negrito), italico: Boolean(el.italico), sublinhado: Boolean(el.sublinhado), tachado: Boolean(el.tachado) }
}

/** Os trechos com o estilo completo de cada um: [{ t, fonte, tamanho, … }]. */
export function trechosDe(el) {
  const base = estiloBase(el)
  const lista = el.trechos?.length ? el.trechos : [{ t: String(el.texto ?? '') }]
  return lista.map((tr) => ({ ...base, ...proprio(tr), t: tr.t }))
}

/**
 * Junta trechos vizinhos iguais, tira os vazios e o que repete o estilo do
 * elemento. Sem nenhuma diferença, devolve undefined (texto de um estilo só).
 */
export function normalizar(el, trechos) {
  const base = estiloBase(el)
  const saida = []
  for (const tr of trechos) {
    if (!tr.t) continue
    const limpo = { t: tr.t }
    for (const k of ESTILO_TRECHO) if (tr[k] !== undefined && tr[k] !== base[k]) limpo[k] = tr[k]
    const ultimo = saida[saida.length - 1]
    if (ultimo && iguais(proprio(ultimo), proprio(limpo))) ultimo.t += limpo.t
    else saida.push(limpo)
  }
  if (!saida.some((tr) => Object.keys(tr).length > 1)) return undefined
  return saida
}

/** Recorta os trechos entre as posições i e j (com o que cada um tem de próprio). */
function fatiar(lista, i, j) {
  const saida = []
  let pos = 0
  for (const tr of lista) {
    const ini = pos
    const fim = pos + tr.t.length
    pos = fim
    const a = Math.max(i, ini)
    const b = Math.min(j, fim)
    if (b > a) saida.push({ ...tr, t: tr.t.slice(a - ini, b - ini) })
  }
  return saida
}

/** Estilo (só o próprio) do caractere na posição i, ou do último se i passar do fim. */
function proprioEm(lista, i) {
  let pos = 0
  let ultimo = {}
  for (const tr of lista) {
    if (i < pos + tr.t.length) return proprio(tr)
    pos += tr.t.length
    ultimo = proprio(tr)
  }
  return ultimo
}

/**
 * Troca o texto mantendo os estilos: o que mudou entre o texto antigo e o
 * novo (o meio, depois do começo e antes do fim iguais) recebe o estilo da
 * letra de antes. Devolve { texto, trechos }.
 */
export function trocarTexto(el, novo) {
  novo = String(novo ?? '')
  if (!el.trechos?.length) return { texto: novo, trechos: undefined }
  const velho = String(el.texto ?? '')
  let a = 0
  while (a < velho.length && a < novo.length && velho[a] === novo[a]) a += 1
  let b = 0
  while (b < velho.length - a && b < novo.length - a && velho[velho.length - 1 - b] === novo[novo.length - 1 - b]) b += 1
  const lista = el.trechos
  const inserido = novo.slice(a, novo.length - b)
  const estilo = proprioEm(lista, a > 0 ? a - 1 : a)
  const trechos = normalizar(el, [...fatiar(lista, 0, a), { ...estilo, t: inserido }, ...fatiar(lista, velho.length - b, velho.length)])
  return { texto: novo, trechos }
}

/** Aplica `patch` (fonte, cor, negrito…) só entre as posições i e j. Devolve { trechos }. */
export function aplicarEstilo(el, i, j, patch) {
  const texto = String(el.texto ?? '')
  const lista = el.trechos?.length ? el.trechos : [{ t: texto }]
  const meio = fatiar(lista, i, j).map((tr) => ({ ...tr, ...patch }))
  return { trechos: normalizar(el, [...fatiar(lista, 0, i), ...meio, ...fatiar(lista, j, texto.length)]) }
}

/**
 * Estilo que o painel mostra para a seleção (i–j): o da primeira letra.
 * Sem seleção (i === j), o da letra antes do cursor.
 */
export function estiloEm(el, i, j) {
  const lista = trechosDe(el)
  const pos = i === j ? Math.max(0, i - 1) : i
  let acc = 0
  for (const tr of lista) {
    if (pos < acc + tr.t.length) return { ...tr, t: undefined }
    acc += tr.t.length
  }
  return { ...estiloBase(el) }
}

/**
 * Muda um texto com ou sem seleção. Com uma faixa (inicio < fim), o estilo
 * vale só para ela; sem, vale para o texto todo (e os trechos deixam de ter
 * aquele estilo próprio). `texto` mantém os estilos dos trechos.
 */
export function mudarTexto(el, patch, faixa) {
  const saida = {}
  const estilo = {}
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'texto') Object.assign(saida, trocarTexto(el, v))
    else if (ESTILO_TRECHO.includes(k)) estilo[k] = v
    else saida[k] = v
  }
  if (!Object.keys(estilo).length) return saida
  const atual = { ...el, ...saida }
  if (faixa && faixa.fim > faixa.inicio) return { ...saida, ...aplicarEstilo(atual, faixa.inicio, faixa.fim, estilo) }
  const novo = { ...atual, ...estilo }
  const trechos = atual.trechos?.length ? normalizar(novo, atual.trechos.map((tr) => Object.fromEntries(Object.entries(tr).filter(([k]) => !(k in estilo))))) : undefined
  return { ...saida, ...estilo, trechos }
}

/* ─── Diagramar (quebra de linha com estilos diferentes) ──────────────── */

/** Chave da variante de fonte de um estilo. */
export const chaveVariante = (e) => `${e.fonte}|${e.negrito ? 1 : 0}|${e.italico ? 1 : 0}`

/** Variantes que o texto usa: [{ chave, fonte, negrito, italico, texto }]. */
export function variantesDoTexto(el) {
  const mapa = new Map()
  for (const tr of trechosDe(el)) {
    const k = chaveVariante(tr)
    const x = mapa.get(k) ?? { chave: k, fonte: tr.fonte, negrito: tr.negrito, italico: tr.italico, texto: '' }
    x.texto += tr.t
    mapa.set(k, x)
  }
  if (!mapa.size) {
    const b = estiloBase(el)
    mapa.set(chaveVariante(b), { chave: chaveVariante(b), fonte: b.fonte, negrito: b.negrito, italico: b.italico, texto: 'A' })
  }
  return [...mapa.values()]
}

const espaco = (c) => /\s/.test(c)

/**
 * Quebra um texto com estilos e posiciona os pedaços (mesma regra do
 * `diagramar` de fontes.js; com um estilo só, o resultado é o mesmo).
 *   vs      Map chave da variante → variante carregada
 *   el      o elemento (texto, trechos, tamanho, entrelinha, espacamento, alinhamento…)
 *   largura null = sem quebra automática
 * Devolve { linhas: [{ base, largura, pedacos: [{ texto, sub, x, e }],
 *   tracos: [{ tipo, x, w, e }] }], largura, altura, primeiraBase, estilos }
 * — `e` é o índice do estilo em `estilos`.
 */
export function diagramarTexto(vs, el, largura) {
  const lista = trechosDe(el)
  const estilos = []
  const indice = new Map()
  const idDe = (tr) => {
    const k = JSON.stringify(ESTILO_TRECHO.map((c) => tr[c]))
    if (!indice.has(k)) {
      indice.set(k, estilos.length)
      estilos.push(Object.fromEntries(ESTILO_TRECHO.map((c) => [c, tr[c]])))
    }
    return indice.get(k)
  }
  for (const tr of lista) tr.e = idDe(tr)
  if (!estilos.length) idDe(estiloBase(el))
  const v0 = vs.get(chaveVariante(estilos[0])) ?? vs.values().next().value

  // Um estilo só: o diagramar de sempre.
  if (estilos.length === 1) {
    const e = estilos[0]
    const d = diagramar(v0, { ...el, texto: el.texto, tamanho: e.tamanho, largura })
    return {
      ...d,
      estilos,
      linhas: d.linhas.map((l) => ({
        ...l,
        pedacos: l.pedacos.map((p) => ({ ...p, e: 0 })),
        tracos: l.largura ? ['sublinhado', 'tachado'].filter((t) => e[t]).map((tipo) => ({ tipo, x: l.pedacos[0]?.x ?? 0, w: l.largura, e: 0 })) : [],
      })),
    }
  }

  const esp = Number(el.espacamento) || 0
  const ent = Number(el.entrelinha) || 1.2
  const limite = largura ? Math.max(estilos[0].tamanho, largura) : Infinity
  const vDe = (e) => vs.get(chaveVariante(estilos[e])) ?? v0
  const wDe = (c, e) => medir(vDe(e), c, estilos[e].tamanho, esp)

  // Letras com o estilo de cada uma.
  const letras = []
  for (const tr of lista) for (const c of tr.t.replace(/\r/g, '')) letras.push({ c, e: tr.e, w: c === '\n' ? 0 : wDe(c, tr.e) })

  // Parágrafos → linhas (mesmas regras do diagramar).
  const linhas = [] // { letras, fim, eVazia }
  let par = []
  const paragrafos = []
  for (const l of letras) {
    if (l.c === '\n') {
      paragrafos.push({ letras: par, e: l.e })
      par = []
    } else par.push(l)
  }
  paragrafos.push({ letras: par, e: letras[letras.length - 1]?.e ?? 0 })
  for (const p of paragrafos) {
    // Partes: sequências de espaços ou de não-espaços.
    const partes = []
    for (const l of p.letras) {
      const ultima = partes[partes.length - 1]
      if (ultima && espaco(ultima[0].c) === espaco(l.c)) ultima.push(l)
      else partes.push([l])
    }
    let atual = []
    let wAtual = 0
    let inicio = true
    const fechar = (fim) => {
      linhas.push({ letras: atual, fim, e: atual[0]?.e ?? p.letras[0]?.e ?? p.e })
      atual = []
      wAtual = 0
    }
    for (const parte of partes) {
      const w = parte.reduce((s, l) => s + l.w, 0)
      if (espaco(parte[0].c)) {
        if (atual.length || (el.manterRecuo && inicio)) {
          atual.push(...parte)
          wAtual += w
        }
        continue
      }
      inicio = false
      if (atual.length && wAtual + w > limite) fechar(false)
      if (w > limite) {
        for (const l of parte) {
          if (atual.length && wAtual + l.w > limite) fechar(false)
          atual.push(l)
          wAtual += l.w
        }
        continue
      }
      atual.push(...parte)
      wAtual += w
    }
    fechar(true)
  }

  // Tira os espaços do fim de cada linha.
  for (const l of linhas) while (l.letras.length && espaco(l.letras[l.letras.length - 1].c)) l.letras.pop()
  const larguraDe = (ls) => ls.reduce((s, l) => s + l.w, 0)
  const maior = Math.max(0, ...linhas.map((l) => larguraDe(l.letras)))
  const caixa = largura ? Math.max(largura, 1) : maior

  // Altura de cada linha: a do maior estilo dela.
  const medidas = (e) => {
    const v = vDe(e)
    const t = estilos[e].tamanho
    const h = t * ent
    const acima = (h - (v.ascendente + v.descendente) * t) / 2 + v.ascendente * t
    return { acima, abaixo: h - acima }
  }
  let y = 0
  const saida = linhas.map((l) => {
    const usados = l.letras.length ? [...new Set(l.letras.map((x) => x.e))] : [l.e]
    const acima = Math.max(...usados.map((e) => medidas(e).acima))
    const abaixo = Math.max(...usados.map((e) => medidas(e).abaixo))
    const base = y + acima
    y += acima + abaixo
    const w = larguraDe(l.letras)
    const texto = l.letras.map((x) => x.c).join('')
    const justificar = el.alinhamento === 'justificado' && !l.fim && /\s/.test(texto)
    const grupos = l.letras.reduce((n, x, k) => n + (espaco(x.c) && !espaco(l.letras[k - 1]?.c ?? 'x') ? 1 : 0), 0)
    const sobra = justificar ? (caixa - w) / Math.max(1, grupos) : 0
    let x = justificar ? 0 : el.alinhamento === 'centro' ? (caixa - w) / 2 : el.alinhamento === 'direita' ? caixa - w : 0
    const pedacos = []
    const tracos = []
    const abertos = {} // tipo → traço que a letra anterior estendeu
    let anterior = null
    for (const [k, letra] of l.letras.entries()) {
      // Justificado: cada grupo de espaços ganha a sobra (os espaços não são desenhados).
      if (justificar && espaco(letra.c) && !espaco(l.letras[k - 1]?.c ?? 'x')) x += sobra
      if (!(justificar && espaco(letra.c))) {
        const cp = letra.c.codePointAt(0)
        const sub = pedacoDe(vDe(letra.e), cp)
        const ch = sub ? letra.c : '?'
        const ult = pedacos[pedacos.length - 1]
        if (ult && ult.e === letra.e && ult.sub === (sub ?? 'latin') && anterior === k - 1) ult.texto += ch
        else pedacos.push({ texto: ch, sub: sub ?? 'latin', x, e: letra.e })
        anterior = k
      }
      // Sublinhado/tachado: um traço por sequência de letras do mesmo estilo
      // (no justificado, ele passa por cima da sobra dos espaços).
      for (const tipo of ['sublinhado', 'tachado']) {
        const t = abertos[tipo]
        if (!estilos[letra.e][tipo]) {
          abertos[tipo] = null
          continue
        }
        if (t && t.e === letra.e) t.w = x + letra.w - t.x
        else {
          abertos[tipo] = { tipo, x, w: letra.w, e: letra.e }
          tracos.push(abertos[tipo])
        }
      }
      x += letra.w
    }
    return { base, largura: justificar ? caixa : w, pedacos, tracos }
  })
  const primeira = saida[0]
  return { linhas: saida, largura: caixa, altura: Math.max(1, y), alturaLinha: primeira ? y / saida.length : estilos[0].tamanho * ent, primeiraBase: primeira?.base ?? 0, estilos }
}
