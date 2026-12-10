/**
 * Fontes para escrever em PDFs — no editor e no arquivo final, com as
 * MESMAS medidas:
 *
 *   Arimo   = mesmas medidas da Arial / Helvetica
 *   Tinos   = Times New Roman
 *   Cousine = Courier New
 *   Carlito = Calibri
 *   Caladea = Cambria
 *
 * (todas livres, licença OFL). Um texto do PDF escrito em Arial, quando
 * editado, volta com a Arimo e ocupa exatamente o mesmo espaço.
 *
 * Cada fonte vem dividida por alfabeto (latim, latim estendido, cirílico,
 * grego, vietnamita); só os pedaços usados são baixados. A quebra de linhas
 * (diagramar) é feita aqui, uma vez, e serve à prévia e ao PDF.
 */

export const FONTES = [
  { id: 'arimo', rotulo: 'Arimo', igual: 'Arial, Helvetica', categoria: 'sans' },
  { id: 'carlito', rotulo: 'Carlito', igual: 'Calibri', categoria: 'sans' },
  { id: 'tinos', rotulo: 'Tinos', igual: 'Times New Roman', categoria: 'serif' },
  { id: 'caladea', rotulo: 'Caladea', igual: 'Cambria', categoria: 'serif' },
  { id: 'cousine', rotulo: 'Cousine', igual: 'Courier New', categoria: 'mono' },
]
export const FONTE_PADRAO = 'arimo'

/** Família CSS registrada no navegador para a fonte. */
export const familiaCss = (id) => `hpdf-${id}`
export const pilhaCss = (id) => {
  const f = FONTES.find((x) => x.id === id) ?? FONTES[0]
  return `'${familiaCss(f.id)}', ${f.categoria === 'serif' ? 'serif' : f.categoria === 'mono' ? 'monospace' : 'sans-serif'}`
}

/* Faixas de cada pedaço (as mesmas do @font-face de cada pacote). */
const FAIXAS = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
  cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
  'cyrillic-ext': 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
  greek: 'U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF',
  'greek-ext': 'U+1F00-1FFF',
}
/** Ordem de preferência (o primeiro pedaço que tem a letra). */
const ORDEM = ['latin', 'latin-ext', 'vietnamese', 'cyrillic', 'cyrillic-ext', 'greek', 'greek-ext']
const DISPONIVEIS = {
  arimo: ORDEM,
  tinos: ORDEM,
  cousine: ORDEM,
  carlito: ORDEM,
  caladea: ['latin', 'latin-ext'],
}
const INTERVALOS = Object.fromEntries(
  Object.entries(FAIXAS).map(([k, v]) => [
    k,
    v.split(',').map((f) => {
      const [a, b] = f.replace('U+', '').split('-')
      return [parseInt(a, 16), parseInt(b ?? a, 16)]
    }),
  ]),
)
const naFaixa = (sub, cp) => INTERVALOS[sub].some(([a, b]) => cp >= a && cp <= b)

/* ─── Arquivos ───────────────────────────────────────────────────────── */

let carregador = null
/** Troca de onde vêm os bytes das fontes (os testes no Node usam o disco). */
export function definirCarregador(f) {
  carregador = f
}
async function bytesDe(id, peso, estilo, sub) {
  if (!carregador) {
    const { carregarArquivoFonte } = await import('./fontes-arquivos.js')
    carregador = carregarArquivoFonte
  }
  return carregador(id, peso, estilo, sub)
}

let fontkit = null
async function obterFontkit() {
  fontkit ??= import('@pdf-lib/fontkit').then((m) => m.default ?? m)
  return fontkit
}

const chaveVariante = (id, negrito, italico) => `${id}:${negrito ? 700 : 400}:${italico ? 'italic' : 'normal'}`
const variantes = new Map()

/**
 * Variante (fonte + negrito + itálico), com os pedaços necessários para
 * `texto` já carregados. Pode ser chamada de novo com mais texto.
 */
export async function carregarVariante(id, negrito, italico, texto = 'A') {
  const fid = DISPONIVEIS[id] ? id : FONTE_PADRAO
  const chave = chaveVariante(fid, negrito, italico)
  let v = variantes.get(chave)
  if (!v) {
    v = { id: fid, negrito: Boolean(negrito), italico: Boolean(italico), peso: negrito ? 700 : 400, estilo: italico ? 'italic' : 'normal', pedacos: new Map(), pendentes: new Map() }
    variantes.set(chave, v)
  }
  const precisa = new Set(['latin'])
  for (const c of String(texto)) {
    const cp = c.codePointAt(0)
    const sub = DISPONIVEIS[fid].find((s) => naFaixa(s, cp))
    if (sub) precisa.add(sub)
  }
  const fk = await obterFontkit()
  await Promise.all(
    [...precisa].map((sub) => {
      if (v.pedacos.has(sub)) return null
      if (!v.pendentes.has(sub)) {
        v.pendentes.set(
          sub,
          bytesDe(fid, v.peso, v.estilo, sub).then((buf) => {
            const bytes = new Uint8Array(buf)
            v.pedacos.set(sub, { bytes, fonte: fk.create(bytes) })
          }),
        )
      }
      return v.pendentes.get(sub)
    }),
  )
  const base = v.pedacos.get('latin').fonte
  v.ascendente = base.ascent / base.unitsPerEm
  v.descendente = Math.abs(base.descent) / base.unitsPerEm
  return v
}

/** Pedaço (alfabeto) que desenha o caractere, ou null se nenhum tem. */
export function pedacoDe(v, cp) {
  for (const sub of DISPONIVEIS[v.id]) {
    if (!naFaixa(sub, cp)) continue
    const p = v.pedacos.get(sub)
    if (p?.fonte.hasGlyphForCodePoint(cp)) return sub
  }
  return null
}

/** Largura de um caractere (em pontos). Sem a letra: a de "?". */
function larguraDe(v, cp, tamanho) {
  const sub = pedacoDe(v, cp)
  const f = v.pedacos.get(sub ?? 'latin').fonte
  const g = f.glyphForCodePoint(sub ? cp : 63)
  return (g.advanceWidth / f.unitsPerEm) * tamanho
}

/** Caracteres que nenhuma parte da fonte desenha (saem como "?"). */
export function semSuporte(v, texto) {
  const faltam = new Set()
  for (const c of String(texto)) {
    const cp = c.codePointAt(0)
    if (cp > 31 && !pedacoDe(v, cp)) faltam.add(c)
  }
  return [...faltam]
}

/** Largura do texto numa linha só. */
export function medir(v, texto, tamanho, espacamento = 0) {
  let w = 0
  for (const c of String(texto)) w += larguraDe(v, c.codePointAt(0), tamanho) + espacamento
  return w
}

/** Divide um texto em pedaços que usam o mesmo arquivo de fonte: [{ texto, sub, largura }]. */
function porPedaco(v, texto, tamanho, espacamento) {
  const lista = []
  for (const c of String(texto)) {
    const cp = c.codePointAt(0)
    const sub = pedacoDe(v, cp) ?? 'latin'
    const ch = pedacoDe(v, cp) ? c : '?'
    const w = larguraDe(v, cp, tamanho) + espacamento
    const ultimo = lista[lista.length - 1]
    if (ultimo && ultimo.sub === sub) {
      ultimo.texto += ch
      ultimo.largura += w
    } else lista.push({ texto: ch, sub, largura: w })
  }
  return lista
}

/**
 * Quebra o texto em linhas e posiciona cada pedaço.
 *   o = { texto, tamanho, largura (null = sem quebra automática),
 *         alinhamento: 'esquerda'|'centro'|'direita'|'justificado',
 *         entrelinha (×tamanho), espacamento (pt entre letras),
 *         manterRecuo (os espaços no começo de cada parágrafo contam) }
 * Devolve { linhas: [{ base, largura, pedacos: [{ texto, sub, x }] }],
 *           largura, altura } — base = linha de base a partir do topo.
 */
export function diagramar(v, o) {
  const tamanho = Number(o.tamanho) || 12
  const esp = Number(o.espacamento) || 0
  const alturaLinha = tamanho * (Number(o.entrelinha) || 1.2)
  const limite = o.largura ? Math.max(tamanho, o.largura) : Infinity
  const linhas = [] // { palavras: [texto], fimDeParagrafo }
  for (const paragrafo of String(o.texto ?? '').replace(/\r/g, '').split('\n')) {
    const partes = paragrafo.match(/\S+|\s+/g) ?? ['']
    let atual = ''
    let wAtual = 0
    let inicio = true
    const fechar = (fim) => {
      linhas.push({ texto: fim ? atual : atual.replace(/\s+$/, ''), fim })
      atual = ''
      wAtual = 0
    }
    for (const parte of partes) {
      const w = medir(v, parte, tamanho, esp)
      if (/^\s+$/.test(parte)) {
        // O recuo no começo do parágrafo só fica com manterRecuo (texto puro, código).
        if (atual || (o.manterRecuo && inicio)) {
          atual += parte
          wAtual += w
        }
        continue
      }
      inicio = false
      if (atual && wAtual + w > limite) fechar(false)
      if (w > limite) {
        // Palavra maior que a linha: quebra letra a letra.
        for (const c of parte) {
          const wc = medir(v, c, tamanho, esp)
          if (atual && wAtual + wc > limite) fechar(false)
          atual += c
          wAtual += wc
        }
        continue
      }
      atual += parte
      wAtual += w
    }
    fechar(true)
  }

  const larguraTexto = (t) => medir(v, t, tamanho, esp)
  const maior = Math.max(0, ...linhas.map((l) => larguraTexto(l.texto.replace(/\s+$/, ''))))
  const caixa = o.largura ? Math.max(o.largura, 1) : maior
  const meioLinha = (alturaLinha - (v.ascendente + v.descendente) * tamanho) / 2
  const saida = linhas.map((l, i) => {
    const texto = l.texto.replace(/\s+$/, '')
    const w = larguraTexto(texto)
    const base = i * alturaLinha + meioLinha + v.ascendente * tamanho
    const justificar = o.alinhamento === 'justificado' && !l.fim && /\s/.test(texto)
    let pedacos
    if (justificar) {
      const palavras = texto.split(/(\s+)/)
      const espacos = palavras.filter((p) => /^\s+$/.test(p)).length
      const sobra = (caixa - w) / Math.max(1, espacos)
      pedacos = []
      let x = 0
      for (const p of palavras) {
        if (/^\s+$/.test(p)) {
          x += larguraTexto(p) + sobra
          continue
        }
        for (const q of porPedaco(v, p, tamanho, esp)) {
          pedacos.push({ texto: q.texto, sub: q.sub, x })
          x += q.largura
        }
      }
    } else {
      let x = o.alinhamento === 'centro' ? (caixa - w) / 2 : o.alinhamento === 'direita' ? caixa - w : 0
      pedacos = porPedaco(v, texto, tamanho, esp).map((q) => {
        const p = { texto: q.texto, sub: q.sub, x }
        x += q.largura
        return p
      })
    }
    return { base, largura: justificar ? caixa : w, pedacos }
  })
  return { linhas: saida, largura: caixa, altura: Math.max(1, linhas.length) * alturaLinha, alturaLinha, primeiraBase: meioLinha + v.ascendente * tamanho }
}

/* ─── Navegador: @font-face com os mesmos arquivos ──────────────────── */

const registrados = new Set()
/** Registra no navegador os pedaços carregados da variante (para a prévia). */
export async function registrarNoNavegador(v) {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return
  const novas = []
  // Ordem inversa: com faixas que se cruzam, o navegador testa primeiro a última declarada.
  for (const sub of [...DISPONIVEIS[v.id]].reverse()) {
    const p = v.pedacos.get(sub)
    const chave = `${chaveVariante(v.id, v.negrito, v.italico)}:${sub}`
    if (!p || registrados.has(chave)) continue
    registrados.add(chave)
    const f = new FontFace(familiaCss(v.id), p.bytes, { weight: String(v.peso), style: v.estilo, unicodeRange: FAIXAS[sub] })
    novas.push(
      f.load().then((x) => {
        document.fonts.add(x)
      }),
    )
  }
  await Promise.all(novas)
}

/* ─── PDF: embutir (só as letras usadas) ─────────────────────────────── */

const embutidas = new WeakMap()
/** Fonte do pdf-lib para um pedaço da variante, embutida uma vez por documento. */
export async function embutir(doc, v, sub) {
  let mapa = embutidas.get(doc)
  if (!mapa) {
    mapa = new Map()
    embutidas.set(doc, mapa)
    doc.registerFontkit(await obterFontkit())
  }
  const chave = `${chaveVariante(v.id, v.negrito, v.italico)}:${sub}`
  if (!mapa.has(chave)) {
    const p = v.pedacos.get(sub) ?? v.pedacos.get('latin')
    // Sem ligaduras nem kerning: as larguras ficam iguais às medidas aqui.
    mapa.set(chave, doc.embedFont(p.bytes, { subset: true, features: { liga: false, kern: false, calt: false, clig: false, rlig: false, dlig: false } }))
  }
  return mapa.get(chave)
}

/* ─── Do PDF para as nossas fontes ──────────────────────────────────── */

const PARECIDAS = [
  [/arimo|arial|helvetica|liberationsans|nimbussans|freesans|swiss|verdana|tahoma|segoe|roboto|opensans|lato|sourcesans|dejavusans|noto ?sans|inter|calibri ?light/i, 'arimo', /arimo|arial|helvetica|liberationsans|nimbussans/i],
  [/carlito|calibri/i, 'carlito', /carlito|calibri/i],
  [/caladea|cambria/i, 'caladea', /caladea|cambria/i],
  [/tinos|times|liberationserif|nimbusroman|georgia|garamond|palatino|bookman|book ?antiqua|century|minion|noto ?serif|dejavuserif|serif/i, 'tinos', /tinos|times|liberationserif|nimbusroman/i],
  [/cousine|courier|liberationmono|nimbusmono|consolas|menlo|monaco|mono|code/i, 'cousine', /cousine|courier|liberationmono|nimbusmono/i],
]

/**
 * A fonte nossa mais próxima de uma fonte do PDF: { id, exata }.
 * `exata` = tem as mesmas medidas (o texto ocupa o mesmo espaço).
 */
export function fonteParecida(estilo) {
  const nome = String(estilo?.nome ?? '').replace(/\s+/g, '')
  for (const [re, id, igual] of PARECIDAS) if (re.test(nome)) return { id, exata: igual.test(nome) }
  if (estilo?.mono) return { id: 'cousine', exata: false }
  if (estilo?.serifa) return { id: 'tinos', exata: false }
  return { id: 'arimo', exata: false }
}
