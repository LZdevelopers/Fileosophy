/**
 * Textos globais da interface (pt-BR). Textos de cada ferramenta ficam no
 * catálogo (src/ferramentas/catalogo.js). Para traduzir o site, estes dois
 * arquivos são o ponto de partida — nenhum texto global fica no JSX.
 */

/**
 * Nome e endereço do site. O nome é Fileosophy (antes "hipotetic", provisório).
 * O endereço é fileosophy.lzdev.com.br (CNAME no Cloudflare apontando para a
 * Vercel). Para trocar, configure VITE_SITE_URL (painel da Vercel ou .env) e
 * publique de novo; canonical, sitemap, Open Graph e dados estruturados usam
 * estes valores.
 * Identificadores internos (chaves salvas no navegador, banco IndexedDB)
 * continuam com o nome antigo para não perder o que já foi salvo. Projetos
 * compartilhados são .fileosophy; os .hipotetic antigos continuam abrindo.
 */
import { anunciosLigados } from './anuncios/config.js'

const ambiente = import.meta.env ?? {}
// Enquanto não há anúncios, o site diz isso; quando forem ligados (anuncios/config.js), deixa de dizer.
const SEM_ANUNCIOS = !anunciosLigados()
export const produto = {
  nome: ambiente.VITE_SITE_NOME || 'Fileosophy',
  // Endereço canônico (SEO, Open Graph, sitemap), sem a barra final.
  url: (ambiente.VITE_SITE_URL || 'https://fileosophy.lzdev.com.br').replace(/\/+$/, ''),
  // Idioma das páginas. Com mais idiomas, cada um ganha um prefixo (/en/pdf/merge).
  idioma: 'pt-BR',
  slogan: 'Ferramentas de arquivo, sem instalar nada',
  descricao:
    `Converta, comprima e edite vídeos, áudios, imagens, PDFs, documentos e arquivos compactados direto no navegador. Grátis, sem cadastro${SEM_ANUNCIOS ? ' e sem anúncios' : ''}.`,
  // Quem mantém o site e como falar com a gente (páginas Sobre e Contato, dados estruturados).
  organizacao: { nome: 'LZdev', site: 'https://lzdev.com.br' },
  email: 'suporte@lzdev.com.br',
  semAnuncios: SEM_ANUNCIOS,
}

export const textos = {
  pularParaConteudo: 'Ir para o conteúdo',
  buscarFerramenta: 'Buscar ferramenta',
  buscarPlaceholder: 'O que você quer fazer? Ex.: comprimir PDF, MP4 para GIF',
  semResultados: 'Nenhuma ferramenta encontrada para essa busca.',
  maisUsadas: 'Mais usadas',
  recentes: 'Usadas recentemente',
  limparRecentes: 'Limpar',
  todasAsFerramentas: 'Todas as ferramentas',
  verTodas: 'Ver todas',
  temaClaro: 'Usar tema claro',
  temaEscuro: 'Usar tema escuro',
  menu: 'Menu',
  fechar: 'Fechar',
  inicio: 'Início',
  duvidas: 'Ficou com alguma dúvida?',
  relacionadas: 'Ferramentas relacionadas',
  guiasRelacionados: 'Guias sobre o assunto',
  perguntas: 'Perguntas frequentes',
  paraQueServe: 'Para que serve',
  comoUsar: 'Como usar',
  formatosEntrada: 'Aceita',
  formatosSaida: 'Gera',
  noNavegador: 'Processado no seu navegador',
  noNavegadorDetalhe: 'Seus arquivos não saem do seu aparelho.',
  noServidor: 'Usa o nosso servidor',
  noServidorDetalhe: 'O arquivo é enviado, processado e apagado em seguida. Nada fica guardado.',
  carregandoFerramenta: 'Carregando a ferramenta…',
}

export const inicio = {
  titulo: ['Tudo o que você faz com arquivos,', 'num só lugar.'],
  subtitulo:
    'Converta, comprima, corte, junte e organize vídeos, áudios, imagens, PDFs e documentos. Quase tudo roda no seu navegador: rápido, gratuito e sem enviar seus arquivos para ninguém.',
  explorar: (n) => `Explorar as ${n} ferramentas`,
  soltar: {
    janela: 'Conversor',
    titulo: 'Solte um arquivo aqui ou',
    escolher: 'escolha um',
    rotulo: 'Escolher arquivos para converter',
    local: 'no seu navegador',
    convertendo: 'convertendo…',
    pronto: 'pronto',
  },
  tudo: {
    titulo: (n) => `${n} ferramentas para tudo o que você precisa`,
    texto: 'Edite vídeos, comprima imagens, una PDFs, baixe vídeos do YouTube e do TikTok sem marca d’água e muito mais. Sem instalar nada.',
    destaques: [
      { slug: 'video/editor', cor: 'video', glifo: 'video', titulo: 'Editor de vídeo completo', texto: 'Clipes, texto, música, transições e filtros, como num aplicativo.' },
      { slug: 'video/baixar', cor: 'video', glifo: 'baixar', titulo: 'Baixe do YouTube e do TikTok', texto: 'Em MP4 ou MP3, e o TikTok sem marca d’água.' },
      { slug: 'audio/editor', cor: 'audio', glifo: 'audio', titulo: 'Editor de áudio', texto: 'Corte com fade, ajuste o volume, tire silêncios e acelere.' },
      { slug: 'pdf/editor', cor: 'pdf', glifo: 'pdf', titulo: 'Editor de PDF', texto: 'Organize, junte, anote, assine e numere numa tela só.' },
    ],
  },
  categorias: {
    titulo: 'Ferramentas poderosas, organizadas por categoria',
    texto: 'Cada tipo de arquivo tem o seu lugar. Escolha uma categoria e veja tudo o que dá para fazer com ela.',
    quantas: (n) => `${n} ${n === 1 ? 'ferramenta' : 'ferramentas'}`,
  },
  privacidade: {
    titulo: 'Sua privacidade em primeiro lugar',
    texto: 'Seus arquivos ficam no seu aparelho. Quase tudo é processado no próprio navegador, e nada é enviado para servidores, a não ser quando a ferramenta precisa e avisa antes.',
  },
  principios: [
    {
      glifo: 'cadeado',
      titulo: 'Privado por padrão',
      texto: 'A maioria das ferramentas processa tudo no seu navegador. Quando uma precisa do servidor, a página avisa antes.',
    },
    {
      glifo: 'raio',
      titulo: 'Rápido no seu aparelho',
      texto: 'Usa WebAssembly e a aceleração de vídeo do navegador. Nada de esperar na fila de um servidor.',
    },
    {
      glifo: 'coracao',
      titulo: 'Grátis de verdade',
      texto: `Sem cadastro, ${SEM_ANUNCIOS ? 'sem anúncios, ' : ''}sem marca d’água no resultado e sem limite artificial para vender assinatura.`,
    },
  ],
}

export const rodape = {
  frase: 'Ferramentas de arquivo gratuitas, privadas e honestas sobre o que fazem.',
  links: [
    { rotulo: 'Guias', pagina: 'guias' },
    { rotulo: 'Documentação', pagina: 'documentacao' },
  ],
  institucionais: [
    { rotulo: 'Sobre', pagina: 'sobre' },
    { rotulo: 'Contato', pagina: 'contato' },
    { rotulo: 'Privacidade', pagina: 'privacidade' },
    { rotulo: 'Cookies', pagina: 'cookies' },
    { rotulo: 'Termos de uso', pagina: 'termos' },
    ...(SEM_ANUNCIOS ? [] : [{ rotulo: 'Publicidade', pagina: 'publicidade' }]),
  ],
}

/**
 * Páginas de texto (privacidade, termos, sobre, contato, cookies e, com
 * anúncios ligados, publicidade). Cada item é um texto ou
 * { texto, link: { rotulo, para } } — `para` interno (/privacy) ou externo.
 */
const contato = { rotulo: produto.email, para: `mailto:${produto.email}` }
const comAnuncios = !SEM_ANUNCIOS

export const paginas = {
  sobre: {
    titulo: `Sobre a ${produto.nome}`,
    descricao: `O que é a ${produto.nome}, como as ferramentas funcionam no seu navegador, quem mantém o site e como ele continua gratuito.`,
    secoes: [
      {
        titulo: 'O que é',
        itens: [
          `A ${produto.nome} reúne ferramentas para o que se faz com arquivos no dia a dia: converter, comprimir, cortar, juntar, editar e organizar vídeos, áudios, imagens, PDFs, documentos e arquivos compactados.`,
          'Cada ferramenta tem a sua página, com o que ela faz, os formatos que aceita e as dúvidas mais comuns. Não é preciso instalar programa nem criar conta.',
        ],
      },
      {
        titulo: 'Como funciona',
        itens: [
          'Quase tudo roda no seu próprio navegador, com WebAssembly e a aceleração de vídeo do aparelho. Nesses casos o arquivo não sai do seu aparelho: a página mostra “Processado no seu navegador”.',
          'O download de vídeos e músicas por link é a exceção: o link passa pelo nosso servidor para buscar o arquivo, e a página avisa “Usa o nosso servidor”. Nada fica guardado.',
          { texto: 'Os detalhes de cada ferramenta, os limites e os atalhos estão na', link: { rotulo: 'documentação', para: '/docs' } },
        ],
      },
      {
        titulo: 'Quem faz',
        itens: [
          { texto: `A ${produto.nome} é um projeto da ${produto.organizacao.nome}, que desenvolve sites e sistemas.`, link: { rotulo: 'Conheça a LZdev', para: produto.organizacao.site } },
          { texto: 'Sugestões, erros e pedidos de ferramenta são bem-vindos:', link: contato },
        ],
      },
      {
        titulo: 'Gratuito',
        itens: [
          comAnuncios
            ? 'As ferramentas são gratuitas e sem cadastro. Para pagar a hospedagem, o site mostra anúncios em áreas separadas do conteúdo, nunca dentro dos editores nem enquanto você trabalha num arquivo.'
            : 'As ferramentas são gratuitas, sem cadastro e sem anúncios. Como o processamento acontece no seu aparelho, o custo de manter o site é baixo.',
          'O resultado sai sem marca d’água, e os únicos limites são os do seu aparelho (memória e espaço).',
        ],
      },
    ],
  },
  contato: {
    titulo: 'Contato',
    descricao: `Fale com a equipe da ${produto.nome}: suporte, erros em ferramentas, sugestões e assuntos de privacidade.`,
    secoes: [
      {
        titulo: 'Fale com a gente',
        itens: [
          { texto: 'E-mail de suporte, sugestões e privacidade:', link: contato },
          { texto: `A ${produto.nome} é mantida pela ${produto.organizacao.nome}:`, link: { rotulo: 'lzdev.com.br', para: produto.organizacao.site } },
        ],
      },
      {
        titulo: 'Para relatar um erro',
        itens: [
          'Diga qual ferramenta você usou (o endereço da página ajuda), o que esperava e o que aconteceu.',
          'Informe o navegador e o aparelho (ex.: Chrome no Windows, Safari no iPhone) e o tipo e o tamanho do arquivo.',
          'Não mande arquivos confidenciais por e-mail. Se o erro depender de um arquivo, tente reproduzir com um arquivo de teste.',
        ],
      },
    ],
  },
  privacidade: {
    titulo: 'Privacidade',
    descricao: 'Como tratamos os seus arquivos e dados: o que roda no navegador, o que passa pelo servidor, o que fica no seu aparelho e o que nunca guardamos.',
    secoes: [
      {
        titulo: 'Seus arquivos',
        itens: [
          'Quase todas as ferramentas processam os arquivos no seu próprio navegador. Nesses casos o arquivo nunca sai do seu aparelho; a página da ferramenta mostra “Processado no seu navegador”.',
          'O download de vídeos e músicas por link usa o servidor e mostra “Usa o nosso servidor”. O link é enviado à nossa função, que busca o arquivo na plataforma (YouTube ou TikTok). Quando o YouTube bloqueia o nosso servidor, o link vai a um serviço parceiro (contratado pela plataforma RapidAPI), que prepara o arquivo. Não guardamos os links nem os arquivos.',
          'Não temos banco de dados de arquivos e não usamos seus arquivos para nenhum outro fim.',
        ],
      },
      {
        titulo: 'O que fica no seu aparelho',
        itens: [
          'Preferências (tema e ferramentas usadas recentemente) ficam no armazenamento local do navegador.',
          'Projetos dos editores e rascunhos ficam no banco de dados do próprio navegador (IndexedDB), para você continuar de onde parou. Você pode excluí-los em “Meus projetos” ou apagando os dados do site no navegador.',
          { texto: 'Detalhes do que é guardado e de cookies estão na', link: { rotulo: 'política de cookies', para: '/cookies' } },
        ],
      },
      {
        titulo: 'Dados de uso',
        itens: [
          comAnuncios
            ? 'Não usamos ferramentas de análise de terceiros. Os anúncios são servidos pelo Google, que pode usar cookies conforme a sua escolha (veja Publicidade).'
            : 'Não usamos cookies de rastreamento, anúncios nem ferramentas de análise de terceiros.',
          'A hospedagem (Vercel) registra dados técnicos de cada acesso, como endereço IP e navegador, por pouco tempo, para segurança e funcionamento do site.',
        ],
      },
      ...(comAnuncios
        ? [
            {
              titulo: 'Publicidade',
              itens: [
                'Os anúncios são fornecidos pelo Google AdSense. Com a sua permissão, o Google e parceiros podem usar cookies para mostrar anúncios com base nas suas visitas a este e a outros sites. Sem ela, os anúncios não são personalizados (o Google ainda usa cookies para limitar repetições e evitar fraudes).',
                { texto: 'Você pode mudar a escolha a qualquer momento em “Preferências de anúncios”, no rodapé, e gerenciar anúncios personalizados em', link: { rotulo: 'adssettings.google.com', para: 'https://adssettings.google.com' } },
                { texto: 'Como o Google usa dados em sites parceiros:', link: { rotulo: 'policies.google.com/technologies/partner-sites', para: 'https://policies.google.com/technologies/partner-sites' } },
              ],
            },
          ]
        : []),
      {
        titulo: 'Serviços de terceiros',
        itens: [
          'Os players do YouTube e do TikTok, na prévia de links, são carregados dos domínios dessas empresas e seguem as políticas delas.',
          'Alguns programas são baixados na primeira vez que você usa a ferramenta: o ffmpeg e os idiomas do OCR (jsDelivr), os modelos de IA de imagem (Hugging Face) e o LibreOffice do navegador (ZetaOffice). Seus arquivos não são enviados para esses serviços.',
        ],
      },
      {
        titulo: 'Seus direitos (LGPD)',
        itens: [
          `A ${produto.organizacao.nome} é a responsável pelo site. Como não guardamos seus arquivos nem criamos contas, não mantemos dados pessoais seus além dos registros técnicos da hospedagem.`,
          { texto: 'Para dúvidas, pedidos de acesso, correção ou exclusão de dados, escreva para', link: contato },
        ],
      },
    ],
  },
  cookies: {
    titulo: 'Cookies e armazenamento local',
    descricao: comAnuncios
      ? 'O que o site guarda no seu navegador, os cookies dos anúncios e como mudar a sua escolha.'
      : 'O que o site guarda no seu navegador e por quê. Não usamos cookies de rastreamento.',
    secoes: [
      {
        titulo: 'O que guardamos no seu navegador',
        itens: [
          'Tema claro ou escuro e ferramentas usadas recentemente (armazenamento local).',
          'Projetos dos editores, rascunhos e arquivos em edição (IndexedDB), para você não perder o trabalho ao fechar a aba.',
          ...(comAnuncios ? ['A sua escolha sobre anúncios personalizados (armazenamento local).'] : []),
          'Nada disso é enviado para nós. Apagar os dados do site no navegador remove tudo.',
        ],
      },
      {
        titulo: 'Cookies',
        itens: comAnuncios
          ? [
              'O site não cria cookies próprios. Os cookies existentes são do Google, que fornece os anúncios, e só são usados para anúncios personalizados se você permitir.',
              'Para mudar a escolha, use “Preferências de anúncios” no rodapé.',
              { texto: 'Como o Google usa cookies em publicidade:', link: { rotulo: 'policies.google.com/technologies/ads', para: 'https://policies.google.com/technologies/ads' } },
            ]
          : [
              'O site não cria cookies, nem de rastreamento nem de análise.',
              'Ao ver a prévia de um vídeo por link, o player do YouTube (em modo de privacidade reforçada) ou do TikTok é carregado do site deles e segue as regras deles.',
            ],
      },
    ],
  },
  termos: {
    titulo: 'Termos de uso',
    descricao: 'Condições de uso das ferramentas: uso gratuito, direitos autorais, limites e responsabilidades.',
    secoes: [
      {
        titulo: 'Uso das ferramentas',
        itens: [
          'As ferramentas são gratuitas e oferecidas como estão, sem garantia de disponibilidade ou de resultado perfeito em todos os arquivos.',
          'Conversões entre formatos diferentes podem perder recursos que o formato de destino não suporta. Confira o resultado antes de apagar o original.',
          'Os limites de tamanho dependem do seu aparelho e são informados em cada ferramenta.',
        ],
      },
      {
        titulo: 'Direitos autorais',
        itens: [
          'Você é responsável pelo conteúdo que processa. Use apenas arquivos que você tem direito de usar.',
          'Conteúdo baixado de plataformas continua protegido por direitos autorais e pelas regras de cada plataforma. Baixe seus próprios vídeos ou conteúdo que o autor permite usar.',
          'As ferramentas de PDF não removem senhas de arquivos sem a senha correta.',
        ],
      },
      {
        titulo: 'Contato',
        itens: [{ texto: 'Dúvidas sobre estes termos:', link: contato }],
      },
    ],
  },
  ...(comAnuncios
    ? {
        publicidade: {
          titulo: 'Publicidade',
          descricao: 'Como os anúncios funcionam no site, onde aparecem, onde nunca aparecem e como escolher se podem ser personalizados.',
          secoes: [
            {
              titulo: 'Por que há anúncios',
              itens: ['Os anúncios pagam a hospedagem e permitem manter as ferramentas gratuitas e sem cadastro.'],
            },
            {
              titulo: 'Onde aparecem',
              itens: [
                'Em espaços separados do conteúdo, sempre com o rótulo “Publicidade”.',
                'Nunca dentro dos editores, sobre a área de trabalho, nem enquanto um arquivo está aberto. Uploads, downloads e exportações não são interrompidos por anúncios.',
              ],
            },
            {
              titulo: 'Personalização',
              itens: [
                'Você escolhe se os anúncios podem ser personalizados com cookies. A escolha pode ser mudada em “Preferências de anúncios”, no rodapé.',
                { texto: 'Detalhes na', link: { rotulo: 'política de privacidade', para: '/privacy' } },
              ],
            },
            {
              titulo: 'Anúncio inadequado?',
              itens: [{ texto: 'Mande o endereço da página e uma descrição do anúncio para', link: contato }],
            },
          ],
        },
      }
    : {}),
}
