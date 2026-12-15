# SEO e anúncios

Como o Fileosophy aparece na busca, o que fica pronto no código e o que
precisa ser feito fora dele (Search Console, Bing, AdSense).

## O que o código já entrega

Toda página é gerada em HTML no build (`dev/prerenderizar.mjs`), então o
buscador lê o conteúdo sem rodar JavaScript. Cada página tem:

- título e descrição próprios (catálogo, guias e `textos.js`), canonical,
  `hreflang`, Open Graph e Twitter Card;
- três versões: português na raiz, inglês em `/en/…` e espanhol em `/es/…`,
  cada uma com o próprio canonical, `<html lang>` e `og:locale`, e
  `hreflang` apontando para as outras duas (x-default = inglês);
- um único `<h1>`, e `<h2>`/`<h3>` no texto abaixo da ferramenta;
- dados estruturados (JSON-LD), sempre iguais ao que aparece na tela:
  - início: `Organization` + `WebSite`;
  - ferramenta: `BreadcrumbList` + `WebApplication` (grátis, sem notas
    inventadas) + `FAQPage` com as perguntas visíveis na página;
  - guia: `BreadcrumbList` + `Article` com as datas de publicação e de
    atualização;
- a 404 com `noindex` e sem canonical, e links úteis para continuar.

Arquivos gerados no build:

- `sitemap.xml`: todas as páginas indexáveis nas três línguas, cada uma com
  as versões alternativas (`xhtml:link`). O `lastmod` só muda quando o
  título, a descrição ou o conteúdo da página mudam. As datas ficam em
  `dev/datas-das-paginas.json`, que deve ser commitado junto com a mudança.
- `robots.txt`: libera tudo, menos `/api/`, e aponta para o sitemap.
- `ads.txt`: só existe com os anúncios ligados.

Endereços antigos e em português (`/pdf/unir`, `/sobre`, `/guias`…) fazem
redirecionamento permanente (308) para o endereço atual.

Quem chega sem prefixo de língua é levado (307, temporário) para a língua
do navegador ou a escolhida no seletor. Robôs de busca não mandam
`Accept-Language` e não são redirecionados: o Google vê as três versões e
escolhe pelo `hreflang`. O
`hipotetic.vercel.app` também redireciona para o domínio.

## Estratégia de palavras-chave

Cada ferramenta tem uma busca principal (`palavraChave`) e de 2 a 5 formas
reais de procurar a mesma coisa (`intencoes`), em
`src/ferramentas/conteudo/`. Elas cobrem quatro tipos de busca:

- **direta**: "comprimir pdf", "remover fundo de imagem";
- **facilidade**: "juntar pdf sem instalar nada", "cortar áudio no celular";
- **problema**: "pdf muito grande para enviar por e-mail", "vídeo não abre no
  celular";
- **formato**: "converter heic para jpg", "mp4 para mp3".

A palavra-chave precisa aparecer no título ou na descrição da página; o
`npm test` confere. Em inglês e espanhol vale o mesmo: a `palavraChave` de
`conteudo/en/` e `conteudo/es/` é a busca real naquela língua ("compress
pdf", "comprimir pdf"), não uma tradução palavra por palavra, e aparece no
título ou na descrição de `src/ferramentas/traducoes/<língua>.js`. As intenções orientam o texto, mas não são despejadas na
página.

Os guias (`/guides`) atendem às buscas de dúvida ("png ou jpg", "como
diminuir um pdf") e levam à ferramenta certa. Para criar um guia, veja
`src/guias/README.md`.

Para crescer:

1. Ferramenta nova: entrada no catálogo e conteúdo em
   `src/ferramentas/conteudo/<categoria>.js`. O build falha sem o conteúdo.
   Sitemap, rotas, JSON-LD e links relacionados saem sozinhos. As versões em
   inglês e espanhol (`src/ferramentas/traducoes/`, `conteudo/en/`,
   `conteudo/es/` e os textos da interface com `node dev/i18n.mjs`) entram
   junto: o `npm test` falha sem elas.
2. Guia novo: entrada em `src/guias/lista.js` e o texto em
   `src/guias/artigos/<slug>.js`, mais `artigos/en/`, `artigos/es/` e o
   título em `src/guias/traducoes/`. As ferramentas citadas passam a mostrar o
   guia em "Guias sobre o assunto".
3. Páginas por par de formatos (`/convert/png-to-jpg`) ainda **não** existem.
   Só valem a pena com texto próprio de cada par; decidir antes de criar.

## Google Search Console

1. Entre em <https://search.google.com/search-console> com a conta da LZdev.
2. **Adicionar propriedade → Domínio** → `fileosophy.lzdev.com.br`.
3. O Google mostra um registro TXT. No Cloudflare (zona `lzdev.com.br`) →
   DNS → Adicionar registro: tipo `TXT`, nome `fileosophy`, conteúdo = o
   valor mostrado. Volte e clique em **Verificar**. Pode levar alguns minutos.
   - Alternativa sem DNS: propriedade "Prefixo do URL" com o método "Tag
     HTML". Cole só o valor de `content` em `src/seo/verificacao.js`
     (`google`), rode o build e publique.
4. **Sitemaps** → enviar `https://fileosophy.lzdev.com.br/sitemap.xml`.
5. **Inspeção de URL** → teste a página inicial e algumas ferramentas, e peça
   a indexação das principais.
6. Acompanhe:
   - **Páginas** (indexação): páginas com erro ou "rastreada, mas não
     indexada";
   - **Desempenho**: cliques, impressões, CTR e posição por página. Use
     filtros de página (`/pdf/`, `/image/`…) para ver cada ferramenta ou
     categoria, e filtros de consulta para ver quais buscas trazem cada uma;
   - **Core Web Vitals** e **Melhorias** (breadcrumbs, perguntas frequentes).

## Bing Webmaster Tools

1. Entre em <https://www.bing.com/webmasters>.
2. O jeito mais curto: **Importar do Google Search Console**, que traz o site
   e o sitemap já verificados.
3. Sem importar: adicione o site, verifique por registro CNAME/TXT no
   Cloudflare ou pela meta tag (`bing` em `src/seo/verificacao.js`) e envie o
   sitemap.
4. Opcional: o IndexNow avisa o Bing na hora em que uma página muda. Ainda
   não está implementado.

## Monitorar cada ferramenta

- Search Console → Desempenho → filtro por página: impressões e cliques de
  cada ferramenta ao longo do tempo.
- Página com muitas impressões e CTR baixo: revisar o título e a descrição
  no catálogo.
- Página com cliques, mas posição baixa: revisar o conteúdo
  (`src/ferramentas/conteudo/`) e criar um guia sobre a dúvida.
- Vercel Analytics, se for ligado, mostra visitas por página. Ainda não está
  ativo; se for ligado, atualizar a página de privacidade.

## Anúncios (AdSense)

Hoje tudo está **desligado**: nenhum script de anúncio é carregado e o site
continua dizendo "sem anúncios". Toda a configuração fica em
`src/anuncios/config.js`.

### O que já está pronto

- Espaços reservados com altura fixa e o rótulo "Publicidade". Eles não
  empurram o conteúdo:
  - `ferramenta-fim`: abaixo do texto de cada ferramenta;
  - `guia-meio`: no meio de cada guia;
  - `guias-lista`: na lista de guias;
  - `ferramentas-lista`: em `/tools`.
- Nunca há anúncios:
  - dentro de um editor ou com um arquivo aberto;
  - nas páginas isoladas (IA, LibreOffice);
  - na 404.
  - Os editores só ganham anúncio abaixo do texto se `editores: true`.
- Aviso de consentimento (LGPD) com as opções "personalizados" e "não
  personalizados", em botões do mesmo peso. A escolha pode ser revista no
  rodapé ("Preferências de anúncios").
- Quando `ativo` for ligado, entram sozinhos:
  - a CSP com os domínios do Google;
  - o `ads.txt`;
  - a página `/advertising`;
  - as seções sobre anúncios na privacidade e nos cookies;
  - o texto "sem anúncios" sai do site.

### Para ligar

1. Crie a conta em <https://adsense.google.com> com o site
   `fileosophy.lzdev.com.br`. O AdSense exige páginas de privacidade e de
   contato, que já existem.
2. Copie o ID de editor (`ca-pub-` + 16 dígitos) para `cliente` e mude
   `ativo` para `true`. Isso já gera a meta `google-adsense-account` e o
   `ads.txt` que o AdSense pede na revisão do site.
3. Rode `node dev/vercel-rotas.mjs` para atualizar a CSP no `vercel.json`,
   depois `npm test` e `npm run build`. Publique e peça a revisão no AdSense.
4. Depois de aprovado, crie um bloco de anúncio "Display" responsivo para
   cada espaço e copie o ID do bloco para o `slot` correspondente em
   `espacos`. Espaço sem `slot` não aparece.
5. Consentimento:
   - `consentimento: 'proprio'` usa o aviso do site, adequado à LGPD para
     visitantes do Brasil;
   - para anúncios personalizados no Espaço Econômico Europeu, no Reino Unido
     e na Suíça, o Google exige uma CMP certificada pelo IAB TCF. Ative a
     mensagem de "Privacidade e mensagens" no AdSense e mude para
     `'google'`.
6. Não ligue o "Auto ads" do AdSense: ele colocaria anúncios dentro dos
   editores.
7. Para tirar anúncios de uma página ou categoria, use `semAnuncios`.

## Verificar depois de cada mudança

- `npm test`: catálogo, conteúdo, guias e links internos.
- `npm run build`: o build falha se faltar conteúdo, artigo ou módulo.
- `npm run test:paginas`: abre as páginas num navegador real.
- Lighthouse ou PageSpeed Insights (<https://pagespeed.web.dev>) em uma
  ferramenta comum, um editor e um guia.
- [Teste de pesquisa aprimorada](https://search.google.com/test/rich-results)
  numa ferramenta e num guia, para conferir o JSON-LD.
