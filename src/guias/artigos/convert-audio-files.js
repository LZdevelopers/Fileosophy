export default {
  intro: [
    'Converter um áudio muda o formato em que o som está guardado, mas a qualidade final nunca passa da qualidade do arquivo de origem. A resposta curta: MP3 quando o arquivo precisa tocar em qualquer lugar, M4A (AAC) quando você quer um arquivo menor com o mesmo som, WAV ou FLAC para editar e guardar, e OPUS para voz.',
    'Abaixo estão a diferença entre formatos com perda e sem perda, por que transformar MP3 em WAV não melhora nada, quanto bitrate escolher e como cortar, ajustar o volume e converter no navegador, sem enviar o arquivo para lugar nenhum.',
  ],
  secoes: [
    {
      titulo: 'Com perda e sem perda: a diferença que decide tudo',
      blocos: [
        { p: 'MP3, AAC (o som dentro do M4A), OGG Vorbis e OPUS são formatos com perda: para o arquivo ficar pequeno, o codificador descarta partes do som que o ouvido percebe pouco. Num bitrate razoável, a maioria das pessoas não nota a diferença numa escuta comum, mas o que foi descartado não volta.' },
        { p: 'FLAC é sem perda: comprime como um ZIP, e o som decodificado é idêntico ao original. WAV normalmente nem comprime: guarda as amostras do som como estão, por isso é grande.' },
        { p: 'Cada vez que um áudio é codificado num formato com perda, ele perde um pouco de novo. Converter de MP3 para M4A e depois de volta para MP3 soma duas perdas. Por isso, sempre que der, parta do arquivo mais próximo do original: a gravação em WAV, o FLAC ou o arquivo que veio da fonte.' },
        { h3: 'Por que MP3 para WAV não traz a qualidade de volta' },
        { p: 'Ao converter um MP3 para WAV, o conversor decodifica o MP3, com as perdas que ele já tem, e grava esse som sem compressão. O WAV sai com exatamente o mesmo som do MP3, só que muito maior: um MP3 de 128 kbps vira um WAV de 16 bits em 44,1 kHz e estéreo de cerca de 1.411 kbps, umas onze vezes o tamanho, sem nenhum ganho audível.' },
        { p: 'Faz sentido converter para WAV quando um programa só aceita WAV ou quando você vai editar o áudio em várias etapas e não quer acrescentar perdas no meio do caminho. Para ouvir, não há vantagem.' },
        { dica: 'Vale o mesmo para FLAC: um FLAC feito a partir de um MP3 é sem perda em relação ao MP3, não em relação à gravação original.' },
      ],
    },
    {
      titulo: 'Qual formato usar em cada situação',
      blocos: [
        {
          tabela: {
            colunas: ['Formato', 'Tipo', 'Quando usar', 'Cuidado'],
            linhas: [
              ['MP3', 'Com perda', 'Tocar em qualquer aparelho: som do carro, players antigos, enviar para qualquer pessoa', 'Maior que AAC e OPUS no mesmo nível de qualidade'],
              ['M4A (AAC)', 'Com perda', 'Ouvir no celular e no computador com arquivos menores; padrão nos aparelhos da Apple', 'Alguns aparelhos antigos não tocam'],
              ['AAC', 'Com perda', 'Quando um programa pede o arquivo .aac puro', 'Menos comum que o M4A, que tem o mesmo som'],
              ['WAV', 'Sem compressão', 'Editar, entregar para um programa ou estúdio que exige WAV', 'Arquivo grande'],
              ['FLAC', 'Sem perda', 'Guardar músicas e gravações com qualidade total, ocupando menos que o WAV', 'Nem todo player ou aparelho toca'],
              ['OGG (Vorbis)', 'Com perda', 'Sites, jogos e programas que usam formatos abertos', 'Suporte irregular em aparelhos e players de carro'],
              ['OPUS', 'Com perda', 'Voz, podcasts e mensagens; rende bem em bitrates baixos', 'Players antigos podem não abrir'],
            ],
          },
        },
        { p: 'Na dúvida, use MP3 para mandar para alguém e FLAC ou WAV para guardar o original. Se o seu celular e o seu computador tocam M4A, ele entrega o mesmo som que o MP3 com um arquivo menor. O OPUS é o formato das mensagens de voz do WhatsApp e se sai bem com fala mesmo em qualidade baixa.' },
        { p: 'Para áudio de vídeo, a escolha é a mesma: o conversor tira o som de um MP4, MOV ou MKV e salva em qualquer um desses formatos.' },
      ],
    },
    {
      titulo: 'Bitrate: quanto escolher',
      blocos: [
        { p: 'Nos formatos com perda, o bitrate é quantos kilobits por segundo o codificador pode usar. Mais bitrate significa menos som descartado e arquivo maior. O tamanho é fácil de estimar: bitrate vezes duração. Um minuto a 128 kbps ocupa perto de 1 MB; a 192 kbps, cerca de 1,4 MB; a 320 kbps, cerca de 2,4 MB.' },
        { p: 'No conversor, o ajuste “Qualidade do áudio” oferece:' },
        {
          lista: [
            '96 kbps: voz e podcast. A fala continua clara; música começa a perder brilho.',
            '128 kbps: bom para ouvir no dia a dia.',
            '192 kbps: o padrão, um bom equilíbrio para música.',
            '256 kbps: para quem quer margem de qualidade.',
            '320 kbps: o máximo do MP3. No OPUS, o máximo aplicado é 256 kbps.',
          ],
        },
        { p: 'Escolher um bitrate maior que o da origem não ajuda: um MP3 de 128 kbps convertido a 320 kbps fica maior, não melhor. Em geral, AAC e OPUS mantêm mais qualidade que o MP3 no mesmo bitrate, por isso dá para usar um valor um pouco menor neles.' },
        { p: 'WAV e FLAC não têm esse ajuste, porque não descartam nada. No conversor, o WAV sai em 16 bits, a resolução do CD. Se você precisa de 24 bits ou de outra taxa de amostragem, use a janela de baixar do editor de áudio, descrita mais abaixo.' },
      ],
    },
    {
      titulo: 'Como converter no navegador',
      blocos: [
        { p: 'O [conversor de arquivos](/convert) aceita MP3, WAV, M4A, AAC, FLAC, OGG, OPUS, WMA, AIFF e AMR, além de vídeos dos quais você quer só o som. O tipo real é reconhecido pelo conteúdo do arquivo, não só pela extensão, e a conversão acontece no seu aparelho.' },
        {
          passos: [
            'Clique em “Escolher arquivos”, arraste os áudios para a página ou cole com Ctrl+V.',
            'Ao lado de “para”, escolha o formato de saída. Com vários arquivos, use “Converter todos para”.',
            'Se quiser, abra “Ajustes da conversão” e mude a “Qualidade do áudio”.',
            'Clique em “Converter” e baixe cada resultado, ou todos em “Baixar tudo (.zip)”.',
          ],
        },
        { p: 'Dá para converter até 50 arquivos de uma vez. O limite de tamanho é a memória do aparelho: áudios de até cerca de 1 GB.' },
        { ferramenta: 'converter', texto: 'Converte entre MP3, M4A, AAC, WAV, FLAC, OGG e OPUS, e tira o som de vídeos.' },
      ],
    },
    {
      titulo: 'Cortar e ajustar o volume antes de salvar',
      blocos: [
        { p: 'Se o áudio precisa de corte ou de ajuste de volume, faça isso antes de escolher o formato final e exporte uma vez só, de preferência a partir do arquivo original. Assim o som passa por uma única codificação com perda, e não por várias.' },
        { h3: 'Cortar um trecho' },
        { p: 'Em [Cortar áudio](/audio/trim), arraste na forma de onda para selecionar o trecho, ou use as teclas I e O e os campos “Início” e “Fim” para o tempo exato. “Manter só” fica apenas com a seleção, “Apagar” tira o trecho e junta o resto, e “Silenciar” deixa o trecho mudo sem mudar a duração. Ao baixar, a opção “Só a seleção” gera um arquivo apenas com aquela parte.' },
        { ferramenta: 'audio/cortar', texto: 'Para tirar o começo, o fim ou um erro no meio de uma gravação.' },
        { h3: 'Ajustar o volume' },
        { p: 'Em [Aumentar volume](/audio/volume), o “Ganho do clipe” vai de −40 a +24 dB, e há fade in e fade out em segundos. Para acertar o nível geral, “Normalizar” leva o pico a um limite ou o volume percebido a um alvo em LUFS: −14 é comum em música no streaming, −16 em podcast e −23 em TV. Um limitador impede que o som estoure, mas um ganho exagerado tira a dinâmica; nesse caso, normalizar por LUFS costuma soar melhor.' },
        { ferramenta: 'audio/volume', texto: 'Para gravações baixas demais, fades e volume igual entre arquivos.' },
        { h3: 'Controle total na hora de baixar' },
        { p: 'As duas páginas acima abrem o [editor de áudio](/audio/editor), que também junta arquivos em faixas, aplica efeitos e limpa ruído. Na janela “Baixar”, você escolhe o formato e a qualidade, com o tamanho estimado de cada opção, se o arquivo sai em estéreo ou mono, a taxa de amostragem, a resolução de 16 ou 24 bits no WAV e no FLAC (ou 32 bits float no WAV) e se o volume final deve ser normalizado.' },
        { ferramenta: 'audio/editor', texto: 'Para editar e exportar com todos os ajustes de formato numa passada só.' },
        { dica: 'Para uma gravação de voz feita com um microfone só, salvar em mono deixa o arquivo menor sem diferença perceptível.' },
      ],
    },
  ],
}
