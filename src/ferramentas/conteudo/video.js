/**
 * Conteúdo das páginas de vídeo (ver README.md nesta pasta).
 * Formatos, limites e nomes de botões conferidos em src/ferramentas/video/,
 * src/motores/midia.js e api/ (download por link).
 */

const VIDEOS_ENTRADA = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI', 'M4V', '3GP', 'WMV', 'FLV', 'MPEG', 'TS', 'OGV']
const SAIDA_EDITOR = ['MP4', 'WebM', 'MOV', 'MKV', 'GIF', 'MP3 (só o áudio)']

export default {
  'video/baixar': {
    palavraChave: 'baixar vídeos do youtube',
    intencoes: [
      'baixar vídeo do tiktok sem marca d’água',
      'baixar música do youtube em mp3',
      'baixar shorts do youtube',
      'salvar vídeo pelo link',
      'baixar miniatura do youtube',
    ],
    sobre: [
      'Cole o link de um vídeo do YouTube (inclusive Shorts) ou do TikTok e escolha o que baixar: o vídeo em MP4 nas qualidades que a plataforma oferece, só o áudio em MP3 ou a miniatura. No TikTok, o arquivo sai sem a marca d’água e sem o @ do autor. Não precisa de cadastro nem de instalar nada.',
      'Aqui o caminho é diferente das outras ferramentas do site: o link passa pelo nosso servidor, que busca o vídeo e repassa o arquivo direto para o seu navegador, sem guardar nada. Quando o YouTube bloqueia o nosso servidor, algumas qualidades aparecem como “preparadas por um serviço parceiro”: esse serviço monta o arquivo e o navegador baixa direto dele. Nas demais opções, juntar vídeo e áudio em HD e converter para MP3 acontece no seu aparelho.',
    ],
    passos: [
      'Copie o link do vídeo no app ou no site (Compartilhar → Copiar link).',
      'Cole o link no campo ou clique em Colar: a busca começa sozinha e reconhece se é YouTube ou TikTok.',
      'Escolha a aba Vídeo (MP4) ou Só o áudio (MP3) e a qualidade na tabela.',
      'Clique em Baixar. As opções que mostram uma barra de progresso são montadas no navegador antes e salvam sozinhas ao terminar.',
    ],
    formatos: {
      entrada: ['Link do YouTube (vídeo ou Shorts)', 'Link do TikTok'],
      saida: ['MP4', 'WebM', 'MP3', 'M4A', 'Miniatura (imagem)'],
    },
    perguntas: [
      {
        p: 'O vídeo do TikTok sai sem marca d’água?',
        r: 'Sim. Baixamos o arquivo original, sem a marca d’água e sem o @ do app. As qualidades mais altas do TikTok vêm em H.265 e são convertidas para H.264 no seu navegador, para abrir em qualquer player; por isso demoram mais.',
      },
      {
        p: 'Posso usar o que eu baixar como quiser?',
        r: 'Não necessariamente. Direitos autorais continuam valendo: baixe só seus próprios vídeos ou conteúdo que o autor permite usar, e respeite os termos de uso do YouTube e do TikTok.',
      },
      {
        p: 'O vídeo passa pelo servidor de vocês?',
        r: 'O link, sim: o servidor busca o vídeo e repassa o arquivo para o seu navegador, sem guardar nada. Nas opções “preparadas por um serviço parceiro”, usadas quando o YouTube bloqueia o nosso servidor, o arquivo é montado por esse serviço e baixado direto dele.',
      },
      {
        p: 'Por que aparece “O YouTube não liberou este vídeo”?',
        r: 'Ou o vídeo pede login (restrição de idade ou vídeo privado), ou o YouTube bloqueou o nosso servidor por um tempo. Vídeos privados e restritos não são baixados; no caso do bloqueio, tente de novo mais tarde.',
      },
      {
        p: 'Tem limite de duração?',
        r: 'Sim: para manter o serviço gratuito, baixamos vídeos de até 2 horas. Transmissões ao vivo só podem ser baixadas depois que a gravação for publicada, e posts de fotos do TikTok ainda não são suportados.',
      },
    ],
    relacionadas: ['audio/baixar', 'video/cortar', 'video/comprimir', 'converter', 'video/editor'],
  },

  'video/comprimir': {
    palavraChave: 'comprimir vídeo',
    intencoes: [
      'diminuir o tamanho de um vídeo',
      'vídeo para caber no whatsapp',
      'reduzir vídeo para enviar por e-mail',
      'vídeo muito pesado',
    ],
    sobre: [
      'Deixe um vídeo menor para enviar por mensagem, anexar num e-mail ou liberar espaço. Você escolhe um nível de compressão (Leve, Recomendada ou Forte) ou digita o tamanho final em MB, e a qualidade é calculada para caber nele, como nos 16 MB do WhatsApp.',
      'A compressão roda no seu navegador: o vídeo não sai do seu aparelho. Quando o navegador tem aceleração de vídeo, ela é usada; senão, o trabalho é feito em WebAssembly, mais devagar. O resultado sai sempre em MP4, o formato que abre em qualquer celular, computador e rede social.',
    ],
    passos: [
      'Clique em Escolher arquivo ou arraste o vídeo para a página.',
      'Em Como comprimir, escolha Por nível (Leve, Recomendada ou Forte) ou Tamanho final e digite o limite em MB.',
      'Clique em Comprimir vídeo e acompanhe a barra de progresso.',
      'Compare o tamanho novo com o original e clique em Baixar.',
    ],
    formatos: { entrada: VIDEOS_ENTRADA, saida: ['MP4 (H.264)'] },
    perguntas: [
      {
        p: 'Qual nível de compressão escolher?',
        r: 'Leve mantém até 1080p com qualidade alta. Recomendada vai até 720p e serve bem para WhatsApp e e-mail. Forte vai até 480p e gera o menor arquivo. Se o resultado ficar maior que o original, mantemos o original.',
      },
      {
        p: 'Como faço o vídeo caber em 16 MB para o WhatsApp?',
        r: 'Escolha Tamanho final e digite 16. A qualidade é calculada pela duração do vídeo, com espaço reservado para o áudio, e a resolução diminui quando necessário. Se o vídeo for longo demais para esse tamanho, avisamos: aí é preciso cortar um trecho antes ou aceitar um limite maior.',
      },
      {
        p: 'Meu vídeo é enviado para algum servidor?',
        r: 'Não. A compressão acontece no seu navegador e o arquivo não sai do seu aparelho. Por isso, o tempo depende da potência do seu computador ou celular.',
      },
      {
        p: 'Tem limite de tamanho?',
        r: 'Aceitamos um vídeo por vez, de até 2 GB. Acima disso, o navegador costuma ficar sem memória.',
      },
    ],
    relacionadas: ['video/cortar', 'video/juntar-dividir', 'converter', 'imagem/comprimir', 'pdf/comprimir'],
  },

  'video/editor': {
    palavraChave: 'editor de vídeo online',
    intencoes: [
      'editar vídeo no navegador sem instalar',
      'juntar vídeos e fotos com música',
      'editor de vídeo grátis sem marca d’água',
      'fazer vídeo vertical para reels',
    ],
    sobre: [
      'Um editor com linha do tempo e trilhas, que abre no navegador sem instalar nada. Monte vídeos, imagens e GIFs em sequência, corte, divida, mude a velocidade, recorte e gire, aplique filtros, efeitos e transições, escreva textos e legendas, cubra rostos e tire fundo verde. No áudio, há música, narração gravada pelo microfone, redução de ruído, normalização em LUFS e ducking.',
      'Tudo é processado no seu aparelho: os arquivos não são enviados. A prévia é desenhada pelas mesmas funções que geram o arquivo final, e o projeto fica salvo no navegador para você continuar depois. Ao terminar, exporte em MP4, WebM, MOV, MKV, GIF ou só o som em MP3, com resolução até 4K.',
    ],
    passos: [
      'Clique em Escolher arquivos ou solte vídeos, imagens, GIFs ou áudios na área da prévia.',
      'Escolha uma ferramenta na barra lateral (Cortar, Transformar, Velocidade, Texto, Áudio…) e ajuste as opções no painel à direita.',
      'Organize clipes e camadas na linha do tempo: arraste para mudar de lugar e puxe as pontas para encurtar ou alongar.',
      'Clique em Exportar, escolha formato, resolução e qualidade e confirme.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros vídeos', 'GIF', 'JPG', 'PNG', 'WebP', 'MP3', 'WAV', 'M4A', 'OGG', 'FLAC'],
      saida: SAIDA_EDITOR,
    },
    perguntas: [
      {
        p: 'Preciso instalar algum programa ou criar conta?',
        r: 'Não. O editor funciona no navegador, sem cadastro, e os arquivos ficam no seu aparelho. Para exportar, o navegador precisa codificar vídeo (WebCodecs), o que as versões atuais do Chrome, do Edge e do Firefox fazem; se o seu não fizer, o editor avisa antes.',
      },
      {
        p: 'O vídeo exportado sai com marca d’água?',
        r: 'Não. O arquivo sai só com o que você colocou nele.',
      },
      {
        p: 'Se eu fechar a aba, perco a edição?',
        r: 'Não. O projeto e os arquivos usados ficam guardados no próprio navegador e voltam quando você abre o editor de novo. Nada disso sai do seu aparelho; limpar os dados do site apaga esse rascunho.',
      },
      {
        p: 'Dá para fazer vídeo vertical para Reels, TikTok e Shorts?',
        r: 'Sim. Em Mídia → Projeto, escolha o formato de tela 9:16; também há 16:9, 1:1, 4:5, 4:3 e 21:9. Em Transformar → Posição, cada clipe pode ficar inteiro, preencher a tela ou ter as bordas desfocadas.',
      },
      {
        p: 'Quais formatos posso exportar?',
        r: 'MP4, WebM, MOV e MKV, com resolução até 4K ou personalizada; GIF animado para vídeos de até 30 segundos (sem som); e MP3 só com o áudio. A qualidade pode ser escolhida por nível, por tamanho exato do arquivo ou por bitrate.',
      },
    ],
    relacionadas: ['video/juntar-dividir', 'video/comprimir', 'video/baixar', 'audio/editor', 'imagem/editor', 'converter'],
  },

  'video/cortar': {
    palavraChave: 'cortar vídeo',
    intencoes: [
      'tirar o começo de um vídeo',
      'apagar um trecho do meio do vídeo',
      'encurtar vídeo',
      'aparar vídeo online',
    ],
    sobre: [
      'Corte o começo e o fim de um vídeo ou tire um pedaço do meio sem instalar nada. Você define o trecho que fica digitando os tempos, puxando as pontas do clipe na linha do tempo ou dividindo no ponto do cursor e excluindo a parte que não quer.',
      'A página abre o editor de vídeo já na ferramenta Cortar, com as outras edições à mão: texto, música, filtros e velocidade. O vídeo é processado no seu navegador e não sai do seu aparelho. No fim, exporte em MP4 ou em outro formato.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Leve o cursor da linha do tempo até o ponto do corte e clique em Cortar antes (Q) para tirar o começo ou em Cortar depois (W) para tirar o fim.',
      'Para tirar um trecho do meio, clique em Dividir (S) no início e no fim dele, selecione o pedaço do meio e clique em Excluir clipe.',
      'Clique em Exportar e baixe o vídeo cortado.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Como cortar no segundo exato?',
        r: 'Selecione o clipe e digite os tempos em “Do arquivo, de” e “Até”, no painel Cortar. Logo abaixo aparece quanto o clipe vai durar na linha do tempo.',
      },
      {
        p: 'Dá para tirar vários trechos do mesmo vídeo?',
        r: 'Sim. Divida o clipe quantas vezes precisar e exclua os pedaços que não quer: o que sobra fica emendado, na ordem. Com Para antes e Para depois, você também muda a ordem dos pedaços.',
      },
      {
        p: 'Dá para suavizar o corte?',
        r: 'Sim. No painel Cortar, use Fade in do clipe e Fade out do clipe para a imagem e o som entrarem e saírem do preto. Entre dois pedaços, você pode pôr uma transição em Transições.',
      },
      {
        p: 'Consigo cortar um trecho e salvar como GIF?',
        r: 'Sim. Ao exportar, escolha GIF: funciona para vídeos de até 30 segundos e sai sem som. Diminua a largura ou os quadros por segundo para o arquivo ficar menor.',
      },
      {
        p: 'E se eu só quiser dividir o vídeo em partes?',
        r: 'Use a ferramenta Juntar e dividir vídeos: ela divide em partes iguais, a cada tantos segundos ou nos tempos que você digitar, e baixa tudo num ZIP.',
      },
    ],
    relacionadas: ['video/juntar-dividir', 'video/comprimir', 'video/velocidade', 'audio/cortar', 'video/editor'],
  },

  'video/recortar': {
    palavraChave: 'recortar vídeo',
    intencoes: [
      'tirar tarja preta do vídeo',
      'deixar vídeo vertical para reels',
      'deixar vídeo quadrado',
      'crop de vídeo online',
    ],
    sobre: [
      'Recorte a imagem do vídeo para tirar bordas, tarjas pretas, um logo no canto ou qualquer coisa que não quer mostrar. O recorte pode ser livre ou numa proporção fixa: 16:9, 9:16, 1:1, 4:5 ou 4:3, e você vê o resultado na prévia antes de aplicar.',
      'Recortar uma parte da imagem é diferente de mudar o formato da tela do vídeo final. Para deixar um vídeo horizontal em pé, escolha 9:16 em Mídia → Projeto e ajuste o enquadramento em Transformar → Posição. Tudo acontece no seu navegador; o vídeo não é enviado.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo. O editor já abre em Transformar → Recortar.',
      'Escolha a Proporção do recorte: Livre, 16:9, 9:16, 1:1, 4:5 ou 4:3.',
      'Arraste o retângulo e as alças sobre o vídeo, ou digite Esquerda, Topo, Largura e Altura em porcentagem.',
      'Clique em Aplicar e depois em Exportar.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Por que o recorte não ficou no vídeo?',
        r: 'O recorte só vale depois de clicar em Aplicar. Se você trocar de ferramenta ou de tópico antes disso, o retângulo é descartado.',
      },
      {
        p: 'Como deixar um vídeo horizontal no formato vertical (9:16)?',
        r: 'Em Mídia → Projeto, escolha o formato de tela 9:16. Depois, em Transformar → Posição, use Preencher para cobrir a tela e mova o enquadramento, ou Encaixar com o fundo Desfocado para mostrar o vídeo inteiro.',
      },
      {
        p: 'O recorte vale para todos os clipes?',
        r: 'Não: cada clipe tem o seu recorte, então selecione e recorte um por um. O formato de tela, em Mídia → Projeto, é que vale para o vídeo todo.',
      },
      {
        p: 'O vídeo perde resolução ao recortar?',
        r: 'Um pouco: a parte que fica tem menos pixels que o quadro inteiro. Escolher uma resolução maior na exportação deixa o arquivo maior, mas não recupera detalhe.',
      },
    ],
    relacionadas: ['video/girar', 'video/cortar', 'imagem/recortar', 'video/comprimir', 'video/editor'],
  },

  'video/girar': {
    palavraChave: 'girar vídeo',
    intencoes: [
      'vídeo gravado de lado',
      'virar vídeo de cabeça para baixo',
      'espelhar vídeo da câmera frontal',
      'rotacionar vídeo 90 graus',
    ],
    sobre: [
      'Endireite um vídeo gravado de lado ou de cabeça para baixo com os botões de 90°, ou acerte um horizonte torto com o ângulo livre, de -180° a 180°. Também dá para espelhar na horizontal, útil quando a câmera frontal deixa textos ao contrário, ou na vertical.',
      'A página abre o editor de vídeo em Transformar → Girar. O giro de 90° troca o formato da imagem, então um vídeo deitado vira em pé; o ângulo livre gira a imagem dentro da tela. O processamento é feito no seu navegador e o arquivo exportado não leva marca d’água.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Em Transformar → Girar, clique em 90° esquerda ou 90° direita até o vídeo ficar na posição certa.',
      'Se precisar, use Espelhar ↔ ou Espelhar ↕, ou ajuste o Ângulo para endireitar o horizonte.',
      'Clique em Exportar e baixe o vídeo.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Girar 90° deixa barras pretas dos lados?',
        r: 'Não: o giro de 90° muda o formato da imagem, e um vídeo deitado vira um vídeo em pé. Já o ângulo livre gira a imagem dentro da tela e pode mostrar os cantos; aumente o Zoom em Transformar → Posição para escondê-los.',
      },
      {
        p: 'Como girar vários vídeos de uma vez?',
        r: 'Gire um clipe e clique em Aplicar em todos os clipes, que aparece quando o projeto tem mais de um. O mesmo giro e espelhamento vão para os outros clipes.',
      },
      {
        p: 'Quando usar Espelhar?',
        r: 'Quando a câmera frontal deixa textos e logos ao contrário, ou para trocar o lado de uma cena. Espelhar ↔ vira da esquerda para a direita; Espelhar ↕ vira de cima para baixo. O som não muda.',
      },
      {
        p: 'O vídeo perde qualidade ao girar?',
        r: 'O vídeo é codificado de novo ao exportar. Com a resolução Original e a qualidade Alta ou Máxima, a diferença para o arquivo original é pequena.',
      },
    ],
    relacionadas: ['video/recortar', 'video/cortar', 'imagem/girar', 'video/comprimir', 'video/editor'],
  },

  'video/velocidade': {
    palavraChave: 'acelerar vídeo',
    intencoes: [
      'deixar vídeo em câmera lenta',
      'slow motion online',
      'vídeo de trás para frente',
      'fazer timelapse de um vídeo',
      'vídeo em 2x',
    ],
    sobre: [
      'Acelere um vídeo para encurtar uma cena longa ou deixe em câmera lenta para mostrar um detalhe. Há velocidades prontas de 0,25× a 8× e um campo para digitar qualquer valor de 0,1× a 10×. Em Curva, a velocidade muda dentro do trecho, com rampas prontas como Herói e Montagem ou cinco pontos que você arrasta.',
      'Também dá para fazer o vídeo tocar de trás para frente e escolher se a voz mantém o tom ou fica grave e aguda, como numa fita. A página abre o editor de vídeo já em Velocidade; o processamento é feito no seu navegador, sem enviar o arquivo.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Em Velocidade → Constante, clique numa das velocidades prontas ou digite o valor.',
      'Para variar dentro do trecho, abra Curva e escolha uma rampa ou arraste os pontos. Marque Ao contrário (reverso) se quiser o vídeo de trás para frente.',
      'Clique em Exportar e baixe o vídeo.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'O som fica estranho ao acelerar ou desacelerar?',
        r: 'Com Manter o tom da voz ligado, que é o padrão, a fala fica mais rápida ou mais lenta sem ficar fina ou grossa. Desligado, o som muda de tom junto com a velocidade, como uma fita.',
      },
      {
        p: 'Como mudar a velocidade só de uma parte do vídeo?',
        r: 'Divida o clipe no começo e no fim da parte (Dividir, no painel Cortar), selecione o pedaço e mude a velocidade só dele. Para passar do normal ao lento aos poucos, use uma curva.',
      },
      {
        p: 'O que é a curva de velocidade?',
        r: 'É uma rampa: a velocidade muda ao longo do trecho. Há rampas prontas como Herói (câmera lenta no meio), Acelerar e Desacelerar, e você pode arrastar os 5 pontos (começo, ¼, meio, ¾ e fim). A duração na linha do tempo se ajusta sozinha.',
      },
      {
        p: 'Dá para fazer um timelapse?',
        r: 'Sim. Use 4× ou 8× nas velocidades prontas, ou digite até 10×. Se o som acelerado não interessar, marque Tirar o som original (mudo) em Áudio.',
      },
    ],
    relacionadas: ['video/cortar', 'audio/velocidade', 'video/musica', 'video/filtros', 'video/editor'],
  },

  'video/texto': {
    palavraChave: 'texto e legenda em vídeo',
    intencoes: [
      'escrever no vídeo',
      'colocar legenda em vídeo',
      'importar arquivo srt no vídeo',
      'título animado em vídeo',
      'legenda embutida no vídeo',
    ],
    sobre: [
      'Escreva títulos, chamadas e legendas por cima do vídeo e escolha quando cada texto aparece e some. Há estilos prontos (Título, Legenda, Contorno, Neon, Cinema e outros), dez fontes, contorno, sombra, caixa de fundo e animações de entrada e saída, como deslizar, zoom e máquina de escrever.',
      'Se você já tem as legendas num arquivo .srt ou .vtt, importe: cada fala vira um texto no tempo certo, numa trilha própria. O texto fica gravado na imagem do vídeo exportado. A página abre o editor de vídeo em Texto, e tudo é feito no seu navegador.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Leve o cursor até onde o texto deve aparecer e clique num estilo em Estilos, ou em Novo texto.',
      'Digite o texto no painel, ajuste fonte, cor, Contorno e Animar, e arraste a caixa no vídeo para posicionar. Na linha do tempo, puxe as pontas para definir quanto tempo ele fica.',
      'Clique em Exportar e baixe o vídeo com o texto.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros', 'SRT e VTT (legendas)'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'GIF', 'SRT (legendas)'],
    },
    perguntas: [
      {
        p: 'Como colocar legendas de um arquivo .srt?',
        r: 'Em Texto → Legendas, clique em Importar legendas e escolha o arquivo .srt ou .vtt. Cada fala entra na hora certa, numa trilha chamada Legendas, com o estilo Legenda. Depois dá para editar cada uma ou mudar o estilo.',
      },
      {
        p: 'As legendas são geradas automaticamente a partir da fala?',
        r: 'Não. O editor não transcreve o áudio: você digita os textos ou importa um arquivo .srt ou .vtt pronto. Depois de editar, dá para baixar os textos da trilha como .srt, em Texto → Legendas.',
      },
      {
        p: 'Quem assiste consegue desligar a legenda?',
        r: 'Não. O texto é gravado na imagem do vídeo (legenda embutida). Se precisar de legenda que liga e desliga, baixe o .srt e envie junto com o vídeo na plataforma.',
      },
      {
        p: 'Quais fontes posso usar?',
        r: 'Inter e Plus Jakarta Sans vêm com o site; Arial, Verdana, Trebuchet MS, Georgia, Times New Roman, Courier New, Impact e Comic Sans MS usam as fontes do seu sistema. Também dá para mudar peso, itálico, maiúsculas e o espaço entre letras e entre linhas.',
      },
    ],
    relacionadas: ['video/musica', 'video/censurar', 'imagem/texto', 'video/cortar', 'video/editor'],
  },

  'video/musica': {
    palavraChave: 'colocar música',
    intencoes: [
      'música de fundo no vídeo',
      'gravar narração em cima do vídeo',
      'abaixar a música quando alguém fala',
      'trocar o som do vídeo',
      'adicionar efeito sonoro em vídeo',
    ],
    sobre: [
      'Coloque uma música de fundo, um efeito sonoro ou uma narração no vídeo. A narração pode vir de um arquivo ou ser gravada pelo microfone ali mesmo, com o vídeo tocando sem som para você acompanhar. A música pode repetir até o fim e abaixar sozinha quando há fala (ducking).',
      'O editor de vídeo abre em Áudio → Adicionar, com o resto à mão: volume por trecho, fades, redução de ruído, equalizador e normalização em -14 ou -16 LUFS. A mixagem é feita pelo FFmpeg no seu aparelho; nem o vídeo nem a música são enviados.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Em Áudio → Adicionar, clique em Música, Efeito sonoro ou Narração (arquivo), ou em Gravar para narrar pelo microfone.',
      'Selecione a música e, em Volume, ajuste o volume e os fades e marque Repetir (loop) e Abaixar sozinho quando houver fala (ducking).',
      'Clique em Exportar e baixe o vídeo com o som novo.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM e outros vídeos', 'MP3', 'WAV', 'M4A', 'AAC', 'OGG', 'OPUS', 'FLAC'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'MP3 (só o áudio)'],
    },
    perguntas: [
      {
        p: 'Como trocar o som original pela música?',
        r: 'Selecione o clipe de vídeo e, em Áudio → Volume, marque Tirar o som original (mudo). Depois adicione a música em Áudio → Adicionar.',
      },
      {
        p: 'O que é ducking?',
        r: 'É a música abaixar sozinha enquanto o vídeo ou a narração têm som. Para ligar, selecione a música e marque Abaixar sozinho quando houver fala (ducking), em Áudio → Volume.',
      },
      {
        p: 'A música é mais curta que o vídeo. O que faço?',
        r: 'Marque Repetir (loop): ela toca de novo do começo até o fim do item na linha do tempo. Puxe a ponta do item na trilha até onde a música deve ir e use o Fade out do som para terminar suave.',
      },
      {
        p: 'Posso baixar só o áudio da montagem?',
        r: 'Sim. Em Áudio → Geral, clique em Baixar só o som (MP3), ou escolha MP3 na janela de exportação. Sai a mistura do som dos clipes com a música, os efeitos e a narração.',
      },
      {
        p: 'Posso usar qualquer música?',
        r: 'Para publicar, use músicas suas, livres de direitos ou que você tem licença para usar. Plataformas como YouTube e Instagram podem silenciar ou bloquear vídeos com músicas protegidas.',
      },
    ],
    relacionadas: ['audio/editor', 'audio/gravador', 'audio/melhorar-voz', 'video/texto', 'audio/baixar', 'video/editor'],
  },

  'video/filtros': {
    palavraChave: 'filtros de vídeo',
    intencoes: [
      'clarear vídeo escuro',
      'deixar vídeo preto e branco',
      'filtro vintage em vídeo',
      'corrigir a cor do vídeo',
      'aumentar contraste e saturação',
    ],
    sobre: [
      'Aplique um filtro pronto ao vídeo ou corrija a imagem à mão. Os filtros vêm em grupos como Cinema, Vintage, P&B, Frios, Quentes e Dramáticos, cada um com intensidade ajustável. Em Personalizado, há controles de luz (exposição, brilho, contraste, sombras, realces), cor (temperatura, saturação, vibração), tons e detalhe (nitidez, vinheta).',
      'Você vê o resultado ao vivo na prévia, e o arquivo exportado sai igual. A página abre o editor de vídeo em Filtros; o vídeo é processado no seu navegador e não sai do seu aparelho. Para efeitos como VHS, glitch e grão, use a ferramenta Efeitos, logo abaixo na barra lateral.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Em Filtros → Prontos, clique num filtro e ajuste a Intensidade.',
      'Para corrigir à mão, abra Personalizado e mexa em Luz, Cor, Tons ou Detalhe. Clique duas vezes num controle para voltar ao zero.',
      'Clique em Exportar e baixe o vídeo.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Como clarear um vídeo escuro?',
        r: 'Em Filtros → Personalizado → Luz, aumente Exposição ou Sombras. Sombras clareia só as partes escuras, sem estourar as partes claras. Se a imagem ficar sem vida, suba um pouco o Contraste.',
      },
      {
        p: 'O filtro vale para todos os clipes?',
        r: 'O filtro vale para o clipe selecionado. Para o mesmo visual no vídeo inteiro, crie uma camada de ajuste em Elementos → Ajuste → No vídeo todo e escolha o filtro nela: ele vale para tudo o que estiver embaixo.',
      },
      {
        p: 'Dá para usar o filtro só num trecho?',
        r: 'Sim. Crie uma camada de ajuste em Elementos → Ajuste → No cursor e puxe as pontas dela na linha do tempo. O filtro só vale enquanto ela aparece, e Força do ajuste controla a intensidade.',
      },
      {
        p: 'Como deixar o vídeo em preto e branco?',
        r: 'Escolha um filtro do grupo P&B, como Noir ou Alto contraste, ou, em Personalizado → Cor, leve Preto e branco a 100%.',
      },
    ],
    relacionadas: ['imagem/filtros', 'video/fundo-verde', 'video/velocidade', 'video/texto', 'video/editor'],
  },

  'video/censurar': {
    palavraChave: 'desfocar rosto',
    intencoes: [
      'borrar placa de carro em vídeo',
      'pixelar rosto no vídeo',
      'esconder dados pessoais em vídeo',
      'colocar tarja em vídeo',
      'censurar parte do vídeo',
    ],
    sobre: [
      'Esconda rostos, placas de carro, telas com dados e qualquer área que não deve aparecer. A área pode ser pixelada, desfocada, coberta por uma tarja de cor ou por um vidro fosco, no formato de retângulo, retângulo arredondado ou elipse, e só aparece no trecho que você escolher.',
      'O vídeo é processado no seu navegador, então o material sensível não é enviado a nenhum servidor. A página abre o editor de vídeo em Elementos → Censura; cada área de censura fica numa trilha da linha do tempo, como um texto, e pode ser movida e esticada.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo.',
      'Leve o cursor até onde o rosto ou a placa aparece e clique em Nova censura.',
      'Arraste a área sobre o que quer esconder e escolha o estilo (Pixelado, Desfoque, Tarja ou Vidro fosco), a forma e a Intensidade.',
      'Na linha do tempo, puxe as pontas da censura para cobrir o trecho certo e clique em Exportar.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'A censura acompanha o rosto quando a pessoa se mexe?',
        r: 'Não automaticamente: a área fica onde você a colocou. Se a pessoa anda, divida a censura em pedaços (Dividir aqui, no painel Cortar) e reposicione cada um, ou use uma área maior, que cubra todo o caminho.',
      },
      {
        p: 'Alguém consegue tirar a censura do vídeo exportado?',
        r: 'A área é gravada na imagem do arquivo exportado. Ainda assim, pixelado ou desfoque com intensidade baixa podem deixar o rosto reconhecível: aumente a Intensidade ou use a Tarja, que cobre por completo.',
      },
      {
        p: 'Posso censurar várias áreas ao mesmo tempo?',
        r: 'Sim. Cada clique em Nova censura cria outra área, com estilo, forma e tempo próprios. Também dá para clicar com o botão direito no vídeo e escolher Censura aqui.',
      },
      {
        p: 'E para esconder um palavrão no áudio?',
        r: 'A censura só esconde a imagem. Para o som, use Áudio → Por trecho: adicione pontos de volume em volta da palavra e leve o volume a zero entre eles.',
      },
    ],
    relacionadas: ['imagem/pixelar', 'video/recortar', 'video/texto', 'imagem/metadados', 'video/editor'],
  },

  'video/fundo-verde': {
    palavraChave: 'tirar o fundo verde',
    intencoes: [
      'chroma key online',
      'trocar o fundo do vídeo',
      'remover green screen',
      'colocar imagem atrás da pessoa no vídeo',
      'chroma key com fundo azul',
    ],
    sobre: [
      'Tire o fundo verde de um vídeo e coloque outra coisa no lugar: uma imagem, outro vídeo (que toca em loop), uma cor ou o próprio vídeo desfocado. Também funciona com fundo azul, branco, preto ou outra cor lisa, escolhida no seletor ou com o conta-gotas, nos navegadores que o oferecem.',
      'A cor sai quadro a quadro no seu aparelho, igual na prévia e no arquivo final, sem enviar nada. A página abre o editor de vídeo em Fundo. Para pôr a pessoa recortada sobre outro vídeo do projeto, coloque o vídeo com tela verde numa trilha por cima e ligue o chroma key nele.',
    ],
    passos: [
      'Clique em Escolher arquivos e abra o vídeo gravado com fundo verde.',
      'Em Fundo → Tirar a cor, clique em Verde (ou em outra cor, ou em Pegar para usar o conta-gotas) e ajuste Tolerância, Suavidade da borda e Tirar o reflexo da cor.',
      'Em Fundo novo, escolha o que entra no lugar: Cor, Imagem, Vídeo ou Desfocado. Para Imagem ou Vídeo, clique em Escolher.',
      'Clique em Exportar e baixe o vídeo.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI e outros', 'JPG, PNG ou WebP (fundo novo)'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'GIF'],
    },
    perguntas: [
      {
        p: 'Sobrou verde nas bordas ou no cabelo. Como resolver?',
        r: 'Aumente Tirar o reflexo da cor, que tira o verde que vaza no cabelo e nas bordas, e suba um pouco a Suavidade da borda. Se ainda sobrar fundo, aumente a Tolerância; se começar a sumir parte da pessoa, diminua.',
      },
      {
        p: 'Funciona sem tela verde, com qualquer fundo?',
        r: 'O chroma key tira uma cor lisa: funciona com fundo verde, azul ou uma parede de cor uniforme e bem iluminada. Um fundo com objetos ou várias cores não sai inteiro.',
      },
      {
        p: 'Posso pôr a pessoa recortada em cima de outro vídeo?',
        r: 'Sim. Deixe o vídeo de fundo na trilha principal e coloque o vídeo com tela verde por cima, em Elementos → Imagem. Selecione-o, ligue o chroma key em Fundo e mova ou redimensione a pessoa direto na prévia.',
      },
      {
        p: 'O que faz a opção Desfocado?',
        r: 'Em vez de trocar o fundo, ela usa o próprio vídeo borrado atrás de quem ficou, como uma câmera com fundo desfocado. A força do efeito fica em Desfoque do fundo.',
      },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/desfocar-fundo', 'video/filtros', 'video/recortar', 'video/editor'],
  },

  'video/juntar-dividir': {
    palavraChave: 'juntar vídeos',
    intencoes: [
      'unir vários vídeos em um',
      'dividir vídeo em partes para stories',
      'cortar vídeo a cada 60 segundos',
      'emendar vídeos de tamanhos diferentes',
      'separar vídeo longo em partes',
    ],
    sobre: [
      'Junte até 20 vídeos em um só, na ordem que você escolher, mesmo que tenham tamanhos, proporções ou taxas de quadro diferentes: cada um é encaixado no tamanho final com barras pretas, sem distorcer. Vídeos sem som entram com silêncio, para o áudio dos outros não sair do lugar.',
      'Ou divida um vídeo em partes: iguais, a cada tantos segundos (60 para Stories de 1 minuto, por exemplo) ou nos tempos que você digitar. Tudo roda em WebAssembly no seu navegador, sem enviar o arquivo. Para montar com transições, texto e música, use o editor de vídeo.',
    ],
    passos: [
      'Escolha Juntar ou Dividir no topo da ferramenta.',
      'Para juntar, adicione dois ou mais vídeos, ordene com as setas, escolha o Tamanho do vídeo final e clique em Juntar vídeos.',
      'Para dividir, abra o vídeo, escolha Como dividir (Em partes iguais, A cada X segundos ou Nos tempos) e clique em Dividir vídeo.',
      'Baixe o resultado: as partes saem uma a uma ou todas juntas em Baixar tudo (.zip).',
    ],
    formatos: { entrada: VIDEOS_ENTRADA, saida: ['MP4', 'MOV', 'MKV', 'WebM', 'ZIP (com as partes)'] },
    perguntas: [
      {
        p: 'Dá para juntar vídeo vertical com horizontal?',
        r: 'Sim. Em Tamanho do vídeo final, escolha Igual ao primeiro vídeo ou um tamanho fixo, como 1080×1920 (vertical) ou 1920×1080 (horizontal). Os vídeos de outro formato entram com barras pretas, sem distorcer.',
      },
      {
        p: 'Por que juntar demora?',
        r: 'Para emendar vídeos diferentes, cada um é convertido para o mesmo tamanho, 30 quadros por segundo e o mesmo formato de áudio, tudo em WebAssembly no seu aparelho. Vídeos longos podem levar alguns minutos.',
      },
      {
        p: 'O que é “Corte exato no segundo”?',
        r: 'Desligado, a divisão é instantânea porque não recodifica, mas cada corte cai no quadro-chave mais próximo, com diferença de até uns 2 segundos. Ligado, o vídeo é recodificado em MP4: o corte fica preciso, porém mais lento.',
      },
      {
        p: 'Como informar os tempos para dividir?',
        r: 'Em Nos tempos, digite minutos e segundos separados por vírgula, como 0:30, 1:15, 2:40. Cada tempo vira um ponto de corte, então três tempos geram quatro partes.',
      },
      {
        p: 'Quantas partes posso gerar?',
        r: 'Em partes iguais, de 2 a 50. A cada X segundos, até 200 partes. Todas podem ser baixadas juntas num ZIP.',
      },
    ],
    relacionadas: ['video/cortar', 'video/editor', 'video/comprimir', 'audio/juntar-dividir', 'pdf/unir'],
  },
}
