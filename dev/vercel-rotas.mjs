// Endereços do site para a Vercel, gerados a partir do catálogo
// (src/ferramentas/catalogo.js):
//  - redirects: cada endereço antigo (em português, ferramentas renomeadas,
//    categorias) leva ao atual com 301; e quem chega sem língua no endereço
//    vai para a sua (cookie da escolha ou língua do navegador), com 307;
//  - cabeçalhos das páginas isoladas (COOP/COEP) e das que usam o LibreOffice
//    no navegador (CSP com o zetaoffice), nas três línguas.
//
// Uso: node dev/vercel-rotas.mjs           (reescreve o vercel.json)
//      node dev/vercel-rotas.mjs --conferir (só confere; sai com erro se estiver desatualizado)
//
// O vite.config.js usa as mesmas listas no `npm run dev` e no `npm run preview`
// (os redirecionamentos também valem localmente) e a pré-renderização confere
// o vercel.json: um endereço novo sem redirecionamento quebra o build.

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { APELIDOS, caminhoDa, ferramentas } from '../src/ferramentas/catalogo.js'
import { produto } from '../src/textos.js'
import { CSP_ANUNCIOS, anunciosLigados } from '../src/anuncios/config.js'
import { COOKIE_IDIOMA, IDIOMAS, IDIOMA_RESERVA, caminhoNoIdioma } from '../src/i18n/idiomas.js'

const VERCEL = fileURLToPath(new URL('../vercel.json', import.meta.url))
/** Endereço de antes do domínio próprio; redireciona para produto.url. */
const HOST_ANTIGO = 'hipotetic.vercel.app'

/** [{ de: '/pdf/unir', para: '/pdf/merge' }, …] */
export const redirecionamentos = () => Object.entries(APELIDOS).map(([de, para]) => ({ de: `/${de}`, para: `/${para}` }))

/** Páginas com isolamento entre origens (IA com várias threads, LibreOffice), nas três línguas. */
export const paginasIsoladas = () => IDIOMAS.flatMap((i) => ferramentas.filter((f) => f.isolada).map((f) => caminhoNoIdioma(caminhoDa(f), i.codigo)))

/** Páginas que carregam o LibreOffice do navegador (CSP liberada para o zetaoffice). */
export const paginasLibreOffice = () => ferramentas.filter((f) => f.libreoffice).map(caminhoDa)

/**
 * CSP das páginas comuns com (ou sem) os domínios do AdSense, conforme
 * anuncios/config.js. As páginas com LibreOffice e as isoladas nunca têm anúncio.
 */
function cspComAnuncios(csp, ligar) {
  return csp
    .split(';')
    .map((diretiva) => {
      const [nome, ...valores] = diretiva.trim().split(/\s+/)
      const extras = CSP_ANUNCIOS[nome]
      if (!extras) return diretiva.trim()
      const sem = valores.filter((v) => !extras.includes(v))
      return [nome, ...sem, ...(ligar ? extras : [])].join(' ')
    })
    .filter(Boolean)
    .join('; ')
}

const lista = (caminhos) => caminhos.map((c) => c.slice(1)).join('|')

// Prefixo opcional de língua nas regras de cabeçalho: "(?:en/|es/)?".
const PREFIXO = `(?:${IDIOMAS.filter((i) => i.prefixo).map((i) => `${i.prefixo.slice(1)}/`).join('|')})?`
const comLingua = (caminhos) => `${PREFIXO}(?:${lista(caminhos)})`

/**
 * Língua automática para quem chega num endereço sem língua (/, /pdf/merge):
 *  1. a escolha feita no seletor (cookie), se houver;
 *  2. senão, a língua do navegador (Accept-Language): espanhol → /es; outra
 *     que não seja português → /en (o inglês serve a quem o site não atende).
 * Sem Accept-Language (robôs de busca) ou com o português, fica onde está: o
 * Google vê as três versões. 307: não é permanente, depende de quem pede.
 */
export function redirecionamentosDeLingua() {
  const outras = IDIOMAS.filter((i) => i.prefixo)
  const pastas = outras.map((i) => i.prefixo.slice(1))
  // Páginas sem língua: nem /en/…, /es/…, /api/…, /assets/…, nem arquivos (com ponto).
  const pagina = `/:caminho((?!(?:${pastas.join('|')})(?:/|$)|api/|assets/)[^.]*)`
  const para = (i, raiz) => (raiz ? i.prefixo : `${i.prefixo}/:caminho`)
  const regras = []
  for (const raiz of [true, false]) {
    const source = raiz ? '/' : pagina
    for (const i of outras) regras.push({ source, has: [{ type: 'cookie', key: COOKIE_IDIOMA, value: i.codigo }], destination: para(i, raiz), permanent: false })
  }
  // Primeira língua do Accept-Language (ex.: "es-419,es;q=0.9"), ancorada no começo.
  const lingua = (codigo) => `[${codigo[0]}${codigo[0].toUpperCase()}][${codigo[1]}${codigo[1].toUpperCase()}](?:[-_,;].*)?`
  const deQuem = (i) =>
    i.codigo === IDIOMA_RESERVA
      ? // Qualquer língua que o site não tem (e o próprio inglês).
        `^${IDIOMAS.filter((x) => x.codigo !== IDIOMA_RESERVA).map((x) => `(?!${lingua(x.codigo)}$)`).join('')}[a-zA-Z].*`
      : `^${lingua(i.codigo)}`
  for (const raiz of [true, false]) {
    const source = raiz ? '/' : pagina
    for (const i of outras) {
      regras.push({ source, missing: [{ type: 'cookie', key: COOKIE_IDIOMA }], has: [{ type: 'header', key: 'accept-language', value: deQuem(i) }], destination: para(i, raiz), permanent: false })
    }
  }
  return regras
}

/** O vercel.json com os redirecionamentos e as regras de cabeçalho em dia. */
export function vercelAtualizado(config) {
  const novo = structuredClone(config)
  novo.redirects = [
    // O endereço antigo da Vercel leva ao domínio oficial, no mesmo caminho.
    { source: '/:caminho*', has: [{ type: 'host', value: HOST_ANTIGO }], destination: `${produto.url}/:caminho*`, permanent: true },
    ...redirecionamentos().map(({ de, para }) => ({ source: de, destination: para, permanent: true })),
    ...redirecionamentosDeLingua(),
  ]
  const temCabecalho = (regra, chave) => regra.headers.some((h) => h.key === chave)
  const csp = (regra) => regra.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? ''
  // Regras que dependem da lista de páginas (identificadas pelo conteúdo):
  const isoladas = ferramentas.filter((f) => f.isolada).map(caminhoDa)
  const isolamento = { source: `/(${comLingua(isoladas)})`, headers: [{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin' }, { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' }] }
  const comOffice = comLingua(paginasLibreOffice())
  const cabecalhos = []
  let isolamentoPosto = false
  for (const regra of novo.headers) {
    if (temCabecalho(regra, 'Cross-Origin-Opener-Policy')) {
      if (!isolamentoPosto) cabecalhos.push(isolamento)
      isolamentoPosto = true
      continue
    }
    if (csp(regra).includes('zetaoffice')) regra.source = `/(${comOffice})`
    else if (csp(regra)) {
      regra.source = `/((?!${comOffice}).*)`
      const h = regra.headers.find((x) => x.key === 'Content-Security-Policy')
      h.value = cspComAnuncios(h.value, anunciosLigados())
    }
    cabecalhos.push(regra)
  }
  if (!isolamentoPosto) throw new Error('vercel.json sem a regra de isolamento (Cross-Origin-Opener-Policy)')
  novo.headers = cabecalhos
  return novo
}

const texto = (config) => `${JSON.stringify(config, null, 2)}\n`

/**
 * null se o vercel.json está em dia; senão, a explicação. Compara o conteúdo,
 * não o texto: no build da Vercel o arquivo chega reescrito numa linha só.
 */
export function conferirVercel() {
  const atual = JSON.parse(readFileSync(VERCEL, 'utf8'))
  return JSON.stringify(atual) === JSON.stringify(vercelAtualizado(atual)) ? null : 'vercel.json desatualizado em relação ao catálogo: rode "node dev/vercel-rotas.mjs"'
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--conferir')) {
    const erro = conferirVercel()
    if (erro) {
      console.error(erro)
      process.exit(1)
    }
    console.log('vercel.json em dia.')
  } else {
    const config = JSON.parse(readFileSync(VERCEL, 'utf8'))
    writeFileSync(VERCEL, texto(vercelAtualizado(config)))
    console.log(`vercel.json: ${redirecionamentos().length} redirecionamentos de endereços antigos, ${redirecionamentosDeLingua().length} de língua, ${paginasIsoladas().length} páginas isoladas (nas ${IDIOMAS.length} línguas).`)
  }
}
