/** Utility tool page content, in English (see ../README.md). */
export default {
  'utilitarios/qr-code': {
    palavraChave: 'qr code generator',
    intencoes: ['create a qr code for a link', 'wifi password qr code', 'whatsapp qr code', 'qr code that never expires', 'svg qr code for printing'],
    sobre: [
      'Create a QR code for a link, some text, a Wi-Fi password, a WhatsApp chat with a ready-made message, an email or a contact card. You choose the color of the modules and the background, the margin and the error correction level, and watch the code change as you fill it in.',
      'The QR code is generated in your browser and stores the content in the pattern itself: it doesn’t go through a URL shortener or a server, so it never expires and has no scan limit. Download it as PNG, from 512 to 4096 px, or as SVG to print at any size.',
    ],
    passos: [
      'Pick the type at the top: Link, Text, Wi-Fi, WhatsApp, Email or Contact.',
      'Fill in the fields. The QR code appears next to them.',
      'Under Appearance, adjust the colors, margin and error correction if you like.',
      'Click “Download” and choose PNG, with the size, or SVG.',
    ],
    formatos: { entrada: null, saida: ['PNG', 'SVG'] },
    perguntas: [
      {
        p: 'Does the QR code expire?',
        r: 'No. The content is stored in the code itself, without going through any middleman site. It works as long as the destination link exists, or forever in the case of Wi-Fi, text and contact cards.',
      },
      {
        p: 'How does the Wi-Fi QR code work?',
        r: 'Type the network name and password and choose the security type (WPA/WPA2/WPA3, WEP or open). When the code is scanned with the camera, the phone offers to join the network without typing the password.',
      },
      {
        p: 'Can I change the colors?',
        r: 'Yes, but keep dark modules on a light background with good contrast. If the two colors are too similar, the page warns you, because some phones can’t read it.',
      },
      {
        p: 'Which error correction level should I use?',
        r: 'Medium (15%) works for most cases. Use high or maximum if the code will be printed somewhere it may get dirty or creased; in exchange, the pattern gets denser.',
      },
    ],
    relacionadas: ['imagem/editor', 'imagem/redimensionar', 'pdf/editor', 'utilitarios/base64'],
  },

  'utilitarios/hash': {
    palavraChave: 'verify md5',
    intencoes: ['verify sha256 checksum of a file', 'md5 hash generator for text', 'check the integrity of a download', 'calculate sha-512', 'crc32 checksum of a file'],
    sobre: [
      'Calculate MD5, SHA-1, SHA-256, SHA-512 and CRC32 all at once for one or more files, or for text you type. The most common use is verifying a download: paste the hash published by the site and the page tells you whether the file is identical to the original or arrived corrupted, incomplete or altered.',
      'The file is read in 8 MB chunks, so disk images and videos of several GB work without running the browser out of memory. Everything is calculated on your device; nothing is uploaded.',
    ],
    passos: [
      'Choose “Files” and add one or more files, or choose “Text” and type.',
      'If you have the official hash, paste it into “Check against a hash (optional)”.',
      'Click “Calculate hashes”.',
      'Copy any value you need with the button next to each line. If you pasted a hash, see whether the notice says “The hash matches”.',
    ],
    formatos: { entrada: ['Any file', 'Text'], saida: ['MD5', 'SHA-1', 'SHA-256', 'SHA-512', 'CRC32'] },
    perguntas: [
      {
        p: 'Which algorithm should I use?',
        r: 'Use the one the site published; today the most common is SHA-256. MD5 and SHA-1 still detect corrupted files, but they are not safe against deliberate tampering. CRC32 is a quick check, common in archives.',
      },
      {
        p: 'Does the hash of a text change with accents and spaces?',
        r: 'Yes. Any difference changes the result, including a space or a line break at the end. The text is read as UTF-8, the standard on most systems.',
      },
      {
        p: 'Does it matter if I paste the hash in uppercase?',
        r: 'No. The check ignores uppercase and lowercase and any spaces at the ends.',
      },
    ],
    relacionadas: ['utilitarios/comparar', 'utilitarios/identificar', 'compactados/extrair', 'utilitarios/base64'],
  },

  'utilitarios/identificar': {
    palavraChave: 'real format of a file',
    intencoes: ['what type of file is this', 'open a file with no extension', 'file has the wrong extension', 'check the mime type of a file', 'is this file a disguised program'],
    sobre: [
      'The extension in the name can be wrong or missing; the first bytes of the file can’t. This tool reads that signature and shows the real format of a file, the correct extension and the MIME type, and warns you when the name doesn’t match the content, like a .jpg that is actually a PNG.',
      'It also shows the dimensions of images and videos, the duration and the audio and video codecs, the page count of PDFs and the modification date. If a file poses as a document or an image but is an executable program, you get an alert. The analysis happens on your device, without uploading.',
    ],
    passos: [
      'Click “Choose files” or drag one or more files onto the page.',
      'For each one, see the detected format, the real extension and the MIME type.',
      'Read the warnings: an extension that doesn’t match the content, or a disguised program.',
      'To see the bytes in hexadecimal, open “First bytes (signature)”.',
    ],
    formatos: { entrada: ['Any file'], saida: null },
    perguntas: [
      {
        p: 'How is the format found without the extension?',
        r: 'Almost every format starts with a fixed sequence of bytes, the signature: a PDF starts with %PDF, a PNG with the bytes 89 50 4E 47. The tool compares the start of the file with a list of these signatures.',
      },
      {
        p: 'What do I do when the extension is wrong?',
        r: 'Rename the file with the extension shown, for example from .jpg to .png, and it will open in the right program. The content doesn’t change, only the name.',
      },
      {
        p: 'Does the tool detect viruses?',
        r: 'No. It warns you when an executable program is hidden behind another extension, a common trick in scams, but it doesn’t do antivirus scanning.',
      },
      {
        p: 'Why does a CSV or JSON file show up only as “Text”?',
        r: 'Text formats have no byte signature. In those cases the tool recognizes that the content is text, and the extension decides the rest.',
      },
    ],
    relacionadas: ['converter', 'utilitarios/hash', 'utilitarios/comparar', 'utilitarios/texto', 'imagem/metadados'],
  },

  'utilitarios/comparar': {
    palavraChave: 'compare two files',
    intencoes: ['check if two files are identical', 'compare two texts and see the differences', 'online file diff checker', 'find duplicate files'],
    sobre: [
      'Choose one file in A and another in B to find out whether they are identical byte by byte, even with different names. The comparison uses the SHA-256 of both and works with any format: photos, videos, installers, backups.',
      'When they are text files (TXT, CSV, JSON, code, subtitles…), the page shows line by line what was added and what was removed. If they are binary files of the same size, it tells you how many bytes differ and where the first one is. The comparison happens on your device, without uploading.',
    ],
    passos: [
      'In “File A”, choose the first file; in “File B”, the second.',
      'Click “Compare”.',
      'Read the result: “The files are identical” or “The files are different”.',
      'For text, go through the list of differences: lines with + were added, and lines with − were removed.',
    ],
    formatos: { entrada: ['Any file'], saida: null },
    perguntas: [
      {
        p: 'Can files with different names be identical?',
        r: 'Yes. The name and date are not part of the comparison, only the content. Two copies of the same photo with different names come out as “identical”.',
      },
      {
        p: 'Can I see what changed between two Word documents?',
        r: 'Here, changed lines are shown only for plain text files. A DOCX is binary inside: you will know whether the two are the same, but not what changed. For PDFs, use Compare PDF, which shows the text that was added and removed.',
      },
      {
        p: 'Are the files uploaded to be compared?',
        r: 'No. Both are read in chunks on your device, which lets you compare large files without uploading anything.',
      },
    ],
    relacionadas: ['utilitarios/hash', 'pdf/comparar', 'utilitarios/texto', 'utilitarios/identificar'],
  },

  'utilitarios/calculadoras': {
    palavraChave: 'calculate download time',
    intencoes: ['convert mb to gb', 'how many mb in a gb', 'how long will it take to download a file', 'difference between gb and gib', 'calculate compression ratio'],
    sobre: [
      'In “Convert units”, type a value and instantly see the equivalent in bits, bytes, KB, MB, GB and TB and in the binary units KiB, MiB, GiB and TiB. It is the way to understand why a 1 TB drive shows up as about 931 GB in Windows.',
      'In “Download and compression”, enter the file size and your internet speed to calculate the download or upload time. Next to it, compare the size before and after compressing and see the reduction as a percentage, the ratio and the space saved.',
    ],
    passos: [
      'Choose “Convert units” or “Download and compression” at the top.',
      'To convert, type the value and choose the unit: the table shows all the others.',
      'For download time, fill in “File size” and “Internet speed”, each with its own unit.',
      'For compression, fill in “Before” and “After” and see the reduction and the ratio.',
    ],
    formatos: null,
    perguntas: [
      {
        p: 'Why does my 1 TB drive show up as 931 GB?',
        r: 'Manufacturers use decimal units: 1 TB is 10¹² bytes. Windows counts in binary, where 1 TiB is 2⁴⁰ bytes, but labels it “GB”. It is the same number of bytes, measured with a different ruler.',
      },
      {
        p: 'What is the difference between Mbps and MB/s?',
        r: 'Mbps (megabits per second) is how internet providers advertise speed; MB/s (megabytes per second) is what usually appears while downloading. A byte has 8 bits, so 100 Mbps gives at most 12.5 MB/s.',
      },
      {
        p: 'Is the calculated time exact?',
        r: 'It is the ideal time, at full speed the whole way. In practice, allow 10% to 30% more, because protocols and network fluctuations eat up part of the speed.',
      },
    ],
    relacionadas: ['compactados/compactar', 'video/comprimir', 'imagem/comprimir', 'pdf/comprimir', 'utilitarios/identificar'],
  },

  'utilitarios/texto': {
    palavraChave: 'open and create text files',
    intencoes: ['fix broken characters in a txt file', 'open a csv file without excel', 'format json', 'convert a text file to utf-8', 'create a txt file online'],
    sobre: [
      'Open TXT, CSV, JSON, LOG, XML, Markdown and code files with line numbers and search. If accented letters show up as “Ã©” or “�”, switch the encoding (UTF-8, Windows-1252, ISO-8859-1 or UTF-16) until the text looks right and use “Save as UTF-8” to save the fixed version. JSON can be shown formatted, with indentation.',
      'In “Write new”, you type or paste the content and choose the name, the type (.txt, .csv, .json, .md, .html, .srt and more), Windows or Linux line endings and, for a CSV that will be opened in Excel, UTF-8 with BOM. The file is read and created on your device.',
    ],
    passos: [
      'To read a file, stay on “Open file” and choose or drag the file.',
      'If the characters look wrong, change the “Encoding”; use “Search” to find a passage.',
      'Click “Save as UTF-8” to download the fixed version.',
      'To create a file, go to “Write new”, fill in the content, the name and the type, and click “Download file”.',
    ],
    formatos: { entrada: ['TXT', 'CSV', 'JSON', 'LOG', 'XML', 'MD', 'source code'], saida: ['TXT', 'CSV', 'JSON', 'MD', 'HTML', 'XML', 'LOG', 'INI', 'SRT'] },
    perguntas: [
      {
        p: 'Why do accented characters look wrong?',
        r: 'The file was saved in one encoding and is being read in another, usually Windows-1252 (ANSI) read as UTF-8. Automatic detection gets it right most of the time; if not, choose the encoding by hand and save as UTF-8.',
      },
      {
        p: 'How do I make a CSV open with the right characters in Excel?',
        r: 'In “Write new”, choose the .csv type and check “UTF-8 with BOM”. Without that mark at the start of the file, Excel often reads accented characters wrong.',
      },
      {
        p: 'Is there a size limit?',
        r: 'Up to 30 MB to open. Files with more than 20,000 lines open, but the screen shows only the first 20,000.',
      },
    ],
    relacionadas: ['documentos/texto', 'utilitarios/comparar', 'documentos/markdown', 'utilitarios/base64', 'utilitarios/identificar'],
  },

  'utilitarios/base64': {
    palavraChave: 'file to base64',
    intencoes: ['image to base64', 'base64 to image', 'generate a data uri', 'decode base64 to a file', 'base64 to pdf'],
    sobre: [
      'Turn an image, font, PDF or any file up to 20 MB into Base64 text, ready to paste: as a data URI, plain Base64, a CSS rule, an HTML img tag or a Markdown image. It is useful for embedding small icons in a page or sending a file through a system that only accepts text.',
      'In the other direction, paste Base64 or a data URI and download the file back. The type is detected from the bytes, and images show a preview before you download. Everything is done in the browser; the file and the text don’t leave your device.',
    ],
    passos: [
      'Choose “File → Base64” or “Base64 → File”.',
      'To encode, choose or drag the file and select the output: Data URI, Base64 only, CSS, HTML or Markdown.',
      'Click “Copy” or “Download as .txt”.',
      'To decode, paste the text into the field and click “Download file”.',
    ],
    formatos: { entrada: ['Any file up to 20 MB', 'Base64 text or data URI'], saida: ['Data URI', 'Base64', 'CSS', 'HTML', 'Markdown', 'Original file'] },
    perguntas: [
      {
        p: 'Why is the Base64 bigger than the file?',
        r: 'Base64 writes every 3 bytes as 4 text characters, so the result is about 33% bigger. For large images, a separate file usually loads better than an embedded one.',
      },
      {
        p: 'What is the difference between a data URI and plain Base64?',
        r: 'A data URI starts with the file type (for example, data:image/png;base64,) and can go straight into an HTML src or a CSS url(). “Base64 only” is the plain text, for APIs and systems that ask for the type separately.',
      },
      {
        p: 'Does it accept Base64 with - and _ (URL-safe)?',
        r: 'Yes. When decoding, the variant with - and _ is accepted, as are line breaks and spaces in the middle of the text.',
      },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/favicon', 'utilitarios/hash', 'utilitarios/identificar', 'utilitarios/qr-code'],
  },
}
