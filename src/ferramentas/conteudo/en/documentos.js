/** Document tool page content, in English (see ../README.md). */
export default {
  'documentos/editor': {
    palavraChave: 'online document editor',
    intencoes: ['edit docx online', 'edit a word document without word', 'open and edit an odt file', 'save a word document as pdf', 'free online word editor'],
    sobre: [
      'The document editor opens DOCX, DOC, ODT, RTF and TXT files with their original layout: fonts, tables, images and page breaks look just like in the file. Under the hood it is LibreOffice itself, compiled to WebAssembly and running inside your browser, with a simpler toolbar on top: Text, Paragraph, Insert, Page, Find and Document.',
      'Nothing is uploaded: only the program comes from the internet, about 50 MB the first time, and the document is opened, edited and saved on your device. When you are done, download it as DOCX, ODT, PDF, RTF, DOC, TXT or HTML. You can also start from a blank document.',
    ],
    passos: [
      'Click “Choose document” or drag the file onto the center area. To start from scratch, use “Start a blank document”.',
      'Wait for LibreOffice to load (it only takes a while the first time) and click the document to type.',
      'Use the tools on the left: Text for font and style, Paragraph for alignment and lists, Insert for images and tables, Page for paper size and margins.',
      'Click “Download” and pick the format: Word (DOCX), ODT, PDF or another one.',
    ],
    formatos: { entrada: ['DOCX', 'DOC', 'ODT', 'RTF', 'TXT'], saida: ['DOCX', 'ODT', 'PDF', 'RTF', 'DOC', 'TXT', 'HTML'] },
    perguntas: [
      {
        p: 'Will the document look the same as the original?',
        r: 'It looks the way it does in LibreOffice installed on a computer, because it is LibreOffice running inside the browser. Very elaborate Word documents may show small differences, the same ones they would have in LibreOffice.',
      },
      {
        p: 'Is the file uploaded to a server?',
        r: 'No. Only the program comes from the internet (about 50 MB, the first time); the document is opened, edited and saved on your device.',
      },
      {
        p: 'If I close the page, do I lose my work?',
        r: 'No. Shortly after each change the document is saved in this browser, and it comes back when you open the project again from My projects.',
      },
      {
        p: 'Can I set up margins and page numbers for a school paper?',
        r: 'Page has ready-made margins for the Brazilian ABNT standard (3 cm top and left, 2 cm bottom and right), A4 paper and page numbers in the footer. Font, size and line spacing are under Text and Paragraph.',
      },
      {
        p: 'Can I edit spreadsheets and presentations?',
        r: 'The editor opens text documents (DOCX, ODT, RTF, DOC and TXT). Spreadsheets (XLSX, ODS) and presentations (PPTX, ODP) can be converted, including to PDF, in Convert Files.',
      },
    ],
    relacionadas: ['converter', 'documentos/texto', 'documentos/metadados', 'pdf/editor', 'pdf/assinar', 'pdf/unir'],
  },

  'documentos/visualizar': {
    palavraChave: 'open docx',
    intencoes: ['open a docx file without word', 'read a word document on my phone', 'view an odt file', 'open rtf file online'],
    sobre: [
      'Got a DOCX and don’t have Word? Here you can open and read the document in your browser with its formatting: pages, fonts, tables and images appear just like in the file. ODT, RTF, HTML, TXT and Markdown open too, but they are shown as plain running text, without the layout.',
      'The file is read on your device and is not uploaded to any server. This page is only for reading and opens instantly, without the LibreOffice download the editor does the first time. To change the text, use the Document Editor.',
    ],
    passos: [
      'Click “Choose file” or drag the document onto the page.',
      'Wait for the page to render: a DOCX appears as pages, like in Word; other formats appear as text.',
      'To open another one, click “Another document”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT', 'RTF', 'HTML', 'TXT', 'MD'], saida: null },
    perguntas: [
      {
        p: 'Does the DOCX look the same as in Word?',
        r: 'Very close: pages, fonts, tables and images are drawn in the browser. Less common features, such as text boxes and complex charts, may look different. To see it with LibreOffice fidelity and edit it, use the Document Editor.',
      },
      {
        p: 'Why does the ODT show up without formatting?',
        r: 'On this page, only DOCX is drawn with its layout. ODT, RTF, HTML and TXT show the running text, which is enough to read it. To see an ODT with its formatting, open it in the Document Editor.',
      },
      {
        p: 'Does it open old Word .doc files?',
        r: 'Not here. The Document Editor opens .doc files, and Convert Files turns a .doc into DOCX or PDF.',
      },
      {
        p: 'Is the document sent anywhere?',
        r: 'No. The file is read and drawn on your device, up to 100 MB, and nothing is stored on a server.',
      },
    ],
    relacionadas: ['documentos/editor', 'converter', 'documentos/texto', 'documentos/metadados', 'pdf/editor'],
  },

  'documentos/texto': {
    palavraChave: 'count words',
    intencoes: ['word counter for word documents', 'character count of a text', 'extract text from pdf', 'how many words is my essay', 'reading time calculator'],
    sobre: [
      'This tool pulls the text out of a DOCX, ODT, RTF, PDF, HTML, TXT or Markdown document and shows the counts: words, characters with and without spaces, sentences, paragraphs, lines, reading and speaking time, plus the most used words. It is handy for checking the word limit of an essay, an article or a thesis.',
      'If the text is not in a file, choose “Paste text” and the counts update as you type. The document is read on your device, without uploading, and the extracted text can be downloaded as TXT.',
    ],
    passos: [
      'Leave “Document” selected and choose the file, or click “Paste text” to use copied text.',
      'With the file chosen, click “Read document”.',
      'Check the counts and the most used words.',
      'If you need the text on its own, download the .txt from “Download”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT', 'RTF', 'PDF', 'HTML', 'TXT', 'MD'], saida: ['TXT'] },
    perguntas: [
      {
        p: 'How is reading time calculated?',
        r: 'Using an average of 200 words per minute, rounded. Speaking time uses 130 words per minute, a common pace for presentations.',
      },
      {
        p: 'Does the character count include spaces?',
        r: 'There are two numbers: “Characters” counts everything, spaces included, and “Without spaces” leaves out spaces, tabs and line breaks.',
      },
      {
        p: 'Why does my PDF show no text?',
        r: 'When a PDF is scanned, the pages are images and there is no text to extract. Run the file through OCR PDF first, which recognizes the text, and then count the words.',
      },
      {
        p: 'Does it work with old .doc files?',
        r: 'Not directly. Convert the .doc to DOCX in Convert Files, or open it in the Document Editor, and then count the words.',
      },
    ],
    relacionadas: ['pdf/ocr', 'documentos/editor', 'utilitarios/texto', 'documentos/visualizar', 'converter'],
  },

  'documentos/metadados': {
    palavraChave: 'remove docx and odt metadata',
    intencoes: ['remove author name from a word document', 'see who created a docx file', 'delete odt document properties', 'remove metadata before sending a document'],
    sobre: [
      'Every DOCX and ODT stores information beyond the text: who created it and who edited it last, company, dates, number of revisions, editing time and the program used. This tool shows that data and warns you when the file identifies people, which is worth checking before sending a resume, a proposal or an anonymous paper.',
      '“Remove metadata” creates a copy without those properties, including custom ones, with the text and formatting untouched. Reading and cleaning happen on your device: the document is not uploaded.',
    ],
    passos: [
      'Click “Choose file” and select a DOCX or ODT.',
      'Check the list: author, “Modified by”, company, dates and editing time.',
      'Click “Remove metadata” and download the copy, whose name ends in “-no-metadata”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT'], saida: ['DOCX', 'ODT'] },
    perguntas: [
      {
        p: 'Does the content of the document change?',
        r: 'No. Only the file properties are erased: text, images, tables and formatting stay the same.',
      },
      {
        p: 'Are comments and tracked changes removed too?',
        r: 'No. The tool cleans the file properties, and comments and tracked changes keep the name of whoever made them inside the text itself. Delete the comments and accept or reject the changes in Word or LibreOffice before cleaning.',
      },
      {
        p: 'Does it work with PDFs and photos?',
        r: 'This page is for DOCX and ODT. For PDFs, use PDF Metadata; for photos, use Image Metadata, which also removes the GPS location.',
      },
      {
        p: 'What about old Word .doc files?',
        r: 'A .doc file stores this data in a format this tool can’t read. Convert it to DOCX in Convert Files and then remove the metadata.',
      },
    ],
    relacionadas: ['pdf/metadados', 'imagem/metadados', 'documentos/editor', 'converter', 'utilitarios/identificar'],
  },

  'documentos/markdown': {
    palavraChave: 'convert markdown to html',
    intencoes: ['md to html', 'markdown to pdf', 'view a readme.md file', 'markdown editor with live preview'],
    sobre: [
      'Write Markdown on the left and see the result on the right, updated as you type. The conversion follows the GitHub standard (GFM), with tables, lists, links and code blocks. You can open an .md file, such as a README, and download the HTML with just the content or as a full page, already styled for reading.',
      'For PDF, “Save as PDF” uses the browser’s own print dialog and turns the preview into a document ready to send. Everything runs on the page: the text is saved in your browser and is not uploaded.',
    ],
    passos: [
      'Type in the Markdown field or click “Open .md file”.',
      'Check the result in “Preview” or the code in “HTML”.',
      'Check “Full page (with styling)” if you want an HTML file that opens on its own in the browser.',
      'Click “Download HTML”, or click “Save as PDF” and choose “Save as PDF” as the print destination.',
    ],
    formatos: { entrada: ['MD', 'MARKDOWN', 'TXT'], saida: ['HTML', 'PDF'] },
    perguntas: [
      {
        p: 'What is the difference between the full page and just the HTML?',
        r: 'The full page is an .html file with a header and reading styles that opens on its own in the browser. Without that option, you get only the HTML of the content, to paste into a site or system that already has its own look.',
      },
      {
        p: 'How do I save it as PDF?',
        r: 'Click “Save as PDF”: the browser’s print window opens with the preview. Under destination, choose “Save as PDF”. The button only works with the “Preview” tab open.',
      },
      {
        p: 'Are scripts pasted into the Markdown executed?',
        r: 'Not in the preview: it runs isolated, without permission to run scripts. The downloaded HTML, however, carries everything in the text, so review it before publishing.',
      },
      {
        p: 'Can I convert Markdown to Word?',
        r: 'Yes, in Convert Files: drop the .md file and choose DOCX, ODT or PDF. The conversion happens on your device, with the LibreOffice that runs in the browser.',
      },
    ],
    relacionadas: ['converter', 'documentos/editor', 'utilitarios/texto', 'documentos/texto', 'pdf/unir'],
  },
}
