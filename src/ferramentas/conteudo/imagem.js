/**
 * Conteúdo das páginas de imagem (ver README.md desta pasta).
 * Fatos conferidos em src/ferramentas/imagem/ e src/motores/imagem/.
 */
export default {
  'imagem/comprimir': {
    palavraChave: 'comprimir imagens',
    intencoes: ['diminuir o tamanho de uma foto', 'reduzir o peso de imagens para o site', 'compactar jpg e png sem perder qualidade', 'deixar foto com menos kb para enviar'],
    sobre: [
      'Diminua o peso de fotos e imagens JPG, PNG, WebP e AVIF para enviar por mensagem, anexar num formulário ou publicar num site. JPG sai pelo MozJPEG, WebP e AVIF com a qualidade ajustada, e PNG é recomprimido sem perdas pelo OxiPNG. Você pode colocar várias imagens de uma vez e baixar uma a uma ou todas num ZIP.',
      'A compressão roda no seu navegador: as imagens não saem do seu aparelho. Se uma imagem já estava otimizada e ficaria maior, a ferramenta devolve a original em vez de piorar o arquivo.',
    ],
    passos: [
      'Arraste as imagens para a página, clique em Escolher arquivos ou cole com Ctrl+V.',
      'Em Compressão, escolha Leve, Equilibrada, Forte ou Manual (para definir a qualidade exata).',
      'Se quiser, troque o Formato e use Reduzir dimensões para limitar o lado maior da imagem.',
      'Clique em Comprimir e baixe cada arquivo ou use Baixar tudo (.zip).',
    ],
    formatos: { entrada: ['JPG', 'PNG', 'WebP', 'AVIF'], saida: ['JPG', 'PNG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Comprimir a imagem faz ela perder qualidade?', r: 'Depende do nível. Em Leve a diferença não aparece a olho nu; Equilibrada serve bem para sites e mensagens; Forte gera arquivos bem pequenos, mas detalhes finos podem perder nitidez. PNG mantido em PNG é recomprimido sem perdas.' },
      { p: 'Por que meu PNG quase não diminuiu?', r: 'Mantendo o formato PNG, a compressão é sem perdas e o ganho costuma ser menor. Para reduzir mais, troque o Formato para WebP (mantém a transparência) ou JPG (sem transparência), ou diminua as dimensões em Reduzir dimensões.' },
      { p: 'O que mais diminui o tamanho de uma foto de celular?', r: 'Reduzir as dimensões. Fotos de celular costumam ter 4000 px ou mais de largura; limitar o lado maior a 1920 px (Full HD) ou 1280 px corta boa parte do peso sem diferença visível numa tela comum.' },
      { p: 'Quantas imagens posso comprimir de uma vez?', r: 'Até 200 imagens por vez, com até 60 MB cada. No fim, você baixa uma a uma ou todas juntas num arquivo ZIP.' },
      { p: 'A imagem comprimida mantém os dados EXIF, como o GPS?', r: 'Não. A imagem é gerada de novo a partir dos pixels, então câmera, data e localização ficam de fora. A exceção é quando a original já estava otimizada e é devolvida sem mudanças.' },
    ],
    relacionadas: ['imagem/redimensionar', 'converter', 'imagem/metadados', 'pdf/comprimir', 'video/comprimir'],
  },

  'imagem/editor': {
    palavraChave: 'editor de fotos online',
    intencoes: ['editar foto no navegador sem instalar', 'alternativa ao photoshop online grátis', 'editar imagem com camadas', 'remover fundo e recortar foto no mesmo lugar'],
    sobre: [
      'Um editor de imagem no navegador: filtros e ajustes de luz e cor, efeitos, recorte, giro, mudança de tamanho, remoção de fundo, desfoque de fundo e apagar objetos com IA. Também dá para escrever, desenhar, inserir formas e outras imagens, cada uma numa camada que você move, gira, distorce em perspectiva e reorganiza.',
      'Tudo é processado no seu aparelho e a imagem não é enviada. As ferramentas de IA baixam o modelo do Hugging Face na primeira vez e o guardam no navegador. O trabalho fica salvo neste navegador: se você sair e voltar, continua de onde parou, e o Ctrl+Z desfaz cada passo.',
    ],
    passos: [
      'Clique em Escolha ou arraste uma imagem, ou comece com uma tela em branco.',
      'Escolha uma ferramenta na barra da esquerda (Foto, Retoque, Criar ou Organizar) e ajuste as opções no painel da direita.',
      'Use Camadas para mudar a ordem, esconder ou bloquear textos, formas e imagens.',
      'Clique em Baixar, escolha PNG, JPG, WebP ou AVIF e a qualidade, e salve.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Preciso instalar algo ou criar conta?', r: 'Não. O editor funciona direto no navegador, sem cadastro. A imagem é aberta e processada no seu aparelho.' },
      { p: 'Qual o tamanho máximo de imagem?', r: 'Até 60 MB por imagem. Arquivos GIF abrem pelo primeiro quadro, e SVG vira imagem de pixels ao abrir.' },
      { p: 'Como a IA funciona sem enviar a foto?', r: 'Os modelos de IA (remover fundo, apagar objeto, seleção inteligente) são baixados do Hugging Face na primeira vez que você usa cada um e ficam guardados no navegador. Depois rodam no seu aparelho, pela placa de vídeo ou pelo processador.' },
      { p: 'Perco o que fiz se fechar a página?', r: 'Não. O projeto fica salvo neste navegador, com as camadas e o histórico de edição. Ao voltar à página, a imagem reabre como você deixou.' },
      { p: 'A imagem baixada leva os metadados da foto original?', r: 'Não. Ao baixar, os metadados como EXIF e GPS ficam de fora do arquivo.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/favicon', 'imagem/cores', 'video/editor', 'pdf/editor'],
  },

  'imagem/recortar': {
    palavraChave: 'recortar imagem',
    intencoes: ['cortar foto em quadrado para o instagram', 'recortar foto em 9:16 para stories', 'cortar parte de uma imagem', 'enquadrar foto online'],
    sobre: [
      'Escolha a parte da foto que fica e descarte o resto. Você ajusta a área pelas alças, livre ou travada numa proporção pronta: 1:1, 4:5, 4:3, 3:2, 16:9 ou 9:16. Em Objeto (IA), basta clicar num objeto da foto para a caixa de recorte se encaixar em volta dele.',
      'A página abre o editor de imagem já no Recortar, então girar, mudar o tamanho, filtros, texto e remoção de fundo continuam a um clique. O recorte é feito no seu navegador e a imagem não sai do seu aparelho.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Proporção, escolha Livre ou uma proporção e arraste as alças até enquadrar o que quer manter.',
      'Clique em Aplicar (ou aperte Enter) para confirmar o recorte.',
      'Clique em Baixar e escolha o formato.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Qual proporção usar para Instagram e Stories?', r: 'Para o feed, 1:1 (quadrado) ou 4:5 (retrato); para Stories, Reels e TikTok, 9:16. A proporção 16:9 é a de vídeos e telas na horizontal.' },
      { p: 'Por que o recorte não mudou a imagem?', r: 'O recorte é uma prévia até você clicar em Aplicar ou apertar Enter. Se sair da ferramenta sem aplicar, ele é descartado; Cancelar volta a caixa para a imagem inteira.' },
      { p: 'Recortar diminui a qualidade da foto?', r: 'Não. A parte que fica mantém os mesmos pixels; só a resolução total diminui, porque a imagem fica menor. O tamanho final em pixels aparece embaixo do painel enquanto você ajusta.' },
      { p: 'Como recortar já num tamanho exato em pixels?', r: 'Recorte na proporção certa e depois use a ferramenta Tamanho, ao lado, para definir a largura e a altura. Em Tamanho, os formatos de redes sociais já cortam e ajustam a foto de uma vez.' },
    ],
    relacionadas: ['imagem/redimensionar', 'imagem/girar', 'imagem/miniatura', 'video/recortar', 'imagem/comprimir'],
  },

  'imagem/redimensionar': {
    palavraChave: 'redimensionar imagem',
    intencoes: ['mudar o tamanho de uma foto em pixels', 'diminuir a resolução de uma imagem', 'deixar foto no tamanho do instagram', 'aumentar imagem'],
    sobre: [
      'Mude a largura e a altura de uma imagem em pixels. Com Manter a proporção marcado, você digita só uma medida e a outra acompanha; desmarcado, a imagem estica para as medidas que você der. Há atalhos de 25% a 200% e, em Redes sociais, tamanhos prontos para Instagram, Stories, YouTube, Facebook, X e LinkedIn.',
      'A página abre o editor de imagem já em Tamanho, com recortar, girar, filtros e texto na mesma barra, caso queira ajustar mais alguma coisa antes de baixar. Tudo é feito no navegador, sem enviar a imagem.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Medidas, digite a Largura ou a Altura em px, ou use um dos Atalhos de porcentagem.',
      'Para redes sociais, abra Redes sociais e clique no formato desejado.',
      'Clique em Baixar e escolha o formato e a qualidade.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Os tamanhos de redes sociais esticam a foto?', r: 'Não. A foto cobre o novo formato e o que sobra é cortado, centralizado. Se a foto tem outra proporção, parte das bordas some; recorte antes se quiser escolher o enquadramento.' },
      { p: 'Aumentar a imagem melhora a resolução?', r: 'Não cria detalhes que a foto não tinha. A imagem ganha mais pixels, mas fica mais suave quando vista de perto. Aumentar serve para atingir um tamanho mínimo exigido, não para recuperar nitidez.' },
      { p: 'Dá para voltar ao tamanho original?', r: 'Sim. Em Atalhos, o botão Original volta à resolução da foto, e o Ctrl+Z desfaz cada mudança.' },
      { p: 'Posso redimensionar várias imagens de uma vez?', r: 'O editor trabalha com uma imagem por vez. Para um lote, use Comprimir imagens: a opção Reduzir dimensões limita o lado maior de todas as imagens de uma vez.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/recortar', 'imagem/miniatura', 'imagem/favicon', 'converter'],
  },

  'imagem/girar': {
    palavraChave: 'girar imagem',
    intencoes: ['girar foto que ficou de lado', 'espelhar imagem', 'endireitar horizonte torto', 'virar foto de cabeça para baixo', 'inverter selfie'],
    sobre: [
      'Gire a foto 90° para a esquerda ou para a direita, espelhe na horizontal ou na vertical e endireite um horizonte torto. No Endireitar, você desenha uma linha sobre algo que deveria estar reto, como o horizonte ou uma parede, ou ajusta o ângulo entre -45° e 45°, e escolhe se corta as bordas ou expande a tela.',
      'A página abre o editor de imagem já no Girar, com recortar, tamanho, filtros e as outras ferramentas na mesma barra, para terminar a foto sem trocar de página. A imagem é processada no seu navegador e não é enviada.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Girar e espelhar, use 90° esquerda, 90° direita, Horizontal ou Vertical.',
      'Para corrigir um ângulo, abra Endireitar, desenhe uma linha na imagem ou use o controle Ângulo, e clique em Aplicar.',
      'Clique em Baixar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Girar 90° ou espelhar perde qualidade?', r: 'Não. Girar em 90° e espelhar só reorganizam os pixels. O arquivo é codificado de novo ao baixar, no formato e na qualidade que você escolher.' },
      { p: 'Qual a diferença entre Cortar as bordas e Expandir a tela?', r: 'Ao endireitar, a imagem inclinada deixa cantos vazios. Cortar as bordas recorta para o maior retângulo sem cantos vazios; Expandir a tela mantém a foto inteira e deixa os cantos transparentes, por isso um JPG passa a ser salvo como PNG.' },
      { p: 'Minha foto aparece de lado em um programa e em pé em outro. Por quê?', r: 'Muitas câmeras gravam a orientação nos metadados, e nem todo programa a respeita. O editor aplica essa orientação ao abrir, e a imagem baixada já sai com os pixels na posição certa.' },
      { p: 'Como desvirar uma selfie com o texto ao contrário?', r: 'Use Espelhar na Horizontal: esquerda e direita trocam de lado e o texto volta a ficar legível.' },
    ],
    relacionadas: ['imagem/recortar', 'imagem/redimensionar', 'video/girar', 'pdf/organizar', 'imagem/metadados'],
  },

  'imagem/filtros': {
    palavraChave: 'filtros de foto',
    intencoes: ['deixar foto preto e branco', 'clarear foto escura', 'filtro vintage online', 'ajustar brilho e contraste da imagem', 'aumentar a nitidez da foto'],
    sobre: [
      'Escolha entre filtros prontos, organizados em Clássicos, Cinema, Vintage, P&B, Frios, Quentes, Dramáticos e Suaves, com a prévia de cada um na sua própria foto e um controle de intensidade. Em Personalizado, você ajusta à mão a luz (exposição, brilho, contraste, sombras, realces), a cor (temperatura, saturação, vibração, matiz), os tons e o detalhe (nitidez, clareza, vinheta).',
      'A página abre o editor de imagem já em Filtros; ao lado ficam Efeitos (grão de filme, glitch, óleo e outros), recorte e texto, para combinar com o filtro. Tudo roda no navegador, sem enviar a foto.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Prontos, escolha um grupo e clique num filtro; ajuste a Intensidade.',
      'Para ajustar à mão, abra Personalizado e use as partes Luz, Cor, Tons e Detalhe.',
      'Clique em Baixar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Dá para partir de um filtro pronto e ajustar depois?', r: 'Sim. Com um filtro escolhido, abra Personalizado: os valores dele já aparecem nos controles para você mexer. O botão Redefinir volta ao filtro como era.' },
      { p: 'Como deixar a foto em preto e branco?', r: 'No grupo P&B há opções como P&B, Noir, P&B suave e Alto contraste. Em Personalizado, o controle Preto e branco, na parte Cor, dá o mesmo efeito na medida que você quiser.' },
      { p: 'Como tirar o filtro ou zerar um ajuste?', r: 'Em Prontos, clique em Tirar o filtro. Em Personalizado, clique duas vezes num controle para voltar ao zero, ou use Zerar ajustes.' },
      { p: 'Posso aplicar o filtro só numa parte da montagem?', r: 'Sim, numa camada de imagem: selecione a camada antes e o filtro vale só para ela. O painel avisa em qual camada está aplicando, e Usar na foto volta para a imagem principal.' },
    ],
    relacionadas: ['imagem/texto', 'imagem/desfocar-fundo', 'imagem/cores', 'video/filtros', 'imagem/comprimir'],
  },

  'imagem/texto': {
    palavraChave: 'escrever na foto',
    intencoes: ['colocar texto em imagem', 'adicionar legenda na foto', 'fazer meme com texto', 'escrever frase em foto com contorno'],
    sobre: [
      'Clique onde quer escrever e o texto aparece na foto. Você escolhe entre 10 fontes, como Inter, Arial, Georgia e Impact, o tamanho, a cor, negrito, itálico, maiúsculas e o alinhamento. Dá para colocar contorno nas letras, sombra projetada e uma caixa de fundo com opacidade ajustável, útil quando a foto é clara ou cheia de detalhes.',
      'A página abre o editor de imagem já em Texto. Cada texto é uma camada que você move, gira e edita quando quiser, e formas, desenho e filtros estão na mesma barra. Nada é enviado.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Clique na imagem onde quer escrever, ou em Adicionar texto.',
      'Digite o texto e ajuste fonte, tamanho e cor; em Contorno e Caixa, ligue o contorno, a sombra ou o fundo atrás do texto.',
      'Arraste o texto para a posição certa e clique em Baixar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Como deixar o texto legível em cima de uma foto clara?', r: 'Ligue o Contorno (stroke) com uma cor escura, ou a opção Fundo atrás do texto, em Caixa, e ajuste a opacidade da caixa. A sombra projetada também ajuda a destacar as letras.' },
      { p: 'Posso mudar o texto depois de escrever?', r: 'Sim. Clique no texto para editar o conteúdo e o estilo. Ele continua editável enquanto o projeto estiver aberto ou salvo no navegador; na imagem baixada, passa a fazer parte da foto.' },
      { p: 'Dá para colocar mais de um texto na mesma imagem?', r: 'Sim. Cada texto é uma camada separada. Em Camadas, você muda a ordem, esconde ou duplica cada um.' },
      { p: 'Quais fontes estão disponíveis?', r: 'Inter, Plus Jakarta Sans, Arial, Verdana, Trebuchet MS, Georgia, Times New Roman, Courier New, Impact e Comic Sans MS.' },
    ],
    relacionadas: ['imagem/miniatura', 'imagem/filtros', 'video/texto', 'pdf/marca-dagua', 'imagem/cores'],
  },

  'imagem/remover-fundo': {
    palavraChave: 'remover o fundo de uma imagem',
    intencoes: ['tirar o fundo de uma foto', 'deixar imagem com fundo transparente', 'fazer png sem fundo', 'trocar o fundo de uma foto', 'recortar pessoa da foto'],
    sobre: [
      'A IA reconhece a pessoa ou o objeto principal da foto e tira o resto. Depois você escolhe o que entra no lugar: fundo transparente, uma cor sólida, um desfoque ou outra imagem. Se sobrar ou faltar alguma parte, a varinha mágica e os pincéis de Retocar acertam a máscara, e Borda suaviza o contorno. Para fundos de uma cor só, como tela verde ou branco, há Tirar cor.',
      'O modelo de IA é baixado do Hugging Face na primeira vez (cerca de 190 MB) e fica guardado no navegador. A foto é processada no seu aparelho e não é enviada.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Remover, clique em Remover fundo e espere a IA terminar.',
      'Se precisar, corrija em Retocar e Borda; em Novo fundo, escolha Transparente, Cor sólida, Desfoque ou Imagem.',
      'Clique em Baixar e escolha PNG ou WebP para manter a transparência.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Como salvar com o fundo transparente?', r: 'Deixe o Novo fundo em Transparente e baixe em PNG ou WebP. JPG não guarda transparência: nele, a área sem fundo é preenchida com a cor que você escolher ao baixar.' },
      { p: 'Por que demora na primeira vez?', r: 'Na primeira vez o navegador baixa o modelo de IA, de cerca de 190 MB, e o guarda para as próximas. Depois só roda no seu aparelho; o botão mostra uma estimativa do tempo.' },
      { p: 'A IA deixou um pedaço do fundo ou cortou parte da pessoa. Como corrigir?', r: 'Em Retocar, use Ocultar (pincel) para tirar o que sobrou e Revelar (pincel) para trazer de volta o que sumiu. A Varinha mágica age sobre áreas da mesma cor com um clique.' },
      { p: 'Dá para mover a pessoa para outro lugar da imagem?', r: 'Sim. Depois de remover o fundo, Separar em camadas transforma a pessoa (ou o objeto) e o fundo em camadas separadas, que você move, gira e redimensiona.' },
    ],
    relacionadas: ['imagem/desfocar-fundo', 'imagem/apagar-objeto', 'imagem/favicon', 'video/fundo-verde', 'imagem/comprimir'],
  },

  'imagem/apagar-objeto': {
    palavraChave: 'apagar objetos',
    intencoes: ['tirar uma pessoa da foto', 'remover objeto de imagem com ia', 'apagar texto de uma foto', 'limpar foto com borracha mágica'],
    sobre: [
      'Circule ou pinte o que quer tirar da foto, como uma pessoa ao fundo, um poste, um texto ou um objeto, e a IA recria o que estava atrás olhando o entorno. Com a Seleção inteligente ligada, a seleção se encaixa no contorno do objeto; em Completar à mão, você adiciona ou tira partes sem a IA.',
      'Só a área selecionada é trocada; o resto da foto fica como estava. Os modelos de IA são baixados do Hugging Face na primeira vez e ficam no navegador, e a imagem não sai do seu aparelho.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Como selecionar, escolha Circular o objeto e desenhe uma volta em torno dele, ou Pincel e pinte por cima.',
      'Confira a seleção e, se faltar algo, ajuste em Completar à mão.',
      'Clique em Apagar a seleção e depois em Baixar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'O resto da foto perde qualidade?', r: 'Não. Só a área que você selecionou é substituída pelo preenchimento da IA; todo o resto da imagem continua com os pixels originais.' },
      { p: 'O resultado ficou com marcas. O que fazer?', r: 'Desfaça com Ctrl+Z e selecione com um pouco de folga em volta do objeto, incluindo a sombra dele. Em áreas grandes ou com muito detalhe, apagar em partes menores, uma de cada vez, costuma dar um resultado mais natural.' },
      { p: 'Para que serve a Seleção inteligente?', r: 'Ela usa a IA para achar o objeto dentro da volta ou do traço que você fez e encaixar a seleção no contorno dele. Desligada, vale exatamente o que você desenhou ou pintou.' },
      { p: 'Quanto a IA baixa na primeira vez?', r: 'A seleção inteligente baixa cerca de 14 MB e o modelo de preenchimento, cerca de 35 MB. Os dois ficam guardados no navegador e não são baixados de novo.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/pixelar', 'imagem/recortar', 'imagem/desfocar-fundo'],
  },

  'imagem/desfocar-fundo': {
    palavraChave: 'desfocar o fundo',
    intencoes: ['efeito modo retrato em foto', 'borrar o fundo da foto', 'fundo desfocado bokeh online', 'destacar a pessoa na foto'],
    sobre: [
      'Deixe o fundo desfocado como no modo retrato do celular: a IA reconhece a pessoa ou o objeto principal, mantém essa parte nítida e desfoca o resto. Você escolhe o quanto desfocar e, se a IA errar algum pedaço, acerta em Retocar com a varinha mágica ou com os pincéis Desfocar e Nítido.',
      'A página abre o editor de imagem já em Desfocar fundo. O modelo de IA é o mesmo do Remover fundo, baixado do Hugging Face na primeira vez; a foto é processada no seu aparelho e não é enviada.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Clique em Desfocar o fundo e espere a IA terminar.',
      'Ajuste Quanto desfocar e, se precisar, corrija em Retocar e Borda.',
      'Clique em Baixar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Parte do cabelo ou do braço ficou desfocada. Como corrigir?', r: 'Em Retocar, escolha Nítido (pincel) e pinte o que deveria estar nítido. Para o contrário, Desfocar (pincel). Em Borda, a Difusão deixa a passagem entre o nítido e o desfocado mais suave.' },
      { p: 'Funciona com objetos, não só com pessoas?', r: 'Sim. A IA procura o elemento principal da foto, seja uma pessoa, um animal ou um produto, e desfoca o que está em volta.' },
      { p: 'Preciso remover o fundo antes?', r: 'Não. O botão Desfocar o fundo faz tudo. As duas ferramentas usam a mesma máscara: o que você acerta aqui também vale no Remover fundo.' },
      { p: 'Como voltar à foto sem desfoque?', r: 'Clique em Tirar o desfoque, no fim do painel, ou use Ctrl+Z para desfazer passo a passo.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/filtros', 'imagem/apagar-objeto', 'imagem/pixelar'],
  },

  'imagem/pixelar': {
    palavraChave: 'pixelar',
    intencoes: ['desfocar rosto em foto', 'esconder placa de carro na imagem', 'censurar dados em print', 'borrar parte de uma imagem', 'colocar tarja preta em foto'],
    sobre: [
      'Esconda rostos, placas, nomes, endereços e outros dados de uma imagem antes de compartilhar. Arraste uma caixa sobre a área ou pinte com o pincel, e escolha como esconder: pixelado, desfoque, tarja de cor ou vidro fosco, com a intensidade que quiser. As caixas podem ser retângulo, arredondado ou elipse, e continuam ajustáveis depois.',
      'A página abre o editor de imagem já em Desenhar, na parte Censurar, com recortar, texto e as outras ferramentas por perto. Tudo acontece no navegador: a imagem, com os dados que você quer esconder, não é enviada.',
    ],
    passos: [
      'Abra a imagem no editor.',
      'Em Como censurar, escolha Caixa e arraste sobre a área, ou Pincel e pinte por cima.',
      'Em Como esconder, escolha Pixelado, Desfoque, Tarja ou Vidro fosco e ajuste a Intensidade.',
      'Clique em Baixar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Qual estilo esconde melhor?', r: 'A tarja cobre a área com uma cor sólida e não deixa nada visível. Pixelado e desfoque escondem mais conforme a intensidade: para texto pequeno ou rostos, use uma intensidade alta.' },
      { p: 'Alguém consegue desfazer a censura na imagem baixada?', r: 'No arquivo baixado, a área censurada é gravada por cima da foto e os pixels originais daquele trecho não vão junto. Com intensidade baixa, porém, o conteúdo ainda pode ser reconhecível.' },
      { p: 'Posso mover ou mudar a censura depois?', r: 'Sim. Cada censura em caixa é uma camada: arraste para mover, use as alças para mudar o tamanho e girar, e troque o estilo quando quiser. Com o pincel, a Borracha tira a censura onde passar.' },
      { p: 'Os metadados da foto também são escondidos?', r: 'Ao baixar pelo editor, os metadados como EXIF e GPS ficam de fora do arquivo. Para limpar fotos sem editá-las, use a ferramenta de metadados.' },
    ],
    relacionadas: ['video/censurar', 'imagem/metadados', 'imagem/apagar-objeto', 'imagem/desfocar-fundo', 'pdf/editor'],
  },

  'imagem/metadados': {
    palavraChave: 'remover metadados exif',
    intencoes: ['ver a localização de uma foto', 'apagar gps da foto antes de enviar', 'ver dados da câmera de uma imagem', 'limpar informações ocultas da foto'],
    sobre: [
      'Veja o que uma foto carrega além da imagem: formato real, dimensões, proporção, localização GPS, câmera, lente, exposição, datas, software e autor. Quando a foto tem coordenadas, a página avisa e mostra o lugar no mapa. Depois, remova os metadados de JPG, PNG e WebP sem recomprimir: a imagem continua idêntica, pixel por pixel.',
      'A leitura e a limpeza são feitas no navegador e a foto não é enviada. Dá para colocar várias fotos de uma vez, com até 100 MB cada. Só o botão Ver no mapa abre o OpenStreetMap com as coordenadas, se você clicar nele.',
    ],
    passos: [
      'Arraste as fotos para a página, clique em Escolher arquivos ou cole com Ctrl+V.',
      'Confira as informações de cada foto; com várias, troque em Ver.',
      'Clique em Remover metadados.',
      'Baixe cada foto ou todas em ZIP.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['JPG', 'PNG', 'WebP'] },
    perguntas: [
      { p: 'Remover os metadados piora a qualidade da foto?', r: 'Não. Só os blocos de informação do arquivo são retirados; os dados da imagem não são recomprimidos e os pixels ficam idênticos.' },
      { p: 'A foto vai ficar deitada depois de limpar?', r: 'Não. Se a foto depende da orientação gravada pela câmera, essa única informação é mantida. O perfil de cor também fica, para as cores não mudarem.' },
      { p: 'Em quais formatos dá para remover?', r: 'JPG, PNG e WebP. Os outros formatos só podem ser vistos aqui; para limpá-los, abra no editor de imagem, que salva sem metadados.' },
      { p: 'Que informação pode revelar onde eu estava?', r: 'As coordenadas GPS que muitos celulares gravam na foto. Quando elas existem, a página mostra um aviso e o botão Ver no mapa. Remova antes de compartilhar o arquivo original.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/pixelar', 'pdf/metadados', 'documentos/metadados', 'audio/tags'],
  },

  'imagem/favicon': {
    palavraChave: 'gerador de favicon',
    intencoes: ['criar favicon a partir da logo', 'converter png em ico', 'gerar apple touch icon', 'fazer ícone do site'],
    sobre: [
      'Crie o ícone que aparece na aba do navegador, nos favoritos e na tela inicial do celular. Envie sua logo e tire o fundo liso com um clique (ou com IA, se o fundo tiver detalhes), ou comece do zero com letras, ícones prontos e formas. A prévia mostra o resultado ao vivo na aba, na busca, no celular e em cada tamanho.',
      'Na exportação saem favicon.ico, PNGs em vários tamanhos, Apple Touch, ícones de Android, o manifesto e as linhas para colar no HTML, tudo num ZIP. O favicon.svg vem junto quando o desenho é todo vetorial. Tudo é gerado no navegador.',
    ],
    passos: [
      'Clique em Envie sua logo, ou comece do zero com letras, ícones e formas.',
      'Em Logo, tire o fundo e ajuste o encaixe; em Fundo, escolha cor, forma e borda do ícone.',
      'Confira a prévia e clique em Exportar.',
      'Escolha os tamanhos, preencha o nome do site, clique em Gerar favicon e baixe o ZIP.',
    ],
    formatos: { entrada: ['SVG', 'PNG', 'JPG', 'WebP'], saida: ['ICO', 'PNG', 'SVG', 'WEBMANIFEST', 'HTML'] },
    perguntas: [
      { p: 'Quais arquivos vêm no ZIP?', r: 'favicon.ico (com 16, 32 e 48 px), PNGs nos tamanhos escolhidos, apple-touch-icon.png (180 px), ícones de Android de 192 e 512 px mais um adaptável, site.webmanifest e favicon-head.html com as tags. O favicon.svg entra quando o desenho é vetorial.' },
      { p: 'Como coloco o favicon no meu site?', r: 'Coloque os arquivos na raiz do site, na mesma pasta do index.html, e cole no <head> as linhas que a página mostra ao terminar. Elas também vão no ZIP, em favicon-head.html.' },
      { p: 'Por que não veio o favicon.svg?', r: 'O SVG só é gerado quando todo o desenho é vetorial. Se há uma foto, uma camada com mesclagem, distorção ou sombra, ele fica de fora; o ICO e os PNG saem iguais à prévia.' },
      { p: 'Não tenho logo. Dá para criar mesmo assim?', r: 'Sim. Comece do zero e use a Biblioteca, com ícones prontos, letras, monogramas, símbolos e paletas de cores, além de texto e formas.' },
      { p: 'Por que o ícone do iPhone tem fundo?', r: 'O iOS pinta de preto as partes transparentes, então o apple-touch-icon sai com a cor de Fundo no iPhone e Android que você escolhe na exportação.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/cores', 'imagem/redimensionar', 'utilitarios/qr-code', 'converter'],
  },

  'imagem/miniatura': {
    palavraChave: 'criar miniatura',
    intencoes: ['fazer thumbnail para youtube', 'tirar print de um quadro do vídeo', 'capa de vídeo com título', 'imagem 1280x720 para youtube'],
    sobre: [
      'Gere a miniatura de um vídeo ou de uma imagem no tamanho certo para YouTube, redes sociais ou prévia de link. Com vídeo, você arrasta até o quadro que quer usar; com imagem, ela preenche o formato escolhido. Se quiser, escreva um título, com posição no topo, no centro ou na base, cor, faixa escura atrás e contorno nas letras.',
      'O vídeo é aberto no seu navegador e não é enviado: só o quadro escolhido vira imagem. Aceita vídeos de até 2 GB, desde que o navegador consiga reproduzir o formato, e a miniatura sai em JPG, PNG ou WebP.',
    ],
    passos: [
      'Escolha uma imagem ou um vídeo, ou cole uma imagem com Ctrl+V.',
      'Com vídeo, arraste o controle Quadro do vídeo até o momento desejado.',
      'Escolha o Tamanho e, se quiser, escreva o Título e ajuste o estilo.',
      'Escolha o formato e clique em Gerar miniatura.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'MP4', 'WebM', 'MOV', 'M4V'], saida: ['JPG', 'PNG', 'WebP'] },
    perguntas: [
      { p: 'Qual tamanho usar para o YouTube?', r: 'O padrão da ferramenta já é 1280×720, o tamanho de miniatura do YouTube. Também há Full HD, quadrada, vertical, prévia de link (1200×630) e uma versão pequena.' },
      { p: 'A imagem é esticada para caber no tamanho?', r: 'Não. Ela cobre o quadro inteiro e o que passa das bordas é cortado, centralizado. Para escolher o enquadramento, recorte a imagem antes.' },
      { p: 'Por que meu vídeo não abriu?', r: 'O quadro é lido pelo próprio navegador, que pode não ter o codec do vídeo, como H.265 em alguns navegadores. Tente outro navegador ou converta o vídeo para MP4 H.264.' },
      { p: 'Posso salvar em AVIF?', r: 'Aqui não: se escolher AVIF, a miniatura sai em WebP, que também gera arquivos pequenos.' },
    ],
    relacionadas: ['imagem/texto', 'imagem/redimensionar', 'video/cortar', 'video/editor', 'imagem/comprimir'],
  },

  'imagem/cores': {
    palavraChave: 'paleta de cores',
    intencoes: ['descobrir o código de uma cor da imagem', 'conta-gotas online', 'pegar cor hex de uma foto', 'tirar cores de uma logo'],
    sobre: [
      'Descubra as cores predominantes de uma imagem, de 2 a 12, com a porcentagem que cada uma ocupa e os valores em HEX, RGB e HSL. Para uma cor exata, clique em qualquer ponto da imagem com o conta-gotas. Dá para copiar uma cor com um clique, ou a paleta inteira como variáveis CSS ou lista JSON, para usar no site, na apresentação ou na identidade visual. A imagem é lida no seu navegador e não é enviada.',
    ],
    passos: [
      'Arraste a imagem para a página, escolha o arquivo ou cole com Ctrl+V.',
      'Ajuste a Quantidade de cores predominantes.',
      'Clique na imagem para pegar a cor de um ponto exato.',
      'Clique numa cor para copiar o HEX, ou use Copiar como CSS ou Copiar como JSON.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['HEX', 'CSS', 'JSON'] },
    perguntas: [
      { p: 'Como as cores predominantes são escolhidas?', r: 'Os pixels são agrupados por cores parecidas e cada grupo vira uma cor da paleta, com a porcentagem da imagem que ocupa. Áreas transparentes ficam de fora. A mesma imagem sempre gera a mesma paleta.' },
      { p: 'O que é copiado como CSS e como JSON?', r: 'Em CSS, a paleta vira variáveis dentro de :root (--cor-1, --cor-2…), prontas para colar numa folha de estilo. Em JSON, sai uma lista com os códigos HEX.' },
      { p: 'Dá para pegar uma cor de fora da imagem?', r: 'Nos navegadores que oferecem o conta-gotas do sistema, aparece o botão Pegar cor da tela, que pega a cor de qualquer ponto da tela. As cores escolhidas ficam listadas em Cores escolhidas.' },
      { p: 'O conta-gotas usa a imagem reduzida?', r: 'Não. A paleta é calculada numa versão menor, por rapidez, mas o clique na imagem lê a cor do pixel na resolução original.' },
    ],
    relacionadas: ['imagem/favicon', 'imagem/editor', 'imagem/filtros', 'utilitarios/qr-code'],
  },
}
