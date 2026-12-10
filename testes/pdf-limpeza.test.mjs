import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCanvas } from '@napi-rs/canvas'
import { PDFDict, PDFDocument, PDFName, PDFString } from 'pdf-lib'
import { limparPdf, resumoLimpeza, tamanhosExibidos } from '../src/motores/pdf/limpeza.js'

const png = () => {
  const c = createCanvas(40, 20)
  c.getContext('2d').fillRect(0, 0, 40, 20)
  return c.toBuffer('image/png')
}

async function pdfDeTeste() {
  const doc = await PDFDocument.create()
  const img = await doc.embedPng(png())
  const pg = doc.addPage([600, 800])
  pg.drawImage(img, { x: 10, y: 10, width: 200, height: 100 })
  // A mesma imagem dentro de um grupo (Form XObject), desenhada maior.
  const ctx = doc.context
  const form = ctx.stream('q 300 0 0 150 0 0 cm /Im0 Do Q', {
    Type: 'XObject',
    Subtype: 'Form',
    BBox: [0, 0, 600, 800],
    Resources: { XObject: { Im0: img.ref } },
  })
  const refForm = ctx.register(form)
  pg.node.Resources().lookup(PDFName.of('XObject'), PDFDict).set(PDFName.of('Grupo'), refForm)
  const extra = ctx.register(ctx.flateStream('q 1 0 0 1 50 50 cm /Grupo Do Q'))
  pg.node.addContentStream(extra)
  // O que a limpeza tira.
  doc.setTitle('Título secreto')
  doc.catalog.set(PDFName.of('Metadata'), ctx.register(ctx.stream('<x:xmpmeta/>', { Type: 'Metadata', Subtype: 'XML' })))
  doc.catalog.set(PDFName.of('PieceInfo'), ctx.obj({ Illustrator: { Private: 1 } }))
  pg.node.set(PDFName.of('Thumb'), ctx.register(ctx.stream('xx', {})))
  doc.catalog.set(PDFName.of('OpenAction'), ctx.obj({ S: 'JavaScript', JS: PDFString.of('app.alert(1)') }))
  await doc.attach(new TextEncoder().encode('segredo'), 'anexo.txt', { mimeType: 'text/plain' })
  return PDFDocument.load(await doc.save(), { updateMetadata: false })
}

test('limpeza: mede a imagem pelo maior uso, inclusive dentro de grupos', async () => {
  const doc = await pdfDeTeste()
  const { imagens, pagina } = await tamanhosExibidos(doc)
  assert.equal(pagina, 800)
  assert.equal(imagens.size, 1)
  const [t] = imagens.values()
  assert.equal(Math.round(t.w), 300)
  assert.equal(Math.round(t.h), 150)
})

test('limpeza: tira só o que foi marcado', async () => {
  const doc = await pdfDeTeste()
  const n = await limparPdf(doc, { privados: true, miniaturas: true })
  assert.deepEqual(n, { privados: 1, miniaturas: 1, metadados: 0, scripts: 0, anexos: 0 })
  assert.equal(doc.getTitle(), 'Título secreto')
  assert.ok(doc.catalog.has(PDFName.of('OpenAction')))
})

test('limpeza: metadados, scripts e anexos saem e o resumo conta cada um', async () => {
  const doc = await pdfDeTeste()
  const n = await limparPdf(doc, { metadados: true, scripts: true, anexos: true })
  assert.equal(n.anexos, 1)
  assert.equal(n.scripts, 1)
  assert.ok(n.metadados >= 2, 'Info e XMP')
  const depois = await PDFDocument.load(await doc.save(), { updateMetadata: false })
  assert.equal(depois.getTitle(), undefined)
  assert.ok(!depois.catalog.has(PDFName.of('Metadata')))
  assert.ok(!depois.catalog.has(PDFName.of('OpenAction')))
  const nomes = depois.catalog.lookup(PDFName.of('Names'), PDFDict)
  assert.ok(!nomes?.has(PDFName.of('EmbeddedFiles')))
  assert.deepEqual(resumoLimpeza(n).slice(-2), ['1 script ou ação automática', '1 anexo'])
})
