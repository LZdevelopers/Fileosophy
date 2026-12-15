/**
 * Conteúdo das páginas de ferramenta (ver README.md nesta pasta).
 *
 * Um arquivo por categoria, carregado sob demanda junto com a ferramenta:
 * na pré-renderização e antes da hidratação, `precarregarConteudo` resolve o
 * arquivo e `conteudoDa` lê sem esperar (HTML idêntico nos dois lados); na
 * navegação interna, `SobreFerramenta` suspende até ele chegar.
 */
import { categoriaDa } from '../catalogo'

const arquivos = import.meta.glob(['./*.js', '!./index.js'])

const prontos = new Map()
const pendentes = new Map()

/** Arquivo de conteúdo da ferramenta: a categoria dela, ou "geral" (conversor). */
export const arquivoDoConteudo = (ferramenta) => categoriaDa(ferramenta)?.id ?? 'geral'

export function precarregarConteudo(ferramenta) {
  const nome = arquivoDoConteudo(ferramenta)
  if (prontos.has(nome)) return Promise.resolve(prontos.get(nome))
  if (!pendentes.has(nome)) {
    const carregar = arquivos[`./${nome}.js`]
    if (!carregar) return Promise.resolve(null)
    pendentes.set(
      nome,
      carregar()
        .then((m) => {
          prontos.set(nome, m.default)
          return m.default
        })
        .catch((erro) => {
          pendentes.delete(nome)
          throw erro
        }),
    )
  }
  return pendentes.get(nome)
}

/** Conteúdo já carregado da ferramenta (undefined se ainda não chegou; null se não existe). */
export function conteudoDa(ferramenta) {
  const nome = arquivoDoConteudo(ferramenta)
  if (!prontos.has(nome)) return arquivos[`./${nome}.js`] ? undefined : null
  return prontos.get(nome)?.[ferramenta.slug] ?? null
}
