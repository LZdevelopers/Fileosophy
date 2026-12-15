/**
 * Anúncios: configuração central. Hoje tudo DESLIGADO — o site funciona igual
 * sem nada aqui. Passo a passo para ligar em docs/seo-e-anuncios.md.
 *
 * Ligar é uma mudança de código revisada, não uma variável de ambiente: junto
 * com ela mudam a CSP do vercel.json (node dev/vercel-rotas.mjs), o ads.txt,
 * a página de publicidade e as seções sobre anúncios na privacidade e nos
 * cookies — tudo derivado daqui.
 *
 * Regras que valem sempre, qualquer que seja a configuração:
 *  - nunca dentro de um editor nem enquanto um arquivo está aberto;
 *  - nunca nas páginas isoladas (COOP/COEP: o isolamento bloqueia os iframes
 *    dos anúncios e a IA/LibreOffice dependem dele);
 *  - só depois da escolha da pessoa sobre anúncios personalizados;
 *  - espaço reservado com altura fixa (sem empurrar o conteúdo) e com o
 *    rótulo "Publicidade", sem imitar botões do site.
 */
export const ANUNCIOS = {
  // Interruptor geral.
  ativo: false,
  // ID de editor do AdSense, "ca-pub-" + 16 dígitos (AdSense → Conta →
  // Informações da conta). Vazio: nada é carregado. NÃO invente um valor.
  cliente: '',
  // Quem pergunta sobre anúncios personalizados:
  //  'proprio' — o aviso do site (LGPD, visitantes do Brasil);
  //  'google'  — a mensagem de consentimento do próprio AdSense (Privacidade e
  //              mensagens), certificada pelo IAB TCF: exigida pelo Google para
  //              anúncios personalizados no EEE, Reino Unido e Suíça.
  consentimento: 'proprio',
  // Espaços de anúncio usados nas páginas. slot = ID do bloco de anúncios
  // criado no AdSense ('' = o espaço não aparece). altura = espaço reservado.
  espacos: {
    'ferramenta-fim': { slot: '', altura: 280 },
    'guia-meio': { slot: '', altura: 280 },
    'guias-lista': { slot: '', altura: 250 },
    'ferramentas-lista': { slot: '', altura: 250 },
  },
  // Editores de tela cheia: anúncio no texto abaixo do editor (só aparece
  // antes de abrir um arquivo). Desligado: editor sem anúncio nenhum.
  editores: false,
  // Onde nunca mostrar, além das regras fixas acima: caminhos exatos
  // ('/pdf/sign') e categorias inteiras ('pdf').
  semAnuncios: { caminhos: [], categorias: [] },
}

const ID_CLIENTE = /^ca-pub-\d{16}$/

/** Anúncios ligados e com um ID de editor válido. */
export const anunciosLigados = () => ANUNCIOS.ativo && ID_CLIENTE.test(ANUNCIOS.cliente)

/** "pub-1234…" (o formato do ads.txt e da meta de verificação). */
export const idDoEditor = () => ANUNCIOS.cliente.replace(/^ca-/, '')

/** Domínios que a CSP precisa liberar quando os anúncios estão ligados (AdSense). */
export const CSP_ANUNCIOS = {
  'script-src': ['https://pagead2.googlesyndication.com', 'https://*.googlesyndication.com', 'https://*.adtrafficquality.google', 'https://fundingchoicesmessages.google.com'],
  'img-src': ['https://*.googlesyndication.com', 'https://*.doubleclick.net', 'https://*.google.com', 'https://*.gstatic.com', 'https://*.adtrafficquality.google'],
  'frame-src': ['https://*.googlesyndication.com', 'https://*.doubleclick.net', 'https://*.google.com', 'https://*.adtrafficquality.google', 'https://fundingchoicesmessages.google.com'],
  'connect-src': ['https://*.googlesyndication.com', 'https://*.doubleclick.net', 'https://*.google.com', 'https://*.adtrafficquality.google', 'https://fundingchoicesmessages.google.com'],
}
