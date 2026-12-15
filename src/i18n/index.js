/**
 * Tradução da interface (ver README.md nesta pasta).
 *
 * O texto em português fica no código e é a própria chave:
 *
 *   t('Escolher arquivos')                     → "Choose files" em /en
 *   t('{n} de {total} prontos', { n, total })  → variáveis entre chaves
 *   tn(n, '1 arquivo', '{n} arquivos')         → singular/plural
 *
 * Os dicionários (en/, es/) são carregados por carregar.js antes de desenhar
 * a página. Português não carrega nada.
 *
 * A língua é uma só por documento: vem do endereço, e trocar de língua
 * recarrega a página. Na pré-renderização, o build troca a língua antes de
 * cada página (`definirIdioma`). Por isso, NADA traduzido pode ser calculado
 * no escopo do módulo (fora de funções e componentes): ficaria na língua da
 * primeira página gerada.
 *
 * Sem DOM e sem Vite: os testes e scripts em Node também importam.
 */
import { IDIOMAS, IDIOMA_PADRAO, caminhoNoIdioma, idiomaDoCaminho, infoIdioma } from './idiomas.js'

let atual = typeof location === 'undefined' ? IDIOMA_PADRAO : idiomaDoCaminho(location.pathname)

/** Língua da página: 'pt' | 'en' | 'es'. */
export const idioma = () => atual
/** Tag BCP 47 da língua da página (Intl, <html lang>). */
export const tagIdioma = () => infoIdioma(atual).tag

/** Só a pré-renderização (e os testes) trocam a língua no meio do caminho. */
export function definirIdioma(codigo) {
  atual = codigo
}

// Dicionários já carregados: { en: { 'texto em português': 'English text' } }.
const dicionarios = {}
const avisados = new Set()

/** Junta um pedaço de dicionário (carregar.js chama). */
export function registrarDicionario(codigo, entradas) {
  dicionarios[codigo] = Object.assign(dicionarios[codigo] ?? {}, entradas)
}

const preencher = (texto, vars) => (vars ? texto.replace(/\{(\w+)\}/g, (marca, nome) => (nome in vars ? String(vars[nome]) : marca)) : texto)

/** Separa o contexto do texto numa chave ("peso::Normal"): ver tc(). */
const CONTEXTO = '::'
const semContexto = (texto) => {
  const i = typeof texto === 'string' ? texto.indexOf(CONTEXTO) : -1
  return i < 0 ? texto : texto.slice(i + CONTEXTO.length)
}

/** Traduz um texto da interface para a língua da página. */
export function t(texto, vars) {
  if (atual === IDIOMA_PADRAO) return preencher(semContexto(texto), vars)
  const traduzido = dicionarios[atual]?.[texto]
  if (traduzido == null) {
    // Faltou tradução: mostra o português (melhor que um buraco) e avisa no console de desenvolvimento.
    if (!avisados.has(texto) && typeof process === 'undefined' && import.meta.env?.DEV) {
      avisados.add(texto)
      console.warn(`[i18n] sem tradução (${atual}):`, texto)
    }
    return preencher(semContexto(texto), vars)
  }
  return preencher(traduzido, vars)
}

/**
 * Marca um texto para o dicionário sem traduzir agora (listas de opções no
 * escopo do módulo, mensagens dos workers). Quem desenha traduz: t(opcao.rotulo).
 *
 *   const NIVEIS = [{ id: 'leve', rotulo: m('Leve') }]   …   {t(nivel.rotulo)}
 */
export const m = (texto) => texto

/**
 * Mesmo texto em português, sentidos diferentes nas outras línguas: o contexto
 * entra na chave do dicionário ("espaçamento::Simples" → "Single";
 * "fonte::Simples" → "Simple"). Em português mostra só o texto.
 *   tc('peso', 'Normal')                       traduz agora
 *   mc('peso', 'Normal')                       marca (lista no escopo do módulo); quem desenha: t(x)
 *   tnc('planilha', n, '1 linha', '{n} linhas') plural com contexto
 */
export const tc = (contexto, texto, vars) => t(mc(contexto, texto), vars)
export const mc = (contexto, texto) => `${contexto}${CONTEXTO}${texto}`
export const tnc = (contexto, n, singular, plural, vars) => tc(contexto, n === 1 ? singular : plural, { n, ...vars })

/** Singular ou plural (as três línguas usam a mesma regra: 1 é singular). */
export const tn = (n, singular, plural, vars) => t(n === 1 ? singular : plural, { n, ...vars })

/**
 * Objeto com uma versão por língua (textos do site): quem lê `textos.x`
 * recebe o valor da língua da página no momento da leitura.
 *
 *   export const textos = porIdioma({ pt: textosPt, en: textosEn, es: textosEs })
 */
export function porIdioma(versoes) {
  const daVez = () => versoes[atual] ?? versoes[IDIOMA_PADRAO]
  return new Proxy(versoes[IDIOMA_PADRAO], {
    get: (_, chave) => daVez()[chave],
    has: (_, chave) => chave in daVez(),
    ownKeys: () => Reflect.ownKeys(daVez()),
    getOwnPropertyDescriptor: (_, chave) => {
      const d = Reflect.getOwnPropertyDescriptor(daVez(), chave)
      return d ? { ...d, configurable: true } : undefined
    },
  })
}

/**
 * Item com campos traduzidos (ferramenta, categoria, guia): `item.nome` lê a
 * tradução da língua da página, se houver; o resto vem do original. O mesmo
 * objeto serve às três línguas (comparações e Map continuam valendo).
 *
 *   traduzido(ferramenta, (codigo) => TRADUCOES[codigo]?.ferramentas[ferramenta.slug], ['nome', 'titulo'])
 *
 * Só os `campos` listados são traduzidos.
 */
export function traduzido(original, traducaoDe, campos) {
  const traduziveis = new Set(campos)
  return new Proxy(original, {
    get(alvo, chave, receptor) {
      if (atual !== IDIOMA_PADRAO && traduziveis.has(chave)) {
        const tr = traducaoDe(atual)
        if (tr && tr[chave] != null) return tr[chave]
      }
      return Reflect.get(alvo, chave, receptor)
    },
  })
}

const temPrefixo = (caminho) => IDIOMAS.some((i) => i.prefixo && (caminho === i.prefixo || caminho.startsWith(`${i.prefixo}/`)))

/**
 * Endereço interno na língua da página: "/pdf/merge" → "/en/pdf/merge" em
 * inglês. Endereço que já tem língua, /api e arquivos (/og.png) ficam como estão.
 */
export function naLingua(caminho) {
  if (typeof caminho !== 'string' || !caminho.startsWith('/') || caminho.startsWith('//')) return caminho
  const corte = caminho.search(/[?#]/)
  const so = corte < 0 ? caminho : caminho.slice(0, corte)
  const resto = corte < 0 ? '' : caminho.slice(corte)
  if (temPrefixo(so) || so.startsWith('/api/') || /\.[a-z0-9]+$/i.test(so)) return caminho
  return caminhoNoIdioma(so, atual) + resto
}
