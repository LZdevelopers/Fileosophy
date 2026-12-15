export default {
  intro: [
    'Convertir un audio cambia el formato en que se guarda el sonido, pero la calidad final nunca supera la del archivo de origen. La respuesta corta: MP3 cuando el archivo tiene que reproducirse en cualquier lugar, M4A (AAC) cuando quieres un archivo más pequeño con el mismo sonido, WAV o FLAC para editar y archivar, y OPUS para voz.',
    'A continuación verás la diferencia entre formatos con pérdida y sin pérdida, por qué convertir MP3 a WAV no mejora nada, qué bitrate elegir y cómo cortar, ajustar el volumen y convertir en el navegador, sin subir el archivo a ningún lado.',
  ],
  secoes: [
    {
      titulo: 'Con pérdida y sin pérdida: la diferencia que lo decide todo',
      blocos: [
        { p: 'MP3, AAC (el sonido dentro del M4A), OGG Vorbis y OPUS son formatos con pérdida: para que el archivo sea pequeño, el codificador descarta partes del sonido que el oído percibe poco. Con un bitrate razonable, la mayoría de las personas no nota la diferencia en una escucha normal, pero lo que se descartó no vuelve.' },
        { p: 'FLAC es sin pérdida: comprime como un ZIP, y el sonido decodificado es idéntico al original. WAV normalmente ni siquiera comprime: guarda las muestras del sonido tal como están, por eso pesa tanto.' },
        { p: 'Cada vez que un audio se codifica en un formato con pérdida, vuelve a perder un poco. Convertir de MP3 a M4A y después otra vez a MP3 suma dos pérdidas. Por eso, siempre que puedas, parte del archivo más cercano al original: la grabación en WAV, el FLAC o el archivo que vino de la fuente.' },
        { h3: 'Por qué pasar de MP3 a WAV no recupera la calidad' },
        { p: 'Al convertir un MP3 a WAV, el convertidor decodifica el MP3, con las pérdidas que ya tiene, y guarda ese sonido sin compresión. El WAV sale con exactamente el mismo sonido que el MP3, solo que mucho más pesado: un MP3 de 128 kbps se convierte en un WAV de 16 bits a 44,1 kHz y estéreo de unos 1411 kbps, unas once veces el tamaño, sin ninguna mejora audible.' },
        { p: 'Tiene sentido convertir a WAV cuando un programa solo acepta WAV o cuando vas a editar el audio en varias etapas y no quieres sumar pérdidas a mitad de camino. Para escuchar, no hay ventaja.' },
        { dica: 'Lo mismo vale para FLAC: un FLAC hecho a partir de un MP3 es sin pérdida respecto al MP3, no respecto a la grabación original.' },
      ],
    },
    {
      titulo: 'Qué formato usar en cada situación',
      blocos: [
        {
          tabela: {
            colunas: ['Formato', 'Tipo', 'Cuándo usarlo', 'Cuidado'],
            linhas: [
              ['MP3', 'Con pérdida', 'Reproducir en cualquier dispositivo: estéreo del auto, reproductores antiguos, enviar a cualquier persona', 'Pesa más que AAC y OPUS con el mismo nivel de calidad'],
              ['M4A (AAC)', 'Con pérdida', 'Escuchar en el celular y en la computadora con archivos más pequeños; estándar en los dispositivos de Apple', 'Algunos dispositivos antiguos no lo reproducen'],
              ['AAC', 'Con pérdida', 'Cuando un programa pide el archivo .aac puro', 'Menos común que el M4A, que tiene el mismo sonido'],
              ['WAV', 'Sin compresión', 'Editar o entregar a un programa o estudio que exige WAV', 'Archivo grande'],
              ['FLAC', 'Sin pérdida', 'Archivar música y grabaciones con calidad completa, ocupando menos que WAV', 'No todos los reproductores o dispositivos lo reproducen'],
              ['OGG (Vorbis)', 'Con pérdida', 'Sitios web, juegos y programas que usan formatos abiertos', 'Soporte irregular en dispositivos y estéreos de auto'],
              ['OPUS', 'Con pérdida', 'Voz, pódcasts y mensajes; rinde bien con bitrates bajos', 'Los reproductores antiguos pueden no abrirlo'],
            ],
          },
        },
        { p: 'Si tienes dudas, usa MP3 para enviárselo a alguien y FLAC o WAV para guardar el original. Si tu celular y tu computadora reproducen M4A, te da el mismo sonido que el MP3 con un archivo más pequeño. OPUS es el formato de los mensajes de voz de WhatsApp y funciona bien con voz incluso en calidad baja.' },
        { p: 'Para el audio de un video, la elección es la misma: el convertidor extrae el sonido de un MP4, MOV o MKV y lo guarda en cualquiera de estos formatos.' },
      ],
    },
    {
      titulo: 'Bitrate: cuánto elegir',
      blocos: [
        { p: 'En los formatos con pérdida, el bitrate es cuántos kilobits por segundo puede usar el codificador. Más bitrate significa menos sonido descartado y un archivo más pesado. El tamaño es fácil de estimar: bitrate por duración. Un minuto a 128 kbps ocupa cerca de 1 MB; a 192 kbps, unos 1,4 MB; a 320 kbps, unos 2,4 MB.' },
        { p: 'En el convertidor, el ajuste “Calidad del audio” ofrece:' },
        {
          lista: [
            '96 kbps: voz y pódcast. La voz se sigue entendiendo bien; la música empieza a perder brillo.',
            '128 kbps: bueno para escuchar en el día a día.',
            '192 kbps: el valor predeterminado, un buen equilibrio para música.',
            '256 kbps: para quien quiere margen de calidad.',
            '320 kbps: el máximo del MP3. En OPUS, el máximo que se aplica es 256 kbps.',
          ],
        },
        { p: 'Elegir un bitrate mayor que el del origen no ayuda: un MP3 de 128 kbps convertido a 320 kbps pesa más, pero no suena mejor. En general, AAC y OPUS conservan más calidad que MP3 con el mismo bitrate, por eso puedes usar un valor un poco menor con ellos.' },
        { p: 'WAV y FLAC no tienen este ajuste, porque no descartan nada. En el convertidor, el WAV sale en 16 bits, la resolución del CD. Si necesitas 24 bits u otra frecuencia de muestreo, usa la ventana de descarga del editor de audio, que se describe más abajo.' },
      ],
    },
    {
      titulo: 'Cómo convertir en el navegador',
      blocos: [
        { p: 'El [convertidor de archivos](/convert) acepta MP3, WAV, M4A, AAC, FLAC, OGG, OPUS, WMA, AIFF y AMR, además de videos de los que solo quieres el sonido. El tipo real se reconoce por el contenido del archivo, no solo por la extensión, y la conversión ocurre en tu dispositivo.' },
        {
          passos: [
            'Haz clic en “Elegir archivos”, arrastra los audios a la página o pégalos con Ctrl+V.',
            'Junto a “a”, elige el formato de salida. Con varios archivos, usa “Convertir todos a”.',
            'Si quieres, abre “Ajustes de conversión” y cambia la “Calidad del audio”.',
            'Haz clic en “Convertir” y descarga cada resultado, o todos con “Descargar todo (.zip)”.',
          ],
        },
        { p: 'Puedes convertir hasta 50 archivos a la vez. El límite de tamaño es la memoria del dispositivo: audios de hasta 1 GB aproximadamente.' },
        { ferramenta: 'converter', texto: 'Convierte entre MP3, M4A, AAC, WAV, FLAC, OGG y OPUS, y extrae el sonido de videos.' },
      ],
    },
    {
      titulo: 'Cortar y ajustar el volumen antes de guardar',
      blocos: [
        { p: 'Si el audio necesita un corte o un ajuste de volumen, hazlo antes de elegir el formato final y exporta una sola vez, de preferencia a partir del archivo original. Así el sonido pasa por una única codificación con pérdida, y no por varias.' },
        { h3: 'Cortar un fragmento' },
        { p: 'En [Cortar audio](/audio/trim), arrastra sobre la forma de onda para seleccionar el fragmento, o usa las teclas I y O y los campos “Inicio” y “Fin” para el tiempo exacto. “Conservar solo” deja únicamente la selección, “Borrar” quita el fragmento y une el resto, y “Silenciar” deja el fragmento mudo sin cambiar la duración. Al descargar, la opción “Solo la selección” genera un archivo con esa parte nada más.' },
        { ferramenta: 'audio/cortar', texto: 'Para quitar el inicio, el final o un error en medio de una grabación.' },
        { h3: 'Ajustar el volumen' },
        { p: 'En [Aumentar volumen](/audio/volume), la “Ganancia del clip” va de −40 a +24 dB, y hay fade in y fade out en segundos. Para ajustar el nivel general, “Normalizar” lleva el pico a un límite o el volumen percibido a un objetivo en LUFS: −14 es común en música en streaming, −16 en pódcasts y −23 en TV. Un limitador evita que el sonido sature, pero una ganancia exagerada le quita dinámica; en ese caso, normalizar por LUFS suele sonar mejor.' },
        { ferramenta: 'audio/volume', texto: 'Para grabaciones demasiado bajas, fades y volumen parejo entre archivos.' },
        { h3: 'Control total al descargar' },
        { p: 'Las dos páginas anteriores abren el [Editor de audio](/audio/editor), que además une archivos en pistas, aplica efectos y limpia el ruido. En la ventana “Descargar”, eliges el formato y la calidad, con el tamaño estimado de cada opción, si el archivo sale en estéreo o mono, la frecuencia de muestreo, la resolución de 16 o 24 bits en WAV y FLAC (o 32 bits float en WAV) y si el volumen final debe normalizarse.' },
        { ferramenta: 'audio/editor', texto: 'Para editar y exportar con todos los ajustes de formato en una sola pasada.' },
        { dica: 'Para una grabación de voz hecha con un solo micrófono, guardar en mono reduce el archivo sin diferencia perceptible.' },
      ],
    },
  ],
}
