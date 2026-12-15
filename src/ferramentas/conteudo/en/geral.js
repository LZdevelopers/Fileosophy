/** Converter page content, in English (see ../README.md). */
export default {
  converter: {
    palavraChave: 'online file converter',
    intencoes: ['convert png to jpg', 'convert docx to pdf', 'convert mp4 to mp3', 'convert pdf to word', 'convert rar to zip'],
    sobre: [
      'This online file converter takes video, audio, images, PDFs, documents and archives on the same page. You drop the file, its real type is detected from the bytes (not just the extension) and only the formats it can become are shown: PNG to JPG or WEBP, MP4 to WEBM or MP3, WAV to MP3, PDF to Word or JPG, DOCX to PDF, RAR to ZIP.',
      'The conversion happens on your device and the file never leaves it. Video and audio use the browser’s own encoder or FFmpeg in WebAssembly; Office documents (DOCX, ODT, XLSX, PPTX) go through LibreOffice, which runs inside the page and is downloaded once, about 50 MB. You can convert up to 50 files at once, of different types.',
    ],
    passos: [
      'Click “Choose files”, drag the files onto the page or paste with Ctrl+V.',
      'For each file, open the selector next to “to” and choose the output format. With several files, use “Convert all to”.',
      'If you like, adjust quality, resolution or pages in “Conversion settings” and click “Convert”.',
      'Download each result with “Download” or all of them at once with “Download all (.zip)”.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WEBM', 'AVI', 'WMV', 'FLV', '3GP', 'MPG', 'TS', 'MP3', 'WAV', 'M4A', 'AAC', 'FLAC', 'OGG', 'OPUS', 'WMA', 'AIFF', 'AMR', 'JPG', 'PNG', 'WEBP', 'AVIF', 'GIF', 'BMP', 'SVG', 'ICO', 'PDF', 'DOCX', 'DOC', 'ODT', 'RTF', 'TXT', 'HTML', 'MD', 'XLSX', 'XLS', 'ODS', 'CSV', 'PPTX', 'PPT', 'ODP', 'ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'BZ2', 'XZ'],
      saida: ['MP4', 'WEBM', 'MOV', 'MKV', 'GIF', 'MP3', 'M4A', 'AAC', 'WAV', 'FLAC', 'OGG', 'OPUS', 'JPG', 'PNG', 'WEBP', 'AVIF', 'SVG', 'PDF', 'DOCX', 'DOC', 'ODT', 'RTF', 'TXT', 'HTML', 'XLSX', 'ODS', 'CSV', 'PPTX', 'ODP', 'ZIP', '7Z', 'TAR', 'TAR.GZ'],
    },
    perguntas: [
      {
        p: 'Are my files uploaded to a server?',
        r: 'No. Videos, audio, images, PDFs, documents and archives are converted on your own device and never leave it. For Office documents (DOCX, ODT, XLSX, PPTX…), only the program comes from the internet: LibreOffice (about 50 MB, the first time).',
      },
      {
        p: 'Which formats can I convert?',
        r: 'Video (MP4, MOV, MKV, WebM, AVI, to another video, GIF or audio), audio (MP3, WAV, M4A, FLAC, OGG, OPUS…), images (JPG, PNG, WebP, AVIF, SVG, GIF…, also to PDF), PDF (to Word, ODT, PowerPoint, Excel, image, SVG or text), documents (DOCX, ODT, RTF, TXT, Markdown, spreadsheets and presentations) and archives (ZIP, RAR, 7Z, TAR).',
      },
      {
        p: 'Does converting PDF to Word, PowerPoint or Excel look the same as the PDF?',
        r: 'It depends on the target. In PowerPoint, “Balanced” mode looks almost the same and keeps the text editable; “Visual fidelity” looks identical, but as images. In Word and ODT, text, images and simple tables stay editable, but drawings and columns are not recreated. In Excel, tables become rows and columns. Before converting, we show what may change.',
      },
      {
        p: 'Is there a size limit?',
        r: 'The limit is your device’s memory: videos up to about 2 GB, audio and archives up to 1 GB, PDFs up to 300 MB, documents up to 100 MB and images up to 60 MB.',
      },
      {
        p: 'Why doesn’t the format I want appear in the list?',
        r: 'The list shows only the conversions that work for that file: audio can’t become video, and a photo can’t become an MP3. When the extension is wrong, the content wins: a .jpg that is actually a PNG is treated as a PNG.',
      },
    ],
    relacionadas: ['imagem/comprimir', 'video/comprimir', 'pdf/unir', 'documentos/editor', 'compactados/extrair', 'utilitarios/identificar'],
  },
}
