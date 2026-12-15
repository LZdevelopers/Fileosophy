/**
 * Image tool pages, in English (see ../README.md, "Outras línguas").
 * Same tools and structure as ../imagem.js.
 */
export default {
  'imagem/comprimir': {
    palavraChave: 'compress image',
    intencoes: ['reduce image file size', 'compress images for a website', 'compress png without losing quality', 'make a photo smaller in kb'],
    sobre: [
      'Shrink JPG, PNG, WebP and AVIF photos and images so you can send them in a message, attach them to a form or publish them on a website. JPG goes through MozJPEG, WebP and AVIF are encoded at the quality you set, and PNG is recompressed losslessly with OxiPNG. You can add many images at once and download them one by one or all together in a ZIP.',
      'Compression runs in your browser, so your images never leave your device. If an image is already optimized and would come out bigger, the tool gives you back the original instead of making the file worse.',
    ],
    passos: [
      'Drag your images onto the page, click Choose files or paste with Ctrl+V.',
      'Under Compression, pick Light, Balanced, Strong or Manual (to set the exact quality).',
      'If you want, change the Format and use Reduce dimensions to limit the longest side of the image.',
      'Click Compress and download each file, or use Download all (.zip).',
    ],
    formatos: { entrada: ['JPG', 'PNG', 'WebP', 'AVIF'], saida: ['JPG', 'PNG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Does compressing an image reduce its quality?', r: 'It depends on the level. With Light, you can’t see the difference; Balanced works well for websites and messages; Strong makes very small files, but fine details may lose sharpness. A PNG kept as PNG is recompressed losslessly.' },
      { p: 'Why did my PNG barely get smaller?', r: 'When you keep the PNG format, compression is lossless and the savings are usually smaller. To shrink it more, change the Format to WebP (keeps transparency) or JPG (no transparency), or lower the size with Reduce dimensions.' },
      { p: 'What makes a phone photo smallest?', r: 'Reducing its dimensions. Phone photos are often 4000 px wide or more; limiting the longest side to 1920 px (Full HD) or 1280 px cuts much of the file size with no visible difference on a regular screen.' },
      { p: 'How many images can I compress at once?', r: 'Up to 200 images at a time, up to 60 MB each. When it’s done, you download them one by one or all together in a ZIP file.' },
      { p: 'Does the compressed image keep EXIF data, like GPS location?', r: 'No. The image is rebuilt from its pixels, so camera, date and location are left out. The exception is when the original was already optimized and is returned unchanged.' },
    ],
    relacionadas: ['imagem/redimensionar', 'converter', 'imagem/metadados', 'pdf/comprimir', 'video/comprimir'],
  },

  'imagem/editor': {
    palavraChave: 'online photo editor',
    intencoes: ['edit photos in browser without installing', 'free online photoshop alternative', 'image editor with layers', 'remove background and crop photo in one place'],
    sobre: [
      'An image editor in your browser: filters and light and color adjustments, effects, cropping, rotating, resizing, background removal, background blur and AI object removal. You can also write, draw, and add shapes and other images, each on its own layer that you can move, rotate, distort in perspective and rearrange.',
      'Everything is processed on your device and the image is not uploaded. The AI tools download their model from Hugging Face the first time and keep it in your browser. Your work is saved in this browser: if you leave and come back, you pick up where you left off, and Ctrl+Z undoes each step.',
    ],
    passos: [
      'Click Choose or drag an image, or start with a blank canvas.',
      'Pick a tool in the left bar (Photo, Retouch, Create or Organize) and adjust the options in the right panel.',
      'Use Layers to reorder, hide or lock text, shapes and images.',
      'Click Download, choose PNG, JPG, WebP or AVIF and the quality, and save.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Do I need to install anything or create an account?', r: 'No. The editor works right in your browser, with no sign-up. The image is opened and processed on your device.' },
      { p: 'What is the maximum image size?', r: 'Up to 60 MB per image. GIF files open at their first frame, and SVG files are turned into a pixel image when opened.' },
      { p: 'How does the AI work without uploading the photo?', r: 'The AI models (remove background, remove object, smart selection) are downloaded from Hugging Face the first time you use each one and stay stored in your browser. After that they run on your device, using your graphics card or processor.' },
      { p: 'Will I lose my work if I close the page?', r: 'No. The project is saved in this browser, with its layers and edit history. When you come back to the page, the image reopens just as you left it.' },
      { p: 'Does the downloaded image keep the original photo’s metadata?', r: 'No. When you download, metadata such as EXIF and GPS is left out of the file.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/favicon', 'imagem/cores', 'video/editor', 'pdf/editor'],
  },

  'imagem/recortar': {
    palavraChave: 'crop an image',
    intencoes: ['crop photo to square for instagram', 'crop image to 9:16 for stories', 'cut out part of an image', 'crop picture online'],
    sobre: [
      'Choose the part of the photo to keep and drop the rest. You adjust the area with the handles, freely or locked to a preset ratio: 1:1, 4:5, 4:3, 3:2, 16:9 or 9:16. With Object (AI), just click an object in the photo and the crop box snaps around it.',
      'This page opens the image editor with Crop already selected, so rotating, resizing, filters, text and background removal are still one click away. Cropping happens in your browser and the image never leaves your device.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under Ratio, choose Free or a ratio and drag the handles to frame what you want to keep.',
      'Click Apply (or press Enter) to confirm the crop.',
      'Click Download and choose the format.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Which aspect ratio should I use for Instagram and Stories?', r: 'For the feed, 1:1 (square) or 4:5 (portrait); for Stories, Reels and TikTok, 9:16. The 16:9 ratio is for landscape videos and screens.' },
      { p: 'Why didn’t the crop change my image?', r: 'The crop is only a preview until you click Apply or press Enter. If you leave the tool without applying, it is discarded; Cancel resets the box to the full image.' },
      { p: 'Does cropping reduce photo quality?', r: 'No. The part you keep has the same pixels; only the total resolution goes down because the image gets smaller. The final size in pixels shows under the panel while you adjust.' },
      { p: 'How do I crop to an exact size in pixels?', r: 'Crop to the right ratio, then use the Size tool next to it to set the width and height. In Size, the social media presets crop and resize the photo in one go.' },
    ],
    relacionadas: ['imagem/redimensionar', 'imagem/girar', 'imagem/miniatura', 'video/recortar', 'imagem/comprimir'],
  },

  'imagem/redimensionar': {
    palavraChave: 'resize an image',
    intencoes: ['change image size in pixels', 'reduce image resolution', 'resize photo for instagram', 'enlarge an image'],
    sobre: [
      'Change the width and height of an image in pixels. With Keep aspect ratio checked, you type just one value and the other follows; unchecked, the image stretches to the values you enter. There are shortcuts from 25% to 200% and, under Social media, preset sizes for Instagram, Stories, YouTube, Facebook, X and LinkedIn.',
      'This page opens the image editor with Size already selected, and crop, rotate, filters and text are in the same bar in case you want to adjust something else before downloading. Everything happens in your browser, without uploading the image.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under Dimensions, type the Width or Height in px, or use one of the percentage Shortcuts.',
      'For social media, open Social media and click the size you need.',
      'Click Download and choose the format and quality.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Do the social media sizes stretch the photo?', r: 'No. The photo fills the new size and whatever is left over is cropped, centered. If the photo has a different ratio, part of the edges is cut off; crop it first if you want to choose the framing.' },
      { p: 'Does enlarging an image improve its resolution?', r: 'It can’t create details the photo didn’t have. The image gets more pixels, but looks softer up close. Enlarging is for meeting a required minimum size, not for recovering sharpness.' },
      { p: 'Can I go back to the original size?', r: 'Yes. Under Shortcuts, the Original button restores the photo’s resolution, and Ctrl+Z undoes each change.' },
      { p: 'Can I resize several images at once?', r: 'The editor works with one image at a time. For a batch, use Compress Image: the Reduce dimensions option limits the longest side of every image at once.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/recortar', 'imagem/miniatura', 'imagem/favicon', 'converter'],
  },

  'imagem/girar': {
    palavraChave: 'rotate an image',
    intencoes: ['rotate a sideways photo', 'flip an image', 'straighten a crooked horizon', 'mirror a selfie'],
    sobre: [
      'Rotate the photo 90° left or right, flip it horizontally or vertically and straighten a crooked horizon. In Straighten, you draw a line along something that should be level, like the horizon or a wall, or set the angle between -45° and 45°, and choose whether to crop the edges or expand the canvas.',
      'This page opens the image editor with Rotate already selected, with crop, size, filters and the other tools in the same bar, so you can finish the photo without switching pages. The image is processed in your browser and is not uploaded.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under Rotate and flip, use 90° left, 90° right, Horizontal or Vertical.',
      'To fix an angle, open Straighten, draw a line on the image or use the Angle control, and click Apply.',
      'Click Download.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Does rotating 90° or flipping lose quality?', r: 'No. Rotating by 90° and flipping only rearrange the pixels. The file is encoded again when you download it, in the format and quality you choose.' },
      { p: 'What is the difference between Crop edges and Expand canvas?', r: 'When you straighten, the tilted image leaves empty corners. Crop edges cuts to the largest rectangle with no empty corners; Expand canvas keeps the whole photo and leaves the corners transparent, so a JPG is then saved as PNG.' },
      { p: 'Why does my photo look sideways in one app and upright in another?', r: 'Many cameras store the orientation in the metadata, and not every app respects it. The editor applies that orientation when opening the photo, and the downloaded image already has its pixels in the right position.' },
      { p: 'How do I fix a mirrored selfie with backwards text?', r: 'Use Flip Horizontal: left and right swap sides and the text becomes readable again.' },
    ],
    relacionadas: ['imagem/recortar', 'imagem/redimensionar', 'video/girar', 'pdf/organizar', 'imagem/metadados'],
  },

  'imagem/filtros': {
    palavraChave: 'photo filters',
    intencoes: ['make a photo black and white', 'brighten a dark photo', 'vintage filter online', 'adjust image brightness and contrast', 'sharpen a photo'],
    sobre: [
      'Choose from preset filters grouped into Classic, Cinema, Vintage, B&W, Cool, Warm, Dramatic and Soft, with a preview of each one on your own photo and an intensity control. In Custom, you adjust by hand the light (exposure, brightness, contrast, shadows, highlights), the color (temperature, saturation, vibrance, hue), the tones and the detail (sharpness, clarity, vignette).',
      'This page opens the image editor with Filters already selected; next to it are Effects (film grain, glitch, oil paint and more), crop and text, to combine with the filter. Everything runs in your browser, without uploading the photo.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under Presets, choose a group and click a filter; adjust the Intensity.',
      'To adjust by hand, open Custom and use the Light, Color, Tones and Detail sections.',
      'Click Download.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Can I start from a preset filter and tweak it?', r: 'Yes. With a filter selected, open Custom: its values already show in the controls for you to change. The Reset button takes you back to the filter as it was.' },
      { p: 'How do I make a photo black and white?', r: 'The B&W group has options like B&W, Noir, Soft B&W and High contrast. In Custom, the Black and white control in the Color section gives the same effect at whatever strength you like.' },
      { p: 'How do I remove the filter or reset an adjustment?', r: 'In Presets, click Remove filter. In Custom, double-click a control to set it back to zero, or use Reset adjustments.' },
      { p: 'Can I apply the filter to just one part of a collage?', r: 'Yes, on an image layer: select the layer first and the filter applies only to it. The panel shows which layer it is applied to, and Use on photo switches back to the main image.' },
    ],
    relacionadas: ['imagem/texto', 'imagem/desfocar-fundo', 'imagem/cores', 'video/filtros', 'imagem/comprimir'],
  },

  'imagem/texto': {
    palavraChave: 'add text to photo',
    intencoes: ['write on a picture', 'add a caption to a photo', 'make a meme with text', 'add outlined text to an image'],
    sobre: [
      'Click where you want to write and the text appears on the photo. You choose from 10 fonts, like Inter, Arial, Georgia and Impact, plus size, color, bold, italic, uppercase and alignment. You can add an outline to the letters, a drop shadow and a background box with adjustable opacity, useful when the photo is light or busy.',
      'This page opens the image editor with Text already selected. Each text is a layer you can move, rotate and edit any time, and shapes, drawing and filters are in the same bar. Nothing is uploaded.',
    ],
    passos: [
      'Open the image in the editor.',
      'Click on the image where you want to write, or click Add text.',
      'Type your text and adjust the font, size and color; under Outline and box, turn on the outline, shadow or background behind the text.',
      'Drag the text into position and click Download.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'How do I make text readable on a light photo?', r: 'Turn on the Outline (stroke) in a dark color, or the Background behind text option under Box, and adjust the box opacity. A drop shadow also helps the letters stand out.' },
      { p: 'Can I change the text after writing it?', r: 'Yes. Click the text to edit its content and style. It stays editable while the project is open or saved in your browser; in the downloaded image, it becomes part of the photo.' },
      { p: 'Can I add more than one text to the same image?', r: 'Yes. Each text is a separate layer. In Layers, you can reorder, hide or duplicate each one.' },
      { p: 'Which fonts are available?', r: 'Inter, Plus Jakarta Sans, Arial, Verdana, Trebuchet MS, Georgia, Times New Roman, Courier New, Impact and Comic Sans MS.' },
    ],
    relacionadas: ['imagem/miniatura', 'imagem/filtros', 'video/texto', 'pdf/marca-dagua', 'imagem/cores'],
  },

  'imagem/remover-fundo': {
    palavraChave: 'remove the background from an image',
    intencoes: ['remove background from photo', 'make image background transparent', 'transparent png maker', 'change photo background', 'cut out a person from a photo'],
    sobre: [
      'The AI recognizes the person or main object in the photo and removes everything else. Then you choose what goes behind it: a transparent background, a solid color, a blur or another image. If a part is left over or missing, the magic wand and the Touch up brushes fix the mask, and Edge softens the outline. For single-color backgrounds, like a green screen or white, there is Remove color.',
      'The AI model is downloaded from Hugging Face the first time (about 190 MB) and stays stored in your browser. The photo is processed on your device and is not uploaded.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under Remove, click Remove background and wait for the AI to finish.',
      'If needed, fix it in Touch up and Edge; under New background, choose Transparent, Solid color, Blur or Image.',
      'Click Download and choose PNG or WebP to keep the transparency.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'How do I save with a transparent background?', r: 'Leave New background set to Transparent and download as PNG or WebP. JPG doesn’t support transparency: there, the empty area is filled with the color you pick when downloading.' },
      { p: 'Why is it slow the first time?', r: 'The first time, your browser downloads the AI model, about 190 MB, and keeps it for next time. After that it just runs on your device; the button shows an estimated time.' },
      { p: 'The AI left part of the background or cut off part of the person. How do I fix it?', r: 'In Touch up, use Hide (brush) to remove what was left and Reveal (brush) to bring back what disappeared. The Magic wand works on same-colored areas with one click.' },
      { p: 'Can I move the person to another spot in the image?', r: 'Yes. After removing the background, Split into layers turns the person (or object) and the background into separate layers that you can move, rotate and resize.' },
    ],
    relacionadas: ['imagem/desfocar-fundo', 'imagem/apagar-objeto', 'imagem/favicon', 'video/fundo-verde', 'imagem/comprimir'],
  },

  'imagem/apagar-objeto': {
    palavraChave: 'remove objects',
    intencoes: ['remove a person from a photo', 'ai object remover', 'remove text from a picture', 'magic eraser online'],
    sobre: [
      'Circle or paint over what you want to remove from the photo, like a person in the background, a pole, some text or an object, and the AI recreates what was behind it by looking at the surroundings. With Smart selection on, the selection snaps to the outline of the object; in Refine by hand, you add or remove parts without the AI.',
      'Only the selected area is replaced; the rest of the photo stays as it was. The AI models are downloaded from Hugging Face the first time and stay in your browser, and the image never leaves your device.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under How to select, choose Circle the object and draw a loop around it, or Brush and paint over it.',
      'Check the selection and, if something is missing, adjust it in Refine by hand.',
      'Click Erase selection and then Download.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Does the rest of the photo lose quality?', r: 'No. Only the area you selected is replaced by the AI fill; the rest of the image keeps its original pixels.' },
      { p: 'The result has smudges. What should I do?', r: 'Undo with Ctrl+Z and select with a little extra room around the object, including its shadow. For large or detailed areas, erasing in smaller parts, one at a time, usually gives a more natural result.' },
      { p: 'What is Smart selection for?', r: 'It uses AI to find the object inside the loop or stroke you made and snaps the selection to its outline. When it’s off, exactly what you drew or painted is used.' },
      { p: 'How much does the AI download the first time?', r: 'Smart selection downloads about 14 MB and the fill model about 35 MB. Both stay stored in your browser and are not downloaded again.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/pixelar', 'imagem/recortar', 'imagem/desfocar-fundo'],
  },

  'imagem/desfocar-fundo': {
    palavraChave: 'blur the background',
    intencoes: ['portrait mode effect on a photo', 'blur photo background online', 'bokeh background effect', 'make the subject stand out in a photo'],
    sobre: [
      'Blur the background like your phone’s portrait mode: the AI recognizes the person or main object, keeps that part sharp and blurs the rest. You choose how much to blur and, if the AI misses a spot, you fix it in Touch up with the magic wand or the Blur and Sharp brushes.',
      'This page opens the image editor with Blur background already selected. The AI model is the same one used by Remove background, downloaded from Hugging Face the first time; the photo is processed on your device and is not uploaded.',
    ],
    passos: [
      'Open the image in the editor.',
      'Click Blur the background and wait for the AI to finish.',
      'Adjust Blur amount and, if needed, fix it in Touch up and Edge.',
      'Click Download.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Part of the hair or an arm got blurred. How do I fix it?', r: 'In Touch up, choose Sharp (brush) and paint over what should be sharp. For the opposite, use Blur (brush). Under Edge, Feather makes the transition between sharp and blurred smoother.' },
      { p: 'Does it work with objects, not just people?', r: 'Yes. The AI looks for the main subject of the photo, whether it’s a person, an animal or a product, and blurs what’s around it.' },
      { p: 'Do I need to remove the background first?', r: 'No. The Blur the background button does it all. Both tools use the same mask: whatever you fix here also applies in Remove background.' },
      { p: 'How do I go back to the photo without blur?', r: 'Click Remove blur at the bottom of the panel, or use Ctrl+Z to undo step by step.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/filtros', 'imagem/apagar-objeto', 'imagem/pixelar'],
  },

  'imagem/pixelar': {
    palavraChave: 'pixelate',
    intencoes: ['blur a face in a photo', 'hide a license plate in a picture', 'censor info in a screenshot', 'black out part of an image', 'blur part of an image'],
    sobre: [
      'Hide faces, license plates, names, addresses and other data in an image before you share it. Drag a box over the area or paint with the brush, and choose how to hide it: pixelate, blur, a solid bar or frosted glass, at the intensity you want. Boxes can be rectangles, rounded or ellipses, and stay adjustable afterward.',
      'This page opens the image editor in Draw, on the Censor section, with crop, text and the other tools close by. Everything happens in your browser: the image, with the data you want to hide, is not uploaded.',
    ],
    passos: [
      'Open the image in the editor.',
      'Under How to censor, choose Box and drag over the area, or Brush and paint over it.',
      'Under How to hide, choose Pixelate, Blur, Bar or Frosted glass and adjust the Intensity.',
      'Click Download.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Which style hides things best?', r: 'The bar covers the area with a solid color and leaves nothing visible. Pixelate and blur hide more as you raise the intensity: for small text or faces, use a high intensity.' },
      { p: 'Can someone undo the censoring in the downloaded image?', r: 'In the downloaded file, the censored area is written over the photo and the original pixels of that spot are not included. At low intensity, though, the content may still be recognizable.' },
      { p: 'Can I move or change the censoring later?', r: 'Yes. Each box is a layer: drag to move it, use the handles to resize and rotate it, and change the style whenever you want. With the brush, the Eraser removes the censoring wherever it passes.' },
      { p: 'Is the photo’s metadata hidden too?', r: 'When you download from the editor, metadata such as EXIF and GPS is left out of the file. To clean photos without editing them, use the Image Metadata tool.' },
    ],
    relacionadas: ['video/censurar', 'imagem/metadados', 'imagem/apagar-objeto', 'imagem/desfocar-fundo', 'pdf/editor'],
  },

  'imagem/metadados': {
    palavraChave: 'remove exif',
    intencoes: ['see where a photo was taken', 'remove gps location from a photo', 'exif viewer online', 'strip metadata from images'],
    sobre: [
      'See what a photo carries besides the image: its real format, dimensions, aspect ratio, GPS location, camera, lens, exposure, dates, software and author. When the photo has coordinates, the page warns you and shows the place on a map. Then remove the metadata from JPG, PNG and WebP without recompressing: the image stays identical, pixel for pixel.',
      'Reading and cleaning happen in your browser and the photo is not uploaded. You can add several photos at once, up to 100 MB each. Only the View on map button opens OpenStreetMap with the coordinates, if you click it.',
    ],
    passos: [
      'Drag your photos onto the page, click Choose files or paste with Ctrl+V.',
      'Check the information for each photo; with several, switch between them in View.',
      'Click Remove metadata.',
      'Download each photo or all of them in a ZIP.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['JPG', 'PNG', 'WebP'] },
    perguntas: [
      { p: 'Does removing metadata lower photo quality?', r: 'No. Only the file’s information blocks are removed; the image data is not recompressed and the pixels stay identical.' },
      { p: 'Will my photo end up sideways after cleaning?', r: 'No. If the photo relies on the orientation recorded by the camera, that one piece of information is kept. The color profile stays too, so the colors don’t change.' },
      { p: 'Which formats can I remove metadata from?', r: 'JPG, PNG and WebP. Other formats can only be viewed here; to clean them, open them in the image editor, which saves without metadata.' },
      { p: 'What information can reveal where I was?', r: 'The GPS coordinates that many phones store in photos. When they are there, the page shows a warning and the View on map button. Remove them before sharing the original file.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/pixelar', 'pdf/metadados', 'documentos/metadados', 'audio/tags'],
  },

  'imagem/favicon': {
    palavraChave: 'create a favicon',
    intencoes: ['favicon generator from logo', 'convert png to ico', 'apple touch icon generator', 'make a website icon'],
    sobre: [
      'Create the icon that shows in the browser tab, in bookmarks and on a phone’s home screen. Upload your logo and remove a plain background in one click (or with AI, if the background is detailed), or start from scratch with letters, ready-made icons and shapes. The preview shows the result live in the tab, in search results, on a phone and at every size.',
      'The export includes favicon.ico, PNGs in several sizes, Apple Touch, Android icons, the manifest and the lines to paste into your HTML, all in a ZIP. A favicon.svg comes too when the design is fully vector. Everything is generated in your browser.',
    ],
    passos: [
      'Click Upload your logo, or start from scratch with letters, icons and shapes.',
      'Under Logo, remove the background and adjust the fit; under Background, choose the icon’s color, shape and border.',
      'Check the preview and click Export.',
      'Choose the sizes, fill in the site name, click Generate favicon and download the ZIP.',
    ],
    formatos: { entrada: ['SVG', 'PNG', 'JPG', 'WebP'], saida: ['ICO', 'PNG', 'SVG', 'WEBMANIFEST', 'HTML'] },
    perguntas: [
      { p: 'Which files are in the ZIP?', r: 'favicon.ico (with 16, 32 and 48 px), PNGs in the sizes you chose, apple-touch-icon.png (180 px), 192 and 512 px Android icons plus an adaptive one, site.webmanifest and favicon-head.html with the tags. favicon.svg is included when the design is vector.' },
      { p: 'How do I add the favicon to my website?', r: 'Put the files in your site’s root, in the same folder as index.html, and paste the lines the page shows at the end into the <head>. They are also in the ZIP, in favicon-head.html.' },
      { p: 'Why didn’t I get a favicon.svg?', r: 'The SVG is only generated when the whole design is vector. If there is a photo, or a layer with blending, distortion or shadow, it is left out; the ICO and PNGs still match the preview.' },
      { p: 'I don’t have a logo. Can I still make one?', r: 'Yes. Start from scratch and use the Library, with ready-made icons, letters, monograms, symbols and color palettes, plus text and shapes.' },
      { p: 'Why does the iPhone icon have a background?', r: 'iOS paints transparent areas black, so the apple-touch-icon uses the iPhone and Android Background color you choose when exporting.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/cores', 'imagem/redimensionar', 'utilitarios/qr-code', 'converter'],
  },

  'imagem/miniatura': {
    palavraChave: 'create a thumbnail',
    intencoes: ['youtube thumbnail maker', 'grab a frame from a video', 'video cover with a title', '1280x720 youtube thumbnail'],
    sobre: [
      'Make a thumbnail from a video or an image at the right size for YouTube, social media or link previews. With a video, you drag to the frame you want to use; with an image, it fills the size you choose. If you want, add a title positioned at the top, center or bottom, with a color, a dark band behind it and an outline on the letters.',
      'The video opens in your browser and is not uploaded: only the frame you pick becomes an image. It accepts videos up to 2 GB, as long as your browser can play the format, and the thumbnail comes out as JPG, PNG or WebP.',
    ],
    passos: [
      'Choose an image or a video, or paste an image with Ctrl+V.',
      'With a video, drag the Video frame slider to the moment you want.',
      'Choose the Size and, if you want, type a Title and adjust its style.',
      'Choose the format and click Create thumbnail.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'MP4', 'WebM', 'MOV', 'M4V'], saida: ['JPG', 'PNG', 'WebP'] },
    perguntas: [
      { p: 'What size should I use for YouTube?', r: 'The tool’s default is already 1280×720, YouTube’s thumbnail size. There are also Full HD, square, vertical, link preview (1200×630) and a small version.' },
      { p: 'Is the image stretched to fit the size?', r: 'No. It covers the whole frame and whatever goes past the edges is cropped, centered. To choose the framing, crop the image first.' },
      { p: 'Why won’t my video open?', r: 'The frame is read by your browser itself, which may not have the video’s codec, like H.265 in some browsers. Try another browser or convert the video to MP4 H.264.' },
      { p: 'Can I save as AVIF?', r: 'Not here: if you choose AVIF, the thumbnail is saved as WebP, which also makes small files.' },
    ],
    relacionadas: ['imagem/texto', 'imagem/redimensionar', 'video/cortar', 'video/editor', 'imagem/comprimir'],
  },

  'imagem/cores': {
    palavraChave: 'color palette',
    intencoes: ['find the color code in an image', 'online eyedropper tool', 'get hex color from a picture', 'extract colors from a logo'],
    sobre: [
      'Find the dominant colors of an image, from 2 to 12, with the percentage each one covers and their values in HEX, RGB and HSL. For an exact color, click any point in the image with the eyedropper. You can copy a color with one click, or the whole palette as CSS variables or a JSON list, to use on your website, in a presentation or in a brand identity. The image is read in your browser and is not uploaded.',
    ],
    passos: [
      'Drag the image onto the page, choose the file or paste with Ctrl+V.',
      'Adjust the Number of dominant colors.',
      'Click the image to pick the color of an exact point.',
      'Click a color to copy its HEX, or use Copy as CSS or Copy as JSON.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['HEX', 'CSS', 'JSON'] },
    perguntas: [
      { p: 'How are the dominant colors chosen?', r: 'Pixels are grouped by similar colors and each group becomes a palette color, with the percentage of the image it covers. Transparent areas are left out. The same image always gives the same palette.' },
      { p: 'What gets copied as CSS and as JSON?', r: 'In CSS, the palette becomes variables inside :root (--cor-1, --cor-2…), ready to paste into a stylesheet. In JSON, you get a list of HEX codes.' },
      { p: 'Can I pick a color from outside the image?', r: 'In browsers that offer the system eyedropper, a Pick color from screen button appears, which picks the color of any point on your screen. The colors you pick are listed under Picked colors.' },
      { p: 'Does the eyedropper use the reduced image?', r: 'No. The palette is calculated on a smaller version, for speed, but clicking the image reads the pixel color at the original resolution.' },
    ],
    relacionadas: ['imagem/favicon', 'imagem/editor', 'imagem/filtros', 'utilitarios/qr-code'],
  },
}
