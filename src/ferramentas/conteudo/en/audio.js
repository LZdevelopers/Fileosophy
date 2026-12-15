/**
 * Audio page content in English (see ../README.md, "Outras línguas").
 * Same tools, structure, `formatos` and `relacionadas` as ../audio.js.
 */

const SAIDA_AUDIO = ['MP3', 'M4A', 'AAC', 'OGG', 'OPUS', 'WAV', 'FLAC']
const ENTRADA_AUDIO = ['MP3', 'WAV', 'FLAC', 'OGG', 'OPUS', 'AAC', 'M4A', 'WMA', 'AIFF', 'AMR', 'WEBA']
const ENTRADA_VIDEO = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI']
const FORMATOS_EDITOR = { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: SAIDA_AUDIO }

export default {
  'audio/baixar': {
    palavraChave: 'download music from youtube',
    intencoes: ['youtube to mp3', 'download tiktok audio', 'convert youtube video to mp3', 'download podcast from youtube'],
    sobre: [
      'Paste the link to a YouTube video (Shorts and YouTube Music included) or a TikTok and download just the audio, as MP3 or M4A. The page recognizes the platform from the address, shows the title, channel and length, and lists the audio options with the approximate size of each. Use it to save a song, a lecture or a podcast episode to listen to offline.',
      'The link goes through our server, which fetches the file from the platform and passes it on to you; nothing is stored. The MP3 conversion happens in your browser. When YouTube blocks our server, the options may come from a partner service, which prepares the file elsewhere and hands your browser a link to save it.',
    ],
    passos: [
      'Copy the video link on YouTube or TikTok (Share → Copy link).',
      'Paste it into the field or click “Paste”: the search starts on its own. If you prefer, click “Search”.',
      'In the “Audio only (MP3)” tab, pick the option you want and click “Download”.',
      'For options that show a progress bar, like MP3, wait for it to finish: the file saves automatically to your downloads folder.',
    ],
    formatos: { entrada: ['YouTube link', 'TikTok link'], saida: ['MP3', 'M4A', 'WebM (Opus)', 'MP4'] },
    perguntas: [
      { p: 'Can I download the video too?', r: 'Yes. In the results, the “Video (MP4)” tab lists the qualities available for that video. It’s the same tool as Download Video, which here opens on the audio tab.' },
      { p: 'Can I use what I download however I want?', r: 'Not necessarily. Copyright still applies: only download your own videos or content you have permission to use, and follow YouTube’s and TikTok’s terms of service.' },
      { p: 'What’s the difference between MP3 and M4A?', r: 'MP3 plays on any device and is built in your browser from the original audio. M4A, when it appears, is the AAC audio exactly as the platform delivers it, with no conversion, and is usually smaller.' },
      { p: 'Why can’t some videos be downloaded?', r: 'Private or age-restricted videos, live streams that are still on air and YouTube videos longer than 2 hours are left out. Sometimes the platform also blocks our server for a while; the page explains why and offers to open the video on the platform.' },
      { p: 'Are the link or the file stored?', r: 'No. The link goes through our server only to fetch the audio, and the data goes straight to your browser. When a partner service prepares the file, it receives the requested video and returns a download link.' },
    ],
    relacionadas: ['video/baixar', 'audio/cortar', 'audio/tags', 'audio/editor', 'converter'],
  },

  'audio/editor': {
    palavraChave: 'online audio editor',
    intencoes: ['edit audio in browser', 'multitrack audio editor online', 'mix voice and music', 'edit a podcast online'],
    sobre: [
      'The audio editor works with multiple tracks on a timeline: you cut, copy, paste and split sections, join files in sequence or on separate tracks, and mix it all with volume, pan, mute and solo. You can also change speed and pitch, apply voice effects, EQ and noise cleanup, and record from your mic straight onto a track.',
      'Everything is processed on your device: the file never leaves your browser. It opens MP3, WAV, FLAC, OGG, M4A and other audio formats, plus the sound from videos. When you’re done, download the mix, just the selection or a single track as MP3, M4A, AAC, OGG, OPUS, WAV or FLAC, with the option to normalize the volume.',
    ],
    passos: [
      'Click “Choose audio”, drag files onto the timeline or click “Record”.',
      'Pick a tool in the left column (Edit, Volume, Tempo and pitch, Voice, Effects, EQ, Cleanup, Record or Mixer) and adjust the options in the panel on the right.',
      'Listen with the play button; the “A/B” button plays the audio without any effects, so you can compare.',
      'Click “Download”, choose what to download, the format and the quality, and confirm.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'How many audio files can I open at once?', r: 'Several: when you choose more than one file, they go in sequence on the same track. The limit is the browser’s memory: the whole project holds about 1 hour and 50 minutes of stereo audio.' },
      { p: 'How do I put background music under a voiceover?', r: 'In Edit → Merge, use “On tracks” to open each file on its own track. Then, in the Mixer, lower the music track’s volume and, if you like, adjust the pan.' },
      { p: 'What ends up in the final file?', r: 'Exactly what you hear: cuts, effects, volumes, mute and solo, plus the master limiter, which holds peaks at −0.3 dB. In the download window, you can normalize the final volume to −14, −16 or −23 LUFS.' },
      { p: 'Can I undo a change?', r: 'Yes. Ctrl+Z undoes and Ctrl+Shift+Z redoes; both buttons are also at the top of the editor.' },
      { p: 'Is my audio uploaded to a server?', r: 'No. Reading the file, the effects and creating the final file all run in your browser; the audio never leaves your device.' },
    ],
    relacionadas: ['audio/gravador', 'audio/melhorar-voz', 'audio/juntar-dividir', 'video/musica', 'audio/tags'],
  },

  'audio/cortar': {
    palavraChave: 'trim audio',
    intencoes: ['cut a song online', 'mp3 cutter', 'make a ringtone from a song', 'remove a part of an audio file'],
    sobre: [
      'Open a song or recording, drag across the waveform to select a section and decide what to do with it: delete it and join what’s left, silence it, copy it somewhere else, or keep only the selection and discard the rest. Use it to cut the start and end of a recording, remove a mistake in the middle of speech or pull out a song’s chorus to use as a ringtone.',
      'The page opens the audio editor in Edit, so volume, fades, effects and other adjustments are one click away. The trimming happens in your browser and the file never leaves your device. When you’re done, download as MP3, M4A, AAC, OGG, OPUS, WAV or FLAC.',
    ],
    passos: [
      'Click “Choose audio” and open the song or recording.',
      'Drag across the waveform to select the section. The I and O keys mark the start and end at the playhead, and the “Start” and “End” fields accept exact times.',
      'Click “Keep only” to keep just the selection, or “Delete” to remove the section and join the rest.',
      'Click “Download” and choose the format.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'How do I make a ringtone from part of a song?', r: 'Select the section, click “Keep only” and, if you like, add a fade in and fade out in Volume. Then download as MP3 or M4A and pick the file in your phone’s sound settings.' },
      { p: 'What’s the difference between Delete and Mute?', r: '“Delete” removes the section and pulls up what comes after it, so the audio gets shorter. “Mute” silences the section in place, without changing the length.' },
      { p: 'Can I remove all the pauses from a recording at once?', r: 'Yes. In Edit → Silence, choose “Start and end” or “All pauses”, set what counts as silence and click “Remove silence”. Pauses in the middle keep a 0.1 s breather on each side.' },
      { p: 'Can I download just the selected section without cutting the rest?', r: 'Yes. With a section selected, the download window offers “Selection only”, which creates a file with just that part.' },
    ],
    relacionadas: ['audio/juntar-dividir', 'audio/volume', 'audio/editor', 'video/cortar', 'audio/tags'],
  },

  'audio/velocidade': {
    palavraChave: 'change the speed and pitch of audio',
    intencoes: ['speed up audio without changing pitch', 'slow down a song to learn it by ear', 'change the key of a song', 'make audio an exact length', 'nightcore effect'],
    sobre: [
      'Change the speed of an audio file from 0.1× to 10× without changing the pitch, or raise and lower the pitch in semitones and cents without touching the length. You can also type the length you want and let the editor work out the speed. Use it to speed up lectures and long recordings, slow down a song to learn it by ear or change the key to sing along.',
      'The page opens the audio editor in Tempo and pitch. The setting applies per clip: to change just one section, split it first and adjust only that piece. Trimming, volume and effects are still at hand, and everything is processed in your browser without uploading the file.',
    ],
    passos: [
      'Click “Choose audio” and open the file.',
      'Click the clip on the timeline and adjust the Speed, use the shortcuts from 0.5× to 2× or type the Length you want.',
      'To change the pitch, adjust “Semitones” and, if needed, “Cents (fine tuning)”.',
      'Click “Play clip” to check it and “Download” to save.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Does the voice get squeaky when I speed it up?', r: 'Not by default: the speed changes and the pitch stays the same. If you want the tape or record effect, where faster sounds higher, check “Pitch follows speed (tape effect)”.' },
      { p: 'How do I change the pitch of a voice without the chipmunk sound?', r: 'The pitch control in Tempo and pitch works well for music. For voice, use the “Pitch shift” effect in the Voice panel, which preserves formants and keeps the tone more natural.' },
      { p: 'How many semitones make an octave?', r: 'Twelve. The control goes from −24 to +24 semitones, and cents, from −99 to +99, fine-tune between one semitone and the next, for example to match a recording that’s slightly out of tune.' },
      { p: 'Can I change the speed of just one part?', r: 'Yes. Select the section, press S to split at the edges of the selection and click the middle piece. The new speed applies only to it, and what comes after repositions on its own.' },
    ],
    relacionadas: ['audio/bpm', 'video/velocidade', 'audio/voz', 'audio/cortar', 'audio/editor'],
  },

  'audio/volume': {
    palavraChave: 'increase audio volume',
    intencoes: ['audio too quiet', 'normalize mp3 volume', 'add fade to a song', 'lower the volume of one part', 'normalize audio to −14 LUFS'],
    sobre: [
      'For recordings that are too quiet or songs that start abruptly: raise or lower a clip’s gain, from −40 to +24 dB, change the volume of just a selected section, and add a fade in and fade out. Normalization actually measures the sound and sets the level by peak or by loudness in LUFS, the measure used by streaming services.',
      'The page opens the audio editor in Volume. The master limiter stays on and keeps the sound from clipping when you turn it up. Trimming, effects and noise reduction are still at hand, and processing happens in your browser: the file never leaves your device.',
    ],
    passos: [
      'Click “Choose audio” and open the file.',
      'In Clip, adjust the “Clip gain” and, if you like, “Fade in” and “Fade out” in seconds.',
      'To change just one part, select the section on the waveform, open Section, set the “Section volume” and click “Apply to section”.',
      'To set the overall level, open Normalize, choose “Peak” or “Loudness (LUFS)”, click “Normalize” and then “Download”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'What’s the difference between peak and LUFS normalization?', r: 'With peak, the loudest point of the audio goes up to the limit you choose, but how loud it feels varies from file to file. With LUFS, the perceived loudness hits the target (−14 for streaming music, −16 for podcasts, −23 for TV) without going over the maximum peak.' },
      { p: 'Does turning the volume way up distort the sound?', r: 'The master limiter holds peaks at −0.3 dB, so the file doesn’t clip. With excessive gain, though, the limiter works too hard and the sound loses dynamics; in that case, normalize by LUFS instead.' },
      { p: 'Can I lower the volume of one part and leave the rest as is?', r: 'Yes. Select the section, open Volume → Section, choose the value in dB and click “Apply to section”. The edges get short ramps so the change doesn’t sound like a cut.' },
      { p: 'How do I make the audio fade out at the end?', r: 'Click the clip and set the “Fade out” in seconds. To make the fade cover exactly one section, select it and use “Fade out on section”.' },
    ],
    relacionadas: ['audio/melhorar-voz', 'audio/equalizador', 'audio/cortar', 'video/musica', 'audio/editor'],
  },

  'audio/voz': {
    palavraChave: 'voice changer',
    intencoes: ['robot voice effect', 'change the voice in a recording', 'make my voice deeper', 'radio voice effect', 'disguise voice in audio'],
    sobre: [
      'Pick a preset and hear it right away: Robot, Deep, High, Radio, Phone, Monster, Studio, Podcast, Vintage and Space. To go further, build your own combination from the voice effects, like megaphone, metallic, child, announcer, distorted, formants and pitch shift, and fine-tune each one in the chain.',
      'The page opens the audio editor in Voice. The effect can apply to a clip, the whole track or everything, or just to a selected section. You can record your voice in the editor itself, in Record. Processing happens in your browser: the recording never leaves your device.',
    ],
    passos: [
      'Click “Choose audio” to open a recording, or “Record” to record your voice.',
      'In Presets, click an effect: it replaces the target’s effects and starts playing right away.',
      'To combine effects, add them from “Voice effects” and adjust their order and controls in “Chain”.',
      'Compare with the “A/B” button and click “Download”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Does the effect work live, while I talk?', r: 'No. It’s applied to a recording or a file. You can record in the editor itself, in Record, and then choose the preset; the preview already plays with the effect.' },
      { p: 'Can I change the voice in just one part of the audio?', r: 'Yes. Select the section and check “Selected section only” before choosing the effect: the section becomes a separate clip and the rest keeps the original voice.' },
      { p: 'Can I save an effect combination to use later?', r: 'Yes. In Chain, give the combination a name and click “Save”. It’s stored in this browser and shows up in “My presets”.' },
      { p: 'What’s the difference between Pitch shift and Formants?', r: '“Pitch shift” raises or lowers the voice in semitones and cents without changing the length. “Formants” changes the timbre, the “size” of the voice, without touching the pitch. Combining the two can make the voice sound very different from the original.' },
    ],
    relacionadas: ['audio/efeitos', 'audio/gravador', 'audio/melhorar-voz', 'audio/velocidade', 'video/musica'],
  },

  'audio/equalizador': {
    palavraChave: 'online audio equalizer',
    intencoes: ['boost bass in a song', 'bass booster online', 'fix muffled voice audio', 'equalize audio', 'reduce treble'],
    sobre: [
      'The equalizer shows the frequency curve over the spectrum of what’s playing: drag the points to boost or cut bass, mids and treble and hear the change right away. There are two modes, parametric with 5 bands (type, frequency, gain and width for each) and graphic with 10 bands, plus presets like Bass boost, Clear voice, Podcast, Warm and Bright.',
      'The page opens the audio editor in EQ. Equalization can apply to a clip, a track, the whole mix or just a section, and it goes into the effects chain, where it combines with compressor, reverb and noise cleanup. Everything runs in your browser without uploading the file.',
    ],
    passos: [
      'Click “Choose audio” and open the song or recording.',
      'In “Apply to”, choose Clip, Track or All and, if you like, start from a preset.',
      'Drag the points on the curve, or switch to “Graphic (10)” and adjust each band, listening as it plays.',
      'Use the EQ bypass button to compare and click “Download”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'How do I boost the bass in a song?', r: 'Click the Bass boost preset or raise the points on the left of the curve, where the low frequencies are. If the overall volume gets too loud, lower the equalizer’s “Output gain”.' },
      { p: 'What’s the difference between parametric and graphic mode?', r: 'In parametric mode, each of the 5 bands has free frequency, gain and width, which helps fix a specific problem. Graphic mode has 10 fixed bands and you just raise or lower each one, like on a stereo.' },
      { p: 'How do I make a voice sound less muffled?', r: 'Try the Clear voice preset, which reduces muddy low end and brings out the presence range of speech. If there’s background noise, also use the Cleanup tool.' },
      { p: 'Does the equalizer apply to the whole audio?', r: 'You choose in “Apply to”: just the selected clip, the whole track or All, which is the mix. With a section selected, you can also equalize just that part.' },
    ],
    relacionadas: ['audio/efeitos', 'audio/volume', 'audio/melhorar-voz', 'audio/voz', 'audio/editor'],
  },

  'audio/efeitos': {
    palavraChave: 'audio effects',
    intencoes: ['add reverb to audio', 'echo effect online', 'audio compressor online', 'lo-fi effect', 'add distortion to audio'],
    sobre: [
      'A library of effects for music and voice: reverb, echo, delay, chorus, flanger, phaser, distortion, overdrive, bitcrusher, tremolo, vibrato, stereo widener, lo-fi and ring modulation. The EQ and dynamics tab has an equalizer, bass and treble boost, high-pass, low-pass and band-pass filters, compressor, limiter, noise gate, de-esser and expander.',
      'The effects form a chain: the sound goes through them in list order, and you can move each one up or down, bypass it to compare or remove it. The page opens the audio editor in Effects; the chain can apply to a clip, a track, the mix or a section. Processing happens in your browser.',
    ],
    passos: [
      'Click “Choose audio” and open the file.',
      'In “Apply to”, choose Clip, Track or All and click an effect in the library to add it.',
      'In “Chain”, adjust each effect’s controls and change the order with the arrows.',
      'Listen, compare with the “A/B” button and click “Download”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: 'Does the order of the effects change the result?', r: 'It does. The sound goes through the effects from top to bottom: reverb after distortion sounds different from distortion applied over reverb. Use the arrows in the chain to experiment.' },
      { p: 'Is the reverb or echo tail cut off when I download?', r: 'Not when you download the whole mix or a track: the reverb and echo tail is included in the file. If you download only the selection, the file ends at the end of the section.' },
      { p: 'What is the compressor for?', r: 'It reduces the difference between the loud and quiet parts, making a voice or instrument more even. It’s in the EQ and dynamics tab, along with the limiter, noise gate and de-esser, which reduces harsh “s” sounds.' },
      { p: 'How do I compare the sound with and without effects?', r: 'The “A/B” button, next to the playback controls, plays the audio without any effects. In the chain, each effect also has its own on/off button.' },
    ],
    relacionadas: ['audio/voz', 'audio/equalizador', 'audio/volume', 'audio/editor', 'video/musica'],
  },

  'audio/bpm': {
    palavraChave: 'find the bpm of a song',
    intencoes: ['bpm finder', 'bpm detector online', 'what is the tempo of this song', 'tap tempo', 'count beats per minute'],
    sobre: [
      'Upload a song and see its tempo in beats per minute (BPM), with a confidence level and alternatives like half, double and triplet relationships. The analysis looks for tempos between 40 and 240 BPM, marks on the waveform where the beats fall and tells you when the tempo changes during the song. Useful for DJs, musicians, people making workout playlists or editing video to the beat.',
      'Everything is analyzed in your browser: the song never leaves your device. The page accepts audio files and videos with music. To check the result, turn on the metronome over the song or tap along to the beat and compare.',
    ],
    passos: [
      'Choose the audio or video file: the BPM for the whole file appears on its own.',
      'To measure just one part, drag across the waveform or fill in “Start” and “End” and click “Analyze section”.',
      'Check “Metronome overlay” and press play to hear whether the beats line up.',
      'If you like, click the “Tap tempo” box (or press T) on each beat to compare, and click “Copy” to take the number with you.',
    ],
    formatos: { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: null },
    perguntas: [
      { p: 'Why do half and double the BPM show up?', r: 'In the same song, both 70 and 140 BPM can sound right, depending on how you count. The page shows the alternatives with how much support each one has; pick the one that matches your count.' },
      { p: 'What does “Uncertain result” mean?', r: 'That the beat isn’t regular enough, the sound has hardly any attacks or the tempo changes in that section. Select a steadier part and analyze again.' },
      { p: 'What’s the shortest section I can analyze?', r: 'The minimum is 4 seconds, but short sections give less certainty. For a solid result, use at least 15 to 20 seconds.' },
      { p: 'How does tap tempo work?', r: 'Click the box (or press T) on each beat. After 4 taps the BPM appears, compared with the analysis result. Stop for 2.5 seconds to start over.' },
    ],
    relacionadas: ['audio/velocidade', 'audio/cortar', 'audio/tags', 'audio/baixar', 'video/musica'],
  },

  'audio/gravador': {
    palavraChave: 'online voice recorder',
    intencoes: ['record voice with microphone', 'record audio on computer', 'record voiceover as mp3', 'record a voice memo'],
    sobre: [
      'Record with your computer’s or phone’s microphone using the browser’s own noise reduction, echo cancellation and automatic volume. You can pause and resume whenever you want, watch the mic level as you speak and make several recordings in a row, each with its own name. Useful for voiceovers, messages, rehearsals and podcast drafts.',
      'Recording happens in your browser and nothing is uploaded. Recordings stay only in this tab: download each one as MP3, M4A, AAC, OGG, OPUS, WAV or FLAC, download them all in a ZIP, or open them in the audio editor to trim and adjust.',
    ],
    passos: [
      'Click the red button (or press the space bar) and allow microphone access.',
      'Speak. The pause button pauses and resumes; the trash can discards the current recording.',
      'Click the stop button to save the recording to the list.',
      'Click “Download” and choose the format and quality, or “Edit” to open it in the audio editor.',
    ],
    formatos: { entrada: null, saida: SAIDA_AUDIO },
    perguntas: [
      { p: 'The browser won’t let me use the microphone. What do I do?', r: 'Click the lock next to the site’s address, allow the microphone and try again. If another program is using the microphone, close it first.' },
      { p: 'Can I choose which microphone to use?', r: 'Yes. After you grant permission the first time, if there’s more than one microphone, a “Microphone” option appears so you can choose between them.' },
      { p: 'When should I turn off noise reduction?', r: 'When recording music or ambient sound: noise reduction, echo cancellation and automatic volume are designed for speech and can alter instruments. Uncheck those options before you start.' },
      { p: 'Are my recordings saved?', r: 'They stay only in this browser tab and aren’t sent to any server. Download them or move them to the editor before closing the tab.' },
    ],
    relacionadas: ['audio/editor', 'audio/melhorar-voz', 'audio/voz', 'audio/cortar', 'audio/juntar-dividir'],
  },

  'audio/melhorar-voz': {
    palavraChave: 'remove background noise',
    intencoes: ['remove hiss from audio', 'clean up audio recording', 'improve voice quality in a video', 'reduce background noise online', 'normalize podcast volume'],
    sobre: [
      'For lectures, interviews, podcasts and voice messages recorded with noise: choose how strongly to reduce background noise, cut the low frequencies that bring wind and desk bumps, make the voice clearer, even out the quiet and loud parts of speech and set the final volume to the podcast standard (−16 LUFS) or the music standard (−14 LUFS).',
      'Before saving, generate a preview of the first 20 seconds and switch between Before and After while it plays. It also works with videos: the picture is copied as is and only the sound changes. Everything is processed in your browser, without uploading the file.',
    ],
    passos: [
      'Choose the audio or video file.',
      'In “Background noise”, choose Light, Medium or Strong and check the adjustments you want: “Cut low rumble”, “Clearer voice” and “Even out volume”.',
      'Click “Generate 20 s preview” and compare Before and After.',
      'Choose the format in “Save as” (audio only) and click “Clean and download”.',
    ],
    formatos: { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: [...SAIDA_AUDIO, 'MP4', 'MOV', 'MKV', 'WebM'] },
    perguntas: [
      { p: 'Which noise reduction level should I choose?', r: 'Light removes soft hiss without changing the voice. Medium works for fans, air conditioning and mic hiss. Strong is for loud noise but can make the voice sound a bit metallic; check it in the preview.' },
      { p: 'Does it work with video?', r: 'Yes. The picture is copied without re-encoding and only the audio is cleaned. MP4, MOV, MKV and WebM come out in the same format; other video types come out as MP4.' },
      { p: 'There’s still a constant electrical hum. What now?', r: 'Open the file in the audio editor and use Cleanup → “Remove hum”, which removes the power line frequency (60 Hz in the Americas, 50 Hz in Europe and Asia) and its harmonics. There you’ll also find click removal and clipping repair.' },
      { p: 'What does “Even out volume” do?', r: 'It applies a compressor that brings the quiet and loud parts of speech closer together, so quiet speakers don’t get lost. Combine it with “Final volume” so the level matches what platforms use.' },
    ],
    relacionadas: ['audio/editor', 'audio/gravador', 'audio/volume', 'audio/equalizador', 'video/musica'],
  },

  'audio/juntar-dividir': {
    palavraChave: 'merge audio files',
    intencoes: ['join mp3 files online', 'combine songs into one file', 'split a long audio file into parts', 'split an audiobook into chapters', 'audio splitter online'],
    sobre: [
      'In Merge, choose 2 to 50 audio files, put them in order and join them into a single file: back to back, with 1 or 2 seconds of silence between them, or with a smooth transition (2 s crossfade). The result comes out in the format and quality you choose.',
      'In Split, cut a long audio file at pauses, into equal parts, every X seconds or at the times you type. With MP3, M4A, AAC, OGG, OPUS, FLAC and WAV, the parts keep the original format and quality, with no re-encoding, and can be downloaded one by one or in a ZIP. Everything happens in your browser.',
    ],
    passos: [
      'In “What do you want to do?”, choose Merge or Split.',
      'To merge, add the files, set the order in the list and choose what goes “Between tracks”.',
      'To split, choose the file and the mode in “How to split”: At pauses, Equal parts, Every X s or At times.',
      'Click “Merge audio” or “Split audio” and download the result.',
    ],
    formatos: { entrada: ENTRADA_AUDIO, saida: SAIDA_AUDIO },
    perguntas: [
      { p: 'Does splitting audio lose quality?', r: 'Not with MP3, M4A, AAC, OGG, OPUS, FLAC and WAV: the parts are copied without re-encoding. Other formats, like WMA and AMR, come out as MP3 at 192 kbps.' },
      { p: 'What about merging, does it lose quality?', r: 'Merging creates a new file in the format you choose. To lose nothing, choose WAV or FLAC; for MP3, use a high quality like 256 or 320 kbps.' },
      { p: 'How does splitting at pauses work?', r: 'The tool finds the silent sections and cuts in the middle of each pause that lasts at least the time you set. If you get too many or too few parts, adjust “Minimum pause to cut” and “What counts as silence”.' },
      { p: 'How do I type the cut times?', r: 'In At times, write minutes:seconds separated by commas, like 0:30, 1:15, 2:40. Each time becomes the start of a new part.' },
      { p: 'Do the files need to be the same format to merge?', r: 'No. You can mix MP3, WAV, M4A, FLAC and others: they’re all converted to 44.1 kHz stereo before being joined.' },
    ],
    relacionadas: ['audio/cortar', 'audio/editor', 'video/juntar-dividir', 'audio/tags', 'compactados/extrair'],
  },

  'audio/tags': {
    palavraChave: 'edit music tags',
    intencoes: ['add album art to mp3', 'change artist name on a song', 'id3 tag editor online', 'remove metadata from mp3', 'fix album info'],
    sobre: [
      'Open a song and edit the information that shows up in the player: title, artist, album, album artist, year, track number, genre, composer and comment. With MP3, M4A and FLAC you can also add, replace or remove the album cover. The tags the file already has are read and filled in for you.',
      'The audio isn’t re-encoded: only the information changes, and the sound stays identical. The cover is saved as JPEG or PNG up to 1400 px. Everything happens in your browser; the file never leaves your device.',
    ],
    passos: [
      'Choose the song in MP3, M4A, FLAC, OGG, OPUS or WAV.',
      'Check the tags that were read and change the fields you want.',
      'Click “Add cover” or “Replace cover” and choose an image (MP3, M4A and FLAC only).',
      'Click “Save and download”.',
    ],
    formatos: { entrada: ['MP3', 'M4A', 'FLAC', 'OGG', 'OPUS', 'WAV'], saida: ['MP3', 'M4A', 'FLAC', 'OGG', 'OPUS', 'WAV'] },
    perguntas: [
      { p: 'Why isn’t the cover option showing?', r: 'OGG, OPUS and WAV don’t store a cover in this tool. Convert the song to MP3, M4A or FLAC and open it again to add the image.' },
      { p: 'Does the sound quality change?', r: 'No. The audio is copied as is; only the information and the cover are rewritten.' },
      { p: 'How do I delete all the metadata?', r: 'Click “Clear all tags”, which empties the fields and removes the cover, and then “Save and download”. When saving, old tags that don’t appear in the form are also discarded.' },
      { p: 'What image should I use as the cover?', r: 'A square image looks best in most players. Images larger than 1400 px or in other formats, like WebP, are converted to JPEG automatically.' },
    ],
    relacionadas: ['audio/baixar', 'audio/cortar', 'imagem/redimensionar', 'imagem/metadados', 'converter'],
  },
}
