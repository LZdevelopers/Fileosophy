/**
 * Textos globais do site na língua da página. Cada língua tem um arquivo em
 * textos/ (pt.js é a referência; en.js e es.js têm a mesma forma). Quem lê
 * `textos.x` recebe o valor da língua atual no momento da leitura, então não
 * guarde esses valores em constantes no escopo do módulo.
 */
import { porIdioma } from './i18n/index.js'
import * as en from './textos/en.js'
import * as es from './textos/es.js'
import * as pt from './textos/pt.js'

const por = (nome) => porIdioma({ pt: pt[nome], en: en[nome] ?? pt[nome], es: es[nome] ?? pt[nome] })

export const produto = por('produto')
export const textos = por('textos')
export const inicio = por('inicio')
export const rodape = por('rodape')
export const paginas = por('paginas')
