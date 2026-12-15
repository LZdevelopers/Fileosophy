/**
 * PDF tool pages, in English (see ../README.md, "Outras línguas").
 * Same tools and structure as ../pdf.js.
 */
export default {
  'pdf/editor': {
    palavraChave: 'pdf editor',
    intencoes: ['edit pdf text online', 'edit a pdf without installing software', 'fix a typo in a pdf', 'replace an image in a pdf', 'write on a pdf'],
    sobre: [
      'The PDF Editor shows the document like a PDF reader and lets you change it: fix the text already in the file, move, replace and crop images, write new text, draw shapes, highlight passages, leave comments and add stamps or your signature. When you edit text in the PDF, the old text is removed from the file and the new one goes in the same spot, with no white box on top.',
      'On the same screen you can organize pages, merge other PDFs, add page numbers and a watermark, fill out forms and run OCR on scanned pages. Everything runs in your browser: the file never leaves your device, and the project stays saved in this browser until you download the finished PDF.',
    ],
    passos: [
      'Click “Choose PDF” and open one or more files (up to 300 MB each).',
      'Pick a tool in the left bar: Text, Images, Shapes, Annotate, Stamps, Sign, Pages, Fields, OCR or Info.',
      'Click what you want to change on the page and adjust it in the right panel. Ctrl+Z undoes.',
      'Click “Download”, choose the pages and whether to reduce the size or add a password, and download the PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Can I edit the text that is already in the PDF?', r: 'Yes, with the Text tool: the old text is removed from the file and the new one goes in the same spot, with a font of matching metrics (or the closest one when the original can’t be reused; the panel tells you). Rotated text, text inside groups or text with fonts that lack metrics shows as locked, with the reason.' },
      { p: 'Is this a digital signature with a certificate?', r: 'No. In the editor, it’s an image of your signature on the document, like signing on paper. To sign with your A1 digital certificate (ICP-Brasil, .pfx), use the Digital Signature tool.' },
      { p: 'If I close the page, will I lose my work?', r: 'No. The project (the PDFs and everything you did) is saved only in this browser and comes back when you open the editor again.' },
      { p: 'Can the editor open a password-protected PDF?', r: 'Only after the password is removed. Use “Remove password” in the PDF Password tool, with the password you have, and open the unlocked file in the editor. When downloading, you can add a new password.' },
      { p: 'Can I convert the PDF to Word?', r: 'The editor always saves as PDF. To move the content to Word (DOCX), ODT, PowerPoint, Excel or images, use Convert Files.' },
    ],
    relacionadas: ['pdf/comprimir', 'pdf/assinatura-digital', 'converter', 'pdf/senha', 'documentos/editor'],
  },

  'pdf/unir': {
    palavraChave: 'merge pdf',
    intencoes: ['combine pdf files', 'join pdfs into one', 'merge multiple pdfs into one file', 'combine pdfs online free'],
    sobre: [
      'This page opens the PDF Editor on page organization, so you can merge several PDFs into a single file. The pages of every file appear as thumbnails in one column, and you drag them into the right order. Before downloading, you can rotate sideways pages, remove the ones you don’t need and insert blank pages.',
      'The PDFs are read and merged in your browser: no file leaves your device. If you need them, the editor’s other tools (text, page numbers, watermark, signature) are still at hand in the same project.',
    ],
    passos: [
      'Click “Choose PDF” and select all the files at once.',
      'To add another one later, use “Pages from another PDF at the end” in the Pages panel.',
      'Drag the thumbnails to set the order; rotate or delete what you need.',
      'Click “Download”, leave “One PDF” under “How to save” and download the merged file.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Are the files added in the order I chose them?', r: 'They are added one after another, but the final order is the order of the thumbnails. Drag pages wherever you want; Ctrl+click selects several to move or delete together.' },
      { p: 'Can I merge only some pages from each PDF?', r: 'Yes. Open them all, delete the pages you don’t want and download. Another way: under “Download”, choose “Type” and enter the pages, like 1-3, 7, 10-.' },
      { p: 'Do form fields still work?', r: 'Yes. The fields from the merged PDFs go into the final file and can still be filled in.' },
      { p: 'What if one of the PDFs has a digital signature?', r: 'A certificate signature is valid for the exact file that was signed. Merging creates a new file, so the signature is no longer valid. Merge first and sign the result with the Digital Signature tool.' },
    ],
    relacionadas: ['pdf/organizar', 'pdf/dividir', 'pdf/numerar', 'pdf/comprimir', 'compactados/compactar'],
  },

  'pdf/dividir': {
    palavraChave: 'split pdf',
    intencoes: ['separate pdf pages', 'extract pages from a pdf', 'split pdf into single pages', 'break a large pdf into parts'],
    sobre: [
      'This page opens the PDF Editor with the split option already selected in the download window. You can create one PDF per page, parts with the same number of pages (every 2, 5, 10…) or a single file with only the pages you pick, by selecting thumbnails or typing page numbers.',
      'Splitting happens in your browser, without uploading the PDF anywhere. Each part comes out as its own file, and you can download them one by one or all in a ZIP. If you want, you can still rotate, delete or edit pages in the same editor before splitting.',
    ],
    passos: [
      'Click “Choose PDF” and open the file.',
      'Click “Download” and, under “How to save”, choose “One PDF per page” or “Every N pages”.',
      'Under “Which pages”, leave “All” or use “Selected” and “Type” to split off only part of it.',
      'Click “Download” and save the files, one by one or in a ZIP.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF', 'ZIP'] },
    perguntas: [
      { p: 'How do I pull just a few pages into a new file?', r: 'Select the pages in the thumbnails (Ctrl+click) and use “Extract” in the Pages panel, or, under “Download”, choose “Type” and enter something like 1-3, 5, 8-. With “One PDF” under “How to save”, they come out together in a single file.' },
      { p: 'What does “8-” mean in the pages field?', r: 'From page 8 to the end. Pages come out in the order you type them, so “5, 1-4” puts page 5 first.' },
      { p: 'How are the split files named?', r: 'With “One PDF per page”, each file gets the document name and the page number. With “Every N pages”, the name ends in “part-1”, “part-2” and so on.' },
      { p: 'Does the original PDF change?', r: 'No. The file you opened stays as it was; the parts are new files.' },
    ],
    relacionadas: ['pdf/unir', 'pdf/organizar', 'pdf/extrair-imagens', 'pdf/comprimir', 'compactados/extrair'],
  },

  'pdf/organizar': {
    palavraChave: 'organize pdf pages',
    intencoes: ['reorder pdf pages', 'rotate a pdf page', 'delete pages from a pdf', 'insert a blank page in a pdf', 'replace a page in a pdf'],
    sobre: [
      'This page opens the PDF Editor on the Pages panel, so you can tidy up the document: drag thumbnails to change the order, rotate pages that came in sideways or upside down, duplicate, delete and replace pages with ones from another PDF. You can also insert blank pages, or the pages of another file, in the middle of the document.',
      'Everything happens in your browser and the file never leaves your device. Every change can be undone with Ctrl+Z, and the editor’s other tools are at hand to fix text, add page numbers or sign before downloading.',
    ],
    passos: [
      'Click “Choose PDF” and open the file.',
      'Drag the thumbnails to reorder; Ctrl+click selects several pages.',
      'With pages selected, use “90° left”, “90° right”, “Duplicate”, “Replace” or “Delete”; under “Insert”, add a “Blank page” or pages from another PDF.',
      'Click “Download” to save the organized PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Does rotating a page skew or cut off the content?', r: 'No. The whole page rotates in 90-degree steps, with its text and images, and is saved that way in the file.' },
      { p: 'How do I put pages from another PDF in the middle of the document?', r: 'Select the page that comes before and click “Pages from another PDF after the selection”. With nothing selected, the new pages go at the end.' },
      { p: 'What is the “Replace” button for?', r: 'It swaps the selected pages for pages from another PDF, in the same place. It’s useful for putting a corrected or signed page where the old one was.' },
      { p: 'I deleted the wrong page. Can I get it back?', r: 'Yes. Ctrl+Z undoes the last action, and the original PDF doesn’t change until you download a new file.' },
    ],
    relacionadas: ['pdf/unir', 'pdf/dividir', 'pdf/numerar', 'pdf/editor', 'pdf/comprimir'],
  },

  'pdf/assinar': {
    palavraChave: 'sign pdf',
    intencoes: ['sign a pdf document online', 'add a signature to a pdf', 'sign a contract on my phone', 'add initials to a pdf', 'insert signature image into pdf'],
    sobre: [
      'This page opens the PDF Editor on the Sign tool. You create your signature by drawing with your mouse or finger, typing your name in a cursive font or uploading a photo of a signature made on paper, with the white background removed. Then just click where it should go, adjust the size and repeat on other pages, like initials.',
      'It is a visual signature, like signing on paper: the image goes into the document. The signature and the PDF stay only in your browser. To sign with an A1 digital certificate, use the Digital Signature tool.',
    ],
    passos: [
      'Click “Choose PDF” and open the document.',
      'Click “Create signature” and choose “Draw”, “Type” or “Image”; then click “Use signature”.',
      'Click the spot on the page where the signature goes and adjust its position and size.',
      'Click “Download” to save the signed PDF.',
    ],
    formatos: { entrada: ['PDF', 'PNG, JPG or WEBP (signature image)'], saida: ['PDF'] },
    perguntas: [
      { p: 'Is this signature legally binding?', r: 'It’s an image of your signature on the document, like signing on paper and scanning it, without a certificate: it is valid if the recipient accepts that kind of signature. When a certificate-based signature is required, use the Digital Signature tool with an A1 certificate.' },
      { p: 'Can I use a photo of my signature on paper?', r: 'Yes. Under “Image”, upload the photo and leave “Remove white background” checked: the paper becomes transparent and only the ink stroke goes into the document.' },
      { p: 'Do I have to create my signature every time?', r: 'No. It’s saved only in this browser and shows up in the panel next time. To change it, use “Change signature”.' },
      { p: 'Can I choose the ink color?', r: 'Yes. When drawing or typing, there are three colors: dark blue, black and blue.' },
    ],
    relacionadas: ['pdf/assinatura-digital', 'pdf/preencher', 'pdf/editor', 'imagem/remover-fundo', 'pdf/senha'],
  },

  'pdf/numerar': {
    palavraChave: 'add page numbers to a pdf',
    intencoes: ['number pdf pages', 'add a footer to a pdf', 'page 1 of 10 in a pdf', 'add a header to every pdf page'],
    sobre: [
      'This page opens the PDF Editor on Header and footer. With one click you number the pages at the bottom, as “1 / 10” or “Page 1 of 10”, and you can write anything you want in six positions: top and bottom, left, center or right. Codes like {n}, {total}, {data} and {titulo} become the page number, the total, today’s date and the document title.',
      'Font, size, color and distance from the edge are adjustable, and the preview shows the result on the page. Everything is done in your browser, without uploading the file.',
    ],
    passos: [
      'Click “Choose PDF” and open the file.',
      'Check “Header and footer on every page” and click “Number at bottom” or “Page 1 of N”.',
      'If you want, write in the other positions and adjust “Start at”, size, distance from the edge, font and color.',
      'Click “Download” to save the numbered PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Can I start numbering at a different number?', r: 'Yes, with “Start at”. If the file continues another document, start at 21, for example. {total} follows the change.' },
      { p: 'Can I add text along with the number?', r: 'Yes. Each position accepts free text with the codes, like “Lease agreement · {n}/{total}” at the bottom or “{titulo}” at the top.' },
      { p: 'If I download only some pages, does the numbering change?', r: 'Yes. The count is based on the pages you download: if you download 5 pages, they are numbered 1 to 5 (or from the number in “Start at”).' },
      { p: 'Can the number land on top of the page’s text?', r: 'It can, if the page has content near the margin. The preview shows where it falls; adjust the “Distance from edge” or the size until it sits in a clear space.' },
    ],
    relacionadas: ['pdf/marca-dagua', 'pdf/organizar', 'pdf/unir', 'pdf/metadados', 'pdf/editor'],
  },

  'pdf/marca-dagua': {
    palavraChave: 'add a watermark to a pdf',
    intencoes: ['watermark pdf online', 'add confidential to every page', 'add text watermark to pdf', 'mark a pdf as a copy'],
    sobre: [
      'This page opens the PDF Editor on the Watermark section. You type a text, like “CONFIDENTIAL”, “COPY” or your company name, and it appears in the center of every page, with the transparency, size, angle, font and color you choose. The preview shows how it looks before you download.',
      'The watermark is written in your browser, without uploading the document. In the same editor you can number the pages, add stamps to specific pages or protect the file with a password when you download it.',
    ],
    passos: [
      'Click “Choose PDF” and open the file.',
      'Check “Write on every page” and type the text.',
      'Adjust “Transparency”, “Size”, “Angle”, font and color while watching the preview.',
      'Click “Download” to save the watermarked PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Can I use my logo as a watermark?', r: 'The automatic watermark is text only. For a logo, use the Images tool, place the image on the page and lower its opacity; this is done page by page.' },
      { p: 'Does the watermark make the text harder to read?', r: 'It depends on the transparency. Between 10% and 20% it stays visible without covering the content; above that, the text underneath gets harder to read.' },
      { p: 'Can someone remove the watermark later?', r: 'It goes into the page content, but anyone with a PDF editor can still delete it. It’s meant to identify and discourage copies, not to prevent them.' },
      { p: 'Can I watermark only some pages?', r: 'The watermark applies to every page you download. To mark individual pages, use Stamps, which has “CONFIDENTIAL” and other ready-made ones.' },
    ],
    relacionadas: ['pdf/numerar', 'pdf/senha', 'pdf/assinar', 'imagem/texto', 'pdf/editor'],
  },

  'pdf/preencher': {
    palavraChave: 'fill out a pdf form',
    intencoes: ['fill pdf online', 'fill in an application form pdf', 'type into pdf fields', 'fillable pdf form filler'],
    sobre: [
      'This page opens the PDF Editor on the Fields tool. The form fields show in blue on the page: you click to fill in text, pick options from lists, check boxes and select choices. When you download, the values are saved in the fields, and the PDF reader of whoever opens it shows what you typed.',
      'The form is filled out in your browser, so your data never leaves your device. If the PDF has no fields, or you still need to sign it, the Text and Sign tools are in the same editor.',
    ],
    passos: [
      'Click “Choose PDF” and open the form.',
      'Click the blue fields and fill them in.',
      'To start over, use “Restore original values”.',
      'Click “Download” to save the filled PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'The panel says the PDF has no fields. What now?', r: 'Some forms are just drawn lines and boxes with no real fields, like scanned ones. Use the Text tool: click an empty spot on the page and type over it.' },
      { p: 'What kinds of fields can I fill in?', r: 'Text boxes, option lists, checkboxes and radio buttons. Action buttons and hidden fields are left out.' },
      { p: 'Are the fields still editable after downloading?', r: 'Yes. The values are saved in the fields themselves, so the recipient can still see and change what’s filled in using a PDF reader.' },
      { p: 'How do I sign the form?', r: 'After filling it in, open the Sign tool in the same editor, create your signature and click where it should go.' },
    ],
    relacionadas: ['pdf/assinar', 'pdf/assinatura-digital', 'pdf/editor', 'pdf/ocr', 'pdf/unir'],
  },

  'pdf/comprimir': {
    palavraChave: 'compress pdf',
    intencoes: ['reduce pdf file size', 'make a pdf smaller for email', 'pdf file too large', 'compress pdf without losing quality'],
    sobre: [
      'This tool makes a PDF smaller by recompressing its JPEG photos, which are usually most of the file size, and optimizing the file structure. Text, drawings and fonts don’t change, and the text stays selectable. You choose from four preset levels or the “Custom” mode, where you set the resolution and quality of the photos and what else gets removed from the file.',
      'Compression runs in your browser, with files up to 300 MB: the PDF is not uploaded to any server. If the result isn’t smaller, the tool tells you and keeps the original.',
    ],
    passos: [
      'Choose the PDF.',
      'Under “Compression”, choose “Lossless”, “Light”, “Recommended”, “Strong” or “Custom”.',
      'In “Custom”, adjust “Maximum resolution”, “Quality” and what to remove (attachments, metadata, thumbnails…).',
      'Click “Compress PDF” and download the smaller file.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Which level should I choose?', r: '“Recommended” works for email and messages. “Light” barely changes the photos, “Strong” makes the file much smaller but photos may lose sharpness when zoomed in, and “Lossless” only reorganizes the structure without changing how it looks.' },
      { p: 'Why did my PDF barely get smaller?', r: 'Only JPEG photos (color or grayscale) are recompressed. Text-only PDFs are usually small already, and images in CMYK or other formats are left as they are.' },
      { p: 'What resolution should I use in “Custom”?', r: 'The resolution applies to the size each photo is shown at on the page. 150 DPI looks good on screen and in regular printing; 300 DPI is print-shop quality. Quality below 60% may show blocky artifacts.' },
      { p: 'Does compressing remove the PDF’s password or signature?', r: 'Password-protected PDFs need to be unlocked first. A digital signature stops being valid in any rewritten file, so compress first and sign afterward.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/dividir', 'pdf/senha', 'imagem/comprimir', 'compactados/compactar'],
  },

  'pdf/ocr': {
    palavraChave: 'scanned pdf',
    intencoes: ['ocr pdf online', 'convert scanned pdf to text', 'make a pdf searchable', 'copy text from a scanned pdf', 'extract text from a document photo'],
    sobre: [
      'When a PDF is a scan, each page is an image and you can’t search or copy the text. OCR recognizes the letters and creates a searchable PDF, with invisible text behind each page, without changing how it looks. It can also give you just a .txt file. It accepts PDFs of up to 200 pages and photos of documents.',
      'Recognition runs on your device: the file is not uploaded. The first time, your browser downloads the model for the chosen language and keeps it for next time. Each page takes from a few seconds to half a minute.',
    ],
    passos: [
      'Choose the scanned PDF or the document photo (JPG, PNG or WEBP).',
      'Under “Document language”, choose the language of the text.',
      'Under “Result”, choose “Searchable PDF”, “Text only” or “Both”.',
      'Click “Recognize text” and download the result.',
    ],
    formatos: { entrada: ['PDF', 'JPG', 'PNG', 'WEBP'], saida: ['PDF', 'TXT'] },
    perguntas: [
      { p: 'Which languages does the OCR recognize?', r: 'English, Portuguese, Spanish, French, German and Italian, plus “Portuguese + English” for documents that mix the two.' },
      { p: 'Is the recognized text error-free?', r: 'It depends on the image. Sharp, straight scans give good results; crooked, blurry or dark photos produce more errors. OCR is made for printed text, and handwriting usually comes out with many errors.' },
      { p: 'Does the searchable PDF look different from the original?', r: 'Not in appearance. The recognized text sits invisibly behind each page: you can search, select and copy it, but the page keeps the same image.' },
      { p: 'My PDF has more than 200 pages. What can I do?', r: 'Split the file into parts with the Split PDF tool, run OCR on each one and then combine them with Merge PDF.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/comprimir', 'pdf/dividir', 'pdf/comparar', 'utilitarios/texto'],
  },

  'pdf/senha': {
    palavraChave: 'pdf password',
    intencoes: ['password protect a pdf', 'remove password from pdf', 'unlock a pdf', 'encrypt a pdf', 'prevent copying and printing a pdf'],
    sobre: [
      'This tool has two modes. In “Add password”, the PDF asks for a password to open, with AES-256 encryption, and you decide whether whoever opens it can print, copy text and images or modify the document. In “Remove password”, you enter the password you already have and download a copy that opens without it.',
      'Everything happens in your browser: the PDF and the password never leave your device. The tool does not crack passwords: without the correct password, there is no way to unlock the file.',
    ],
    passos: [
      'Choose the mode: “Add password” or “Remove password”.',
      'Choose the PDF.',
      'To protect, fill in “Password to open”, “Repeat password” and the permissions; to remove, type the PDF’s password.',
      'Click “Protect PDF” or “Unlock” and download the file.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'I forgot my PDF password. Can you open it?', r: 'No. The tool only removes the password for someone who has it. Without the correct password, the file stays protected.' },
      { p: 'The PDF opens without a password but won’t let me print or copy. Can I unlock that?', r: 'Only with the file owner’s password (the permissions password), which is different from the password to open. Without it, the restrictions stay.' },
      { p: 'Do permissions really prevent copying?', r: 'PDF readers respect permissions, but they are not absolute protection. The strong protection is the password to open: without it, the content can’t be read.' },
      { p: 'How do I change a PDF’s password?', r: 'First use “Remove password” with the current password. Then open the unlocked file in “Add password” and choose the new one, with at least 4 characters.' },
    ],
    relacionadas: ['pdf/assinatura-digital', 'pdf/metadados', 'pdf/editor', 'compactados/compactar', 'utilitarios/hash'],
  },

  'pdf/comparar': {
    palavraChave: 'compare two pdfs',
    intencoes: ['difference between two pdfs', 'see what changed in a pdf contract', 'compare pdf versions', 'find changes in a revised document'],
    sobre: [
      'To check a new version of a contract, tender notice or report, choose the original PDF and the new version. The comparison shows, page by page, the words added (in green) and removed (in red), how many pages changed and how many words were added or removed. In Visual mode, the spots on the page that changed are shown in red over the new version.',
      'Both files are read in your browser and are not uploaded. Nothing in the PDFs is changed: the tool only shows the differences.',
    ],
    passos: [
      'Under “PDF A (original)”, choose the old version.',
      'Under “PDF B (new version)”, choose the new version and click “Compare”.',
      'Use the page numbers to navigate; pages with differences are highlighted.',
      'Switch between “Text” and “Visual” to see the changes each way.',
    ],
    formatos: { entrada: ['PDF'], saida: null },
    perguntas: [
      { p: 'What is the difference between Text and Visual mode?', r: 'Text compares the words on each page and shows what was added and removed. Visual compares the page images and marks any change in red, like a swapped figure, a signature or a layout tweak.' },
      { p: 'Does it work with scanned PDFs?', r: 'Visual mode works. Text mode needs selectable text; for scanned documents, run both through OCR before comparing.' },
      { p: 'What happens if a page was inserted in the middle?', r: 'Pages are compared by matching page numbers. With an extra page in the middle, the following pages show as different, even if the text only moved.' },
      { p: 'Can I download the result?', r: 'There is no output file: the differences are shown on screen for you to check page by page.' },
    ],
    relacionadas: ['pdf/ocr', 'utilitarios/comparar', 'pdf/editor', 'pdf/metadados', 'utilitarios/hash'],
  },

  'pdf/assinatura-digital': {
    palavraChave: 'a1 digital certificate',
    intencoes: ['sign pdf with a digital certificate', 'sign pdf with e-cpf', 'sign pdf with e-cnpj', 'icp-brasil digital signature', 'sign pdf with a pfx file'],
    sobre: [
      'This tool signs PDFs with your A1 digital certificate (e-CPF or e-CNPJ, as a .pfx or .p12 file), using the PAdES standard, which Adobe Acrobat Reader and other readers verify. The signature can have a visible seal, with your name and the date, in a corner of the first or last page, or be invisible. You can add a reason and location and sign several PDFs at once.',
      'The certificate and password are read only in your browser, kept in this page’s memory and gone when you leave it. The signing date comes from your device’s clock, with no timestamp from a time-stamping authority.',
    ],
    passos: [
      'Click “Choose certificate (.pfx or .p12)”, type the “Certificate password” and click “Open certificate”.',
      'Check the name, CPF or CNPJ and the expiration date shown.',
      'Choose the seal (“Visible” or “Invisible”), the page, the corner and, if you want, a reason and location.',
      'Choose the PDFs, click “Sign PDF” and download the signed files.',
    ],
    formatos: { entrada: ['PDF', 'PFX or P12 (A1 certificate)'], saida: ['PDF'] },
    perguntas: [
      { p: 'Is my certificate sent anywhere?', r: 'No. The .pfx and the password are read only in your browser, kept in this page’s memory and gone when you leave it. Nothing is stored.' },
      { p: 'Does it work with an A3 certificate (token or smart card)?', r: 'No. The browser has no access to the token or card. Only A1 certificates, which are a .pfx or .p12 file.' },
      { p: 'Can the recipient verify the signature?', r: 'Yes. The signature follows the PAdES standard and shows in the signatures panel of Adobe Acrobat Reader and other readers, with the signer’s certificate.' },
      { p: 'If the PDF is already signed, does the old signature break?', r: 'No. The new signature is appended to the end of the file, without touching what was already signed.' },
      { p: 'Is the signature legally valid?', r: 'With an ICP-Brasil certificate, it is backed by Brazil’s Provisional Measure 2.200-2/2001. The date comes from your device’s clock, with no timestamp; if the recipient requires a trusted timestamp or a specific signing app, check first. Certificates from outside ICP-Brasil can sign, but are only trusted by those who trust the issuer.' },
    ],
    relacionadas: ['pdf/assinar', 'pdf/senha', 'pdf/unir', 'pdf/comprimir', 'utilitarios/hash'],
  },

  'pdf/extrair-imagens': {
    palavraChave: 'extract images from a pdf',
    intencoes: ['save photos from a pdf', 'get images out of a pdf', 'download all images from a pdf', 'pdf to png without losing quality'],
    sobre: [
      'This tool pulls out the photos and figures stored inside the PDF at the size they are kept in the file, not a screenshot of the page. JPEG photos come out with their original bytes, with no quality loss; the rest come out as PNG, lossless and with transparency. An image repeated on several pages comes out only once, and small icons may be left out.',
      'Extraction runs in your browser, without uploading the PDF. The files are named with the page number they came from and can be downloaded one by one or all in a ZIP.',
    ],
    passos: [
      'Choose one or more PDFs.',
      'Leave “Skip small images” checked to skip icons and decorations under 48 px.',
      'Click “Extract images”.',
      'Download the images one by one or all in a ZIP.',
    ],
    formatos: { entrada: ['PDF'], saida: ['JPG', 'PNG', 'ZIP'] },
    perguntas: [
      { p: 'Why didn’t a chart from the PDF show up among the images?', r: 'Charts, tables and logos are often vector drawings, not stored images. To get the whole page as an image, convert the PDF to PNG or JPG with Convert Files.' },
      { p: 'Does the image come out at the same quality as the original?', r: 'It comes out at the size it is stored in the PDF. JPEG keeps its original bytes; other formats become lossless PNG. If the PDF stored a reduced version of the photo, that is what you get.' },
      { p: 'What do I get from a scanned PDF?', r: 'Usually one image per page, because each scanned page is a full photo of the paper.' },
    ],
    relacionadas: ['converter', 'imagem/comprimir', 'imagem/editor', 'pdf/comprimir', 'imagem/metadados'],
  },

  'pdf/metadados': {
    palavraChave: 'pdf metadata',
    intencoes: ['view pdf properties', 'change the author of a pdf', 'change pdf title', 'remove metadata from pdf', 'remove hidden info from a pdf'],
    sobre: [
      'This tool shows a PDF’s information: number of pages, paper size (A4, Letter, Legal…), PDF version, creation and modification dates, and whether it has a form or XMP metadata. It also lists the title, author, subject, keywords and the programs that created the file, which you can edit or clear all at once.',
      'Everything is read and written in your browser, without uploading the file. It’s worth checking before you publish or send a document: the author field and the program name often reveal more than you’d expect.',
    ],
    passos: [
      'Choose the PDF.',
      'Check the information under “Document” and the metadata fields next to it.',
      'Edit the title, author and other fields and click “Save changes”, or click “Remove all metadata”.',
      'Download the updated PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'What does “Remove all metadata” remove?', r: 'Title, author, subject, keywords, programs, creation and modification dates, the XMP metadata and the private data that programs like Illustrator store in the file. The page content doesn’t change.' },
      { p: 'When I save changes, are the dates kept?', r: 'No. The file is rewritten with only the fields filled in on the panel: title, author, subject, keywords and the two program fields. The creation and modification dates are removed.' },
      { p: 'Does removing metadata erase my name from the document?', r: 'It erases it from the properties fields. A name written on the pages, in a header or in a signature stays there; to change that, use the PDF Editor.' },
      { p: 'Does changing metadata invalidate a digital signature?', r: 'Yes. Any change to the file makes the signature invalid. Adjust the metadata before signing.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/senha', 'imagem/metadados', 'documentos/metadados', 'audio/tags'],
  },
}
