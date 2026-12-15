// Tradução do site (pt, en, es): endereços por língua, dicionários da
// interface em dia com o código e tudo traduzido nas três línguas.
// Como funciona: src/i18n/README.md.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { conferirDicionarios } from '../dev/i18n.mjs'
import { redirecionamentosDeLingua } from '../dev/vercel-rotas.mjs'
import { categorias as CATEGORIAS, ferramentas, normalizar } from '../src/ferramentas/catalogo.js'
import { guias as GUIAS, CATEGORIAS_DE_GUIAS as CATEGORIAS_GUIAS } from '../src/guias/lista.js'
import { definirIdioma, naLingua, registrarDicionario, t, tn } from '../src/i18n/index.js'
import { CODIGOS, IDIOMA_PADRAO, caminhoNoIdioma, caminhoSemIdioma, escolherIdioma, idiomaDoCaminho } from '../src/i18n/idiomas.js'

const OUTRAS = CODIGOS.filter((c) => c !== IDIOMA_PADRAO)
const pasta = (caminho) => new URL(`../src/${caminho}`, import.meta.url)
const importar = async (caminho) => (await import(pasta(caminho))).default
/** Marcas {nome} de um texto, para comparar com a tradução. */
const marcas = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')

test('endereços: português na raiz, inglês e espanhol com prefixo', () => {
  assert.equal(idiomaDoCaminho('/pdf/merge'), 'pt')
  assert.equal(idiomaDoCaminho('/en/pdf/merge'), 'en')
  assert.equal(idiomaDoCaminho('/es'), 'es')
  assert.equal(idiomaDoCaminho('/english'), 'pt')
  assert.equal(caminhoSemIdioma('/en/pdf/merge'), '/pdf/merge')
  assert.equal(caminhoSemIdioma('/es'), '/')
  assert.equal(caminhoNoIdioma('/', 'en'), '/en')
  assert.equal(caminhoNoIdioma('/en/tools', 'es'), '/es/tools')
  assert.equal(caminhoNoIdioma('/es/tools', 'pt'), '/tools')
})

test('língua do navegador: a primeira que o site tem; senão, inglês', () => {
  assert.equal(escolherIdioma(['pt-PT', 'en']), 'pt')
  assert.equal(escolherIdioma(['es-419', 'es']), 'es')
  assert.equal(escolherIdioma(['fr-FR', 'de']), 'en')
  assert.equal(escolherIdioma(['fr-FR', 'es']), 'es')
  assert.equal(escolherIdioma([]), 'en')
})

test('links internos ganham o prefixo da língua da página', () => {
  definirIdioma('en')
  assert.equal(naLingua('/'), '/en')
  assert.equal(naLingua('/pdf/merge#faq'), '/en/pdf/merge#faq')
  assert.equal(naLingua('/tools?q=pdf'), '/en/tools?q=pdf')
  assert.equal(naLingua('/es/tools'), '/es/tools')
  assert.equal(naLingua('/api/youtube'), '/api/youtube')
  assert.equal(naLingua('/og.png'), '/og.png')
  assert.equal(naLingua('https://lzdev.com.br'), 'https://lzdev.com.br')
  definirIdioma('pt')
  assert.equal(naLingua('/pdf/merge'), '/pdf/merge')
})

test('t(), tn() e marcas {nome}', () => {
  registrarDicionario('es', { 'Olá, {nome}': 'Hola, {nome}', '{n} arquivo': '{n} archivo', '{n} arquivos': '{n} archivos' })
  definirIdioma('es')
  assert.equal(t('Olá, {nome}', { nome: 'Ana' }), 'Hola, Ana')
  assert.equal(tn(1, '{n} arquivo', '{n} arquivos'), '1 archivo')
  assert.equal(tn(3, '{n} arquivo', '{n} arquivos'), '3 archivos')
  // Sem tradução: o português.
  assert.equal(t('Texto sem tradução'), 'Texto sem tradução')
  definirIdioma('pt')
  assert.equal(t('Olá, {nome}', { nome: 'Ana' }), 'Olá, Ana')
})

test('Accept-Language e cookie levam à língua certa (vercel.json)', () => {
  const regras = redirecionamentosDeLingua()
  const raiz = regras.filter((r) => r.source === '/')
  // Como a Vercel: a primeira regra que casa ganha.
  const destino = ({ cabecalho, cookie }) => {
    for (const r of raiz) {
      if (r.missing?.some((m) => m.type === 'cookie' && cookie !== undefined)) continue
      const ok = (r.has ?? []).every((h) => (h.type === 'cookie' ? cookie === h.value : cabecalho !== undefined && new RegExp(h.value).test(cabecalho)))
      if (ok) return r.destination
    }
    return '/'
  }
  assert.equal(destino({ cabecalho: 'pt-BR,pt;q=0.9,en;q=0.8' }), '/')
  assert.equal(destino({ cabecalho: 'pt' }), '/')
  assert.equal(destino({ cabecalho: '*' }), '/')
  assert.equal(destino({}), '/', 'robôs sem Accept-Language ficam onde pediram')
  assert.equal(destino({ cabecalho: 'es-419,es;q=0.9' }), '/es')
  assert.equal(destino({ cabecalho: 'es' }), '/es')
  assert.equal(destino({ cabecalho: 'en-US,en;q=0.9' }), '/en')
  assert.equal(destino({ cabecalho: 'fr-FR,fr;q=0.9' }), '/en')
  assert.equal(destino({ cabecalho: 'ja' }), '/en')
  assert.equal(destino({ cabecalho: 'en-US', cookie: 'pt' }), '/', 'a escolha do seletor vale mais que o navegador')
  assert.equal(destino({ cabecalho: 'pt-BR', cookie: 'es' }), '/es')
})

test('dicionários da interface em dia com o código e traduzidos (node dev/i18n.mjs)', async () => {
  const problemas = await conferirDicionarios()
  assert.deepEqual(problemas, [])
})

/** Forma de um valor: as mesmas chaves e tipos em todas as línguas. */
function forma(valor) {
  if (Array.isArray(valor)) return valor.map(forma)
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.keys(valor).sort().map((k) => [k, forma(valor[k])]))
  return typeof valor
}

test('textos globais: en e es com a mesma forma do português, e traduzidos', async () => {
  const pt = await import(pasta('textos/pt.js'))
  for (const lingua of OUTRAS) {
    const tr = await import(pasta(`textos/${lingua}.js`))
    assert.deepEqual(forma({ ...tr }), forma({ ...pt }), `textos/${lingua}.js com forma diferente`)
    const iguais = Object.keys(pt.textos).filter((k) => typeof pt.textos[k] === 'string' && pt.textos[k] === tr.textos[k] && /[a-zà-ú]{4}/i.test(pt.textos[k]))
    assert.ok(iguais.length <= 3, `textos/${lingua}.js parece sem tradução: ${iguais.slice(0, 5).join(', ')}`)
  }
})

test('catálogo traduzido: categorias, grupos e ferramentas', async () => {
  for (const lingua of OUTRAS) {
    const tr = await importar(`ferramentas/traducoes/${lingua}.js`)
    for (const c of CATEGORIAS) {
      const x = tr.categorias[c.id]
      assert.ok(x?.nome && x.titulo && x.descricao, `${lingua}: categoria ${c.id} sem tradução`)
      for (const g of c.grupos ?? []) assert.ok(tr.grupos[`${c.id}/${g.id}`]?.nome, `${lingua}: grupo ${c.id}/${g.id} sem tradução`)
    }
    for (const f of ferramentas) {
      const x = tr.ferramentas[f.slug]
      assert.ok(x, `${lingua}: ferramenta ${f.slug} sem tradução`)
      for (const campo of ['nome', 'titulo', 'resumo', 'descricao']) assert.ok(x[campo], `${lingua}: ${f.slug} sem ${campo}`)
      assert.ok(Array.isArray(x.termos) && x.termos.length, `${lingua}: ${f.slug} sem termos de busca`)
      assert.ok(x.descricao.length <= 170, `${lingua}: ${f.slug} com descrição de ${x.descricao.length} caracteres (máx. 170)`)
    }
    const sobra = Object.keys(tr.ferramentas).filter((s) => !ferramentas.some((f) => f.slug === s))
    assert.deepEqual(sobra, [], `${lingua}: traduções de ferramentas que não existem`)
  }
})

test('conteúdo das páginas: um arquivo por categoria em cada língua, com a mesma estrutura', async () => {
  const catalogoEm = Object.fromEntries(await Promise.all(OUTRAS.map(async (l) => [l, await importar(`ferramentas/traducoes/${l}.js`)])))
  const nomes = readdirSync(pasta('ferramentas/conteudo')).filter((n) => n.endsWith('.js') && n !== 'index.js')
  for (const nome of nomes) {
    const pt = await importar(`ferramentas/conteudo/${nome}`)
    for (const lingua of OUTRAS) {
      assert.ok(existsSync(pasta(`ferramentas/conteudo/${lingua}/${nome}`)), `falta conteudo/${lingua}/${nome}`)
      const tr = await importar(`ferramentas/conteudo/${lingua}/${nome}`)
      assert.deepEqual(Object.keys(tr).sort(), Object.keys(pt).sort(), `conteudo/${lingua}/${nome}: ferramentas diferentes`)
      for (const [slug, c] of Object.entries(pt)) {
        const x = tr[slug]
        for (const campo of ['sobre', 'passos', 'perguntas']) assert.equal(x[campo]?.length, c[campo].length, `${lingua} ${slug}: ${campo} com tamanho diferente`)
        assert.deepEqual(x.relacionadas, c.relacionadas, `${lingua} ${slug}: relacionadas diferentes`)
        // Formatos: a mesma lista (só o texto em volta, como "(imagem da assinatura)", muda de língua).
        const tamanhos = (fm) => (fm ? { entrada: fm.entrada?.length ?? null, saida: fm.saida?.length ?? null } : null)
        assert.deepEqual(tamanhos(x.formatos), tamanhos(c.formatos), `${lingua} ${slug}: formatos diferentes`)
        assert.ok(x.palavraChave, `${lingua} ${slug}: sem palavraChave`)
        for (const p of x.sobre) assert.ok(p.trim().split(/\s+/).length >= 20 && p.trim().split(/\s+/).length <= 120, `${lingua} ${slug}: parágrafo fora do tamanho`)
        for (const { p } of x.perguntas) assert.ok(/\?$/.test(p), `${lingua} ${slug}: "${p}" não é pergunta`)
        // Como em português: a busca principal aparece no título ou na descrição traduzidos.
        const f = catalogoEm[lingua].ferramentas[slug]
        if (f) assert.ok(normalizar(`${f.titulo} ${f.descricao}`).includes(normalizar(x.palavraChave)), `${lingua} ${slug}: "${x.palavraChave}" fora de "${f.titulo}" / "${f.descricao}"`)
      }
    }
  }
})

test('guias: título, descrição e artigo em cada língua', async () => {
  for (const lingua of OUTRAS) {
    const tr = await importar(`guias/traducoes/${lingua}.js`)
    for (const c of CATEGORIAS_GUIAS) assert.ok(tr.categorias[c.id], `${lingua}: categoria de guia ${c.id} sem tradução`)
    for (const g of GUIAS) {
      const x = tr.guias[g.slug]
      assert.ok(x?.titulo && x.descricao, `${lingua}: guia ${g.slug} sem título/descrição`)
      assert.ok(x.descricao.length <= 170, `${lingua}: guia ${g.slug} com descrição longa demais`)
      assert.ok(existsSync(pasta(`guias/artigos/${lingua}/${g.slug}.js`)), `falta guias/artigos/${lingua}/${g.slug}.js`)
      const pt = await importar(`guias/artigos/${g.slug}.js`)
      const art = await importar(`guias/artigos/${lingua}/${g.slug}.js`)
      assert.equal(art.secoes.length, pt.secoes.length, `${lingua}: guia ${g.slug} com número de seções diferente`)
    }
  }
})

test('documentação: en e es com as mesmas seções (mesmos ids) do português', () => {
  const ids = (lingua) => [...readFileSync(pasta(`paginas/documentacao/${lingua}.jsx`), 'utf8').matchAll(/^\s+id: '([^']+)'/gm)].map((m) => m[1])
  const pt = ids('pt')
  assert.ok(pt.length > 10)
  for (const lingua of OUTRAS) {
    assert.ok(existsSync(pasta(`paginas/documentacao/${lingua}.jsx`)), `falta paginas/documentacao/${lingua}.jsx`)
    assert.deepEqual(ids(lingua), pt, `documentação em ${lingua} com seções diferentes`)
  }
})

test('marcas {nome} iguais nas traduções do catálogo', async () => {
  for (const lingua of OUTRAS) {
    const tr = await importar(`ferramentas/traducoes/${lingua}.js`)
    for (const f of ferramentas) {
      const x = tr.ferramentas[f.slug]
      if (!x) continue
      for (const campo of ['nome', 'titulo', 'resumo', 'descricao']) assert.equal(marcas(x[campo]), marcas(f[campo]), `${lingua}: ${f.slug}.${campo}`)
    }
  }
})

test('textos prontos da API de download são reconhecidos pelo baixador (video/_baixar/api.js)', () => {
  const cliente = readFileSync(pasta('ferramentas/video/_baixar/api.js'), 'utf8')
  const conjunto = cliente.slice(cliente.indexOf('const TEXTOS_DA_API'), cliente.indexOf('export function textoDaApi'))
  const conhecidos = new Set([...conjunto.matchAll(/m\((['"])((?:(?!\1).)*)\1\)/g)].map((x) => x[2]))
  const raizApi = new URL('../api/_lib/', import.meta.url)
  const arquivos = ['fontes/tiktok.js', 'fontes/youtube.js', 'youtube-cliente.js', 'youtube-externo.js']
  // Texto em português que vai para a tela: título padrão, rótulo e detalhe dos formatos.
  const textos = arquivos.flatMap((a) =>
    [...readFileSync(new URL(a, raizApi), 'utf8').matchAll(/(?:detalhe|rotulo|titulo)\s*:[^\n]*/g)].flatMap((l) => [...l[0].matchAll(/"([A-ZÀ-Ú][^"]*[a-zà-ú]{3}[^"]*)"/g)].map((x) => x[1])),
  )
  const tecnico = /^(MP[34]|M4A|AAC|OGG|WebM)\b/ // "MP3 · 192 kbps", "MP4 · H.264": formato, sai como veio
  const reconhecido = (x) => conhecidos.has(x) || /^Até \d+p$/.test(x) || /^Vídeo de @\S+$/.test(x) || tecnico.test(x)
  assert.ok(textos.length >= 5, 'deveria achar os textos da API')
  assert.deepEqual(textos.filter((x) => !reconhecido(x)), [], 'texto novo na API: acrescente em TEXTOS_DA_API (video/_baixar/api.js)')
})
