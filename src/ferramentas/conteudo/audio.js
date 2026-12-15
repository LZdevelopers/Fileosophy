/**
 * Conteúdo das páginas de áudio (ver README.md nesta pasta).
 * Formatos, opções e nomes de botões conferidos em src/ferramentas/audio/,
 * src/ferramentas/video/baixar.jsx (+ _baixar/), api/ e src/motores/midia.js.
 */

const SAIDA_AUDIO = ['MP3', 'M4A', 'AAC', 'OGG', 'OPUS', 'WAV', 'FLAC']
const ENTRADA_AUDIO = ['MP3', 'WAV', 'FLAC', 'OGG', 'OPUS', 'AAC', 'M4A', 'WMA', 'AIFF', 'AMR', 'WEBA']
const ENTRADA_VIDEO = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI']
/** Editor de áudio: abre áudio e o som de vídeos; exporta nos formatos de FORMATOS_AUDIO. */
const FORMATOS_EDITOR = { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: SAIDA_AUDIO }

export default {
  'audio/baixar': {
    palavraChave: 'baixar música do youtube',
    intencoes: ['youtube para mp3', 'baixar áudio do tiktok', 'converter vídeo do youtube em mp3', 'baixar podcast do youtube'],
    sobre: [
      'Cole o link de um vídeo do YouTube (inclusive Shorts e YouTube Music) ou do TikTok e baixe só o áudio, em MP3 ou M4A. A página reconhece a plataforma pelo endereço, mostra o título, o canal e a duração, e lista as opções de áudio com o tamanho aproximado de cada uma. Serve para guardar uma música, uma aula ou um episódio de podcast para ouvir sem internet.',
      'O link passa pelo nosso servidor, que busca o arquivo na plataforma e repassa para você; nada fica guardado. A conversão para MP3 é feita no seu navegador. Quando o YouTube bloqueia o nosso servidor, as opções podem vir de um serviço parceiro, que prepara o arquivo fora daqui e entrega o link para o seu navegador salvar.',
    ],
    passos: [
      'Copie o link do vídeo no YouTube ou no TikTok (Compartilhar → Copiar link).',
      'Cole no campo ou clique em “Colar”: a busca começa sozinha. Se preferir, clique em “Buscar”.',
      'Na aba “Só o áudio (MP3)”, escolha a opção que quer e clique em “Baixar”.',
      'Nas opções que mostram uma barra de progresso, como o MP3, espere terminar: o arquivo é salvo sozinho na sua pasta de downloads.',
    ],
    formatos: { entrada: ['Link do YouTube', 'Link do TikTok'], saida: ['MP3', 'M4A', 'WebM (Opus)', 'MP4'] },
    perguntas: [
      { p: 'Também dá para baixar o vídeo?', r: 'Sim. No resultado, a aba “Vídeo (MP4)” lista as qualidades disponíveis para aquele vídeo. É a mesma ferramenta do Baixar vídeo, que aqui já abre na aba do áudio.' },
      { p: 'Posso usar o que eu baixar como quiser?', r: 'Não necessariamente. Direitos autorais continuam valendo: baixe só os seus próprios vídeos ou conteúdo que você tem permissão para usar, e respeite os termos de uso do YouTube e do TikTok.' },
      { p: 'Qual a diferença entre MP3 e M4A?', r: 'O MP3 toca em qualquer aparelho e é montado no seu navegador a partir do áudio original. O M4A, quando aparece, é o áudio em AAC como a plataforma entrega, sem conversão, e costuma ser menor.' },
      { p: 'Por que alguns vídeos não podem ser baixados?', r: 'Vídeos privados ou com restrição de idade, lives que ainda estão no ar e vídeos do YouTube com mais de 2 horas ficam de fora. Às vezes a plataforma também bloqueia nosso servidor por um tempo; a página explica o motivo e oferece abrir o vídeo na plataforma.' },
      { p: 'O link ou o arquivo ficam guardados?', r: 'Não. O link passa pelo nosso servidor só para buscar o áudio, e os dados seguem direto para o seu navegador. Quando um serviço parceiro prepara o arquivo, ele recebe o vídeo pedido e devolve um link de download.' },
    ],
    relacionadas: ['video/baixar', 'audio/cortar', 'audio/tags', 'audio/editor', 'converter'],
  },

  'audio/editor': {
    palavraChave: 'editor de áudio online',
    intencoes: ['editar áudio no navegador', 'editor de áudio com várias faixas', 'mixar voz e música', 'editar podcast online'],
    sobre: [
      'O editor de áudio trabalha com várias faixas numa linha do tempo: você corta, copia, cola e divide trechos, junta arquivos em sequência ou em faixas separadas e mixa tudo com volume, balanço, mudo e solo. Também dá para mudar velocidade e tom, aplicar efeitos de voz, equalizador e limpeza de ruído, e gravar do microfone direto numa faixa.',
      'Tudo é processado no seu aparelho: o arquivo não sai do seu navegador. Ele abre MP3, WAV, FLAC, OGG, M4A e outros formatos de áudio, além do som de vídeos. No fim, você baixa a mixagem, só a seleção ou uma faixa em MP3, M4A, AAC, OGG, OPUS, WAV ou FLAC, com a opção de normalizar o volume.',
    ],
    passos: [
      'Clique em “Escolher áudio”, arraste arquivos para a linha do tempo ou clique em “Gravar”.',
      'Escolha uma ferramenta na coluna da esquerda (Editar, Volume, Tempo e tom, Voz, Efeitos, EQ, Limpeza, Gravar ou Mixer) e ajuste as opções no painel da direita.',
      'Ouça com o botão de tocar; o botão “A/B” toca o áudio sem nenhum efeito, para comparar.',
      'Clique em “Baixar”, escolha o que baixar, o formato e a qualidade, e confirme.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Quantos áudios dá para abrir de uma vez?', r: 'Vários: ao escolher mais de um arquivo, eles entram em sequência na mesma faixa. O limite é a memória do navegador: o projeto inteiro comporta perto de 1 hora e 50 minutos de áudio em estéreo.' },
      { p: 'Como coloco uma música de fundo embaixo de uma narração?', r: 'Em Editar → Juntar, use “Em faixas” para abrir cada arquivo numa faixa própria. Depois, no Mixer, abaixe o volume da faixa da música e, se quiser, ajuste o balanço.' },
      { p: 'O que sai no arquivo final?', r: 'Exatamente o que você ouve: cortes, efeitos, volumes, mudo e solo, mais o limitador do mestre, que segura os picos em −0,3 dB. Na janela de baixar, dá para normalizar o volume final em −14, −16 ou −23 LUFS.' },
      { p: 'Posso desfazer uma alteração?', r: 'Sim. Ctrl+Z desfaz e Ctrl+Shift+Z refaz; os dois botões também ficam no topo do editor.' },
      { p: 'Meu áudio é enviado para algum servidor?', r: 'Não. A leitura do arquivo, os efeitos e a geração do arquivo final rodam no seu navegador; o áudio não sai do seu aparelho.' },
    ],
    relacionadas: ['audio/gravador', 'audio/melhorar-voz', 'audio/juntar-dividir', 'video/musica', 'audio/tags'],
  },

  'audio/cortar': {
    palavraChave: 'cortar áudio',
    intencoes: ['cortar música online', 'cortar mp3', 'fazer toque de celular com música', 'tirar um trecho do áudio'],
    sobre: [
      'Abra uma música ou gravação, arraste na forma de onda para selecionar um trecho e decida o que fazer com ele: apagar e juntar o que sobra, silenciar, copiar para outro ponto ou manter só a seleção e descartar o resto. Serve para tirar o começo e o fim de uma gravação, remover um erro no meio da fala ou separar o refrão de uma música para usar como toque.',
      'A página abre o editor de áudio já em Editar, então volume, fades, efeitos e os outros ajustes ficam a um clique. O corte é feito no seu navegador e o arquivo não sai do seu aparelho. No fim, baixe em MP3, M4A, AAC, OGG, OPUS, WAV ou FLAC.',
    ],
    passos: [
      'Clique em “Escolher áudio” e abra a música ou a gravação.',
      'Arraste na onda para selecionar o trecho. As teclas I e O marcam o início e o fim na posição do cursor, e os campos “Início” e “Fim” aceitam o tempo exato.',
      'Clique em “Manter só” para ficar apenas com a seleção, ou em “Apagar” para tirar o trecho e juntar o resto.',
      'Clique em “Baixar” e escolha o formato.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Como faço um toque de celular com um pedaço da música?', r: 'Selecione o trecho, clique em “Manter só” e, se quiser, coloque fade in e fade out em Volume. Depois baixe em MP3 ou M4A e escolha o arquivo nas configurações de som do celular.' },
      { p: 'Qual a diferença entre Apagar e Silenciar?', r: '“Apagar” tira o trecho e puxa o que vem depois, então o áudio fica mais curto. “Silenciar” deixa o trecho mudo no mesmo lugar, sem mudar a duração.' },
      { p: 'Dá para tirar as pausas de uma gravação de uma vez?', r: 'Sim. Em Editar → Silêncio, escolha “Início e fim” ou “Todas as pausas”, defina o que conta como silêncio e clique em “Remover silêncio”. Nas pausas do meio fica um respiro de 0,1 s de cada lado.' },
      { p: 'Posso baixar só o trecho selecionado sem cortar o resto?', r: 'Sim. Com um trecho selecionado, a janela de baixar oferece a opção “Só a seleção”, que gera um arquivo apenas com aquela parte.' },
    ],
    relacionadas: ['audio/juntar-dividir', 'audio/volume', 'audio/editor', 'video/cortar', 'audio/tags'],
  },

  'audio/velocidade': {
    palavraChave: 'mudar a velocidade',
    intencoes: ['acelerar áudio sem mudar o tom', 'desacelerar música para tirar de ouvido', 'mudar o tom de uma música', 'deixar um áudio com duração exata', 'efeito nightcore'],
    sobre: [
      'Mude a velocidade de um áudio de 0,1× a 10× sem alterar o tom, ou suba e desça o tom em semitons e cents sem mexer na duração. Também dá para digitar a duração que você quer e deixar o editor calcular a velocidade. Serve para acelerar aulas e áudios longos, desacelerar uma música para tirar de ouvido ou trocar o tom para cantar junto.',
      'A página abre o editor de áudio em Tempo e tom. O ajuste vale por clipe: para mudar só um trecho, divida-o antes e ajuste só aquele pedaço. Corte, volume e efeitos continuam à mão, e tudo é processado no seu navegador, sem enviar o arquivo.',
    ],
    passos: [
      'Clique em “Escolher áudio” e abra o arquivo.',
      'Clique no clipe na linha do tempo e ajuste a Velocidade, use os atalhos de 0,5× a 2× ou digite a Duração que quer.',
      'Para mudar o tom, ajuste “Semitons” e, se precisar, “Cents (ajuste fino)”.',
      'Clique em “Ouvir o clipe” para conferir e em “Baixar” para salvar.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'A voz fica fina quando acelero?', r: 'Não, por padrão: a velocidade muda e o tom continua o mesmo. Se quiser o efeito de fita ou disco, em que mais rápido fica mais agudo, marque “Tom acompanha a velocidade (efeito fita)”.' },
      { p: 'Como mudo o tom de uma voz sem ficar com som de esquilo?', r: 'O tom de Tempo e tom funciona bem para música. Para voz, use o efeito “Mudar tom” no painel Voz, que mantém os formantes e deixa o timbre mais natural.' },
      { p: 'Quantos semitons equivalem a uma oitava?', r: 'Doze. O ajuste vai de −24 a +24 semitons, e os cents, de −99 a +99, servem para afinar entre um semitom e outro, por exemplo para acompanhar uma gravação um pouco fora do tom.' },
      { p: 'Posso mudar a velocidade só de uma parte?', r: 'Sim. Selecione o trecho, aperte S para dividir nas pontas da seleção e clique no pedaço do meio. A velocidade nova vale só para ele, e o que vem depois se reposiciona sozinho.' },
    ],
    relacionadas: ['audio/bpm', 'video/velocidade', 'audio/voz', 'audio/cortar', 'audio/editor'],
  },

  'audio/volume': {
    palavraChave: 'aumentar o volume de um áudio',
    intencoes: ['áudio muito baixo', 'normalizar volume de mp3', 'colocar fade na música', 'abaixar o volume de um trecho', 'deixar o áudio em −14 LUFS'],
    sobre: [
      'Para gravações baixas demais ou músicas que começam de repente: aumente ou diminua o ganho de um clipe, de −40 a +24 dB, mude o volume só de um trecho selecionado e coloque fade in e fade out. A normalização mede o som de verdade e acerta o nível pelo pico ou pelo loudness em LUFS, a medida usada por serviços de streaming.',
      'A página abre o editor de áudio em Volume. O limitador do mestre fica ligado e impede que o som estoure ao aumentar. Cortes, efeitos e limpeza de ruído continuam à mão, e o processamento acontece no seu navegador: o arquivo não sai do seu aparelho.',
    ],
    passos: [
      'Clique em “Escolher áudio” e abra o arquivo.',
      'Em Clipe, ajuste o “Ganho do clipe” e, se quiser, “Fade in” e “Fade out” em segundos.',
      'Para mudar só uma parte, selecione o trecho na onda, abra Trecho, defina o “Volume do trecho” e clique em “Aplicar no trecho”.',
      'Para acertar o nível geral, abra Normalizar, escolha “Pico” ou “Loudness (LUFS)”, clique em “Normalizar” e depois em “Baixar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Qual a diferença entre normalizar pelo pico e por LUFS?', r: 'Pelo pico, o ponto mais alto do áudio vai até o limite escolhido, mas a sensação de volume varia de um arquivo para outro. Por LUFS, o volume percebido fica no alvo (−14 para música em streaming, −16 para podcast, −23 para TV) sem passar do pico máximo.' },
      { p: 'Aumentar muito o volume distorce o som?', r: 'O limitador do mestre segura os picos em −0,3 dB, então o arquivo não estoura. Com um ganho exagerado, porém, o limitador trabalha demais e o som perde a dinâmica; nesse caso, prefira normalizar por LUFS.' },
      { p: 'Dá para baixar o volume de uma parte e deixar o resto igual?', r: 'Sim. Selecione o trecho, abra Volume → Trecho, escolha o valor em dB e clique em “Aplicar no trecho”. As pontas ganham rampas curtas, para a mudança não soar como um corte.' },
      { p: 'Como faço o áudio sumir aos poucos no final?', r: 'Clique no clipe e ajuste o “Fade out” em segundos. Para o fade ocupar exatamente um trecho, selecione-o e use “Fade out no trecho”.' },
    ],
    relacionadas: ['audio/melhorar-voz', 'audio/equalizador', 'audio/cortar', 'video/musica', 'audio/editor'],
  },

  'audio/voz': {
    palavraChave: 'modificador de voz',
    intencoes: ['voz de robô', 'mudar a voz de um áudio', 'deixar a voz mais grave', 'efeito de voz de rádio', 'disfarçar a voz numa gravação'],
    sobre: [
      'Escolha um preset e ouça na hora: Robô, Grave, Aguda, Rádio, Telefone, Monstro, Estúdio, Podcast, Vintage e Espacial. Para ir além, monte sua própria combinação com os efeitos de voz, como megafone, metálica, infantil, locutor, distorcida, formantes e mudar tom, e ajuste cada um na cadeia.',
      'A página abre o editor de áudio em Voz. O efeito pode valer para um clipe, para a faixa inteira ou para tudo, e também só para um trecho selecionado. Dá para gravar a voz no próprio editor, em Gravar. O processamento é feito no seu navegador: a gravação não sai do seu aparelho.',
    ],
    passos: [
      'Clique em “Escolher áudio” para abrir uma gravação, ou em “Gravar” para gravar sua voz.',
      'Em Presets, clique num efeito: ele substitui os efeitos do alvo e já começa a tocar.',
      'Para combinar efeitos, adicione-os em “Efeitos de voz” e ajuste a ordem e os controles em “Cadeia”.',
      'Compare com o botão “A/B” e clique em “Baixar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'O efeito funciona ao vivo, enquanto eu falo?', r: 'Não. Ele é aplicado numa gravação ou num arquivo. Você pode gravar no próprio editor, em Gravar, e depois escolher o preset; a prévia já toca com o efeito.' },
      { p: 'Posso mudar a voz só numa parte do áudio?', r: 'Sim. Selecione o trecho e marque “Só no trecho selecionado” antes de escolher o efeito: o trecho vira um clipe à parte e o resto continua com a voz original.' },
      { p: 'Dá para salvar uma combinação de efeitos para usar depois?', r: 'Sim. Em Cadeia, dê um nome à combinação e clique em “Salvar”. Ela fica guardada neste navegador e aparece em “Meus presets”.' },
      { p: 'Qual a diferença entre Mudar tom e Formantes?', r: '“Mudar tom” sobe ou desce a voz em semitons e cents sem mudar a duração. “Formantes” muda o timbre, o “tamanho” da voz, sem mexer no tom. Combinando os dois, dá para deixar a voz bem diferente da original.' },
    ],
    relacionadas: ['audio/efeitos', 'audio/gravador', 'audio/melhorar-voz', 'audio/velocidade', 'video/musica'],
  },

  'audio/equalizador': {
    palavraChave: 'equalizador de áudio online',
    intencoes: ['aumentar o grave de uma música', 'bass boost online', 'tirar o som abafado da voz', 'equalizar áudio', 'diminuir os agudos'],
    sobre: [
      'O equalizador mostra a curva de frequências sobre o espectro do que está tocando: arraste os pontos para reforçar ou cortar graves, médios e agudos e ouça a mudança na hora. Há dois modos, paramétrico com 5 bandas (tipo, frequência, ganho e largura em cada uma) e gráfico com 10 faixas, além de presets como Graves fortes, Voz clara, Podcast, Quente e Brilhante.',
      'A página abre o editor de áudio em EQ. A equalização pode valer para um clipe, uma faixa, a mixagem inteira ou só um trecho, e entra na cadeia de efeitos, onde se combina com compressor, reverb e limpeza de ruído. Tudo roda no seu navegador, sem enviar o arquivo.',
    ],
    passos: [
      'Clique em “Escolher áudio” e abra a música ou a gravação.',
      'Em “Aplicar em”, escolha Clipe, Faixa ou Tudo e, se quiser, comece por um preset.',
      'Arraste os pontos da curva, ou troque para “Gráfico (10)” e ajuste cada faixa, ouvindo enquanto toca.',
      'Use o botão de desligar o EQ para comparar e clique em “Baixar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Como aumento o grave de uma música?', r: 'Clique no preset Graves fortes ou suba os pontos da esquerda da curva, onde ficam as frequências baixas. Se o volume geral ficar alto demais, abaixe o “Ganho geral” do equalizador.' },
      { p: 'Qual a diferença entre o modo paramétrico e o gráfico?', r: 'No paramétrico, cada uma das 5 bandas tem frequência, ganho e largura livres, o que ajuda a corrigir um problema específico. O gráfico tem 10 faixas fixas e você só sobe ou desce cada uma, como num aparelho de som.' },
      { p: 'Como deixo uma voz menos abafada?', r: 'Experimente o preset Voz clara, que reduz os graves embolados e realça a região de presença da fala. Se houver ruído de fundo, use também a ferramenta Limpeza.' },
      { p: 'O equalizador vale para o áudio todo?', r: 'Você escolhe em “Aplicar em”: só o clipe selecionado, a faixa inteira ou Tudo, que é a mixagem. Com um trecho selecionado, também dá para equalizar só aquela parte.' },
    ],
    relacionadas: ['audio/efeitos', 'audio/volume', 'audio/melhorar-voz', 'audio/voz', 'audio/editor'],
  },

  'audio/efeitos': {
    palavraChave: 'efeitos de áudio',
    intencoes: ['colocar reverb no áudio', 'efeito de eco online', 'compressor de áudio online', 'efeito lo-fi', 'distorção em áudio'],
    sobre: [
      'Uma biblioteca de efeitos para música e voz: reverberação, eco, delay, chorus, flanger, phaser, distorção, overdrive, bitcrusher, tremolo, vibrato, estéreo largo, lo-fi e modulação em anel. Na aba EQ e dinâmica ficam equalizador, reforço de graves e de agudos, filtros passa-altas, passa-baixas e passa-banda, compressor, limitador, noise gate, de-esser e expansor.',
      'Os efeitos formam uma cadeia: o som passa por eles na ordem da lista, e você pode subir, descer, desligar para comparar ou tirar cada um. A página abre o editor de áudio em Efeitos; a cadeia pode valer para um clipe, uma faixa, a mixagem ou um trecho. O processamento acontece no seu navegador.',
    ],
    passos: [
      'Clique em “Escolher áudio” e abra o arquivo.',
      'Em “Aplicar em”, escolha Clipe, Faixa ou Tudo e clique num efeito da biblioteca para adicioná-lo.',
      'Em “Cadeia”, ajuste os controles de cada efeito e mude a ordem com as setas.',
      'Ouça, compare com o botão “A/B” e clique em “Baixar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'A ordem dos efeitos muda o resultado?', r: 'Muda. O som passa pelos efeitos de cima para baixo: um reverb depois da distorção soa diferente de uma distorção aplicada sobre o reverb. Use as setas da cadeia para testar.' },
      { p: 'O final do reverb ou do eco é cortado ao baixar?', r: 'Não, quando você baixa a mixagem inteira ou uma faixa: a cauda do reverb e do eco entra no arquivo. Se baixar só a seleção, o arquivo termina no fim do trecho.' },
      { p: 'Para que serve o compressor?', r: 'Ele diminui a diferença entre as partes altas e baixas, deixando a voz ou o instrumento mais constante. Fica na aba EQ e dinâmica, junto com o limitador, o noise gate e o de-esser, que reduz o chiado do “s”.' },
      { p: 'Como comparo o som com e sem efeito?', r: 'O botão “A/B”, ao lado dos controles de reprodução, toca o áudio sem nenhum efeito. Na cadeia, cada efeito também tem um botão para ligar e desligar só ele.' },
    ],
    relacionadas: ['audio/voz', 'audio/equalizador', 'audio/volume', 'audio/editor', 'video/musica'],
  },

  'audio/bpm': {
    palavraChave: 'descobrir o bpm de uma música',
    intencoes: ['detector de bpm', 'qual o andamento de uma música', 'bpm finder online', 'tap tempo', 'contar batidas por minuto'],
    sobre: [
      'Envie uma música e veja o andamento em batidas por minuto (BPM), com um nível de confiança e alternativas como metade, dobro e relações ternárias. A análise procura andamentos entre 40 e 240 BPM, marca na onda onde as batidas caem e avisa quando o andamento varia ao longo da música. Serve para DJs, músicos, quem monta playlists de treino ou edita vídeo no ritmo.',
      'Tudo é analisado no seu navegador: a música não sai do seu aparelho. A página aceita arquivos de áudio e vídeos com música. Para conferir o resultado, ligue o metrônomo por cima da música ou toque no ritmo e compare.',
    ],
    passos: [
      'Escolha o arquivo de áudio ou vídeo: o BPM do arquivo todo aparece sozinho.',
      'Para medir só uma parte, arraste na onda ou preencha “Início” e “Fim” e clique em “Analisar o trecho”.',
      'Marque “Metrônomo junto” e dê play para ouvir se as batidas coincidem.',
      'Se quiser, clique no quadro “Toque no ritmo” (ou aperte T) a cada batida para comparar, e clique em “Copiar” para levar o número.',
    ],
    formatos: { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: null },
    perguntas: [
      { p: 'Por que aparecem metade e dobro do BPM?', r: 'Numa mesma música, 70 e 140 BPM podem soar certos, dependendo de como você conta. A página mostra as alternativas com o apoio de cada uma; escolha a que combina com a sua contagem.' },
      { p: 'O que significa “Resultado incerto”?', r: 'Que a batida não é regular o bastante, que o som quase não tem ataques ou que o andamento muda no trecho. Selecione uma parte mais estável e analise de novo.' },
      { p: 'Qual o trecho mínimo para analisar?', r: 'O mínimo são 4 segundos, mas trechos curtos dão menos certeza. Para um resultado firme, use pelo menos 15 a 20 segundos.' },
      { p: 'Como funciona o toque no ritmo?', r: 'Clique no quadro (ou aperte T) a cada batida. A partir de 4 toques aparece o BPM, comparado com o resultado da análise. Pare por 2,5 segundos para recomeçar.' },
    ],
    relacionadas: ['audio/velocidade', 'audio/cortar', 'audio/tags', 'audio/baixar', 'video/musica'],
  },

  'audio/gravador': {
    palavraChave: 'gravador de voz online',
    intencoes: ['gravar voz pelo microfone', 'gravar áudio no computador', 'gravar narração em mp3', 'gravar nota de voz'],
    sobre: [
      'Grave pelo microfone do computador ou do celular com a redução de ruído, o cancelamento de eco e o volume automático do próprio navegador. Você pausa e continua quando quiser, acompanha o nível do microfone enquanto fala e pode fazer várias gravações seguidas, cada uma com o seu nome. Serve para narrações, recados, ensaios e rascunhos de podcast.',
      'A gravação acontece no seu navegador e nada é enviado. As gravações ficam só nesta aba: baixe cada uma em MP3, M4A, AAC, OGG, OPUS, WAV ou FLAC, baixe todas num ZIP ou abra no editor de áudio para cortar e ajustar.',
    ],
    passos: [
      'Clique no botão vermelho (ou aperte espaço) e permita o uso do microfone.',
      'Fale. O botão de pausa pausa e continua; a lixeira descarta a gravação atual.',
      'Clique no botão de parar para guardar a gravação na lista.',
      'Clique em “Baixar” e escolha o formato e a qualidade, ou em “Editar” para abrir no editor de áudio.',
    ],
    formatos: { entrada: null, saida: SAIDA_AUDIO },
    perguntas: [
      { p: 'O navegador não deixa usar o microfone. O que faço?', r: 'Clique no cadeado ao lado do endereço do site, permita o microfone e tente de novo. Se o microfone estiver em uso por outro programa, feche esse programa antes.' },
      { p: 'Posso escolher qual microfone usar?', r: 'Sim. Depois da primeira permissão, se houver mais de um microfone, aparece a opção “Microfone” para escolher entre eles.' },
      { p: 'Quando desligar a redução de ruído?', r: 'Ao gravar música ou sons do ambiente: a redução de ruído, o cancelamento de eco e o volume automático foram feitos para a fala e podem alterar instrumentos. Desmarque as opções antes de começar.' },
      { p: 'As gravações ficam salvas?', r: 'Ficam só nesta aba do navegador e não vão para nenhum servidor. Baixe ou leve para o editor antes de fechar a aba.' },
    ],
    relacionadas: ['audio/editor', 'audio/melhorar-voz', 'audio/voz', 'audio/cortar', 'audio/juntar-dividir'],
  },

  'audio/melhorar-voz': {
    palavraChave: 'remover ruído',
    intencoes: ['tirar chiado de áudio', 'limpar o áudio de uma gravação', 'melhorar a voz de um vídeo', 'tirar barulho de fundo', 'deixar podcast no volume padrão'],
    sobre: [
      'Para aulas, entrevistas, podcasts e áudios de WhatsApp gravados com barulho: escolha a força da redução do ruído de fundo, corte os graves que trazem vento e batidas na mesa, deixe a voz mais clara, aproxime as partes baixas e altas da fala e acerte o volume final no padrão de podcasts (−16 LUFS) ou de música (−14 LUFS).',
      'Antes de salvar, gere uma prévia dos primeiros 20 segundos e troque entre Antes e Depois enquanto toca. Funciona também com vídeos: a imagem é copiada como está e só o som muda. Tudo é processado no seu navegador, sem enviar o arquivo.',
    ],
    passos: [
      'Escolha o arquivo de áudio ou vídeo.',
      'Em “Ruído de fundo”, escolha Leve, Médio ou Forte e marque os ajustes que quer: “Cortar zumbido grave”, “Voz mais clara” e “Nivelar o volume”.',
      'Clique em “Gerar prévia de 20 s” e compare Antes e Depois.',
      'Escolha o formato em “Salvar como” (só para áudio) e clique em “Limpar e baixar”.',
    ],
    formatos: { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: [...SAIDA_AUDIO, 'MP4', 'MOV', 'MKV', 'WebM'] },
    perguntas: [
      { p: 'Qual nível de redução de ruído escolher?', r: 'Leve tira chiado suave sem mudar a voz. Médio serve para ventilador, ar-condicionado e chiado de microfone. Forte é para ruído alto, mas pode deixar a voz um pouco metálica; confira na prévia.' },
      { p: 'Funciona com vídeo?', r: 'Sim. A imagem é copiada sem recompressão e só o áudio é limpo. MP4, MOV, MKV e WebM saem no mesmo formato; outros tipos de vídeo saem em MP4.' },
      { p: 'Ainda sobrou um zumbido elétrico constante. E agora?', r: 'Abra o arquivo no editor de áudio e use Limpeza → “Remover zumbido”, que tira a frequência da rede elétrica (60 Hz no Brasil) e os harmônicos dela. Lá também há remoção de cliques e reparo de picos cortados.' },
      { p: 'O que faz o “Nivelar o volume”?', r: 'Aplica um compressor que aproxima as partes baixas e altas da fala, para quem fala baixo não sumir. Combine com o “Volume final” para o nível ficar parecido com o das plataformas.' },
    ],
    relacionadas: ['audio/editor', 'audio/gravador', 'audio/volume', 'audio/equalizador', 'video/musica'],
  },

  'audio/juntar-dividir': {
    palavraChave: 'juntar áudios',
    intencoes: ['unir mp3 online', 'juntar músicas em um arquivo só', 'dividir um áudio longo em partes', 'separar as faixas de uma gravação', 'dividir audiobook'],
    sobre: [
      'Em Juntar, escolha de 2 a 50 arquivos de áudio, coloque na ordem e una tudo num arquivo só: emendando direto, com 1 ou 2 segundos de silêncio entre eles ou com uma transição suave (crossfade de 2 s). O resultado sai no formato e na qualidade que você escolher.',
      'Em Dividir, corte um áudio longo nas pausas, em partes iguais, a cada X segundos ou nos tempos que você digitar. Em MP3, M4A, AAC, OGG, OPUS, FLAC e WAV, as partes saem no mesmo formato e qualidade do original, sem recompressão, e podem ser baixadas uma a uma ou num ZIP. Tudo acontece no seu navegador.',
    ],
    passos: [
      'Em “O que você quer fazer?”, escolha Juntar ou Dividir.',
      'Para juntar, adicione os arquivos, acerte a ordem na lista e escolha o que fica “Entre as faixas”.',
      'Para dividir, escolha o arquivo e o modo em “Como dividir”: Nas pausas, Partes iguais, A cada X s ou Nos tempos.',
      'Clique em “Juntar áudios” ou “Dividir áudio” e baixe o resultado.',
    ],
    formatos: { entrada: ENTRADA_AUDIO, saida: SAIDA_AUDIO },
    perguntas: [
      { p: 'Dividir o áudio perde qualidade?', r: 'Não em MP3, M4A, AAC, OGG, OPUS, FLAC e WAV: as partes são copiadas sem recompressão. Outros formatos, como WMA e AMR, saem em MP3 a 192 kbps.' },
      { p: 'E juntar, perde qualidade?', r: 'Juntar gera um arquivo novo no formato escolhido. Para não perder nada, escolha WAV ou FLAC; em MP3, use uma qualidade alta, como 256 ou 320 kbps.' },
      { p: 'Como funciona a divisão nas pausas?', r: 'A ferramenta acha os trechos em silêncio e corta no meio de cada pausa que dure pelo menos o tempo escolhido. Se vierem partes demais ou de menos, ajuste a “Pausa mínima para cortar” e “O que conta como silêncio”.' },
      { p: 'Como digito os tempos de corte?', r: 'Em Nos tempos, escreva minutos:segundos separados por vírgula, como 0:30, 1:15, 2:40. Cada tempo vira o começo de uma nova parte.' },
      { p: 'Os arquivos precisam ter o mesmo formato para juntar?', r: 'Não. Dá para misturar MP3, WAV, M4A, FLAC e outros: todos são convertidos para 44,1 kHz em estéreo antes de serem unidos.' },
    ],
    relacionadas: ['audio/cortar', 'audio/editor', 'video/juntar-dividir', 'audio/tags', 'compactados/extrair'],
  },

  'audio/tags': {
    palavraChave: 'editar tags de música',
    intencoes: ['colocar capa em mp3', 'mudar o nome do artista na música', 'editar id3 online', 'apagar os metadados de um mp3', 'corrigir as informações do álbum'],
    sobre: [
      'Abra uma música e edite as informações que aparecem no player: título, artista, álbum, artista do álbum, ano, número da faixa, gênero, compositor e comentário. Em MP3, M4A e FLAC você também põe, troca ou remove a capa do álbum. As tags que o arquivo já tem são lidas e aparecem preenchidas.',
      'O áudio não é recomprimido: só as informações mudam, e o som fica idêntico. A capa é gravada em JPEG ou PNG de até 1400 px. Tudo acontece no seu navegador; o arquivo não sai do seu aparelho.',
    ],
    passos: [
      'Escolha a música em MP3, M4A, FLAC, OGG, OPUS ou WAV.',
      'Confira as tags lidas e mude os campos que quiser.',
      'Clique em “Pôr capa” ou “Trocar capa” e escolha uma imagem (só em MP3, M4A e FLAC).',
      'Clique em “Salvar e baixar”.',
    ],
    formatos: { entrada: ['MP3', 'M4A', 'FLAC', 'OGG', 'OPUS', 'WAV'], saida: ['MP3', 'M4A', 'FLAC', 'OGG', 'OPUS', 'WAV'] },
    perguntas: [
      { p: 'Por que não aparece a opção de capa?', r: 'OGG, OPUS e WAV não guardam capa nesta ferramenta. Converta a música para MP3, M4A ou FLAC e abra de novo para colocar a imagem.' },
      { p: 'A qualidade do som muda?', r: 'Não. O áudio é copiado como está; só as informações e a capa são regravadas.' },
      { p: 'Como apago todos os metadados?', r: 'Clique em “Apagar todas as tags”, que limpa os campos e tira a capa, e depois em “Salvar e baixar”. Ao salvar, as tags antigas que não aparecem no formulário também são descartadas.' },
      { p: 'Qual imagem usar como capa?', r: 'Uma imagem quadrada fica melhor na maioria dos players. Imagens com mais de 1400 px ou em outros formatos, como WebP, são convertidas para JPEG automaticamente.' },
    ],
    relacionadas: ['audio/baixar', 'audio/cortar', 'imagem/redimensionar', 'imagem/metadados', 'converter'],
  },
}
