/**
 * O conteúdo de uma página de PDF (content stream) lido operador por
 * operador, para EDITAR o que já existe nela:
 *
 *   - cada trecho de texto (Tj, TJ, ', ") com a posição, a fonte, o tamanho,
 *     a cor e o lugar exato (bytes) onde está escrito;
 *   - cada imagem desenhada direto na página (Do de imagem e imagens
 *     embutidas BI…ID…EI), com o retângulo que ocupa.
 *
 * Tirar um texto não deixa tarja branca nem texto invisível: o trecho é
 * trocado por um deslocamento do mesmo tamanho ([-n] TJ). O texto some do
 * arquivo (não dá mais para copiar nem buscar) e o que vem depois dele na
 * mesma linha não sai do lugar.
 *
 * Só o conteúdo de primeiro nível é editável. Texto dentro de grupos
 * (Form XObjects) aparece na página, mas fica marcado como não editável:
 * mexer no grupo mudaria todos os lugares que o usam.
 */

const obterPdfLib = () => import('pdf-lib')

/* ─── Leitura dos bytes ───────────────────────────────────────────────── */

const ESPACO = new Set([0, 9, 10, 12, 13, 32])
const DELIM = new Set([0x28, 0x29, 0x3c, 0x3e, 0x5b, 0x5d, 0x7b, 0x7d, 0x2f, 0x25])
const FIM_ARRAY = Symbol('fim-array')
const FIM_DICT = Symbol('fim-dict')

/** Nome PDF (/F1) lido do conteúdo. */
export class Nome {
  constructor(n) {
    this.n = n
  }
}
/** Palavra-chave (operador). */
class Palavra {
  constructor(p) {
    this.p = p
  }
}

const NUMERO = /^[+-]?(\d+\.?\d*|\.\d+)$/

function pularEspacos(b, i) {
  while (i < b.length) {
    if (ESPACO.has(b[i])) i += 1
    else if (b[i] === 0x25) while (i < b.length && b[i] !== 10 && b[i] !== 13) i += 1
    else break
  }
  return i
}

/** Lê um valor a partir de `L.i`. Devolve o valor (ou Palavra, ou um dos FIM_*). */
function lerValor(b, L) {
  const c = b[L.i]
  if (c === 0x2f) {
    // Nome: /Abc#20d
    let i = L.i + 1
    let s = ''
    while (i < b.length && !ESPACO.has(b[i]) && !DELIM.has(b[i])) {
      if (b[i] === 0x23 && i + 2 < b.length) {
        s += String.fromCharCode(parseInt(String.fromCharCode(b[i + 1], b[i + 2]), 16))
        i += 3
      } else {
        s += String.fromCharCode(b[i])
        i += 1
      }
    }
    L.i = i
    return new Nome(s)
  }
  if (c === 0x28) {
    // Texto literal, com parênteses aninhados e escapes.
    const saida = []
    let i = L.i + 1
    let nivel = 1
    while (i < b.length) {
      const x = b[i]
      if (x === 0x5c) {
        const y = b[i + 1]
        i += 2
        if (y === 0x6e) saida.push(10)
        else if (y === 0x72) saida.push(13)
        else if (y === 0x74) saida.push(9)
        else if (y === 0x62) saida.push(8)
        else if (y === 0x66) saida.push(12)
        else if (y === 13) {
          if (b[i] === 10) i += 1
        } else if (y === 10) {
          /* continuação de linha */
        } else if (y >= 0x30 && y <= 0x37) {
          let o = y - 0x30
          for (let k = 0; k < 2 && b[i] >= 0x30 && b[i] <= 0x37; k += 1) {
            o = o * 8 + (b[i] - 0x30)
            i += 1
          }
          saida.push(o & 255)
        } else if (y != null) saida.push(y)
        continue
      }
      if (x === 0x28) nivel += 1
      else if (x === 0x29) {
        nivel -= 1
        if (nivel === 0) {
          i += 1
          break
        }
      }
      saida.push(x)
      i += 1
    }
    L.i = i
    return Uint8Array.from(saida)
  }
  if (c === 0x3c) {
    if (b[L.i + 1] === 0x3c) {
      // Dicionário: << /Chave valor … >>
      L.i += 2
      const d = {}
      for (;;) {
        L.i = pularEspacos(b, L.i)
        if (L.i >= b.length) break
        const k = lerValor(b, L)
        if (k === FIM_DICT) break
        L.i = pularEspacos(b, L.i)
        const v = lerValor(b, L)
        if (v === FIM_DICT) break
        if (k instanceof Nome) d[k.n] = v
      }
      return d
    }
    // Texto em hexadecimal: <48656c6c6f>
    let i = L.i + 1
    let hex = ''
    while (i < b.length && b[i] !== 0x3e) {
      if (!ESPACO.has(b[i])) hex += String.fromCharCode(b[i])
      i += 1
    }
    L.i = i + 1
    if (hex.length % 2) hex += '0'
    const saida = new Uint8Array(hex.length / 2)
    for (let k = 0; k < saida.length; k += 1) saida[k] = parseInt(hex.slice(k * 2, k * 2 + 2), 16) || 0
    return saida
  }
  if (c === 0x3e && b[L.i + 1] === 0x3e) {
    L.i += 2
    return FIM_DICT
  }
  if (c === 0x5b) {
    L.i += 1
    const lista = []
    for (;;) {
      L.i = pularEspacos(b, L.i)
      if (L.i >= b.length) break
      const v = lerValor(b, L)
      if (v === FIM_ARRAY) break
      if (v instanceof Palavra || v === FIM_DICT) continue
      lista.push(v)
    }
    return lista
  }
  if (c === 0x5d) {
    L.i += 1
    return FIM_ARRAY
  }
  if (DELIM.has(c)) {
    // Delimitador perdido (conteúdo malformado): ignora.
    L.i += 1
    return new Palavra('')
  }
  let i = L.i
  let s = ''
  while (i < b.length && !ESPACO.has(b[i]) && !DELIM.has(b[i])) {
    s += String.fromCharCode(b[i])
    i += 1
  }
  L.i = i
  if (NUMERO.test(s)) return Number(s)
  if (s === 'true') return true
  if (s === 'false') return false
  if (s === 'null') return null
  return new Palavra(s)
}

/**
 * Lista de operações do conteúdo: [{ op, args, ini, fim }], com `ini`/`fim`
 * cobrindo os operandos e o operador (para trocar o trecho inteiro).
 */
export function lerOperacoes(b) {
  const ops = []
  const L = { i: 0 }
  let args = []
  let ini = null
  while (L.i < b.length) {
    L.i = pularEspacos(b, L.i)
    if (L.i >= b.length) break
    const comeco = L.i
    const v = lerValor(b, L)
    if (v === FIM_ARRAY || v === FIM_DICT) continue
    if (!(v instanceof Palavra)) {
      args.push(v)
      ini ??= comeco
      continue
    }
    if (!v.p) continue
    if (v.p === 'BI') {
      // Imagem embutida: BI /W 10 /H 10 … ID <dados> EI
      const dict = {}
      for (;;) {
        L.i = pularEspacos(b, L.i)
        if (L.i >= b.length) break
        const k = lerValor(b, L)
        if (k instanceof Palavra) {
          if (k.p === 'ID') break
          continue
        }
        L.i = pularEspacos(b, L.i)
        const val = lerValor(b, L)
        if (k instanceof Nome) dict[k.n] = val
      }
      let j = L.i + 1
      while (j < b.length - 1 && !(b[j] === 0x45 && b[j + 1] === 0x49 && ESPACO.has(b[j - 1]) && (j + 2 >= b.length || ESPACO.has(b[j + 2]) || DELIM.has(b[j + 2])))) j += 1
      L.i = Math.min(b.length, j + 2)
      ops.push({ op: 'BI', args: [dict], ini: ini ?? comeco, fim: L.i })
    } else ops.push({ op: v.p, args, ini: ini ?? comeco, fim: L.i })
    args = []
    ini = null
  }
  return ops
}

/* ─── Matrizes ───────────────────────────────────────────────────────── */

export const IDENTIDADE = [1, 0, 0, 1, 0, 0]
/** m1 × m2 (aplica m1 e depois m2, como no PDF). */
export const multiplicar = (m1, m2) => [
  m1[0] * m2[0] + m1[1] * m2[2],
  m1[0] * m2[1] + m1[1] * m2[3],
  m1[2] * m2[0] + m1[3] * m2[2],
  m1[2] * m2[1] + m1[3] * m2[3],
  m1[4] * m2[0] + m1[5] * m2[2] + m2[4],
  m1[4] * m2[1] + m1[5] * m2[3] + m2[5],
]
export const aplicar = (m, x, y) => [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]]

/* ─── Fontes do PDF (larguras dos caracteres) ────────────────────────── */

let padroes = null
/** Medidas das 14 fontes padrão do PDF (as que vêm sem larguras no arquivo). */
async function carregarPadroes() {
  padroes ??= import('@pdf-lib/standard-fonts')
  return padroes
}

const NOMES_PADRAO = [
  [/^(helvetica|arial)(mt)?$/i, 'Helvetica'],
  [/^(helvetica|arial)(mt)?[-,]?(bold)$/i, 'Helvetica-Bold'],
  [/^(helvetica|arial)(mt)?[-,]?(oblique|italic)$/i, 'Helvetica-Oblique'],
  [/^(helvetica|arial)(mt)?[-,]?(boldoblique|bolditalic)$/i, 'Helvetica-BoldOblique'],
  [/^(times(-roman)?|timesnewroman(ps)?(mt)?)$/i, 'Times-Roman'],
  [/^times(newroman(ps)?(mt)?)?[-,]?bold$/i, 'Times-Bold'],
  [/^times(newroman(ps)?(mt)?)?[-,]?italic$/i, 'Times-Italic'],
  [/^times(newroman(ps)?(mt)?)?[-,]?bolditalic$/i, 'Times-BoldItalic'],
  [/^courier(new)?(ps)?(mt)?$/i, 'Courier'],
  [/^courier(new)?(ps)?(mt)?[-,]?bold$/i, 'Courier-Bold'],
  [/^courier(new)?(ps)?(mt)?[-,]?(oblique|italic)$/i, 'Courier-Oblique'],
  [/^courier(new)?(ps)?(mt)?[-,]?(boldoblique|bolditalic)$/i, 'Courier-BoldOblique'],
  [/^symbol$/i, 'Symbol'],
  [/^zapfdingbats$/i, 'ZapfDingbats'],
]

/** "ABCDEF+Arial-BoldMT" → "Arial-BoldMT". */
export const semPrefixo = (nome) => String(nome ?? '').replace(/^[A-Z]{6}\+/, '')

/** Família, negrito, itálico, serifa e monoespaçada a partir do nome e do descritor. */
export function estiloDaFonte(nomeBase, flags = 0, peso = 0, anguloItalico = 0) {
  const nome = semPrefixo(nomeBase)
  const familia = nome
    .replace(/[-,_ ]?(bold|semibold|demibold|demi|black|heavy|medium|light|regular|roman|book|italic|oblique|it|mt|ps|psmt)+$/gi, '')
    .replace(/(bold|italic|oblique|regular)/gi, '')
    .replace(/[-,_]+$/, '')
  const negrito = /bold|black|heavy|semibold|demi/i.test(nome) || peso >= 600 || Boolean(flags & 262144)
  const italico = /italic|oblique|[-,]it$/i.test(nome) || anguloItalico !== 0 || Boolean(flags & 64)
  const mono = Boolean(flags & 1) || /courier|mono|consol|code/i.test(nome)
  const serifa = Boolean(flags & 2) || /times|roman|serif|georgia|garamond|cambria|book|minion|palatino|caladea|tinos/i.test(nome)
  return { nome, familia: familia || nome, negrito, italico, mono, serifa: serifa && !/sans/i.test(nome) }
}

/** Lê o mapa de códigos (CMap embutido) só para saber quantos bytes cada código usa. */
function bytesDoCMap(texto) {
  const tamanhos = new Set()
  for (const m of texto.matchAll(/begincodespacerange([\s\S]*?)endcodespacerange/g)) {
    for (const r of m[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) tamanhos.add(r[1].length / 2)
  }
  return tamanhos.size === 1 ? [...tamanhos][0] : null
}

/**
 * Informações de uma fonte da página: como separar os códigos de um texto
 * e a largura (em milésimos do tamanho) de cada código.
 */
async function infoFonte(doc, dict) {
  const { PDFName, PDFArray, PDFNumber, PDFDict, PDFRawStream, PDFStream, decodePDFRawStream } = await obterPdfLib()
  const ctx = doc.context
  const obter = (d, k) => (d ? ctx.lookup(d.get(PDFName.of(k))) : undefined)
  const nomeDe = (x) => (x instanceof PDFName ? x.decodeText?.() ?? x.asString().slice(1) : undefined)
  const num = (x) => (x instanceof PDFNumber ? x.asNumber() : undefined)

  const subtipo = nomeDe(obter(dict, 'Subtype'))
  const nomeBase = nomeDe(obter(dict, 'BaseFont')) ?? ''
  let descritor = obter(dict, 'FontDescriptor')
  const info = { subtipo, nomeBase, bytes: 1, editavel: true, larguras: new Map(), padrao: 0, escala: 0.001 }

  if (subtipo === 'Type0') {
    const desc = obter(dict, 'DescendantFonts')
    const filha = desc instanceof PDFArray ? ctx.lookup(desc.get(0)) : null
    descritor = obter(filha, 'FontDescriptor')
    info.padrao = num(obter(filha, 'DW')) ?? 1000
    const W = obter(filha, 'W')
    if (W instanceof PDFArray) {
      const itens = W.asArray().map((x) => ctx.lookup(x))
      for (let i = 0; i < itens.length; ) {
        const c = num(itens[i])
        const prox = itens[i + 1]
        if (prox instanceof PDFArray) {
          prox.asArray().forEach((w, k) => info.larguras.set(c + k, num(ctx.lookup(w)) ?? info.padrao))
          i += 2
        } else {
          const fim = num(prox)
          const w = num(itens[i + 2]) ?? info.padrao
          if (c != null && fim != null && fim - c < 70000) for (let k = c; k <= fim; k += 1) info.larguras.set(k, w)
          i += 3
        }
      }
    }
    const enc = obter(dict, 'Encoding')
    const nomeEnc = nomeDe(enc)
    if (nomeEnc) {
      info.bytes = 2
      // Só Identity tem código = 2 bytes garantido; as outras CMaps padrão podem misturar 1 e 2 bytes.
      if (!/^Identity-[HV]$/.test(nomeEnc)) info.editavel = /UCS2|UTF16/.test(nomeEnc)
      if (/-V$/.test(nomeEnc)) info.editavel = false // escrita vertical
    } else if (enc instanceof PDFRawStream || enc instanceof PDFStream) {
      try {
        const n = bytesDoCMap(new TextDecoder('latin1').decode(decodePDFRawStream(enc).decode()))
        info.bytes = n ?? 2
        if (n == null) info.editavel = false
      } catch {
        info.bytes = 2
        info.editavel = false
      }
    }
  } else {
    const primeiro = num(obter(dict, 'FirstChar')) ?? 0
    const W = obter(dict, 'Widths')
    if (subtipo === 'Type3') {
      const fm = obter(dict, 'FontMatrix')
      if (fm instanceof PDFArray) info.escala = num(ctx.lookup(fm.get(0))) ?? 0.001
      info.editavel = false // desenhos, não letras: não dá para reescrever com outra fonte
    }
    info.padrao = num(obter(descritor, 'MissingWidth')) ?? 0
    if (W instanceof PDFArray) W.asArray().forEach((w, k) => info.larguras.set(primeiro + k, num(ctx.lookup(w)) ?? info.padrao))
    else {
      // Fonte padrão sem larguras no arquivo (Helvetica, Times…): medidas conhecidas.
      const sem = semPrefixo(nomeBase).replace(/\s+/g, '')
      const padrao = NOMES_PADRAO.find(([re]) => re.test(sem))?.[1]
      if (padrao) {
        const { Font, Encodings } = await carregarPadroes()
        const metricas = Font.load(padrao)
        const codificacao = padrao === 'Symbol' ? Encodings.Symbol : padrao === 'ZapfDingbats' ? Encodings.ZapfDingbats : Encodings.WinAnsi
        const nomes = new Map(Object.values(codificacao.unicodeMappings).map(([codigo, nome]) => [codigo, nome]))
        // Diferenças (/Differences) trocam o nome do caractere de alguns códigos.
        const enc = obter(dict, 'Encoding')
        const dif = enc instanceof PDFDict ? obter(enc, 'Differences') : null
        if (dif instanceof PDFArray) {
          let codigo = 0
          for (const x of dif.asArray().map((y) => ctx.lookup(y))) {
            if (x instanceof PDFNumber) codigo = x.asNumber()
            else if (x instanceof PDFName) nomes.set(codigo++, nomeDe(x))
          }
        }
        for (let c = 0; c < 256; c += 1) {
          const nome = nomes.get(c)
          if (nome) info.larguras.set(c, metricas.getWidthOfGlyph(nome) ?? 0)
        }
        if (/Courier/.test(padrao)) info.padrao = 600
      } else info.editavel = false // sem larguras e fora das 14 padrão: posições não confiáveis
    }
  }
  const flags = num(obter(descritor, 'Flags')) ?? 0
  info.estilo = estiloDaFonte(nomeBase, flags, num(obter(descritor, 'FontWeight')) ?? 0, num(obter(descritor, 'ItalicAngle')) ?? 0)
  info.largura = (codigo) => (info.larguras.get(codigo) ?? info.padrao) * info.escala * 1000
  info.codigos = (bytes) => {
    const lista = []
    if (info.bytes === 2) for (let i = 0; i + 1 < bytes.length; i += 2) lista.push((bytes[i] << 8) | bytes[i + 1])
    else for (const b of bytes) lista.push(b)
    return lista
  }
  return info
}

/* ─── Cores ──────────────────────────────────────────────────────────── */

const hex2 = (v) =>
  Math.round(Math.min(1, Math.max(0, v)) * 255)
    .toString(16)
    .padStart(2, '0')
const corRgb = (r, g, b) => `#${hex2(r)}${hex2(g)}${hex2(b)}`
const corCmyk = (c, m, y, k) => corRgb((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k))
function corDeComponentes(n) {
  if (n.length === 1) return corRgb(n[0], n[0], n[0])
  if (n.length === 3) return corRgb(...n)
  if (n.length === 4) return corCmyk(...n)
  return null
}

/* ─── Análise da página ──────────────────────────────────────────────── */

/** Bytes do conteúdo da página (todos os streams, na ordem). */
async function bytesDoConteudo(pagina) {
  const { PDFArray, PDFRawStream, PDFStream, decodePDFRawStream } = await obterPdfLib()
  const ctx = pagina.doc.context
  const conteudo = ctx.lookup(pagina.node.Contents())
  const lista = conteudo instanceof PDFArray ? conteudo.asArray().map((r) => ctx.lookup(r)) : conteudo ? [conteudo] : []
  const partes = []
  for (const s of lista) {
    if (s instanceof PDFRawStream) partes.push(decodePDFRawStream(s).decode())
    else if (s instanceof PDFStream) partes.push(s.getUnencodedContents?.() ?? s.getContents())
  }
  const total = partes.reduce((a, p) => a + p.length + 1, 0)
  const b = new Uint8Array(total)
  let o = 0
  for (const p of partes) {
    b.set(p, o)
    o += p.length
    b[o] = 10
    o += 1
  }
  return b
}

/**
 * Analisa uma página do pdf-lib. Devolve:
 *   textos   [{ id, x0, y0, x1, y1, tamanho, angulo, fonte, cor, editavel, … }]
 *            (posições no espaço do PDF: origem embaixo à esquerda)
 *   imagens  [{ id, nome?, embutida?, cantos: [[x,y]×4], caixa: [x0,y0,x1,y1], largura, altura }]
 *   fontes   { recurso → { estilo, editavel } }
 *   grupos   quantos Form XObjects a página desenha (texto lá dentro não é editável)
 */
export async function analisarPagina(pagina) {
  const { PDFName, PDFDict, PDFRawStream, PDFStream, PDFNumber } = await obterPdfLib()
  const doc = pagina.doc
  const ctx = doc.context
  const bytes = await bytesDoConteudo(pagina)
  const ops = lerOperacoes(bytes)
  const recursos = pagina.node.Resources()
  const dicFontes = recursos ? ctx.lookup(recursos.get(PDFName.of('Font'))) : null
  const dicXObj = recursos ? ctx.lookup(recursos.get(PDFName.of('XObject'))) : null

  const fontes = {}
  const fonteDe = async (nome) => {
    if (nome in fontes) return fontes[nome]
    const d = dicFontes instanceof PDFDict ? ctx.lookup(dicFontes.get(PDFName.of(nome))) : null
    fontes[nome] = d instanceof PDFDict ? await infoFonte(doc, d).catch(() => null) : null
    return fontes[nome]
  }
  const tipoXObj = (nome) => {
    const s = dicXObj instanceof PDFDict ? ctx.lookup(dicXObj.get(PDFName.of(nome))) : null
    if (!(s instanceof PDFRawStream || s instanceof PDFStream)) return null
    const sub = s.dict.get(PDFName.of('Subtype'))
    const num = (k) => {
      const v = ctx.lookup(s.dict.get(PDFName.of(k)))
      return v instanceof PDFNumber ? v.asNumber() : 0
    }
    return { tipo: sub?.asString?.().slice(1), largura: num('Width'), altura: num('Height') }
  }

  const textos = []
  const imagens = []
  const tracos = [] // traços finos e retos (sublinhados e tachados desenhados à parte do texto)
  let grupos = 0
  let gs = { ctm: IDENTIDADE, cor: '#000000', corTraco: '#000000', espaco: 1, espacoTraco: 1, largura: 1, fonte: null, tfs: 0, tc: 0, tw: 0, th: 1, tl: 0, ts: 0, tr: 0, recorte: false }
  let caminho = [] // subcaminhos do caminho em construção: [[x, y], …] já no espaço da página
  const ponto = (x, y) => aplicar(gs.ctm, x, y)
  /** Fim de um caminho pintado: guarda se for um traço fino e reto. */
  const pintar = (o) => {
    const sub = caminho.filter((c) => c.length)
    caminho = []
    if (o.op === 'n' || !sub.length) return
    const pts = sub.flat()
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    const traco = /^[Ss]$/.test(o.op)
    const esp = traco ? gs.largura * Math.hypot(gs.ctm[2], gs.ctm[3]) : 0
    const caixa = [Math.min(...xs), Math.min(...ys) - esp / 2, Math.max(...xs), Math.max(...ys) + esp / 2]
    const w = caixa[2] - caixa[0]
    const h = caixa[3] - caixa[1]
    // Fino e deitado: até 4 pt de altura e bem mais largo que alto.
    if (h > 4 || w < Math.max(2, h * 3)) return
    tracos.push({ id: `d${tracos.length}`, ini: o.ini, fim: o.fim, op: o.op, caixa, cor: traco ? gs.corTraco : gs.cor, partes: sub.length })
  }
  const pilha = []
  let tm = IDENTIDADE
  let tlm = IDENTIDADE
  const td = (tx, ty) => {
    tlm = multiplicar([1, 0, 0, 1, tx, ty], tlm)
    tm = tlm
  }

  const mostrar = async (o, partes) => {
    const f = gs.fonte ? await fonteDe(gs.fonte) : null
    const m = multiplicar(tm, gs.ctm)
    const [x0, y0] = aplicar(m, 0, gs.ts)
    let avanco = 0 // no espaço do texto (já com Tfs e Th)
    let glifos = 0
    for (const p of partes) {
      if (typeof p === 'number') {
        avanco -= (p / 1000) * gs.tfs * gs.th
        continue
      }
      if (!(p instanceof Uint8Array)) continue
      const codigos = f ? f.codigos(p) : [...p]
      for (const c of codigos) {
        const w0 = f ? f.largura(c) / 1000 : 0.5
        avanco += (w0 * gs.tfs + gs.tc + (c === 32 && (!f || f.bytes === 1) ? gs.tw : 0)) * gs.th
        glifos += 1
      }
    }
    const [x1, y1] = aplicar(m, avanco, gs.ts)
    const escalaY = Math.hypot(m[2], m[3])
    textos.push({
      id: `t${textos.length}`,
      ini: o.ini,
      fim: o.fim,
      op: o.op,
      args: o.op === '"' ? [o.args[0], o.args[1]] : null,
      x0,
      y0,
      x1,
      y1,
      tamanho: gs.tfs * escalaY,
      angulo: (Math.atan2(m[1], m[0]) * 180) / Math.PI,
      fonte: gs.fonte,
      cor: gs.cor,
      glifos,
      avanco,
      tfs: gs.tfs,
      th: gs.th,
      // Modos de 4 a 7 também recortam o que vem depois: tirar o texto mudaria o desenho.
      editavel: Boolean(f?.editavel) && gs.tr < 4 && gs.tfs !== 0,
    })
    tm = multiplicar([1, 0, 0, 1, avanco, 0], tm)
  }

  for (const o of ops) {
    const a = o.args
    switch (o.op) {
      case 'q':
        pilha.push(gs)
        gs = { ...gs }
        break
      case 'Q':
        if (pilha.length) gs = pilha.pop()
        break
      case 'cm':
        if (a.length === 6 && a.every((v) => typeof v === 'number')) gs = { ...gs, ctm: multiplicar(a, gs.ctm) }
        break
      case 'g':
      case 'rg':
      case 'k':
        gs = { ...gs, cor: corDeComponentes(a.filter((v) => typeof v === 'number')) ?? gs.cor }
        break
      case 'G':
      case 'RG':
      case 'K':
        gs = { ...gs, corTraco: corDeComponentes(a.filter((v) => typeof v === 'number')) ?? gs.corTraco }
        break
      case 'CS': {
        const n = a[0] instanceof Nome ? a[0].n : ''
        gs = { ...gs, espacoTraco: n === 'DeviceRGB' || n === 'CalRGB' ? 3 : n === 'DeviceCMYK' ? 4 : n === 'DeviceGray' || n === 'CalGray' ? 1 : 0, corTraco: '#000000' }
        break
      }
      case 'SC':
      case 'SCN': {
        const n = a.filter((v) => typeof v === 'number')
        if (gs.espacoTraco && n.length === gs.espacoTraco) gs = { ...gs, corTraco: corDeComponentes(n) ?? gs.corTraco }
        break
      }
      case 'w':
        gs = { ...gs, largura: typeof a[0] === 'number' ? a[0] : gs.largura }
        break
      case 'm':
        caminho.push([ponto(a[0] ?? 0, a[1] ?? 0)])
        break
      case 'l':
        if (!caminho.length) caminho.push([])
        caminho[caminho.length - 1].push(ponto(a[0] ?? 0, a[1] ?? 0))
        break
      case 'c':
      case 'v':
      case 'y': {
        if (!caminho.length) caminho.push([])
        const n = a.filter((v) => typeof v === 'number')
        for (let i = 0; i + 1 < n.length; i += 2) caminho[caminho.length - 1].push(ponto(n[i], n[i + 1]))
        break
      }
      case 're': {
        const [x, y, w, h] = a
        if ([x, y, w, h].every((v) => typeof v === 'number')) caminho.push([ponto(x, y), ponto(x + w, y), ponto(x + w, y + h), ponto(x, y + h)])
        break
      }
      case 'S':
      case 's':
      case 'f':
      case 'F':
      case 'f*':
      case 'B':
      case 'B*':
      case 'b':
      case 'b*':
      case 'n':
        pintar(o)
        break
      case 'cs': {
        const n = a[0] instanceof Nome ? a[0].n : ''
        gs = { ...gs, espaco: n === 'DeviceRGB' || n === 'CalRGB' ? 3 : n === 'DeviceCMYK' ? 4 : n === 'DeviceGray' || n === 'CalGray' ? 1 : 0, cor: n === 'DeviceCMYK' ? '#000000' : '#000000' }
        break
      }
      case 'sc':
      case 'scn': {
        const n = a.filter((v) => typeof v === 'number')
        if (gs.espaco && n.length === gs.espaco) gs = { ...gs, cor: corDeComponentes(n) ?? gs.cor }
        break
      }
      case 'W':
      case 'W*':
        gs = { ...gs, recorte: true }
        break
      case 'BT':
        tm = IDENTIDADE
        tlm = IDENTIDADE
        break
      case 'Tf':
        gs = { ...gs, fonte: a[0] instanceof Nome ? a[0].n : null, tfs: typeof a[1] === 'number' ? a[1] : gs.tfs }
        break
      case 'Tc':
        gs = { ...gs, tc: a[0] ?? 0 }
        break
      case 'Tw':
        gs = { ...gs, tw: a[0] ?? 0 }
        break
      case 'Tz':
        gs = { ...gs, th: (a[0] ?? 100) / 100 }
        break
      case 'TL':
        gs = { ...gs, tl: a[0] ?? 0 }
        break
      case 'Ts':
        gs = { ...gs, ts: a[0] ?? 0 }
        break
      case 'Tr':
        gs = { ...gs, tr: a[0] ?? 0 }
        break
      case 'Td':
        td(a[0] ?? 0, a[1] ?? 0)
        break
      case 'TD':
        gs = { ...gs, tl: -(a[1] ?? 0) }
        td(a[0] ?? 0, a[1] ?? 0)
        break
      case 'Tm':
        if (a.length === 6) {
          tm = [...a]
          tlm = [...a]
        }
        break
      case 'T*':
        td(0, -gs.tl)
        break
      case 'Tj':
        await mostrar(o, [a[0]])
        break
      case 'TJ':
        await mostrar(o, Array.isArray(a[0]) ? a[0] : [])
        break
      case "'":
        td(0, -gs.tl)
        await mostrar(o, [a[0]])
        break
      case '"':
        gs = { ...gs, tw: a[0] ?? 0, tc: a[1] ?? 0 }
        td(0, -gs.tl)
        await mostrar(o, [a[2]])
        break
      case 'Do': {
        const nome = a[0] instanceof Nome ? a[0].n : null
        const x = nome ? tipoXObj(nome) : null
        if (x?.tipo === 'Image') imagens.push(registroImagem(`i${imagens.length}`, o, gs.ctm, { nome, largura: x.largura, altura: x.altura, recortada: gs.recorte }))
        else if (x?.tipo === 'Form') grupos += 1
        break
      }
      case 'BI': {
        const d = a[0] ?? {}
        imagens.push(registroImagem(`i${imagens.length}`, o, gs.ctm, { embutida: true, largura: d.W ?? d.Width ?? 0, altura: d.H ?? d.Height ?? 0, recortada: gs.recorte }))
        break
      }
      default:
    }
  }

  const resumoFontes = {}
  for (const [k, f] of Object.entries(fontes)) if (f) resumoFontes[k] = { estilo: f.estilo, editavel: f.editavel, subtipo: f.subtipo }
  return { textos, imagens, tracos, fontes: resumoFontes, grupos, tamanhoConteudo: bytes.length }
}

function registroImagem(id, o, ctm, extra) {
  const cantos = [aplicar(ctm, 0, 0), aplicar(ctm, 1, 0), aplicar(ctm, 1, 1), aplicar(ctm, 0, 1)]
  const xs = cantos.map((c) => c[0])
  const ys = cantos.map((c) => c[1])
  return { id, ini: o.ini, fim: o.fim, ctm: [...ctm], cantos, caixa: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], ...extra }
}

/**
 * Deixa na página SÓ a imagem indicada, no mesmo lugar (para extrair os
 * pixels dela com o pdf.js, qualquer que seja a compressão).
 */
export async function isolarImagem(pagina, imagem) {
  const { PDFName } = await obterPdfLib()
  const bytes = await bytesDoConteudo(pagina)
  const m = imagem.ctm.map((n) => numeroPdf(n)).join(' ')
  const enc = new TextEncoder()
  const corpo = imagem.embutida ? bytes.subarray(imagem.ini, imagem.fim) : enc.encode(`/${imagem.nome} Do`)
  const partes = [enc.encode(`q ${m} cm\n`), corpo, enc.encode('\nQ\n')]
  const novo = new Uint8Array(partes.reduce((s, p) => s + p.length, 0))
  let o = 0
  for (const p of partes) {
    novo.set(p, o)
    o += p.length
  }
  const ctx = pagina.doc.context
  pagina.node.set(PDFName.of('Contents'), ctx.obj([ctx.register(ctx.flateStream(novo))]))
  pagina.node.delete(PDFName.of('Annots'))
}

/* ─── Reescrever ─────────────────────────────────────────────────────── */

const numeroPdf = (n) => {
  const s = (Math.round(n * 1000) / 1000).toFixed(3).replace(/\.?0+$/, '')
  return s === '-0' ? '0' : s
}

/** O que entra no lugar de um texto tirado: só o deslocamento, do mesmo tamanho. */
function substitutoDoTexto(t) {
  const escala = t.tfs * t.th
  const desloc = escala ? `[${numeroPdf((-t.avanco / escala) * 1000)}] TJ` : ''
  if (t.op === "'") return `T* ${desloc}`
  if (t.op === '"') return `${numeroPdf(t.args[0] ?? 0)} Tw ${numeroPdf(t.args[1] ?? 0)} Tc T* ${desloc}`
  return desloc
}

/**
 * Tira da página os textos, as imagens e os traços indicados (ids da análise) e grava
 * o conteúdo novo (um stream só, comprimido, entre q … Q).
 * Devolve quantos trechos saíram.
 */
export async function limparPagina(pagina, { textos = [], imagens = [], tracos = [] } = {}, analise = null) {
  if (!textos.length && !imagens.length && !tracos.length) return 0
  const { PDFName } = await obterPdfLib()
  const a = analise ?? (await analisarPagina(pagina))
  const bytes = await bytesDoConteudo(pagina)
  const idsT = new Set(textos)
  const idsI = new Set(imagens)
  const idsD = new Set(tracos)
  const trocas = [
    ...a.textos.filter((t) => idsT.has(t.id) && t.editavel).map((t) => ({ ini: t.ini, fim: t.fim, por: substitutoDoTexto(t) })),
    ...a.imagens.filter((i) => idsI.has(i.id)).map((i) => ({ ini: i.ini, fim: i.fim, por: '' })),
    // Traço: o caminho continua sendo construído, mas termina sem pintar (n).
    ...(a.tracos ?? []).filter((d) => idsD.has(d.id)).map((d) => ({ ini: d.ini, fim: d.fim, por: 'n' })),
  ].sort((x, y) => x.ini - y.ini)
  if (!trocas.length) return 0
  const enc = new TextEncoder()
  const partes = [enc.encode('q\n')]
  let pos = 0
  for (const t of trocas) {
    if (t.ini < pos) continue
    partes.push(bytes.subarray(pos, t.ini), enc.encode(` ${t.por} `))
    pos = t.fim
  }
  partes.push(bytes.subarray(pos), enc.encode('\nQ\n'))
  const total = partes.reduce((s, p) => s + p.length, 0)
  const novo = new Uint8Array(total)
  let o = 0
  for (const p of partes) {
    novo.set(p, o)
    o += p.length
  }
  const ctx = pagina.doc.context
  const ref = ctx.register(ctx.flateStream(novo))
  pagina.node.set(PDFName.of('Contents'), ctx.obj([ref]))
  return trocas.length
}
