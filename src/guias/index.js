/**
 * Guias: a lista (lista.js) e o carregamento do texto de cada um, baixado só
 * na página dele. Na pré-renderização e antes da hidratação, `precarregarGuia`
 * resolve o artigo e `artigoDo` lê sem esperar; na navegação interna, a página
 * suspende até ele chegar.
 */
export * from './lista.js'

const artigos = import.meta.glob('./artigos/*.js')
const prontos = new Map()
const pendentes = new Map()

export const existeArtigo = (slug) => Boolean(artigos[`./artigos/${slug}.js`])

/** Carrega o texto de um guia (antes de renderizar no build e de hidratar). */
export function precarregarGuia(slug) {
  if (prontos.has(slug)) return Promise.resolve(prontos.get(slug))
  if (!pendentes.has(slug)) {
    const carregar = artigos[`./artigos/${slug}.js`]
    if (!carregar) return Promise.reject(new Error(`Guia sem artigo: ${slug}`))
    pendentes.set(
      slug,
      carregar()
        .then((m) => {
          prontos.set(slug, m.default)
          return m.default
        })
        .catch((erro) => {
          pendentes.delete(slug)
          throw erro
        }),
    )
  }
  return pendentes.get(slug)
}

/** Texto já carregado (undefined se ainda não chegou). */
export const artigoDo = (slug) => prontos.get(slug)
