/**
 * Pôr a assinatura no PDF por ATUALIZAÇÃO INCREMENTAL: tudo o que é novo
 * (o dicionário da assinatura, o campo, o selo, a página e o formulário
 * atualizados) vai no fim do arquivo, depois dos bytes originais, que não
 * mudam. Assim, assinaturas que o PDF já tinha continuam válidas.
 *
 * O espaço da assinatura (/Contents) é reservado com zeros; o /ByteRange
 * diz quais bytes ela cobre (o arquivo inteiro, menos esse espaço).
 */
import { produto } from '../../../textos.js'
import { ErroAmigavel } from '../../../nucleo/tarefa.js'
import { t, tagIdioma } from '../../../i18n/index.js'

const obterPdfLib = () => import('pdf-lib')

const PARA_LATIN1 = new TextDecoder('latin1')
const latin1 = (u8) => PARA_LATIN1.decode(u8)
const bytesDe = (s) => {
  const u8 = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i += 1) u8[i] = s.charCodeAt(i) & 0xff
  return u8
}

/** O que a Helvetica padrão (WinAnsi) tem além do Latin-1. */
const WINANSI_EXTRA = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '•': 0x95, '–': 0x96, '—': 0x97, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '™': 0x99 }
const temNoWinAnsi = (c) => {
  const n = c.codePointAt(0)
  return (n >= 0x20 && n < 0x7f) || (n >= 0xa0 && n <= 0xff) || c in WINANSI_EXTRA
}
/** Texto só com o que a Helvetica padrão desenha (o resto vira "?"). */
export const sanear = (s) => [...String(s)].map((c) => (temNoWinAnsi(c) ? c : '?')).join('')
/** Texto (já saneado) → um caractere por byte WinAnsi, para o conteúdo do PDF. */
export const paraWinAnsi = (s) => [...sanear(s)].map((c) => (c in WINANSI_EXTRA ? String.fromCharCode(WINANSI_EXTRA[c]) : c)).join('')
const literal = (s) => `(${s.replace(/[\\()]/g, (c) => `\\${c}`)})`

const dois = (n) => String(n).padStart(2, '0')
/** Data no formato do PDF, com o fuso: D:20261210153000-03'00' */
export function dataPdf(d) {
  const fuso = -d.getTimezoneOffset()
  const s = fuso >= 0 ? '+' : '-'
  return `D:${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}${s}${dois(Math.floor(Math.abs(fuso) / 60))}'${dois(Math.abs(fuso) % 60)}'`
}
const dataLegivel = (d) => {
  const fuso = -d.getTimezoneOffset()
  // Data no formato da língua da página (15/12/2026, 12/15/2026); hora em 24 h.
  return `${d.toLocaleDateString(tagIdioma(), { day: '2-digit', month: '2-digit', year: 'numeric' })} ${dois(d.getHours())}:${dois(d.getMinutes())} (UTC${fuso >= 0 ? '+' : '-'}${dois(Math.floor(Math.abs(fuso) / 60))}:${dois(Math.abs(fuso) % 60)})`
}

const hexAleatorio = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()

/** Quantas assinaturas digitais o PDF já tem. */
export async function contarAssinaturas(doc) {
  const { PDFName, PDFDict, PDFArray } = await obterPdfLib()
  const ctx = doc.context
  const af = ctx.lookup(doc.catalog.get(PDFName.of('AcroForm')))
  if (!(af instanceof PDFDict)) return 0
  let n = 0
  const andar = (lista, pilha = 0) => {
    if (!(lista instanceof PDFArray) || pilha > 20) return
    for (const r of lista.asArray()) {
      const c = ctx.lookup(r)
      if (!(c instanceof PDFDict)) continue
      if (c.get(PDFName.of('FT'))?.asString?.() === '/Sig' && c.has(PDFName.of('V'))) n += 1
      andar(ctx.lookup(c.get(PDFName.of('Kids'))), pilha + 1)
    }
  }
  andar(ctx.lookup(af.get(PDFName.of('Fields'))))
  return n
}

/** O selo visível: [{ texto, fonte, tamanho, cor }] linha a linha, e a largura/altura. */
async function linhasDoSelo({ nome, documento, motivo, data }) {
  const { PDFDocument, StandardFonts } = await obterPdfLib()
  const tmp = await PDFDocument.create()
  const normal = await tmp.embedFont(StandardFonts.Helvetica)
  const negrito = await tmp.embedFont(StandardFonts.HelveticaBold)
  const largura = 210
  const util = largura - 16
  const caber = (texto, fonte, tamanho, minimo = tamanho) => {
    let linha = sanear(texto)
    let tam = tamanho
    while (tam > minimo && fonte.widthOfTextAtSize(linha, tam) > util) tam -= 0.25
    while (linha.length > 1 && fonte.widthOfTextAtSize(linha, tam) > util) linha = `${linha.slice(0, -2)}…`
    return { linha, tam }
  }
  const linhas = []
  const por = (texto, fonte, tamanho, cor, minimo) => {
    const { linha, tam } = caber(texto, fonte === 'B' ? negrito : normal, tamanho, minimo)
    linhas.push({ texto: linha, fonte, tamanho: tam, cor })
  }
  por(t('ASSINADO DIGITALMENTE'), 'B', 6.5, '0.47 0.49 0.53')
  por(nome, 'B', 10, '0.07 0.07 0.09', 7)
  if (documento) por(documento, 'N', 7.5, '0.25 0.27 0.3')
  por(t('Data: {data}', { data: dataLegivel(data) }), 'N', 7.5, '0.25 0.27 0.3')
  if (motivo) por(t('Motivo: {motivo}', { motivo }), 'N', 7.5, '0.25 0.27 0.3')
  const altura = 12 + linhas.reduce((a, l) => a + l.tamanho * 1.32, 0)
  return { linhas, largura, altura }
}

function conteudoDoSelo({ linhas, largura, altura }) {
  const partes = ['q', '0.84 0.16 0.2 RG 0.75 w', `0.375 0.375 ${largura - 0.75} ${altura - 0.75} re S`, '0.84 0.16 0.2 rg', `0.375 0.375 2.6 ${altura - 0.75} re f`]
  let y = altura - 6
  for (const l of linhas) {
    y -= l.tamanho * 1.1
    partes.push(`BT /${l.fonte === 'B' ? 'HelvB' : 'Helv'} ${l.tamanho.toFixed(2)} Tf ${l.cor} rg 9 ${y.toFixed(2)} Td ${literal(paraWinAnsi(l.texto))} Tj ET`)
    y -= l.tamanho * 0.22
  }
  partes.push('Q')
  return partes.join('\n')
}

/** Retângulo do selo no espaço da página (sem o giro), e a matriz que o deixa de pé na tela. */
function retanguloNaPagina(pg, canto, w, h) {
  const caixa = pg.getCropBox()
  const giro = (((pg.getRotation().angle ?? 0) % 360) + 360) % 360
  const [x0, y0, x1, y1] = [caixa.x, caixa.y, caixa.x + caixa.width, caixa.y + caixa.height]
  const deitada = giro === 90 || giro === 270
  const W = deitada ? caixa.height : caixa.width
  const H = deitada ? caixa.width : caixa.height
  const m = 28
  // No sentido em que a página aparece na tela (origem embaixo à esquerda).
  const a = canto.endsWith('esquerdo') ? m : W - m - w
  const b = canto.startsWith('inferior') ? m : H - m - h
  const daTela = (px, py) => {
    if (giro === 90) return [x1 - py, y0 + px]
    if (giro === 180) return [x1 - px, y1 - py]
    if (giro === 270) return [x0 + py, y1 - px]
    return [x0 + px, y0 + py]
  }
  const [p, q] = [daTela(a, b), daTela(a + w, b + h)]
  const matriz = { 0: [1, 0, 0, 1, 0, 0], 90: [0, 1, -1, 0, 0, 0], 180: [-1, 0, 0, -1, 0, 0], 270: [0, -1, 1, 0, 0, 0] }[giro]
  return { rect: [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])], matriz }
}

/**
 * Acrescenta ao PDF a assinatura com o espaço reservado. Devolve { bytes,
 * inicio, fim }: a assinatura (em hexadecimal) vai entre inicio e fim
 * (os < > incluídos), e o /ByteRange já está preenchido.
 *   opcoes: { nome, documento?, motivo?, local?, data, reservar (bytes),
 *             visivel, pagina ('primeira' | 'ultima' | número), canto }
 */
export async function prepararAssinatura(original, opcoes) {
  const { PDFDocument, PDFName, PDFDict, PDFArray, PDFRef, PDFHexString, PDFNumber } = await obterPdfLib()
  const { nome, documento, motivo, local, data = new Date(), reservar = 16384, visivel = true, pagina = 'ultima', canto = 'inferior-direito' } = opcoes
  let doc
  try {
    doc = await PDFDocument.load(original, { updateMetadata: false, ignoreEncryption: true })
  } catch {
    throw new ErroAmigavel(t('Não foi possível abrir este PDF. Ele pode estar corrompido.'))
  }
  if (doc.isEncrypted) throw new ErroAmigavel(t('Este PDF tem senha. Tire a senha antes de assinar (em “Senha do PDF”).'), 'senha')
  const ctx = doc.context

  // Onde está a última tabela de referências e de que tipo ela é.
  const cauda = latin1(original.subarray(Math.max(0, original.length - 2048)))
  const iXref = cauda.lastIndexOf('startxref')
  const anterior = iXref >= 0 ? Number(/startxref\s+(\d+)/.exec(cauda.slice(iXref))?.[1]) : NaN
  if (!Number.isFinite(anterior) || anterior >= original.length) throw new ErroAmigavel(t('Este PDF tem a estrutura danificada e não pode ser assinado sem ser reescrito. Abra e salve de novo (por exemplo, pelo Comprimir PDF) e tente outra vez.'))
  const xrefStream = !latin1(original.subarray(anterior, anterior + 4)).startsWith('xref')
  const tamanhoAntes = Number(/\/Size\s+(\d+)/.exec(latin1(original.subarray(anterior)))?.[1] ?? 0)

  let proximo = Math.max(ctx.largestObjectNumber + 1, tamanhoAntes)
  const novaRef = () => PDFRef.of(proximo++)
  const objetos = [] // { ref, texto } ou { ref, cabeca, corpo (Uint8Array) } para streams

  // Página do selo.
  const paginas = doc.getPages()
  const indice = pagina === 'primeira' ? 0 : pagina === 'ultima' ? paginas.length - 1 : Math.min(paginas.length, Math.max(1, Number(pagina) || 1)) - 1
  const pg = paginas[indice]

  // Nome do campo que ainda não existe.
  const afAtual = ctx.lookup(doc.catalog.get(PDFName.of('AcroForm')))
  const nomes = new Set()
  const fieldsAtuais = afAtual instanceof PDFDict ? ctx.lookup(afAtual.get(PDFName.of('Fields'))) : null
  if (fieldsAtuais instanceof PDFArray) for (const r of fieldsAtuais.asArray()) nomes.add(ctx.lookup(r)?.get?.(PDFName.of('T'))?.decodeText?.())
  let n = 1
  while (nomes.has(`Assinatura${n}`)) n += 1
  const nomeCampo = `Assinatura${n}`

  // 1. O dicionário da assinatura (escrito à mão, para controlar os espaços reservados).
  const refAssinatura = novaRef()
  const texto = (s) => PDFHexString.fromText(s).toString()
  const vazioByteRange = `[0 ${'0'.repeat(10)} ${'0'.repeat(10)} ${'0'.repeat(10)}]`
  const dicAssinatura = [
    '<<',
    '/Type /Sig',
    '/Filter /Adobe.PPKLite',
    '/SubFilter /ETSI.CAdES.detached',
    `/ByteRange ${vazioByteRange}`,
    `/Contents <${'0'.repeat(reservar * 2)}>`,
    `/M (${dataPdf(data)})`,
    `/Name ${texto(nome)}`,
    motivo ? `/Reason ${texto(motivo)}` : null,
    local ? `/Location ${texto(local)}` : null,
    `/Prop_Build << /App << /Name /${produto.nome.replace(/[^A-Za-z0-9]/g, '')} >> >>`,
    '>>',
  ]
    .filter(Boolean)
    .join('\n')
  objetos.push({ ref: refAssinatura, texto: dicAssinatura })

  // 2. O selo (aparência) e o campo/widget.
  const refCampo = novaRef()
  let rect = [0, 0, 0, 0]
  let refAparencia
  if (visivel) {
    const selo = await linhasDoSelo({ nome, documento, motivo, data })
    const lugar = retanguloNaPagina(pg, canto, selo.largura, selo.altura)
    rect = lugar.rect
    const corpo = bytesDe(conteudoDoSelo(selo))
    const dic = ctx.obj({
      Type: 'XObject',
      Subtype: 'Form',
      BBox: [0, 0, selo.largura, selo.altura],
      Matrix: lugar.matriz,
      Resources: {
        Font: {
          Helv: { Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica', Encoding: 'WinAnsiEncoding' },
          HelvB: { Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica-Bold', Encoding: 'WinAnsiEncoding' },
        },
      },
      Length: corpo.length,
    })
    refAparencia = novaRef()
    objetos.push({ ref: refAparencia, cabeca: dic.toString(), corpo })
  } else {
    // Invisível: o PDF/A e alguns leitores ainda pedem uma aparência (vazia).
    refAparencia = novaRef()
    objetos.push({ ref: refAparencia, cabeca: ctx.obj({ Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 0, 0], Length: 0 }).toString(), corpo: new Uint8Array() })
  }
  const campo = ctx.obj({
    Type: 'Annot',
    Subtype: 'Widget',
    FT: 'Sig',
    T: PDFHexString.fromText(nomeCampo),
    V: refAssinatura,
    F: 132, // imprimir + travado
    Rect: rect.map((v) => Math.round(v * 100) / 100),
    P: pg.ref,
    AP: { N: refAparencia },
  })
  objetos.push({ ref: refCampo, texto: campo.toString() })

  // 3. A página passa a listar o campo.
  const annots = pg.node.get(PDFName.of('Annots'))
  if (annots instanceof PDFRef && ctx.lookup(annots) instanceof PDFArray) {
    const lista = ctx.lookup(annots, PDFArray).clone(ctx)
    lista.push(refCampo)
    objetos.push({ ref: annots, texto: lista.toString() })
  } else {
    const nova = pg.node.clone(ctx)
    const lista = annots instanceof PDFArray ? annots.clone(ctx) : ctx.obj([])
    lista.push(refCampo)
    nova.set(PDFName.of('Annots'), lista)
    objetos.push({ ref: pg.ref, texto: nova.toString() })
  }

  // 4. O formulário passa a ter o campo, e o leitor sabe que há assinaturas.
  const comCampo = (dicForm) => {
    const fields = dicForm.get(PDFName.of('Fields'))
    if (fields instanceof PDFRef && ctx.lookup(fields) instanceof PDFArray) {
      const lista = ctx.lookup(fields, PDFArray).clone(ctx)
      lista.push(refCampo)
      objetos.push({ ref: fields, texto: lista.toString() })
    } else {
      const lista = fields instanceof PDFArray ? fields.clone(ctx) : ctx.obj([])
      lista.push(refCampo)
      dicForm.set(PDFName.of('Fields'), lista)
    }
    dicForm.set(PDFName.of('SigFlags'), PDFNumber.of(3))
    return dicForm
  }
  const refAf = doc.catalog.get(PDFName.of('AcroForm'))
  const refRaiz = ctx.trailerInfo.Root
  if (refAf instanceof PDFRef && ctx.lookup(refAf) instanceof PDFDict) {
    objetos.push({ ref: refAf, texto: comCampo(ctx.lookup(refAf, PDFDict).clone(ctx)).toString() })
  } else {
    const catalogo = doc.catalog.clone(ctx)
    catalogo.set(PDFName.of('AcroForm'), comCampo(afAtual instanceof PDFDict ? afAtual.clone(ctx) : ctx.obj({})))
    objetos.push({ ref: refRaiz, texto: catalogo.toString() })
  }

  // 5. Escreve tudo depois do original.
  const pedacos = [original]
  let tamanho = original.length
  const por = (u8) => {
    pedacos.push(u8)
    tamanho += u8.length
  }
  if (original[original.length - 1] !== 0x0a) por(bytesDe('\n'))
  const posicoes = []
  let posAssinatura = 0
  for (const o of objetos) {
    posicoes.push({ numero: o.ref.objectNumber, geracao: o.ref.generationNumber, pos: tamanho })
    const cabecalho = `${o.ref.objectNumber} ${o.ref.generationNumber} obj\n`
    if (o.ref === refAssinatura) posAssinatura = tamanho + cabecalho.length
    if (o.corpo) {
      por(bytesDe(`${cabecalho}${o.cabeca}\nstream\n`))
      por(o.corpo)
      por(bytesDe('\nendstream\nendobj\n'))
    } else por(bytesDe(`${cabecalho}${o.texto}\nendobj\n`))
  }

  const id = ctx.trailerInfo.ID
  const id0 = id instanceof PDFArray && id.size() ? id.get(0).toString() : `<${hexAleatorio(16)}>`
  const ids = `[${id0} <${hexAleatorio(16)}>]`
  const info = ctx.trailerInfo.Info ? `/Info ${ctx.trailerInfo.Info.toString()}\n` : ''
  const grupos = (lista) => {
    const ordem = [...lista].sort((a, b) => a.numero - b.numero)
    const saida = []
    for (const e of ordem) {
      const ultimo = saida[saida.length - 1]
      if (ultimo && ultimo.inicio + ultimo.itens.length === e.numero) ultimo.itens.push(e)
      else saida.push({ inicio: e.numero, itens: [e] })
    }
    return saida
  }
  const inicioXref = tamanho
  if (xrefStream) {
    const refXref = novaRef()
    posicoes.push({ numero: refXref.objectNumber, geracao: 0, pos: inicioXref })
    const gs = grupos(posicoes)
    const linhas = new Uint8Array(posicoes.length * 7)
    let k = 0
    for (const g of gs) {
      for (const e of g.itens) {
        linhas[k] = 1
        new DataView(linhas.buffer).setUint32(k + 1, e.pos)
        new DataView(linhas.buffer).setUint16(k + 5, e.geracao)
        k += 7
      }
    }
    const dic = `<<\n/Type /XRef\n/Size ${proximo}\n/W [1 4 2]\n/Index [${gs.map((g) => `${g.inicio} ${g.itens.length}`).join(' ')}]\n/Root ${refRaiz}\n${info}/ID ${ids}\n/Prev ${anterior}\n/Length ${linhas.length}\n>>`
    por(bytesDe(`${refXref.objectNumber} 0 obj\n${dic}\nstream\n`))
    por(linhas)
    por(bytesDe('\nendstream\nendobj\n'))
  } else {
    const tabela = grupos(posicoes)
      .map((g) => `${g.inicio} ${g.itens.length}\n${g.itens.map((e) => `${String(e.pos).padStart(10, '0')} ${String(e.geracao).padStart(5, '0')} n\r\n`).join('')}`)
      .join('')
    por(bytesDe(`xref\n${tabela}trailer\n<<\n/Size ${proximo}\n/Root ${refRaiz}\n${info}/ID ${ids}\n/Prev ${anterior}\n>>\n`))
  }
  por(bytesDe(`startxref\n${inicioXref}\n%%EOF\n`))

  const bytes = new Uint8Array(tamanho)
  let o = 0
  for (const p of pedacos) {
    bytes.set(p, o)
    o += p.length
  }
  // Onde ficou o espaço da assinatura, e o /ByteRange que o contorna.
  const inicio = posAssinatura + dicAssinatura.indexOf('/Contents <') + '/Contents '.length
  const fim = inicio + reservar * 2 + 2
  const faixa = `[0 ${inicio} ${fim} ${tamanho - fim}]`
  const iFaixa = posAssinatura + dicAssinatura.indexOf(vazioByteRange)
  bytes.set(bytesDe(faixa.padEnd(vazioByteRange.length, ' ')), iFaixa)
  return { bytes, inicio, fim }
}

/** Os bytes que a assinatura cobre: tudo, menos o espaço dela. */
export function bytesCobertos({ bytes, inicio, fim }) {
  const saida = new Uint8Array(bytes.length - (fim - inicio))
  saida.set(bytes.subarray(0, inicio), 0)
  saida.set(bytes.subarray(fim), inicio)
  return saida
}

/** Grava a assinatura (DER) no espaço reservado. */
export function gravarAssinatura({ bytes, inicio, fim }, der) {
  const hex = [...der].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  if (hex.length > fim - inicio - 2) throw new Error(`assinatura maior que o espaço reservado (${der.length} bytes)`)
  bytes.set(bytesDe(hex), inicio + 1)
  return bytes
}
