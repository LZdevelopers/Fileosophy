/**
 * Textos globais da interface em inglês (americano). Mesma forma de pt.js;
 * src/textos.js entrega a da língua da página.
 */
import { SEM_ANUNCIOS, comum } from './comum.js'

export const produto = {
  ...comum,
  slogan: 'File tools, nothing to install',
  descricao:
    `Convert, compress and edit videos, audio, images, PDFs, documents and archives right in your browser. Free, no sign-up${SEM_ANUNCIOS ? ' and no ads' : ''}.`,
}

export const textos = {
  pularParaConteudo: 'Skip to content',
  buscarFerramenta: 'Search tools',
  buscarPlaceholder: 'What do you want to do? E.g.: compress PDF, MP4 to GIF',
  semResultados: 'No tools found for this search.',
  maisUsadas: 'Most used',
  recentes: 'Recently used',
  limparRecentes: 'Clear',
  todasAsFerramentas: 'All tools',
  verTodas: 'See all',
  temaClaro: 'Use light theme',
  temaEscuro: 'Use dark theme',
  menu: 'Menu',
  fechar: 'Close',
  inicio: 'Home',
  duvidas: 'Still have questions?',
  relacionadas: 'Related tools',
  guiasRelacionados: 'Guides on this topic',
  perguntas: 'Frequently asked questions',
  paraQueServe: 'What it’s for',
  comoUsar: 'How to use',
  formatosEntrada: 'Accepts',
  formatosSaida: 'Outputs',
  noNavegador: 'Processed in your browser',
  noNavegadorDetalhe: 'Your files never leave your device.',
  noServidor: 'Uses our server',
  noServidorDetalhe: 'The file is uploaded, processed and deleted right after. Nothing is stored.',
  carregandoFerramenta: 'Loading the tool…',
}

export const inicio = {
  titulo: ['Everything you do with files,', 'in one place.'],
  subtitulo:
    'Convert, compress, trim, merge and organize videos, audio, images, PDFs and documents. Almost everything runs in your browser: fast, free and without sending your files to anyone.',
  explorar: (n) => `Explore all ${n} tools`,
  seloPrivacidade: '100% in your browser • No uploads',
  soltar: {
    janela: 'Converter',
    titulo: 'Drop a file here or',
    escolher: 'choose one',
    rotulo: 'Choose files to convert',
    local: 'in your browser',
    convertendo: 'converting…',
    pronto: 'done',
  },
  tudo: {
    titulo: (n) => `${n} tools for everything you need`,
    texto: 'The power that used to belong to professional software, now in your hands: edit videos, compress images, merge PDFs, download from YouTube and TikTok without watermark, and much more. Free, with nothing to install.',
    destaques: [
      { slug: 'video/editor', cor: 'video', glifo: 'video', titulo: 'Full video editor', texto: 'Clips, text, music, transitions and filters, like in an app.' },
      { slug: 'video/baixar', cor: 'video', glifo: 'baixar', titulo: 'Download from YouTube and TikTok', texto: 'As MP4 or MP3, and TikTok without watermark.' },
      { slug: 'audio/editor', cor: 'audio', glifo: 'audio', titulo: 'Audio editor', texto: 'Trim with fades, adjust the volume, remove silences and speed up.' },
      { slug: 'pdf/editor', cor: 'pdf', glifo: 'pdf', titulo: 'PDF editor', texto: 'Organize, merge, annotate, sign and number pages on a single screen.' },
    ],
  },
  categorias: {
    titulo: 'A universe of tools, each in its own orbit',
    texto: 'Like the stars in the sky, every kind of file follows its own path: video, audio, images, PDF and documents, each in its right place, no chaos. Pick a category and see everything you can do with it.',
    quantas: (n) => `${n} ${n === 1 ? 'tool' : 'tools'}`,
  },
  privacidade: {
    titulo: 'Your privacy comes first',
    texto: 'Your files stay on your device. Almost everything is processed in the browser itself, and nothing is sent to servers unless the tool needs it and tells you first.',
  },
  principios: [
    {
      glifo: 'cadeado',
      titulo: 'Private by default',
      texto: 'Most tools process everything in your browser. When one needs the server, the page tells you first.',
    },
    {
      glifo: 'raio',
      titulo: 'Fast on your device',
      texto: 'Uses WebAssembly and the browser’s video acceleration. No waiting in a server queue.',
    },
    {
      glifo: 'coracao',
      titulo: 'Truly free',
      texto: `No sign-up, ${SEM_ANUNCIOS ? 'no ads, ' : ''}no watermark on the result and no artificial limits to sell you a subscription.`,
    },
  ],
}

export const rodape = {
  frase: 'Free, private file tools that are honest about what they do.',
  links: [
    { rotulo: 'Guides', pagina: 'guias' },
    { rotulo: 'Documentation', pagina: 'documentacao' },
  ],
  institucionais: [
    { rotulo: 'About', pagina: 'sobre' },
    { rotulo: 'Contact', pagina: 'contato' },
    { rotulo: 'Privacy', pagina: 'privacidade' },
    { rotulo: 'Cookies', pagina: 'cookies' },
    { rotulo: 'Terms of use', pagina: 'termos' },
    ...(SEM_ANUNCIOS ? [] : [{ rotulo: 'Advertising', pagina: 'publicidade' }]),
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
    titulo: `About ${produto.nome}`,
    descricao: `What ${produto.nome} is, how the tools work in your browser, who runs the site and how it stays free.`,
    secoes: [
      {
        titulo: 'What it is',
        itens: [
          `${produto.nome} brings together tools for the everyday things you do with files: convert, compress, trim, merge, edit and organize videos, audio, images, PDFs, documents and archives.`,
          'Each tool has its own page, with what it does, the formats it accepts and the most common questions. No software to install and no account to create.',
        ],
      },
      {
        titulo: 'How it works',
        itens: [
          'Almost everything runs in your own browser, using WebAssembly and your device’s video acceleration. In these cases the file never leaves your device: the page shows “Processed in your browser”.',
          'Downloading videos and music from a link is the exception: the link goes through our server to fetch the file, and the page shows “Uses our server”. Nothing is stored.',
          { texto: 'Details about each tool, its limits and shortcuts are in the', link: { rotulo: 'documentation', para: '/docs' } },
        ],
      },
      {
        titulo: 'Who makes it',
        itens: [
          { texto: `${produto.nome} is a project by ${produto.organizacao.nome}, which builds websites and software.`, link: { rotulo: 'Meet LZdev', para: produto.organizacao.site } },
          { texto: 'Suggestions, bug reports and tool requests are welcome:', link: contato },
        ],
      },
      {
        titulo: 'Free',
        itens: [
          comAnuncios
            ? 'The tools are free and require no sign-up. To pay for hosting, the site shows ads in areas separate from the content, never inside the editors or while you are working on a file.'
            : 'The tools are free, require no sign-up and have no ads. Since processing happens on your device, the cost of running the site is low.',
          'The result has no watermark, and the only limits are those of your device (memory and storage).',
        ],
      },
    ],
  },
  contato: {
    titulo: 'Contact',
    descricao: `Get in touch with the ${produto.nome} team: support, tool bugs, suggestions and privacy matters.`,
    secoes: [
      {
        titulo: 'Talk to us',
        itens: [
          { texto: 'Email for support, suggestions and privacy:', link: contato },
          { texto: `${produto.nome} is run by ${produto.organizacao.nome}:`, link: { rotulo: 'lzdev.com.br', para: produto.organizacao.site } },
        ],
      },
      {
        titulo: 'To report a bug',
        itens: [
          'Tell us which tool you used (the page address helps), what you expected and what happened.',
          'Include your browser and device (e.g.: Chrome on Windows, Safari on iPhone) and the file type and size.',
          'Don’t send confidential files by email. If the bug depends on a file, try to reproduce it with a test file.',
        ],
      },
    ],
  },
  privacidade: {
    titulo: 'Privacy',
    descricao: 'How we handle your files and data: what runs in the browser, what goes through the server, what stays on your device and what we never store.',
    secoes: [
      {
        titulo: 'Your files',
        itens: [
          'Almost all tools process files in your own browser. In these cases the file never leaves your device; the tool page shows “Processed in your browser”.',
          'Downloading videos and music from a link uses the server and shows “Uses our server”. The link is sent to our function, which fetches the file from the platform (YouTube or TikTok). When YouTube blocks our server, the link goes to a partner service (contracted through the RapidAPI platform), which prepares the file. We don’t store the links or the files.',
          'We have no file database and don’t use your files for any other purpose.',
        ],
      },
      {
        titulo: 'What stays on your device',
        itens: [
          'Preferences (theme and recently used tools) are kept in the browser’s local storage.',
          'Editor projects and drafts are kept in the browser’s own database (IndexedDB), so you can pick up where you left off. You can delete them in “My projects” or by clearing the site data in your browser.',
          { texto: 'Details about what is stored and about cookies are in the', link: { rotulo: 'cookie policy', para: '/cookies' } },
        ],
      },
      {
        titulo: 'Usage data',
        itens: [
          comAnuncios
            ? 'We don’t use third-party analytics tools. Ads are served by Google, which may use cookies according to your choice (see Advertising).'
            : 'We don’t use tracking cookies, ads or third-party analytics tools.',
          'The hosting provider (Vercel) logs technical data for each visit, such as IP address and browser, for a short time, for security and to keep the site running.',
        ],
      },
      ...(comAnuncios
        ? [
            {
              titulo: 'Advertising',
              itens: [
                'Ads are provided by Google AdSense. With your permission, Google and its partners may use cookies to show ads based on your visits to this and other websites. Without it, ads are not personalized (Google still uses cookies to limit repetition and prevent fraud).',
                { texto: 'You can change your choice at any time in “Ad preferences”, in the footer, and manage personalized ads at', link: { rotulo: 'adssettings.google.com', para: 'https://adssettings.google.com' } },
                { texto: 'How Google uses data on partner sites:', link: { rotulo: 'policies.google.com/technologies/partner-sites', para: 'https://policies.google.com/technologies/partner-sites' } },
              ],
            },
          ]
        : []),
      {
        titulo: 'Third-party services',
        itens: [
          'The YouTube and TikTok players, in link previews, are loaded from those companies’ domains and follow their policies.',
          'Some programs are downloaded the first time you use a tool: ffmpeg and the OCR languages (jsDelivr), the image AI models (Hugging Face) and LibreOffice for the browser (ZetaOffice). Your files are not sent to these services.',
        ],
      },
      {
        titulo: 'Your rights (LGPD)',
        itens: [
          `${produto.organizacao.nome} is responsible for the site. Since we don’t store your files or create accounts, we don’t keep any personal data about you beyond the hosting provider’s technical logs.`,
          { texto: 'For questions or requests to access, correct or delete data, write to', link: contato },
        ],
      },
    ],
  },
  cookies: {
    titulo: 'Cookies and local storage',
    descricao: comAnuncios
      ? 'What the site stores in your browser, the ad cookies and how to change your choice.'
      : 'What the site stores in your browser and why. We don’t use tracking cookies.',
    secoes: [
      {
        titulo: 'What we store in your browser',
        itens: [
          'Light or dark theme and recently used tools (local storage).',
          'Editor projects, drafts and files being edited (IndexedDB), so you don’t lose your work when you close the tab.',
          ...(comAnuncios ? ['Your choice about personalized ads (local storage).'] : []),
          'None of this is sent to us. Clearing the site data in your browser removes everything.',
        ],
      },
      {
        titulo: 'Cookies',
        itens: comAnuncios
          ? [
              'The site doesn’t set its own cookies. The cookies present belong to Google, which provides the ads, and are only used for personalized ads if you allow it.',
              'To change your choice, use “Ad preferences” in the footer.',
              { texto: 'How Google uses cookies in advertising:', link: { rotulo: 'policies.google.com/technologies/ads', para: 'https://policies.google.com/technologies/ads' } },
            ]
          : [
              'The site doesn’t set cookies, neither for tracking nor for analytics.',
              'When you preview a video from a link, the YouTube player (in privacy-enhanced mode) or the TikTok player is loaded from their site and follows their rules.',
            ],
      },
    ],
  },
  termos: {
    titulo: 'Terms of use',
    descricao: 'Conditions for using the tools: free use, copyright, limits and responsibilities.',
    secoes: [
      {
        titulo: 'Using the tools',
        itens: [
          'The tools are free and provided as is, with no guarantee of availability or of a perfect result with every file.',
          'Converting between different formats may lose features the target format doesn’t support. Check the result before deleting the original.',
          'Size limits depend on your device and are shown in each tool.',
        ],
      },
      {
        titulo: 'Copyright',
        itens: [
          'You are responsible for the content you process. Only use files you have the right to use.',
          'Content downloaded from platforms is still protected by copyright and by each platform’s rules. Download your own videos or content the author allows you to use.',
          'The PDF tools don’t remove passwords from files without the correct password.',
        ],
      },
      {
        titulo: 'Contact',
        itens: [{ texto: 'Questions about these terms:', link: contato }],
      },
    ],
  },
  ...(comAnuncios
    ? {
        publicidade: {
          titulo: 'Advertising',
          descricao: 'How ads work on the site, where they appear, where they never appear and how to choose whether they can be personalized.',
          secoes: [
            {
              titulo: 'Why there are ads',
              itens: ['Ads pay for hosting and let us keep the tools free and with no sign-up.'],
            },
            {
              titulo: 'Where they appear',
              itens: [
                'In spaces separate from the content, always labeled “Advertising”.',
                'Never inside the editors, over the workspace, or while a file is open. Uploads, downloads and exports are never interrupted by ads.',
              ],
            },
            {
              titulo: 'Personalization',
              itens: [
                'You choose whether ads can be personalized with cookies. You can change your choice in “Ad preferences”, in the footer.',
                { texto: 'Details in the', link: { rotulo: 'privacy policy', para: '/privacy' } },
              ],
            },
            {
              titulo: 'Inappropriate ad?',
              itens: [{ texto: 'Send the page address and a description of the ad to', link: contato }],
            },
          ],
        },
      }
    : {}),
}
