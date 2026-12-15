/** Conteúdo da página do conversor (ver README.md nesta pasta). */
export default {
  converter: {
    palavraChave: 'conversor de arquivos online',
    intencoes: ['converter png para jpg', 'converter docx para pdf', 'converter mp4 para mp3', 'converter pdf para word', 'converter rar para zip'],
    sobre: [
      'Este conversor de arquivos online recebe vídeo, áudio, imagem, PDF, documento e arquivo compactado na mesma página. Você solta o arquivo, o tipo real é reconhecido pelos bytes (não só pela extensão) e aparecem apenas os formatos para os quais ele pode virar: PNG para JPG ou WEBP, MP4 para WEBM ou MP3, WAV para MP3, PDF para Word ou JPG, DOCX para PDF, RAR para ZIP.',
      'A conversão acontece no seu aparelho e o arquivo não sai dele. Vídeo e áudio usam o codificador do próprio navegador ou o FFmpeg em WebAssembly; documentos do Office (DOCX, ODT, XLSX, PPTX) passam pelo LibreOffice, que roda dentro da página e é baixado uma vez, cerca de 50 MB. Dá para converter até 50 arquivos de uma vez, de tipos diferentes.',
    ],
    passos: [
      'Clique em “Escolher arquivos”, arraste os arquivos para a página ou cole com Ctrl+V.',
      'Em cada arquivo, abra o seletor ao lado de “para” e escolha o formato de saída. Com vários arquivos, use “Converter todos para”.',
      'Se quiser, ajuste qualidade, resolução ou páginas em “Ajustes da conversão” e clique em “Converter”.',
      'Baixe cada resultado em “Baixar” ou todos juntos em “Baixar tudo (.zip)”.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WEBM', 'AVI', 'WMV', 'FLV', '3GP', 'MPG', 'TS', 'MP3', 'WAV', 'M4A', 'AAC', 'FLAC', 'OGG', 'OPUS', 'WMA', 'AIFF', 'AMR', 'JPG', 'PNG', 'WEBP', 'AVIF', 'GIF', 'BMP', 'SVG', 'ICO', 'PDF', 'DOCX', 'DOC', 'ODT', 'RTF', 'TXT', 'HTML', 'MD', 'XLSX', 'XLS', 'ODS', 'CSV', 'PPTX', 'PPT', 'ODP', 'ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'BZ2', 'XZ'],
      saida: ['MP4', 'WEBM', 'MOV', 'MKV', 'GIF', 'MP3', 'M4A', 'AAC', 'WAV', 'FLAC', 'OGG', 'OPUS', 'JPG', 'PNG', 'WEBP', 'AVIF', 'SVG', 'PDF', 'DOCX', 'DOC', 'ODT', 'RTF', 'TXT', 'HTML', 'XLSX', 'ODS', 'CSV', 'PPTX', 'ODP', 'ZIP', '7Z', 'TAR', 'TAR.GZ'],
    },
    perguntas: [
      {
        p: 'Meus arquivos são enviados para algum servidor?',
        r: 'Não. Vídeos, áudios, imagens, PDFs, documentos e compactados são convertidos no seu próprio aparelho e não saem dele. Para documentos do Office (DOCX, ODT, XLSX, PPTX…), da internet vem só o programa, o LibreOffice (cerca de 50 MB, na primeira vez).',
      },
      {
        p: 'Quais formatos posso converter?',
        r: 'Vídeo (MP4, MOV, MKV, WebM, AVI, para outro vídeo, GIF ou áudio), áudio (MP3, WAV, M4A, FLAC, OGG, OPUS…), imagem (JPG, PNG, WebP, AVIF, SVG, GIF…, também para PDF), PDF (para Word, ODT, PowerPoint, Excel, imagem, SVG ou texto), documentos (DOCX, ODT, RTF, TXT, Markdown, planilhas e apresentações) e compactados (ZIP, RAR, 7Z, TAR).',
      },
      {
        p: 'Converter PDF em Word, PowerPoint ou Excel fica igual ao PDF?',
        r: 'Depende do destino. No PowerPoint, o modo “Equilibrado” fica quase igual e deixa o texto editável; “Fidelidade visual” fica idêntico, mas como imagem. No Word e no ODT, texto, imagens e tabelas simples ficam editáveis, mas desenhos e colunas não são recriados. No Excel, as tabelas viram linhas e colunas. Antes de converter, mostramos o que pode mudar.',
      },
      {
        p: 'Tem limite de tamanho?',
        r: 'O limite é a memória do aparelho: vídeos até cerca de 2 GB, áudios e compactados até 1 GB, PDFs até 300 MB, documentos até 100 MB e imagens até 60 MB.',
      },
      {
        p: 'Por que o formato que eu quero não aparece na lista?',
        r: 'A lista mostra só as conversões que funcionam para aquele arquivo: um áudio não vira vídeo, e uma foto não vira MP3. Quando a extensão está errada, vale o conteúdo: um .jpg que na verdade é PNG é tratado como PNG.',
      },
    ],
    relacionadas: ['imagem/comprimir', 'video/comprimir', 'pdf/unir', 'documentos/editor', 'compactados/extrair', 'utilitarios/identificar'],
  },
}
