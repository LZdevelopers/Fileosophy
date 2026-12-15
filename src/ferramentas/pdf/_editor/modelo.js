/**
 * O projeto do editor de PDF (salvo no navegador, com desfazer):
 *
 *   fontes     os PDFs abertos: [{ id, arquivo }]
 *   paginas    a ordem final: [{ id, fonte, indice, giro, removidos? }]
 *              ou { id, branca: true, tamanho: [w, h], giro }
 *              removidos = { textos: [ids], imagens: [ids] } — o que foi
 *              tirado do conteúdo original (ids de motores/pdf/conteudo.js)
 *   elementos  o que se põe por cima: { id, pagina, tipo, … } em pontos, na
 *              página COMO APARECE (origem no topo esquerdo)
 *   formulario valores dos campos: { [fonte]: { [id da anotação]: valor } }
 *   ocr        texto reconhecido: { [`${fonte}:${indice}`]: { palavras, confianca, idioma } }
 *   margens    cabeçalho e rodapé (números de página entram aqui)
 *   marca      marca d'água
 *   meta       título, autor…
 */

import { diagramar } from '../../../motores/pdf/fontes'
import { m, t, tagIdioma } from '../../../i18n/index.js'

export const A4 = [595.28, 841.89]

export const MARGENS_VAZIAS = { 'topo-esquerda': '', 'topo-centro': '', 'topo-direita': '', 'base-esquerda': '', 'base-centro': '', 'base-direita': '' }

export const VAZIO = {
  fontes: [],
  paginas: [],
  elementos: [],
  formulario: {},
  ocr: {},
  margens: { ativo: false, itens: MARGENS_VAZIAS, tamanho: 10, cor: '#26262b', fonte: 'arimo', inicio: 1, distancia: 28 },
  marca: { ativo: false, texto: m('CONFIDENCIAL'), opacidade: 15, tamanho: 64, angulo: 45, cor: '#c8242b', fonte: 'arimo' },
  meta: { titulo: '', autor: '', assunto: '', palavras: '' },
  nome: null,
  versao: 2,
}

/** Projeto vazio com o texto padrão da marca d'água na língua da página. */
export const vazio = () => ({ ...VAZIO, marca: { ...VAZIO.marca, texto: t(VAZIO.marca.texto) } })

export const PADRAO_TEXTO = { fonte: 'arimo', tamanho: 14, cor: '#0b0b0d', negrito: false, italico: false, sublinhado: false, tachado: false, alinhamento: 'esquerda', entrelinha: 1.2, espacamento: 0, opacidade: 100, rot: 0, margem: 0, fundo: null, borda: null }

let seq = 0
export const novaId = (p) => `${p}${Date.now().toString(36)}${(seq += 1).toString(36)}`

/** Projetos salvos antes do editor novo (versão 1) continuam abrindo. */
export function migrar(p) {
  if (!p || p.versao === 2) return p
  const margens = { ...VAZIO.margens }
  if (p.numeros?.ativo) {
    margens.ativo = true
    margens.itens = { ...MARGENS_VAZIAS, [p.numeros.posicao ?? 'base-centro']: p.numeros.formato ?? '{n} / {total}' }
    margens.tamanho = p.numeros.tamanho ?? 11
    margens.inicio = p.numeros.inicio ?? 1
  }
  const elementos = (p.elementos ?? []).map((el) => {
    if (el.tipo === 'texto') return { ...PADRAO_TEXTO, ...el, autoLargura: true, w: el.w ?? 100 }
    if (el.tipo === 'nota') return { ...PADRAO_TEXTO, ...el, tipo: 'texto', autoLargura: true, w: 100, fundo: '#fff3a3', margem: (el.tamanho ?? 14) * 0.4, cor: el.cor ?? '#3d3200' }
    if (el.tipo === 'destaque') return { id: el.id, pagina: el.pagina, tipo: 'marcacao', estilo: 'destaque', cor: '#ffe600', retangulos: [[el.x, el.y, el.w, el.h]], x: el.x, y: el.y, w: el.w, h: el.h }
    if (el.tipo === 'retangulo') return { ...el, opacidade: 100, rot: 0 }
    if (el.tipo === 'imagem') return { opacidade: 100, rot: 0, ...el }
    return el
  })
  return { ...VAZIO, ...p, margens, marca: { ...vazio().marca, ...(p.marca ?? {}) }, formulario: p.formulario ?? {}, ocr: p.ocr ?? {}, elementos, versao: 2, numeros: undefined }
}

/** Ferramentas da barra lateral, em grupos. */
export const GRUPOS = [
  {
    id: 'editar',
    rotulo: m('Editar'),
    itens: [
      { id: 'selecionar', rotulo: m('Selecionar'), icone: 'ponteiro', dica: m('Mover, girar e mudar o tamanho do que você pôs; selecionar e copiar o texto') },
      { id: 'texto', rotulo: m('Texto'), icone: 'tipo', dica: m('Editar o texto do PDF ou escrever um novo') },
      { id: 'imagem', rotulo: m('Imagens'), icone: 'imagem', dica: m('Mexer nas imagens do PDF ou pôr uma nova') },
      { id: 'formas', rotulo: m('Formas'), icone: 'formas', dica: m('Retângulos, círculos, linhas e setas') },
    ],
  },
  {
    id: 'anotar',
    rotulo: m('Anotar'),
    itens: [
      { id: 'anotar', rotulo: m('Anotar'), icone: 'marcaTexto', dica: m('Marca-texto, sublinhado, tachado, caneta e comentários') },
      { id: 'carimbo', rotulo: m('Carimbos'), icone: 'carimbo', dica: m('Aprovado, pago, confidencial…') },
      { id: 'assinatura', rotulo: m('Assinar'), icone: 'assinatura', dica: m('Desenhe, escreva ou envie a sua assinatura') },
    ],
  },
  {
    id: 'documento',
    rotulo: m('Documento'),
    itens: [
      { id: 'paginas', rotulo: m('Páginas'), icone: 'camadas', dica: m('Organizar, inserir, numerar, cabeçalho, rodapé e marca d’água') },
      { id: 'formulario', rotulo: m('Campos'), icone: 'formulario', dica: m('Preencher os campos de formulário do PDF') },
      { id: 'ocr', rotulo: m('OCR'), icone: 'ocr', dica: m('Reconhecer o texto de páginas digitalizadas') },
      { id: 'documento', rotulo: m('Dados'), icone: 'info', dica: m('Título, autor, assunto e palavras-chave') },
    ],
  },
]
export const FERRAMENTAS = GRUPOS.flatMap((g) => g.itens)

/** Tamanho da página como aparece (com o giro do editor), em pontos. */
export function tamanhoDaPagina(pg, leituras) {
  let w
  let h
  if (pg.branca) [w, h] = pg.tamanho
  else {
    const tam = leituras[pg.fonte]?.tamanhos?.[pg.indice]
    if (!tam) return null
    ;({ w, h } = tam)
  }
  return pg.giro % 180 ? { w: h, h: w } : { w, h }
}

/** Caixa (x, y, w, h) que um elemento ocupa na página. */
export function caixaDe(el) {
  if (el.tipo === 'linha' || el.tipo === 'seta') {
    const pad = (el.espessura ?? 2) * 2 + 4
    return { x: Math.min(el.x1, el.x2) - pad, y: Math.min(el.y1, el.y2) - pad, w: Math.abs(el.x2 - el.x1) + pad * 2, h: Math.abs(el.y2 - el.y1) + pad * 2 }
  }
  if (el.tipo === 'caneta') {
    const xs = el.pontos.map((p) => p[0])
    const ys = el.pontos.map((p) => p[1])
    const pad = (el.espessura ?? 2) / 2 + 2
    return { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 }
  }
  if (el.tipo === 'marcacao') {
    const r = el.retangulos ?? []
    const x0 = Math.min(...r.map((q) => q[0]))
    const y0 = Math.min(...r.map((q) => q[1]))
    return { x: x0, y: y0, w: Math.max(...r.map((q) => q[0] + q[2])) - x0, h: Math.max(...r.map((q) => q[1] + q[3])) - y0 }
  }
  if (el.tipo === 'comentario') return { x: el.x, y: el.y, w: 20, h: 20 }
  return { x: el.x, y: el.y, w: el.w ?? 0, h: el.h ?? 0 }
}

/** Move um elemento (dx, dy) — cada tipo guarda a posição de um jeito. */
export function mover(el, dx, dy) {
  if (el.tipo === 'linha' || el.tipo === 'seta') return { x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy }
  if (el.tipo === 'caneta') return { pontos: el.pontos.map(([x, y]) => [x + dx, y + dy]) }
  if (el.tipo === 'marcacao') return { retangulos: el.retangulos.map(([x, y, w, h]) => [x + dx, y + dy, w, h]) }
  return { x: el.x + dx, y: el.y + dy }
}

/** Elementos que giram e mudam de tamanho pelas alças (os outros só se movem). */
export const transformavel = (el) => ['texto', 'imagem', 'retangulo', 'elipse', 'carimbo'].includes(el.tipo)

/** Gira o elemento junto com a página (90° no sentido horário ou anti-horário). */
export function girarComPagina(el, delta, v) {
  // v = tamanho da página ANTES de girar (como aparecia).
  const ponto = ([x, y]) => (delta === 90 ? [v.h - y, x] : [y, v.w - x])
  if (el.tipo === 'linha' || el.tipo === 'seta') {
    const [x1, y1] = ponto([el.x1, el.y1])
    const [x2, y2] = ponto([el.x2, el.y2])
    return { ...el, x1, y1, x2, y2 }
  }
  if (el.tipo === 'caneta') return { ...el, pontos: el.pontos.map(ponto) }
  if (el.tipo === 'marcacao') return { ...el, retangulos: el.retangulos.map(([x, y, w, h]) => (delta === 90 ? [v.h - y - h, x, h, w] : [y, v.w - x - w, h, w])) }
  if (el.tipo === 'comentario') {
    const [x, y] = ponto([el.x + 10, el.y + 10])
    return { ...el, x: x - 10, y: y - 10 }
  }
  // Caixas: o centro gira com a página e o elemento ganha mais 90° de giro.
  const cx = el.x + (el.w ?? 0) / 2
  const cy = el.y + (el.h ?? 0) / 2
  const [nx, ny] = ponto([cx, cy])
  return { ...el, x: nx - (el.w ?? 0) / 2, y: ny - (el.h ?? 0) / 2, rot: (((el.rot ?? 0) + delta) % 360 + 360) % 360 }
}

/** Texto de cabeçalho/rodapé com {n}, {total}, {data} e {titulo}. */
export function textoMargem(modelo, n, total, margens, meta) {
  const ini = Number(margens.inicio ?? 1) - 1
  return String(modelo ?? '')
    .replaceAll('{n}', String(n + ini))
    .replaceAll('{total}', String(total + ini))
    .replaceAll('{data}', new Date().toLocaleDateString(tagIdioma()))
    .replaceAll('{titulo}', meta?.titulo ?? '')
}

export const CARIMBOS = [
  { texto: m('APROVADO'), cor: '#15803d' },
  { texto: m('REPROVADO'), cor: '#c8242b' },
  { texto: m('PAGO'), cor: '#1d5bd8' },
  { texto: m('RECEBIDO'), cor: '#1d5bd8' },
  { texto: m('CONFIDENCIAL'), cor: '#c8242b' },
  { texto: m('URGENTE'), cor: '#c2410c' },
  { texto: m('RASCUNHO'), cor: '#52525b' },
  { texto: m('CÓPIA'), cor: '#52525b' },
]

/**
 * Cabeçalho, rodapé e marca d'água como elementos de texto comuns — a
 * prévia e o PDF desenham estes mesmos elementos. `vm`/`vw` = variantes já
 * carregadas (fontes.carregarVariante) da margem e da marca.
 */
export function montarMargens({ vm, vw, margens, marca, numero, total, meta, W, H }) {
  const lista = []
  if (marca?.ativo && marca.texto && vw) {
    const d = diagramar(vw, { texto: marca.texto, tamanho: marca.tamanho, entrelinha: 1.2 })
    lista.push({ id: 'marca', tipo: 'texto', texto: marca.texto, fonte: marca.fonte ?? 'arimo', negrito: true, tamanho: marca.tamanho, cor: marca.cor, opacidade: marca.opacidade, entrelinha: 1.2, autoLargura: true, x: W / 2 - d.largura / 2, y: H / 2 - d.altura / 2, w: d.largura, h: d.altura, rot: -marca.angulo })
  }
  if (margens?.ativo && vm) {
    const dist = margens.distancia ?? 28
    for (const [pos, modelo] of Object.entries(margens.itens ?? {})) {
      if (!modelo) continue
      const texto = textoMargem(modelo, numero, total, margens, meta)
      const d = diagramar(vm, { texto, tamanho: margens.tamanho, entrelinha: 1.2 })
      const [vert, horiz] = pos.split('-')
      const x = horiz === 'esquerda' ? dist : horiz === 'direita' ? W - dist - d.largura : (W - d.largura) / 2
      // Topo: a linha de base fica a `dist` + ascendente do alto; base: a linha de base fica a `dist` do pé.
      const base = vert === 'topo' ? dist + margens.tamanho * vm.ascendente : H - dist
      lista.push({ id: `margem-${pos}`, tipo: 'texto', texto, fonte: margens.fonte ?? 'arimo', tamanho: margens.tamanho, cor: margens.cor, entrelinha: 1.2, autoLargura: true, x, y: base - d.primeiraBase, w: d.largura, h: d.altura })
    }
  }
  return lista
}
