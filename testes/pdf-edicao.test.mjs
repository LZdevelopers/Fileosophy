// Motor de edição de PDF (src/motores/pdf/{conteudo,blocos,fontes,desenho}.js):
// localizar o texto de verdade, tirar sem deslocar o resto e escrever com a
// mesma medida. Confere o ARQUIVO gerado relendo com o pdf.js.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

const { analisarPagina, limparPagina, lerOperacoes } = await import('../src/motores/pdf/conteudo.js')
const { blocosDaPagina } = await import('../src/motores/pdf/blocos.js')
const fontes = await import('../src/motores/pdf/fontes.js')
const { desenharElementos } = await import('../src/motores/pdf/desenho.js')
const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')

fontes.definirCarregador((id, peso, estilo, sub) => readFile(new URL(`../node_modules/@fontsource/${id}/files/${id}-${sub}-${peso}-${estilo}.woff`, import.meta.url)))

async function lerItens(bytes, n = 1) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes).slice(), verbosity: 0, isEvalSupported: false }).promise
  const p = await doc.getPage(n)
  const c = await p.getTextContent()
  return { itens: c.items, vista: p.view, texto: c.items.map((i) => i.str).join(' '), doc }
}

async function pdfExemplo() {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const p = doc.addPage([595.28, 841.89])
  p.drawText('Contrato de Servicos', { x: 72, y: 760, size: 24, font: negrito, color: rgb(0.1, 0.2, 0.7) })
  const linhas = ['O contratante pagara o valor combinado ate o dia dez', 'de cada mes, sem juros, por transferencia bancaria', 'na conta informada abaixo.']
  linhas.forEach((l, i) => p.drawText(l, { x: 72, y: 700 - i * 16, size: 12, font: helv }))
  // Duas palavras na MESMA operação de texto que vem depois: não podem sair do lugar.
  p.drawText('Valor: R$ 1.500,00', { x: 72, y: 600, size: 12, font: helv })
  p.drawText('Coluna direita', { x: 350, y: 600, size: 12, font: helv })
  return doc.save()
}

test('lê operadores, textos literais com escapes, hexadecimais e imagens embutidas', () => {
  const b = new TextEncoder().encode('BT /F1 12 Tf (a\\(b\\)c) Tj <4142> Tj [(x) -250 (y)] TJ ET q BI /W 2 /H 1 /CS /G /BPC 8 ID \x00\xff EI Q')
  const ops = lerOperacoes(b)
  assert.deepEqual(
    ops.map((o) => o.op),
    ['BT', 'Tf', 'Tj', 'Tj', 'TJ', 'ET', 'q', 'BI', 'Q'],
  )
  assert.equal(new TextDecoder().decode(ops[2].args[0]), 'a(b)c')
  assert.equal(new TextDecoder().decode(ops[3].args[0]), 'AB')
  assert.equal(ops[4].args[0].length, 3)
  assert.equal(ops[7].args[0].W, 2)
})

test('acha os parágrafos, edita um e o resto da página não se move', async () => {
  const bytes = await pdfExemplo()
  const antes = await lerItens(bytes)
  const doc = await PDFDocument.load(bytes)
  const pagina = doc.getPage(0)
  const analise = await analisarPagina(pagina)
  assert.ok(analise.textos.length >= 6, 'deveria achar os trechos de texto')
  assert.ok(analise.textos.every((t) => t.editavel), 'Helvetica sem /Widths usa as medidas padrão')

  const blocos = blocosDaPagina(antes.itens, antes.vista, analise)
  const titulo = blocos.find((b) => b.texto === 'Contrato de Servicos')
  const paragrafo = blocos.find((b) => b.texto.startsWith('O contratante'))
  assert.ok(titulo?.editavel && paragrafo?.editavel, JSON.stringify(blocos.map((b) => [b.texto, b.motivo])))
  assert.equal(paragrafo.linhas.length, 3)
  assert.ok(paragrafo.texto.includes('dez de cada mes'), 'linhas cheias viram um parágrafo só')
  assert.equal(titulo.negrito, true)
  assert.equal(titulo.cor, '#1a33b3')
  assert.equal(titulo.fonte, 'arimo')
  assert.equal(titulo.fonteExata, true)
  assert.ok(Math.abs(titulo.linhas[0].base - (841.89 - 760)) < 0.5)
  // As larguras calculadas pelo motor batem com as do pdf.js.
  const itTitulo = antes.itens.find((i) => i.str === 'Contrato de Servicos')
  const runTitulo = analise.textos.find((t) => titulo.trechos.includes(t.id))
  assert.ok(Math.abs(runTitulo.x1 - runTitulo.x0 - itTitulo.width) < 0.01, `${runTitulo.x1 - runTitulo.x0} × ${itTitulo.width}`)

  await limparPagina(pagina, { textos: paragrafo.trechos }, analise)
  const depois = await lerItens(await doc.save())
  assert.ok(!depois.texto.includes('contratante'), 'o texto antigo tem que sair do arquivo (não pode ficar escondido)')
  assert.ok(depois.texto.includes('Contrato de Servicos') && depois.texto.includes('Coluna direita'))
  // O que sobrou continua exatamente no mesmo lugar.
  for (const it of depois.itens.filter((i) => i.str.trim())) {
    const original = antes.itens.find((a) => a.str === it.str)
    assert.ok(original, it.str)
    assert.ok(Math.abs(original.transform[4] - it.transform[4]) < 0.01 && Math.abs(original.transform[5] - it.transform[5]) < 0.01, `${it.str} saiu do lugar`)
  }
})

test('tirar um texto no meio de uma linha não desloca o que vem depois na mesma operação', async () => {
  const doc = await PDFDocument.create()
  const f = await doc.embedFont(StandardFonts.Helvetica)
  const p = doc.addPage([400, 200])
  p.drawText('x', { x: 10, y: 10, size: 10, font: f }) // registra a fonte na página
  const { PDFName } = await import('pdf-lib')
  const base = await PDFDocument.load(await doc.save())
  const pb = base.getPage(0)
  const chave = base.context.lookup(pb.node.Resources().get(PDFName.of('Font'))).keys()[0].asString()
  const ctx = base.context
  const conteudo = `BT ${chave} 14 Tf 20 100 Td (Primeiro) Tj ( Segundo) Tj ( Terceiro) Tj ET`
  pb.node.set(PDFName.of('Contents'), ctx.obj([ctx.register(ctx.flateStream(new TextEncoder().encode(conteudo)))]))
  const salvo = await base.save()
  const antes = await lerItens(salvo)
  assert.ok(antes.texto.includes('Segundo'))
  const doc2 = await PDFDocument.load(salvo)
  const p2 = doc2.getPage(0)
  const analise = await analisarPagina(p2)
  const segundo = analise.textos.find((t) => t.glifos === 8 && Math.abs(t.x0 - 20) > 1)
  // O pdf.js junta as três palavras num item só; depois de tirar "Segundo", " Terceiro" começa onde sempre começou
  // (o pdf.js tira o espaço do começo do item, por isso + a largura do espaço, sem kerning).
  const xTerceiro = analise.textos[2].x0 + (278 / 1000) * 14
  await limparPagina(p2, { textos: [segundo.id] }, analise)
  const depois = await lerItens(await doc2.save())
  assert.ok(!depois.texto.includes('Segundo'))
  const novoX = depois.itens.find((i) => i.str.includes('Terceiro')).transform[4]
  assert.ok(Math.abs(novoX - xTerceiro) < 0.01, `Terceiro mudou de ${xTerceiro} para ${novoX}`)
})

test('escreve texto com acentos na fonte compatível e na posição pedida', async () => {
  const doc = await PDFDocument.create()
  const p = doc.addPage([595.28, 841.89])
  const el = { id: 'e1', tipo: 'texto', x: 100, y: 100, w: 200, texto: 'Ação concluída — “ótimo”', fonte: 'tinos', tamanho: 18, cor: '#c8242b', negrito: true, autoLargura: true, entrelinha: 1.2 }
  await desenharElementos(doc, p, [el])
  const { itens } = await lerItens(await doc.save())
  const t = itens.find((i) => i.str.includes('Ação'))
  assert.ok(t, itens.map((i) => i.str).join('|'))
  const v = await fontes.carregarVariante('tinos', true, false, el.texto)
  const d = fontes.diagramar(v, { ...el, largura: null })
  assert.ok(Math.abs(t.transform[4] - 100) < 0.01)
  assert.ok(Math.abs(t.transform[5] - (841.89 - 100 - d.linhas[0].base)) < 0.01, 'a linha de base é a mesma da prévia')
})

test('quebra de linha, alinhamento e justificação usam a largura medida', async () => {
  const v = await fontes.carregarVariante('arimo', false, false, 'abc')
  const d = fontes.diagramar(v, { texto: 'uma frase com várias palavras para quebrar em linhas', tamanho: 12, largura: 120, alinhamento: 'justificado', entrelinha: 1.5 })
  assert.ok(d.linhas.length >= 3)
  for (const l of d.linhas.slice(0, -1)) assert.ok(Math.abs(l.largura - 120) < 0.01, 'linhas justificadas ocupam a largura toda')
  assert.ok(Math.abs(d.linhas[1].base - d.linhas[0].base - 18) < 1e-9)
  assert.equal(fontes.medir(v, 'abc', 10), fontes.medir(v, 'a', 10) + fontes.medir(v, 'bc', 10))
})

test('imagem da página: acha onde está e tira sem mexer no texto', async () => {
  const doc = await PDFDocument.create()
  const png = await doc.embedPng(
    Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0)),
  )
  const p = doc.addPage([300, 300])
  p.drawImage(png, { x: 50, y: 60, width: 100, height: 80 })
  p.drawText('Legenda', { x: 50, y: 40, size: 10, font: await doc.embedFont(StandardFonts.Helvetica) })
  const doc2 = await PDFDocument.load(await doc.save())
  const p2 = doc2.getPage(0)
  const a = await analisarPagina(p2)
  assert.equal(a.imagens.length, 1)
  assert.deepEqual(a.imagens[0].caixa.map((n) => Math.round(n)), [50, 60, 150, 140])
  await limparPagina(p2, { imagens: [a.imagens[0].id] }, a)
  const b = await analisarPagina(p2)
  assert.equal(b.imagens.length, 0)
  assert.ok((await lerItens(await doc2.save())).texto.includes('Legenda'))
})

test('fonte do PDF → fonte compatível', () => {
  assert.deepEqual(fontes.fonteParecida({ nome: 'ABCDEF+Calibri-Bold' }), { id: 'carlito', exata: true })
  assert.deepEqual(fontes.fonteParecida({ nome: 'TimesNewRomanPSMT' }), { id: 'tinos', exata: true })
  assert.deepEqual(fontes.fonteParecida({ nome: 'Garamond' }), { id: 'tinos', exata: false })
  assert.deepEqual(fontes.fonteParecida({ nome: 'FuturaPT', serifa: false }), { id: 'arimo', exata: false })
})

test('linha com estilos diferentes vira um bloco por estilo; sublinhado desenhado sai junto', async () => {
  const doc = await PDFDocument.create()
  const helv = await doc.embedFont(StandardFonts.Helvetica)
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold)
  const p = doc.addPage([595.28, 841.89])
  const t = 14
  let x = 72
  const escrever = (texto, font, color = rgb(0, 0, 0)) => {
    p.drawText(texto, { x, y: 700, size: t, font, color })
    const w = font.widthOfTextAtSize(texto, t)
    const ini = x
    x += w
    return [ini, w]
  }
  escrever('Texto normal ', helv)
  escrever('negrito', negrito)
  escrever(' e ', helv)
  const [xv, wv] = escrever('verde', helv, rgb(0, 0.5, 0))
  escrever(' fim.', helv)
  // Sublinhado do "verde" desenhado como um retângulo fino, como fazem os navegadores.
  p.drawRectangle({ x: xv, y: 700 - 2, width: wv, height: 0.8, color: rgb(0, 0.5, 0) })
  // Um título sublinhado de ponta a ponta (vira estilo do texto).
  p.drawText('Titulo sublinhado', { x: 72, y: 650, size: 18, font: negrito })
  p.drawLine({ start: { x: 72, y: 647 }, end: { x: 72 + negrito.widthOfTextAtSize('Titulo sublinhado', 18), y: 647 }, thickness: 1, color: rgb(0, 0, 0) })
  const bytes = await doc.save()

  const lido = await lerItens(bytes)
  const d2 = await PDFDocument.load(bytes)
  const pagina = d2.getPage(0)
  const analise = await analisarPagina(pagina)
  assert.equal(analise.tracos.length, 2, JSON.stringify(analise.tracos))
  const blocos = blocosDaPagina(lido.itens, lido.vista, analise)
  const da700 = blocos.filter((b) => Math.abs(b.linhas[0].base - (841.89 - 700)) < 1)
  assert.deepEqual(
    da700.map((b) => b.texto),
    ['Texto normal', 'negrito', 'e', 'verde', 'fim.'],
  )
  const neg = da700.find((b) => b.texto === 'negrito')
  assert.ok(neg.negrito && neg.editavel && !neg.misto)
  const verde = da700.find((b) => b.texto === 'verde')
  assert.equal(verde.cor, '#008000')
  assert.equal(verde.sublinhado, true)
  assert.equal(verde.tracos.length, 1)
  const titulo = blocos.find((b) => b.texto === 'Titulo sublinhado')
  assert.ok(titulo.sublinhado && titulo.negrito && titulo.tracos.length === 1)

  // Tirar o "verde" leva o sublinhado dele; o do título fica.
  await limparPagina(pagina, { textos: verde.trechos, tracos: verde.tracos }, analise)
  const depois = await analisarPagina((await PDFDocument.load(await d2.save())).getPage(0))
  assert.equal(depois.tracos.length, 1, 'só o traço do título continua pintado')
  assert.ok(Math.abs(depois.tracos[0].caixa[1] - 646.5) < 0.6)
})
