export default {
  intro: [
    'Recortar uma imagem, por si só, não piora a qualidade: a parte que fica continua com os mesmos pixels da foto original. O que faz uma foto recortada parecer borrada ou cheia de manchas são os passos que costumam vir junto: salvar de novo em JPG com qualidade baixa, ampliar um pedaço pequeno para caber num tamanho maior ou deixar a rede social reduzir e recomprimir a imagem do jeito dela.',
    'Este guia explica onde a qualidade se perde de verdade, quais proporções são mais usadas e como recortar, ajustar o tamanho e salvar a imagem numa sequência que evita esses problemas.',
  ],
  secoes: [
    {
      titulo: 'Onde a qualidade se perde (e onde não se perde)',
      blocos: [
        { p: 'Uma foto digital é uma grade de pixels. Recortar é escolher um retângulo dessa grade e descartar o resto. Nenhum pixel da área escolhida é recalculado, então o recorte em si não perde nada. O que muda é a resolução total: se você recorta metade de uma foto de 4000 × 3000 px, fica com uma imagem de cerca de 2000 × 3000 px, com o mesmo nível de detalhe por pixel.' },
        { p: 'A perda aparece em outros momentos:' },
        {
          lista: [
            'Ao salvar de novo em JPG. O JPG descarta informação para ficar leve, e cada vez que a imagem é gravada nesse formato há uma nova rodada de descarte. Com qualidade alta a diferença é pequena; com qualidade baixa, ou depois de várias regravações, surgem blocos e manchas em volta das bordas.',
            'Ao ampliar um recorte pequeno. Se você recorta um detalhe de 500 px de largura e depois estica para 1080 px, o programa precisa inventar os pixels que faltam. A imagem fica maior, mas mais suave e sem nitidez quando vista de perto.',
            'Ao publicar. Redes sociais e aplicativos de mensagem costumam reduzir e recomprimir as imagens enviadas. Se a sua imagem já chega com uma proporção diferente da que a plataforma usa, ela ainda pode ser cortada ou receber faixas nas laterais.',
          ],
        },
        { dica: 'Salvar várias vezes em JPG é o erro mais comum. Faça todos os ajustes (recorte, tamanho, cor, texto) e salve o arquivo final uma vez só.' },
      ],
    },
    {
      titulo: 'Proporções mais usadas',
      blocos: [
        { p: 'Proporção é a relação entre largura e altura. Recortar já na proporção certa evita que a plataforma corte a imagem por conta própria, num lugar que você não escolheu. As especificações de cada rede mudam com o tempo, então trate a tabela abaixo como prática comum, não como regra fixa, e confira a orientação da plataforma quando o detalhe importar.' },
        {
          tabela: {
            colunas: ['Proporção', 'Formato', 'Uso comum'],
            linhas: [
              ['1:1', 'Quadrado', 'Posts de feed, fotos de perfil, catálogos de produto'],
              ['4:5', 'Retrato', 'Posts de feed na vertical, que ocupam mais espaço na tela do celular'],
              ['9:16', 'Vertical, tela cheia', 'Stories, Reels, TikTok e status de mensagem'],
              ['16:9', 'Horizontal', 'Miniaturas de vídeo, apresentações, telas de computador e TV'],
              ['4:3 e 3:2', 'Horizontal clássico', 'Fotos de câmera e de celular sem recorte, impressão de fotos'],
            ],
          },
        },
        { p: 'Fotos de perfil costumam aparecer dentro de um círculo. Mesmo recortando em 1:1, deixe uma folga em volta do rosto, porque os cantos do quadrado ficam escondidos.' },
        { p: 'Vale lembrar que mudar a proporção sempre tira alguma parte da foto. Uma foto horizontal 4:3 transformada em 9:16 perde boa parte das laterais. Se o assunto principal está perto da borda, talvez valha usar outra foto ou escolher uma proporção mais próxima da original.' },
      ],
    },
    {
      titulo: 'Confira quantos pixels sobram',
      blocos: [
        { p: 'Antes de confirmar o recorte, olhe o tamanho final em pixels. O ideal é que a área recortada tenha pelo menos o tamanho em que a imagem vai ser exibida. Para um post vertical em 4:5, por exemplo, muitos usam 1080 × 1350 px: se o seu recorte tem 2000 × 2500 px, sobra resolução e a redução depois é segura. Se tem 600 × 750 px, a imagem vai ser ampliada e perder nitidez.' },
        { p: 'Para impressão, a conta usa pontos por polegada (DPI). Uma referência comum é 300 DPI para impressões vistas de perto: uma foto de 10 × 15 cm pede cerca de 1181 × 1772 px. Para pôsteres vistos de longe, menos que isso costuma funcionar.' },
        { p: 'Se o recorte ficou pequeno demais, as opções honestas são recortar menos (incluindo mais da cena), usar uma foto de resolução maior ou aceitar uma imagem um pouco mais suave. Ampliar não recupera detalhes que a foto não tinha.' },
      ],
    },
    {
      titulo: 'Recortar, redimensionar e salvar, nessa ordem',
      blocos: [
        { p: 'A ordem importa: primeiro você escolhe o enquadramento, depois ajusta o tamanho em pixels e só no fim grava o arquivo. No site, o [recorte de imagem](/image/crop) abre o editor de imagem já na ferramenta Recortar, com as proporções Livre, 1:1, 4:5, 4:3, 3:2, 16:9 e 9:16, e o tamanho final em pixels aparece embaixo do painel enquanto você ajusta.' },
        {
          passos: [
            'Abra a imagem no recorte. Em Proporção, escolha Livre ou uma das proporções prontas.',
            'Arraste as alças até enquadrar o que quer manter e confira o tamanho em pixels. Clique em Aplicar (ou aperte Enter): até lá, o recorte é só uma prévia.',
            'Se precisar de um tamanho exato, abra a ferramenta Tamanho na mesma barra e digite a largura ou a altura, com Manter a proporção marcado.',
            'Clique em Baixar, escolha o formato e a qualidade. A janela mostra as dimensões e uma estimativa do tamanho do arquivo antes de salvar.',
          ],
        },
        { ferramenta: 'imagem/recortar', texto: 'Recorte livre ou nas proporções 1:1, 4:5, 4:3, 3:2, 16:9 e 9:16, no navegador.' },
        { p: 'Na ferramenta Tamanho há também, em Redes sociais, formatos prontos como post quadrado, post retrato e Stories. Eles não esticam a foto: a imagem cobre o novo formato e o que sobra é cortado a partir do centro. Se o assunto não está no meio, recorte antes para escolher o enquadramento e use o formato pronto só para acertar os pixels. A mesma ferramenta está disponível como página própria em [redimensionar imagem](/image/resize).' },
        { ferramenta: 'imagem/redimensionar', texto: 'Para chegar a uma largura e altura exatas depois do recorte.' },
        { p: 'Como recorte, tamanho, filtros e texto ficam no mesmo [editor de imagem](/image/editor), dá para fazer tudo e baixar uma vez só, sem regravar o arquivo no meio do caminho.' },
      ],
    },
    {
      titulo: 'PNG ou JPG na hora de salvar',
      blocos: [
        { p: 'O formato de saída decide se haverá mais uma perda ou não:' },
        {
          lista: [
            'JPG serve para fotos. Abre em praticamente qualquer programa e gera arquivos pequenos, mas descarta informação. No editor, o controle de Qualidade começa em 90%, um valor em que a perda costuma ser difícil de notar. JPG não guarda transparência: áreas transparentes são preenchidas com a cor de fundo que você escolher.',
            'PNG não perde nada e guarda transparência. É a escolha para capturas de tela, logotipos, imagens com texto e qualquer coisa com fundo transparente. Em fotos, porém, o arquivo fica bem maior que um JPG.',
            'WebP e AVIF também aparecem na janela de baixar. Geram arquivos menores que JPG na mesma aparência e guardam transparência, mas alguns programas e formulários mais antigos não aceitam.',
          ],
        },
        { p: 'Uma regra prática: foto que vai para rede social ou mensagem, JPG com qualidade entre 80% e 90%; imagem com texto, linhas finas ou transparência, PNG. Se você vai editar o arquivo de novo depois, guarde também uma cópia em PNG para não acumular perdas.' },
        { p: 'Se o arquivo final ainda ficou pesado para um formulário ou um site, passe-o pelo [compressor de imagens](/image/compress). Ele permite escolher o nível (Leve, Equilibrada, Forte ou Manual), trocar o formato e limitar o lado maior da imagem. Se a imagem já estava otimizada e ficaria maior, ele devolve a original. Para comparar formatos com mais calma, veja [PNG, JPG ou WebP](/guides/png-vs-jpg-vs-webp).' },
        { ferramenta: 'imagem/comprimir', texto: 'Para reduzir o peso do arquivo final sem refazer o recorte.' },
      ],
    },
  ],
}
