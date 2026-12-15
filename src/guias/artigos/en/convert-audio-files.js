export default {
  intro: [
    'Converting audio changes the format the sound is stored in, but the final quality can never be better than the source file. The short answer: MP3 when the file needs to play anywhere, M4A (AAC) when you want a smaller file that sounds the same, WAV or FLAC for editing and archiving, and OPUS for voice.',
    'Below you’ll find the difference between lossy and lossless formats, why turning MP3 into WAV doesn’t improve anything, what bitrate to choose, and how to trim, adjust the volume and convert in your browser, without uploading the file anywhere.',
  ],
  secoes: [
    {
      titulo: 'Lossy vs lossless: the difference that decides everything',
      blocos: [
        { p: 'MP3, AAC (the audio inside M4A), OGG Vorbis and OPUS are lossy formats: to keep the file small, the encoder throws away parts of the sound the ear barely notices. At a reasonable bitrate, most people can’t hear the difference in everyday listening, but what was thrown away doesn’t come back.' },
        { p: 'FLAC is lossless: it compresses like a ZIP file, and the decoded sound is identical to the original. WAV usually doesn’t compress at all: it stores the audio samples as they are, which is why it’s so large.' },
        { p: 'Every time audio is encoded in a lossy format, it loses a little more. Converting MP3 to M4A and then back to MP3 adds up two rounds of loss. So whenever you can, start from the file closest to the original: the WAV recording, the FLAC, or the file that came from the source.' },
        { h3: 'Why MP3 to WAV doesn’t bring the quality back' },
        { p: 'When you convert an MP3 to WAV, the converter decodes the MP3, with the losses it already has, and saves that sound uncompressed. The WAV comes out sounding exactly like the MP3, just much bigger: a 128 kbps MP3 becomes a 16-bit, 44.1 kHz stereo WAV of about 1,411 kbps, around eleven times the size, with no audible gain.' },
        { p: 'Converting to WAV makes sense when a program only accepts WAV, or when you’ll edit the audio in several stages and don’t want to add losses along the way. For listening, there’s no advantage.' },
        { dica: 'The same goes for FLAC: a FLAC made from an MP3 is lossless relative to the MP3, not to the original recording.' },
      ],
    },
    {
      titulo: 'Which format to use when',
      blocos: [
        {
          tabela: {
            colunas: ['Format', 'Type', 'When to use it', 'Watch out'],
            linhas: [
              ['MP3', 'Lossy', 'Playing on any device: car stereos, older players, sending to anyone', 'Larger than AAC and OPUS at the same quality'],
              ['M4A (AAC)', 'Lossy', 'Listening on your phone and computer with smaller files; standard on Apple devices', 'Some older devices can’t play it'],
              ['AAC', 'Lossy', 'When a program asks for a raw .aac file', 'Less common than M4A, which sounds the same'],
              ['WAV', 'Uncompressed', 'Editing, or delivering to a program or studio that requires WAV', 'Large files'],
              ['FLAC', 'Lossless', 'Archiving music and recordings at full quality, taking less space than WAV', 'Not every player or device supports it'],
              ['OGG (Vorbis)', 'Lossy', 'Websites, games and programs that use open formats', 'Spotty support on devices and car stereos'],
              ['OPUS', 'Lossy', 'Voice, podcasts and messages; performs well at low bitrates', 'Older players may not open it'],
            ],
          },
        },
        { p: 'When in doubt, use MP3 to send to someone and FLAC or WAV to keep the original. If your phone and computer play M4A, it gives you the same sound as MP3 in a smaller file. OPUS is the format of WhatsApp voice messages and handles speech well even at low quality.' },
        { p: 'For audio from video, the choice is the same: the converter pulls the sound out of an MP4, MOV or MKV and saves it in any of these formats.' },
      ],
    },
    {
      titulo: 'Bitrate: how much to choose',
      blocos: [
        { p: 'In lossy formats, the bitrate is how many kilobits per second the encoder can use. A higher bitrate means less sound thrown away and a bigger file. The size is easy to estimate: bitrate times duration. One minute at 128 kbps takes about 1 MB; at 192 kbps, about 1.4 MB; at 320 kbps, about 2.4 MB.' },
        { p: 'In the converter, the “Audio quality” setting offers:' },
        {
          lista: [
            '96 kbps: voice and podcasts. Speech stays clear; music starts to lose its brightness.',
            '128 kbps: good for everyday listening.',
            '192 kbps: the default, a good balance for music.',
            '256 kbps: for those who want some quality headroom.',
            '320 kbps: the maximum for MP3. For OPUS, the maximum applied is 256 kbps.',
          ],
        },
        { p: 'Choosing a higher bitrate than the source doesn’t help: a 128 kbps MP3 converted at 320 kbps gets bigger, not better. In general, AAC and OPUS keep more quality than MP3 at the same bitrate, so you can use a slightly lower value with them.' },
        { p: 'WAV and FLAC don’t have this setting, because they don’t throw anything away. In the converter, WAV comes out at 16 bits, CD resolution. If you need 24 bits or a different sample rate, use the download dialog in the audio editor, described below.' },
      ],
    },
    {
      titulo: 'How to convert in your browser',
      blocos: [
        { p: '[Convert Files](/convert) accepts MP3, WAV, M4A, AAC, FLAC, OGG, OPUS, WMA, AIFF and AMR, plus videos you want just the sound from. The real file type is detected from its content, not just the extension, and the conversion happens on your device.' },
        {
          passos: [
            'Click “Choose files”, drag the audio files onto the page or paste with Ctrl+V.',
            'Next to “to”, choose the output format. With several files, use “Convert all to”.',
            'If you want, open “Conversion settings” and change the “Audio quality”.',
            'Click “Convert” and download each result, or all of them with “Download all (.zip)”.',
          ],
        },
        { p: 'You can convert up to 50 files at once. The size limit is your device’s memory: audio files up to about 1 GB.' },
        { ferramenta: 'converter', texto: 'Converts between MP3, M4A, AAC, WAV, FLAC, OGG and OPUS, and extracts the sound from videos.' },
      ],
    },
    {
      titulo: 'Trim and adjust the volume before saving',
      blocos: [
        { p: 'If the audio needs trimming or a volume adjustment, do it before choosing the final format and export only once, preferably from the original file. That way the sound goes through a single lossy encoding instead of several.' },
        { h3: 'Trim a section' },
        { p: 'In [Trim Audio](/audio/trim), drag across the waveform to select a section, or use the I and O keys and the “Start” and “End” fields for exact times. “Keep only” keeps just the selection, “Delete” removes the section and joins the rest, and “Mute” silences the section without changing the length. When downloading, the “Selection only” option creates a file with just that part.' },
        { ferramenta: 'audio/cortar', texto: 'To remove the beginning, the end or a mistake in the middle of a recording.' },
        { h3: 'Adjust the volume' },
        { p: 'In [Increase Volume](/audio/volume), “Clip gain” goes from −40 to +24 dB, and there are fade in and fade out in seconds. To set the overall level, “Normalize” brings the peak to a limit or the perceived loudness to a target in LUFS: −14 is common for music on streaming services, −16 for podcasts and −23 for TV. A limiter keeps the sound from clipping, but too much gain kills the dynamics; in that case, normalizing by LUFS usually sounds better.' },
        { ferramenta: 'audio/volume', texto: 'For recordings that are too quiet, fades and matching volume across files.' },
        { h3: 'Full control when downloading' },
        { p: 'Both pages above open the [Audio Editor](/audio/editor), which can also combine files on tracks, apply effects and clean up noise. In the “Download” dialog, you choose the format and quality, with the estimated size of each option, whether the file comes out in stereo or mono, the sample rate, 16- or 24-bit resolution for WAV and FLAC (or 32-bit float for WAV), and whether the final volume should be normalized.' },
        { ferramenta: 'audio/editor', texto: 'To edit and export with every format setting in a single pass.' },
        { dica: 'For a voice recording made with a single microphone, saving in mono makes the file smaller with no noticeable difference.' },
      ],
    },
  ],
}
