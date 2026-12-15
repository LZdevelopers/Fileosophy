export default {
  intro: [
    'Every platform has its own preferences, and the numbers change often: length and size limits that applied last year may no longer apply today. What stays stable are the essentials: the screen’s aspect ratio, the MP4 format, and making sure you don’t send a file that’s longer or larger than the destination accepts.',
    'This guide explains those choices and a four-step path to get your video ready: trim what you don’t need, crop and frame it, compress it when there’s a size limit, and convert it when the format isn’t accepted. You can do all of it in your browser, without uploading the video.',
  ],
  secoes: [
    {
      titulo: 'Aspect ratio: the choice that changes the framing',
      blocos: [
        { p: 'Aspect ratio is the relationship between the width and height of the picture. It decides whether the video fills the whole phone screen or shows up with bars around it. The most common ones:' },
        {
          tabela: {
            colunas: ['Aspect ratio', 'Example in pixels', 'Where it’s usually used'],
            linhas: [
              ['9:16 (vertical)', '1080 × 1920', 'Reels, TikTok, Shorts, stories and WhatsApp status'],
              ['4:5 (nearly vertical)', '1080 × 1350', 'Instagram feed, taking up more of the screen than a square'],
              ['1:1 (square)', '1080 × 1080', 'Feeds in general; works reasonably well almost everywhere'],
              ['16:9 (landscape)', '1920 × 1080', 'Regular YouTube, TV and computers'],
            ],
          },
        },
        { p: 'Platforms accept other aspect ratios, but then they decide what to do on their own: add black bars, blur the edges or crop the picture. Deciding the framing beforehand keeps a face or a caption from getting cut off.' },
        { p: 'In vertical formats, the app draws buttons, captions and the username on top of the video, mostly along the bottom and the right side. Keep text, logos and faces away from those edges.' },
        { p: 'About resolution: 1080 pixels on the short side is the most common standard and works well for all of these platforms. Uploading at a higher resolution doesn’t guarantee a better result, because the platform recompresses the video after you upload it.' },
      ],
    },
    {
      titulo: 'Length, file size and format',
      blocos: [
        { p: 'Short-form video formats have a maximum length, and the platforms themselves have changed that limit several times. WhatsApp status has a limit too, and long videos may be cut or rejected. Since these numbers change, check in the app when you post, instead of relying on a number you memorized.' },
        { p: 'File size works in a similar way. Social networks usually accept large files and recompress everything on their end. The tight limits show up in messages, email attachments and upload forms, and that’s where compression makes a difference.' },
        { h3: 'Why MP4' },
        { p: 'An MP4 with H.264 video and AAC audio opens on practically any phone, computer and social network. Other formats take more work: iPhone MOV files often come in HEVC (H.265), which some programs and computers can’t open; MKV, AVI and WMV are often rejected on upload; WebM works well on the web, but not always in apps. When in doubt, deliver MP4.' },
        { p: 'Frame rate matters too. 30 frames per second is the standard and works for most videos. 60 makes motion smoother, which helps with gaming and sports, but it increases the file size and the export time.' },
      ],
    },
    {
      titulo: 'Step 1: trim what you don’t need',
      blocos: [
        { p: 'Start with trimming. A shorter video holds attention better, fits more comfortably within length limits and makes a smaller file in every step that follows.' },
        { p: 'In [Trim Video](/video/trim), move the timeline playhead to the cut point and use “Trim before” (Q) to remove the beginning or “Trim after” (W) to remove the end. To remove a section from the middle, split the clip with “Split” (S) at its start and end, select that piece and use “Delete clip”. To cut at the exact second, type the times in “From” and “To”. A short fade in or fade out smooths the beginning and the end.' },
        { ferramenta: 'video/cortar', texto: 'To remove the beginning, the end or sections from the middle of the video.' },
      ],
    },
    {
      titulo: 'Step 2: crop and frame',
      blocos: [
        { p: 'There are two different things here, and it’s worth not mixing them up. Cropping removes part of the picture: edges, black bars or a logo in the corner. Changing the screen format sets the aspect ratio of the final video, for example to turn a landscape video into a vertical one.' },
        {
          lista: [
            'To crop: in [Crop Video](/video/crop), choose the crop ratio (Free, 16:9, 9:16, 1:1, 4:5 or 4:3), adjust the rectangle over the video and click “Apply”. Without “Apply”, the crop is discarded.',
            'To change the screen format: in Media → Project, choose 9:16, 16:9, 1:1, 4:5 or another option. Then, in Transform → Position, use “Fill” to cover the whole screen or “Fit” with the “Blurred” background to show the entire video.',
          ],
        },
        { p: 'When you take a landscape video to 9:16 with “Fill”, only about a third of the original width stays visible. Drag the framing to what matters in the scene. If the action takes up the whole frame, the blurred background is usually the safer choice.' },
        { p: 'Cropping always costs resolution, because the part you keep has fewer pixels than the full frame. Exporting at a higher resolution makes the file bigger, but doesn’t bring back detail.' },
        { p: 'The trim and crop pages open the same [Video Editor](/video/editor). Do both in the same project and click “Export” only once, choosing MP4. To export, your browser needs to be able to encode video; if yours can’t, the editor warns you beforehand.' },
        { ferramenta: 'video/recortar', texto: 'To remove edges and frame the video at a fixed aspect ratio.' },
      ],
    },
    {
      titulo: 'Steps 3 and 4: compress and convert',
      blocos: [
        { h3: 'Compress when there’s a size limit' },
        { p: 'In [Compress Video](/video/compress), choose a level or a target size. “Light” keeps up to 1080p at high quality, “Recommended” goes up to 720p and “Strong” goes up to 480p, producing the smallest file. With “Target size”, you type the limit in MB and the quality is calculated from the video’s length; if it’s too long to fit, the page warns you, and then you need to trim more or accept a higher limit. The result comes out as MP4 with H.264, and if it ends up larger than the original, the original is kept.' },
        { p: 'For networks that recompress video, compressing heavily before uploading usually makes the result worse: the video loses quality twice. Save compression for when there’s an actual limit, like in a message, an email or an upload form.' },
        { ferramenta: 'video/comprimir', texto: 'To make the video fit a size limit in MB.' },
        { h3: 'Convert when the format isn’t accepted' },
        { p: 'If the video is already fine but the platform or app rejects the file, the [converter](/convert) turns MOV, MKV, AVI, WMV, WebM and others into MP4, preferring H.264. In the conversion settings, “Quality” goes from Lowest to Highest, and “Resolution” can keep the original or scale down to 1080p, 720p, 480p or 360p. The video is never scaled up: if it’s already smaller, it stays as it is. Videos up to about 2 GB are accepted.' },
        { ferramenta: 'converter', texto: 'To turn MOV, MKV, AVI and others into MP4.' },
        { dica: 'Every new encoding costs a little quality. If you exported from the editor as MP4 and the file already fits the limit, you don’t need to convert or compress it again.' },
      ],
    },
    {
      titulo: 'Before you post',
      blocos: [
        {
          lista: [
            'Does the aspect ratio match where the video will appear?',
            'Are text and faces away from the edges the app covers?',
            'Is the length within the platform’s current limit?',
            'Is the file an MP4, and does it fit the destination’s size limit, if there is one?',
            'Did you watch the final file, with sound, from start to finish?',
          ],
        },
        { p: 'Also keep a copy of the video at the best quality you have. If the platform changes its rules or you need to post somewhere else, that’s the version to start from, not one that’s already been compressed.' },
      ],
    },
  ],
}
