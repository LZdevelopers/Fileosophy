/**
 * Documentação em inglês. Mesmas seções, na mesma ordem e com os mesmos ids
 * de pt.jsx (os links /docs#… valem nas três línguas).
 * As seções das ferramentas (do catálogo) entram antes do último grupo.
 */
import { PAGINAS, ferramentas } from '../../ferramentas/catalogo'
import { Link } from '../../nucleo/roteador'
import { produto, textos as rotulos } from '../../textos'
import { LinkFerramenta, Tabela, Tecla } from './comum'

export default function secoes() {
  return [
    {
      grupo: 'Getting started',
      id: 'visao-geral',
      titulo: 'Overview',
      conteudo: (
        <>
          <p>
            {produto.nome} brings together tools for everything you do with files: convert, compress, trim, merge, edit and organize videos, audio, images, PDFs,
            documents and archives. There are {ferramentas.length} tools, all free.
          </p>
          <p>
            There are two kinds. The <strong>editors</strong> (video, audio, image, PDF and documents) take up the whole screen and do a lot in one place. Many of their
            features also have their own page, like Crop Image, Trim Video or Merge PDF: they open the editor on the right tool. The other tools do one specific,
            direct task, like downloading a video, compressing a PDF or creating a QR code. <LinkFerramenta slug="converter">Convert Files</LinkFerramenta>{' '}
            turns almost any format into another.
          </p>
        </>
      ),
    },
    {
      grupo: 'Getting started',
      id: 'privacidade',
      titulo: 'Where your files are processed',
      palavras: 'privacy server upload send secure safe',
      conteudo: (
        <>
          <p>
            Almost everything runs <strong>in your browser</strong>, with WebAssembly and your device’s own video acceleration. The file is read, transformed and downloaded
            without leaving your computer or phone: nothing is uploaded to any server.
          </p>
          <p>The exceptions say so on the page itself, with the “{rotulos.noServidor}” badge:</p>
          <ul>
            <li>
              <LinkFerramenta slug="video/baixar" /> and <LinkFerramenta slug="audio/baixar" />: the link goes through our server to fetch the video from the platform. Nothing is stored.
            </li>
            <li>Document conversion in a browser that can’t run LibreOffice, when the service is available: the file goes to the server, is converted and deleted right after.</li>
          </ul>
          <p>
            Documents (DOCX, ODT, RTF, XLSX, PPTX…) are opened, edited and converted by <strong>LibreOffice, running inside the browser</strong>. Only the program comes from
            the internet (from ZetaOffice, about 50 MB the first time); your file never leaves your device.
          </p>
        </>
      ),
    },
    {
      grupo: 'Getting started',
      id: 'gratis',
      titulo: 'Free, no account',
      palavras: 'price paid subscription sign-up sign up register ad ads watermark',
      conteudo: (
        <p>
          There is no account, sign-up{produto.semAnuncios ? ', paid plan or ads' : ' or paid plan'}. The result comes out with no watermark and no artificial limits: the only limits are your device’s (see{' '}
          <a href="#limites" className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">Limits</a>).
        </p>
      ),
    },
    {
      grupo: 'Getting started',
      id: 'navegadores',
      titulo: 'Browsers and devices',
      palavras: 'chrome edge firefox safari phone mobile slow',
      conteudo: (
        <>
          <p>
            It works in any current browser. For video, <strong>Chrome</strong> and <strong>Edge</strong> are the fastest, because they use the device’s video
            acceleration. Firefox and Safari work, but video conversions may take longer.
          </p>
          <p>Everything works on a phone, but large files depend on the device’s memory: if it freezes, close other tabs and try again.</p>
        </>
      ),
    },
    {
      grupo: 'Using the site',
      id: 'buscar',
      titulo: 'Finding a tool',
      palavras: 'search find menu shortcut ctrl k',
      conteudo: (
        <>
          <p>
            Use the search at the top of the page (or <Tecla>Ctrl</Tecla> + <Tecla>K</Tecla>, <Tecla>⌘</Tecla> + <Tecla>K</Tecla> on a Mac) and type what you want to do: “merge pdf”,
            “mp4 to mp3”, “remove background”. The menus at the top show the tools for each file type, with the editor first; the{' '}
            <Link para={PAGINAS.ferramentas} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
              All tools
            </Link>{' '}
            page lists everything, with a filter.
          </p>
        </>
      ),
    },
    {
      grupo: 'Using the site',
      id: 'salvo',
      titulo: 'Your work is saved',
      palavras: 'save recover restore closed lost draft start over',
      conteudo: (
        <>
          <p>
            Everything you’re doing in a tool is saved in the browser: the files you picked, the options, the text you typed, the result already processed and the names
            you changed. If you close the tab by accident, just open the same tool again — you’ll see “We recovered what you were doing”.
          </p>
          <ul>
            <li>“Start over”, in that notice, deletes what was saved for that tool.</li>
            <li>It stays only in this browser and on this device: nothing goes to the internet. In a private window, it’s gone when you close it.</li>
            <li>
              In the editors (video, audio, image and PDF) each edit is a project in <em>My projects</em>: the editor’s first screen lists them all, and opening one takes
              you back to it as it was (without that notice).
            </li>
          </ul>
        </>
      ),
    },
    {
      grupo: 'Using the site',
      id: 'baixar',
      titulo: 'Rename and download',
      palavras: 'file name rename download zip format quality',
      conteudo: (
        <>
          <p>
            Click the name of any finished file (or the project name, at the top of the editors) to change the name before downloading; the extension stays as it is. With
            several files, “Download all (.zip)” bundles them — and the ZIP name can be changed too.
          </p>
          <p>
            In the editors, the “Download” button opens a window with the name and the options of the final file (format, quality, estimated size, pages, password…). That
            way you decide everything when you save.
          </p>
        </>
      ),
    },
    {
      grupo: 'Using the site',
      id: 'tema',
      titulo: 'Light and dark theme',
      conteudo: <p>The sun/moon button at the top switches the theme. Your choice is saved in this browser. The dark theme is the default.</p>,
    },
    {
      grupo: 'Editors',
      id: 'meus-projetos',
      titulo: 'My projects',
      palavras: 'projects save open rename share send file fileosophy duplicate delete list edits',
      conteudo: (
        <>
          <p>
            The video, audio, image and PDF editors open in <em>My projects</em>: each edit is saved as a project, with a preview, the name and when it was last
            edited. The one you worked on last comes first. The <em>New project</em> card starts another edit from scratch.
          </p>
          <ul>
            <li>Click a project to pick up where you left off. In the editor, <em>Save and exit</em> (or the browser’s Back button) takes you back to the list, with everything saved.</li>
            <li>
              The card’s three-dot menu has Rename (you can also click the name at the top of the editor), Share, Duplicate (a copy to try another idea) and
              Delete, with confirmation.
            </li>
            <li>
              <em>Share</em> creates a <code>.fileosophy</code> file with the whole project (files and edits). On a phone, <em>Send</em> opens the device’s share menu
              (WhatsApp, email…); on a computer, download it and send it however you like. Whoever receives it clicks <em>Open received project</em> (or drags the file onto
              the list) in the same editor and keeps editing a copy. The file doesn’t go through any server. <code>.hipotetic</code> files, from the site’s old name, open too.
            </li>
            <li>The name starts as the name of the first file opened. A project created and left without a file disappears from the list.</li>
            <li>Undo is saved too: reopen the project and Ctrl+Z still goes back through the last actions (up to 60), and Ctrl+Y redoes.</li>
            <li>Everything stays in this browser and on this device, like the rest of the site.</li>
          </ul>
        </>
      ),
    },
    {
      grupo: 'Editors',
      id: 'editor-video',
      titulo: 'Video editor',
      palavras: 'timeline clips trim cut text music transition',
      conteudo: (
        <>
          <p>
            A timeline with videos, images and GIFs: trim, split, speed, transitions, filters, framing (fill, zoom, blurred background), aspect ratio
            (9:16, 1:1…), text and image layers, blur and an audio track. The preview is live. <LinkFerramenta slug="video/editor">Open the video editor</LinkFerramenta>.
          </p>
          <Tabela
            cabecalho={['Key', 'What it does']}
            linhas={[
              [<Tecla key="a">Space</Tecla>, 'Play or pause'],
              [<Tecla key="a">S</Tecla>, 'Split at the playhead'],
              [<><Tecla>Q</Tecla> / <Tecla>W</Tecla></>, 'Trim before / after the playhead'],
              [<><Tecla>,</Tecla> / <Tecla>.</Tecla></>, 'Back / forward one frame'],
              [<><Tecla>←</Tecla> / <Tecla>→</Tecla></>, '1 second (with Shift, 5 seconds)'],
              [<><Tecla>Home</Tecla> / <Tecla>End</Tecla></>, 'Start / end'],
              [<Tecla key="a">F</Tecla>, 'Full screen'],
              [<Tecla key="a">Delete</Tecla>, 'Delete what is selected'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>C</Tecla> / <Tecla>V</Tecla> / <Tecla>D</Tecla></>, 'Copy, paste, duplicate'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Undo (with Shift, redo)'],
              [<Tecla key="a">Esc</Tecla>, 'Clear the selection'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Editors',
      id: 'editor-audio',
      titulo: 'Audio editor',
      palavras: 'trim cut fade volume silence speed mp3',
      conteudo: (
        <>
          <p>
            Trim with fade, volume (adjust or normalize), remove silence and change the speed (with or without changing the pitch). Several files play in sequence. Everything
            plays right away in the player. <LinkFerramenta slug="audio/editor">Open the audio editor</LinkFerramenta>.
          </p>
          <Tabela
            cabecalho={['Key', 'What it does']}
            linhas={[
              [<Tecla key="a">Space</Tecla>, 'Play or pause'],
              [<><Tecla>I</Tecla> / <Tecla>O</Tecla></>, 'Mark the start / end of the section at the playhead'],
              [<><Tecla>←</Tecla> / <Tecla>→</Tecla></>, '1 second (with Shift, 5 seconds)'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Undo (with Shift, redo)'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Editors',
      id: 'editor-imagem',
      titulo: 'Image editor',
      palavras: 'composition collage montage blank canvas split into layers cinema teal orange vintage retro black and white split toning shadows highlights vibrance clarity fade oil painting tilt-shift miniature light leak motion blur effects pencil sketch halftone pixel art glitch vhs duotone neon blur background portrait mode censor redact pixelate black bar frosted glass crop rotate straighten resize stretch filters colors remove background mask magic wand chroma key eyedropper erase object remove object smart selection brush eraser shapes arrow star text layers perspective distort skew lock paste blend zoom',
      conteudo: (
        <>
          <p>
            One image at a time, filling the window, with layers on top. Everything is saved in the browser with every change — including the open tool, the crop not yet
            applied and the erase object selection: leave and come back, and it’s the same. Almost everything takes effect right away — on screen, in the other tools and in the
            downloaded file — and every action can be undone with Ctrl+Z. To edit another image, use <em>Save and exit</em> and create a new project. Crop and straighten show a preview and only take effect with <em>Apply</em> or Enter (Esc cancels). Rotating, cropping and resizing
            add up without losing quality (the photo is resampled only once). Format, quality and the estimated file size appear when you download. <LinkFerramenta slug="imagem/editor">Open the image editor</LinkFerramenta>.
          </p>
          <p>
            The tools are on the left, in groups: <em>Photo</em> (Filters, Effects, Crop, Rotate, Size), <em>Retouch</em> (Remove background, Blur background, Erase object),
            <em> Create</em> (Text, Shapes, Draw) and <em>Layers</em>. On the right, the options for the chosen tool, split into topic buttons: only one topic
            shows at a time (for example, for text: Text, Outline, Box, Position and Appearance) and the editor remembers the last one opened. The main action (Apply, Erase the
            selection, Back to the original photo) stays fixed at the bottom of the panel.
          </p>
          <ul>
            <li>
              <strong>Filters</strong> (Presets and Custom topics): more than 40 filters in groups — Classic, Cinema (Teal &amp; Orange, Blockbuster, Blue night,
              Matte, Bleach bypass), Vintage (70s, Polaroid, Cross process, 80s), B&amp;W (Noir, Selenium, Silver, High contrast), Cool, Warm, Dramatic and
              Soft — each one with a preview on your own photo and adjustable intensity. <em>Custom</em> has the manual adjustments in Light (exposure, brightness, contrast,
              shadows, highlights, fade), Color (temperature, green/magenta tint, saturation, vibrance, hue, B&amp;W, sepia, negative), Tones (one color in the shadows and another
              in the highlights, like in film) and Detail (sharpness, clarity, blur, vignette); double-click a control to reset it to zero. The adjustments are kept: you can
              try the other filters and come back to them. With a preset filter chosen, <em>Custom</em> starts from its values (only in this project); <em>Reset</em>
              goes back to the filter as it was. With an <em>image layer selected</em>, Filters and Effects apply only to it (the panel tells you; <em>Use on the photo</em> switches back to the photo).
            </li>
            <li>
              <strong>Effects</strong>: combine up to four, on top of the filter (applied in the order they were turned on), each with its own intensity and a preview on your photo:
              <em> Artistic</em> (pencil sketch, halftone, pixel art, poster, emboss, oil painting), <em>Retro</em> (film grain, VHS, glitch, chromatic aberration),
              <em> Light and color</em> (soft glow, duotone, neon, light leak) and <em>Lens</em> (motion blur, miniature/tilt-shift). They apply on screen and in the downloaded file.
            </li>
            <li>
              <strong>Crop</strong> starts with the whole image; drag the handles or pick an aspect ratio and click <em>Apply</em> (or Enter) — leaving
              the tool without applying discards the crop. With <em>Snap to object</em>, click an object and the AI fits the box around it. <strong>Rotate</strong>: 90°, flip and <strong>straighten</strong> — draw a line along something that should
              be straight, or use the angle; the preview rotates right away, with the grid and the area that remains (crop the edges or expand the canvas), and takes effect with <em>Apply</em>.
              <strong> Size</strong>: type the width or the height (it applies when you stop typing), use the percentages, <em>Original</em> or drag the image’s
              handles (they snap to the current and the original size); social media sizes crop the excess, without stretching.
            </li>
            <li>
              <strong>Remove background</strong>, in five topics: Remove, Retouch, Remove color, Edge and New background. The <em>Remove background</em> button uses AI (the
              BiRefNet model, on your device; the first time it downloads 190 MB, which are kept). The <em>magic wand</em> subtracts or adds an area of similar color with one click
              (tolerance and contiguous), and the <em>Hide</em> and <em>Reveal</em> brushes take care of the details; Ctrl+Z undoes the last touch-up. What leaves the mask disappears from the screen;
              only with Reveal active does it show faintly, so you can see where to paint. Everything takes effect right away — you can download directly, leave and come back to change it again; <em>Back to the original photo</em> undoes everything. For single-color backgrounds (green screen, white, black), <em>chroma key</em> removes the chosen color (eyedropper on the image) with intensity and smoothness. Refine the edge (contract/expand, feather, opacity threshold) and choose the background: transparent, solid color, blur or another image.
              <em> Split into layers</em>: the person (or the object) and the new background become independent layers — move the person without touching the background, zoom in, zoom out or
              reposition the background, rotate and resize each one, with their own filters and effects. The original photo is kept (hidden) and everything can be undone with Ctrl+Z.
            </li>
            <li>
              <strong>Blur background</strong>: one click and the AI finds the person (or the main object) and blurs the rest, like a phone’s portrait mode; adjust how much
              to blur. To fix what the AI did, <em>Retouch</em> has the wand and the <em>Blur</em> and <em>Sharp</em> brushes, and <em>Edge</em> refines the transition
              (feather, contract/expand, threshold). It’s the same mask as Remove background; <em>Remove the blur</em> goes back to the photo.
            </li>
            <li>
              <strong>Censor</strong> (in Draw, Censor topic): hide a face, a license plate or a name. <em>Box</em>: drag on the image (rectangle, rounded or ellipse) — then you can
              move, resize and rotate it. <em>Brush</em>: paint over what you want to hide (the eraser removes it). Styles: <em>Pixelated</em>, <em>Blur</em>, <em>Black bar</em>
              (solid color) and <em>Frosted glass</em>, with intensity. Each censor is a layer (it shows in Layers) and is part of Ctrl+Z.
            </li>
            <li>
              <strong>Erase object</strong>: circle (or paint) what you want to remove and click Erase; content-aware fill (inpainting) rebuilds what would be behind it.
              With <em>Smart selection (AI)</em> on (it’s on by default; you can turn it off), the AI snaps the selection to the exact outline of the object, both when circling and
              when painting (Segment Anything, on your device; ~14 MB the first time). While it detects, a notice appears and the Erase button waits; you can cancel,
              and then the selection as you drew it is used. To complete the AI’s selection by hand, use the <em>Complete by hand</em> topic: <em>Add</em> and <em>Remove</em> (brush without AI).
              Every step can be undone with Ctrl+Z: the strokes, Clear and the erase itself (which brings the selection back). The fill downloads 35 MB the first time.
            </li>
            <li>
              <strong>Shapes</strong>: rectangle, rounded, ellipse, triangle, diamond, polygon, star, heart, speech bubble, line, arrow and double arrow — drag on the
              image and the shape is created selected (move, resize, rotate, change color and style afterwards). With the Shapes tool open, dragging over another
              layer draws a new shape (it doesn’t grab the one underneath); a click without dragging selects the layer. Filled, outline or both, with dashes; Shift makes it regular
              or locks the line at 45°. <strong>Draw</strong>: brush (with hardness), pencil, highlighter, airbrush and calligraphy on a <em>drawing layer</em>, with <em>Pick color from image</em> (eyedropper: a circle around the mouse shows the color and its code before you click); the
              <strong> eraser</strong> erases only the drawing, never the photo.
            </li>
            <li>
              <strong>Text</strong>: click the image (or “Add text”). The same options as the video editor: font, size, color, bold, italic, uppercase,
              alignment, spacing, outline, shadow and background box; drag to move, the handles resize and rotate. The box follows the text: as you write
              more, it grows and is never smaller than the letters.
            </li>
            <li>
              <strong>Layers</strong>: the Layers tool shows the list (with its own scrolling) and, below it, the options for the chosen layer. Each row has the thumbnail,
              the name (double-click to rename) and the type, with the eye (show/hide) and the lock (lock: it can’t be selected or dragged on the image) always in view; drag the
              row to change the order. <em>Add</em> creates an image, text, drawing or shape. At the top of the layer options are duplicate, bring to front, send
              to back and delete; the topics depend on the type (text: Text, Outline, Box, Position, Appearance; image: Size, Color, Background, Position, Appearance).
              In any tool, click a layer on the image to move, resize or rotate it; the pencil on the small bar below it opens the options.
              The background image can also be hidden or locked, or become a regular layer (<em>Turn the photo into a layer</em>: move, rotate, zoom in and
              out of the photo itself in a collage). Whatever goes past the edge of the frame shows faded on screen (it doesn’t go into the file). To build from scratch, the start screen
              offers a <em>blank canvas</em> (square, 4:5 portrait, story, landscape; white or transparent background). <strong>Distort / perspective</strong> (image, text and
              shape): a point on each corner to skew the layer and fit a logo onto a T-shirt, wall or screen (in Perspective mode, the neighboring corner moves along;
              Shift toggles). Click Done, outside the layer or Esc to go back to the normal selection, which still moves, resizes and rotates the distorted layer. For
              images: fit/fill/original size, crop, color correction, <em>remove background</em> (removes the layer’s background; the original is kept), chroma key
              with eyedropper and rounded corners. Paste (Ctrl+V) or drag an image into the editor and it becomes a layer. Clicking beside the image clears the selection.
            </li>
            <li>
              <strong>Zoom</strong> up to 3200% (shows the pixels): mouse wheel or pinch at the cursor, or the zoom selector. To move around: drag with the left button in
              tools that don’t draw or around the image; in tools that draw, turn on the hand (hand button or H), hold Space or use the middle button.
            </li>
          </ul>
          <Tabela
            cabecalho={['Key', 'What it does']}
            linhas={[
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Undo (with Shift, redo)'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>+</Tecla> / <Tecla>−</Tecla></>, 'Zoom'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>0</Tecla> / <Tecla>1</Tecla></>, 'Fit to screen / 100%'],
              [<Tecla key="h">H</Tecla>, 'Turn the hand on/off'],
              [<Tecla key="esp">Space</Tecla>, 'Hand while held'],
              [<Tecla key="a">Enter</Tecla>, 'Apply the crop, the straightening or the typed size (Esc cancels)'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>V</Tecla></>, 'Paste an image as a layer'],
              [<Tecla key="d">Delete</Tecla>, 'Delete the selected layer'],
              [<Tecla key="s">Arrows</Tecla>, 'Move the layer (with Shift, 10 px)'],
              [<Tecla key="e">Esc</Tecla>, 'Clear the selection (or cancel the eyedropper)'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Editors',
      id: 'editor-favicon',
      titulo: 'Favicon editor',
      palavras: 'favicon site icon website icon ico png svg apple touch android manifest pwa tab browser bookmarks logo letter monogram gradient',
      conteudo: (
        <>
          <p>
            The favicon generator is the image editor on a 512 px square, with the icon tools and a <em>live preview</em> below the canvas. Each favicon is a
            project in My projects. The main way is to upload your logo; if you don’t have a logo, you can start from scratch with letters, icons and shapes.{' '}
            <LinkFerramenta slug="imagem/favicon">Open the favicon editor</LinkFerramenta>.
          </p>
          <ul>
            <li>
              <strong>Logo</strong>: the uploaded logo opens in this tool, which tells you what its background is like. <em>Remove the background</em> erases a single-color background (white,
              black or another) with one click, without AI: only the color touching the edge disappears, so the whites inside the logo stay (or go too, with the
              holes option); the tolerance redoes it right away. For photos and gradient backgrounds there’s <em>Remove background with AI</em>. After removing the background, the transparent
              leftovers are trimmed without the logo moving, and <em>Back to original</em> undoes it. In <em>Fit</em>, the whole logo is centered and as large
              as fits with the chosen margin. <em>Replace logo</em> puts another one in its place.
            </li>
            <li>
              <strong>Background</strong>: transparent, color or gradient (with preset gradients and the direction), as a square, rounded or circle, with an optional border. The background is
              a layer that always stays at the bottom.
            </li>
            <li>
              <strong>Library</strong>: more than 100 icons in categories (with color, stroke width and filled/outline; the selected icon changes right away),
              <em> Letters</em> (one letter, a monogram or an acronym of up to 4, in six styles, already centered on the icon), symbols and emojis (added as text) and color
              palettes — clicking a color paints the selected layer or, with nothing selected, the background.
            </li>
            <li>
              From the image editor, only the tools that make sense for an icon remain: <strong>Text</strong> (font, weight, alignment, outline and shadow; the box hugs
              the text and the center stays in place as you write more, and long text shrinks by itself to fit the icon, going back to its size when you delete),
              <strong> Shapes</strong> (with gradient fill; dragging over the background or another shape draws a new one, a click selects),
              <strong> Draw</strong> (brushes in several sizes, opacity, color and eraser) and Layers (move, rotate, resize with the handles, order, hide,
              lock, duplicate, opacity). In <em>Appearance</em>, any layer can have a <em>shadow</em> (color, opacity, blur and offset). Ctrl+Z undoes and
              redoes everything.
            </li>
            <li>
              <strong>Live preview</strong>: it changes with every stroke, color or layer. <em>Browser</em> (tabs, address bar and bookmarks, light or dark theme),
              <em> Search and shortcuts</em> (search result and new tab shortcuts), <em>Phone</em> (iPhone or Android home screen) and <em>Sizes</em> (16 to
              128 px at actual size, on light and dark backgrounds, and 16 and 32 enlarged pixel by pixel, to see what disappears at small sizes, and whether the icon looks good on light and dark tabs). The preview icons
              are the same as the files.
            </li>
            <li>
              <strong>Export</strong> (the button at the top opens a window where you choose what to generate): favicon.ico (16, 32 and 48 px), PNG at 16, 32, 48, 64, 128, 180, 192 and 512 px and at
              custom sizes, apple-touch-icon (180 px, with background), Android icons (192, 512 and the adaptive one), site.webmanifest with the site name and theme color,
              favicon.svg when the design is fully vector (only shapes and icons) and the favicon-head.html file with the tags for the &lt;head&gt;. Download them one by one or all in a ZIP.
            </li>
          </ul>
        </>
      ),
    },
    {
      grupo: 'Editors',
      id: 'editor-pdf',
      titulo: 'PDF editor',
      palavras: 'merge combine split extract organize sign number pages watermark password',
      conteudo: (
        <>
          <p>Open one or several PDFs and do everything on one screen:</p>
          <ul>
            <li>
              <strong>Pages</strong> (on the left): drag to reorder, rotate, duplicate, delete, merge other PDFs, add blank pages and select (Ctrl+click) the ones you
              want to extract.
            </li>
            <li>
              <strong>Annotate</strong>: text, signature (drawn, typed or from a photo), image, highlight, note and rectangle.
            </li>
            <li>
              <strong>Numbers and watermark</strong>: a number on each page (position and format, like “Page 1 of 3”) and a watermark, with preview.
            </li>
            <li>
              <strong>Document</strong>: title, author, subject and keywords.
            </li>
            <li>
              <strong>Download</strong>: all pages, only the selected ones or the ones you type (“3, 1-2”, in the order typed); one PDF, one per page or every N pages;
              reduce the size; password to open.
            </li>
          </ul>
          <Tabela
            cabecalho={['Key', 'What it does']}
            linhas={[
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Undo (with Shift, redo)'],
              [<Tecla key="a">Delete</Tecla>, 'Delete the selected item'],
              [<Tecla key="a">Esc</Tecla>, 'Clear the selection'],
            ]}
          />
          <p>
            <LinkFerramenta slug="pdf/editor">Open the PDF editor</LinkFerramenta>.
          </p>
        </>
      ),
    },
    {
      grupo: 'Editors',
      id: 'editor-documentos',
      titulo: 'Document editor',
      palavras: 'word docx odt rtf doc txt libreoffice edit text thesis margins',
      conteudo: (
        <>
          <p>
            Open a DOCX, ODT, RTF, DOC or TXT (or start a blank document) and edit right on the page, like in a word processor. The document is drawn and edited by
            LibreOffice itself, running in the browser: the layout looks the same as in the installed LibreOffice. The first time, the browser downloads the program (about 50 MB).
          </p>
          <ul>
            <li>
              <strong>Text</strong>: paragraph style (headings, quote), font, size, bold, italic, underline, strikethrough, superscript, color and highlight.
            </li>
            <li>
              <strong>Paragraph</strong>: alignment, bulleted or numbered lists, indentation and line spacing.
            </li>
            <li>
              <strong>Insert</strong>: image (or drag one into the document), table, link and page break.
            </li>
            <li>
              <strong>Page</strong>: paper (A4, Letter, Legal…), portrait or landscape, margins (including ABNT’s) and page number in the footer.
            </li>
            <li>
              <strong>Search</strong>: find and replace, one by one or all at once.
            </li>
            <li>
              <strong>Document</strong>: pages, words and characters; title, author and subject saved in the file.
            </li>
            <li>
              <strong>Download</strong>: Word (DOCX), ODT, PDF, RTF, DOC, TXT or HTML.
            </li>
          </ul>
          <p>Shortly after each change the document is saved in this browser: it comes back when you open the project in My projects.</p>
          <Tabela
            cabecalho={['Key', 'What it does']}
            linhas={[
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Undo'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Y</Tecla></>, 'Redo'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>B</Tecla> / <Tecla>I</Tecla> / <Tecla>U</Tecla></>, 'Bold, italic and underline'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Enter</Tecla></>, 'Page break'],
            ]}
          />
          <p>
            <LinkFerramenta slug="documentos/editor">Open the document editor</LinkFerramenta>.
          </p>
        </>
      ),
    },
    // As ferramentas de cada categoria entram antes do último grupo (geradas do catálogo).
    {
      grupo: 'Help',
      id: 'limites',
      titulo: 'Limits',
      palavras: 'size maximum max gb mb large big',
      conteudo: (
        <>
          <p>The limit is your device’s memory. The values below are the maximum each type accepts:</p>
          <Tabela
            cabecalho={['Type', 'Up to']}
            linhas={[
              ['Video', '2 GB'],
              ['Audio', '1 GB'],
              ['Image', '60 MB'],
              ['PDF', '300 MB'],
              ['Archives (ZIP, 7Z, RAR…)', '1 GB'],
              ['Documents (DOCX, ODT, XLSX, PPTX…)', '100 MB'],
              ['Documents converted on the server', '4.4 MB'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Help',
      id: 'problemas',
      titulo: 'Common problems',
      palavras: 'error frozen crashed slow not working password youtube',
      conteudo: (
        <ul>
          <li>
            <strong>It froze or got very slow</strong>: large files use a lot of memory. Close other tabs, use Chrome or Edge and try again.
          </li>
          <li>
            <strong>“This PDF is password protected”</strong>: remove the password first with <LinkFerramenta slug="pdf/senha" />.
          </li>
          <li>
            <strong>“We don’t recognize this format”</strong>: the file may be corrupted or have the wrong extension. <LinkFerramenta slug="utilitarios/identificar" /> shows
            the real type.
          </li>
          <li>
            <strong>The video won’t download</strong>: some platforms block downloads from time to time. Try again later. In the downloader (video or{' '}
            <LinkFerramenta slug="audio/baixar">music</LinkFerramenta>), each row has a “Download” that saves the file straight to your downloads folder, in any
            browser; HD and MP3 are put together in the browser first and save on their own when done (the bar shows the progress).
          </li>
          <li>
            <strong>I lost what I was doing</strong>: open the same tool in this browser; in a private window, what was saved doesn’t survive closing it.
          </li>
        </ul>
      ),
    },
    {
      grupo: 'Help',
      id: 'sobre',
      titulo: 'About the project',
      conteudo: (
        <p>
          {produto.nome} is a project by LZdev. See also the{' '}
          <Link para={PAGINAS.privacidade} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
            Privacy
          </Link>{' '}
          and the{' '}
          <Link para={PAGINAS.termos} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
            Terms of use
          </Link>
          .
        </p>
      ),
    },
  ]
}
