/**
 * Texto da documentação por língua (pt.jsx, en.jsx, es.jsx), baixado só na
 * página /docs. Como nos guias: `precarregarDocumentacao` antes de renderizar
 * no build e de hidratar; na navegação interna a página suspende até chegar.
 * Sem a tradução, vale o português.
 */
import { idioma } from '../../i18n/index.js'
import { IDIOMA_PADRAO } from '../../i18n/idiomas.js'

const textos = import.meta.glob(['./*.jsx', '!./comum.jsx'])
const prontos = new Map()
const pendentes = new Map()

const arquivoDa = (lingua) => (textos[`./${lingua}.jsx`] ? `./${lingua}.jsx` : `./${IDIOMA_PADRAO}.jsx`)

export const existeDocumentacao = (lingua) => Boolean(textos[`./${lingua}.jsx`])

export function precarregarDocumentacao(lingua = idioma()) {
  const arquivo = arquivoDa(lingua)
  if (prontos.has(arquivo)) return Promise.resolve(prontos.get(arquivo))
  if (!pendentes.has(arquivo)) {
    pendentes.set(
      arquivo,
      textos[arquivo]()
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

/** As seções na língua da página (função que monta o JSX), ou undefined se ainda não chegou. */
export const secoesDaDocumentacao = (lingua = idioma()) => prontos.get(arquivoDa(lingua))
