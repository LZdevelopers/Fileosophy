export default {
  intro: [
    'Cropping an image does not, by itself, reduce its quality: the part you keep has exactly the same pixels as the original photo. What makes a cropped photo look blurry or blotchy is the steps that usually come with it: saving it again as a low-quality JPG, enlarging a small piece to fit a bigger size, or letting a social network shrink and recompress the image its own way.',
    'This guide explains where quality is really lost, which aspect ratios are most common, and how to crop, resize and save an image in an order that avoids those problems.',
  ],
  secoes: [
    {
      titulo: 'Where quality is lost (and where it isn’t)',
      blocos: [
        { p: 'A digital photo is a grid of pixels. Cropping means picking a rectangle from that grid and throwing away the rest. No pixel inside the area you keep is recalculated, so the crop itself loses nothing. What changes is the overall resolution: if you crop half of a 4000 × 3000 px photo, you end up with an image of about 2000 × 3000 px, with the same level of detail per pixel.' },
        { p: 'The loss shows up at other moments:' },
        {
          lista: [
            'When you save as JPG again. JPG throws away information to keep files small, and every time the image is saved in that format there is another round of discarding. At high quality the difference is small; at low quality, or after several re-saves, blocks and smudges appear around edges.',
            'When you enlarge a small crop. If you crop a 500 px wide detail and then stretch it to 1080 px, the software has to make up the missing pixels. The image gets bigger, but softer and less sharp when viewed up close.',
            'When you post it. Social networks and messaging apps usually shrink and recompress the images you upload. If your image arrives with a different aspect ratio than the platform uses, it may also get cropped or get bars on the sides.',
          ],
        },
        { dica: 'Saving as JPG over and over is the most common mistake. Make all your changes (crop, size, color, text) and save the final file only once.' },
      ],
    },
    {
      titulo: 'Most common aspect ratios',
      blocos: [
        { p: 'Aspect ratio is the relationship between width and height. Cropping to the right ratio up front keeps the platform from cropping the image on its own, in a spot you didn’t choose. Each network’s specs change over time, so treat the table below as common practice, not a fixed rule, and check the platform’s own guidance when the details matter.' },
        {
          tabela: {
            colunas: ['Aspect ratio', 'Shape', 'Common use'],
            linhas: [
              ['1:1', 'Square', 'Feed posts, profile pictures, product catalogs'],
              ['4:5', 'Portrait', 'Vertical feed posts, which take up more of a phone screen'],
              ['9:16', 'Vertical, full screen', 'Stories, Reels, TikTok and messaging app statuses'],
              ['16:9', 'Landscape', 'Video thumbnails, presentations, computer and TV screens'],
              ['4:3 and 3:2', 'Classic landscape', 'Uncropped camera and phone photos, photo prints'],
            ],
          },
        },
        { p: 'Profile pictures usually show up inside a circle. Even when you crop to 1:1, leave some room around the face, because the corners of the square get hidden.' },
        { p: 'Keep in mind that changing the aspect ratio always removes part of the photo. A 4:3 landscape photo turned into 9:16 loses a good part of its sides. If the main subject is close to the edge, it may be better to use a different photo or pick a ratio closer to the original.' },
      ],
    },
    {
      titulo: 'Check how many pixels are left',
      blocos: [
        { p: 'Before confirming the crop, look at the final size in pixels. Ideally, the cropped area should be at least as large as the size the image will be displayed at. For a 4:5 vertical post, for example, many people use 1080 × 1350 px: if your crop is 2000 × 2500 px, you have resolution to spare and scaling it down later is safe. If it is 600 × 750 px, the image will be enlarged and lose sharpness.' },
        { p: 'For printing, the math uses dots per inch (DPI). A common reference is 300 DPI for prints viewed up close: a 4 × 6 in (10 × 15 cm) photo needs about 1200 × 1800 px. For posters viewed from a distance, less than that usually works.' },
        { p: 'If the crop came out too small, the honest options are to crop less (keeping more of the scene), use a higher-resolution photo, or accept a slightly softer image. Enlarging does not bring back detail the photo never had.' },
      ],
    },
    {
      titulo: 'Crop, resize and save, in that order',
      blocos: [
        { p: 'The order matters: first you choose the framing, then you set the size in pixels, and only at the end do you save the file. On this site, [Crop Image](/image/crop) opens the image editor with the Crop tool already selected, with the aspect ratios Free, 1:1, 4:5, 4:3, 3:2, 16:9 and 9:16, and the final size in pixels shows below the panel as you adjust it.' },
        {
          passos: [
            'Open the image in the crop tool. Under Aspect ratio, choose Free or one of the preset ratios.',
            'Drag the handles to frame what you want to keep and check the size in pixels. Click Apply (or press Enter): until then, the crop is only a preview.',
            'If you need an exact size, open the Size tool in the same toolbar and type the width or height, with Keep aspect ratio checked.',
            'Click Download and choose the format and quality. The dialog shows the dimensions and an estimate of the file size before you save.',
          ],
        },
        { ferramenta: 'imagem/recortar', texto: 'Free crop or the 1:1, 4:5, 4:3, 3:2, 16:9 and 9:16 ratios, right in your browser.' },
        { p: 'The Size tool also has ready-made formats under Social media, such as square post, portrait post and Stories. They don’t stretch the photo: the image covers the new shape and whatever is left over is cropped from the center. If your subject isn’t in the middle, crop first to choose the framing and use the preset only to get the pixels right. The same tool is also available as its own page: [Resize Image](/image/resize).' },
        { ferramenta: 'imagem/redimensionar', texto: 'To get an exact width and height after cropping.' },
        { p: 'Since crop, size, filters and text all live in the same [Image Editor](/image/editor), you can do everything and download once, without re-saving the file along the way.' },
      ],
    },
    {
      titulo: 'PNG or JPG when you save',
      blocos: [
        { p: 'The output format decides whether there will be one more round of loss or not:' },
        {
          lista: [
            'JPG is for photos. It opens in practically any program and makes small files, but it throws information away. In the editor, the Quality control starts at 90%, a level where the loss is usually hard to notice. JPG doesn’t keep transparency: transparent areas are filled with the background color you choose.',
            'PNG loses nothing and keeps transparency. It’s the choice for screenshots, logos, images with text and anything with a transparent background. For photos, though, the file ends up much larger than a JPG.',
            'WebP and AVIF are also offered in the download dialog. They make smaller files than JPG at the same visual quality and keep transparency, but some older programs and forms don’t accept them.',
          ],
        },
        { p: 'A rule of thumb: for a photo going to social media or a messaging app, use JPG at 80% to 90% quality; for an image with text, thin lines or transparency, use PNG. If you plan to edit the file again later, also keep a PNG copy so losses don’t pile up.' },
        { p: 'If the final file is still too large for a form or a website, run it through [Compress Image](/image/compress). It lets you choose the level (Light, Balanced, Strong or Manual), change the format and limit the longest side of the image. If the image was already optimized and would get bigger, it gives you back the original. To compare formats in more detail, see [PNG vs JPG vs WebP](/guides/png-vs-jpg-vs-webp).' },
        { ferramenta: 'imagem/comprimir', texto: 'To shrink the final file without redoing the crop.' },
      ],
    },
  ],
}
