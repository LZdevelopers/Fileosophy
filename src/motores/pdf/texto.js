/**
 * Texto puro (TXT) → PDF, no navegador, com as fontes livres do editor de
 * PDF (acentos e outros alfabetos funcionam; o texto continua selecionável).
 */
import { produto } from '../../textos'
import { cancelado } from '../../nucleo/tarefa'
import { carregarVariante, diagramar, embutir } from './fontes'
import { obterPdfLib, salvarPdf } from './index'
import { t } from '../../i18n/index.js'

const PAPEIS = { a4: [595.28, 841.89], carta: [612, 792], a5: [419.53, 595.28] }
const MARGEM = 56.69 // 2 cm

/** opcoes: { papel, fonte ('arimo' | 'tinos' | 'cousine'), tamanho (pt), titulo }. */
export async function textoParaPdf(texto, { papel = 'a4', fonte = 'arimo', tamanho = 11, titulo = '' } = {}, { progresso, sinal } = {}) {
  const { PDFDocument, rgb } = await obterPdfLib()
  const limpo = String(texto ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g, '')
  const tam = Number(tamanho) || 11
  const [pw, ph] = PAPEIS[papel] ?? PAPEIS.a4
  progresso?.(null, t('Preparando a fonte'))
  const v = await carregarVariante(fonte, false, false, limpo)
  cancelado(sinal)

  const largura = pw - 2 * MARGEM
  const doc = await PDFDocument.create()
  if (titulo) doc.setTitle(titulo)
  doc.setCreator(produto.nome)
  doc.setProducer(produto.nome)

  // "\f" (quebra de página) separa partes que começam numa página nova.
  const partes = limpo.split('\f')
  const porPagina = Math.max(1, Math.floor((ph - 2 * MARGEM) / (tam * 1.3)))
  let total = 0
  for (let k = 0; k < partes.length; k += 1) {
    const { linhas, alturaLinha, primeiraBase } = diagramar(v, { texto: partes[k], tamanho: tam, largura, alinhamento: 'esquerda', entrelinha: 1.3, manterRecuo: true })
    for (let i = 0; i < linhas.length; i += porPagina) {
      cancelado(sinal)
      const pagina = doc.addPage([pw, ph])
      total += 1
      const fatia = linhas.slice(i, i + porPagina)
      for (let j = 0; j < fatia.length; j += 1) {
        const base = primeiraBase + j * alturaLinha
        for (const p of fatia[j].pedacos) {
          if (!p.texto.trim()) continue
          const f = await embutir(doc, v, p.sub)
          pagina.drawText(p.texto, { x: MARGEM + p.x, y: ph - MARGEM - base, size: tam, font: f, color: rgb(0.08, 0.08, 0.1) })
        }
      }
      progresso?.(Math.min(0.95, (i + porPagina) / Math.max(1, linhas.length)), t('Criando a página {n}', { n: total }))
    }
  }
  if (!total) doc.addPage([pw, ph])
  return { blob: await salvarPdf(doc), paginas: Math.max(1, total) }
}
