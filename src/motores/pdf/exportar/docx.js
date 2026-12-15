/**
 * PDF → Word (DOCX), no navegador: parágrafos editáveis (com fonte,
 * tamanho, cor, negrito, itálico, alinhamento e recuos do PDF), títulos
 * como "Título 1/2" e as imagens no lugar delas.
 */
import { documentoCorrido, detalheCorrido } from './corrido'
import { DECLARACAO, aplicativoOffice, emu, empacotar, extImagem, hex, propriedadesOffice, RELS_RAIZ, twip, xml } from './pacote'
import { t, tagIdioma } from '../../../i18n/index.js'

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const JC = { esquerda: 'left', centro: 'center', direita: 'right', justificado: 'both' }

function trecho(t) {
  const f = xml(t.fonte)
  const meio = Math.max(2, Math.round(t.tamanho * 2))
  const rPr = `<w:rPr><w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="${f}" w:eastAsia="${f}"/>${t.negrito ? '<w:b/><w:bCs/>' : ''}${t.italico ? '<w:i/><w:iCs/>' : ''}${t.tachado ? '<w:strike/>' : ''}<w:color w:val="${hex(t.cor)}"/><w:sz w:val="${meio}"/><w:szCs w:val="${meio}"/>${t.sublinhado ? '<w:u w:val="single"/>' : ''}</w:rPr>`
  return String(t.texto)
    .split('\n')
    .map((pedaco, i) => `<w:r>${rPr}${i > 0 ? '<w:br/>' : ''}${pedaco ? `<w:t xml:space="preserve">${xml(pedaco)}</w:t>` : ''}</w:r>`)
    .join('')
}

function propriedades(it) {
  const estilo = it.titulo ? `<w:pStyle w:val="Heading${it.titulo}"/>` : ''
  const quebra = it.quebraAntes ? '<w:pageBreakBefore/>' : ''
  const fundo = it.corFundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(it.corFundo)}"/>` : ''
  const linha = it.linha ? ` w:line="${twip(it.linha)}" w:lineRule="atLeast"` : ''
  const recuo = it.recuo || it.recuoDireita ? `<w:ind w:left="${twip(it.recuo || 0)}" w:right="${twip(it.recuoDireita || 0)}"/>` : ''
  return `<w:pPr>${estilo}${quebra}${fundo}<w:spacing w:before="${twip(it.antes || 0)}" w:after="0"${linha}/>${recuo}<w:jc w:val="${JC[it.alinhamento] ?? 'left'}"/></w:pPr>`
}

const BORDA = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((l) => `<w:${l} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join('') + '</w:tblBorders>'

/** Tabela do Word (com uma linha fina antes, para a quebra de página e o espaço acima). */
function tabela(it) {
  const antes = it.quebraAntes || it.antes > 4 ? `<w:p><w:pPr>${it.quebraAntes ? '<w:pageBreakBefore/>' : ''}<w:spacing w:before="${twip(it.antes || 0)}" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>` : ''
  const total = it.larguras.reduce((a, b) => a + b, 0)
  const grade = it.larguras.map((w) => `<w:gridCol w:w="${twip(w)}"/>`).join('')
  const linhas = it.linhas
    .map(
      (l) =>
        `<w:tr>${l.celulas
          .map((c, k) => {
            const fundo = c?.corFundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(c.corFundo)}"/>` : ''
            return `<w:tc><w:tcPr><w:tcW w:w="${twip(it.larguras[k])}" w:type="dxa"/>${fundo}</w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/><w:jc w:val="${JC[c?.alinhamento] ?? 'left'}"/></w:pPr>${(c?.trechos ?? []).map(trecho).join('')}</w:p></w:tc>`
          })
          .join('')}</w:tr>`,
    )
    .join('')
  return `${antes}<w:tbl><w:tblPr><w:tblW w:w="${twip(total)}" w:type="dxa"/><w:tblInd w:w="${twip(it.recuo || 0)}" w:type="dxa"/>${it.bordas ? BORDA : ''}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="57" w:type="dxa"/><w:right w:w="57" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grade}</w:tblGrid>${linhas}</w:tbl>`
}

export async function pdfParaDocx(arquivo, { paginas = '' } = {}, ctx = {}) {
  const doc = await documentoCorrido(arquivo, { paginas }, { progresso: (v, r) => ctx.progresso?.(v * 0.92, r), sinal: ctx.sinal })
  ctx.progresso?.(0.94, t('Montando o documento'))
  const rels = []
  const midias = []
  let nImg = 0
  const corpo = doc.itens.map((it) => {
    if (it.tipo === 'p') return `<w:p>${propriedades(it)}${it.trechos.map(trecho).join('')}</w:p>`
    if (it.tipo === 'tabela') return tabela(it)
    nImg += 1
    const nome = `image${nImg}.${extImagem(it.blob)}`
    const rel = `rId${nImg + 10}`
    midias.push([`word/media/${nome}`, it.blob])
    rels.push(`<Relationship Id="${rel}" Type="${REL}/image" Target="media/${nome}"/>`)
    const cx = emu(it.largura)
    const cy = emu(it.altura)
    return `<w:p>${propriedades({ ...it, recuoDireita: 0 })}<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${nImg}" name="Imagem ${nImg}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${nImg}" name="${nome}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`
  })

  // O Word quer um parágrafo depois de uma tabela no fim do documento.
  if (doc.itens[doc.itens.length - 1]?.tipo === 'tabela') corpo.push('<w:p/>')
  const { largura, altura, margens } = doc.pagina
  const deitada = largura > altura
  const secao = `<w:sectPr><w:pgSz w:w="${twip(largura)}" w:h="${twip(altura)}"${deitada ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${twip(margens.topo)}" w:right="${twip(margens.direita)}" w:bottom="${twip(margens.fundo)}" w:left="${twip(margens.esquerda)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`
  const meio = Math.round(doc.corpo * 2)
  const titulo = (n) =>
    `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>`
  const estilos = `${DECLARACAO}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="${meio}"/><w:szCs w:val="${meio}"/><w:lang w:val="${tagIdioma()}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${titulo(1)}${titulo(2)}</w:styles>`

  const blob = await empacotar(
    [
      [
        '[Content_Types].xml',
        `${DECLARACAO}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
      ],
      ['_rels/.rels', RELS_RAIZ('word/document.xml')],
      ['docProps/core.xml', propriedadesOffice(arquivo.name.replace(/\.pdf$/i, ''))],
      ['docProps/app.xml', aplicativoOffice()],
      ['word/document.xml', `${DECLARACAO}<w:document ${W}><w:body>${corpo.join('')}${secao}</w:body></w:document>`],
      ['word/styles.xml', estilos],
      ['word/_rels/document.xml.rels', `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/>${rels.join('')}</Relationships>`],
      ...midias,
    ],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  )
  ctx.progresso?.(1, t('Pronto'))
  return { blob, detalhe: detalheCorrido(doc.resumo) }
}
