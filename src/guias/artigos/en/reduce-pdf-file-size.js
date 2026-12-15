export default {
  intro: [
    'In most large PDFs, the weight is in the images: scanned pages, phone photos inserted at full size, or pictures saved in a format that doesn’t compress well. Text takes up almost no space. That’s why reducing a PDF’s size almost always means shrinking the images inside it, and how much you can save depends on how they were stored.',
    'This guide shows where the size comes from, what the site’s compression does (and doesn’t do), and what to try when the file is still over an email or upload form limit.',
  ],
  secoes: [
    {
      titulo: 'Why a PDF gets so large',
      blocos: [
        {
          lista: [
            'Scanned pages. In a scanned PDF, each page is a full photo of the paper. Scanning in color and at high resolution when the document is just black-and-white text multiplies the size.',
            'Photos inserted without resizing. A phone photo is often 4000 px wide or more. Placed on a letter-size or A4 page, it looks small, but the file keeps every pixel.',
            'Images in a lossless format. Photos that go into the PDF as PNG (or get converted to PNG along the way) take up much more space than the same photo as JPEG.',
            'Embedded fonts. So the document looks the same on any computer, the PDF can carry its fonts inside it. Several full fonts, or fonts with lots of characters, can add up to a few megabytes.',
            'Data that doesn’t show on the page. Programs like Illustrator and Photoshop can store an editing copy inside the PDF; there are also attachments, embedded thumbnails and metadata.',
            'Pages combined from several files. When you merge PDFs, repeated resources (like the same font or the same logo) can end up in the file more than once.',
          ],
        },
        { p: 'A quick way to tell what’s taking up space: divide the file size by the number of pages. If each page is several hundred KB or more, there are large images in there. If the PDF has only a few pages, is just text and still weighs several MB, the likely suspects are fonts or hidden data.' },
      ],
    },
    {
      titulo: 'What the site’s compression does',
      blocos: [
        { p: '[Compress PDF](/pdf/compress) does two things. First, it recompresses photos stored as JPEG (color or grayscale), scaling down the ones that have more pixels than they need. Then it optimizes the file’s structure, reorganizing and recompressing its internal parts. Text, vector drawings and fonts are not changed, and the text stays selectable. Everything runs in your browser, with files up to 300 MB.' },
        {
          tabela: {
            colunas: ['Level', 'What it does to photos', 'When to use it'],
            linhas: [
              ['Lossless', 'Leaves photos alone; only optimizes the structure', 'When nothing about the appearance can change'],
              ['Light', 'Longest side up to 2400 px, high quality', 'Documents that may be zoomed in on or printed'],
              ['Recommended', 'Longest side up to 1600 px, medium quality', 'Email and messages; it’s the default level'],
              ['Strong', 'Longest side up to 1100 px, lower quality', 'When the limit is tight and on-screen reading is enough'],
              ['Custom', 'You set the resolution (72 to 300 DPI) and the quality (30% to 95%)', 'When you want to control the result'],
            ],
          },
        },
        { p: 'In Custom mode, the resolution is calculated from the size each photo appears at on the page: a small photo in a corner is scaled down more than a full-page photo. As a reference, 150 DPI looks good on screen and in regular printing, and 300 DPI is print-shop quality. Below 60% quality, photos may show blocky blur.' },
        { p: 'Custom also lets you remove things that don’t show on the page: private application data and embedded thumbnails (checked by default), metadata, JavaScript and automatic actions, and attachments. Removing scripts makes forms lose automatic calculations and validation, so only check that option if the PDF doesn’t rely on them.' },
        { ferramenta: 'pdf/comprimir', texto: 'Recompresses photos and optimizes the structure, keeping the text selectable.' },
        { h3: 'Why it sometimes barely gets smaller' },
        { p: 'Only color or grayscale JPEG photos are recompressed. These stay as they are: CMYK images (common in files prepared for professional printing), images stored in other formats (such as those that came from PNG files, and the special compression many black-and-white scans use) and fonts. A photo is also only replaced if the new version is at least a little smaller. If the final result isn’t smaller than the original, the tool tells you and keeps the file as it was.' },
        { dica: 'A password-protected PDF has to be unlocked first. And a digital signature stops being valid on any file that gets re-saved: compress first, then sign.' },
      ],
    },
    {
      titulo: 'If it’s still too large',
      blocos: [
        { p: 'When compression isn’t enough, there are three approaches, and you can combine them.' },
        { h3: 'Remove what doesn’t need to be there' },
        { p: 'Blank pages, repeated covers, attachments the recipient didn’t ask for: every page with images that leaves the file is weight saved. In [Organize Pages](/pdf/organize) you can delete, reorder and rotate pages before downloading.' },
        { ferramenta: 'pdf/organizar', texto: 'To delete unnecessary pages before sending.' },
        { h3: 'Split it into parts' },
        { p: 'If the file is going by email and the limit is per message, sending it in two or three parts usually works. With [Split PDF](/pdf/split) you can make one PDF per page, parts every N pages, or a single file with only the pages you pick. The same download dialog has a Reduce size option, with the Lossless, Light, Recommended and Strong levels, so you can split and compress in one go.' },
        { ferramenta: 'pdf/dividir', texto: 'To break the document into smaller parts, with compression in the same step.' },
        { h3: 'Rebuild the PDF with smaller images' },
        { p: 'If you’re the one putting the PDF together from photos or scans, the biggest savings come earlier: shrink the images first, then combine them. In [Compress Image](/image/compress), choose the JPG format and, under Reduce dimensions, a limit like 1920 px or 1280 px, which is enough to read a document on screen. Then combine the images into a PDF with the [converter](/convert), choosing PDF as the target and checking Combine images into a single PDF.' },
        { ferramenta: 'imagem/comprimir', texto: 'To shrink photos before turning them into a PDF.' },
        { p: 'The format matters here: in the converter, JPG and PNG images go into the PDF as they are, while WebP, AVIF and GIF are converted to PNG, which takes up more space for photos. For photos, converting to JPG first usually produces a much smaller PDF.' },
      ],
    },
    {
      titulo: 'Last resort: turn the pages into images',
      blocos: [
        { p: 'When the size comes from fonts, very complex drawings or images that compression can’t reach, one way out is to convert the pages to JPG in the converter, at a moderate resolution, and combine the images into a new PDF. The file size tends to become predictable, but there are real costs: the text is no longer selectable or searchable, links and form fields disappear, and zoomed-in reading gets worse. To get text search back, you can run the result through [OCR PDF](/pdf/ocr), which recognizes the letters and puts them back, invisible, behind each page.' },
        { p: 'So only use this approach for documents that will just be read, like a receipt or a scanned copy, and keep the original PDF.' },
      ],
    },
    {
      titulo: 'About attachment limits',
      blocos: [
        { p: 'Email services usually limit attachments to a few dozen MB per message, and the numbers vary between providers and change over time. Application forms, government portals and company systems often accept much less, sometimes just a few MB per file. Check the limit shown on the upload page itself.' },
        { p: 'Two details help avoid surprises. First, an email attachment takes up more space in the message than on your computer, because it’s encoded to travel as text; leave some margin below the limit. Second, if the file is still large even after compressing and splitting, sharing a link from a cloud storage service is usually more practical than pushing compression until the pages become unreadable.' },
      ],
    },
  ],
}
