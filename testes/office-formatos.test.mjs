import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ENTRADAS, FILTROS, MIMES, destinosOffice, entradaCsv, filtroDe } from '../src/motores/office/formatos.js'

test('office: destinos dependem do tipo do documento', () => {
  assert.deepEqual(destinosOffice('docx'), ['pdf', 'odt', 'rtf', 'doc', 'txt', 'html'])
  assert.deepEqual(destinosOffice('odt'), ['pdf', 'docx', 'rtf', 'doc', 'txt', 'html'])
  assert.deepEqual(destinosOffice('xlsx'), ['pdf', 'ods', 'csv', 'html'])
  assert.deepEqual(destinosOffice('csv'), ['pdf', 'xlsx', 'ods', 'html'])
  assert.deepEqual(destinosOffice('pptx'), ['pdf', 'odp'])
  assert.deepEqual(destinosOffice('mp4'), [])
})

test('office: filtro de exportação por tipo', () => {
  assert.deepEqual(filtroDe('texto', 'pdf'), { nome: 'writer_pdf_Export', opcoes: null })
  assert.deepEqual(filtroDe('planilha', 'pdf'), { nome: 'calc_pdf_Export', opcoes: null })
  assert.deepEqual(filtroDe('apresentacao', 'pptx'), { nome: 'Impress MS PowerPoint 2007 XML', opcoes: null })
  assert.equal(filtroDe('texto', 'txt').opcoes, 'UTF8,LF,,,')
  assert.equal(filtroDe('apresentacao', 'docx'), null)
})

test('office: toda saída tem MIME e toda entrada tem filtros', () => {
  for (const tipo of Object.values(FILTROS)) for (const ext of Object.keys(tipo)) assert.ok(MIMES[ext], ext)
  for (const tipo of new Set(Object.values(ENTRADAS))) assert.ok(FILTROS[tipo], tipo)
})

test('office: CSV abre com o separador e o idioma dos números certos', () => {
  assert.deepEqual(entradaCsv('Produto,Preço\nCafé,12.5'), ['Text - txt - csv (StarCalc)', '44,34,76,1,,1033'])
  assert.equal(entradaCsv('Produto;Preço\nCafé;12,5')[1], '59,34,76,1,,1046')
  assert.equal(entradaCsv('Produto\tPreço\nCafé\t12,5')[1], '9,34,76,1,,1046')
  assert.equal(entradaCsv('Produto\tPreço\nCafé\t12.5')[1], '9,34,76,1,,1033')
  assert.equal(entradaCsv('Só uma coluna\nvalor')[1], '44,34,76,1,,1033')
})
