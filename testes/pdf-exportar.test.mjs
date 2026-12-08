// PDF → Word/PowerPoint/Excel (src/motores/pdf/exportar): parágrafos com
// estilo, ordem de leitura, tabelas achadas pela posição e números da planilha.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const { analisarPagina } = await import('../src/motores/pdf/conteudo.js')
const { blocosDaPagina } = await import('../src/motores/pdf/blocos.js')
const { paragrafosDe, ordemDeLeitura } = await import('../src/motores/pdf/exportar/paragrafos.js')
const { tabelasDaPagina } = await import('../src/motores/pdf/exportar/tabelas.js')
const { lerNumero } = await import('../src/motores/pdf/exportar/numeros.js')
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

/** Parágrafos e linhas desenhadas da página 1, como o conversor lê. */
async function lerPagina(bytes) {
  const leitura = await pdfjs.getDocument({ data: new Uint8Array(bytes).slice(), verbosity: 0, isEvalSupported: false }).promise
  const pg = await leitura.getPage(1)
  const { items } = await pg.getTextContent()
  const edicao = await PDFDocument.load(bytes)
  const analise = await analisarPagina(edicao.getPage(0))
  const vista = pg.view
  const tracos = analise.tracos.map((d) => ({ x0: d.caixa[0] - vista[0], x1: d.caixa[2] - vista[0], y: vista[3] - (d.caixa[1] + d.caixa[3]) / 2 }))
  return { paragrafos: paragrafosDe(blocosDaPagina(items, vista, analise)), tracos }
}

const texto = (trechos) => trechos.map((t) => t.texto).join('')

test('uma linha com negrito e cor vira um parágrafo com trechos (o espaço entre eles sem sublinhado)', async () => {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const p = doc.addPage([595.28, 841.89])
  p.drawText('Nome:', { x: 72, y: 700, size: 12, font: helv })
  const w = helv.widthOfTextAtSize('Nome: ', 12)
  p.drawText('Maria', { x: 72 + w, y: 700, size: 12, font: negrito, color: rgb(0.8, 0, 0) })
  const { paragrafos } = await lerPagina(await doc.save())
  assert.equal(paragrafos.length, 1)
  const [par] = paragrafos
  assert.equal(texto(par.trechos).replace(/\s+/g, ' '), 'Nome: Maria')
  const maria = par.trechos.find((t) => t.texto.includes('Maria'))
  assert.equal(maria.negrito, true)
  assert.equal(maria.cor, '#CC0000')
  assert.equal(maria.fonte, 'Arial') // Helvetica tem as medidas da Arial
  assert.ok(par.trechos.filter((t) => t.texto.includes('Nome')).every((t) => !t.negrito))
})

test('tabela com cabeçalho centralizado: 3 colunas, linhas na ordem e bordas', async () => {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const p = doc.addPage([595.28, 841.89])
  const colunas = [72, 250, 400, 540]
  const cab = ['Item', 'Qtd', 'Preco']
  cab.forEach((t, k) => {
    const largura = negrito.widthOfTextAtSize(t, 10)
    p.drawText(t, { x: (colunas[k] + colunas[k + 1]) / 2 - largura / 2, y: 700, size: 10, font: negrito })
  })
  const dados = [
    ['Maca', '10', 'R$ 5,00'],
    ['Pao', '3', 'R$ 9,90'],
    ['Leite', '12', 'R$ 1.234,50'],
  ]
  dados.forEach((linha, i) => linha.forEach((t, k) => p.drawText(t, { x: colunas[k] + 5, y: 680 - i * 20, size: 10, font: helv })))
  for (let i = 0; i <= 4; i += 1) p.drawLine({ start: { x: 72, y: 714 - i * 20 }, end: { x: 540, y: 714 - i * 20 }, thickness: 0.75 })
  p.drawText('Total geral do pedido realizado pelo cliente no mes passado.', { x: 72, y: 560, size: 10, font: helv })

  const { paragrafos, tracos } = await lerPagina(await doc.save())
  const { tabelas, paragrafos: resto } = tabelasDaPagina(paragrafos, tracos)
  assert.equal(tabelas.length, 1)
  const [tb] = tabelas
  assert.equal(tb.larguras.length, 3)
  assert.equal(tb.bordas, true)
  const linhas = tb.linhas.map((l) => l.celulas.map((c) => (c ? texto(c.trechos).trim() : null)))
  assert.deepEqual(linhas, [cab, ...dados])
  assert.deepEqual(tb.linhas[0].celulas.map((c) => c.alinhamento), ['centro', 'centro', 'centro'])
  assert.equal(tb.linhas[1].celulas[0].alinhamento, 'esquerda')
  // A tabela vai das bordas desenhadas (72 a 540).
  assert.ok(Math.abs(tb.x0 - 72) < 1 && Math.abs(tb.x1 - 540) < 1, `${tb.x0} ${tb.x1}`)
  // O texto de fora da tabela continua como parágrafo.
  assert.deepEqual(resto.map((par) => texto(par.trechos)), ['Total geral do pedido realizado pelo cliente no mes passado.'])
})

test('texto em duas colunas não vira tabela e é lido coluna por coluna', async () => {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const p = doc.addPage([595.28, 841.89])
  const frase = (lado, i) => `${lado} linha ${i} de um texto corrido comprido`
  const direita = 72 + helv.widthOfTextAtSize(frase('Esquerda', 0), 10) + 24
  for (let i = 0; i < 8; i += 1) {
    p.drawText(frase('Esquerda', i), { x: 72, y: 700 - i * 13, size: 10, font: helv })
    p.drawText(frase('Direita', i), { x: direita, y: 700 - i * 13, size: 10, font: helv })
  }
  const { paragrafos, tracos } = await lerPagina(await doc.save())
  assert.equal(tabelasDaPagina(paragrafos, tracos).tabelas.length, 0)
  const ordem = ordemDeLeitura(paragrafos).map((par) => texto(par.trechos))
  const primeiraDireita = ordem.findIndex((t) => t.startsWith('Direita'))
  assert.ok(primeiraDireita > 0 && ordem.slice(0, primeiraDireita).every((t) => t.startsWith('Esquerda')), ordem.join(' | '))
})

test('números da planilha: formato brasileiro, internacional, moeda e porcentagem', () => {
  assert.deepEqual(lerNumero('1.234,56'), { valor: 1234.56, formato: 'decimal' })
  assert.deepEqual(lerNumero('R$ 10,00'), { valor: 10, formato: 'moeda' })
  assert.deepEqual(lerNumero('12,5%'), { valor: 0.125, formato: 'porcento' })
  assert.deepEqual(lerNumero('1,234.5'), { valor: 1234.5, formato: 'decimal' })
  assert.deepEqual(lerNumero('42'), { valor: 42, formato: null })
  assert.deepEqual(lerNumero('(15,00)'), { valor: -15, formato: 'decimal' })
  assert.equal(lerNumero('007'), null) // código, não número
  assert.deepEqual(lerNumero('1.234'), { valor: 1234, formato: null }) // na dúvida, o jeito brasileiro
  assert.deepEqual(lerNumero('3.5'), { valor: 3.5, formato: 'decimal' })
  assert.equal(lerNumero('12/05/2024'), null)
  assert.equal(lerNumero('abc'), null)
})
