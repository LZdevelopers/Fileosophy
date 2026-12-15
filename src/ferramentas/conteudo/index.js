/**
 * Conteúdo das páginas de ferramenta (ver README.md nesta pasta).
 *
 * Um arquivo por categoria, carregado sob demanda junto com a ferramenta:
 * na pré-renderização e antes da hidratação, `precarregarConteudo` resolve o
 * arquivo e `conteudoDa` lê sem esperar (HTML idêntico nos dois lados); na
 * navegação interna, `SobreFerramenta` suspende até ele chegar.
 *
 * Português na raiz desta pasta; inglês e espanhol em en/ e es/, com os mesmos
 * nomes de arquivo e as mesmas chaves.
 */
import { idioma } from '../../i18n/index.js'
import { IDIOMA_PADRAO } from '../../i18n/idiomas.js'
import { categoriaDa } from '../catalogo'

const arquivos = import.meta.glob(['./*.js', './*/*.js', '!./index.js'])

const prontos = new Map()
const pendentes = new Map()

/** Arquivo de conteúdo da ferramenta na língua da página: a categoria dela, ou "geral" (conversor). */
export function arquivoDoConteudo(ferramenta, lingua = idioma()) {
  const nome = categoriaDa(ferramenta)?.id ?? 'geral'
  // Sem a tradução, vale o português.
  return lingua !== IDIOMA_PADRAO && arquivos[`./${lingua}/${nome}.js`] ? `${lingua}/${nome}` : nome
}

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
