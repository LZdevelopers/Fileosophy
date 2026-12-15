/**
 * Guias: a lista (lista.js) e o carregamento do texto de cada um, baixado só
 * na página dele. Na pré-renderização e antes da hidratação, `precarregarGuia`
 * resolve o artigo e `artigoDo` lê sem esperar; na navegação interna, a página
 * suspende até ele chegar.
 *
 * Português em artigos/; inglês e espanhol em artigos/en/ e artigos/es/, com o
 * mesmo nome de arquivo. Sem a tradução, vale o português.
 */
import { idioma } from '../i18n/index.js'
import { IDIOMA_PADRAO } from '../i18n/idiomas.js'

export * from './lista.js'

const artigos = import.meta.glob(['./artigos/*.js', './artigos/*/*.js'])
const prontos = new Map()
const pendentes = new Map()

/** Arquivo do artigo na língua (o português, se a tradução ainda não existe). */
function arquivoDoArtigo(slug, lingua) {
  const traduzido = `./artigos/${lingua}/${slug}.js`
  return lingua !== IDIOMA_PADRAO && artigos[traduzido] ? traduzido : `./artigos/${slug}.js`
}

export const existeArtigo = (slug, lingua = IDIOMA_PADRAO) => Boolean(artigos[lingua === IDIOMA_PADRAO ? `./artigos/${slug}.js` : `./artigos/${lingua}/${slug}.js`])

/** Carrega o texto de um guia na língua da página (antes de renderizar no build e de hidratar). */
export function precarregarGuia(slug, lingua = idioma()) {
  const arquivo = arquivoDoArtigo(slug, lingua)
  if (prontos.has(arquivo)) return Promise.resolve(prontos.get(arquivo))
  if (!pendentes.has(arquivo)) {
    const carregar = artigos[arquivo]
    if (!carregar) return Promise.reject(new Error(`Guia sem artigo: ${slug}`))
    pendentes.set(
      arquivo,
      carregar()
        .then((m) => {
          prontos.set(arquivo, m.default)
          return m.default
        })
        .catch((erro) => {
          pendentes.delete(arquivo)
          throw erro
        }),
    )
  }
  return pendentes.get(arquivo)
}

/** Texto já carregado na língua da página (undefined se ainda não chegou). */
export const artigoDo = (slug, lingua = idioma()) => prontos.get(arquivoDoArtigo(slug, lingua))
