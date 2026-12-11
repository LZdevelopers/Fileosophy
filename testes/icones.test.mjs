// Ícones: um nome por desenho, um desenho por ação, e nada de caracteres no
// lugar de ícones. As convenções estão no topo de src/componentes/Icone.jsx.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const ler = (c) => readFileSync(join(RAIZ, c), 'utf8')

const fonte = ler('src/componentes/Icone.jsx')
const blocoIcones = fonte.slice(fonte.indexOf('const ICONES = {'), fonte.indexOf('const MARCAS'))
const ICONES = Object.fromEntries([...blocoIcones.matchAll(/^\s+([a-zA-Z0-9]+): ([A-Za-z0-9]+),/gm)].map((m) => [m[1], m[2]]))
const MARCAS = [...fonte.slice(fonte.indexOf('const MARCAS')).matchAll(/^\s{2}([a-z]+): \{/gm)].map((m) => m[1])
const GLIFOS = [...ler('src/componentes/inicio/Glifo.jsx').matchAll(/^\s{2}([a-z]+): [(<]/gm)].map((m) => m[1])
const VALIDOS = new Set([...Object.keys(ICONES), ...MARCAS, ...GLIFOS, 'editor', 'editorTexto'])

const arquivos = []
const andar = (d) => {
  for (const f of readdirSync(join(RAIZ, d))) {
    const c = `${d}/${f}`
    if (statSync(join(RAIZ, c)).isDirectory()) andar(c)
    else if (/\.(jsx?)$/.test(f)) arquivos.push([c, ler(c)])
  }
}
andar('src')

test('cada desenho tem um nome só', () => {
  const porDesenho = {}
  for (const [nome, desenho] of Object.entries(ICONES)) (porDesenho[desenho] ??= []).push(nome)
  const repetidos = Object.entries(porDesenho).filter(([, nomes]) => nomes.length > 1).map(([d, nomes]) => `${d}: ${nomes.join(', ')}`)
  assert.deepEqual(repetidos, [])
})

test('todo ícone usado no código existe', () => {
  const faltam = []
  for (const [arquivo, texto] of arquivos) {
    for (const m of texto.matchAll(/\b(?:icone|iconeDireita)(?:=|:\s*)\{?\s*["']([a-zA-Z_0-9]+)["']|<(?:Icone|Glifo) nome=["']([a-zA-Z_0-9]+)["']/g)) {
      const nome = m[1] ?? m[2]
      if (!VALIDOS.has(nome)) faltam.push(`${arquivo}: ${nome}`)
    }
  }
  assert.deepEqual(faltam, [])
})

test('a mesma ação usa o mesmo ícone em todo o site', () => {
  // Rótulos de ação → ícone combinado (ver a convenção em Icone.jsx).
  const ACOES = { cortar: 'cortar', recortar: 'recortar', dividir: 'separar', 'dividir aqui': 'separar', juntar: 'unir', unir: 'unir', duplicar: 'duplicar', texto: 'tipo', filtros: 'filtro', limpeza: 'vassoura', voz: 'microfoneVoz', camadas: 'camadas', velocidade: 'velocidade', desenhar: 'pincel' }
  const erros = []
  for (const [arquivo, texto] of arquivos) {
    for (const linha of texto.split('\n')) {
      const r = linha.match(/rotulo: ['"]([^'"]+)['"][^}]*?icone: ['"]([a-zA-Z]+)['"]/)
      if (!r) continue
      const acao = r[1].toLowerCase()
      if (ACOES[acao] && ACOES[acao] !== r[2]) erros.push(`${arquivo}: "${r[1]}" usa ${r[2]} (o combinado é ${ACOES[acao]})`)
    }
  }
  assert.deepEqual(erros, [])
})

test('nada de caracteres fazendo papel de ícone', () => {
  const erros = []
  for (const [arquivo, texto] of arquivos.filter(([a]) => a.endsWith('.jsx'))) {
    texto.split('\n').forEach((linha, i) => {
      if (/[⟲⟳↺↻]|‹\||\|›/.test(linha) || />\s*[←→]\s|\s[←→]\s*</.test(linha) || /^\s*[←→]\s+\S|\S\s+[←→]\s*$/.test(linha)) erros.push(`${arquivo}:${i + 1}: ${linha.trim().slice(0, 80)}`)
    })
  }
  assert.deepEqual(erros, [])
})

test('editores usam o ícone de editor (tipo de arquivo + lápis)', async () => {
  const { ferramentas } = await import('../src/ferramentas/catalogo.js')
  const editores = ferramentas.filter((f) => f.slug.endsWith('/editor') || /^Editor /.test(f.nome))
  assert.ok(editores.length >= 6)
  for (const e of editores) assert.ok(['editor', 'editorTexto'].includes(e.icone), `${e.slug} usa ${e.icone}`)
  // O editor de texto puro usa o T (o símbolo de texto no site) com o lápis.
  assert.equal(ferramentas.find((f) => f.slug === 'utilitarios/texto').icone, 'editorTexto')
})

test('texto é sempre o T', () => {
  // O desenho de linhas (Text) saiu: texto, em qualquer lugar, é o ícone tipo.
  assert.equal(ICONES.texto, undefined)
  const erros = []
  for (const [arquivo, texto] of arquivos) for (const m of texto.matchAll(/\btexto: '([a-zA-Z]+)'/g)) if (/ICONE/.test(texto.slice(Math.max(0, m.index - 80), m.index)) && m[1] !== 'tipo') erros.push(`${arquivo}: texto -> ${m[1]}`)
  assert.deepEqual(erros, [])
})
