/**
 * Catálogo da plataforma: categorias e ferramentas.
 *
 * É a fonte única de verdade para a navegação, a busca, as páginas de
 * categoria, os metadados de SEO, o sitemap e a pré-renderização. Uma
 * ferramenta SÓ entra aqui quando está implementada de verdade — nada de
 * "em breve" com interface fingindo funcionar.
 *
 * Cada entrada é uma página do site e conta como uma ferramenta (a contagem
 * do site é o tamanho desta lista: o que aparece no menu, conta).
 *
 * Campos de uma ferramenta:
 *   slug       id interno estável, "categoria/nome" (em português). Os projetos
 *              e o que fica salvo no navegador usam o slug: NÃO mudar.
 *   rota       endereço público, em inglês: "pdf/merge" → /pdf/merge. Trocar
 *              é seguro: o endereço antigo vira redirecionamento sozinho
 *              (APELIDOS; rode node dev/vercel-rotas.mjs para o vercel.json).
 *   editor     (páginas de editor) slug do editor que esta página abre, já em
 *   abre       { ferramenta, topico?, … }: o editor começa nessa ferramenta.
 *              A página herda do editor o código, a tela cheia e o isolamento.
 *   isolada    página com isolamento entre origens (COOP/COEP): IA com várias
 *              threads, LibreOffice. Entrar ou sair dela recarrega a página.
 *   libreoffice  carrega o LibreOffice do navegador (CSP com o zetaoffice)
 *   grupo      grupo dentro da categoria (só nas que têm `grupos`)
 *   modulo     arquivo em src/ferramentas/ que exporta o componente (default)
 *   predef     props extras para o componente (páginas que reaproveitam o
 *              mesmo motor com outro ponto de partida, como "MP4 para GIF")
 *   nome       nome curto (cartões, menu, busca)
 *   titulo     <h1> e <title>
 *   resumo     uma linha para os cartões
 *   descricao  meta description (até ~160 caracteres)
 *   termos     sinônimos para a busca
 *   icone      nome do ícone (src/componentes/Icone.jsx)
 *   servidor   true quando o arquivo vai ao servidor (a página avisa)
 *   servidorDetalhe  o que exatamente passa pelo servidor (opcional)
 *   popular    aparece em "Mais usadas" na página inicial
 *   novo       mostra o selo "Novo" no cartão
 *   telaCheia  editor que ocupa a tela inteira (largura toda, título compacto)
 *   perguntas  perguntas frequentes da página [{ p, r }]
 *   requer     recurso de infraestrutura necessário (ex.: 'documentos' = serviço
 *              LibreOffice). Sem o recurso ativo no build, a ferramenta NÃO aparece.
 */

/** Recursos ativos neste build (variáveis VITE_*). */
const RECURSOS = {
  documentos: import.meta.env?.VITE_DOCUMENTOS === '1',
}

export const categorias = [
  {
    id: 'video',
    rota: 'video',
    nome: 'Vídeo',
    titulo: 'Ferramentas de vídeo',
    descricao: 'Baixe do YouTube e do TikTok, edite com vários clipes, texto e música, comprima, junte e divida — direto no navegador.',
    icone: 'video',
    grupos: [
      { id: 'editar', nome: 'Editar' },
      { id: 'ajustar', nome: 'Velocidade e cor' },
      { id: 'criar', nome: 'Texto, som e efeitos' },
      { id: 'arquivo', nome: 'Baixar e comprimir' },
    ],
    ordem: ['video/cortar', 'video/recortar', 'video/girar', 'video/juntar-dividir', 'video/velocidade', 'video/filtros', 'video/texto', 'video/musica', 'video/censurar', 'video/fundo-verde', 'video/baixar', 'video/comprimir'],
  },
  {
    id: 'audio',
    rota: 'audio',
    nome: 'Áudio',
    titulo: 'Ferramentas de áudio',
    descricao: 'Edite, grave sua voz, limpe ruído, junte e divida áudios e edite as tags e a capa de músicas.',
    icone: 'audio',
    grupos: [
      { id: 'editar', nome: 'Editar' },
      { id: 'som', nome: 'Som e voz' },
      { id: 'gravar', nome: 'Gravar e baixar' },
      { id: 'musica', nome: 'Música' },
    ],
    ordem: ['audio/cortar', 'audio/juntar-dividir', 'audio/velocidade', 'audio/volume', 'audio/melhorar-voz', 'audio/voz', 'audio/equalizador', 'audio/efeitos', 'audio/gravador', 'audio/baixar', 'audio/bpm', 'audio/tags'],
  },
  {
    id: 'imagem',
    rota: 'image',
    nome: 'Imagens',
    titulo: 'Ferramentas de imagem',
    descricao: 'Converta, comprima, redimensione, recorte e ajuste imagens em lote, sem enviar nada para servidores.',
    icone: 'imagem',
    grupos: [
      { id: 'editar', nome: 'Editar' },
      { id: 'retoque', nome: 'Retoque' },
      { id: 'otimizar', nome: 'Otimizar' },
      { id: 'criar', nome: 'Criar' },
    ],
    ordem: ['imagem/recortar', 'imagem/redimensionar', 'imagem/girar', 'imagem/filtros', 'imagem/texto', 'imagem/remover-fundo', 'imagem/apagar-objeto', 'imagem/desfocar-fundo', 'imagem/pixelar', 'imagem/comprimir', 'imagem/metadados', 'imagem/favicon', 'imagem/miniatura', 'imagem/cores'],
  },
  {
    id: 'pdf',
    rota: 'pdf',
    nome: 'PDF',
    titulo: 'Ferramentas de PDF',
    descricao: 'Una, divida, organize, comprima, proteja e converta PDFs. Tudo processado no seu navegador.',
    icone: 'pdf',
    // As ferramentas e os atalhos do editor (ATALHOS) aparecem nestes grupos.
    grupos: [
      { id: 'organizar', nome: 'Organizar' },
      { id: 'otimizar', nome: 'Otimizar' },
      { id: 'seguranca', nome: 'Segurança' },
      { id: 'conteudo', nome: 'Conteúdo' },
    ],
    // Ordem dentro dos grupos (o que não está aqui vem depois).
    ordem: ['pdf/unir', 'pdf/dividir', 'pdf/organizar', 'pdf/comparar', 'pdf/comprimir', 'pdf/metadados', 'pdf/senha', 'pdf/assinatura-digital', 'pdf/assinar', 'pdf/extrair-imagens', 'pdf/ocr', 'pdf/numerar', 'pdf/marca-dagua', 'pdf/preencher'],
  },
  {
    id: 'documentos',
    rota: 'documents',
    nome: 'Documentos',
    titulo: 'Ferramentas de documentos',
    descricao: 'Edite DOCX e ODT com o layout do arquivo, converta documentos para PDF e entre si, transforme Markdown em HTML e conte palavras.',
    icone: 'documentos',
  },
  {
    id: 'compactados',
    rota: 'archives',
    nome: 'Compactados',
    titulo: 'Arquivos compactados',
    descricao: 'Crie ZIP e 7Z com senha, extraia ZIP, RAR, 7Z, TAR e GZ e veja o conteúdo antes de extrair.',
    icone: 'compactados',
  },
  {
    id: 'utilitarios',
    rota: 'utilities',
    nome: 'Utilitários',
    titulo: 'Utilitários de arquivos',
    descricao: 'QR Code, hashes MD5 e SHA, identificador de formato, comparador de arquivos e outras ferramentas rápidas.',
    icone: 'utilitarios',
  },
]

const TODAS = [
  // ─── Conversor único (todos os tipos de arquivo) ──────────────────────────
  {
    slug: 'converter',
    rota: 'convert',
    modulo: 'conversor/converter',
    isolada: true,
    libreoffice: true,
    nome: 'Converter arquivos',
    titulo: 'Conversor de arquivos online',
    resumo: 'Solte qualquer arquivo e escolha o formato: vídeo, áudio, imagem, PDF, documento.',
    descricao: 'Converta vídeos, áudios, imagens, PDFs, documentos e compactados: solte o arquivo, o formato é reconhecido e você escolhe para qual converter. Grátis.',
    termos: [
      'converter', 'conversor', 'formato', 'mp4', 'webm', 'mov', 'mkv', 'avi', 'gif', 'mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'opus',
      'jpg', 'jpeg', 'png', 'webp', 'avif', 'svg', 'bmp', 'pdf', 'word', 'docx', 'doc', 'odt', 'rtf', 'txt', 'html', 'markdown',
      'zip', 'rar', '7z', 'tar', 'vídeo para mp3', 'mp4 para mp3', 'vídeo para gif', 'gif para mp4', 'png para jpg', 'webp para png',
      'pdf para jpg', 'jpg para pdf', 'imagem para pdf', 'word para pdf', 'docx para pdf', 'rar para zip', 'extrair áudio',
      'pdf para word', 'pdf para docx', 'pdf para odt', 'pdf para powerpoint', 'pdf para pptx', 'pdf para excel', 'pdf para xlsx',
      'pdf para svg', 'txt para pdf', 'svg para pdf', 'pptx', 'xlsx', 'powerpoint', 'excel',
    ],
    icone: 'conversor',
    popular: true,
    perguntas: [
      { p: 'Meus arquivos são enviados para algum servidor?', r: 'Vídeos, áudios, imagens, PDFs, textos e compactados são convertidos no seu próprio aparelho e não saem dele. Só documentos do Office (DOCX, ODT, RTF…) vão ao nosso servidor, onde o LibreOffice converte e apaga o arquivo na hora.' },
      { p: 'Quais formatos posso converter?', r: 'Vídeo (MP4, MOV, MKV, WebM, AVI, GIF…), áudio (MP3, WAV, M4A, FLAC, OGG, OPUS…), imagem (JPG, PNG, WebP, AVIF, SVG, GIF…), PDF (para Word, ODT, PowerPoint, Excel, imagem, SVG ou texto), TXT para PDF, documentos (DOCX, ODT, RTF, Markdown) e compactados (ZIP, RAR, 7Z, TAR).' },
      { p: 'Converter PDF em Word, PowerPoint ou Excel fica igual ao PDF?', r: 'Depende do destino. No PowerPoint, o modo “Equilibrado” fica quase igual e deixa o texto editável; “Fidelidade visual” fica idêntico, mas como imagem. No Word e no ODT, o texto, as imagens e as tabelas simples ficam editáveis, mas desenhos e colunas não são recriados. No Excel, as tabelas viram linhas e colunas. Antes de converter, mostramos o que pode mudar.' },
      { p: 'Tem limite de tamanho?', r: 'O limite é a memória do aparelho: vídeos até cerca de 2 GB, imagens até 60 MB. Documentos convertidos no servidor vão até 4,4 MB.' },
    ],
  },
  // ─── Vídeo ────────────────────────────────────────────────────────────────
  {
    slug: 'video/baixar',
    rota: 'video/download',
    grupo: 'arquivo',
    modulo: 'video/baixar',
    nome: 'Baixar vídeo',
    titulo: 'Baixar vídeos do YouTube e do TikTok',
    resumo: 'Cole o link e baixe em MP4 ou MP3. TikTok sem marca d’água.',
    descricao: 'Baixe vídeos do YouTube e do TikTok pelo link: MP4 até 4K, MP3, miniatura e TikTok sem marca d’água. Grátis e sem cadastro.',
    termos: ['download', 'youtube', 'tiktok', 'mp3', 'mp4', 'link', 'url', 'marca d’água', 'shorts', 'baixar música'],
    icone: 'baixar',
    servidor: true,
    servidorDetalhe: 'O link passa pelo nosso servidor para buscar o vídeo. Nada fica guardado.',
    popular: true,
    perguntas: [
      { p: 'O vídeo do TikTok sai sem marca d’água?', r: 'Sim. Baixamos o arquivo original, sem a marca d’água e sem o @ do app.' },
      { p: 'Posso usar o que eu baixar como quiser?', r: 'Não necessariamente. Direitos autorais continuam valendo: baixe seus próprios vídeos ou conteúdo que o autor permite usar.' },
    ],
  },
  {
    slug: 'video/comprimir',
    rota: 'video/compress',
    grupo: 'arquivo',
    modulo: 'video/comprimir',
    nome: 'Comprimir vídeo',
    titulo: 'Comprimir vídeo: reduzir o tamanho',
    resumo: 'Por nível ou para caber num tamanho, como 16 MB.',
    descricao: 'Reduza o tamanho de vídeos por nível de compressão ou para caber num limite, como os 16 MB do WhatsApp. Direto no navegador.',
    termos: ['comprimir', 'reduzir', 'diminuir', 'tamanho', 'mb', 'whatsapp', 'email', 'pesado'],
    icone: 'comprimir',
    popular: true,
  },
  {
    slug: 'video/editor',
    rota: 'video/editor',
    modulo: 'video/editor',
    telaCheia: true,
    nome: 'Editor de vídeo',
    novo: true,
    titulo: 'Editor de vídeo online: cortar, juntar, texto e música',
    resumo: 'Timeline com vídeos, imagens e GIFs, crop, camadas, texto, blur e áudio.',
    descricao: 'Timeline com vídeos, imagens e GIFs: trim, crop, velocidade, camadas, texto com várias fontes, blur e áudio (noise reduction, LUFS, ducking). Prévia ao vivo.',
    termos: ['editar', 'editor', 'juntar', 'cortar', 'aparar', 'dividir', 'recortar', 'crop', 'proporção', 'vertical', 'reels', 'velocidade', 'acelerar', 'câmera lenta', 'texto', 'legenda', 'logo', 'marca d’água', 'picture in picture', 'desfoque', 'borrar rosto', 'música', 'trilha', 'girar', 'cores', 'fade', 'capcut', 'trim', 'blur', 'pixelate', 'mosaico', 'chroma key', 'fonte', 'ducking', 'loudness', 'ruído', 'imagem', 'gif', 'slideshow'],
    icone: 'editor',
    popular: true,
  },  // Páginas do Editor de vídeo: cada uma abre o editor já na ferramenta certa.
  {
    slug: 'video/cortar',
    rota: 'video/trim',
    editor: 'video/editor',
    abre: { ferramenta: 'cortar' },
    grupo: 'editar',
    nome: 'Cortar vídeo',
    titulo: 'Cortar vídeo: tirar o começo, o fim ou um trecho',
    resumo: 'Escolha o trecho que fica, divida e tire partes.',
    descricao: 'Corte o começo e o fim de um vídeo ou tire trechos do meio: escolha o trecho na linha do tempo, divida e baixe em MP4. Grátis e no navegador.',
    termos: ['cortar', 'cortar video', 'aparar', 'trim', 'trecho', 'tirar parte', 'encurtar', 'dividir'],
    icone: 'cortar',
  },
  {
    slug: 'video/recortar',
    rota: 'video/crop',
    editor: 'video/editor',
    abre: { ferramenta: 'transformar', topicos: { transformar: 'recortar' } },
    grupo: 'editar',
    nome: 'Recortar vídeo',
    titulo: 'Recortar vídeo: tirar bordas e mudar o formato da tela',
    resumo: 'Tire as bordas e deixe vertical, quadrado ou 16:9.',
    descricao: 'Recorte a imagem do vídeo para tirar bordas, tarjas pretas ou o que não quer mostrar, e escolha o formato da tela: vertical, quadrado ou 16:9. No navegador.',
    termos: ['recortar', 'crop', 'bordas', 'tarja preta', 'proporcao', 'vertical', 'quadrado', 'reels', 'tiktok', 'formato'],
    icone: 'recortar',
  },
  {
    slug: 'video/girar',
    rota: 'video/rotate',
    editor: 'video/editor',
    abre: { ferramenta: 'transformar', topicos: { transformar: 'girar' } },
    grupo: 'editar',
    nome: 'Girar vídeo',
    titulo: 'Girar vídeo e espelhar',
    resumo: 'Endireite vídeos gravados de lado e espelhe.',
    descricao: 'Gire vídeos gravados de lado ou de cabeça para baixo e espelhe a imagem. Baixe em MP4, grátis, sem marca d’água e direto no navegador.',
    termos: ['girar', 'rotacionar', 'virar', 'de lado', 'deitado', 'espelhar', 'inverter', 'cabeca para baixo'],
    icone: 'girar',
  },
  {
    slug: 'video/velocidade',
    rota: 'video/change-speed',
    editor: 'video/editor',
    abre: { ferramenta: 'velocidade' },
    grupo: 'ajustar',
    nome: 'Mudar velocidade do vídeo',
    titulo: 'Acelerar vídeo ou deixar em câmera lenta',
    resumo: 'Câmera lenta, acelerar, curvas de velocidade e reverso.',
    descricao: 'Acelere um vídeo ou deixe em câmera lenta, com velocidade constante ou em curva, e faça tocar de trás para frente. Grátis e direto no navegador.',
    termos: ['velocidade', 'acelerar', 'camera lenta', 'slow motion', 'timelapse', 'mais rapido', 'mais devagar', 'reverso', 'de tras para frente'],
    icone: 'velocidade',
  },
  {
    slug: 'video/texto',
    rota: 'video/add-text',
    editor: 'video/editor',
    abre: { ferramenta: 'texto' },
    grupo: 'criar',
    nome: 'Colocar texto no vídeo',
    titulo: 'Colocar texto e legenda em vídeo',
    resumo: 'Títulos e legendas com várias fontes e animações.',
    descricao: 'Escreva títulos e legendas no vídeo com várias fontes, contorno, sombra e animação de entrada e saída, ou importe um arquivo .srt. No navegador.',
    termos: ['texto', 'escrever', 'legenda', 'legendar', 'titulo', 'srt', 'fonte', 'letreiro', 'caption'],
    icone: 'tipo',
  },
  {
    slug: 'video/musica',
    rota: 'video/add-music',
    editor: 'video/editor',
    abre: { ferramenta: 'audio', topicos: { 'audio-video': 'trilhas' } },
    grupo: 'criar',
    nome: 'Colocar música no vídeo',
    titulo: 'Colocar música, narração e efeitos sonoros em vídeo',
    resumo: 'Música de fundo e narração, com o volume ajustado.',
    descricao: 'Coloque uma música de fundo, uma narração ou efeitos sonoros no vídeo e deixe a música abaixar sozinha quando alguém fala (ducking). No navegador.',
    termos: ['musica', 'colocar musica', 'trilha sonora', 'som', 'audio', 'narracao', 'efeito sonoro', 'ducking', 'musica de fundo'],
    icone: 'musica',
  },
  {
    slug: 'video/filtros',
    rota: 'video/filters',
    editor: 'video/editor',
    abre: { ferramenta: 'filtros' },
    grupo: 'ajustar',
    nome: 'Filtros de vídeo',
    titulo: 'Filtros de vídeo e ajuste de brilho, contraste e cor',
    resumo: 'Filtros prontos e ajustes de luz, cor e detalhe.',
    descricao: 'Aplique filtros prontos ao vídeo ou ajuste brilho, contraste, saturação e cor à mão, vendo o resultado ao vivo. Grátis e direto no navegador.',
    termos: ['filtro', 'filtros', 'cor', 'brilho', 'contraste', 'saturacao', 'preto e branco', 'vintage', 'clarear', 'escurecer'],
    icone: 'filtro',
  },
  {
    slug: 'video/censurar',
    rota: 'video/blur',
    editor: 'video/editor',
    abre: { ferramenta: 'elementos', topicos: { elementos: 'censura' } },
    grupo: 'criar',
    nome: 'Desfocar parte do vídeo',
    titulo: 'Desfocar rosto ou placa em vídeo (pixelar e tarja)',
    resumo: 'Pixele, desfoque ou tarje uma área do vídeo.',
    descricao: 'Esconda rostos, placas e dados no vídeo: pixele, desfoque ou cubra com uma tarja a área que escolher, pelo tempo que quiser. No navegador.',
    termos: ['desfocar', 'borrar', 'borrar rosto', 'desfocar rosto', 'pixelar', 'censurar', 'tarja', 'esconder placa', 'blur', 'mosaico'],
    icone: 'censura',
  },
  {
    slug: 'video/fundo-verde',
    rota: 'video/green-screen',
    editor: 'video/editor',
    abre: { ferramenta: 'fundo' },
    grupo: 'criar',
    nome: 'Trocar fundo verde',
    titulo: 'Chroma key: tirar o fundo verde do vídeo',
    resumo: 'Tire o fundo verde e troque por imagem ou vídeo.',
    descricao: 'Tire o fundo verde (ou de outra cor) do vídeo com chroma key e coloque uma imagem ou outro vídeo no lugar. Grátis e direto no navegador.',
    termos: ['chroma key', 'fundo verde', 'tela verde', 'green screen', 'tirar fundo', 'remover fundo', 'trocar fundo'],
    icone: 'borracha',
  },

  {
    slug: 'video/juntar-dividir',
    rota: 'video/merge-split',
    grupo: 'editar',
    modulo: 'video/juntar-dividir',
    nome: 'Juntar e dividir vídeos',
    titulo: 'Juntar vídeos ou dividir um vídeo em partes',
    resumo: 'Una vários vídeos ou corte um em partes.',
    descricao: 'Junte vários vídeos em um, mesmo de tamanhos diferentes, ou divida um vídeo em partes iguais, a cada X segundos ou em tempos escolhidos.',
    termos: ['juntar', 'unir', 'mesclar', 'emendar', 'dividir', 'separar', 'partes', 'stories', 'segmentar'],
    icone: 'unir',
  },

  // ─── Áudio ────────────────────────────────────────────────────────────────
  {
    slug: 'audio/baixar',
    rota: 'audio/download',
    grupo: 'gravar',
    modulo: 'video/baixar',
    predef: { tipoInicial: 'audio' },
    nome: 'Baixar música (MP3)',
    titulo: 'Baixar música do YouTube e do TikTok em MP3',
    resumo: 'Cole o link e baixe só o áudio, em MP3 ou M4A.',
    descricao: 'Baixe o áudio de vídeos do YouTube e do TikTok em MP3 pelo link: cole o endereço e salve a música ou o podcast. Grátis e sem cadastro.',
    termos: ['youtube para mp3', 'youtube mp3', 'tiktok mp3', 'baixar música', 'baixar áudio', 'converter youtube', 'mp3', 'm4a', 'música', 'podcast', 'link'],
    icone: 'baixar',
    servidor: true,
    servidorDetalhe: 'O link passa pelo nosso servidor para buscar o vídeo. Nada fica guardado.',
    perguntas: [
      { p: 'Também dá para baixar o vídeo?', r: 'Sim: no resultado, a aba “Vídeo (MP4)” tem todas as qualidades. É a mesma ferramenta do Baixar vídeo.' },
      { p: 'Posso usar o que eu baixar como quiser?', r: 'Não necessariamente. Direitos autorais continuam valendo: baixe seus próprios vídeos ou conteúdo que o autor permite usar.' },
    ],
  },
  {
    slug: 'audio/editor',
    rota: 'audio/editor',
    modulo: 'audio/editor',
    telaCheia: true,
    nome: 'Editor de áudio',
    titulo: 'Editor de áudio online: cortar, efeitos e várias faixas',
    resumo: 'Corte, efeitos de voz, EQ, limpeza, gravação e mixagem.',
    descricao: 'Corte e junte áudios em várias faixas, mude velocidade e tom, aplique efeitos de voz, EQ e redução de ruído, grave do microfone e exporte em MP3, WAV, OGG ou FLAC.',
    termos: ['cortar', 'aparar', 'toque', 'ringtone', 'fade', 'volume', 'normalizar', 'silêncio', 'velocidade', 'acelerar', 'podcast', 'efeitos', 'voz', 'robô', 'eco', 'reverb', 'equalizador', 'eq', 'tom', 'pitch', 'multipista', 'mixar', 'gravar', 'ruído'],
    icone: 'editor',
    popular: true,
  },  // Páginas do Editor de áudio: cada uma abre o editor já na ferramenta certa.
  {
    slug: 'audio/cortar',
    rota: 'audio/trim',
    editor: 'audio/editor',
    abre: { ferramenta: 'editar' },
    grupo: 'editar',
    nome: 'Cortar áudio',
    titulo: 'Cortar áudio e música online (MP3, WAV e mais)',
    resumo: 'Corte trechos de músicas e gravações e faça toques.',
    descricao: 'Corte o começo, o fim ou trechos de uma música ou gravação, divida e junte partes e baixe em MP3, WAV, OGG ou FLAC. Serve para fazer toques.',
    termos: ['cortar', 'cortar audio', 'cortar musica', 'aparar', 'trecho', 'toque', 'ringtone', 'encurtar', 'mp3'],
    icone: 'cortar',
  },
  {
    slug: 'audio/velocidade',
    rota: 'audio/change-speed',
    editor: 'audio/editor',
    abre: { ferramenta: 'tempo' },
    grupo: 'editar',
    nome: 'Mudar velocidade e tom',
    titulo: 'Mudar a velocidade e o tom de um áudio',
    resumo: 'Acelere, desacelere ou mude o tom, um sem mexer no outro.',
    descricao: 'Acelere ou desacelere um áudio sem mudar o tom, ou mude o tom sem mudar a velocidade, e ajuste a duração exata. Grátis e no navegador.',
    termos: ['velocidade', 'acelerar', 'desacelerar', 'mais rapido', 'mais devagar', 'tom', 'pitch', 'tonalidade', 'duracao', 'nightcore'],
    icone: 'velocidade',
  },
  {
    slug: 'audio/volume',
    rota: 'audio/volume',
    editor: 'audio/editor',
    abre: { ferramenta: 'volume' },
    grupo: 'editar',
    nome: 'Aumentar volume',
    titulo: 'Aumentar o volume de um áudio e normalizar',
    resumo: 'Ganho, fades e normalização.',
    descricao: 'Aumente ou diminua o volume de um áudio, normalize num nível padrão e coloque fade de entrada e de saída. Baixe em MP3, WAV, OGG ou FLAC.',
    termos: ['volume', 'aumentar volume', 'diminuir volume', 'mais alto', 'baixo', 'normalizar', 'ganho', 'fade', 'amplificar'],
    icone: 'volume',
  },
  {
    slug: 'audio/voz',
    rota: 'audio/voice-changer',
    editor: 'audio/editor',
    abre: { ferramenta: 'voz' },
    grupo: 'som',
    nome: 'Efeitos de voz',
    titulo: 'Modificador de voz: robô, grave, aguda, rádio e mais',
    resumo: 'Presets de voz para gravações: robô, monstro, locutor…',
    descricao: 'Mude a voz de uma gravação: grave, aguda, robótica, rádio, telefone, megafone, monstro, infantil, locutor e outros efeitos. Grátis e no navegador.',
    termos: ['mudar voz', 'modificador de voz', 'efeito de voz', 'voz de robo', 'voz grave', 'voz fina', 'voz de monstro', 'locutor', 'radio', 'telefone'],
    icone: 'microfoneVoz',
  },
  {
    slug: 'audio/equalizador',
    rota: 'audio/equalizer',
    editor: 'audio/editor',
    abre: { ferramenta: 'eq' },
    grupo: 'som',
    nome: 'Equalizador',
    titulo: 'Equalizador de áudio online',
    resumo: 'Ajuste graves, médios e agudos num equalizador visual.',
    descricao: 'Ajuste graves, médios e agudos de uma música ou gravação num equalizador visual, ouvindo o resultado ao vivo. Grátis e no navegador.',
    termos: ['equalizador', 'eq', 'graves', 'agudos', 'medios', 'grave', 'bass boost', 'frequencia'],
    icone: 'equalizador',
  },
  {
    slug: 'audio/efeitos',
    rota: 'audio/effects',
    editor: 'audio/editor',
    abre: { ferramenta: 'efeitos' },
    grupo: 'som',
    nome: 'Efeitos de áudio',
    titulo: 'Efeitos de áudio: reverb, eco, delay, distorção e mais',
    resumo: 'Reverb, eco, chorus, distorção, compressor e outros.',
    descricao: 'Aplique efeitos de áudio como reverb, eco, delay, chorus, flanger, distorção e compressor, sozinhos ou em cadeia. Grátis e no navegador.',
    termos: ['efeitos', 'reverb', 'reverberacao', 'eco', 'delay', 'chorus', 'flanger', 'phaser', 'distorcao', 'compressor', 'tremolo'],
    icone: 'efeitos',
  },

  {
    slug: 'audio/bpm',
    rota: 'audio/bpm',
    grupo: 'musica',
    modulo: 'audio/bpm',
    nome: 'Descobrir o BPM',
    novo: true,
    titulo: 'Descobrir o BPM de uma música (detector de andamento)',
    resumo: 'Envie a música e veja o BPM, com confiança, metrônomo e toque.',
    descricao: 'Descubra o BPM (andamento) de uma música: análise no seu navegador, nível de confiança, metade e dobro, trecho escolhido, metrônomo por cima e tap tempo.',
    termos: ['bpm', 'andamento', 'tempo', 'batidas por minuto', 'tap tempo', 'metrônomo', 'dj', 'detector de bpm', 'bpm finder', 'ritmo', 'batida'],
    icone: 'metronomo',
  },
  {
    slug: 'audio/gravador',
    rota: 'audio/voice-recorder',
    grupo: 'gravar',
    modulo: 'audio/gravador',
    nome: 'Gravador de voz',
    novo: true,
    titulo: 'Gravador de voz online',
    resumo: 'Grave do microfone com redução de ruído e baixe em MP3.',
    descricao: 'Grave sua voz pelo microfone com redução de ruído e de eco, pause quando quiser e baixe em MP3, WAV ou M4A. Grátis, sem cadastro e sem enviar nada.',
    termos: ['gravar', 'gravador', 'microfone', 'voz', 'narração', 'podcast', 'áudio', 'mp3', 'memo', 'nota de voz'],
    icone: 'microfone',
    popular: true,
  },
  {
    slug: 'audio/melhorar-voz',
    rota: 'audio/enhance-voice',
    grupo: 'som',
    modulo: 'audio/melhorar-voz',
    nome: 'Limpar e melhorar voz',
    novo: true,
    titulo: 'Remover ruído e melhorar a voz de áudios e vídeos',
    resumo: 'Tire chiado e zumbido, deixe a voz clara e no volume certo.',
    descricao: 'Remova ruído de fundo, chiado e zumbido, deixe a voz mais clara e o volume no padrão de podcasts. Compare antes e depois. Funciona com áudio e vídeo.',
    termos: ['ruído', 'chiado', 'barulho', 'zumbido', 'limpar', 'melhorar', 'voz', 'podcast', 'aula', 'redução de ruído', 'noise', 'volume', 'loudness', 'lufs'],
    icone: 'vassoura',
  },
  {
    slug: 'audio/juntar-dividir',
    rota: 'audio/merge-split',
    grupo: 'editar',
    modulo: 'audio/juntar-dividir',
    nome: 'Juntar e dividir áudios',
    titulo: 'Juntar áudios ou dividir um áudio em partes',
    resumo: 'Una faixas, ou divida nas pausas, por tempo ou em partes iguais.',
    descricao: 'Junte músicas e gravações com pausa ou transição suave, ou divida um áudio longo nas pausas, a cada X minutos ou em partes iguais, sem perder qualidade.',
    termos: ['juntar', 'unir', 'mesclar', 'emendar', 'crossfade', 'dividir', 'separar', 'cortar em partes', 'faixas', 'pausas', 'audiobook'],
    icone: 'unir',
  },
  {
    slug: 'audio/tags',
    rota: 'audio/tag-editor',
    grupo: 'musica',
    modulo: 'audio/tags',
    nome: 'Editar tags e capa',
    novo: true,
    titulo: 'Editar tags de música: título, artista, álbum e capa',
    resumo: 'Título, artista, álbum, ano e capa de MP3, M4A e FLAC.',
    descricao: 'Edite as tags de músicas MP3, M4A, FLAC e OGG: título, artista, álbum, ano, faixa, gênero e capa do álbum, sem recomprimir o áudio.',
    termos: ['tags', 'id3', 'metadados', 'capa', 'álbum', 'artista', 'título', 'mp3tag', 'música', 'informações'],
    icone: 'musica',
  },

  // ─── Imagens ──────────────────────────────────────────────────────────────
  {
    slug: 'imagem/comprimir',
    rota: 'image/compress',
    grupo: 'otimizar',
    modulo: 'imagem/comprimir',
    nome: 'Comprimir imagens',
    titulo: 'Comprimir imagens JPG, PNG e WebP',
    resumo: 'Reduza o tamanho sem perder qualidade visível.',
    descricao: 'Reduza o tamanho de fotos e imagens JPG, PNG, WebP e AVIF com MozJPEG e OxiPNG, em lote e sem perda visível. Grátis e privado.',
    termos: ['comprimir', 'compactar', 'reduzir', 'diminuir', 'otimizar', 'peso', 'kb', 'tamanho', 'tinypng'],
    icone: 'comprimir',
    popular: true,
  },
  {
    slug: 'imagem/editor',
    rota: 'image/editor',
    modulo: 'imagem/editor',
    isolada: true,
    telaCheia: true,
    nome: 'Editor de imagem',
    novo: true,
    titulo: 'Editor de fotos online: remover fundo, recortar e filtros',
    resumo: 'Remova o fundo, apague objetos, recorte, ajuste cores e escreva.',
    descricao: 'Edite fotos no navegador: remova o fundo e apague objetos com IA, recorte, estique, gire, ajuste luz e cor, desenhe e escreva. Nada é enviado.',
    termos: ['editar', 'editor', 'photopea', 'photoshop', 'remover fundo', 'tirar fundo', 'remove bg', 'fundo transparente', 'apagar objeto', 'remover objeto', 'apagar pessoa', 'recortar', 'cortar', 'crop', 'girar', 'endireitar', 'espelhar', 'redimensionar', 'resize', 'esticar', 'tamanho', 'instagram', 'redes sociais', 'brilho', 'contraste', 'exposição', 'temperatura', 'nitidez', 'vinheta', 'filtro', 'preto e branco', 'pincel', 'desenhar', 'texto', 'escrever na foto', 'perspectiva', 'distorcer', 'inclinar', 'logo na camiseta', 'mockup', 'camadas'],
    icone: 'editor',
    popular: true,
  },  // Páginas do Editor de imagem: cada uma abre o editor já na ferramenta certa.
  {
    slug: 'imagem/recortar',
    rota: 'image/crop',
    editor: 'imagem/editor',
    abre: { ferramenta: 'recortar' },
    grupo: 'editar',
    nome: 'Recortar imagem',
    titulo: 'Recortar imagem livre ou em proporção (1:1, 4:5, 16:9)',
    resumo: 'Escolha a área que fica, livre ou numa proporção pronta.',
    descricao: 'Recorte fotos escolhendo a área que fica, livre ou nas proporções 1:1, 4:5, 4:3, 3:2, 16:9 e 9:16. Grátis, sem cadastro e sem enviar a imagem.',
    termos: ['recortar', 'cortar imagem', 'cortar foto', 'crop', 'proporcao', 'quadrado', 'instagram', 'stories', 'enquadrar'],
    icone: 'recortar',
  },
  {
    slug: 'imagem/redimensionar',
    rota: 'image/resize',
    editor: 'imagem/editor',
    abre: { ferramenta: 'tamanho' },
    grupo: 'editar',
    nome: 'Redimensionar imagem',
    titulo: 'Redimensionar imagem: mudar a largura e a altura',
    resumo: 'Mude o tamanho em pixels, mantendo a proporção ou não.',
    descricao: 'Mude a largura e a altura de uma imagem em pixels, mantendo a proporção ou esticando, e baixe a imagem pronta. Grátis, sem cadastro e no navegador.',
    termos: ['redimensionar', 'mudar tamanho', 'aumentar imagem', 'diminuir imagem', 'resize', 'pixels', 'largura', 'altura', 'resolucao', 'esticar'],
    icone: 'regua',
  },
  {
    slug: 'imagem/girar',
    rota: 'image/rotate',
    editor: 'imagem/editor',
    abre: { ferramenta: 'girar' },
    grupo: 'editar',
    nome: 'Girar imagem',
    titulo: 'Girar, espelhar e endireitar imagem',
    resumo: 'Gire 90°, espelhe e endireite a foto.',
    descricao: 'Gire fotos em 90° ou endireite o horizonte em qualquer ângulo, e espelhe na horizontal ou na vertical. Grátis, sem cadastro e no navegador.',
    termos: ['girar', 'rotacionar', 'virar', 'espelhar', 'inverter', 'endireitar', 'horizonte', 'de lado', 'de cabeca para baixo'],
    icone: 'girar',
  },
  {
    slug: 'imagem/filtros',
    rota: 'image/filters',
    editor: 'imagem/editor',
    abre: { ferramenta: 'filtros' },
    grupo: 'editar',
    nome: 'Filtros e ajustes',
    titulo: 'Filtros de foto e ajuste de brilho, contraste e cor',
    resumo: 'Filtros prontos e ajustes de luz, cor e detalhe.',
    descricao: 'Aplique filtros prontos (cinema, vintage, preto e branco e outros) ou ajuste brilho, contraste, saturação, temperatura e nitidez da foto. No navegador.',
    termos: ['filtro', 'filtros', 'ajustar', 'brilho', 'contraste', 'saturacao', 'temperatura', 'nitidez', 'preto e branco', 'vintage', 'clarear', 'escurecer', 'cores'],
    icone: 'filtro',
  },
  {
    slug: 'imagem/texto',
    rota: 'image/add-text',
    editor: 'imagem/editor',
    abre: { ferramenta: 'texto' },
    grupo: 'editar',
    nome: 'Escrever na imagem',
    titulo: 'Escrever na foto: colocar texto em imagens',
    resumo: 'Clique na imagem e escreva, com fonte, cor e contorno.',
    descricao: 'Coloque texto em fotos: clique onde quer escrever e escolha a fonte, o tamanho, a cor, o contorno e uma caixa de fundo. Grátis e no navegador.',
    termos: ['texto', 'escrever', 'escrever na foto', 'colocar texto', 'legenda', 'frase', 'titulo', 'meme', 'fonte'],
    icone: 'tipo',
  },
  {
    slug: 'imagem/remover-fundo',
    rota: 'image/remove-background',
    editor: 'imagem/editor',
    abre: { ferramenta: 'fundo' },
    grupo: 'retoque',
    nome: 'Remover fundo',
    titulo: 'Remover o fundo de uma imagem com IA',
    resumo: 'Tire o fundo da foto e deixe transparente ou troque.',
    descricao: 'Remova o fundo de fotos com IA, no navegador: deixe transparente (PNG) ou troque por uma cor, um desfoque ou outra imagem. Nada é enviado.',
    termos: ['remover fundo', 'tirar fundo', 'apagar fundo', 'fundo transparente', 'png transparente', 'remove bg', 'trocar fundo', 'sem fundo', 'recortar pessoa'],
    icone: 'borracha',
  },
  {
    slug: 'imagem/apagar-objeto',
    rota: 'image/remove-object',
    editor: 'imagem/editor',
    abre: { ferramenta: 'apagar' },
    grupo: 'retoque',
    nome: 'Apagar objeto',
    titulo: 'Apagar objetos e pessoas de uma foto com IA',
    resumo: 'Circule o que quer tirar e a IA preenche o lugar.',
    descricao: 'Circule ou pinte o que quer tirar da foto, como uma pessoa, um texto ou um objeto, e a IA recria o que estava atrás. Grátis e no navegador.',
    termos: ['apagar objeto', 'remover objeto', 'apagar pessoa', 'tirar pessoa', 'remover pessoa', 'tirar da foto', 'limpar foto', 'borracha magica', 'apagar texto'],
    icone: 'magica',
  },
  {
    slug: 'imagem/desfocar-fundo',
    rota: 'image/blur-background',
    editor: 'imagem/editor',
    abre: { ferramenta: 'desfocar' },
    grupo: 'retoque',
    nome: 'Desfocar fundo',
    titulo: 'Desfocar o fundo de uma foto (efeito retrato)',
    resumo: 'A IA acha a pessoa e desfoca o resto.',
    descricao: 'Deixe o fundo da foto desfocado como no modo retrato do celular: a IA acha a pessoa ou o objeto e desfoca o resto, e dá para retocar. No navegador.',
    termos: ['desfocar fundo', 'borrar fundo', 'embacar fundo', 'modo retrato', 'fundo desfocado', 'bokeh', 'blur'],
    icone: 'abertura',
  },
  {
    slug: 'imagem/pixelar',
    rota: 'image/pixelate',
    editor: 'imagem/editor',
    abre: { ferramenta: 'censurar' },
    grupo: 'retoque',
    nome: 'Pixelar ou censurar',
    titulo: 'Pixelar, desfocar ou tarjar parte de uma imagem',
    resumo: 'Esconda rostos, placas e dados com pixel, desfoque ou tarja.',
    descricao: 'Esconda rostos, placas, nomes e outros dados de uma imagem: pixele, desfoque ou cubra com uma tarja só a área que escolher. No navegador.',
    termos: ['pixelar', 'censurar', 'desfocar rosto', 'borrar rosto', 'esconder rosto', 'tarja', 'ocultar placa', 'anonimizar', 'mosaico', 'esconder dados'],
    icone: 'censura',
  },

  {
    slug: 'imagem/metadados',
    rota: 'image/metadata',
    grupo: 'otimizar',
    modulo: 'imagem/metadados',
    nome: 'Metadados da imagem',
    titulo: 'Ver e remover metadados EXIF e GPS de fotos',
    resumo: 'Veja câmera, data e GPS, e remova sem perder qualidade.',
    descricao: 'Veja formato, dimensões e os metadados EXIF de fotos (câmera, data, localização GPS) e remova tudo sem recomprimir a imagem.',
    termos: ['metadados', 'exif', 'gps', 'localização', 'privacidade', 'informações', 'câmera', 'remover exif', 'propriedades'],
    icone: 'info',
  },
  {
    slug: 'imagem/favicon',
    rota: 'image/favicon',
    grupo: 'criar',
    modulo: 'imagem/favicon',
    telaCheia: true,
    nome: 'Criar favicon',
    titulo: 'Editor e gerador de favicon (ICO, PNG, SVG e Apple Touch)',
    resumo: 'Crie o ícone do seu site, veja na aba do navegador e baixe tudo.',
    descricao: 'Crie o favicon com a sua logo: tire o fundo com um clique, encaixe no ícone e veja ao vivo na aba e no celular. Baixe ICO, PNG, SVG, Apple Touch, Android e o HTML.',
    termos: ['favicon', 'ico', 'ícone', 'icone do site', 'site', 'apple touch', 'manifest', 'pwa', 'logo', 'aba do navegador', 'gerador de favicon', 'favicon generator'],
    icone: 'moldura',
  },
  {
    slug: 'imagem/miniatura',
    rota: 'image/thumbnail',
    grupo: 'criar',
    modulo: 'imagem/miniatura',
    nome: 'Criar miniatura',
    titulo: 'Criar miniatura (thumbnail) de imagem ou vídeo',
    resumo: 'Escolha o quadro do vídeo e adicione um título.',
    descricao: 'Crie miniaturas (thumbnails) para YouTube e redes a partir de uma imagem ou de um quadro de vídeo, com título opcional.',
    termos: ['thumbnail', 'miniatura', 'capa', 'youtube', 'quadro', 'frame', 'poster'],
    icone: 'imagemBaixar',
  },
  {
    slug: 'imagem/cores',
    rota: 'image/color-palette',
    grupo: 'criar',
    modulo: 'imagem/cores',
    nome: 'Paleta de cores',
    titulo: 'Extrair a paleta de cores de uma imagem',
    resumo: 'Cores predominantes e conta-gotas em HEX e RGB.',
    descricao: 'Descubra as cores predominantes de uma imagem e pegue cores com conta-gotas. Copie em HEX, RGB, HSL, CSS ou JSON.',
    termos: ['cores', 'paleta', 'hex', 'rgb', 'hsl', 'conta-gotas', 'color picker'],
    icone: 'paleta',
  },

  // ─── PDF ──────────────────────────────────────────────────────────────────
  {
    slug: 'pdf/editor',
    rota: 'pdf/editor',
    modulo: 'pdf/editor',
    telaCheia: true,
    nome: 'Editor de PDF',
    novo: true,
    titulo: 'Editor de PDF online: editar texto, assinar e organizar',
    resumo: 'Edite o texto e as imagens do PDF, anote, assine e organize numa tela só.',
    descricao: 'Edite o texto que já está no PDF (sem tarja branca), mova e troque imagens, anote, assine, preencha formulários, faça OCR e organize as páginas, no navegador.',
    termos: ['editor', 'editar', 'editar texto', 'alterar texto', 'corrigir pdf', 'trocar imagem', 'formulário', 'preencher formulário', 'ocr', 'buscar', 'comentário', 'carimbo', 'cabeçalho', 'rodapé', 'organizar', 'reordenar', 'girar', 'rotacionar', 'excluir páginas', 'apagar páginas', 'duplicar', 'adicionar páginas', 'página em branco', 'juntar', 'unir', 'extrair páginas', 'assinar', 'assinatura', 'escrever', 'preencher', 'anotar', 'destacar', 'imagem', 'nota', 'rubrica', 'numerar', 'número de página', 'marca d’água', 'metadados', 'título', 'autor', 'senha', 'proteger'],
    icone: 'editor',
    popular: true,
    perguntas: [
      { p: 'Dá para editar o texto que já está no PDF?', r: 'Sim, na ferramenta Texto: o texto antigo sai do arquivo e o novo entra no mesmo lugar, com uma fonte de medidas iguais (ou a mais parecida, quando a original não pode ser reaproveitada; o painel avisa). Texto inclinado, dentro de grupos ou com fontes sem medidas aparece travado, com o motivo.' },
      { p: 'É uma assinatura digital com certificado?', r: 'Não. No editor, é a imagem da sua assinatura no documento, como assinar no papel. Para assinar com o seu certificado digital A1 (ICP-Brasil, .pfx), use a ferramenta Assinatura digital.' },
      { p: 'Se eu fechar a página, perco o que fiz?', r: 'Não. O projeto (os PDFs e tudo o que você fez) fica salvo só neste navegador e volta quando você abrir o editor de novo.' },
    ],
  },
  // Páginas do Editor de PDF: cada uma abre o editor já na ferramenta certa.
  {
    slug: 'pdf/unir',
    rota: 'pdf/merge',
    editor: 'pdf/editor',
    abre: { ferramenta: 'paginas', topico: 'organizar' },
    grupo: 'organizar',
    nome: 'Unir PDFs',
    titulo: 'Unir PDFs: juntar vários arquivos em um',
    resumo: 'Junte vários PDFs num só, na ordem que quiser.',
    descricao: 'Junte vários PDFs num só arquivo, na ordem que quiser: arraste para reordenar e gire ou tire páginas antes de baixar. Grátis e no navegador.',
    termos: ['unir', 'juntar', 'mesclar', 'combinar', 'agrupar', 'emendar', 'merge', 'varios pdfs', 'um so arquivo'],
    icone: 'unir',
  },
  {
    slug: 'pdf/dividir',
    rota: 'pdf/split',
    editor: 'pdf/editor',
    abre: { ferramenta: 'paginas', topico: 'organizar', separar: 'paginas' },
    grupo: 'organizar',
    nome: 'Dividir PDF',
    titulo: 'Dividir PDF: separar as páginas em vários arquivos',
    resumo: 'Um PDF por página, a cada N páginas ou só as que escolher.',
    descricao: 'Separe um PDF em vários arquivos: um por página, a cada N páginas ou só as páginas que você escolher. Grátis, sem cadastro e no navegador.',
    termos: ['dividir', 'separar', 'extrair paginas', 'cortar', 'split', 'partes', 'paginas separadas', 'quebrar'],
    icone: 'separar',
  },
  {
    slug: 'pdf/organizar',
    rota: 'pdf/organize',
    editor: 'pdf/editor',
    abre: { ferramenta: 'paginas', topico: 'organizar' },
    grupo: 'organizar',
    nome: 'Organizar páginas',
    titulo: 'Organizar páginas do PDF: reordenar, girar e excluir',
    resumo: 'Reordene, gire, duplique, exclua e insira páginas.',
    descricao: 'Reordene as páginas do PDF arrastando, gire, duplique e exclua páginas e insira páginas em branco ou de outro PDF. Grátis e no navegador.',
    termos: ['organizar', 'reordenar', 'ordem', 'mover paginas', 'girar', 'rotacionar', 'virar', 'excluir paginas', 'apagar paginas', 'remover paginas', 'duplicar', 'inserir pagina', 'pagina em branco'],
    icone: 'camadas',
  },
  {
    slug: 'pdf/assinar',
    rota: 'pdf/sign',
    editor: 'pdf/editor',
    abre: { ferramenta: 'assinatura' },
    grupo: 'seguranca',
    nome: 'Assinar PDF',
    titulo: 'Assinar PDF: desenhe, digite ou envie a sua assinatura',
    resumo: 'Desenhe, escreva ou envie a sua assinatura no documento.',
    descricao: 'Assine um PDF desenhando com o mouse ou o dedo, digitando o nome ou enviando a imagem da sua assinatura, e coloque onde quiser. Grátis e no navegador.',
    termos: ['assinar', 'assinatura', 'rubrica', 'assinar documento', 'assinar contrato', 'desenhar assinatura', 'imagem da assinatura'],
    icone: 'assinatura',
  },
  {
    slug: 'pdf/numerar',
    rota: 'pdf/page-numbers',
    editor: 'pdf/editor',
    abre: { ferramenta: 'paginas', topico: 'margens' },
    grupo: 'conteudo',
    nome: 'Numerar páginas',
    titulo: 'Numerar páginas do PDF, com cabeçalho e rodapé',
    resumo: 'Número, cabeçalho e rodapé em todas as páginas.',
    descricao: 'Coloque o número em todas as páginas do PDF (“1 / 10” ou “Página 1 de 10”), na posição que quiser, e escreva cabeçalho e rodapé. Grátis e no navegador.',
    termos: ['numerar', 'numero de pagina', 'numeracao', 'paginar', 'cabecalho', 'rodape', 'pagina 1 de'],
    icone: 'numeros',
  },
  {
    slug: 'pdf/marca-dagua',
    rota: 'pdf/watermark',
    editor: 'pdf/editor',
    abre: { ferramenta: 'paginas', topico: 'marca' },
    grupo: 'conteudo',
    nome: 'Marca d’água no PDF',
    titulo: 'Colocar marca d’água em PDF',
    resumo: 'Um texto em todas as páginas, com transparência e inclinação.',
    descricao: 'Escreva um texto como marca d’água em todas as páginas do PDF, como “CONFIDENCIAL” ou “CÓPIA”, com transparência e inclinação. Grátis e no navegador.',
    termos: ['marca d’agua', 'marca dagua', 'marca d agua', 'watermark', 'confidencial', 'copia', 'texto em todas as paginas'],
    icone: 'carimbo',
  },
  {
    slug: 'pdf/preencher',
    rota: 'pdf/fill-form',
    editor: 'pdf/editor',
    abre: { ferramenta: 'formulario' },
    grupo: 'conteudo',
    nome: 'Preencher formulário',
    titulo: 'Preencher formulário PDF online',
    resumo: 'Preencha os campos do PDF e baixe com os valores.',
    descricao: 'Preencha os campos de um formulário PDF (textos, listas, caixas de marcar e opções) e baixe o arquivo com os valores gravados. Grátis e no navegador.',
    termos: ['preencher', 'formulario', 'campos', 'preencher pdf', 'ficha', 'inscricao', 'requerimento'],
    icone: 'formulario',
  },
  {
    slug: 'pdf/comprimir',
    rota: 'pdf/compress',
    modulo: 'pdf/comprimir',
    grupo: 'otimizar',
    nome: 'Comprimir PDF',
    titulo: 'Comprimir PDF: reduzir o tamanho',
    resumo: 'Diminua o PDF mantendo o texto selecionável.',
    descricao: 'Reduza o tamanho do PDF recomprimindo as fotos e otimizando a estrutura. O texto continua selecionável. Grátis e no navegador.',
    termos: ['comprimir', 'compactar', 'reduzir', 'diminuir', 'otimizar', 'pesado', 'mb', 'email'],
    icone: 'comprimir',
    popular: true,
  },
  {
    slug: 'pdf/ocr',
    rota: 'pdf/ocr',
    modulo: 'pdf/ocr',
    grupo: 'conteudo',
    nome: 'OCR em PDF',
    titulo: 'OCR: transformar PDF digitalizado em pesquisável',
    resumo: 'Reconheça o texto de PDFs digitalizados e fotos.',
    descricao: 'Reconheça o texto de PDFs digitalizados e fotos de documentos e gere um PDF pesquisável ou um .txt. OCR em português, no navegador.',
    termos: ['ocr', 'reconhecer texto', 'digitalizado', 'escaneado', 'pesquisável', 'foto de documento', 'imagem para texto'],
    icone: 'ocr',
  },
  {
    slug: 'pdf/senha',
    rota: 'pdf/password',
    modulo: 'pdf/senha',
    grupo: 'seguranca',
    nome: 'Senha do PDF',
    titulo: 'Colocar ou remover senha de PDF',
    resumo: 'Proteja com AES-256 ou tire a senha que você tem.',
    descricao: 'Proteja um PDF com senha AES-256 e permissões, ou remova a senha de um PDF que você tem autorização para abrir.',
    termos: ['senha', 'proteger', 'criptografar', 'bloquear', 'desbloquear', 'remover senha', 'tirar senha'],
    icone: 'pdfCadeado',
  },
  {
    slug: 'pdf/comparar',
    rota: 'pdf/compare',
    modulo: 'pdf/comparar',
    grupo: 'organizar',
    nome: 'Comparar PDFs',
    titulo: 'Comparar dois PDFs',
    resumo: 'Veja o que mudou entre duas versões.',
    descricao: 'Compare duas versões de um PDF: o texto que entrou e saiu, página a página, e as diferenças visuais destacadas.',
    termos: ['comparar', 'diferença', 'diff', 'versões', 'alterações', 'revisão'],
    icone: 'comparar',
  },
  {
    slug: 'pdf/assinatura-digital',
    rota: 'pdf/digital-signature',
    modulo: 'pdf/assinatura-digital',
    grupo: 'seguranca',
    nome: 'Assinatura digital',
    novo: true,
    titulo: 'Assinar PDF com certificado digital A1 (ICP-Brasil)',
    resumo: 'Assine com o seu certificado A1 (.pfx), no padrão PAdES.',
    descricao: 'Assine PDFs com o seu certificado digital A1 (e-CPF, e-CNPJ, .pfx ou .p12) no padrão PAdES, com selo visível ou invisível. O certificado não sai do seu aparelho.',
    termos: ['assinatura digital', 'assinar com certificado', 'certificado digital', 'a1', 'pfx', 'p12', 'icp-brasil', 'e-cpf', 'ecpf', 'e-cnpj', 'ecnpj', 'pades', 'assinar pdf', 'assinatura eletrônica'],
    icone: 'pdfChave',
    perguntas: [
      { p: 'O meu certificado é enviado para algum lugar?', r: 'Não. O .pfx e a senha são lidos só no seu navegador, ficam na memória desta página e somem quando você sai dela. Nada é guardado.' },
      { p: 'Funciona com certificado A3 (token ou cartão)?', r: 'Não. O navegador não tem acesso ao token nem ao cartão. Só certificados A1, que são um arquivo .pfx ou .p12.' },
      { p: 'Quem recebe consegue conferir a assinatura?', r: 'Sim. A assinatura segue o padrão PAdES e aparece no painel de assinaturas do Adobe Acrobat Reader e de outros leitores, com o certificado de quem assinou.' },
      { p: 'Se o PDF já estiver assinado, a assinatura antiga quebra?', r: 'Não. A nova assinatura é acrescentada no fim do arquivo, sem mexer no que já estava assinado.' },
    ],
  },
  {
    slug: 'pdf/extrair-imagens',
    rota: 'pdf/extract-images',
    modulo: 'pdf/extrair-imagens',
    grupo: 'conteudo',
    nome: 'Extrair imagens do PDF',
    titulo: 'Extrair imagens do PDF no tamanho original',
    resumo: 'Tire as fotos e figuras guardadas no PDF, sem perder qualidade.',
    descricao: 'Extraia as fotos e figuras de um PDF no tamanho em que estão guardadas: JPEG sai como está e o resto em PNG, com a transparência. Grátis e no navegador.',
    termos: ['extrair imagens', 'extrair fotos', 'tirar imagens', 'salvar imagens', 'baixar imagens', 'imagens do pdf', 'fotos do pdf', 'figuras', 'pdf para png', 'pdf para jpg'],
    icone: 'imagens',
  },
  {
    slug: 'pdf/metadados',
    rota: 'pdf/metadata',
    modulo: 'pdf/metadados',
    grupo: 'otimizar',
    nome: 'Metadados do PDF',
    titulo: 'Ver, editar e remover metadados do PDF',
    resumo: 'Título, autor, datas e versão; edite ou limpe.',
    descricao: 'Veja as informações de um PDF (páginas, papel, versão, datas), edite título e autor ou remova todos os metadados.',
    termos: ['metadados', 'propriedades', 'informações', 'autor', 'título', 'remover metadados', 'xmp'],
    icone: 'info',
  },

  // ─── Documentos ───────────────────────────────────────────────────────────
  {
    slug: 'documentos/editor',
    rota: 'documents/editor',
    modulo: 'documentos/editor',
    isolada: true,
    libreoffice: true,
    telaCheia: true,
    novo: true,
    nome: 'Editor de documentos',
    titulo: 'Editor de documentos online: Word (DOCX), ODT e RTF',
    resumo: 'Edite DOCX, ODT e RTF com o layout do arquivo.',
    descricao: 'Abra e edite documentos do Word, ODT, RTF e TXT com o layout original, como no LibreOffice. Baixe em DOCX, ODT, PDF ou RTF. Grátis, sem instalar nada.',
    termos: ['editor', 'editar', 'word', 'docx', 'doc', 'odt', 'rtf', 'editar word', 'editar docx', 'editar odt', 'editor de texto', 'documento', 'libreoffice', 'google docs', 'escrever', 'tcc', 'abnt', 'margens', 'número de página', 'tabela', 'docx para pdf', 'word para pdf'],
    icone: 'editor',
    popular: true,
    perguntas: [
      { p: 'O documento fica igual ao original?', r: 'Fica como no LibreOffice instalado no computador: é o próprio LibreOffice, rodando dentro do navegador. Documentos do Word muito elaborados podem ter pequenas diferenças, as mesmas que teriam no LibreOffice.' },
      { p: 'O arquivo é enviado para algum servidor?', r: 'Não. Da internet vem só o programa (cerca de 50 MB, na primeira vez); o documento é aberto, editado e gravado no seu aparelho.' },
      { p: 'Se eu fechar a página, perco o que fiz?', r: 'Não. Pouco depois de cada mudança o documento é guardado neste navegador e volta quando você abrir o projeto de novo em Meus projetos.' },
      { p: 'Dá para editar planilhas e apresentações?', r: 'O editor abre documentos de texto (DOCX, ODT, RTF, DOC e TXT). Planilhas (XLSX, ODS) e apresentações (PPTX, ODP) podem ser convertidas, inclusive para PDF, no Conversor de arquivos.' },
    ],
  },
  {
    slug: 'documentos/visualizar',
    rota: 'documents/viewer',
    modulo: 'documentos/visualizar',
    nome: 'Visualizar documento',
    titulo: 'Abrir DOCX e outros documentos sem o Word',
    resumo: 'Leia DOCX, ODT, RTF e TXT no navegador.',
    descricao: 'Abra e leia documentos DOCX com a formatação, além de ODT, RTF, HTML e TXT, sem instalar o Word nem enviar o arquivo.',
    termos: ['abrir', 'visualizar', 'ler', 'docx', 'word', 'sem word', 'odt', 'rtf'],
    icone: 'ver',
  },
  {
    slug: 'documentos/texto',
    rota: 'documents/word-count',
    modulo: 'documentos/texto',
    nome: 'Contar palavras',
    titulo: 'Extrair texto e contar palavras de documentos',
    resumo: 'Texto de DOCX, PDF e ODT, palavras e caracteres.',
    descricao: 'Extraia o texto de DOCX, ODT, RTF e PDF e conte palavras, caracteres, frases e tempo de leitura, ou cole um texto para contar.',
    termos: ['texto', 'extrair texto', 'txt', 'contar palavras', 'contador', 'caracteres', 'tcc', 'redação', 'tempo de leitura'],
    icone: 'tipo',
    popular: true,
  },
  {
    slug: 'documentos/metadados',
    rota: 'documents/metadata',
    modulo: 'documentos/metadados',
    nome: 'Metadados do documento',
    titulo: 'Ver e remover metadados de DOCX e ODT',
    resumo: 'Autor, empresa, datas e revisões do arquivo.',
    descricao: 'Veja quem criou e editou um DOCX ou ODT, a empresa, as datas e o tempo de edição, e remova esses dados sem mexer no conteúdo.',
    termos: ['metadados', 'autor', 'propriedades', 'remover autor', 'privacidade', 'docx', 'odt'],
    icone: 'info',
  },
  {
    slug: 'documentos/markdown',
    rota: 'documents/markdown-to-html',
    modulo: 'documentos/markdown',
    nome: 'Markdown para HTML',
    titulo: 'Converter Markdown para HTML (e PDF)',
    resumo: 'Prévia ao vivo, HTML completo e PDF.',
    descricao: 'Escreva ou abra Markdown e gere HTML limpo, com prévia ao vivo, tabelas e estilo opcional. Salve também como PDF.',
    termos: ['markdown', 'md', 'html', 'readme', 'md para html', 'md para pdf'],
    icone: 'arquivoCodigo',
  },

  // ─── Compactados ──────────────────────────────────────────────────────────
  {
    slug: 'compactados/compactar',
    rota: 'archives/create',
    modulo: 'compactados/compactar',
    nome: 'Compactar arquivos',
    titulo: 'Compactar arquivos e pastas em ZIP, 7Z ou TAR.GZ',
    resumo: 'ZIP, 7Z e TAR.GZ, com senha e pastas inteiras.',
    descricao: 'Compacte arquivos e pastas inteiras em ZIP, 7Z, TAR ou TAR.GZ, com nível de compressão e senha AES-256. Grátis e no navegador.',
    termos: ['compactar', 'zipar', 'zip', '7z', 'tar', 'gz', 'pasta', 'senha', 'criar zip'],
    icone: 'pastaCompactada',
    popular: true,
    perguntas: [{ p: 'Posso criar RAR?', r: 'Não. RAR é proprietário: só o WinRAR cria. Use ZIP (abre em tudo) ou 7Z (compressão maior).' }],
  },
  {
    slug: 'compactados/extrair',
    rota: 'archives/extract',
    modulo: 'compactados/extrair',
    nome: 'Extrair arquivos',
    titulo: 'Extrair ZIP, RAR, 7Z, TAR e GZ',
    resumo: 'Veja o conteúdo e extraia tudo ou só o que quiser.',
    descricao: 'Abra ZIP, RAR, 7Z, TAR, GZ e outros, veja o que tem dentro e extraia tudo ou só alguns arquivos, inclusive com senha. Baixe como ZIP.',
    termos: ['extrair', 'descompactar', 'abrir', 'unzip', 'rar', 'zip', '7z', 'unrar', 'rar para zip', 'converter rar'],
    icone: 'extrair',
    popular: true,
  },

  // ─── Utilitários ──────────────────────────────────────────────────────────
  {
    slug: 'utilitarios/qr-code',
    rota: 'utilities/qr-code',
    modulo: 'utilitarios/qr-code',
    nome: 'QR Code',
    titulo: 'Gerador de QR Code (link, Wi-Fi, WhatsApp)',
    resumo: 'Links, Wi-Fi, WhatsApp, contato e mais.',
    descricao: 'Crie QR Codes para links, senha do Wi-Fi, WhatsApp, e-mail e cartão de contato, com cores, em PNG ou SVG. Não expira.',
    termos: ['qr', 'qr code', 'qrcode', 'wifi', 'whatsapp', 'link', 'gerar qr'],
    icone: 'qr',
    popular: true,
  },
  {
    slug: 'utilitarios/hash',
    rota: 'utilities/hash',
    modulo: 'utilitarios/hash',
    nome: 'Hash de arquivos',
    titulo: 'Gerar e verificar hash MD5, SHA-1, SHA-256 e SHA-512',
    resumo: 'MD5, SHA-256 e outros, com verificação.',
    descricao: 'Calcule MD5, SHA-1, SHA-256, SHA-512 e CRC32 de arquivos de qualquer tamanho ou de textos, e confira com o hash publicado.',
    termos: ['hash', 'md5', 'sha1', 'sha256', 'sha512', 'crc32', 'checksum', 'integridade'],
    icone: 'hash',
  },
  {
    slug: 'utilitarios/identificar',
    rota: 'utilities/file-type',
    modulo: 'utilitarios/identificar',
    nome: 'Identificar arquivo',
    titulo: 'Identificar o tipo real e as propriedades de um arquivo',
    resumo: 'Formato real pelos bytes, dimensões e duração.',
    descricao: 'Descubra o formato real de um arquivo pela assinatura dos bytes, mesmo com extensão errada, e veja dimensões, duração e páginas.',
    termos: ['identificar', 'tipo', 'formato', 'extensão', 'mime', 'propriedades', 'que arquivo é'],
    icone: 'arquivoTipo',
  },
  {
    slug: 'utilitarios/comparar',
    rota: 'utilities/compare-files',
    modulo: 'utilitarios/comparar-arquivos',
    nome: 'Comparar arquivos',
    titulo: 'Comparar dois arquivos',
    resumo: 'São idênticos? Se forem texto, o que mudou.',
    descricao: 'Saiba se dois arquivos são idênticos byte a byte e, se forem de texto, veja as linhas que mudaram. Sem enviar os arquivos.',
    termos: ['comparar', 'diferença', 'diff', 'idêntico', 'igual', 'duplicado'],
    icone: 'comparar',
  },
  {
    slug: 'utilitarios/calculadoras',
    rota: 'utilities/file-size-calculator',
    modulo: 'utilitarios/calculadoras',
    nome: 'Calculadora de tamanho',
    titulo: 'Converter KB, MB e GB e calcular tempo de download',
    resumo: 'Unidades de tamanho, download e compressão.',
    descricao: 'Converta tamanhos entre bytes, KB, MB, GB, TB e KiB/MiB/GiB, e calcule o tempo de download e a taxa de compressão.',
    termos: ['converter', 'kb', 'mb', 'gb', 'tb', 'gib', 'unidades', 'tempo de download', 'velocidade', 'mbps', 'compressão'],
    icone: 'calculadora',
  },
  {
    slug: 'utilitarios/texto',
    rota: 'utilities/text-editor',
    modulo: 'utilitarios/texto',
    nome: 'Editor de texto',
    titulo: 'Abrir e criar arquivos de texto (TXT, CSV, JSON)',
    resumo: 'Abra com a codificação certa ou crie um novo.',
    descricao: 'Abra TXT, CSV, JSON e LOG com busca e a codificação certa (acentos corrigidos), ou escreva e salve um novo arquivo de texto.',
    termos: ['texto', 'txt', 'abrir', 'criar', 'csv', 'json', 'log', 'codificação', 'acentos', 'utf-8', 'bloco de notas'],
    icone: 'editorTexto',
  },
  {
    slug: 'utilitarios/base64',
    rota: 'utilities/base64',
    modulo: 'utilitarios/base64',
    nome: 'Base64',
    titulo: 'Converter arquivo para Base64 e Base64 para arquivo',
    resumo: 'Data URI, CSS e HTML, e o caminho inverso.',
    descricao: 'Transforme imagens e outros arquivos em Base64 (data URI, CSS, HTML ou Markdown) ou decodifique Base64 de volta em arquivo.',
    termos: ['base64', 'data uri', 'codificar', 'decodificar', 'css', 'embed', 'imagem para base64'],
    icone: 'binario',
  },
]

/**
 * Páginas de editor (com `editor`) herdam do editor o código, a tela cheia e
 * o isolamento: são o mesmo editor, aberto já na ferramenta de `abre`.
 */
const comEditor = (lista) => {
  const porId = new Map(lista.map((f) => [f.slug, f]))
  return lista.map((f) => {
    if (!f.editor) return f
    const e = porId.get(f.editor)
    return e ? { ...f, modulo: e.modulo, telaCheia: e.telaCheia, isolada: e.isolada, libreoffice: e.libreoffice, servidor: e.servidor } : f
  })
}

export const ferramentas = comEditor(TODAS.filter((f) => !f.requer || RECURSOS[f.requer])).filter((f) => !f.editor || f.modulo)

// ─── Endereços ──────────────────────────────────────────────────────────────

/**
 * Páginas fixas do site (fora do catálogo de ferramentas). Os endereços são em
 * inglês (o site vai ganhar outros idiomas); o texto continua em português.
 */
export const PAGINAS = {
  inicio: '/',
  ferramentas: '/tools',
  documentacao: '/docs',
  privacidade: '/privacy',
  termos: '/terms',
}

/** Endereço da página de uma ferramenta: /pdf/merge. */
export const caminhoDa = (ferramenta) => `/${ferramenta.rota}`
/** Lista de todas as ferramentas, já filtrada numa categoria: /tools#pdf. */
export const caminhoDaCategoria = (categoria) => `${PAGINAS.ferramentas}#${categoria.rota}`

const porSlug = new Map(ferramentas.map((f) => [f.slug, f]))
const porRota = new Map(ferramentas.map((f) => [f.rota, f]))

/** O conversor (o link "Converter arquivos" do menu, do rodapé…): endereço e nome. */
export const CAMINHO_CONVERSOR = caminhoDa(porSlug.get('converter'))
export const NOME_CONVERSOR = porSlug.get('converter').nome

/**
 * Endereços antigos → endereço atual (sem a barra inicial). Abrem a página
 * nova: a Vercel redireciona (vercel.json, gerado por dev/sincronizar-vercel.mjs)
 * e, no navegador, o roteador faz o mesmo.
 */
export const APELIDOS = {
  // Endereços em português de cada ferramenta (o slug é o id interno e não muda).
  ...Object.fromEntries(ferramentas.filter((f) => f.slug !== f.rota).map((f) => [f.slug, f.rota])),
  // Ferramentas que viraram outra.
  'pdf/editar': 'pdf/editor',
  'pdf/numerar-marca-dagua': 'pdf/page-numbers',
  'audio/juntar': 'audio/merge-split',
  ...Object.fromEntries(['video', 'audio', 'imagem', 'pdf', 'documentos'].map((c) => [`${c}/converter`, 'convert'])),
  // Páginas fixas.
  ...Object.fromEntries(Object.entries(PAGINAS).filter(([id, c]) => c !== '/' && `/${id}` !== c).map(([id, c]) => [id, c.slice(1)])),
  // Categorias: /pdf, /imagem, /image… levam à lista filtrada.
  ...Object.fromEntries(categorias.flatMap((c) => [...new Set([c.id, c.rota])].map((x) => [x, caminhoDaCategoria(c).slice(1)]))),
}

export const ferramentaPorSlug = (slug) => porSlug.get(slug) ?? null
/** Ferramenta pelo endereço atual (/pdf/merge) ou por um antigo (/pdf/unir). */
export function ferramentaPorCaminho(caminho) {
  const rota = String(caminho ?? '').replace(/^\/+|\/+$/g, '')
  return porRota.get(rota) ?? porRota.get(APELIDOS[rota]) ?? null
}

/** O que o editor abre por um endereço (/pdf/merge → { ferramenta, topico… }), ou null. */
export const abrirPorCaminho = (caminho) => ferramentaPorCaminho(caminho)?.abre ?? null

/** O editor por trás de uma página (a página de editor aponta para ele; as outras, para si mesmas). */
export const editorDa = (ferramenta) => (ferramenta.editor ? (porSlug.get(ferramenta.editor) ?? ferramenta) : ferramenta)

export const categoriaPorId = (id) => categorias.find((c) => c.id === id || c.rota === id) ?? null
export const ferramentasDaCategoria = (id) => ferramentas.filter((f) => f.slug.split('/')[0] === id)
export const categoriaDa = (ferramenta) => (ferramenta.slug.includes('/') ? categoriaPorId(ferramenta.slug.split('/')[0]) : null)
/** Cor do selo da ferramenta: a da categoria, ou a do conversor (que não tem categoria). */
export const corDa = (ferramenta) => categoriaDa(ferramenta)?.id ?? 'conversor'
export const populares = () => ferramentas.filter((f) => f.popular)

/**
 * Grupos da categoria com as suas ferramentas: [{ id, nome, itens }], ou null
 * se a categoria não tem grupos. O editor fica de fora (vai em destaque).
 */
export function gruposDaCategoria(id) {
  const c = categoriaPorId(id)
  if (!c?.grupos) return null
  const todas = ferramentasDaCategoria(c.id)
  const posicao = (f) => (c.ordem?.includes(f.slug) ? c.ordem.indexOf(f.slug) : Infinity)
  return c.grupos.map((g) => ({ ...g, itens: todas.filter((f) => f.grupo === g.id).sort((a, b) => posicao(a) - posicao(b)) })).filter((g) => g.itens.length)
}

/** Só as categorias que já têm ao menos uma ferramenta. */
export const categoriasComFerramentas = () => categorias.filter((c) => ferramentasDaCategoria(c.id).length > 0)

/** "Conversão" → "conversao": a busca ignora acentos e maiúsculas. */
export const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// ─── Busca ──────────────────────────────────────────────────────────────────

/** Palavras que não ajudam a achar a ferramenta ("diminuir o tamanho DO pdf"). */
const VAZIAS = new Set('a o as os um uma uns umas de do da dos das d em no na nos nas num numa para pra pro pros por pelo pela com sem e ou que como meu minha meus minhas seu sua seus suas esse essa este esta isso isto quero queria preciso fazer online gratis gratuito gratuita site ferramenta app aplicativo'.split(' '))

/**
 * Sinônimos: quem digita uma palavra do grupo acha as ferramentas que usam
 * qualquer outra do mesmo grupo. Só palavras já normalizadas (sem acento) e no
 * singular. Para a busca entender um jeito novo de pedir, acrescente aqui (ou
 * nos `termos` da ferramenta, se for só dela).
 */
const SINONIMOS = [
  ['tirar', 'remover', 'apagar', 'excluir', 'eliminar', 'deletar', 'retirar', 'limpar'],
  ['diminuir', 'reduzir', 'comprimir', 'compactar', 'encolher', 'otimizar', 'menor', 'leve'],
  ['aumentar', 'ampliar', 'maior'],
  ['juntar', 'unir', 'mesclar', 'combinar', 'agrupar', 'emendar', 'merge'],
  ['dividir', 'separar', 'partir', 'quebrar', 'split'],
  ['cortar', 'recortar', 'aparar', 'crop', 'trim'],
  ['girar', 'rotacionar', 'virar', 'rodar'],
  ['transformar', 'converter', 'conversor', 'passar', 'mudar formato', 'trocar formato'],
  ['mudar', 'alterar', 'trocar', 'modificar', 'ajustar', 'editar', 'mexer'],
  ['colocar', 'adicionar', 'inserir', 'botar', 'por', 'incluir', 'escrever'],
  ['baixar', 'download', 'salvar', 'descarregar'],
  ['imagem', 'foto', 'figura', 'jpg', 'jpeg', 'png', 'webp', 'picture'],
  ['video', 'filme', 'clipe', 'mp4', 'gravacao de tela'],
  ['audio', 'som', 'musica', 'mp3', 'cancao', 'podcast'],
  ['voz', 'fala', 'narracao'],
  ['fundo', 'background'],
  ['texto', 'letra', 'legenda', 'frase', 'escrita'],
  ['velocidade', 'acelerar', 'rapido', 'lento', 'devagar', 'slow'],
  ['volume', 'alto', 'baixo', 'ganho'],
  ['tom', 'pitch', 'tonalidade'],
  ['desfocar', 'borrar', 'embacar', 'blur', 'pixelar', 'censurar'],
  ['senha', 'proteger', 'bloquear', 'cadeado', 'criptografar'],
  ['desbloquear', 'destravar', 'abrir'],
  ['assinar', 'assinatura', 'rubrica'],
  ['powerpoint', 'pptx', 'ppt', 'slide', 'apresentacao'],
  ['word', 'docx', 'doc', 'documento'],
  ['excel', 'xlsx', 'planilha'],
  ['zip', 'rar', '7z', 'compactado', 'zipado'],
  ['tamanho', 'peso', 'mb', 'kb', 'dimensao'],
  ['redimensionar', 'resize', 'dimensao', 'resolucao'],
  ['qr', 'qrcode'],
  ['marca dagua', 'watermark'],
  ['ruido', 'chiado', 'barulho', 'zumbido'],
  ['pagina', 'folha'],
  ['numerar', 'numero', 'numeracao', 'paginar'],
  ['filtro', 'efeito'],
]
const GRUPO_DE = new Map(SINONIMOS.flatMap((g) => g.map((p) => [p, g])))

/** Texto para a busca: sem acento, sem apóstrofo ("d’água" → "dagua"), pontuação vira espaço. */
const paraBusca = (texto) =>
  normalizar(texto)
    .replace(/['’‘`´]/g, '')
    .replace(/[^a-z0-9#+]+/g, ' ')
    .trim()

/** Singular aproximado: "imagens" → "imagem", "conversoes" → "conversao", "pdfs" → "pdf". */
function singular(p) {
  if (p.length <= 3) return p
  if (p.endsWith('oes') || p.endsWith('aes')) return `${p.slice(0, -3)}ao`
  if (p.endsWith('ns')) return `${p.slice(0, -2)}m`
  if (p.endsWith('is') && p.length > 4) return `${p.slice(0, -2)}l`
  if (p.endsWith('s') && !p.endsWith('ss')) return p.slice(0, -1)
  return p
}

/** Formas que contam como a palavra digitada (já no singular): ela e os sinônimos. */
function formas(palavra) {
  return [...new Set([palavra, ...(GRUPO_DE.get(palavra) ?? []).map((x) => x.split(' ').map(singular).join(' '))])]
}
/** O texto da ferramenta no mesmo formato da consulta: cada palavra no singular. */
const indexar = (texto) => ` ${paraBusca(texto).split(' ').map(singular).join(' ')} `

/** Palavras da consulta (sem as vazias), juntando expressões de sinônimos ("marca d agua"). */
function palavrasDa(consulta) {
  const texto = paraBusca(consulta).replace(/\bmarca d agua\b/g, 'marca dagua')
  return texto.split(' ').filter((p) => p && !VAZIAS.has(p)).map(singular)
}

// Campos de cada ferramenta, já preparados (o catálogo não muda em tempo de execução).
const indice = new Map()
const camposDe = (f) => {
  if (!indice.has(f)) {
    indice.set(f, {
      nome: indexar(f.nome),
      forte: indexar([f.titulo, ...(f.termos ?? [])].join(' ')),
      fraco: indexar([f.resumo, f.descricao, categoriaDa(f)?.nome, categoriaDa(f)?.rota].join(' ')),
    })
  }
  return indice.get(f)
}
/** Onde a palavra aparece: começo de palavra vale mais que meio ("cortar" acha "recortar"). */
const acerto = (campo, forma) => (campo.includes(` ${forma}`) ? 2 : campo.includes(forma) ? 1 : 0)

function pontuar(f, palavras) {
  const c = camposDe(f)
  let pontos = 0
  let faltam = 0
  for (const p of palavras) {
    let melhor = 0
    for (const forma of formas(p)) {
      // A palavra exata vale mais que o sinônimo.
      const peso = forma === p ? 1 : 0.8
      melhor = Math.max(melhor, peso * Math.max(acerto(c.nome, forma) * 3, acerto(c.forte, forma) * 1.5, acerto(c.fraco, forma) * 0.5))
    }
    if (melhor) pontos += melhor
    else faltam += 1
  }
  return { pontos, faltam }
}

/** Tipos e formatos de arquivo: "pdf para word", "foto em pdf" e "mp4 para gif" pedem o conversor. */
const FORMATO = '(pdf|word|docx?|odt|rtf|txt|html|markdown|md|excel|xlsx?|planilhas?|powerpoint|pptx?|slides?|jpe?g|png|webp|avif|gif|svg|bmp|heic|ico|imagem|imagens|fotos?|mp4|mov|mkv|webm|avi|videos?|mp3|wav|m4a|flac|ogg|opus|aac|audios?|zip|rar|7z|tar)'
const CONVERSAO = new RegExp(`\\b${FORMATO} (para|pra|em|to) ${FORMATO}\\b`)

/**
 * Busca por nome, título, termos, resumo e descrição, com sinônimos, plural
 * e sem as palavras vazias. Toda palavra precisa aparecer; numa frase longa
 * (3+ palavras), uma pode faltar, mas quem tem todas vem antes.
 */
export function buscarFerramentas(consulta, limite = 12) {
  const palavras = palavrasDa(consulta)
  if (!palavras.length) return []
  const tolerancia = palavras.length >= 3 ? 1 : 0
  const converter = CONVERSAO.test(paraBusca(consulta))
  const resultados = []
  for (const f of ferramentas) {
    const { pontos, faltam } = pontuar(f, palavras)
    const bonus = converter && f.slug === 'converter' ? 20 : 0
    if (pontos && faltam <= tolerancia) resultados.push({ f, pontos: pontos + bonus - faltam * 100 })
  }
  return resultados
    .sort((a, b) => b.pontos - a.pontos || (b.f.popular ? 1 : 0) - (a.f.popular ? 1 : 0))
    .slice(0, limite)
    .map((r) => r.f)
}
