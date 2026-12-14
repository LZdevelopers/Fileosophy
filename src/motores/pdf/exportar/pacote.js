import { produto } from '../../../textos'
/**
 * Utilidades para montar arquivos de escritório (DOCX, PPTX, XLSX, ODT),
 * que são ZIPs de XML.
 */

/** Texto seguro dentro de XML (tira os caracteres de controle que o XML proíbe). */
export function xml(texto) {
  return String(texto ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export const DECLARACAO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

/** 1 ponto = 12700 EMU (unidade do Office para posições e tamanhos). */
export const emu = (pt) => Math.round(pt * 12700)
/** 1 ponto = 20 twips (unidade do Word para margens e espaçamentos). */
export const twip = (pt) => Math.round(pt * 20)

/** '#1A2B3C' → '1A2B3C' */
export const hex = (cor) => (/^#[0-9a-f]{6}$/i.test(cor) ? cor.slice(1).toUpperCase() : '000000')

/**
 * Monta o ZIP. arquivos: [[caminho, conteúdo (string | Uint8Array | Blob), { guardar? }]].
 * Imagens vão sem recompressão; `guardar` grava sem compressão (o
 * "mimetype" do ODT precisa disso e de ser o primeiro).
 */
export async function empacotar(arquivos, mime) {
  const { zipSync } = await import('fflate')
  const enc = new TextEncoder()
  const entradas = {}
  for (const [caminho, conteudo, op = {}] of arquivos) {
    const dados = typeof conteudo === 'string' ? enc.encode(conteudo) : conteudo instanceof Blob ? new Uint8Array(await conteudo.arrayBuffer()) : conteudo
    const comprimido = /\.(png|jpe?g|gif|webp)$/i.test(caminho)
    entradas[caminho] = [dados, { level: op.guardar || comprimido ? 0 : 6 }]
  }
  return new Blob([zipSync(entradas)], { type: mime })
}

/** Propriedades do documento (docProps/core.xml) do Office. */
export function propriedadesOffice(titulo) {
  const agora = new Date().toISOString().replace(/\.\d+Z$/, 'Z')
  return `${DECLARACAO}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(titulo)}</dc:title><dc:creator>${xml(produto.nome)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${agora}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${agora}</dcterms:modified></cp:coreProperties>`
}

export function aplicativoOffice() {
  return `${DECLARACAO}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>${xml(produto.nome)}</Application></Properties>`
}

export const RELS_RAIZ = (principal, tipo = 'officeDocument') =>
  `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${tipo}" Target="${principal}"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`

/** Tipo da imagem pelo Blob. */
export const extImagem = (blob) => (blob?.type === 'image/jpeg' ? 'jpeg' : 'png')
