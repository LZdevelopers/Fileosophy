export default {
  intro: [
    'Cada plataforma tem as suas preferências, e os números mudam com frequência: limites de duração e de tamanho que valiam no ano passado já não valem hoje. O que se mantém estável é o essencial: a proporção da tela, o formato MP4 e o cuidado de não mandar um arquivo mais longo ou mais pesado do que o destino aceita.',
    'Este guia explica essas escolhas e um caminho em quatro passos para deixar o vídeo pronto: cortar o que sobra, recortar e enquadrar, comprimir quando há limite de tamanho e converter quando o formato não é aceito. Tudo pode ser feito no navegador, sem enviar o vídeo.',
  ],
  secoes: [
    {
      titulo: 'Proporção: a escolha que muda o enquadramento',
      blocos: [
        { p: 'A proporção é a relação entre a largura e a altura da imagem. É ela que decide se o vídeo ocupa a tela inteira do celular ou aparece com faixas em volta. As mais usadas:' },
        {
          tabela: {
            colunas: ['Proporção', 'Exemplo em pixels', 'Onde costuma ser usada'],
            linhas: [
              ['9:16 (vertical)', '1080 × 1920', 'Reels, TikTok, Shorts, stories e status do WhatsApp'],
              ['4:5 (quase vertical)', '1080 × 1350', 'Feed do Instagram, ocupando mais tela que o quadrado'],
              ['1:1 (quadrado)', '1080 × 1080', 'Feeds em geral; funciona razoavelmente em quase todo lugar'],
              ['16:9 (horizontal)', '1920 × 1080', 'YouTube tradicional, TV e computador'],
            ],
          },
        },
        { p: 'As plataformas aceitam outras proporções, mas aí elas mesmas decidem o que fazer: põem faixas pretas, desfocam as bordas ou cortam a imagem. Decidir o enquadramento antes evita que um rosto ou um texto fique de fora.' },
        { p: 'Nos formatos verticais, o aplicativo desenha botões, legenda e nome de usuário por cima do vídeo, principalmente na parte de baixo e na lateral direita. Deixe textos, logos e rostos longe dessas bordas.' },
        { p: 'Sobre a resolução: 1080 pixels no lado menor é o padrão mais comum e atende bem a todas essas plataformas. Mandar em resolução maior não garante um resultado melhor, porque a plataforma recomprime o vídeo depois do envio.' },
      ],
    },
    {
      titulo: 'Duração, tamanho e formato',
      blocos: [
        { p: 'Os formatos de vídeo curto têm um teto de duração, e esse teto já foi alterado várias vezes pelas próprias plataformas. O status do WhatsApp também tem limite, e vídeos longos podem ser cortados ou recusados. Como esses números mudam, confira no aplicativo na hora de publicar, em vez de confiar num valor decorado.' },
        { p: 'Com o tamanho do arquivo, a lógica é parecida. Redes sociais costumam aceitar arquivos grandes e recomprimem tudo do lado delas. Os limites apertados aparecem em mensagens, anexos de e-mail e formulários de envio, e é aí que a compressão faz diferença.' },
        { h3: 'Por que MP4' },
        { p: 'Um MP4 com vídeo em H.264 e som em AAC abre em praticamente qualquer celular, computador e rede social. Outros formatos dão mais trabalho: o MOV do iPhone costuma vir em HEVC (H.265), que alguns programas e computadores não abrem; MKV, AVI e WMV muitas vezes são recusados no envio; o WebM funciona bem na web, mas nem sempre nos aplicativos. Na dúvida, entregue em MP4.' },
        { p: 'A taxa de quadros também pesa. 30 quadros por segundo é o padrão e serve para a maior parte dos vídeos. 60 deixa o movimento mais suave, útil em jogos e esportes, mas aumenta o arquivo e o tempo de exportação.' },
      ],
    },
    {
      titulo: 'Passo 1: cortar o que sobra',
      blocos: [
        { p: 'Comece pelo corte. Um vídeo mais curto prende mais a atenção, cabe com mais folga nos limites de duração e gera um arquivo menor em todos os passos seguintes.' },
        { p: 'Em [Cortar vídeo](/video/trim), leve o cursor da linha do tempo até o ponto do corte e use “Cortar antes” (Q) para tirar o começo ou “Cortar depois” (W) para tirar o fim. Para tirar um trecho do meio, divida o clipe com “Dividir” (S) no início e no fim dele, selecione o pedaço e use “Excluir clipe”. Para cortar no segundo exato, digite os tempos em “Do arquivo, de” e “Até”. Um fade in ou fade out curto suaviza o começo e o fim.' },
        { ferramenta: 'video/cortar', texto: 'Para tirar o começo, o fim ou trechos do meio do vídeo.' },
      ],
    },
    {
      titulo: 'Passo 2: recortar e enquadrar',
      blocos: [
        { p: 'Aqui há duas coisas diferentes, e vale não confundir. Recortar tira uma parte da imagem: bordas, tarjas pretas ou um logo no canto. Mudar o formato da tela define a proporção do vídeo final, por exemplo para transformar um vídeo deitado em vertical.' },
        {
          lista: [
            'Para recortar: em [Recortar vídeo](/video/crop), escolha a proporção do recorte (Livre, 16:9, 9:16, 1:1, 4:5 ou 4:3), ajuste o retângulo sobre o vídeo e clique em “Aplicar”. Sem o “Aplicar”, o recorte é descartado.',
            'Para mudar o formato da tela: em Mídia → Projeto, escolha 9:16, 16:9, 1:1, 4:5 ou outro. Depois, em Transformar → Posição, use “Preencher” para cobrir a tela inteira ou “Encaixar” com o fundo “Desfocado” para mostrar o vídeo inteiro.',
          ],
        },
        { p: 'Ao levar um vídeo horizontal para 9:16 com “Preencher”, só cerca de um terço da largura original continua visível. Arraste o enquadramento para o que importa na cena. Se a ação ocupa a tela toda, o fundo desfocado costuma ser a escolha mais segura.' },
        { p: 'Recortar sempre custa resolução, porque a parte que fica tem menos pixels que o quadro inteiro. Exportar numa resolução maior deixa o arquivo maior, mas não recupera detalhe.' },
        { p: 'As páginas de cortar e de recortar abrem o mesmo [editor de vídeo](/video/editor). Faça as duas coisas no mesmo projeto e clique em “Exportar” uma vez só, escolhendo MP4. Para exportar, o navegador precisa conseguir codificar vídeo; se o seu não conseguir, o editor avisa antes.' },
        { ferramenta: 'video/recortar', texto: 'Para tirar bordas e enquadrar o vídeo numa proporção fixa.' },
      ],
    },
    {
      titulo: 'Passos 3 e 4: comprimir e converter',
      blocos: [
        { h3: 'Comprimir quando há limite de tamanho' },
        { p: 'Em [Comprimir vídeo](/video/compress), escolha um nível ou o tamanho final. “Leve” mantém até 1080p com qualidade alta, “Recomendada” vai até 720p e “Forte” vai até 480p, gerando o menor arquivo. Com “Tamanho final”, você digita o limite em MB e a qualidade é calculada pela duração do vídeo; se ele for longo demais para caber, a página avisa, e aí é preciso cortar mais ou aceitar um limite maior. O resultado sai em MP4 com H.264, e, se ficar maior que o original, o original é mantido.' },
        { p: 'Para redes que recomprimem o vídeo, comprimir forte antes do envio costuma piorar o resultado: o vídeo perde qualidade duas vezes. Guarde a compressão para quando existe um limite de fato, como numa mensagem, num e-mail ou num formulário.' },
        { ferramenta: 'video/comprimir', texto: 'Para fazer o vídeo caber num limite de tamanho em MB.' },
        { h3: 'Converter quando o formato não é aceito' },
        { p: 'Se o vídeo já está bom, mas a plataforma ou o aplicativo recusa o arquivo, o [conversor](/convert) transforma MOV, MKV, AVI, WMV, WebM e outros em MP4, dando preferência ao H.264. Nos ajustes da conversão, “Qualidade” vai de Menor a Máxima, e “Resolução” pode manter a original ou reduzir para 1080p, 720p, 480p ou 360p. O vídeo nunca é aumentado: se já for menor, fica como está. Vídeos de até cerca de 2 GB são aceitos.' },
        { ferramenta: 'converter', texto: 'Para transformar MOV, MKV, AVI e outros em MP4.' },
        { dica: 'Cada nova codificação custa um pouco de qualidade. Se você exportou do editor em MP4 e o arquivo já cabe no limite, não precisa converter nem comprimir de novo.' },
      ],
    },
    {
      titulo: 'Antes de publicar',
      blocos: [
        {
          lista: [
            'A proporção combina com o lugar onde o vídeo vai aparecer?',
            'Textos e rostos estão longe das bordas que o aplicativo cobre?',
            'A duração está dentro do limite atual da plataforma?',
            'O arquivo é MP4 e cabe no limite de tamanho do destino, se houver um?',
            'Você assistiu ao arquivo final, com som, do começo ao fim?',
          ],
        },
        { p: 'Guarde também uma cópia do vídeo na melhor qualidade que você tem. Se a plataforma mudar as regras ou você precisar publicar em outro lugar, é dela que vale partir, e não de uma versão já comprimida.' },
      ],
    },
  ],
}
