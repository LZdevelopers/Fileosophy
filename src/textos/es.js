/**
 * Textos globales de la interfaz en español (neutro latinoamericano). Misma
 * forma que pt.js; src/textos.js entrega la de la lengua de la página.
 */
import { SEM_ANUNCIOS, comum } from './comum.js'

export const produto = {
  ...comum,
  slogan: 'Herramientas de archivos, sin instalar nada',
  descricao:
    `Convierte, comprime y edita videos, audios, imágenes, PDF, documentos y archivos comprimidos directo en el navegador. Gratis, sin registro${SEM_ANUNCIOS ? ' y sin anuncios' : ''}.`,
}

export const textos = {
  pularParaConteudo: 'Ir al contenido',
  buscarFerramenta: 'Buscar herramienta',
  buscarPlaceholder: '¿Qué quieres hacer? Ej.: comprimir PDF, MP4 a GIF',
  semResultados: 'No se encontraron herramientas para esta búsqueda.',
  maisUsadas: 'Más usadas',
  recentes: 'Usadas recientemente',
  limparRecentes: 'Borrar',
  todasAsFerramentas: 'Todas las herramientas',
  verTodas: 'Ver todas',
  temaClaro: 'Usar tema claro',
  temaEscuro: 'Usar tema oscuro',
  menu: 'Menú',
  fechar: 'Cerrar',
  inicio: 'Inicio',
  duvidas: '¿Te quedó alguna duda?',
  relacionadas: 'Herramientas relacionadas',
  guiasRelacionados: 'Guías sobre el tema',
  perguntas: 'Preguntas frecuentes',
  paraQueServe: 'Para qué sirve',
  comoUsar: 'Cómo usar',
  formatosEntrada: 'Acepta',
  formatosSaida: 'Genera',
  noNavegador: 'Procesado en tu navegador',
  noNavegadorDetalhe: 'Tus archivos no salen de tu dispositivo.',
  noServidor: 'Usa nuestro servidor',
  noServidorDetalhe: 'El archivo se sube, se procesa y se borra enseguida. No se guarda nada.',
  carregandoFerramenta: 'Cargando la herramienta…',
}

export const inicio = {
  titulo: ['Todo lo que haces con archivos,', 'en un solo lugar.'],
  subtitulo:
    'Convierte, comprime, corta, une y organiza videos, audios, imágenes, PDF y documentos. Casi todo funciona en tu navegador: rápido, gratis y sin enviar tus archivos a nadie.',
  explorar: (n) => `Explorar las ${n} herramientas`,
  seloPrivacidade: '100% en el navegador • Sin subidas',
  soltar: {
    janela: 'Convertidor',
    titulo: 'Suelta un archivo aquí o',
    escolher: 'elige uno',
    rotulo: 'Elegir archivos para convertir',
    local: 'en tu navegador',
    convertendo: 'convirtiendo…',
    pronto: 'listo',
  },
  tudo: {
    titulo: (n) => `${n} herramientas para todo lo que necesitas`,
    texto: 'El poder que antes era solo de los programas profesionales, ahora en tus manos: edita videos, comprime imágenes, une PDF, descarga de YouTube y de TikTok sin marca de agua y mucho más. Gratis y sin instalar nada.',
    destaques: [
      { slug: 'video/editor', cor: 'video', glifo: 'video', titulo: 'Editor de video completo', texto: 'Clips, texto, música, transiciones y filtros, como en una aplicación.' },
      { slug: 'video/baixar', cor: 'video', glifo: 'baixar', titulo: 'Descarga de YouTube y TikTok', texto: 'En MP4 o MP3, y TikTok sin marca de agua.' },
      { slug: 'audio/editor', cor: 'audio', glifo: 'audio', titulo: 'Editor de audio', texto: 'Corta con fade, ajusta el volumen, quita silencios y acelera.' },
      { slug: 'pdf/editor', cor: 'pdf', glifo: 'pdf', titulo: 'Editor de PDF', texto: 'Organiza, une, anota, firma y numera en una sola pantalla.' },
    ],
  },
  categorias: {
    titulo: 'Un universo de herramientas, cada una en su órbita',
    texto: 'Como los astros en el cielo, cada tipo de archivo sigue su camino: video, audio, imágenes, PDF y documentos, cada uno en su lugar, sin caos. Elige una categoría y mira todo lo que puedes hacer con ella.',
    quantas: (n) => `${n} ${n === 1 ? 'herramienta' : 'herramientas'}`,
  },
  privacidade: {
    titulo: 'Tu privacidad primero',
    texto: 'Tus archivos se quedan en tu dispositivo. Casi todo se procesa en el propio navegador, y no se envía nada a servidores, salvo cuando la herramienta lo necesita y te avisa antes.',
  },
  principios: [
    {
      glifo: 'cadeado',
      titulo: 'Privado por defecto',
      texto: 'La mayoría de las herramientas procesa todo en tu navegador. Cuando una necesita el servidor, la página te avisa antes.',
    },
    {
      glifo: 'raio',
      titulo: 'Rápido en tu dispositivo',
      texto: 'Usa WebAssembly y la aceleración de video del navegador. Nada de esperar en la fila de un servidor.',
    },
    {
      glifo: 'coracao',
      titulo: 'Gratis de verdad',
      texto: `Sin registro, ${SEM_ANUNCIOS ? 'sin anuncios, ' : ''}sin marca de agua en el resultado y sin límites artificiales para venderte una suscripción.`,
    },
  ],
}

export const rodape = {
  frase: 'Herramientas de archivos gratuitas, privadas y honestas sobre lo que hacen.',
  links: [
    { rotulo: 'Guías', pagina: 'guias' },
    { rotulo: 'Documentación', pagina: 'documentacao' },
  ],
  institucionais: [
    { rotulo: 'Acerca de', pagina: 'sobre' },
    { rotulo: 'Contacto', pagina: 'contato' },
    { rotulo: 'Privacidad', pagina: 'privacidade' },
    { rotulo: 'Cookies', pagina: 'cookies' },
    { rotulo: 'Términos de uso', pagina: 'termos' },
    ...(SEM_ANUNCIOS ? [] : [{ rotulo: 'Publicidad', pagina: 'publicidade' }]),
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
    titulo: `Acerca de ${produto.nome}`,
    descricao: `Qué es ${produto.nome}, cómo funcionan las herramientas en tu navegador, quién mantiene el sitio y cómo sigue siendo gratuito.`,
    secoes: [
      {
        titulo: 'Qué es',
        itens: [
          `${produto.nome} reúne herramientas para lo que se hace con archivos todos los días: convertir, comprimir, cortar, unir, editar y organizar videos, audios, imágenes, PDF, documentos y archivos comprimidos.`,
          'Cada herramienta tiene su página, con lo que hace, los formatos que acepta y las dudas más comunes. No hace falta instalar programas ni crear una cuenta.',
        ],
      },
      {
        titulo: 'Cómo funciona',
        itens: [
          'Casi todo funciona en tu propio navegador, con WebAssembly y la aceleración de video del dispositivo. En esos casos el archivo no sale de tu dispositivo: la página muestra “Procesado en tu navegador”.',
          'La descarga de videos y música por enlace es la excepción: el enlace pasa por nuestro servidor para buscar el archivo, y la página avisa “Usa nuestro servidor”. No se guarda nada.',
          { texto: 'Los detalles de cada herramienta, los límites y los atajos están en la', link: { rotulo: 'documentación', para: '/docs' } },
        ],
      },
      {
        titulo: 'Quién lo hace',
        itens: [
          { texto: `${produto.nome} es un proyecto de ${produto.organizacao.nome}, que desarrolla sitios web y sistemas.`, link: { rotulo: 'Conoce LZdev', para: produto.organizacao.site } },
          { texto: 'Sugerencias, errores y pedidos de herramientas son bienvenidos:', link: contato },
        ],
      },
      {
        titulo: 'Gratuito',
        itens: [
          comAnuncios
            ? 'Las herramientas son gratuitas y sin registro. Para pagar el hosting, el sitio muestra anuncios en áreas separadas del contenido, nunca dentro de los editores ni mientras trabajas en un archivo.'
            : 'Las herramientas son gratuitas, sin registro y sin anuncios. Como el procesamiento ocurre en tu dispositivo, el costo de mantener el sitio es bajo.',
          'El resultado sale sin marca de agua, y los únicos límites son los de tu dispositivo (memoria y espacio).',
        ],
      },
    ],
  },
  contato: {
    titulo: 'Contacto',
    descricao: `Habla con el equipo de ${produto.nome}: soporte, errores en herramientas, sugerencias y temas de privacidad.`,
    secoes: [
      {
        titulo: 'Escríbenos',
        itens: [
          { texto: 'Correo de soporte, sugerencias y privacidad:', link: contato },
          { texto: `${produto.nome} es mantenido por ${produto.organizacao.nome}:`, link: { rotulo: 'lzdev.com.br', para: produto.organizacao.site } },
        ],
      },
      {
        titulo: 'Para reportar un error',
        itens: [
          'Dinos qué herramienta usaste (la dirección de la página ayuda), qué esperabas y qué pasó.',
          'Indica el navegador y el dispositivo (ej.: Chrome en Windows, Safari en iPhone) y el tipo y el tamaño del archivo.',
          'No envíes archivos confidenciales por correo. Si el error depende de un archivo, intenta reproducirlo con un archivo de prueba.',
        ],
      },
    ],
  },
  privacidade: {
    titulo: 'Privacidad',
    descricao: 'Cómo tratamos tus archivos y datos: qué funciona en el navegador, qué pasa por el servidor, qué queda en tu dispositivo y qué nunca guardamos.',
    secoes: [
      {
        titulo: 'Tus archivos',
        itens: [
          'Casi todas las herramientas procesan los archivos en tu propio navegador. En esos casos el archivo nunca sale de tu dispositivo; la página de la herramienta muestra “Procesado en tu navegador”.',
          'La descarga de videos y música por enlace usa el servidor y muestra “Usa nuestro servidor”. El enlace se envía a nuestra función, que busca el archivo en la plataforma (YouTube o TikTok). Cuando YouTube bloquea nuestro servidor, el enlace va a un servicio asociado (contratado a través de la plataforma RapidAPI), que prepara el archivo. No guardamos los enlaces ni los archivos.',
          'No tenemos una base de datos de archivos y no usamos tus archivos para ningún otro fin.',
        ],
      },
      {
        titulo: 'Lo que queda en tu dispositivo',
        itens: [
          'Las preferencias (tema y herramientas usadas recientemente) quedan en el almacenamiento local del navegador.',
          'Los proyectos de los editores y los borradores quedan en la base de datos del propio navegador (IndexedDB), para que sigas donde lo dejaste. Puedes eliminarlos en “Mis proyectos” o borrando los datos del sitio en el navegador.',
          { texto: 'Los detalles de lo que se guarda y de las cookies están en la', link: { rotulo: 'política de cookies', para: '/cookies' } },
        ],
      },
      {
        titulo: 'Datos de uso',
        itens: [
          comAnuncios
            ? 'No usamos herramientas de análisis de terceros. Los anuncios los sirve Google, que puede usar cookies según lo que elijas (ver Publicidad).'
            : 'No usamos cookies de rastreo, anuncios ni herramientas de análisis de terceros.',
          'El hosting (Vercel) registra datos técnicos de cada acceso, como la dirección IP y el navegador, por poco tiempo, por seguridad y para el funcionamiento del sitio.',
        ],
      },
      ...(comAnuncios
        ? [
            {
              titulo: 'Publicidad',
              itens: [
                'Los anuncios los proporciona Google AdSense. Con tu permiso, Google y sus socios pueden usar cookies para mostrar anuncios según tus visitas a este y a otros sitios. Sin él, los anuncios no son personalizados (Google igual usa cookies para limitar repeticiones y evitar fraudes).',
                { texto: 'Puedes cambiar tu elección en cualquier momento en “Preferencias de anuncios”, en el pie de página, y administrar los anuncios personalizados en', link: { rotulo: 'adssettings.google.com', para: 'https://adssettings.google.com' } },
                { texto: 'Cómo usa Google los datos en los sitios asociados:', link: { rotulo: 'policies.google.com/technologies/partner-sites', para: 'https://policies.google.com/technologies/partner-sites' } },
              ],
            },
          ]
        : []),
      {
        titulo: 'Servicios de terceros',
        itens: [
          'Los reproductores de YouTube y de TikTok, en la vista previa de enlaces, se cargan desde los dominios de esas empresas y siguen sus políticas.',
          'Algunos programas se descargan la primera vez que usas la herramienta: ffmpeg y los idiomas del OCR (jsDelivr), los modelos de IA de imagen (Hugging Face) y LibreOffice para el navegador (ZetaOffice). Tus archivos no se envían a esos servicios.',
        ],
      },
      {
        titulo: 'Tus derechos (LGPD)',
        itens: [
          `${produto.organizacao.nome} es la responsable del sitio. Como no guardamos tus archivos ni creamos cuentas, no conservamos datos personales tuyos más allá de los registros técnicos del hosting.`,
          { texto: 'Para dudas o pedidos de acceso, corrección o eliminación de datos, escribe a', link: contato },
        ],
      },
    ],
  },
  cookies: {
    titulo: 'Cookies y almacenamiento local',
    descricao: comAnuncios
      ? 'Lo que el sitio guarda en tu navegador, las cookies de los anuncios y cómo cambiar tu elección.'
      : 'Lo que el sitio guarda en tu navegador y por qué. No usamos cookies de rastreo.',
    secoes: [
      {
        titulo: 'Lo que guardamos en tu navegador',
        itens: [
          'Tema claro u oscuro y herramientas usadas recientemente (almacenamiento local).',
          'Proyectos de los editores, borradores y archivos en edición (IndexedDB), para que no pierdas el trabajo al cerrar la pestaña.',
          ...(comAnuncios ? ['Tu elección sobre los anuncios personalizados (almacenamiento local).'] : []),
          'Nada de esto se nos envía. Borrar los datos del sitio en el navegador elimina todo.',
        ],
      },
      {
        titulo: 'Cookies',
        itens: comAnuncios
          ? [
              'El sitio no crea cookies propias. Las cookies que hay son de Google, que proporciona los anuncios, y solo se usan para anuncios personalizados si lo permites.',
              'Para cambiar tu elección, usa “Preferencias de anuncios” en el pie de página.',
              { texto: 'Cómo usa Google las cookies en la publicidad:', link: { rotulo: 'policies.google.com/technologies/ads', para: 'https://policies.google.com/technologies/ads' } },
            ]
          : [
              'El sitio no crea cookies, ni de rastreo ni de análisis.',
              'Al ver la vista previa de un video por enlace, el reproductor de YouTube (en modo de privacidad mejorada) o el de TikTok se carga desde su sitio y sigue sus reglas.',
            ],
      },
    ],
  },
  termos: {
    titulo: 'Términos de uso',
    descricao: 'Condiciones de uso de las herramientas: uso gratuito, derechos de autor, límites y responsabilidades.',
    secoes: [
      {
        titulo: 'Uso de las herramientas',
        itens: [
          'Las herramientas son gratuitas y se ofrecen tal como están, sin garantía de disponibilidad ni de un resultado perfecto con todos los archivos.',
          'Las conversiones entre formatos distintos pueden perder funciones que el formato de destino no admite. Revisa el resultado antes de borrar el original.',
          'Los límites de tamaño dependen de tu dispositivo y se indican en cada herramienta.',
        ],
      },
      {
        titulo: 'Derechos de autor',
        itens: [
          'Eres responsable del contenido que procesas. Usa solo archivos que tengas derecho a usar.',
          'El contenido descargado de plataformas sigue protegido por derechos de autor y por las reglas de cada plataforma. Descarga tus propios videos o contenido que el autor permita usar.',
          'Las herramientas de PDF no quitan contraseñas de archivos sin la contraseña correcta.',
        ],
      },
      {
        titulo: 'Contacto',
        itens: [{ texto: 'Dudas sobre estos términos:', link: contato }],
      },
    ],
  },
  ...(comAnuncios
    ? {
        publicidade: {
          titulo: 'Publicidad',
          descricao: 'Cómo funcionan los anuncios en el sitio, dónde aparecen, dónde nunca aparecen y cómo elegir si pueden ser personalizados.',
          secoes: [
            {
              titulo: 'Por qué hay anuncios',
              itens: ['Los anuncios pagan el hosting y permiten mantener las herramientas gratuitas y sin registro.'],
            },
            {
              titulo: 'Dónde aparecen',
              itens: [
                'En espacios separados del contenido, siempre con la etiqueta “Publicidad”.',
                'Nunca dentro de los editores, sobre el área de trabajo ni mientras hay un archivo abierto. Las subidas, descargas y exportaciones no se interrumpen con anuncios.',
              ],
            },
            {
              titulo: 'Personalización',
              itens: [
                'Tú eliges si los anuncios pueden personalizarse con cookies. Puedes cambiar tu elección en “Preferencias de anuncios”, en el pie de página.',
                { texto: 'Detalles en la', link: { rotulo: 'política de privacidad', para: '/privacy' } },
              ],
            },
            {
              titulo: '¿Anuncio inapropiado?',
              itens: [{ texto: 'Envía la dirección de la página y una descripción del anuncio a', link: contato }],
            },
          ],
        },
      }
    : {}),
}
