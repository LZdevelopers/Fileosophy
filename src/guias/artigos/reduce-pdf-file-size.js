export default {
  intro: [
    'Na maioria dos PDFs pesados, o peso está nas imagens: páginas digitalizadas, fotos de celular inseridas no tamanho original ou figuras salvas num formato que não comprime bem. Texto quase não pesa. Por isso, reduzir um PDF quase sempre significa reduzir as imagens dentro dele, e o quanto dá para diminuir depende de como elas foram guardadas.',
    'Este guia mostra de onde vem o peso, o que a compressão do site faz (e o que não faz) e o que tentar quando o arquivo ainda passa do limite do e-mail ou de um formulário.',
  ],
  secoes: [
    {
      titulo: 'Por que o PDF fica pesado',
      blocos: [
        {
          lista: [
            'Páginas digitalizadas. Num PDF escaneado, cada página é uma foto inteira do papel. Digitalizar em cores e em alta resolução, quando o documento é só texto em preto e branco, multiplica o tamanho.',
            'Fotos inseridas sem redução. Uma foto de celular costuma ter 4000 px ou mais de largura. Colocada numa página A4, ela aparece pequena, mas o arquivo guarda todos os pixels.',
            'Imagens em formato sem perdas. Fotos que entram no PDF como PNG (ou convertidas para PNG no caminho) ocupam muito mais espaço que a mesma foto em JPEG.',
            'Fontes embutidas. Para o documento aparecer igual em qualquer computador, o PDF pode levar as fontes dentro dele. Várias fontes completas, ou fontes com muitos caracteres, somam alguns megabytes.',
            'Dados que não aparecem na página. Programas como Illustrator e Photoshop podem guardar uma cópia de edição dentro do PDF; também há anexos, miniaturas embutidas e metadados.',
            'Páginas juntadas de vários arquivos. Ao unir PDFs, recursos repetidos (como a mesma fonte ou o mesmo logotipo) podem entrar mais de uma vez.',
          ],
        },
        { p: 'Um jeito rápido de saber o que pesa: divida o tamanho do arquivo pelo número de páginas. Se cada página tem várias centenas de kB ou mais, há imagens grandes ali. Se o PDF tem poucas páginas, é só texto e ainda assim pesa vários MB, a suspeita recai sobre fontes ou dados escondidos.' },
      ],
    },
    {
      titulo: 'O que a compressão do site faz',
      blocos: [
        { p: 'O [compressor de PDF](/pdf/compress) faz duas coisas. Primeiro, recomprime as fotos guardadas em JPEG (coloridas ou em tons de cinza), reduzindo as que têm mais pixels do que o necessário. Depois, otimiza a estrutura do arquivo, reorganizando e recomprimindo as partes internas. Texto, desenhos vetoriais e fontes não são alterados, e o texto continua selecionável. Tudo roda no navegador, com arquivos de até 300 MB.' },
        {
          tabela: {
            colunas: ['Nível', 'O que faz com as fotos', 'Quando usar'],
            linhas: [
              ['Sem perdas', 'Não mexe nas fotos; só otimiza a estrutura', 'Quando nada pode mudar na aparência'],
              ['Leve', 'Lado maior até 2400 px, qualidade alta', 'Documentos que podem ser ampliados ou impressos'],
              ['Recomendada', 'Lado maior até 1600 px, qualidade média', 'E-mail e mensagens; é o nível inicial'],
              ['Forte', 'Lado maior até 1100 px, qualidade mais baixa', 'Quando o limite é apertado e a leitura na tela basta'],
              ['Sob medida', 'Você define a resolução (72 a 300 DPI) e a qualidade (30% a 95%)', 'Quando quer controlar o resultado'],
            ],
          },
        },
        { p: 'No modo Sob medida, a resolução é calculada no tamanho em que cada foto aparece na página: uma foto pequena num canto é reduzida mais que uma foto de página inteira. Como referência, 150 DPI fica bom na tela e na impressão comum, e 300 DPI é qualidade de gráfica. Abaixo de 60% de qualidade, as fotos podem mostrar borrões quadriculados.' },
        { p: 'O Sob medida também permite remover o que não aparece na página: dados privados de programas e miniaturas embutidas (marcados no início), metadados, JavaScript e ações automáticas, e anexos. Remover scripts faz formulários perderem cálculos e validações automáticas, então só marque essa opção se o PDF não depende deles.' },
        { ferramenta: 'pdf/comprimir', texto: 'Recomprime as fotos e otimiza a estrutura, com o texto selecionável.' },
        { h3: 'Por que às vezes quase não diminui' },
        { p: 'Só as fotos em JPEG coloridas ou em tons de cinza são recomprimidas. Ficam como estão as imagens em CMYK (comuns em arquivos preparados para gráfica), as guardadas em outros formatos (como as que vieram de arquivos PNG e as compressões próprias de muitas digitalizações em preto e branco) e as fontes. Uma foto também só é trocada se a nova versão ficar pelo menos um pouco menor. Se o resultado final não for menor que o original, a ferramenta avisa e mantém o arquivo como estava.' },
        { dica: 'PDF com senha precisa ser desbloqueado antes. E uma assinatura digital deixa de valer em qualquer arquivo regravado: comprima primeiro e assine depois.' },
      ],
    },
    {
      titulo: 'Se ainda estiver grande demais',
      blocos: [
        { p: 'Quando a compressão não basta, há três caminhos, que podem ser combinados.' },
        { h3: 'Tirar o que não precisa ir' },
        { p: 'Páginas em branco, capas repetidas, anexos que o destinatário não pediu: cada página com imagem que sai do arquivo é peso a menos. Em [organizar páginas](/pdf/organize) você exclui, reordena e gira páginas antes de baixar.' },
        { ferramenta: 'pdf/organizar', texto: 'Para excluir páginas desnecessárias antes de enviar.' },
        { h3: 'Dividir em partes' },
        { p: 'Se o arquivo vai por e-mail e o limite é por mensagem, enviar em duas ou três partes costuma resolver. Em [dividir PDF](/pdf/split) você gera um PDF por página, partes a cada N páginas ou um arquivo só com as páginas escolhidas. Na mesma janela de baixar há a opção Reduzir o tamanho, com os níveis Sem perdas, Leve, Recomendada e Forte, então dá para dividir e comprimir de uma vez.' },
        { ferramenta: 'pdf/dividir', texto: 'Para separar o documento em partes menores, com compressão na mesma etapa.' },
        { h3: 'Refazer o PDF com imagens menores' },
        { p: 'Se você mesmo monta o PDF a partir de fotos ou digitalizações, o ganho maior vem antes: reduzir as imagens e só depois juntar. No [compressor de imagens](/image/compress), escolha o formato JPG e, em Reduzir dimensões, um limite como 1920 px ou 1280 px, que é suficiente para ler um documento na tela. Depois, junte as imagens num PDF pelo [conversor](/convert), escolhendo PDF como destino e marcando Juntar as imagens em um PDF só.' },
        { ferramenta: 'imagem/comprimir', texto: 'Para reduzir as fotos antes de transformá-las em PDF.' },
        { p: 'O formato importa nesse caminho: no conversor, imagens em JPG e PNG entram no PDF como estão, enquanto WebP, AVIF e GIF são convertidos para PNG, que ocupa mais espaço em fotos. Para fotos, converter para JPG antes costuma gerar um PDF bem menor.' },
      ],
    },
    {
      titulo: 'Último recurso: transformar as páginas em imagem',
      blocos: [
        { p: 'Quando o peso vem de fontes, desenhos muito complexos ou imagens que a compressão não alcança, uma saída é converter as páginas em JPG no conversor, com uma resolução moderada, e juntar as imagens num PDF novo. O arquivo tende a ficar previsível, mas há custos reais: o texto deixa de ser selecionável e pesquisável, links e campos de formulário somem, e a leitura ampliada fica pior. Para recuperar a busca no texto, dá para passar o resultado pelo [OCR](/pdf/ocr), que reconhece as letras e as coloca de volta, invisíveis, por trás de cada página.' },
        { p: 'Por isso, use esse caminho só para documentos que serão apenas lidos, como um comprovante ou uma cópia digitalizada, e guarde o PDF original.' },
      ],
    },
    {
      titulo: 'Sobre os limites de anexo',
      blocos: [
        { p: 'Serviços de e-mail costumam limitar o tamanho dos anexos a algumas dezenas de MB por mensagem, e os números variam entre provedores e mudam com o tempo. Formulários de inscrição, portais de órgãos públicos e sistemas de empresas muitas vezes aceitam bem menos, às vezes poucos MB por arquivo. Confira o limite indicado na própria página de envio.' },
        { p: 'Dois detalhes ajudam a evitar surpresas. Primeiro, um anexo de e-mail ocupa mais espaço na mensagem do que no seu computador, porque é codificado para viajar como texto; deixe uma folga em relação ao limite. Segundo, se o arquivo continuar grande mesmo depois de comprimir e dividir, compartilhar um link de um serviço de armazenamento costuma ser mais prático que forçar a compressão até as páginas ficarem ilegíveis.' },
      ],
    },
  ],
}
