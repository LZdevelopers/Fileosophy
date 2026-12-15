import { Fragment } from 'react'
import { t } from './index.js'

/**
 * Frase traduzida com elementos no meio (links, negrito, código). A frase
 * inteira é uma chave só, para a tradução poder mudar a ordem das palavras:
 *
 *   <Trad texto="Ficou com dúvida? {link}" link={<Link para="/docs">{t('Veja na documentação')}</Link>} />
 *
 * Marcas sem elemento correspondente ficam como texto ({n} etc. vão em `vars`).
 */
export function Trad({ texto, vars, ...elementos }) {
  const partes = t(texto, vars).split(/(\{\w+\})/)
  return partes.map((parte, i) => {
    const nome = /^\{(\w+)\}$/.exec(parte)?.[1]
    return <Fragment key={i}>{nome && nome in elementos ? elementos[nome] : parte}</Fragment>
  })
}
