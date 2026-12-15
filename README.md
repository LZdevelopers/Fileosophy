<div align="center">

<img src="public/logos/logo-readme.png" alt="Fileosophy" width="320" />

**Tudo o que você faz com arquivos, num só lugar.**
Converter, editar, comprimir e baixar vídeo, áudio, imagens, PDF, documentos e
compactados — no navegador, gratuito, sem anúncios e sem cadastro.

[fileosophy.lzdev.com.br](https://fileosophy.lzdev.com.br)

</div>

---

## Sumário

- [Visão geral](#visão-geral)
- [Ferramentas](#ferramentas)
- [Conversor](#conversor)
- [Download por link](#download-por-link)
- [Documentos do Office](#documentos-do-office)
- [Identidade visual](#identidade-visual)
- [Como executar localmente](#como-executar-localmente)
- [Testes](#testes)
- [Publicação na Vercel](#publicação-na-vercel)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Rotas e cabeçalhos](#rotas-e-cabeçalhos)
- [Línguas](#línguas)
- [SEO, guias e anúncios](#seo-guias-e-anúncios)
- [Segurança e privacidade](#segurança-e-privacidade)
- [Limitações conhecidas](#limitações-conhecidas)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Autores](#autores)

## Visão geral

O Fileosophy (antes "hipotetic", nome provisório) é a plataforma de
ferramentas de arquivo da LZdev. É um site React pré-renderizado, publicado na
Vercel com algumas funções Node em `api/`. Não há contas nem banco de dados.

Princípios:

- **O arquivo não sai do aparelho:** quase tudo roda no navegador do usuário
  (WebAssembly, WebCodecs, Web Workers, Web Audio). Não há custo de servidor
  por arquivo nem o limite de 4,5 MB das funções. Só o download por link usa
  servidor, e a página avisa.
- **Uma ferramenta só entra quando funciona:** não existe "em breve". O
  catálogo (`src/ferramentas/catalogo.js`) é a fonte única: menu, busca,
  página inicial, SEO, sitemap, pré-renderização e redirecionamentos saem
  dele. A contagem de ferramentas do site é o tamanho do catálogo.
- **A ferramenta primeiro:** a ferramenta fica no topo e já funciona. Abaixo
  dela vem o texto para quem chega pela busca (para que serve, como usar,
  formatos, perguntas). Nos editores, com um arquivo aberto, a página mostra
  só o editor e o texto some (`useEmEdicao`).
- **Poucas páginas que fazem muito:** um editor por tipo de arquivo; as
  ferramentas avulsas do menu (ex.: `/video/trim`) abrem o editor já na
  função certa, com título, descrição e endereço próprios.
- **Privacidade:** sem rastreadores e sem cadastro. Preferências, rascunhos e
  projetos ficam no navegador (`localStorage` e IndexedDB).

## Ferramentas

71 páginas, com **endereços em inglês** (pensando nas traduções). Cada entrada
do catálogo tem um `slug` interno em português (estável: projetos e dados
salvos usam ele) e uma `rota` pública; os endereços antigos em português viram
redirecionamentos 301.

| Categoria | Páginas | Motor |
|---|---|---|
| Conversor | `/convert` — uma página para qualquer arquivo (ver abaixo) | todos os motores |
| Vídeo (13) | baixar · comprimir · **editor** (vários clipes, aparar/dividir, recorte, velocidade, girar, cores, fades, texto, imagem e vídeo por cima, desfoque, fundo verde, música) · cortar · recortar · girar · velocidade · texto · música · filtros · desfocar parte · fundo verde · juntar e dividir | Mediabunny (WebCodecs) + ffmpeg.wasm |
| Áudio (13) | baixar música (MP3) · **editor** multipista · cortar · velocidade e tom · volume · efeitos de voz · equalizador · efeitos · BPM · gravador de voz · limpar e melhorar voz · juntar e dividir · tags e capa | Web Audio + MediaRecorder + ffmpeg.wasm |
| Imagens (15) | comprimir · **editor** · recortar · redimensionar · girar · filtros · escrever · remover fundo · apagar objeto · desfocar fundo · pixelar · metadados · favicon · miniatura · paleta de cores | Workers + OffscreenCanvas + jSquash; IA com ONNX Runtime Web |
| PDF (15) | **editor** (texto rico, imagens, grupos) · unir · dividir · organizar · assinar · numerar · marca d'água · preencher formulário · comprimir · OCR · senha · comparar · assinatura digital (certificado A1) · extrair imagens · metadados | pdf-lib, pdf.js, qpdf-wasm, tesseract.js |
| Documentos (5) | **editor** (DOCX, ODT, XLSX, PPTX…) · visualizar · contar palavras · metadados · Markdown para HTML | LibreOffice no navegador (ZetaOffice) |
| Compactados (2) | compactar (ZIP/7Z/TAR/TAR.GZ, senha AES-256) · extrair (ZIP/RAR/7Z/TAR/GZ…) | 7-Zip em WebAssembly |
| Utilitários (7) | QR Code · hash · identificar arquivo · comparar arquivos · calculadora de tamanho · editor de texto · Base64 | navegador |

Não há páginas de categoria: `/tools` mostra tudo (abas e busca) e
`/tools#audio` abre na categoria; no topo, as categorias só abrem o menu.

Depois de mudar rotas no catálogo, rode `node dev/vercel-rotas.mjs`: ele
reescreve os redirecionamentos e os cabeçalhos do `vercel.json`. O build e o
`npm test` falham se o `vercel.json` ficar desatualizado.

## Conversor

`/convert` funciona como o Convertio: a pessoa solta qualquer arquivo, o tipo
real é reconhecido pelos bytes e cada arquivo mostra só os formatos para os
quais pode virar (`src/motores/conversor.js`).

| Tipo | De → para | Motor |
|---|---|---|
| Imagem | JPG, PNG, WebP, AVIF, GIF, BMP, SVG, ICO → JPG, PNG, WebP, AVIF, PDF (GIF → MP4/WebM) | Workers + jSquash, pdf-lib |
| Vídeo | MP4, MOV, MKV, WebM, AVI… → MP4, WebM, MOV, MKV, GIF, MP3, M4A, WAV, FLAC, OGG, OPUS | Mediabunny + ffmpeg.wasm |
| Áudio | MP3, WAV, M4A, AAC, FLAC, OGG, OPUS… → os mesmos | ffmpeg.wasm |
| PDF | → JPG, PNG, WebP (várias páginas em ZIP), TXT, DOCX, ODT, PPTX, XLSX, SVG | pdf.js + LibreOffice no navegador |
| Documentos | DOCX, DOC, ODT, RTF, XLSX, ODS, PPTX, ODP, HTML, TXT, Markdown → PDF e formatos do Office | LibreOffice no navegador |
| Compactados | ZIP, RAR, 7Z, TAR, GZ… → ZIP, 7Z, TAR, TAR.GZ | 7-Zip em WebAssembly |

## Download por link

`/video/download` e `/audio/download` baixam do YouTube e do TikTok
(`api/youtube.js`, `api/tiktok.js`, `api/midia.js`). Os bytes passam pelas
funções da Vercel, então há um freio de duração (`YOUTUBE_MAX_MINUTOS`).

O YouTube bloqueia IPs de datacenter. Quando o nosso servidor é bloqueado, o
download passa por um serviço parceiro (RapidAPI, `api/youtube-externo.js`),
com a chave só no servidor (`RAPIDAPI_KEY`). Sem a chave, a página mostra o
player oficial e avisa. Cada download pode ser desligado sem mexer no código
(`YOUTUBE_DOWNLOAD=off`, `TIKTOK_DOWNLOAD=off`, `YOUTUBE_EXTERNO=off`).

## Documentos do Office

DOCX, ODT, XLSX, PPTX e afins abrem, são editados e convertidos **no
navegador**, com o LibreOffice compilado para WebAssembly (ZetaOffice +
zetajs, `src/motores/office/`). Da internet vem só o programa (~52 MB na
primeira vez, depois fica no cache); o documento não sai do aparelho. O
LibreOffice usa threads, então essas páginas têm isolamento entre origens
(COOP + COEP), declarado no catálogo (`isolada`, `libreoffice`).

Existe também uma conversão no servidor, hoje **desligada**: o LibreOffice
dentro de uma função da Vercel (`api/documentos/converter.js`). Ela só volta
com `VITE_DOCUMENTOS=1` e o pacote publicado (`servicos/libreoffice/pacote.json`;
`npm run empacotar:libreoffice` gera o pacote com Docker). Sem isso o build
segue normalmente, sem as ferramentas que dependem dela.

## Identidade visual

O visual segue os princípios do site da [LZdev](https://lzdev.com.br/), como
o [GlobalTime](https://global-time.lzdev.com.br/): monocromia, tipografia
**Plus Jakarta Sans** (títulos) + **Inter** (texto), cantos generosos, bordas
discretas e botões em pílula. A tinta quase preta (`#0b0b0d`) é a cor da marca
e o azul (`#1d5bd8`) é o acento funcional. Há tema escuro. Os tokens (cores,
fontes, raios) ficam no início de `src/estilos/app.css`.

**Nome:** Fileosophy, de *file* + *philosophy*. Identificadores internos
(chaves do navegador, banco IndexedDB) continuam com o nome antigo para não
perder o que já foi salvo. Os projetos compartilhados agora são `.fileosophy`;
os `.hipotetic` antigos continuam abrindo.

**Logo:** Atlas carregando um arquivo, em vez do mundo. Fica em
`public/logos/logo-atlas.svg` e entra no cabeçalho como máscara CSS, então
acompanha a cor do tema (`src/componentes/layout/Marca.jsx`).

**Favicon:** a logo é detalhada demais para 16 px, então o favicon é um
símbolo próprio: um arquivo apoiado no capitel de uma coluna grega, desenhado
na grade de 32 com coordenadas pares, para ficar nítido na aba.

`node dev/gerar-icones.mjs` gera todos os arquivos de marca em `public/`:

- `favicon.svg` e `favicon.ico` (16/32/48) — o arquivo sobre a coluna;
- `apple-touch-icon.png`, `icone-192.png`, `icone-512.png`;
- `og.png` — imagem de compartilhamento (1200×630) com a logo Atlas e o nome;
- `logos/logo-readme.png` — logo + nome sobre cartão branco, para o topo deste
  README ficar legível também no tema escuro do GitHub.

## Como executar localmente

Requisito: **Node.js 24 ou superior**.

```bash
git clone https://github.com/luizeh/hipotetic.git
cd hipotetic
npm install
npm run dev
```

Acesse `http://localhost:5173`. O `npm run dev` serve o site e as funções de
`/api`, com os mesmos redirecionamentos e cabeçalhos da Vercel (o
`vite.config.js` usa as listas de `dev/vercel-rotas.mjs`).

```bash
npm run build     # build de produção: dist/ com as páginas pré-renderizadas
npm run preview   # serve o build como a Vercel (URLs limpas, CSP, isolamento)
```

O build é Vite (cliente) + Vite SSR + `dev/prerenderizar.mjs`, que gera um
HTML estático por página com título, descrição, canonical, Open Graph e
JSON-LD, além do `sitemap.xml` e do `robots.txt`. No navegador, a página é
hidratada pelo React.

## Testes

```bash
npm test                   # testes unitários (node:test), sem rede
npm run test:paginas       # todas as páginas em Chrome real (precisa do build)
npm run test:ferramentas   # cada ferramenta processa arquivos reais e o resultado é conferido
```

- **Unitários** (`testes/`): catálogo e redirecionamentos, busca, ícones,
  funções da API, formatos do Office e o motor de PDF (edição, texto rico,
  exportação, limpeza, assinatura digital).
- **Páginas** (`dev/testar-paginas.mjs`): abre cada página em desktop e
  celular; falha com erros de JavaScript, de console (hidratação, CSP), de
  rede, rolagem horizontal e título ou `<h1>` ausente, e salva capturas de
  tela. `SO=/pdf/merge` testa uma página só, `TEMA=dark` usa o tema escuro,
  `SAIDA=/pasta` escolhe onde salvar as capturas e `CHROME=` aponta o
  navegador se ele não for encontrado.
- **Ferramentas** (`dev/testar-ferramentas.mjs`, cenários em `dev/cenarios/`):
  usa cada ferramenta de verdade e confere o arquivo gerado.

## Publicação na Vercel

O projeto `hipotetic` na Vercel (região `gru1`, São Paulo) publica pela CLI,
não a cada push. Para atualizar:

1. `npm test`, commit e push na `main`;
2. a partir de uma cópia limpa da `main` (ex.: `git archive main`), sem
   arquivos que não estão no Git: `vercel deploy --prod`.

A Vercel instala e compila tudo lá (`npm run build`); `testes/`, `dist/` e
segredos não sobem (`.vercelignore`).

**Domínio:** `fileosophy.lzdev.com.br`, com um CNAME no Cloudflare apontando
para a Vercel, com o proxy desligado ("DNS only") para a Vercel emitir o
HTTPS. O endereço oficial fica em `src/textos.js` (`produto.url`, ou
`VITE_SITE_URL`) e é usado em canonical, Open Graph, sitemap e robots.

Depois do deploy, confira:

```bash
curl -I https://fileosophy.lzdev.com.br/              # 200
curl -I https://fileosophy.lzdev.com.br/pdf/unir      # 308 → /pdf/merge
curl -I https://fileosophy.lzdev.com.br/nao-existe    # 404 com a página própria
curl -I https://hipotetic.vercel.app/pdf/merge   # 308 → https://fileosophy.lzdev.com.br/pdf/merge
```

## Variáveis de ambiente

Todas opcionais: sem nenhuma, o site funciona (o download do YouTube só fica
sem o plano B).

| Nome | Para quê |
|---|---|
| `RAPIDAPI_KEY` | chave do serviço parceiro do YouTube. **Só no painel da Vercel**, nunca no código. |
| `YOUTUBE_DOWNLOAD` | `off` desliga o download do YouTube (fica só a prévia). |
| `YOUTUBE_EXTERNO` | `off` desliga o plano B do YouTube. |
| `YOUTUBE_MAX_MINUTOS` | duração máxima para download do YouTube (padrão 120). |
| `TIKTOK_DOWNLOAD` | `off` desliga o download do TikTok. |
| `VITE_SITE_NOME` / `VITE_SITE_URL` | nome e endereço do site (padrão: Fileosophy, fileosophy.lzdev.com.br). |
| `VITE_DOCUMENTOS` | `1` liga a conversão de documentos no servidor (precisa do pacote). |
| `DOCUMENTOS_URL` | em desenvolvimento, repassa `/api/documentos` para outro servidor. |
| `LO_PACOTE` | `off` faz o build ignorar o pacote do LibreOffice do servidor. |

Localmente ficam num `.env` (modelo em `.env.example`, fora do Git). O
`vite.config.js` carrega o `.env` também para as funções de `/api`.

## Rotas e cabeçalhos

`vercel.json` (redirecionamentos e regras por página gerados por
`node dev/vercel-rotas.mjs`):

- `cleanUrls: true` e sem barra final.
- O endereço antigo `hipotetic.vercel.app` redireciona (308) para o mesmo
  caminho em `fileosophy.lzdev.com.br`.
- Redirecionamentos permanentes dos endereços antigos e em português
  (`/pdf/unir`, `/sobre`, `/guias`…).
- `X-Robots-Tag: noindex` em qualquer host `*.vercel.app` (prévias): só o
  domínio oficial é indexado.
- Segurança em todas as rotas: CSP restritiva, `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` e HSTS. As
  páginas com LibreOffice têm uma CSP própria, liberada para o ZetaOffice.
- Isolamento entre origens (COOP + COEP) nas páginas que usam threads: IA de
  imagem e LibreOffice.
- Funções: `api/youtube.js` e `api/tiktok.js` até 300 s, com cancelamento.

## Línguas

O site existe em português (na raiz: `/pdf/merge`), inglês (`/en/pdf/merge`)
e espanhol latino-americano (`/es/pdf/merge`). Os caminhos depois do prefixo
são os mesmos nas três línguas. Como marcar e traduzir textos:
[src/i18n/README.md](src/i18n/README.md).

- **Escolha automática:** quem abre um endereço sem prefixo vai para a língua
  do navegador (`Accept-Language`); outra língua (francês, japonês…) vai para
  o inglês. A escolha feita no seletor do topo fica no cookie `idioma` e vale
  mais que o navegador. Robôs de busca, que não mandam `Accept-Language`,
  ficam onde pediram. As regras (307) saem de `node dev/vercel-rotas.mjs`.
- **Uma língua por página:** a língua vem do endereço; trocar de língua
  recarrega a página. O build gera cada página nas três línguas, com
  `<html lang>`, `hreflang` (x-default = inglês), `og:locale` e o sitemap com
  as versões alternativas.
- **Interface:** o texto em português fica no código, dentro de `t()`, e os
  dicionários `src/i18n/en/` e `src/i18n/es/` são baixados por parte (a base
  e a de cada ferramenta). `node dev/i18n.mjs` mantém os dicionários em dia
  com o código; o `npm test` falha se faltar tradução.
- **Conteúdo:** textos globais em `src/textos/`; nomes e descrições do
  catálogo em `src/ferramentas/traducoes/`; texto das ferramentas em
  `src/ferramentas/conteudo/en/` e `es/`; guias em `src/guias/artigos/en/` e
  `es/`; documentação em `src/paginas/documentacao/`.

## SEO, guias e anúncios

Detalhes e passo a passo (Search Console, Bing, AdSense) em
[docs/seo-e-anuncios.md](docs/seo-e-anuncios.md).

- Conteúdo de cada ferramenta em `src/ferramentas/conteudo/`, um arquivo por
  categoria, carregado só com a ferramenta. O build falha se uma ferramenta
  não tiver conteúdo.
- Guias em `/guides` (`src/guias/`): artigos que respondem dúvidas e levam
  às ferramentas, com dados estruturados `Article`.
- JSON-LD igual ao que está na tela: `Organization`, `WebSite`,
  `BreadcrumbList`, `WebApplication`, `FAQPage` e `Article`. Sem notas nem
  avaliações inventadas.
- Sitemap com `lastmod` real (`dev/datas-das-paginas.json`).
- Anúncios **desligados**. A estrutura está pronta em `src/anuncios/`:
  espaços reservados, aviso de consentimento (LGPD), CSP e `ads.txt`
  gerados a partir da configuração, e nunca dentro dos editores.

## Segurança e privacidade

- Arquivos processados no navegador nunca saem do aparelho.
- Validação do **tipo real** pelos bytes; limites de tamanho por ferramenta;
  nomes de arquivo sanitizados.
- Compactados: proteção contra bombas de descompactação (tamanho total e
  taxa), caminhos sem `..`, sem links simbólicos, limite de itens.
- PDF: desbloqueio só com a senha; restrições só com a senha do dono.
- Bibliotecas pesadas (pdf.js, OCR, ONNX Runtime) servidas pelo próprio site.
  De fora vêm só programas e modelos, baixados pelo navegador: o núcleo do
  ffmpeg e os idiomas do OCR (jsDelivr), os modelos de IA de imagem (Hugging
  Face) e o LibreOffice (ZetaOffice) — nenhum arquivo do usuário sai.
- `api/miniatura.js` só busca hosts de capa conhecidos (sem SSRF); o download
  por link valida a URL e recusa hosts internos.

## Limitações conhecidas

- Vídeo em WebAssembly (AVI, GIF, juntar) é mais lento que pela aceleração do
  navegador; o limite prático é a memória (≈2 GB).
- O LibreOffice do navegador baixa ~52 MB na primeira vez, e os modelos de
  IA de imagem também são baixados na primeira vez que se usa cada um.
- RAR só se extrai (formato proprietário).
- O plano Hobby da Vercel é para uso pessoal e não comercial.

## Estrutura do repositório

```
hipotetic/
├── src/
│   ├── ferramentas/catalogo.js      # categorias e ferramentas (rotas, textos, SEO, ícones)
│   ├── ferramentas/<categoria>/     # uma ferramenta ou editor por arquivo (chunk próprio)
│   ├── ferramentas/conteudo/        # texto abaixo de cada ferramenta (para que serve, perguntas…); en/ e es/
│   ├── ferramentas/traducoes/       # nomes, títulos e descrições do catálogo em en e es
│   ├── guias/                       # guias (/guides): lista e artigos
│   ├── anuncios/                    # anúncios (desligados): configuração, espaços, consentimento
│   ├── seo/                         # verificação do Search Console e do Bing
│   ├── componentes/                 # layout (cabeçalho, marca, rodapé), modelo de ferramenta, editores, ícones
│   ├── motores/                     # ffmpeg, mídia, imagem, pdf, ocr, office, compactados, conversor
│   ├── nucleo/                      # roteador, rotas e metadados, arquivos, tarefas, preferências, projetos
│   ├── paginas/                     # início, /tools, guias, documentação, sobre, contato, privacidade, cookies, termos, 404
│   ├── estilos/app.css              # tokens e estilos (Tailwind v4)
│   ├── i18n/                        # línguas, t(), dicionários da interface (en, es)
│   ├── textos/                      # nome, endereço e textos globais (pt, en, es)
│   └── servidor.jsx                 # entrada da pré-renderização
├── api/                             # funções da Vercel: download por link, miniatura, documentos
│   └── _lib/                        # clientes do YouTube/TikTok, repasse, HTTP (não é rota)
├── public/                          # favicon, ícones, og.png, logos/
├── servicos/libreoffice/            # pacote do LibreOffice para o servidor (Docker; desligado)
├── dev/                             # pré-renderização, rotas da Vercel, ícones, testes em navegador
├── testes/                          # testes unitários (node:test)
├── docs/                            # SEO e anúncios
├── vercel.json, .vercelignore, vite.config.js, package.json
└── index.html
```

## Autores

**Enzinxz, Luizeh** — um projeto da [LZdev](https://lzdev.com.br/).

[@destypc](https://github.com/destypc) ·
[@luizeh](https://github.com/luizeh)
