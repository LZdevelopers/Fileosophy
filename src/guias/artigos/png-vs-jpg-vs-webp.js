export default {
  intro: [
    'A resposta curta: JPG para fotos que precisam abrir em qualquer lugar, PNG para capturas de tela, logotipos e imagens com transparência, e WebP (ou AVIF) quando o arquivo vai para um site ou aplicativo e o tamanho importa. A escolha depende de três perguntas: a imagem é uma foto ou um desenho com áreas lisas e texto? Precisa de fundo transparente? Quem vai abrir o arquivo usa programas atuais?',
    'Abaixo estão as diferenças que importam na prática, uma tabela para consulta rápida e o que acontece com a qualidade quando você converte de um formato para outro.',
  ],
  secoes: [
    {
      titulo: 'Com perdas e sem perdas',
      blocos: [
        { p: 'Todo formato de imagem comprime os dados, mas de dois jeitos diferentes. A compressão sem perdas guarda todos os pixels exatamente como eram: abrir e salvar de novo não muda nada. A compressão com perdas descarta detalhes que o olho tem dificuldade de perceber, em troca de arquivos bem menores. Quanto menor a qualidade escolhida, mais se descarta.' },
        { p: 'Em fotos, a perda costuma passar despercebida, porque a imagem já tem ruído, texturas e transições suaves. Em capturas de tela, gráficos e textos, ela aparece logo: surgem manchas e um leve borrão em volta das letras e das linhas, porque é nas bordas nítidas que a compressão com perdas mais erra.' },
        { dica: 'Converter um JPG para PNG não recupera o que o JPG já descartou. O arquivo fica maior, mas a imagem continua com as mesmas perdas. O PNG só preserva o que existe dali para frente.' },
      ],
    },
    {
      titulo: 'Os quatro formatos, um por um',
      blocos: [
        { h3: 'JPG (ou JPEG)' },
        { p: 'O formato padrão de fotos há décadas. Usa compressão com perdas, gera arquivos pequenos e abre em praticamente qualquer aparelho, programa, e-mail ou formulário. Não tem transparência: se a imagem tinha fundo transparente, ele vira uma cor sólida (normalmente branco). Também não é bom para texto e linhas finas, que ficam com manchas em volta.' },
        { h3: 'PNG' },
        { p: 'Sem perdas e com transparência, inclusive parcial (bordas suaves, sombras). É o formato certo para capturas de tela, logotipos, ícones, ilustrações com cores chapadas e imagens que vão ser editadas de novo. O ponto fraco é o tamanho em fotos: uma foto em PNG pode ficar várias vezes maior que a mesma foto em JPG, sem diferença visível.' },
        { h3: 'WebP' },
        { p: 'Criado para a web, aceita compressão com perdas e sem perdas, e transparência nos dois modos. Na mesma aparência, costuma gerar arquivos menores que JPG e PNG. Os navegadores atuais exibem WebP sem problemas, mas alguns programas mais antigos, editores de imagem e formulários de envio ainda não aceitam. É comum baixar uma imagem de um site e descobrir que ela veio em WebP.' },
        { h3: 'AVIF' },
        { p: 'Mais recente, também tem transparência e costuma gerar arquivos ainda menores que WebP na mesma aparência, principalmente em fotos. Em troca, codificar em AVIF demora mais, e o suporte fora dos navegadores é menor: versões antigas de sistemas, visualizadores de fotos e aplicativos podem não abrir o arquivo.' },
      ],
    },
    {
      titulo: 'Comparação rápida',
      blocos: [
        {
          tabela: {
            colunas: ['Característica', 'JPG', 'PNG', 'WebP', 'AVIF'],
            linhas: [
              ['Compressão', 'Com perdas', 'Sem perdas', 'Com ou sem perdas', 'Com ou sem perdas'],
              ['Transparência', 'Não', 'Sim', 'Sim', 'Sim'],
              ['Tamanho em fotos', 'Pequeno', 'Grande', 'Menor que JPG', 'Em geral, o menor dos quatro'],
              ['Texto e linhas finas', 'Ruim', 'Bom', 'Bom (melhor com qualidade alta)', 'Bom (melhor com qualidade alta)'],
              ['Compatibilidade', 'Universal', 'Universal', 'Navegadores atuais; alguns programas não abrem', 'Navegadores atuais; menos programas abrem'],
              ['Uso típico', 'Fotos para enviar, imprimir e anexar', 'Prints, logotipos, imagens com fundo transparente', 'Imagens de sites e apps', 'Imagens de sites quando o tamanho pesa'],
            ],
          },
        },
        { p: 'Os tamanhos da tabela são tendências, não regras: o resultado depende da imagem e da qualidade escolhida. Uma captura de tela com poucas cores pode ficar menor em PNG que em JPG; uma foto cheia de detalhes salva em WebP com qualidade alta pode ficar perto do JPG.' },
      ],
    },
    {
      titulo: 'Qual usar em cada situação',
      blocos: [
        {
          lista: [
            'Foto para mandar por mensagem, e-mail ou anexar num formulário: JPG. Quem recebe consegue abrir, e o arquivo é leve.',
            'Captura de tela, tabela, gráfico ou imagem com texto: PNG. As letras continuam nítidas.',
            'Logotipo ou recorte de pessoa com fundo transparente: PNG para ter compatibilidade; WebP se for para um site e você quiser um arquivo menor.',
            'Imagens de um site: WebP ou AVIF, se a plataforma do site aceitar. Páginas mais leves carregam mais rápido, principalmente no celular.',
            'Imagem que você ainda vai editar: guarde uma cópia em PNG e gere o JPG ou WebP só no final, para não acumular perdas a cada regravação.',
            'Impressão em gráfica: siga o que a gráfica pede. Muitas aceitam JPG em qualidade alta ou PDF; poucas aceitam WebP ou AVIF.',
          ],
        },
        { p: 'Se o objetivo é fundo transparente, o formato sozinho não resolve: a imagem precisa ter a transparência. Para tirar o fundo de uma foto, use [remover fundo](/image/remove-background) e baixe em PNG ou WebP. Em JPG, a área sem fundo é preenchida com uma cor.' },
        { ferramenta: 'imagem/remover-fundo', texto: 'Tira o fundo com IA no navegador e salva em PNG ou WebP com transparência.' },
      ],
    },
    {
      titulo: 'Como converter entre os formatos',
      blocos: [
        { p: 'No [conversor](/convert), imagens em JPG, PNG, WebP, AVIF, GIF, BMP, SVG e ICO podem virar JPG, PNG, WebP, AVIF ou PDF. O tipo do arquivo é reconhecido pelo conteúdo, não só pela extensão: uma imagem que se chama .jpg mas na verdade é WebP é tratada como WebP. Dá para converter vários arquivos de uma vez, e a conversão acontece no seu aparelho.' },
        {
          passos: [
            'Solte as imagens no conversor ou clique em Escolher arquivos.',
            'Em cada arquivo, escolha o formato de destino; com vários, use Converter todos para.',
            'Se quiser, ajuste a qualidade em Ajustes da conversão (para JPG, WebP e AVIF).',
            'Clique em Converter e baixe cada arquivo ou todos num ZIP.',
          ],
        },
        { ferramenta: 'converter', texto: 'Converte entre JPG, PNG, WebP e AVIF, e também de imagem para PDF.' },
        { p: 'O que acontece em cada conversão:' },
        {
          lista: [
            'De PNG, WebP ou AVIF com transparência para JPG: o fundo transparente vira branco.',
            'De qualquer formato para JPG, WebP ou AVIF: a imagem passa por compressão com perdas na qualidade escolhida. Nesses três formatos, as ferramentas do site salvam sempre com perdas, mesmo quando o original era PNG.',
            'De JPG para PNG: nada é perdido na conversão, mas também nada é recuperado. Útil quando um programa exige PNG ou quando você vai editar a imagem várias vezes.',
            'De WebP ou AVIF para JPG ou PNG: o caminho mais comum para abrir uma imagem baixada da web num programa que não reconhece esses formatos.',
          ],
        },
        { p: 'Se o que você quer é diminuir o peso, e não trocar de formato por compatibilidade, o [compressor de imagens](/image/compress) costuma ser mais direto. Ele recomprime JPG, WebP e AVIF na qualidade do nível escolhido, recomprime PNG sem perdas e também permite trocar o formato e limitar o lado maior da imagem, que é o que mais reduz o tamanho de fotos de celular. Ele aceita até 200 imagens por vez.' },
        { ferramenta: 'imagem/comprimir', texto: 'Para reduzir o peso de várias imagens de uma vez, mantendo ou trocando o formato.' },
        { p: 'Para salvar uma imagem que você está editando, o [editor de imagem](/image/editor) oferece PNG, JPG, WebP e AVIF na hora de baixar, com o controle de qualidade e uma estimativa do tamanho do arquivo em cada formato, o que ajuda a comparar antes de decidir.' },
      ],
    },
  ],
}
