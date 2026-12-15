/**
 * Línguas do site e endereços de cada uma (sem DOM e sem Vite: os testes e os
 * scripts em Node também usam).
 *
 * Português fica na raiz (/pdf/merge); inglês e espanhol têm a própria pasta
 * (/en/pdf/merge, /es/pdf/merge), como no GlobalTime. Os caminhos depois do
 * prefixo são os mesmos nas três línguas.
 *
 * Escolha automática (ver dev/vercel-rotas.mjs): quem chega num endereço sem
 * prefixo vai para a língua do navegador; navegador em outra língua (francês,
 * japonês…) vai para o inglês. A escolha feita no seletor fica no cookie
 * `idioma` e vale nas próximas visitas. Robôs de busca (sem Accept-Language)
 * ficam onde pediram: o Google vê as três versões.
 */

export const IDIOMA_PADRAO = 'pt'
/** Para quem usa uma língua que o site não tem. Também é o x-default do Google. */
export const IDIOMA_RESERVA = 'en'
export const COOKIE_IDIOMA = 'idioma'

/**
 *   codigo   identificador interno e do cookie
 *   tag      BCP 47: <html lang>, hreflang, Intl (datas e números)
 *   og       og:locale
 *   prefixo  pasta nos endereços ("" = raiz)
 *   nome     como aparece no seletor (na própria língua)
 */
export const IDIOMAS = Object.freeze([
  { codigo: 'pt', tag: 'pt-BR', og: 'pt_BR', prefixo: '', nome: 'Português' },
  { codigo: 'en', tag: 'en', og: 'en_US', prefixo: '/en', nome: 'English' },
  { codigo: 'es', tag: 'es', og: 'es_LA', prefixo: '/es', nome: 'Español' },
])

export const CODIGOS = IDIOMAS.map((i) => i.codigo)

export const infoIdioma = (codigo) => IDIOMAS.find((i) => i.codigo === codigo) ?? IDIOMAS[0]

/** "pt-BR", "es-419", "en_GB" → 'pt' | 'es' | 'en'; língua que o site não tem → null. */
export function idiomaDaTag(tag) {
  const base = String(tag ?? '').trim().toLowerCase().split(/[-_]/)[0]
  return CODIGOS.includes(base) ? base : null
}

/** Primeira língua do site na lista de preferências do navegador; senão, o inglês. */
export function escolherIdioma(preferencias) {
  for (const tag of preferencias ?? []) {
    const codigo = idiomaDaTag(tag)
    if (codigo) return codigo
  }
  return IDIOMA_RESERVA
}

/** Língua indicada pelo endereço ("/en/pdf/merge" → 'en'; sem prefixo → 'pt'). */
export function idiomaDoCaminho(caminho) {
  const segmento = String(caminho || '/').split(/[?#]/)[0].split('/')[1]?.toLowerCase() ?? ''
  return IDIOMAS.find((i) => i.prefixo && i.prefixo.slice(1) === segmento)?.codigo ?? IDIOMA_PADRAO
}

/** Caminho sem o prefixo da língua ("/en/pdf/merge" → "/pdf/merge"; "/en" → "/"). */
export function caminhoSemIdioma(caminho) {
  const { prefixo } = infoIdioma(idiomaDoCaminho(caminho))
  if (!prefixo) return caminho || '/'
  return caminho.slice(prefixo.length) || '/'
}

/** O mesmo endereço em outra língua ("/pdf/merge", 'es' → "/es/pdf/merge"; "/" → "/es"). */
export function caminhoNoIdioma(caminho, codigo) {
  const base = caminhoSemIdioma(caminho)
  const { prefixo } = infoIdioma(codigo)
  if (!prefixo) return base
  return base === '/' ? prefixo : `${prefixo}${base}`
}
