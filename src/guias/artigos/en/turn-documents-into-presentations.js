export default {
  intro: [
    'You can turn a PDF into a PowerPoint presentation (PPTX) right in your browser, with each page becoming a slide. The question that decides the result is a different one: what you’ll do with the slides afterward. If you only need to present or send them, a faithful copy is enough. If you need to change the text, the conversion mode makes a difference, and not everything comes back as an editable object.',
    'Word, ODT and RTF documents go through PDF first: there’s no direct conversion from a text document to PPTX here. This guide shows the path, what each mode keeps, how to prepare the file, and the limits worth knowing before you convert.',
  ],
  secoes: [
    {
      titulo: 'The path: from document to PDF, from PDF to PowerPoint',
      blocos: [
        { p: 'In [Convert Files](/convert), a PDF can become a PPTX. Each page becomes a slide, in the same order. The slide size is taken from the first page: a portrait A4 or letter-size PDF makes portrait slides, and a landscape PDF makes landscape slides. Pages of a different size are centered on the slide, with space left around the edges.' },
        { h3: 'If the file is DOCX, ODT or RTF' },
        { p: 'A text document can become PDF, DOCX, ODT, RTF, DOC, TXT or HTML, but not PPTX: for LibreOffice, which handles these conversions, text documents and presentations are different kinds of document. The path takes two steps:' },
        {
          passos: [
            'Create the PDF: drop the DOCX into the converter and choose PDF, or open it in the [Document Editor](/documents/editor), adjust whatever you need and download it as PDF.',
            'Bring the PDF back to the converter, choose PPTX and the conversion mode.',
          ],
        },
        { p: 'The first time you convert an Office document, your browser downloads LibreOffice (about 50 MB), which is kept for next time. Files are converted on your device. If what you have is a presentation in the old PPT format or ODP, it goes straight to PPTX, without going through PDF.' },
        { ferramenta: 'converter', texto: 'Converts the document to PDF and the PDF to PowerPoint, in all three modes.' },
      ],
    },
    {
      titulo: 'What each conversion mode keeps',
      blocos: [
        { p: 'When you choose PPTX, the conversion settings show a “Mode” field, which starts at Balanced. An explanation of the selected mode appears right below the file, before you convert.' },
        {
          tabela: {
            colunas: ['Mode', 'What the slide looks like', 'Editable text', 'Good for'],
            linhas: [
              ['Visual fidelity', 'Identical to the page, but as a single image', 'No', 'Presenting or sending without changing anything'],
              ['Balanced', 'Nearly the same: the page without text in the background and the text on top, in the same place', 'Yes, line by line', 'Fixing words, numbers and dates while keeping the look'],
              ['Editable', 'Similar, with fonts and line breaks that may change', 'Yes, in paragraphs that reflow', 'Reusing the content and reorganizing the slides'],
            ],
          },
        },
        { h3: 'Visual fidelity' },
        { p: 'Each page becomes the slide’s background image. Nothing shifts, because nothing is recreated: fonts, colors and charts stay as they were in the PDF. The trade-off is that PowerPoint can’t see the text, so you can’t fix a word or search for a term. You can still put text boxes, arrows or shapes on top.' },
        { h3: 'Balanced' },
        { p: 'The slide background is the page without its text, and the text comes back in PowerPoint text boxes, in the same place and with the same font, size, color, bold and italics. Each line of the PDF stays one line in the box. This keeps the look, but it has a practical side effect: if you add a lot of words, the line doesn’t reflow like a normal paragraph and may run past the edge. For small corrections, it works well. Images, drawings and charts stay in the background, so you can’t move a photo.' },
        { h3: 'Editable' },
        { p: 'The text comes in as running paragraphs, which PowerPoint wraps on its own as you edit. The PDF’s images become separate pictures that you can move, resize or replace. Only what isn’t text or a photo stays in the background: lines, colored backgrounds and charts. The cost is fidelity: since PowerPoint redoes the line breaks, a paragraph may end up a little wider or narrower than in the PDF.' },
      ],
    },
    {
      titulo: 'When the text stays editable, and when it doesn’t',
      blocos: [
        { p: 'In Balanced and Editable modes, a piece of text only becomes a text box when it can be taken off the page without damaging the rest. Whatever doesn’t meet that condition stays in the background, as an image, in the same place:' },
        {
          lista: [
            'Slanted or rotated text.',
            'Text inside PDF groups, such as stamps and templates repeated across several pages.',
            'Text in a font that doesn’t report the width of its letters.',
            'Text stored together with another piece that can’t be separated.',
            'Pages with rotation saved in the PDF: on these, all the text stays in the background.',
            'Vector drawings, diagrams and charts, which come in as images, not as PowerPoint shapes.',
          ],
        },
        { p: 'Tables don’t become PowerPoint tables either: the cell text becomes text boxes and the grid lines stay in the background. Fixing a number in a cell is easy; adding a column is not.' },
        { p: 'A scanned PDF is a special case. Each page is a photo of the paper and has no text to recreate, so the slides come out as images in any mode. If you need the text, [OCR PDF](/pdf/ocr) recognizes the letters and can give you a .txt file to copy into the slides.' },
        { p: 'Text boxes use the name of the font that was in the PDF. If the computer that opens the presentation doesn’t have that font, PowerPoint substitutes another one, and some lines may change width.' },
        { dica: 'After converting, the result shows how many slides and text boxes were created and, when it happens, how many pages stayed as images only. If that number is high, Visual fidelity mode gives you the same effect with a simpler file.' },
      ],
    },
    {
      titulo: 'How to prepare the file before converting',
      blocos: [
        { p: 'The conversion doesn’t combine or split pages: it’s one page per slide. So whatever should appear on one slide needs to be on one page, and whatever isn’t going into the presentation should come out first. Cleaning up the PDF first is less work than deleting and reordering slides later.' },
        {
          passos: [
            'Open the PDF in [Organize Pages](/pdf/organize), delete the pages you don’t need, drag the thumbnails into the right order and, if you want a section divider slide, insert a blank page.',
            'If only part of the document matters, pull out those pages with [Split PDF](/pdf/split) or type the range in the “Pages” field of the converter settings, like 1-3, 5.',
            'If the original is a text document, put each block of content on its own page before creating the PDF: in the document editor, use Insert → “Page break” wherever each slide should start and, under Page, change the orientation to Landscape.',
            'Convert, open the PPTX and check the slides with the most text or with charts.',
          ],
        },
        { p: 'A word of caution about landscape pages: rotating a page in the organizer saves the rotation in the PDF, and pages rotated that way keep their text in the background in Balanced and Editable modes. If you need to edit the text on a sideways page, it’s better to fix the orientation in the original document and create the PDF again.' },
        { p: 'About the aspect ratio: common paper sizes, like A4 and Letter, don’t have the 16:9 shape of screens. A landscape A4 document makes slides with the A4 shape. If you need 16:9, change the slide size in PowerPoint after converting, knowing that it will rescale the content and that some slides may need touching up.' },
        { p: 'Each conversion accepts up to 300 pages, and the PDF can be up to 300 MB. For larger documents, split them into parts and convert one at a time.' },
        { ferramenta: 'pdf/organizar', texto: 'Remove pages, change the order and insert blank pages before converting.' },
        { ferramenta: 'documentos/editor', texto: 'Break the document into pages, switch to landscape and download as PDF.' },
        { ferramenta: 'pdf/dividir', texto: 'Pull out only the pages that will become slides.' },
      ],
    },
    {
      titulo: 'Limits worth knowing',
      blocos: [
        { p: 'The conversion brings the content into PowerPoint, but it doesn’t turn a document into a presentation designed to be projected. A few things to keep in mind:' },
        {
          lista: [
            'The slides are blank, with loose objects. There are no layouts or title placeholders, so changing the PowerPoint theme doesn’t reformat the content and the outline view doesn’t show the titles.',
            'There are no animations, transitions or speaker notes: you add those afterward.',
            'Charts come in as images. To change a chart’s data, rebuild it in PowerPoint.',
            'A document page holds much more text than a slide usually does. The conversion doesn’t summarize: in general, it’s worth splitting one page’s content into two or three slides afterward.',
          ],
        },
        { p: 'In practice, the best result comes from picking the mode by how you’ll use it: Visual fidelity to show, Balanced to fix details without touching the look, and Editable to reuse the content in new material. If you’re unsure, convert the first few pages in both editable modes, using the “Pages” field, and compare before converting the whole document.' },
      ],
    },
  ],
}
