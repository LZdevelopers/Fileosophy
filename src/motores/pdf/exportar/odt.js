/**
 * PDF → ODT (LibreOffice, Google Docs), no navegador. Mesmo conteúdo do
 * DOCX (motores/pdf/exportar/corrido.js), escrito em OpenDocument.
 */
import { produto } from '../../../textos'
import { documentoCorrido, detalheCorrido } from './corrido'
import { empacotar, extImagem, xml } from './pacote'
import { t } from '../../../i18n/index.js'

const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/"'
const DECL = '<?xml version="1.0" encoding="UTF-8"?>\n'
const ALINHAR = { esquerda: 'start', centro: 'center', direita: 'end', justificado: 'justify' }
const pt = (v) => `${Math.round(v * 100) / 100}pt`

/** Texto com espaços repetidos, tabulações e quebras do jeito do ODF. */
function textoOdf(texto) {
  return String(texto)
    .split('\n')
    .map((linha) =>
      xml(linha)
        .replace(/\t/g, '<text:tab/>')
        .replace(/^ /, '<text:s/>')
        .replace(/ {2,}/g, (m) => ` <text:s text:c="${m.length - 1}"/>`),
    )
    .join('<text:line-break/>')
}

export async function pdfParaOdt(arquivo, { paginas = '' } = {}, ctx = {}) {
  const doc = await documentoCorrido(arquivo, { paginas }, { progresso: (v, r) => ctx.progresso?.(v * 0.92, r), sinal: ctx.sinal })
  ctx.progresso?.(0.94, t('Montando o documento'))

  // Estilos automáticos: um por combinação (reaproveitados).
  const estilosP = new Map()
  const estilosT = new Map()
  const estiloDe = (mapa, prefixo, chave, corpo) => {
    if (!mapa.has(chave)) mapa.set(chave, { nome: `${prefixo}${mapa.size + 1}`, corpo })
    return mapa.get(chave).nome
  }
  const paragrafo = (it) => {
    const props = `fo:margin-left="${pt(it.recuo || 0)}" fo:margin-right="${pt(it.recuoDireita || 0)}" fo:margin-top="${pt(it.antes || 0)}" fo:margin-bottom="0pt" fo:text-align="${ALINHAR[it.alinhamento] ?? 'start'}"${it.linha ? ` style:line-height-at-least="${pt(it.linha)}"` : ''}${it.quebraAntes ? ' fo:break-before="page"' : ''}${it.corFundo ? ` fo:background-color="${it.corFundo.toLowerCase()}"` : ''}`
    return estiloDe(estilosP, 'P', props, `<style:paragraph-properties ${props}/>`)
  }
  const texto = (t) => {
    const fonte = /\s/.test(t.fonte) ? `'${t.fonte}'` : t.fonte
    const props = `fo:font-family="${xml(fonte)}" fo:font-size="${pt(t.tamanho)}" style:font-size-complex="${pt(t.tamanho)}" fo:font-weight="${t.negrito ? 'bold' : 'normal'}" style:font-weight-complex="${t.negrito ? 'bold' : 'normal'}" fo:font-style="${t.italico ? 'italic' : 'normal'}" style:font-style-complex="${t.italico ? 'italic' : 'normal'}" fo:color="${/^#[0-9a-f]{6}$/i.test(t.cor) ? t.cor.toLowerCase() : '#000000'}"${t.sublinhado ? ' style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"' : ''}${t.tachado ? ' style:text-line-through-style="solid" style:text-line-through-type="single"' : ''}`
    return estiloDe(estilosT, 'T', props, `<style:text-properties ${props}/>`)
  }

  const estilosTabela = []
  const estilosCelula = new Map()
  let nTab = 0
  const tabela = (it) => {
    nTab += 1
    const nome = `Tab${nTab}`
    const total = it.larguras.reduce((a, b) => a + b, 0)
    estilosTabela.push(`<style:style style:name="${nome}" style:family="table"><style:table-properties style:width="${pt(total)}" table:align="left" fo:margin-left="${pt(it.recuo || 0)}" fo:margin-top="${pt(it.antes || 0)}"${it.quebraAntes ? ' fo:break-before="page"' : ''}/></style:style>`)
    it.larguras.forEach((w, k) => estilosTabela.push(`<style:style style:name="${nome}.C${k + 1}" style:family="table-column"><style:table-column-properties style:column-width="${pt(w)}"/></style:style>`))
    const celula = (c) => {
      const props = `fo:padding="2pt" fo:border="${it.bordas ? '0.5pt solid #808080' : 'none'}"${c?.corFundo ? ` fo:background-color="${c.corFundo.toLowerCase()}"` : ''}`
      return estiloDe(estilosCelula, 'Cel', props, `<style:table-cell-properties ${props}/>`)
    }
    const colunas = it.larguras.map((_, k) => `<table:table-column table:style-name="${nome}.C${k + 1}"/>`).join('')
    const linhas = it.linhas
      .map(
        (l) =>
          `<table:table-row>${l.celulas
            .map((c) => {
              const p = paragrafo({ alinhamento: c?.alinhamento ?? 'esquerda' })
              const conteudo = (c?.trechos ?? []).map((t) => `<text:span text:style-name="${texto(t)}">${textoOdf(t.texto)}</text:span>`).join('')
              return `<table:table-cell table:style-name="${celula(c)}" office:value-type="string"><text:p text:style-name="${p}">${conteudo}</text:p></table:table-cell>`
            })
            .join('')}</table:table-row>`,
      )
      .join('')
    return `<table:table table:name="Tabela ${nTab}" table:style-name="${nome}">${colunas}${linhas}</table:table>`
  }

  const midias = []
  let nImg = 0
  const corpo = doc.itens.map((it) => {
    if (it.tipo === 'tabela') return tabela(it)
    const p = paragrafo(it)
    if (it.tipo === 'p') {
      const conteudo = it.trechos.map((t) => `<text:span text:style-name="${texto(t)}">${textoOdf(t.texto)}</text:span>`).join('')
      return it.titulo ? `<text:h text:style-name="${p}" text:outline-level="${it.titulo}">${conteudo}</text:h>` : `<text:p text:style-name="${p}">${conteudo}</text:p>`
    }
    nImg += 1
    const ext = extImagem(it.blob)
    const caminho = `Pictures/imagem${nImg}.${ext === 'jpeg' ? 'jpg' : 'png'}`
    midias.push([caminho, it.blob, ext === 'jpeg' ? 'image/jpeg' : 'image/png'])
    return `<text:p text:style-name="${p}"><draw:frame draw:style-name="fr1" draw:name="Imagem ${nImg}" text:anchor-type="as-char" svg:width="${pt(it.largura)}" svg:height="${pt(it.altura)}" draw:z-index="0"><draw:image xlink:href="${caminho}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="${ext === 'jpeg' ? 'image/jpeg' : 'image/png'}"/></draw:frame></text:p>`
  })

  const automaticos = [
    ...[...estilosP.values()].map((e) => `<style:style style:name="${e.nome}" style:family="paragraph" style:parent-style-name="Standard">${e.corpo}</style:style>`),
    ...[...estilosT.values()].map((e) => `<style:style style:name="${e.nome}" style:family="text">${e.corpo}</style:style>`),
    ...estilosTabela,
    ...[...estilosCelula.values()].map((e) => `<style:style style:name="${e.nome}" style:family="table-cell">${e.corpo}</style:style>`),
    '<style:style style:name="fr1" style:family="graphic"><style:graphic-properties style:vertical-pos="top" style:vertical-rel="baseline" fo:padding="0pt" fo:border="none"/></style:style>',
  ].join('')
  const conteudo = `${DECL}<office:document-content ${NS} office:version="1.3"><office:automatic-styles>${automaticos}</office:automatic-styles><office:body><office:text>${corpo.join('')}</office:text></office:body></office:document-content>`

  const { largura, altura, margens } = doc.pagina
  const estilos = `${DECL}<office:document-styles ${NS} office:version="1.3"><office:styles><style:default-style style:family="paragraph"><style:paragraph-properties fo:margin-top="0pt" fo:margin-bottom="0pt"/><style:text-properties fo:font-family="Arial" fo:font-size="${pt(doc.corpo)}" fo:language="pt" fo:country="BR"/></style:default-style><style:style style:name="Standard" style:family="paragraph" style:class="text"/></office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="${pt(largura)}" fo:page-height="${pt(altura)}" style:print-orientation="${largura > altura ? 'landscape' : 'portrait'}" fo:margin-top="${pt(margens.topo)}" fo:margin-bottom="${pt(margens.fundo)}" fo:margin-left="${pt(margens.esquerda)}" fo:margin-right="${pt(margens.direita)}"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`
  const meta = `${DECL}<office:document-meta ${NS} office:version="1.3"><office:meta><meta:generator>${xml(produto.nome)}</meta:generator><dc:title>${xml(arquivo.name.replace(/\.pdf$/i, ''))}</dc:title></office:meta></office:document-meta>`
  const manifesto = `${DECL}<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>${midias.map(([c, , mime]) => `<manifest:file-entry manifest:full-path="${c}" manifest:media-type="${mime}"/>`).join('')}</manifest:manifest>`

  const blob = await empacotar(
    [
      ['mimetype', 'application/vnd.oasis.opendocument.text', { guardar: true }],
      ['META-INF/manifest.xml', manifesto],
      ['content.xml', conteudo],
      ['styles.xml', estilos],
      ['meta.xml', meta],
      ...midias.map(([c, b]) => [c, b]),
    ],
    'application/vnd.oasis.opendocument.text',
  )
  ctx.progresso?.(1, t('Pronto'))
  return { blob, detalhe: detalheCorrido(doc.resumo) }
}
