/*
 * Constantes do editor de documentos: ferramentas, estilos de parágrafo,
 * papéis e margens. Medidas de página em centésimos de milímetro (a unidade
 * do LibreOffice).
 */
import { m } from '../../../i18n/index.js'

// Rótulos marcados com m(): quem desenha traduz com t().
export const FERRAMENTAS = [
  { id: 'texto', rotulo: m('Texto'), icone: 'tipo', dica: m('Fonte, tamanho, cor, negrito e estilos') },
  { id: 'paragrafo', rotulo: m('Parágrafo'), icone: 'paragrafo', dica: m('Alinhamento, listas, recuo e espaçamento') },
  { id: 'inserir', rotulo: m('Inserir'), icone: 'mais', dica: m('Imagem, tabela, link e quebra de página') },
  { id: 'pagina', rotulo: m('Página'), icone: 'arquivo', dica: m('Papel, orientação, margens e números de página') },
  { id: 'buscar', rotulo: m('Buscar'), icone: 'substituir', dica: m('Localizar e substituir') },
  { id: 'documento', rotulo: m('Documento'), icone: 'info', dica: m('Título, autor e contagem de palavras') },
]

/** Estilos de parágrafo: [nome no LibreOffice, rótulo]. */
export const ESTILOS = [
  ['Standard', m('Texto normal')],
  ['Title', m('Título do documento')],
  ['Subtitle', m('Subtítulo')],
  ['Heading 1', m('Título 1')],
  ['Heading 2', m('Título 2')],
  ['Heading 3', m('Título 3')],
  ['Quotations', m('Citação')],
]
// O LibreOffice devolve o nome de exibição de alguns estilos.
const SINONIMOS_ESTILO = { 'Default Paragraph Style': 'Standard', 'Body Text': 'Standard', 'Text body': 'Standard' }
export const estiloDe = (nome) => (nome ? SINONIMOS_ESTILO[nome] ?? nome : null)

export const TAMANHOS = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72]

/** Papéis em retrato: [id, rótulo, largura, altura] (1/100 mm). Nomes de padrão (A4, ABNT) não se traduzem. */
export const PAPEIS = [
  ['a4', 'A4', 21000, 29700],
  ['carta', m('Carta'), 21590, 27940],
  ['oficio', m('Ofício'), 21590, 35560],
  ['a5', 'A5', 14800, 21000],
  ['a3', 'A3', 29700, 42000],
]

/** Margens: [id, rótulo, [topo, base, esquerda, direita]] (1/100 mm). */
export const MARGENS = [
  ['abnt', 'ABNT', [3000, 2000, 3000, 2000]],
  ['normal', m('Normal'), [2500, 2500, 2500, 2500]],
  ['estreita', m('Estreita'), [1270, 1270, 1270, 1270]],
  ['larga', m('Larga'), [2540, 2540, 5080, 5080]],
]

/** Papel de uma página (tolerância de 1 mm, girada ou não). */
export function papelDe(pagina) {
  if (!pagina) return null
  const [a, b] = [Math.min(pagina.largura, pagina.altura), Math.max(pagina.largura, pagina.altura)]
  return PAPEIS.find(([, , w, h]) => Math.abs(w - a) <= 100 && Math.abs(h - b) <= 100)?.[0] ?? null
}

export function margensDe(pagina) {
  if (!pagina) return null
  return MARGENS.find(([, , medidas]) => medidas.every((v, i) => Math.abs(v - pagina.margens[i]) <= 30))?.[0] ?? null
}

/** Cor do LibreOffice (inteiro RGB, -1 = automática) ↔ "#rrggbb". */
export const corParaHex = (n) => (typeof n === 'number' && n >= 0 ? `#${(n & 0xffffff).toString(16).padStart(6, '0')}` : null)
export const hexParaCor = (hex) => Number.parseInt(String(hex).replace('#', ''), 16)

/** Formatos de saída do editor: [ext, rótulo, dica]. */
export const SAIDAS = [
  ['docx', 'Word (DOCX)', m('Abre no Word, Google Docs e LibreOffice')],
  ['odt', 'ODT', m('Formato aberto do LibreOffice')],
  ['pdf', 'PDF', m('Para enviar e imprimir')],
  ['rtf', 'RTF', m('Texto formatado simples')],
  ['doc', 'Word 97 (DOC)', m('Para programas antigos')],
  ['txt', m('Texto (TXT)'), m('Só o texto, sem formatação')],
  ['html', m('Página web (HTML)'), m('Para publicar na internet')],
]
