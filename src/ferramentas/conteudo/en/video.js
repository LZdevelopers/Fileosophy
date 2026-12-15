/**
 * Video page content in English (see ../README.md, "Outras línguas").
 * Same tools, structure, `formatos` and `relacionadas` as ../video.js.
 */

const VIDEOS_ENTRADA = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI', 'M4V', '3GP', 'WMV', 'FLV', 'MPEG', 'TS', 'OGV']
const SAIDA_EDITOR = ['MP4', 'WebM', 'MOV', 'MKV', 'GIF', 'MP3 (só o áudio)']

export default {
  'video/baixar': {
    palavraChave: 'download youtube',
    intencoes: [
      'youtube video downloader',
      'download tiktok without watermark',
      'youtube to mp3',
      'download youtube shorts',
      'download youtube thumbnail',
    ],
    sobre: [
      'Paste the link to a YouTube video (Shorts included) or a TikTok and choose what to download: the video as MP4 in the qualities the platform offers, just the audio as MP3, or the thumbnail. TikTok videos come without the watermark and without the creator’s @. No sign-up and nothing to install.',
      'This tool works differently from the rest of the site: the link goes through our server, which fetches the video and passes the file straight to your browser without storing anything. When YouTube blocks our server, some qualities show up as “prepared by a partner service”: that service builds the file and your browser downloads it directly from there. For the other options, combining HD video with its audio and converting to MP3 happen on your device.',
    ],
    passos: [
      'Copy the video link in the app or on the website (Share → Copy link).',
      'Paste the link into the field or click Paste: the search starts on its own and detects whether it is YouTube or TikTok.',
      'Pick the Video (MP4) or Audio only (MP3) tab and a quality in the table.',
      'Click Download. Options that show a progress bar are put together in your browser first and save automatically when they finish.',
    ],
    formatos: {
      entrada: ['YouTube link (video or Shorts)', 'TikTok link'],
      saida: ['MP4', 'WebM', 'MP3', 'M4A', 'Thumbnail (image)'],
    },
    perguntas: [
      {
        p: 'Does the TikTok video download without the watermark?',
        r: 'Yes. We download the original file, without the watermark and without the app’s @. TikTok’s highest qualities come in H.265 and are converted to H.264 in your browser so they play in any player, which is why they take longer.',
      },
      {
        p: 'Can I use what I download however I want?',
        r: 'Not necessarily. Copyright still applies: only download your own videos or content the creator allows you to use, and follow YouTube’s and TikTok’s terms of service.',
      },
      {
        p: 'Does the video go through your server?',
        r: 'The link does: the server fetches the video and passes the file on to your browser without storing anything. With the options “prepared by a partner service”, used when YouTube blocks our server, the file is built by that service and downloaded directly from it.',
      },
      {
        p: 'Why do I see “YouTube didn’t release this video”?',
        r: 'Either the video requires a login (age-restricted or private), or YouTube has blocked our server for a while. Private and restricted videos can’t be downloaded; if it’s a block, try again later.',
      },
      {
        p: 'Is there a length limit?',
        r: 'Yes: to keep the service free, we download videos up to 2 hours long. Live streams can only be downloaded after the recording is published, and TikTok photo posts aren’t supported yet.',
      },
    ],
    relacionadas: ['audio/baixar', 'video/cortar', 'video/comprimir', 'converter', 'video/editor'],
  },

  'video/comprimir': {
    palavraChave: 'compress video',
    intencoes: [
      'reduce video file size',
      'compress video for whatsapp',
      'make a video small enough to email',
      'video file too large',
    ],
    sobre: [
      'Make a video smaller so you can send it in a message, attach it to an email or free up space. Pick a compression level (Light, Recommended or Strong) or type the final size in MB, and the quality is calculated to fit it, like WhatsApp’s 16 MB limit.',
      'Compression runs in your browser: the video never leaves your device. If your browser has hardware video acceleration, it is used; otherwise the work is done in WebAssembly, which is slower. The result is always an MP4, the format that plays on any phone, computer and social network.',
    ],
    passos: [
      'Click Choose file or drag the video onto the page.',
      'Under How to compress, choose By level (Light, Recommended or Strong) or Target size and type the limit in MB.',
      'Click Compress video and follow the progress bar.',
      'Compare the new size with the original and click Download.',
    ],
    formatos: { entrada: VIDEOS_ENTRADA, saida: ['MP4 (H.264)'] },
    perguntas: [
      {
        p: 'Which compression level should I choose?',
        r: 'Light keeps up to 1080p at high quality, Recommended goes up to 720p and works well for WhatsApp and email, and Strong goes up to 480p for the smallest file. If the result would be larger than the original, we keep the original.',
      },
      {
        p: 'How do I make a video fit in 16 MB for WhatsApp?',
        r: 'Choose Target size and type 16. The quality is calculated from the video’s length, with room set aside for the audio, and the resolution is lowered when needed. If the video is too long for that size, we let you know: trim it first or accept a higher limit.',
      },
      {
        p: 'Is my video uploaded to a server?',
        r: 'No. Compression happens in your browser and the file never leaves your device. That’s why the time it takes depends on how powerful your computer or phone is.',
      },
      {
        p: 'Is there a file size limit?',
        r: 'You can compress one video at a time, up to 2 GB. Beyond that, the browser usually runs out of memory.',
      },
    ],
    relacionadas: ['video/cortar', 'video/juntar-dividir', 'converter', 'imagem/comprimir', 'pdf/comprimir'],
  },

  'video/editor': {
    palavraChave: 'online video editor',
    intencoes: [
      'edit video in browser without downloading',
      'combine videos and photos with music',
      'free video editor no watermark',
      'make a vertical video for reels',
    ],
    sobre: [
      'A timeline editor with tracks that opens in your browser with nothing to install. Put videos, images and GIFs in sequence, trim, split, change the speed, crop and rotate, apply filters, effects and transitions, add text and subtitles, blur faces and remove a green screen. For audio, there’s music, voiceover recorded with your mic, noise reduction, LUFS normalization and ducking.',
      'Everything is processed on your device: your files aren’t uploaded. The preview is drawn by the same functions that create the final file, and the project is saved in your browser so you can pick up later. When you’re done, export as MP4, WebM, MOV, MKV, GIF or just the sound as MP3, at up to 4K resolution.',
    ],
    passos: [
      'Click Choose files or drop videos, images, GIFs or audio onto the preview area.',
      'Pick a tool in the sidebar (Trim, Transform, Speed, Text, Audio…) and adjust its options in the panel on the right.',
      'Arrange clips and layers on the timeline: drag to move them and pull the edges to shorten or extend.',
      'Click Export, choose the format, resolution and quality, and confirm.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and other videos', 'GIF', 'JPG', 'PNG', 'WebP', 'MP3', 'WAV', 'M4A', 'OGG', 'FLAC'],
      saida: SAIDA_EDITOR,
    },
    perguntas: [
      {
        p: 'Do I need to install software or create an account?',
        r: 'No. The editor runs in your browser, with no sign-up, and your files stay on your device. To export, the browser must be able to encode video (WebCodecs), which current versions of Chrome, Edge and Firefox do; if yours can’t, the editor tells you up front.',
      },
      {
        p: 'Does the exported video have a watermark?',
        r: 'No. The file contains only what you put in it.',
      },
      {
        p: 'If I close the tab, do I lose my edit?',
        r: 'No. The project and the files it uses are kept in your browser and come back when you open the editor again. None of it leaves your device; clearing the site’s data deletes that draft.',
      },
      {
        p: 'Can I make vertical videos for Reels, TikTok and Shorts?',
        r: 'Yes. In Media → Project, choose the 9:16 aspect ratio; 16:9, 1:1, 4:5, 4:3 and 21:9 are also available. In Transform → Position, each clip can fit entirely, fill the screen or get blurred edges.',
      },
      {
        p: 'Which formats can I export?',
        r: 'MP4, WebM, MOV and MKV, at up to 4K or a custom resolution; animated GIF for videos up to 30 seconds (no sound); and MP3 with just the audio. You can set the quality by level, by exact file size or by bitrate.',
      },
    ],
    relacionadas: ['video/juntar-dividir', 'video/comprimir', 'video/baixar', 'audio/editor', 'imagem/editor', 'converter'],
  },

  'video/cortar': {
    palavraChave: 'trim video',
    intencoes: [
      'cut the beginning of a video',
      'remove a part from the middle of a video',
      'shorten a video',
      'video cutter online',
    ],
    sobre: [
      'Cut the start and end of a video or remove a section from the middle without installing anything. You set the part to keep by typing the times, dragging the clip’s edges on the timeline, or splitting at the playhead and deleting the part you don’t want.',
      'The page opens the video editor with the Trim tool ready, and the other edits close at hand: text, music, filters and speed. The video is processed in your browser and never leaves your device. When you’re done, export as MP4 or another format.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'Move the timeline playhead to where you want to cut and click Trim before (Q) to remove the beginning or Trim after (W) to remove the end.',
      'To remove a section from the middle, click Split (S) at its start and end, select the middle piece and click Delete clip.',
      'Click Export and download the trimmed video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'How do I cut at an exact second?',
        r: 'Select the clip and type the times in “From the file, from” and “To” in the Trim panel. Right below, you’ll see how long the clip will last on the timeline.',
      },
      {
        p: 'Can I remove several parts from the same video?',
        r: 'Yes. Split the clip as many times as you need and delete the pieces you don’t want: what’s left is joined together, in order. With Move earlier and Move later, you can also change the order of the pieces.',
      },
      {
        p: 'Can I make the cut smoother?',
        r: 'Yes. In the Trim panel, use Clip fade in and Clip fade out so the picture and sound fade in from and out to black. Between two pieces, you can add a transition in Transitions.',
      },
      {
        p: 'Can I trim a clip and save it as a GIF?',
        r: 'Yes. When exporting, choose GIF: it works for videos up to 30 seconds and has no sound. Lower the width or frames per second to make the file smaller.',
      },
      {
        p: 'What if I just want to split the video into parts?',
        r: 'Use the Merge and Split Videos tool: it splits into equal parts, every so many seconds or at the times you type, and downloads everything in a ZIP.',
      },
    ],
    relacionadas: ['video/juntar-dividir', 'video/comprimir', 'video/velocidade', 'audio/cortar', 'video/editor'],
  },

  'video/recortar': {
    palavraChave: 'crop video',
    intencoes: [
      'remove black bars from video',
      'crop video to vertical for reels',
      'make a video square',
      'change video aspect ratio',
    ],
    sobre: [
      'Crop the video frame to remove borders, black bars, a logo in the corner or anything you don’t want to show. The crop can be freeform or locked to an aspect ratio: 16:9, 9:16, 1:1, 4:5 or 4:3, and you see the result in the preview before applying it.',
      'Cropping part of the frame is different from changing the screen shape of the final video. To turn a horizontal video vertical, choose 9:16 in Media → Project and adjust the framing in Transform → Position. Everything happens in your browser; the video isn’t uploaded.',
    ],
    passos: [
      'Click Choose files and open the video. The editor opens in Transform → Crop.',
      'Choose the Crop ratio: Free, 16:9, 9:16, 1:1, 4:5 or 4:3.',
      'Drag the rectangle and its handles over the video, or type Left, Top, Width and Height as percentages.',
      'Click Apply and then Export.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Why didn’t the crop stick to the video?',
        r: 'The crop only takes effect after you click Apply. If you switch tools or topics before that, the rectangle is discarded.',
      },
      {
        p: 'How do I turn a horizontal video into vertical (9:16)?',
        r: 'In Media → Project, choose the 9:16 aspect ratio. Then, in Transform → Position, use Fill to cover the screen and move the framing, or Fit with a Blurred background to show the whole video.',
      },
      {
        p: 'Does the crop apply to every clip?',
        r: 'No: each clip has its own crop, so select and crop them one by one. The aspect ratio in Media → Project is what applies to the whole video.',
      },
      {
        p: 'Does cropping lower the video resolution?',
        r: 'A little: the part you keep has fewer pixels than the full frame. Choosing a higher resolution when exporting makes the file bigger but doesn’t bring back detail.',
      },
    ],
    relacionadas: ['video/girar', 'video/cortar', 'imagem/recortar', 'video/comprimir', 'video/editor'],
  },

  'video/girar': {
    palavraChave: 'rotate video',
    intencoes: [
      'fix a sideways video',
      'flip a video upside down',
      'mirror a front camera video',
      'rotate video 90 degrees',
    ],
    sobre: [
      'Straighten a video recorded sideways or upside down with the 90° buttons, or fix a crooked horizon with the free angle, from -180° to 180°. You can also flip it horizontally, useful when the front camera shows text backwards, or vertically.',
      'The page opens the video editor in Transform → Rotate. A 90° rotation changes the shape of the picture, so a landscape video becomes portrait; the free angle rotates the picture inside the frame. Processing happens in your browser, and the exported file has no watermark.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'In Transform → Rotate, click 90° left or 90° right until the video is the right way up.',
      'If needed, use Flip ↔ or Flip ↕, or adjust the Angle to straighten the horizon.',
      'Click Export and download the video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Does rotating 90° add black bars on the sides?',
        r: 'No: a 90° rotation changes the shape of the picture, and a landscape video becomes a portrait one. The free angle, on the other hand, rotates the picture inside the frame and can show the corners; increase the Zoom in Transform → Position to hide them.',
      },
      {
        p: 'How do I rotate several videos at once?',
        r: 'Rotate one clip and click Apply to all clips, which appears when the project has more than one. The same rotation and flip go to the other clips.',
      },
      {
        p: 'When should I use Flip?',
        r: 'When the front camera shows text and logos backwards, or to switch which side a scene is on. Flip ↔ turns it left to right; Flip ↕ turns it top to bottom. The sound doesn’t change.',
      },
      {
        p: 'Does the video lose quality when rotated?',
        r: 'The video is re-encoded when you export. With Original resolution and High or Maximum quality, the difference from the original file is small.',
      },
    ],
    relacionadas: ['video/recortar', 'video/cortar', 'imagem/girar', 'video/comprimir', 'video/editor'],
  },

  'video/velocidade': {
    palavraChave: 'speed up a video',
    intencoes: [
      'slow motion video online',
      'change video speed',
      'reverse a video',
      'make a timelapse from a video',
      'play video at 2x',
    ],
    sobre: [
      'Speed up a video to shorten a long scene or slow it down to show a detail. There are preset speeds from 0.25× to 8× and a field to type any value from 0.1× to 10×. In Curve, the speed changes within the clip, with ready-made ramps like Hero and Montage or five points you drag.',
      'You can also play the video in reverse and choose whether voices keep their pitch or get deeper and higher, like on a tape. The page opens the video editor in Speed; processing happens in your browser, without uploading the file.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'In Speed → Constant, click one of the preset speeds or type a value.',
      'To vary it within the clip, open Curve and pick a ramp or drag the points. Check Reverse if you want the video to play backwards.',
      'Click Export and download the video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Does the sound get weird when I speed up or slow down?',
        r: 'With Keep voice pitch on, which is the default, speech gets faster or slower without sounding squeaky or deep. With it off, the pitch changes along with the speed, like a tape.',
      },
      {
        p: 'How do I change the speed of just one part of the video?',
        r: 'Split the clip at the start and end of that part (Split, in the Trim panel), select the piece and change only its speed. To go from normal to slow gradually, use a curve.',
      },
      {
        p: 'What is the speed curve?',
        r: 'It’s a ramp: the speed changes across the clip. There are ready-made ramps like Hero (slow motion in the middle), Speed up and Slow down, and you can drag the 5 points (start, ¼, middle, ¾ and end). The length on the timeline adjusts on its own.',
      },
      {
        p: 'Can I make a timelapse?',
        r: 'Yes. Use 4× or 8× from the presets, or type up to 10×. If you don’t want the sped-up sound, check Remove original sound (mute) in Audio.',
      },
    ],
    relacionadas: ['video/cortar', 'audio/velocidade', 'video/musica', 'video/filtros', 'video/editor'],
  },

  'video/texto': {
    palavraChave: 'add text and subtitles',
    intencoes: [
      'add text to video',
      'add subtitles to video',
      'add srt file to video',
      'animated title in video',
      'burn subtitles into video',
    ],
    sobre: [
      'Write titles, callouts and captions over the video and choose when each text appears and disappears. There are preset styles (Title, Subtitle, Outline, Neon, Cinema and more), ten fonts, outline, shadow, background box and in/out animations like slide, zoom and typewriter.',
      'If you already have subtitles in an .srt or .vtt file, import them: each line becomes a text at the right time, on its own track. The text is burned into the picture of the exported video. The page opens the video editor in Text, and everything happens in your browser.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'Move the playhead to where the text should appear and click a style under Styles, or New text.',
      'Type the text in the panel, adjust the font, color, Outline and Animate, and drag the box on the video to position it. On the timeline, pull the edges to set how long it stays.',
      'Click Export and download the video with the text.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others', 'SRT and VTT (subtitles)'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'GIF', 'SRT (subtitles)'],
    },
    perguntas: [
      {
        p: 'How do I add subtitles from an .srt file?',
        r: 'In Text → Subtitles, click Import subtitles and choose the .srt or .vtt file. Each line comes in at the right time, on a track called Subtitles, in the Subtitle style. You can then edit each one or change the style.',
      },
      {
        p: 'Are subtitles generated automatically from speech?',
        r: 'No. The editor doesn’t transcribe the audio: you type the text or import a ready-made .srt or .vtt file. After editing, you can download the track’s text as .srt in Text → Subtitles.',
      },
      {
        p: 'Can viewers turn the subtitles off?',
        r: 'No. The text is burned into the video picture (hardcoded subtitles). If you need subtitles that can be turned on and off, download the .srt and upload it with the video on the platform.',
      },
      {
        p: 'Which fonts can I use?',
        r: 'Inter and Plus Jakarta Sans come with the site; Arial, Verdana, Trebuchet MS, Georgia, Times New Roman, Courier New, Impact and Comic Sans MS use your system’s fonts. You can also change the weight, italics, capitals and the spacing between letters and lines.',
      },
    ],
    relacionadas: ['video/musica', 'video/censurar', 'imagem/texto', 'video/cortar', 'video/editor'],
  },

  'video/musica': {
    palavraChave: 'add music',
    intencoes: [
      'add music to video',
      'add background music to video',
      'record voiceover over video',
      'lower music when someone talks',
      'replace audio in video',
    ],
    sobre: [
      'Add background music, a sound effect or a voiceover to your video. The voiceover can come from a file or be recorded with your mic right there, with the video playing muted so you can follow along. The music can loop to the end and lower automatically when someone is speaking (ducking).',
      'The video editor opens in Audio → Add, with everything else at hand: volume by section, fades, noise reduction, equalizer and normalization to -14 or -16 LUFS. Mixing is done by FFmpeg on your device; neither the video nor the music is uploaded.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'In Audio → Add, click Music, Sound effect or Voiceover (file), or Record to narrate with your mic.',
      'Select the music and, in Volume, adjust the volume and fades and check Repeat (loop) and Lower automatically when someone speaks (ducking).',
      'Click Export and download the video with the new sound.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM and other videos', 'MP3', 'WAV', 'M4A', 'AAC', 'OGG', 'OPUS', 'FLAC'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'MP3 (audio only)'],
    },
    perguntas: [
      {
        p: 'How do I replace the original sound with music?',
        r: 'Select the video clip and, in Audio → Volume, check Remove original sound (mute). Then add the music in Audio → Add.',
      },
      {
        p: 'What is ducking?',
        r: 'It’s when the music lowers automatically while the video or the voiceover has sound. To turn it on, select the music and check Lower automatically when someone speaks (ducking) in Audio → Volume.',
      },
      {
        p: 'The song is shorter than the video. What do I do?',
        r: 'Check Repeat (loop): it plays again from the start until the end of the item on the timeline. Pull the item’s edge on the track to where the music should end and use the sound’s Fade out to finish smoothly.',
      },
      {
        p: 'Can I download just the audio of my edit?',
        r: 'Yes. In Audio → General, click Download sound only (MP3), or choose MP3 in the export window. You get the mix of the clips’ sound with the music, effects and voiceover.',
      },
      {
        p: 'Can I use any song?',
        r: 'To publish, use your own music, royalty-free music or songs you have a license to use. Platforms like YouTube and Instagram may mute or block videos with copyrighted music.',
      },
    ],
    relacionadas: ['audio/editor', 'audio/gravador', 'audio/melhorar-voz', 'video/texto', 'audio/baixar', 'video/editor'],
  },

  'video/filtros': {
    palavraChave: 'video filters',
    intencoes: [
      'brighten a dark video',
      'make a video black and white',
      'vintage filter for video',
      'color correct video online',
      'increase video contrast and saturation',
    ],
    sobre: [
      'Apply a preset filter to your video or correct the picture by hand. Filters come in groups like Cinema, Vintage, B&W, Cool, Warm and Dramatic, each with adjustable intensity. In Custom, there are controls for light (exposure, brightness, contrast, shadows, highlights), color (temperature, saturation, vibrance), tones and detail (sharpness, vignette).',
      'You see the result live in the preview, and the exported file looks the same. The page opens the video editor in Filters; the video is processed in your browser and never leaves your device. For effects like VHS, glitch and grain, use the Effects tool, right below in the sidebar.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'In Filters → Presets, click a filter and adjust the Intensity.',
      'To correct it by hand, open Custom and adjust Light, Color, Tones or Detail. Double-click a control to reset it to zero.',
      'Click Export and download the video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'How do I brighten a dark video?',
        r: 'In Filters → Custom → Light, increase Exposure or Shadows. Shadows brightens only the dark areas without blowing out the bright ones. If the picture looks flat, raise the Contrast a little.',
      },
      {
        p: 'Does the filter apply to every clip?',
        r: 'The filter applies to the selected clip. For the same look on the whole video, create an adjustment layer in Elements → Adjustment → Whole video and choose the filter on it: it applies to everything below it.',
      },
      {
        p: 'Can I apply the filter to just one section?',
        r: 'Yes. Create an adjustment layer in Elements → Adjustment → At playhead and pull its edges on the timeline. The filter only applies while the layer is showing, and Adjustment strength controls the intensity.',
      },
      {
        p: 'How do I make the video black and white?',
        r: 'Choose a filter from the B&W group, like Noir or High contrast, or, in Custom → Color, set Black and white to 100%.',
      },
    ],
    relacionadas: ['imagem/filtros', 'video/fundo-verde', 'video/velocidade', 'video/texto', 'video/editor'],
  },

  'video/censurar': {
    palavraChave: 'blur a face',
    intencoes: [
      'blur face in video',
      'blur license plate in video',
      'pixelate face in video',
      'hide personal information in a video',
      'censor part of a video',
    ],
    sobre: [
      'Hide faces, license plates, screens with personal data and any area that shouldn’t be seen. The area can be pixelated, blurred, covered with a solid color bar or with frosted glass, shaped as a rectangle, rounded rectangle or ellipse, and it only appears during the part you choose.',
      'The video is processed in your browser, so sensitive footage isn’t sent to any server. The page opens the video editor in Elements → Censor; each censored area sits on a timeline track, like a text, and can be moved and stretched.',
    ],
    passos: [
      'Click Choose files and open the video.',
      'Move the playhead to where the face or plate appears and click New censor.',
      'Drag the area over what you want to hide and choose the style (Pixelate, Blur, Bar or Frosted glass), the shape and the Intensity.',
      'On the timeline, pull the censor’s edges to cover the right section and click Export.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: 'Does the blur follow the face when the person moves?',
        r: 'Not automatically: the area stays where you put it. If the person walks around, split the censor into pieces (Split here, in the Trim panel) and reposition each one, or use a larger area that covers the whole path.',
      },
      {
        p: 'Can someone remove the blur from the exported video?',
        r: 'The area is burned into the picture of the exported file. Even so, pixelation or blur at low intensity can leave a face recognizable: raise the Intensity or use the Bar, which covers it completely.',
      },
      {
        p: 'Can I censor several areas at once?',
        r: 'Yes. Each click on New censor creates another area, with its own style, shape and timing. You can also right-click the video and choose Censor here.',
      },
      {
        p: 'What about bleeping a swear word in the audio?',
        r: 'The censor only hides the picture. For the sound, use Audio → By section: add volume points around the word and bring the volume down to zero between them.',
      },
    ],
    relacionadas: ['imagem/pixelar', 'video/recortar', 'video/texto', 'imagem/metadados', 'video/editor'],
  },

  'video/fundo-verde': {
    palavraChave: 'remove the green screen',
    intencoes: [
      'chroma key online',
      'remove green screen from video',
      'change video background',
      'put an image behind a person in a video',
      'blue screen chroma key',
    ],
    sobre: [
      'Remove the green background from a video and put something else in its place: an image, another video (which loops), a color or a blurred copy of the video itself. It also works with blue, white, black or any other solid background, chosen with the color picker or, in browsers that offer it, the eyedropper.',
      'The color is removed frame by frame on your device, the same in the preview and in the final file, without uploading anything. The page opens the video editor in Background. To place the keyed-out person over another video in the project, put the green screen video on a track above it and turn on chroma key there.',
    ],
    passos: [
      'Click Choose files and open the video recorded against a green screen.',
      'In Background → Remove color, click Green (or another color, or Pick to use the eyedropper) and adjust Tolerance, Edge softness and Remove color spill.',
      'In New background, choose what goes in its place: Color, Image, Video or Blurred. For Image or Video, click Choose.',
      'Click Export and download the video.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI and others', 'JPG, PNG or WebP (new background)'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'GIF'],
    },
    perguntas: [
      {
        p: 'There’s green left on the edges or in the hair. How do I fix it?',
        r: 'Increase Remove color spill, which removes the green that bleeds into hair and edges, and raise Edge softness a little. If some background remains, increase the Tolerance; if parts of the person start to disappear, lower it.',
      },
      {
        p: 'Does it work without a green screen, with any background?',
        r: 'Chroma key removes a solid color: it works with a green or blue screen, or an evenly colored, well-lit wall. A background with objects or several colors won’t come out completely.',
      },
      {
        p: 'Can I put the keyed-out person on top of another video?',
        r: 'Yes. Keep the background video on the main track and place the green screen video above it, in Elements → Image. Select it, turn on chroma key in Background and move or resize the person right in the preview.',
      },
      {
        p: 'What does the Blurred option do?',
        r: 'Instead of replacing the background, it uses a blurred copy of the video itself behind the person, like a camera with a blurry background. The strength of the effect is in Background blur.',
      },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/desfocar-fundo', 'video/filtros', 'video/recortar', 'video/editor'],
  },

  'video/juntar-dividir': {
    palavraChave: 'merge videos',
    intencoes: [
      'combine videos into one',
      'split video into parts for stories',
      'split a video every 60 seconds',
      'join videos of different sizes',
      'cut a long video into parts',
    ],
    sobre: [
      'Merge up to 20 videos into one, in the order you choose, even if they have different sizes, aspect ratios or frame rates: each one is fitted to the final size with black bars, without stretching. Videos without sound get silence, so the audio of the others stays in sync.',
      'Or split a video into parts: equal parts, every so many seconds (60 for 1-minute Stories, for example) or at the times you type. Everything runs in WebAssembly in your browser, without uploading the file. To build an edit with transitions, text and music, use the video editor.',
    ],
    passos: [
      'Choose Merge or Split at the top of the tool.',
      'To merge, add two or more videos, reorder them with the arrows, choose the Final video size and click Merge videos.',
      'To split, open the video, choose How to split (Into equal parts, Every X seconds or At times) and click Split video.',
      'Download the result: the parts come one by one or all together with Download all (.zip).',
    ],
    formatos: { entrada: VIDEOS_ENTRADA, saida: ['MP4', 'MOV', 'MKV', 'WebM', 'ZIP (with the parts)'] },
    perguntas: [
      {
        p: 'Can I merge a vertical video with a horizontal one?',
        r: 'Yes. In Final video size, choose Same as the first video or a fixed size, like 1080×1920 (vertical) or 1920×1080 (horizontal). Videos with a different shape get black bars, without stretching.',
      },
      {
        p: 'Why does merging take a while?',
        r: 'To join different videos, each one is converted to the same size, 30 frames per second and the same audio format, all in WebAssembly on your device. Long videos can take a few minutes.',
      },
      {
        p: 'What is “Exact cut to the second”?',
        r: 'When it’s off, splitting is instant because nothing is re-encoded, but each cut lands on the nearest keyframe, up to about 2 seconds off. When it’s on, the video is re-encoded as MP4: the cut is precise, but slower.',
      },
      {
        p: 'How do I enter the times to split at?',
        r: 'In At times, type minutes and seconds separated by commas, like 0:30, 1:15, 2:40. Each time becomes a cut point, so three times make four parts.',
      },
      {
        p: 'How many parts can I create?',
        r: 'With equal parts, from 2 to 50. Every X seconds, up to 200 parts. All of them can be downloaded together in a ZIP.',
      },
    ],
    relacionadas: ['video/cortar', 'video/editor', 'video/comprimir', 'audio/juntar-dividir', 'pdf/unir'],
  },
}
