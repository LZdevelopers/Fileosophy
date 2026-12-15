/** Contenido de la página del convertidor, en español (ver ../README.md). */
export default {
  converter: {
    palavraChave: 'convertidor de archivos',
    intencoes: ['convertir png a jpg', 'convertir docx a pdf', 'convertir mp4 a mp3', 'convertir pdf a word', 'convertir rar a zip'],
    sobre: [
      'Este convertidor de archivos en línea recibe video, audio, imágenes, PDF, documentos y archivos comprimidos en la misma página. Sueltas el archivo, su tipo real se reconoce por los bytes (no solo por la extensión) y aparecen solo los formatos a los que se puede convertir: PNG a JPG o WEBP, MP4 a WEBM o MP3, WAV a MP3, PDF a Word o JPG, DOCX a PDF, RAR a ZIP.',
      'La conversión ocurre en tu dispositivo y el archivo no sale de él. Video y audio usan el codificador del propio navegador o FFmpeg en WebAssembly; los documentos de Office (DOCX, ODT, XLSX, PPTX) pasan por LibreOffice, que funciona dentro de la página y se descarga una vez, unos 50 MB. Puedes convertir hasta 50 archivos a la vez, de tipos distintos.',
    ],
    passos: [
      'Haz clic en “Elegir archivos”, arrastra los archivos a la página o pégalos con Ctrl+V.',
      'En cada archivo, abre el selector junto a “a” y elige el formato de salida. Con varios archivos, usa “Convertir todos a”.',
      'Si quieres, ajusta calidad, resolución o páginas en “Ajustes de conversión” y haz clic en “Convertir”.',
      'Descarga cada resultado en “Descargar” o todos juntos en “Descargar todo (.zip)”.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WEBM', 'AVI', 'WMV', 'FLV', '3GP', 'MPG', 'TS', 'MP3', 'WAV', 'M4A', 'AAC', 'FLAC', 'OGG', 'OPUS', 'WMA', 'AIFF', 'AMR', 'JPG', 'PNG', 'WEBP', 'AVIF', 'GIF', 'BMP', 'SVG', 'ICO', 'PDF', 'DOCX', 'DOC', 'ODT', 'RTF', 'TXT', 'HTML', 'MD', 'XLSX', 'XLS', 'ODS', 'CSV', 'PPTX', 'PPT', 'ODP', 'ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'BZ2', 'XZ'],
      saida: ['MP4', 'WEBM', 'MOV', 'MKV', 'GIF', 'MP3', 'M4A', 'AAC', 'WAV', 'FLAC', 'OGG', 'OPUS', 'JPG', 'PNG', 'WEBP', 'AVIF', 'SVG', 'PDF', 'DOCX', 'DOC', 'ODT', 'RTF', 'TXT', 'HTML', 'XLSX', 'ODS', 'CSV', 'PPTX', 'ODP', 'ZIP', '7Z', 'TAR', 'TAR.GZ'],
    },
    perguntas: [
      {
        p: '¿Mis archivos se suben a algún servidor?',
        r: 'No. Videos, audios, imágenes, PDF, documentos y comprimidos se convierten en tu propio dispositivo y no salen de él. Para documentos de Office (DOCX, ODT, XLSX, PPTX…), de internet solo llega el programa, LibreOffice (unos 50 MB, la primera vez).',
      },
      {
        p: '¿Qué formatos puedo convertir?',
        r: 'Video (MP4, MOV, MKV, WebM, AVI, a otro video, GIF o audio), audio (MP3, WAV, M4A, FLAC, OGG, OPUS…), imágenes (JPG, PNG, WebP, AVIF, SVG, GIF…, también a PDF), PDF (a Word, ODT, PowerPoint, Excel, imagen, SVG o texto), documentos (DOCX, ODT, RTF, TXT, Markdown, hojas de cálculo y presentaciones) y comprimidos (ZIP, RAR, 7Z, TAR).',
      },
      {
        p: '¿Al convertir un PDF a Word, PowerPoint o Excel queda igual que el PDF?',
        r: 'Depende del destino. En PowerPoint, el modo “Equilibrado” queda casi igual y deja el texto editable; “Fidelidad visual” queda idéntico, pero como imagen. En Word y ODT, el texto, las imágenes y las tablas simples quedan editables, pero los dibujos y las columnas no se recrean. En Excel, las tablas se convierten en filas y columnas. Antes de convertir, te mostramos lo que puede cambiar.',
      },
      {
        p: '¿Hay un límite de tamaño?',
        r: 'El límite es la memoria del dispositivo: videos hasta unos 2 GB, audios y comprimidos hasta 1 GB, PDF hasta 300 MB, documentos hasta 100 MB e imágenes hasta 60 MB.',
      },
      {
        p: '¿Por qué no aparece en la lista el formato que quiero?',
        r: 'La lista muestra solo las conversiones que funcionan para ese archivo: un audio no se convierte en video, ni una foto en MP3. Cuando la extensión está mal, manda el contenido: un .jpg que en realidad es PNG se trata como PNG.',
      },
    ],
    relacionadas: ['imagem/comprimir', 'video/comprimir', 'pdf/unir', 'documentos/editor', 'compactados/extrair', 'utilitarios/identificar'],
  },
}
