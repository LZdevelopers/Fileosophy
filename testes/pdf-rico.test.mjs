// Texto com estilo por trecho no editor de PDF (src/motores/pdf/rico.js):
// selecionar um pedaço e mudar só ele, sem perder o resto ao digitar.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const fontes = await import('../src/motores/pdf/fontes.js')
const rico = await import('../src/motores/pdf/rico.js')
fontes.definirCarregador((id, peso, estilo, sub) => readFile(new URL(`../node_modules/@fontsource/${id}/files/${id}-${sub}-${peso}-${estilo}.woff`, import.meta.url)))

const base = { texto: 'Olá mundo bonito', fonte: 'arimo', tamanho: 12, cor: '#000000', negrito: false, italico: false, sublinhado: false, tachado: false, entrelinha: 1.2, alinhamento: 'esquerda' }

async function variantes(el) {
  const vs = new Map()
  for (const x of rico.variantesDoTexto(el)) vs.set(x.chave, await fontes.carregarVariante(x.fonte, x.negrito, x.italico, x.texto))
  return vs
}

test('rico: negrito só na palavra selecionada; o resto continua igual', () => {
  const r = rico.mudarTexto(base, { negrito: true }, { inicio: 4, fim: 9 })
  assert.deepEqual(r.trechos, [{ t: 'Olá ' }, { t: 'mundo', negrito: true }, { t: ' bonito' }])
  assert.equal(r.negrito, undefined, 'o elemento não fica negrito')
  // Cor numa parte que cruza dois trechos.
  const el = { ...base, ...r }
  const r2 = rico.mudarTexto(el, { cor: '#ff0000' }, { inicio: 7, fim: 12 })
  assert.deepEqual(r2.trechos, [{ t: 'Olá ' }, { t: 'mun', negrito: true }, { t: 'do', negrito: true, cor: '#ff0000' }, { t: ' bo', cor: '#ff0000' }, { t: 'nito' }])
})

test('rico: sem seleção vale para o texto todo e apaga o estilo próprio dos trechos', () => {
  const el = { ...base, ...rico.mudarTexto(base, { negrito: true, cor: '#ff0000' }, { inicio: 4, fim: 9 }) }
  const r = rico.mudarTexto(el, { cor: '#00aa00' }, null)
  assert.equal(r.cor, '#00aa00')
  assert.deepEqual(r.trechos, [{ t: 'Olá ' }, { t: 'mundo', negrito: true }, { t: ' bonito' }], 'o negrito da palavra fica, a cor some dos trechos')
  const r2 = rico.mudarTexto({ ...el, ...r }, { negrito: false }, { inicio: 0, fim: 16 })
  assert.equal(r2.trechos, undefined, 'tudo igual ao elemento: volta a ser texto de um estilo só')
})

test('rico: digitar no meio mantém os estilos (a letra nova pega o estilo da anterior)', () => {
  const el = { ...base, ...rico.mudarTexto(base, { negrito: true }, { inicio: 4, fim: 9 }) }
  const r = rico.trocarTexto(el, 'Olá mundão bonito')
  assert.equal(r.texto, 'Olá mundão bonito')
  assert.deepEqual(r.trechos, [{ t: 'Olá ' }, { t: 'mundão', negrito: true }, { t: ' bonito' }])
  const r2 = rico.trocarTexto({ ...el, ...r }, 'Olá bonito')
  assert.deepEqual(r2.trechos, undefined, 'apagou a palavra em negrito: sobra um estilo só')
  assert.deepEqual(rico.estiloEm({ ...el, ...r }, 5, 7).negrito, true)
  assert.deepEqual(rico.estiloEm({ ...el, ...r }, 1, 2).negrito, false)
})

test('rico: um estilo só diagrama igual ao diagramar de sempre', async () => {
  const el = { ...base, texto: 'uma frase com várias palavras para quebrar em linhas', alinhamento: 'justificado', entrelinha: 1.5 }
  const vs = await variantes(el)
  const v = [...vs.values()][0]
  const antigo = fontes.diagramar(v, { ...el, largura: 120 })
  const novo = rico.diagramarTexto(vs, el, 120)
  assert.equal(novo.altura, antigo.altura)
  assert.deepEqual(novo.linhas.map((l) => l.pedacos.map((p) => [p.texto, Math.round(p.x * 100)])), antigo.linhas.map((l) => l.pedacos.map((p) => [p.texto, Math.round(p.x * 100)])))
})

test('rico: tamanhos diferentes na mesma linha — a linha cresce e as letras seguem a largura certa', async () => {
  const el = { ...base, ...rico.mudarTexto(base, { tamanho: 24, negrito: true }, { inicio: 4, fim: 9 }) }
  const vs = await variantes(el)
  const d = rico.diagramarTexto(vs, el, null)
  assert.equal(d.linhas.length, 1)
  const [a, b, c] = d.linhas[0].pedacos
  assert.deepEqual([a.texto, b.texto, c.texto], ['Olá ', 'mundo', ' bonito'])
  const vNormal = vs.get('arimo|0|0')
  const vNegrito = vs.get('arimo|1|0')
  assert.ok(Math.abs(b.x - fontes.medir(vNormal, 'Olá ', 12)) < 0.01)
  assert.ok(Math.abs(c.x - b.x - fontes.medir(vNegrito, 'mundo', 24)) < 0.01)
  assert.ok(d.altura > 24, `a linha tem a altura do maior tamanho (${d.altura})`)
  assert.equal(d.estilos[b.e].tamanho, 24)
  // Sublinhado só no trecho.
  const s = { ...el, ...rico.mudarTexto(el, { sublinhado: true }, { inicio: 10, fim: 16 }) }
  const d2 = rico.diagramarTexto(await variantes(s), s, null)
  assert.equal(d2.linhas[0].tracos.length, 1)
  assert.ok(Math.abs(d2.linhas[0].tracos[0].x - d2.linhas[0].pedacos[2].x - fontes.medir(vNormal, ' ', 12)) < 0.01)
})
