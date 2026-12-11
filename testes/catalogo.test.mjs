// Catálogo, endereços e redirecionamentos (src/ferramentas/catalogo.js).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { APELIDOS, PAGINAS, abrirPorCaminho, caminhoDa, categoriaDa, categorias, editorDa, ferramentaPorCaminho, ferramentas, ferramentasDaCategoria, gruposDaCategoria } from '../src/ferramentas/catalogo.js'
import { conferirVercel } from '../dev/vercel-rotas.mjs'

test('cada ferramenta tem um endereço próprio, em inglês', () => {
  const vistos = new Set()
  for (const f of ferramentas) {
    assert.match(f.rota, /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)?$/, f.slug)
    assert.ok(!vistos.has(f.rota), `endereço repetido: ${f.rota}`)
    vistos.add(f.rota)
    assert.equal(ferramentaPorCaminho(caminhoDa(f)), f)
  }
})

test('endereços antigos levam a uma página que existe', () => {
  const existentes = new Set([...ferramentas.map((f) => f.rota), ...Object.values(PAGINAS).map((c) => c.slice(1)), ...categorias.map((c) => `tools#${c.rota}`)])
  for (const [de, para] of Object.entries(APELIDOS)) {
    assert.ok(existentes.has(para), `${de} → ${para} não existe`)
    assert.ok(!ferramentas.some((f) => f.rota === de), `${de} é endereço atual e antigo ao mesmo tempo`)
  }
  // Os endereços em português continuam abrindo a mesma ferramenta.
  assert.equal(ferramentaPorCaminho('/pdf/unir').rota, 'pdf/merge')
  assert.equal(ferramentaPorCaminho('/imagem/editor').rota, 'image/editor')
})

test('páginas de editor abrem o editor certo, na ferramenta certa', () => {
  const paginas = ferramentas.filter((f) => f.editor)
  assert.ok(paginas.length > 0)
  for (const p of paginas) {
    const e = editorDa(p)
    assert.notEqual(e, p, `${p.slug} sem editor`)
    assert.equal(p.modulo, e.modulo)
    assert.equal(p.telaCheia, e.telaCheia)
    assert.equal(p.isolada, e.isolada)
    assert.ok(p.abre?.ferramenta, `${p.slug} sem "abre"`)
    assert.deepEqual(abrirPorCaminho(caminhoDa(p)), p.abre)
  }
  assert.equal(abrirPorCaminho('/pdf/editor'), null)
})

test('a contagem é o número de páginas do menu', () => {
  // Cada categoria + o conversor (que não tem categoria) = todas.
  const soma = categorias.reduce((s, c) => s + ferramentasDaCategoria(c.id).length, 0)
  assert.equal(soma + ferramentas.filter((f) => !f.slug.includes('/')).length, ferramentas.length)
})

test('nas categorias com grupos, toda ferramenta aparece num grupo do menu', () => {
  for (const c of categorias.filter((x) => x.grupos)) {
    const nosGrupos = gruposDaCategoria(c.id).flatMap((g) => g.itens)
    const fora = ferramentasDaCategoria(c.id).filter((f) => !f.slug.endsWith('/editor') && !nosGrupos.includes(f))
    assert.deepEqual(fora.map((f) => f.slug), [], c.id)
  }
  for (const f of ferramentas) if (f.grupo) assert.ok(categoriaDa(f)?.grupos?.some((g) => g.id === f.grupo), `${f.slug}: grupo "${f.grupo}" não existe`)
})

test('vercel.json está em dia com o catálogo (redirecionamentos e isolamento)', () => {
  assert.equal(conferirVercel(), null)
})
