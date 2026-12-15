/**
 * Verificação de propriedade nos painéis de busca, por meta tag na página
 * inicial. Passo a passo em docs/seo-e-anuncios.md.
 *
 * O jeito recomendado é outro: verificar o DOMÍNIO pelo DNS (registro TXT no
 * Cloudflare), que vale para o site inteiro e não depende do código. Use estes
 * campos só se escolher o método "Tag HTML". Cole apenas o valor do atributo
 * content que o painel mostrar — nunca invente um.
 */
export const VERIFICACAO = {
  // Google Search Console → Adicionar propriedade → Prefixo do URL → Tag HTML:
  // <meta name="google-site-verification" content="ESTE_VALOR" />
  google: '',
  // Bing Webmaster Tools → Adicionar site → Meta tag HTML:
  // <meta name="msvalidate.01" content="ESTE_VALOR" />
  // (ou importe o site direto do Search Console, sem tag nenhuma)
  bing: '',
}
