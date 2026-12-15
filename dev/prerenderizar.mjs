// Pré-renderização: transforma o build (SPA) em um HTML estático por endereço,
// com título, descrição, canonical, Open Graph e JSON-LD próprios — o que os
// buscadores e as prévias de link (WhatsApp, X…) leem sem executar JavaScript.
// Também gera 404.html, sitemap.xml (com a data da última mudança real de
// cada página), robots.txt e, com anúncios ligados, ads.txt.
//
// Ordem (npm run build): vite build → vite build --ssr → este script.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(RAIZ, 'dist')
const SSR = join(RAIZ, 'dist-ssr')

const { renderizar, todasAsRotas, conferirCatalogo, produto } = await import(pathToFileURL(join(SSR, 'servidor.js')).href)
const { conferirVercel } = await import('./vercel-rotas.mjs')
const { VERIFICACAO } = await import('../src/seo/verificacao.js')
const { ANUNCIOS, anunciosLigados, idDoEditor } = await import('../src/anuncios/config.js')

const problemas = await conferirCatalogo()
const vercel = conferirVercel()
if (vercel) problemas.push(vercel)
if (problemas.length) {
  console.error('Catálogo com problemas:\n- ' + problemas.join('\n- '))
  process.exit(1)
}

const modelo = readFileSync(join(DIST, 'index.html'), 'utf8')
const manifesto = JSON.parse(readFileSync(join(DIST, '.vite', 'manifest.json'), 'utf8'))

const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** Arquivos JS que um módulo precisa (ele e os pedaços que importa), para <link rel="modulepreload">. */
function dependencias(chave, vistos = new Set()) {
  const item = manifesto[chave]
  if (!item || vistos.has(chave)) return []
  vistos.add(chave)
  return [item.file, ...(item.imports ?? []).flatMap((i) => dependencias(i, vistos))]
}
const entrada = Object.keys(manifesto).find((k) => manifesto[k].isEntry)
const jaCarregados = new Set(dependencias(entrada))

/** Só na página inicial: verificação dos painéis de busca e da conta do AdSense. */
const daInicial = [
  VERIFICACAO.google ? `<meta name="google-site-verification" content="${escapar(VERIFICACAO.google)}" />` : '',
  VERIFICACAO.bing ? `<meta name="msvalidate.01" content="${escapar(VERIFICACAO.bing)}" />` : '',
  anunciosLigados() ? `<meta name="google-adsense-account" content="${escapar(ANUNCIOS.cliente)}" />` : '',
]

function cabeca(meta, modulo, inicial = false) {
  const linhas = [
    `<title>${escapar(meta.titulo)}</title>`,
    `<meta name="description" content="${escapar(meta.descricao)}" />`,
    // Página fora do índice (404) não aponta canonical para lugar nenhum.
    meta.indexar ? `<link rel="canonical" href="${escapar(meta.url)}" />` : '',
    ...(inicial ? daInicial : []),
    // Um idioma por enquanto; com traduções, cada versão entra aqui (hreflang).
    meta.indexar ? `<link rel="alternate" hreflang="${produto.idioma}" href="${escapar(meta.url)}" />` : '',
    meta.indexar ? `<link rel="alternate" hreflang="x-default" href="${escapar(meta.url)}" />` : '',
    meta.indexar ? '' : '<meta name="robots" content="noindex" />',
    `<meta property="og:type" content="${meta.tipoOg ?? 'website'}" />`,
    `<meta property="og:locale" content="${produto.idioma.replace('-', '_')}" />`,
    `<meta property="og:site_name" content="${escapar(produto.nome)}" />`,
    `<meta property="og:title" content="${escapar(meta.titulo)}" />`,
    `<meta property="og:description" content="${escapar(meta.descricao)}" />`,
    `<meta property="og:url" content="${escapar(meta.url)}" />`,
    `<meta property="og:image" content="${produto.url}/og.png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
  if (modulo) {
    for (const arquivo of dependencias(`src/ferramentas/${modulo}.jsx`)) {
      if (!jaCarregados.has(arquivo)) linhas.push(`<link rel="modulepreload" crossorigin href="/${arquivo}" />`)
    }
  }
  for (const dado of [meta.jsonld].flat().filter(Boolean)) {
    // "<" escapado: um texto com "</script>" não pode fechar a tag.
    linhas.push(`<script type="application/ld+json">${JSON.stringify(dado).replace(/</g, '\\u003c')}</script>`)
  }
  return linhas.filter(Boolean).join('\n    ')
}

function gravar(arquivo, conteudo) {
  mkdirSync(dirname(arquivo), { recursive: true })
  writeFileSync(arquivo, conteudo)
}

/**
 * Data da última mudança real de cada página (lastmod do sitemap): o conteúdo
 * (título, descrição e o <main>) vira um resumo; se o resumo mudou desde o
 * último build, a data é a de hoje. Fica em dev/datas-das-paginas.json, que
 * deve ir no commit junto com a mudança (o build local atualiza o arquivo; na
 * Vercel, uma página mudada sem o arquivo atualizado ganha a data do deploy).
 */
const ARQUIVO_DATAS = join(RAIZ, 'dev', 'datas-das-paginas.json')
const hoje = new Date().toISOString().slice(0, 10)
const datas = {
  antes: existsSync(ARQUIVO_DATAS) ? JSON.parse(readFileSync(ARQUIVO_DATAS, 'utf8')) : {},
  agora: {},
  registrar(caminho, meta, html) {
    const principal = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html
    const resumo = createHash('sha256').update(`${meta.titulo}\n${meta.descricao}\n${principal}`).digest('hex').slice(0, 16)
    const anterior = this.antes[caminho]
    this.agora[caminho] = { resumo, data: anterior?.resumo === resumo ? anterior.data : hoje }
  },
}

const rotas = todasAsRotas()
for (const caminho of rotas) {
  const { html, meta, modulo } = await renderizar(caminho)
  const pagina = modelo.replace('<!--cabeca-->', cabeca(meta, modulo, caminho === '/')).replace('<!--app-->', html)
  datas.registrar(caminho, meta, html)
  // /pdf/merge → dist/pdf/merge.html (a Vercel serve sem a extensão: cleanUrls).
  gravar(caminho === '/' ? join(DIST, 'index.html') : join(DIST, `${caminho.slice(1)}.html`), pagina)
}

// 404: mesma casca, conteúdo "não encontrada", sem indexar.
{
  const { html, meta } = await renderizar('/404')
  gravar(join(DIST, '404.html'), modelo.replace('<!--cabeca-->', cabeca(meta)).replace('<!--app-->', html))
}

writeFileSync(ARQUIVO_DATAS, `${JSON.stringify(datas.agora, null, 1)}\n`)
gravar(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rotas.map((r) => `  <url><loc>${produto.url}${r === '/' ? '/' : r}</loc><lastmod>${datas.agora[r].data}</lastmod></url>`).join('\n')}
</urlset>
`,
)
// ads.txt: declara quem pode vender anúncios no site (só com anúncios ligados).
if (anunciosLigados()) gravar(join(DIST, 'ads.txt'), `google.com, ${idDoEditor()}, DIRECT, f08c47fec0942fa0\n`)
gravar(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${produto.url}/sitemap.xml\n`)

if (existsSync(SSR)) rmSync(SSR, { recursive: true, force: true })
console.log(`Pré-renderizadas ${rotas.length} páginas + 404, sitemap.xml e robots.txt.`)
