/** Conteúdo das páginas de utilitários (ver README.md nesta pasta). */
export default {
  'utilitarios/qr-code': {
    palavraChave: 'gerador de qr code',
    intencoes: ['criar qr code de link', 'qr code da senha do wifi', 'qr code para whatsapp', 'qr code que não expira', 'qr code em svg para impressão'],
    sobre: [
      'Crie um QR Code para um link, um texto, a senha do Wi-Fi, uma conversa no WhatsApp com mensagem pronta, um e-mail ou um cartão de contato. Você escolhe a cor dos módulos e do fundo, a margem e o nível de correção de erros, e vê o código mudar enquanto preenche.',
      'O QR Code é gerado no navegador e guarda o conteúdo no próprio desenho: não passa por encurtador nem por servidor, por isso não expira e não tem limite de leituras. Baixe em PNG, de 512 a 4096 px, ou em SVG para imprimir em qualquer tamanho.',
    ],
    passos: [
      'Escolha o tipo no alto: Link, Texto, Wi-Fi, WhatsApp, E-mail ou Contato.',
      'Preencha os campos. O QR Code aparece ao lado.',
      'Em Aparência, ajuste as cores, a margem e a correção de erros, se quiser.',
      'Clique em “Baixar” e escolha PNG, com o tamanho, ou SVG.',
    ],
    formatos: { entrada: null, saida: ['PNG', 'SVG'] },
    perguntas: [
      {
        p: 'O QR Code expira?',
        r: 'Não. O conteúdo fica gravado no próprio código, sem passar por nenhum site intermediário. Ele funciona enquanto o link de destino existir, ou para sempre, no caso de Wi-Fi, texto e contato.',
      },
      {
        p: 'Como funciona o QR Code do Wi-Fi?',
        r: 'Digite o nome da rede e a senha e escolha a segurança (WPA/WPA2/WPA3, WEP ou aberta). Ao ler o código com a câmera, o celular oferece entrar na rede sem digitar a senha.',
      },
      {
        p: 'Posso mudar as cores?',
        r: 'Pode, mas mantenha os módulos escuros sobre fundo claro e com bom contraste. Se as duas cores forem parecidas demais, a página avisa, porque alguns celulares não conseguem ler.',
      },
      {
        p: 'Qual correção de erros usar?',
        r: 'A média (15%) serve para a maioria dos casos. Use alta ou máxima se o código for impresso num lugar onde pode sujar ou amassar; em troca, o desenho fica mais denso.',
      },
    ],
    relacionadas: ['imagem/editor', 'imagem/redimensionar', 'pdf/editor', 'utilitarios/base64'],
  },

  'utilitarios/hash': {
    palavraChave: 'hash md5',
    intencoes: ['verificar checksum sha256 de um arquivo', 'gerar md5 de um texto', 'conferir integridade de um download', 'calcular sha-512', 'crc32 de arquivo'],
    sobre: [
      'Calcule de uma vez MD5, SHA-1, SHA-256, SHA-512 e CRC32 de um ou vários arquivos, ou de um texto digitado. O uso mais comum é conferir um download: cole o hash publicado pelo site e a página diz se o arquivo é idêntico ao original ou se veio corrompido, incompleto ou alterado.',
      'O arquivo é lido em pedaços de 8 MB, então imagens de disco e vídeos de vários GB funcionam sem estourar a memória do navegador. Tudo é calculado no seu aparelho; nada é enviado.',
    ],
    passos: [
      'Escolha “Arquivos” e adicione um ou mais arquivos, ou escolha “Texto” e digite.',
      'Se tiver o hash oficial, cole em “Conferir com um hash (opcional)”.',
      'Clique em “Calcular hashes”.',
      'Copie o valor que precisar no botão ao lado de cada linha. Se colou um hash, veja se o aviso diz “O hash confere”.',
    ],
    formatos: { entrada: ['Qualquer arquivo', 'Texto'], saida: ['MD5', 'SHA-1', 'SHA-256', 'SHA-512', 'CRC32'] },
    perguntas: [
      {
        p: 'Qual algoritmo devo usar?',
        r: 'Use o que o site publicou; hoje o mais comum é o SHA-256. MD5 e SHA-1 ainda servem para detectar arquivo corrompido, mas não são seguros contra alteração proposital. CRC32 é uma verificação rápida, comum em compactados.',
      },
      {
        p: 'O hash de um texto muda com acentos e espaços?',
        r: 'Muda. Qualquer diferença altera o resultado, inclusive um espaço ou uma quebra de linha no fim. O texto é lido em UTF-8, o padrão da maioria dos sistemas.',
      },
      {
        p: 'Faz diferença colar o hash em maiúsculas?',
        r: 'Não. A conferência ignora maiúsculas e minúsculas e os espaços nas pontas.',
      },
    ],
    relacionadas: ['utilitarios/comparar', 'utilitarios/identificar', 'compactados/extrair', 'utilitarios/base64'],
  },

  'utilitarios/identificar': {
    palavraChave: 'formato real de um arquivo',
    intencoes: ['descobrir que tipo de arquivo é', 'abrir arquivo sem extensão', 'extensão de arquivo errada', 'ver o mime type de um arquivo', 'saber se um arquivo é um programa disfarçado'],
    sobre: [
      'A extensão do nome pode estar errada ou faltar; os primeiros bytes do arquivo, não. Esta ferramenta lê essa assinatura e mostra o formato real de um arquivo, a extensão certa e o tipo MIME, e avisa quando o nome não bate com o conteúdo, como um .jpg que na verdade é PNG.',
      'Também mostra as dimensões de imagens e vídeos, a duração e os codecs de áudio e vídeo, o número de páginas de PDFs e a data de modificação. Se um arquivo se apresenta como documento ou imagem mas é um programa executável, aparece um alerta. A análise é feita no seu aparelho, sem envio.',
    ],
    passos: [
      'Clique em “Escolher arquivos” ou arraste um ou mais arquivos para a página.',
      'Veja, para cada um, o formato reconhecido, a extensão real e o tipo MIME.',
      'Leia os avisos: extensão diferente do conteúdo ou programa disfarçado.',
      'Se quiser ver os bytes em hexadecimal, abra “Primeiros bytes (assinatura)”.',
    ],
    formatos: { entrada: ['Qualquer arquivo'], saida: null },
    perguntas: [
      {
        p: 'Como o formato é descoberto sem a extensão?',
        r: 'Quase todo formato começa com uma sequência fixa de bytes, a assinatura: um PDF começa com %PDF, um PNG com os bytes 89 50 4E 47. A ferramenta compara o começo do arquivo com uma lista dessas assinaturas.',
      },
      {
        p: 'O que faço quando a extensão está errada?',
        r: 'Renomeie o arquivo com a extensão indicada, por exemplo de .jpg para .png, e ele passa a abrir no programa certo. O conteúdo não muda, só o nome.',
      },
      {
        p: 'A ferramenta detecta vírus?',
        r: 'Não. Ela avisa quando um programa executável está escondido atrás de outra extensão, um truque comum em golpes, mas não faz análise de antivírus.',
      },
      {
        p: 'Por que um CSV ou JSON aparece só como “Texto”?',
        r: 'Formatos de texto não têm assinatura nos bytes. Nesses casos a ferramenta reconhece que o conteúdo é texto, e a extensão define o resto.',
      },
    ],
    relacionadas: ['converter', 'utilitarios/hash', 'utilitarios/comparar', 'utilitarios/texto', 'imagem/metadados'],
  },

  'utilitarios/comparar': {
    palavraChave: 'comparar dois arquivos',
    intencoes: ['saber se dois arquivos são iguais', 'comparar dois textos e ver as diferenças', 'diff de arquivos online', 'achar arquivo duplicado'],
    sobre: [
      'Escolha um arquivo em A e outro em B para saber se são idênticos byte a byte, mesmo com nomes diferentes. A comparação usa o SHA-256 dos dois e funciona com qualquer formato: fotos, vídeos, instaladores, backups.',
      'Quando são arquivos de texto (TXT, CSV, JSON, código, legendas…), a página mostra linha a linha o que entrou e o que saiu. Se forem binários do mesmo tamanho, informa quantos bytes diferem e a posição do primeiro. A comparação acontece no seu aparelho, sem envio.',
    ],
    passos: [
      'Em “Arquivo A”, escolha o primeiro arquivo; em “Arquivo B”, o segundo.',
      'Clique em “Comparar”.',
      'Leia o resultado: “Os arquivos são idênticos” ou “Os arquivos são diferentes”.',
      'Em textos, percorra a lista de diferenças: linhas com + foram acrescentadas, e com −, removidas.',
    ],
    formatos: { entrada: ['Qualquer arquivo'], saida: null },
    perguntas: [
      {
        p: 'Arquivos com nomes diferentes podem ser idênticos?',
        r: 'Sim. O nome e a data não entram na comparação, só o conteúdo. Duas cópias da mesma foto com nomes diferentes dão “idênticos”.',
      },
      {
        p: 'Dá para ver o que mudou entre dois documentos do Word?',
        r: 'Aqui, as linhas alteradas aparecem só em arquivos de texto puro. Um DOCX é binário por dentro: você saberá se os dois são iguais, mas não o que mudou. Para PDFs, use Comparar PDFs, que mostra o texto que entrou e saiu.',
      },
      {
        p: 'Os arquivos são enviados para comparar?',
        r: 'Não. Os dois são lidos em pedaços no seu aparelho, o que permite comparar arquivos grandes sem enviar nada.',
      },
    ],
    relacionadas: ['utilitarios/hash', 'pdf/comparar', 'utilitarios/texto', 'utilitarios/identificar'],
  },

  'utilitarios/calculadoras': {
    palavraChave: 'calcular tempo de download',
    intencoes: ['converter mb para gb', 'quantos mb tem um gb', 'quanto tempo demora para baixar um arquivo', 'diferença entre gb e gib', 'calcular taxa de compressão'],
    sobre: [
      'Em “Converter unidades”, digite um valor e veja na hora o equivalente em bits, bytes, KB, MB, GB e TB e nas unidades binárias KiB, MiB, GiB e TiB. É o jeito de entender por que um HD de 1 TB aparece com cerca de 931 GB no Windows.',
      'Em “Download e compressão”, informe o tamanho do arquivo e a velocidade da internet para calcular o tempo de download ou de upload. Ao lado, compare o tamanho antes e depois de compactar e veja a redução em porcentagem, a proporção e o espaço economizado.',
    ],
    passos: [
      'Escolha “Converter unidades” ou “Download e compressão” no alto.',
      'Para converter, digite o valor e escolha a unidade: a tabela mostra todas as outras.',
      'Para o tempo de download, preencha “Tamanho do arquivo” e “Velocidade da internet”, cada um com a sua unidade.',
      'Para a compressão, preencha “Antes” e “Depois” e veja a redução e a proporção.',
    ],
    formatos: null,
    perguntas: [
      {
        p: 'Por que meu HD de 1 TB aparece com 931 GB?',
        r: 'Fabricantes usam unidades decimais: 1 TB são 10¹² bytes. O Windows conta em binário, em que 1 TiB são 2⁴⁰ bytes, mas escreve “GB”. É a mesma quantidade de bytes, medida em outra régua.',
      },
      {
        p: 'Qual a diferença entre Mbps e MB/s?',
        r: 'Mbps (megabits por segundo) é como as operadoras anunciam a internet; MB/s (megabytes por segundo) é o que costuma aparecer no download. Um byte tem 8 bits, então 100 Mbps dão no máximo 12,5 MB/s.',
      },
      {
        p: 'O tempo calculado é exato?',
        r: 'É o tempo ideal, com a velocidade cheia o tempo todo. Na prática, conte de 10% a 30% a mais, porque os protocolos e as oscilações da rede consomem parte da velocidade.',
      },
    ],
    relacionadas: ['compactados/compactar', 'video/comprimir', 'imagem/comprimir', 'pdf/comprimir', 'utilitarios/identificar'],
  },

  'utilitarios/texto': {
    palavraChave: 'abrir e criar arquivos de texto',
    intencoes: ['corrigir acentos errados em arquivo txt', 'abrir arquivo csv sem excel', 'formatar json', 'converter arquivo de texto para utf-8', 'criar arquivo txt online'],
    sobre: [
      'Abra TXT, CSV, JSON, LOG, XML, Markdown e arquivos de código com numeração de linhas e busca. Se os acentos aparecem como “Ã©” ou “�”, troque a codificação (UTF-8, Windows-1252, ISO-8859-1 ou UTF-16) até o texto ficar certo e use “Salvar em UTF-8” para gravar a versão corrigida. JSON pode ser exibido formatado, com recuo.',
      'Em “Escrever novo”, você digita ou cola o conteúdo e escolhe o nome, o tipo (.txt, .csv, .json, .md, .html, .srt e outros), o fim de linha do Windows ou do Linux e, para CSV que vai abrir no Excel, o UTF-8 com BOM. O arquivo é lido e criado no seu aparelho.',
    ],
    passos: [
      'Para ler um arquivo, fique em “Abrir arquivo” e escolha ou arraste o arquivo.',
      'Se os acentos estiverem errados, mude a “Codificação”; use “Buscar” para achar um trecho.',
      'Clique em “Salvar em UTF-8” para baixar a versão corrigida.',
      'Para criar um arquivo, vá em “Escrever novo”, preencha o conteúdo, o nome e o tipo e clique em “Baixar arquivo”.',
    ],
    formatos: { entrada: ['TXT', 'CSV', 'JSON', 'LOG', 'XML', 'MD', 'código-fonte'], saida: ['TXT', 'CSV', 'JSON', 'MD', 'HTML', 'XML', 'LOG', 'INI', 'SRT'] },
    perguntas: [
      {
        p: 'Por que os acentos aparecem errados?',
        r: 'O arquivo foi gravado numa codificação e está sendo lido em outra, geralmente Windows-1252 (ANSI) lido como UTF-8. A detecção automática acerta na maioria dos casos; se não, escolha a codificação à mão e salve em UTF-8.',
      },
      {
        p: 'Como faço um CSV abrir com os acentos certos no Excel?',
        r: 'Em “Escrever novo”, escolha o tipo .csv e marque “UTF-8 com BOM”. Sem essa marca no começo do arquivo, o Excel costuma ler os acentos errado.',
      },
      {
        p: 'Tem limite de tamanho?',
        r: 'Para abrir, até 30 MB. Arquivos com mais de 20.000 linhas abrem, mas a tela mostra só as primeiras 20.000.',
      },
    ],
    relacionadas: ['documentos/texto', 'utilitarios/comparar', 'documentos/markdown', 'utilitarios/base64', 'utilitarios/identificar'],
  },

  'utilitarios/base64': {
    palavraChave: 'converter arquivo para base64',
    intencoes: ['imagem para base64', 'base64 para imagem', 'gerar data uri', 'decodificar base64 em arquivo', 'base64 para pdf'],
    sobre: [
      'Transforme uma imagem, fonte, PDF ou qualquer arquivo de até 20 MB em texto Base64, pronto para colar: como data URI, só o Base64, uma regra de CSS, uma tag img de HTML ou uma imagem em Markdown. Serve para embutir ícones pequenos numa página ou mandar um arquivo por um sistema que só aceita texto.',
      'No caminho inverso, cole um Base64 ou um data URI e baixe o arquivo de volta. O tipo é reconhecido pelos bytes, e imagens aparecem numa prévia antes de baixar. Tudo é feito no navegador; o arquivo e o texto não saem do seu aparelho.',
    ],
    passos: [
      'Escolha “Arquivo → Base64” ou “Base64 → Arquivo”.',
      'Para codificar, escolha ou arraste o arquivo e selecione a saída: Data URI, Só Base64, CSS, HTML ou Markdown.',
      'Clique em “Copiar” ou em “Baixar como .txt”.',
      'Para decodificar, cole o texto no campo e clique em “Baixar arquivo”.',
    ],
    formatos: { entrada: ['Qualquer arquivo até 20 MB', 'Texto em Base64 ou data URI'], saida: ['Data URI', 'Base64', 'CSS', 'HTML', 'Markdown', 'Arquivo original'] },
    perguntas: [
      {
        p: 'Por que o Base64 fica maior que o arquivo?',
        r: 'O Base64 escreve cada 3 bytes com 4 caracteres de texto, então o resultado fica cerca de 33% maior. Para imagens grandes, um arquivo separado costuma carregar melhor do que embutido.',
      },
      {
        p: 'Qual a diferença entre data URI e só Base64?',
        r: 'O data URI traz na frente o tipo do arquivo (por exemplo, data:image/png;base64,) e pode ir direto num src de HTML ou num url() de CSS. “Só Base64” é o texto puro, para APIs e sistemas que pedem o tipo separado.',
      },
      {
        p: 'Aceita Base64 com - e _ (URL-safe)?',
        r: 'Sim. Na decodificação, a variante com - e _ é aceita, assim como quebras de linha e espaços no meio do texto.',
      },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/favicon', 'utilitarios/hash', 'utilitarios/identificar', 'utilitarios/qr-code'],
  },
}
