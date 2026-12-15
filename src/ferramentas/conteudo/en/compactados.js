/** Archive tool page content, in English (see ../README.md). */
export default {
  'compactados/compactar': {
    palavraChave: 'zip files',
    intencoes: ['create a zip file online', 'zip a folder', 'password protect a zip file', 'compress files to 7z', 'combine several files to send'],
    sobre: [
      'Bundle loose files or entire folders into a single ZIP, 7Z, TAR.GZ or TAR, keeping the folder structure. ZIP opens on any computer and phone; 7Z compresses more but needs 7-Zip or a similar program; TAR.GZ is the usual choice on Linux and servers. For ZIP and 7Z you can add a password, with AES-256 encryption.',
      'Compression uses 7-Zip compiled to WebAssembly and happens on your device: no file is uploaded. You can add up to 5,000 files at a time, each up to 1 GB and 1.5 GB in total.',
    ],
    passos: [
      'Click “Choose files” or “Choose folder”, or drag everything onto the page.',
      'Pick the format (ZIP, 7Z, TAR.GZ or TAR) and the compression level.',
      'If you like, type a password and the name of the final file.',
      'Click “Compress” and download the result.',
    ],
    formatos: { entrada: ['Any file type', 'entire folders'], saida: ['ZIP', '7Z', 'TAR.GZ', 'TAR'] },
    perguntas: [
      {
        p: 'Can I create a RAR file?',
        r: 'No. RAR is proprietary: only WinRAR can create it. Use ZIP (opens everywhere) or 7Z (higher compression).',
      },
      {
        p: 'Does the password hide the file names?',
        r: 'With 7Z, yes: without the password, not even the file list shows up. With ZIP, the content is encrypted but the names remain visible. Some older programs, like the Windows built-in zip tool, can’t open AES-encrypted ZIPs; in that case, use 7-Zip.',
      },
      {
        p: 'Why did the size barely shrink?',
        r: 'Photos, videos, music and PDFs are already compressed, so zipping them changes their size very little. Text, spreadsheets and programs usually shrink a lot. To reduce media, use the compress video, image or PDF tools.',
      },
      {
        p: 'Which compression level should I choose?',
        r: 'The level goes from 0, which only stores the files, to 9, the maximum. The default, 5, balances time and size; higher levels take longer and gain little on files that are already compressed.',
      },
    ],
    relacionadas: ['compactados/extrair', 'imagem/comprimir', 'video/comprimir', 'pdf/comprimir', 'utilitarios/hash'],
  },

  'compactados/extrair': {
    palavraChave: 'extract zip',
    intencoes: ['open a rar file without winrar', 'unzip files online', 'open a password protected zip', 'extract 7z on my phone', 'convert rar to zip'],
    sobre: [
      'Open a ZIP, RAR, 7Z, TAR, GZ, BZ2, XZ, ISO or other archive and see what’s inside before extracting: names, folders and sizes. You can download a single file, a few selected ones or everything at once, without installing WinRAR or 7-Zip. Password-protected archives open too, as long as you have the password.',
      'Extraction uses 7-Zip in WebAssembly, on your device; the archive is not uploaded. Before extracting, the file is checked: archives that expand to an absurd size (“zip bombs”) are blocked, and paths that would try to escape the extraction folder are fixed.',
    ],
    passos: [
      'Click “Choose file” or drag the archive onto the page.',
      'If it has a password, type it and click “Open”.',
      'Select the files you want. With many items, use the “Filter” field to find them by name.',
      'Click “Download selected file” or, with several selected, “Download selected (.zip)”, which shows how many there are.',
    ],
    formatos: { entrada: ['ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'TGZ', 'BZ2', 'XZ', 'ISO', 'CAB', 'JAR', 'APK', 'EPUB'], saida: ['Original files', 'ZIP (several at once)'] },
    perguntas: [
      {
        p: 'Why are multiple files downloaded as a ZIP?',
        r: 'The browser can’t create folders on your computer. So when you extract more than one file, they come bundled in a ZIP, which opens on any system without installing anything. A single file is downloaded directly.',
      },
      {
        p: 'Can I turn a RAR into a ZIP?',
        r: 'Yes. Select everything and download: the result is already a ZIP with the contents of the RAR. Convert Files also converts archives to ZIP, 7Z, TAR and TAR.GZ.',
      },
      {
        p: 'What is the maximum size?',
        r: 'The archive can be up to 1 GB and, extracted, up to 2 GB, with at most 20,000 files. Beyond that the browser usually runs out of memory.',
      },
    ],
    relacionadas: ['compactados/compactar', 'converter', 'utilitarios/identificar', 'utilitarios/hash', 'documentos/visualizar'],
  },
}
