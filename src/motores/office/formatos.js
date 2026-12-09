/**
 * Formatos que o LibreOffice do navegador (motores/office) lê e grava.
 * Sem dependências: usado pelo conversor, pelo editor de documentos e pelos
 * testes no Node.
 *
 * O tipo do documento (texto, planilha, apresentação) só é conhecido depois
 * de o LibreOffice abrir o arquivo: o filtro de cada destino depende dele
 * (PDF de um texto é writer_pdf_Export; de uma planilha, calc_pdf_Export).
 */

/** Filtro de exportação por tipo de documento e extensão: [nome, opções?]. */
export const FILTROS = {
  texto: {
    pdf: ['writer_pdf_Export'],
    docx: ['MS Word 2007 XML'],
    odt: ['writer8'],
    rtf: ['Rich Text Format'],
    doc: ['MS Word 97'],
    // UTF-8, quebra de linha LF.
    txt: ['Text (encoded)', 'UTF8,LF,,,'],
    html: ['HTML (StarWriter)'],
  },
  planilha: {
    pdf: ['calc_pdf_Export'],
    xlsx: ['Calc MS Excel 2007 XML'],
    ods: ['calc8'],
    // Vírgula, aspas, UTF-8 (76), a partir da linha 1. Só a primeira aba.
    csv: ['Text - txt - csv (StarCalc)', '44,34,76,1'],
    html: ['HTML (StarCalc)'],
  },
  apresentacao: {
    pdf: ['impress_pdf_Export'],
    pptx: ['Impress MS PowerPoint 2007 XML'],
    odp: ['impress8'],
  },
}

/** Tipo de documento de cada extensão de entrada. */
export const ENTRADAS = {
  docx: 'texto',
  doc: 'texto',
  odt: 'texto',
  rtf: 'texto',
  txt: 'texto',
  html: 'texto',
  xlsx: 'planilha',
  xls: 'planilha',
  ods: 'planilha',
  csv: 'planilha',
  pptx: 'apresentacao',
  ppt: 'apresentacao',
  odp: 'apresentacao',
}

/** Extensões que o editor de documentos abre. */
export const EXTENSOES_EDITOR = ['docx', 'doc', 'odt', 'rtf', 'txt']

/** Destinos de um arquivo com esta extensão (sem ela mesma). */
export function destinosOffice(ext) {
  const tipo = ENTRADAS[ext]
  if (!tipo) return []
  return Object.keys(FILTROS[tipo]).filter((d) => d !== ext)
}

/**
 * Como abrir um CSV: separador da primeira linha (vírgula, ponto e vírgula ou
 * tab) e o idioma dos números. "12.5" só é número em inglês; "12,5", em
 * português. Planilhas do Brasil costumam vir com ";" e vírgula decimal.
 */
export function entradaCsv(texto) {
  const linha = texto.split(/\r?\n/, 1)[0] ?? ''
  const conta = (c) => linha.split(c).length - 1
  // Empate (ou uma coluna só): vírgula.
  const [sep] = [[',', 44], [';', 59], ['\t', 9]].sort((x, y) => conta(y[0]) - conta(x[0]))
  const virgulaDecimal = sep[1] === 59 || (sep[1] === 9 && /\d,\d/.test(texto) && !/\d\.\d/.test(texto))
  return ['Text - txt - csv (StarCalc)', `${sep[1]},34,76,1,,${virgulaDecimal ? 1046 : 1033}`]
}

/** Filtro para gravar um documento do `tipo` como `ext` (ou null). */
export function filtroDe(tipo, ext) {
  const f = FILTROS[tipo]?.[ext]
  return f ? { nome: f[0], opcoes: f[1] ?? null } : null
}

/** MIME de cada extensão gravada pelo LibreOffice. */
export const MIMES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  doc: 'application/msword',
  odt: 'application/vnd.oasis.opendocument.text',
  rtf: 'application/rtf',
  txt: 'text/plain;charset=utf-8',
  html: 'text/html;charset=utf-8',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  csv: 'text/csv;charset=utf-8',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odp: 'application/vnd.oasis.opendocument.presentation',
}

/** Este navegador, nesta página, consegue rodar o LibreOffice (threads + isolamento)? */
export const officePossivel = () => typeof SharedArrayBuffer === 'function' && globalThis.crossOriginIsolated === true && typeof WebAssembly === 'object'
