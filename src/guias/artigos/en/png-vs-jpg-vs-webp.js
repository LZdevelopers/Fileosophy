export default {
  intro: [
    'The short answer: JPG for photos that need to open anywhere, PNG for screenshots, logos and images with transparency, and WebP (or AVIF) when the file is going to a website or app and size matters. The choice comes down to three questions: is the image a photo, or a graphic with flat areas and text? Does it need a transparent background? Does whoever opens the file use up-to-date software?',
    'Below are the differences that matter in practice, a table for quick reference, and what happens to quality when you convert from one format to another.',
  ],
  secoes: [
    {
      titulo: 'Lossy vs lossless',
      blocos: [
        { p: 'Every image format compresses its data, but in one of two ways. Lossless compression keeps every pixel exactly as it was: opening and saving again changes nothing. Lossy compression throws away details the eye has trouble noticing, in exchange for much smaller files. The lower the quality you pick, the more gets thrown away.' },
        { p: 'In photos, the loss usually goes unnoticed, because the image already has noise, textures and smooth transitions. In screenshots, charts and text, it shows right away: smudges and a slight blur appear around letters and lines, because sharp edges are where lossy compression struggles most.' },
        { dica: 'Converting a JPG to PNG doesn’t bring back what the JPG already threw away. The file gets bigger, but the image keeps the same losses. PNG only preserves what exists from that point on.' },
      ],
    },
    {
      titulo: 'The four formats, one by one',
      blocos: [
        { h3: 'JPG (or JPEG)' },
        { p: 'The standard photo format for decades. It uses lossy compression, makes small files and opens on practically any device, program, email client or form. It has no transparency: if the image had a transparent background, it becomes a solid color (usually white). It’s also not good for text and thin lines, which end up with smudges around them.' },
        { h3: 'PNG' },
        { p: 'Lossless, with transparency, including partial transparency (soft edges, shadows). It’s the right format for screenshots, logos, icons, flat-color illustrations and images that will be edited again. Its weak spot is size with photos: a photo saved as PNG can be several times larger than the same photo as JPG, with no visible difference.' },
        { h3: 'WebP' },
        { p: 'Made for the web, it supports both lossy and lossless compression, with transparency in both modes. At the same visual quality, it usually makes smaller files than JPG and PNG. Current browsers display WebP without trouble, but some older programs, image editors and upload forms still don’t accept it. It’s common to download an image from a website and find out it came as WebP.' },
        { h3: 'AVIF' },
        { p: 'Newer, it also supports transparency and usually makes files even smaller than WebP at the same visual quality, especially for photos. On the other hand, encoding AVIF takes longer, and support outside browsers is more limited: older operating systems, photo viewers and apps may not open the file.' },
      ],
    },
    {
      titulo: 'Quick comparison',
      blocos: [
        {
          tabela: {
            colunas: ['Feature', 'JPG', 'PNG', 'WebP', 'AVIF'],
            linhas: [
              ['Compression', 'Lossy', 'Lossless', 'Lossy or lossless', 'Lossy or lossless'],
              ['Transparency', 'No', 'Yes', 'Yes', 'Yes'],
              ['File size for photos', 'Small', 'Large', 'Smaller than JPG', 'Usually the smallest of the four'],
              ['Text and thin lines', 'Poor', 'Good', 'Good (better at high quality)', 'Good (better at high quality)'],
              ['Compatibility', 'Universal', 'Universal', 'Current browsers; some programs can’t open it', 'Current browsers; fewer programs can open it'],
              ['Typical use', 'Photos to send, print and attach', 'Screenshots, logos, images with a transparent background', 'Website and app images', 'Website images when size matters'],
            ],
          },
        },
        { p: 'The sizes in the table are tendencies, not rules: the result depends on the image and the quality you choose. A screenshot with few colors can be smaller as PNG than as JPG; a highly detailed photo saved as WebP at high quality can end up close to the JPG.' },
      ],
    },
    {
      titulo: 'Which one to use when',
      blocos: [
        {
          lista: [
            'A photo to send by message or email, or to attach to a form: JPG. Whoever gets it can open it, and the file is small.',
            'A screenshot, table, chart or image with text: PNG. The letters stay sharp.',
            'A logo or a cutout of a person with a transparent background: PNG for compatibility; WebP if it’s for a website and you want a smaller file.',
            'Images for a website: WebP or AVIF, if the site’s platform supports them. Lighter pages load faster, especially on phones.',
            'An image you will keep editing: keep a PNG copy and create the JPG or WebP only at the end, so losses don’t pile up with each re-save.',
            'Professional printing: follow what the print shop asks for. Many accept high-quality JPG or PDF; few accept WebP or AVIF.',
          ],
        },
        { p: 'If the goal is a transparent background, the format alone won’t do it: the image has to actually have transparency. To take the background out of a photo, use [Remove Background](/image/remove-background) and download as PNG or WebP. As JPG, the area without a background gets filled with a color.' },
        { ferramenta: 'imagem/remover-fundo', texto: 'Removes the background with AI in your browser and saves as PNG or WebP with transparency.' },
      ],
    },
    {
      titulo: 'How to convert between formats',
      blocos: [
        { p: 'In the [converter](/convert), JPG, PNG, WebP, AVIF, GIF, BMP, SVG and ICO images can be turned into JPG, PNG, WebP, AVIF or PDF. The file type is detected from its content, not just the extension: an image named .jpg that is actually WebP is treated as WebP. You can convert several files at once, and the conversion happens on your device.' },
        {
          passos: [
            'Drop the images into the converter or click Choose files.',
            'For each file, choose the target format; with several files, use Convert all to.',
            'If you want, adjust the quality under Conversion settings (for JPG, WebP and AVIF).',
            'Click Convert and download each file, or all of them in a ZIP.',
          ],
        },
        { ferramenta: 'converter', texto: 'Converts between JPG, PNG, WebP and AVIF, and also from image to PDF.' },
        { p: 'What happens in each conversion:' },
        {
          lista: [
            'From PNG, WebP or AVIF with transparency to JPG: the transparent background turns white.',
            'From any format to JPG, WebP or AVIF: the image goes through lossy compression at the quality you chose. In these three formats, the site’s tools always save lossy, even when the original was PNG.',
            'From JPG to PNG: nothing is lost in the conversion, but nothing is recovered either. Useful when a program requires PNG or when you’ll edit the image many times.',
            'From WebP or AVIF to JPG or PNG: the most common way to open an image downloaded from the web in a program that doesn’t recognize those formats.',
          ],
        },
        { p: 'If what you want is a smaller file, not a different format for compatibility, [Compress Image](/image/compress) is usually more direct. It recompresses JPG, WebP and AVIF at the quality of the chosen level, recompresses PNG losslessly, and also lets you change the format and limit the longest side of the image, which is what shrinks phone photos the most. It accepts up to 200 images at a time.' },
        { ferramenta: 'imagem/comprimir', texto: 'To shrink several images at once, keeping or changing the format.' },
        { p: 'When saving an image you’re editing, the [Image Editor](/image/editor) offers PNG, JPG, WebP and AVIF at download time, with a quality control and an estimate of the file size in each format, which helps you compare before deciding.' },
      ],
    },
  ],
}
