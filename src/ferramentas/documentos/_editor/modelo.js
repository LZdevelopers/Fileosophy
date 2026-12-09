/*
 * Constantes do editor de documentos: ferramentas, estilos de parágrafo,
 * papéis e margens. Medidas de página em centésimos de milímetro (a unidade
 * do LibreOffice).
 */

export const FERRAMENTAS = [
  { id: 'texto', rotulo: 'Texto', icone: 'tipo', dica: 'Fonte, tamanho, cor, negrito e estilos' },
  { id: 'paragrafo', rotulo: 'Parágrafo', icone: 'paragrafo', dica: 'Alinhamento, listas, recuo e espaçamento' },
  { id: 'inserir', rotulo: 'Inserir', icone: 'mais', dica: 'Imagem, tabela, link e quebra de página' },
  { id: 'pagina', rotulo: 'Página', icone: 'arquivo', dica: 'Papel, orientação, margens e números de página' },
  { id: 'buscar', rotulo: 'Buscar', icone: 'substituir', dica: 'Localizar e substituir' },
  { id: 'documento', rotulo: 'Documento', icone: 'info', dica: 'Título, autor e contagem de palavras' },
]

/** Estilos de parágrafo: [nome no LibreOffice, rótulo]. */
export const ESTILOS = [
  ['Standard', 'Texto normal'],
  ['Title', 'Título do documento'],
  ['Subtitle', 'Subtítulo'],
  ['Heading 1', 'Título 1'],
  ['Heading 2', 'Título 2'],
  ['Heading 3', 'Título 3'],
  ['Quotations', 'Citação'],
]
// O LibreOffice devolve o nome de exibição de alguns estilos.
const SINONIMOS_ESTILO = { 'Default Paragraph Style': 'Standard', 'Body Text': 'Standard', 'Text body': 'Standard' }
export const estiloDe = (nome) => (nome ? SINONIMOS_ESTILO[nome] ?? nome : null)

export const TAMANHOS = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72]

/** Papéis em retrato: [id, rótulo, largura, altura] (1/100 mm). */
export const PAPEIS = [
  ['a4', 'A4', 21000, 29700],
  ['carta', 'Carta', 21590, 27940],
  ['oficio', 'Ofício', 21590, 35560],
  ['a5', 'A5', 14800, 21000],
  ['a3', 'A3', 29700, 42000],
]

/** Margens: [id, rótulo, [topo, base, esquerda, direita]] (1/100 mm). */
export const MARGENS = [
  ['abnt', 'ABNT', [3000, 2000, 3000, 2000]],
  ['normal', 'Normal', [2500, 2500, 2500, 2500]],
  ['estreita', 'Estreita', [1270, 1270, 1270, 1270]],
  ['larga', 'Larga', [2540, 2540, 5080, 5080]],
]

/** Papel de uma página (tolerância de 1 mm, girada ou não). */
export function papelDe(pagina) {
  if (!pagina) return null
  const [a, b] = [Math.min(pagina.largura, pagina.altura), Math.max(pagina.largura, pagina.altura)]
  return PAPEIS.find(([, , w, h]) => Math.abs(w - a) <= 100 && Math.abs(h - b) <= 100)?.[0] ?? null
}

export function margensDe(pagina) {
  if (!pagina) return null
  return MARGENS.find(([, , m]) => m.every((v, i) => Math.abs(v - pagina.margens[i]) <= 30))?.[0] ?? null
}

/** Cor do LibreOffice (inteiro RGB, -1 = automática) ↔ "#rrggbb". */
export const corParaHex = (n) => (typeof n === 'number' && n >= 0 ? `#${(n & 0xffffff).toString(16).padStart(6, '0')}` : null)
export const hexParaCor = (hex) => Number.parseInt(String(hex).replace('#', ''), 16)

/** Formatos de saída do editor: [ext, rótulo, dica]. */
export const SAIDAS = [
  ['docx', 'Word (DOCX)', 'Abre no Word, Google Docs e LibreOffice'],
  ['odt', 'ODT', 'Formato aberto do LibreOffice'],
  ['pdf', 'PDF', 'Para enviar e imprimir'],
  ['rtf', 'RTF', 'Texto formatado simples'],
  ['doc', 'Word 97 (DOC)', 'Para programas antigos'],
  ['txt', 'Texto (TXT)', 'Só o texto, sem formatação'],
  ['html', 'Página web (HTML)', 'Para publicar na internet'],
]
