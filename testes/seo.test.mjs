// Conteúdo das páginas (src/ferramentas/conteudo/) e guias (src/guias/):
// o que aparece abaixo das ferramentas e vira dados estruturados.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'
import { PAGINAS, caminhoDa, ferramentaPorSlug, ferramentas, normalizar } from '../src/ferramentas/catalogo.js'
import { caminhoDoGuia, guias, CATEGORIAS_DE_GUIAS } from '../src/guias/lista.js'

const PASTA_CONTEUDO = new URL('../src/ferramentas/conteudo/', import.meta.url)
const PASTA_ARTIGOS = new URL('../src/guias/artigos/', import.meta.url)

const conteudo = {}
for (const nome of readdirSync(PASTA_CONTEUDO).filter((n) => n.endsWith('.js') && n !== 'index.js')) {
  const { default: d } = await import(new URL(nome, PASTA_CONTEUDO))
  for (const [slug, c] of Object.entries(d)) {
    assert.ok(!conteudo[slug], `${slug} em dois arquivos de conteúdo`)
    conteudo[slug] = c
  }
}

const artigos = {}
for (const nome of readdirSync(PASTA_ARTIGOS).filter((n) => n.endsWith('.js'))) {
  artigos[nome.slice(0, -3)] = (await import(new URL(nome, PASTA_ARTIGOS))).default
}

const palavras = (t) => t.trim().split(/\s+/).length

test('toda ferramenta tem conteúdo, e todo conteúdo é de uma ferramenta', () => {
  for (const f of ferramentas) assert.ok(conteudo[f.slug], `${f.slug} sem conteúdo`)
  for (const slug of Object.keys(conteudo)) assert.ok(ferramentaPorSlug(slug), `conteúdo de ${slug}, que não existe`)
})

test('conteúdo segue o formato do README', () => {
  for (const [slug, c] of Object.entries(conteudo)) {
    assert.ok(typeof c.palavraChave === 'string' && c.palavraChave.length > 2, `${slug}: palavraChave`)
    assert.ok(c.intencoes.length >= 2 && c.intencoes.length <= 5, `${slug}: ${c.intencoes.length} intenções`)
    assert.ok(c.sobre.length >= 1 && c.sobre.length <= 2, `${slug}: sobre`)
    for (const p of c.sobre) assert.ok(palavras(p) >= 20 && palavras(p) <= 110, `${slug}: parágrafo com ${palavras(p)} palavras`)
    assert.ok(c.passos.length >= 3 && c.passos.length <= 5, `${slug}: ${c.passos.length} passos`)
    assert.ok(c.perguntas.length >= 3 && c.perguntas.length <= 5, `${slug}: ${c.perguntas.length} perguntas`)
    for (const { p, r } of c.perguntas) {
      assert.ok(p.endsWith('?'), `${slug}: "${p}" não é pergunta`)
      assert.ok(r?.length > 10, `${slug}: resposta vazia`)
    }
    assert.ok(c.formatos === null || (typeof c.formatos === 'object' && (c.formatos.entrada?.length || c.formatos.saida?.length)), `${slug}: formatos`)
  }
})

test('a palavra-chave aparece no título ou na descrição da página', () => {
  for (const f of ferramentas) {
    const chave = normalizar(conteudo[f.slug].palavraChave)
    const onde = normalizar(`${f.titulo} ${f.descricao}`)
    assert.ok(onde.includes(chave), `${f.slug}: "${conteudo[f.slug].palavraChave}" fora de "${f.titulo}" / "${f.descricao}"`)
  }
})

test('ferramentas relacionadas existem, sem repetir e sem a própria', () => {
  for (const [slug, c] of Object.entries(conteudo)) {
    assert.ok(c.relacionadas.length >= 3 && c.relacionadas.length <= 6, `${slug}: ${c.relacionadas.length} relacionadas`)
    assert.equal(new Set(c.relacionadas).size, c.relacionadas.length, `${slug}: relacionada repetida`)
    for (const r of c.relacionadas) {
      assert.ok(ferramentaPorSlug(r), `${slug}: relacionada ${r} não existe`)
      assert.notEqual(r, slug, `${slug}: relacionada a si mesma`)
    }
  }
})

test('títulos e descrições não se repetem entre páginas', () => {
  const titulos = new Set()
  const descricoes = new Set()
  for (const x of [...ferramentas, ...guias]) {
    assert.ok(!titulos.has(x.titulo), `título repetido: ${x.titulo}`)
    assert.ok(!descricoes.has(x.descricao), `descrição repetida: ${x.descricao}`)
    titulos.add(x.titulo)
    descricoes.add(x.descricao)
  }
})

// Endereços públicos que existem (para conferir os links dentro do texto).
const existentes = new Set([...Object.values(PAGINAS), ...ferramentas.map(caminhoDa), ...guias.map(caminhoDoGuia)])
// Só o endereço atual: link para um endereço antigo passaria por um redirecionamento.
const linkInterno = (caminho) => existentes.has(caminho.split('#')[0])

/** Todos os textos de um artigo, para procurar links [rótulo](/caminho). */
function textosDo(artigo) {
  const saida = [...artigo.intro]
  for (const s of artigo.secoes) {
    saida.push(s.titulo)
    for (const b of s.blocos) {
      if (b.p) saida.push(b.p)
      if (b.h3) saida.push(b.h3)
      if (b.dica) saida.push(b.dica)
      if (b.texto) saida.push(b.texto)
      for (const item of b.lista ?? b.passos ?? []) saida.push(item)
      for (const linha of b.tabela?.linhas ?? []) saida.push(...linha)
    }
  }
  return saida
}

test('todo guia tem artigo, categoria e ferramentas que existem', () => {
  const categorias = new Set(CATEGORIAS_DE_GUIAS.map((c) => c.id))
  const slugs = new Set()
  for (const g of guias) {
    assert.match(g.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.ok(!slugs.has(g.slug), `guia repetido: ${g.slug}`)
    slugs.add(g.slug)
    assert.ok(artigos[g.slug], `${g.slug} sem artigo`)
    assert.ok(categorias.has(g.categoria), `${g.slug}: categoria ${g.categoria}`)
    assert.ok(g.descricao.length <= 170, `${g.slug}: descrição longa`)
    assert.match(g.publicado, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(g.atualizado >= g.publicado, `${g.slug}: atualizado antes de publicado`)
    for (const s of g.ferramentas) assert.ok(ferramentaPorSlug(s), `${g.slug}: ferramenta ${s}`)
  }
  for (const slug of Object.keys(artigos)) assert.ok(slugs.has(slug), `artigo ${slug} fora da lista`)
})

test('artigos: formato, tamanho e links que levam a páginas reais', () => {
  for (const [slug, a] of Object.entries(artigos)) {
    assert.ok(a.intro.length >= 1 && a.secoes.length >= 3, `${slug}: intro/seções`)
    const textos = textosDo(a)
    const total = textos.reduce((n, t) => n + palavras(t.replace(/\]\([^)]*\)/g, ']')), 0)
    assert.ok(total >= 700 && total <= 1800, `${slug}: ${total} palavras`)
    for (const t of textos) {
      assert.ok(!/<[a-z]/i.test(t), `${slug}: HTML no texto`)
      for (const [, destino] of t.matchAll(/\]\(([^)]+)\)/g)) {
        if (/^https:\/\//.test(destino)) continue
        assert.ok(destino.startsWith('/') && linkInterno(destino), `${slug}: link para ${destino}, que não existe`)
      }
    }
    for (const s of a.secoes) for (const b of s.blocos) if (b.ferramenta) assert.ok(ferramentaPorSlug(b.ferramenta), `${slug}: cartão ${b.ferramenta}`)
  }
})
