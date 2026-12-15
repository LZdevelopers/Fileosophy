export default {
  intro: [
    'Dá para transformar um PDF numa apresentação do PowerPoint (PPTX) no próprio navegador, com cada página virando um slide. A pergunta que decide o resultado é outra: o que você vai fazer com os slides depois. Se for só projetar ou enviar, uma cópia fiel resolve. Se for mudar o texto, o modo de conversão faz diferença, e nem tudo volta como objeto editável.',
    'Documentos do Word, ODT e RTF passam antes pelo PDF: aqui não existe conversão direta de documento de texto para PPTX. Este guia mostra o caminho, o que cada modo preserva, como preparar o arquivo e os limites que vale conhecer antes de converter.',
  ],
  secoes: [
    {
      titulo: 'O caminho: do documento ao PDF, do PDF ao PowerPoint',
      blocos: [
        { p: 'No [conversor de arquivos](/convert), um PDF pode virar PPTX. Cada página vira um slide, na mesma ordem. O tamanho do slide é o da primeira página: um PDF em A4 de pé gera slides de pé, e um PDF deitado gera slides deitados. Páginas de outro tamanho entram centralizadas no slide, com sobra nas bordas.' },
        { h3: 'Se o arquivo é DOCX, ODT ou RTF' },
        { p: 'Um documento de texto pode virar PDF, DOCX, ODT, RTF, DOC, TXT ou HTML, mas não PPTX: para o LibreOffice que faz essas conversões, texto e apresentação são tipos diferentes de documento. O caminho tem dois passos:' },
        {
          passos: [
            'Gere o PDF: solte o DOCX no conversor e escolha PDF, ou abra no [editor de documentos](/documents/editor), ajuste o que precisar e baixe em PDF.',
            'Leve o PDF de volta ao conversor, escolha PPTX e o modo de conversão.',
          ],
        },
        { p: 'Na primeira conversão de um documento do Office, o navegador baixa o LibreOffice (cerca de 50 MB), que fica guardado para as próximas vezes. Os arquivos são convertidos no seu aparelho. Se o que você tem é uma apresentação em PPT antigo ou ODP, ela vai direto para PPTX, sem passar pelo PDF.' },
        { ferramenta: 'converter', texto: 'Converte o documento em PDF e o PDF em PowerPoint, nos três modos.' },
      ],
    },
    {
      titulo: 'O que cada modo de conversão preserva',
      blocos: [
        { p: 'Ao escolher PPTX, os ajustes da conversão mostram o campo “Modo”, que começa em Equilibrado. A explicação do modo escolhido aparece logo abaixo do arquivo, antes de converter.' },
        {
          tabela: {
            colunas: ['Modo', 'Como o slide fica', 'Texto editável', 'Serve para'],
            linhas: [
              ['Fidelidade visual', 'Idêntico à página, mas como uma imagem só', 'Não', 'Projetar ou enviar sem mudar nada'],
              ['Equilibrado', 'Quase igual: a página sem o texto ao fundo e o texto por cima, no mesmo lugar', 'Sim, linha por linha', 'Corrigir palavras, números e datas mantendo o visual'],
              ['Editável', 'Parecido, com fontes e quebras de linha que podem mudar', 'Sim, em parágrafos que se ajustam', 'Reaproveitar o conteúdo e reorganizar os slides'],
            ],
          },
        },
        { h3: 'Fidelidade visual' },
        { p: 'Cada página vira a imagem de fundo do slide. Nada se desloca, porque nada é recriado: fontes, cores e gráficos ficam como no PDF. Em troca, o PowerPoint não enxerga o texto, então não dá para corrigir uma palavra nem buscar um termo. Você ainda pode pôr caixas de texto, setas ou formas por cima.' },
        { h3: 'Equilibrado' },
        { p: 'O fundo do slide é a página sem o texto, e o texto volta em caixas de texto do PowerPoint, no mesmo lugar e com a mesma fonte, tamanho, cor, negrito e itálico. Cada linha do PDF continua uma linha na caixa. Isso mantém a aparência, mas tem um efeito prático: se você acrescentar muitas palavras, a linha não se reorganiza como num parágrafo comum e pode passar da borda. Para pequenas correções, funciona bem. Imagens, desenhos e gráficos ficam no fundo, então não dá para mover uma foto.' },
        { h3: 'Editável' },
        { p: 'O texto entra em parágrafos corridos, que o PowerPoint quebra sozinho quando você edita. As imagens do PDF viram imagens soltas, que você move, redimensiona ou troca. No fundo fica só o que não é texto nem foto: linhas, fundos coloridos e gráficos. O preço é a fidelidade: como o PowerPoint refaz as quebras de linha, um parágrafo pode ficar um pouco mais largo ou mais estreito que no PDF.' },
      ],
    },
    {
      titulo: 'Quando o texto continua editável, e quando não',
      blocos: [
        { p: 'Nos modos Equilibrado e Editável, um trecho só vira caixa de texto quando dá para tirá-lo da página sem estragar o resto. O que não passa nessa condição fica no fundo, como imagem, no mesmo lugar:' },
        {
          lista: [
            'Texto inclinado ou girado.',
            'Texto dentro de grupos do PDF, como carimbos e modelos repetidos em várias páginas.',
            'Texto com uma fonte que não informa a largura das letras.',
            'Texto gravado junto com outro trecho que não dá para separar.',
            'Páginas com rotação gravada no PDF: nelas, todo o texto fica no fundo.',
            'Desenhos, diagramas e gráficos vetoriais, que entram como imagem e não como formas do PowerPoint.',
          ],
        },
        { p: 'Tabelas também não viram tabelas do PowerPoint: o texto das células vira caixas de texto e as linhas da grade ficam no fundo. Corrigir um número numa célula é simples; acrescentar uma coluna, não.' },
        { p: 'Um PDF digitalizado é um caso à parte. Cada página é uma foto do papel e não tem texto para recriar, então os slides saem como imagens em qualquer modo. Se você precisa do texto, o [OCR em PDF](/pdf/ocr) reconhece as letras e pode entregar um arquivo .txt para copiar para os slides.' },
        { p: 'As caixas de texto usam o nome da fonte que estava no PDF. Se o computador que abrir a apresentação não tiver essa fonte, o PowerPoint usa outra no lugar, e algumas linhas podem mudar de largura.' },
        { dica: 'Depois de converter, o resultado mostra quantos slides e caixas de texto saíram e, quando acontece, quantas páginas ficaram só como imagem. Se esse número for alto, o modo Fidelidade visual entrega o mesmo efeito com um arquivo mais simples.' },
      ],
    },
    {
      titulo: 'Como preparar o arquivo antes de converter',
      blocos: [
        { p: 'A conversão não junta nem divide páginas: é uma página para um slide. Então o que deve aparecer num slide precisa estar numa página, e o que não vai para a apresentação deve sair antes. Arrumar o PDF primeiro dá menos trabalho do que apagar e reordenar slides depois.' },
        {
          passos: [
            'Abra o PDF no [Organizar páginas](/pdf/organize), exclua as páginas que não entram, arraste as miniaturas para a ordem certa e, se quiser um slide de separação, insira uma página em branco.',
            'Se só uma parte do documento interessa, separe essas páginas com o [Dividir PDF](/pdf/split) ou digite o intervalo no campo “Páginas” dos ajustes do conversor, como 1-3, 5.',
            'Se o original é um documento de texto, deixe cada bloco de conteúdo numa página antes de gerar o PDF: no editor de documentos, use Inserir → “Quebra de página” onde cada slide deve começar e, em Página, mude a orientação para Paisagem.',
            'Converta, abra o PPTX e confira os slides com mais texto ou com gráficos.',
          ],
        },
        { p: 'Um cuidado com páginas deitadas: girar uma página no organizador grava a rotação no PDF, e páginas giradas assim têm o texto mantido no fundo nos modos Equilibrado e Editável. Se você precisa editar o texto de uma página de lado, vale mais acertar a orientação no documento original e gerar o PDF de novo.' },
        { p: 'Sobre a proporção: os papéis comuns, como A4 e Carta, não têm o formato 16:9 das telas. Um documento em A4 deitado gera slides com o formato do A4. Se você precisa de 16:9, mude o tamanho do slide no PowerPoint depois de converter, sabendo que ele vai reajustar o conteúdo e que alguns slides podem pedir retoque.' },
        { p: 'Cada conversão aceita até 300 páginas, e o PDF pode ter até 300 MB. Para documentos maiores, divida em partes e converta uma de cada vez.' },
        { ferramenta: 'pdf/organizar', texto: 'Tire páginas, mude a ordem e insira páginas em branco antes de converter.' },
        { ferramenta: 'documentos/editor', texto: 'Quebre o documento em páginas, mude para paisagem e baixe em PDF.' },
        { ferramenta: 'pdf/dividir', texto: 'Separe só as páginas que vão virar slides.' },
      ],
    },
    {
      titulo: 'Limites que vale conhecer',
      blocos: [
        { p: 'A conversão leva o conteúdo para o PowerPoint, mas não transforma um documento numa apresentação pensada para ser projetada. Alguns pontos para ter em mente:' },
        {
          lista: [
            'Os slides são em branco, com objetos soltos. Não há layouts nem marcadores de título, então trocar o tema do PowerPoint não reformata o conteúdo e o modo de tópicos não mostra os títulos.',
            'Não há animações, transições nem anotações do apresentador: isso você acrescenta depois.',
            'Gráficos entram como imagem. Para mudar os dados de um gráfico, refaça-o no PowerPoint.',
            'Uma página de documento tem muito mais texto do que um slide costuma ter. A conversão não resume: em geral, vale dividir o conteúdo de uma página em dois ou três slides depois.',
          ],
        },
        { p: 'Na prática, o melhor resultado vem de escolher o modo pelo uso: Fidelidade visual para mostrar, Equilibrado para corrigir detalhes sem mexer no visual e Editável para reaproveitar o conteúdo num material novo. Se estiver em dúvida, converta as primeiras páginas nos dois modos editáveis, usando o campo “Páginas”, e compare antes de converter o documento inteiro.' },
      ],
    },
  ],
}
