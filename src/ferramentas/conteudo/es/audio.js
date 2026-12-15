/**
 * Conteúdo das páginas de áudio em espanhol (ver ../README.md, "Outras línguas").
 * Mesma estrutura de ../audio.js; formatos e relacionadas idênticos.
 */

const SAIDA_AUDIO = ['MP3', 'M4A', 'AAC', 'OGG', 'OPUS', 'WAV', 'FLAC']
const ENTRADA_AUDIO = ['MP3', 'WAV', 'FLAC', 'OGG', 'OPUS', 'AAC', 'M4A', 'WMA', 'AIFF', 'AMR', 'WEBA']
const ENTRADA_VIDEO = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI']
const FORMATOS_EDITOR = { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: SAIDA_AUDIO }

export default {
  'audio/baixar': {
    palavraChave: 'descargar música de youtube',
    intencoes: ['youtube a mp3', 'descargar audio de tiktok', 'convertir video de youtube a mp3', 'descargar pódcast de youtube'],
    sobre: [
      'Pega el enlace de un video de YouTube (incluidos Shorts y YouTube Music) o de TikTok y descarga solo el audio, en MP3 o M4A. La página reconoce la plataforma por la dirección, muestra el título, el canal y la duración, y lista las opciones de audio con el tamaño aproximado de cada una. Sirve para guardar una canción, una clase o un episodio de pódcast y escucharlo sin internet.',
      'El enlace pasa por nuestro servidor, que busca el archivo en la plataforma y te lo envía; no se guarda nada. La conversión a MP3 se hace en tu navegador. Cuando YouTube bloquea nuestro servidor, las opciones pueden venir de un servicio asociado, que prepara el archivo fuera de aquí y entrega el enlace para que tu navegador lo guarde.',
    ],
    passos: [
      'Copia el enlace del video en YouTube o en TikTok (Compartir → Copiar enlace).',
      'Pégalo en el campo o haz clic en “Pegar”: la búsqueda empieza sola. Si prefieres, haz clic en “Buscar”.',
      'En la pestaña “Solo el audio (MP3)”, elige la opción que quieras y haz clic en “Descargar”.',
      'En las opciones que muestran una barra de progreso, como el MP3, espera a que termine: el archivo se guarda solo en tu carpeta de descargas.',
    ],
    formatos: { entrada: ['Enlace de YouTube', 'Enlace de TikTok'], saida: ['MP3', 'M4A', 'WebM (Opus)', 'MP4'] },
    perguntas: [
      { p: '¿También puedo descargar el video?', r: 'Sí. En el resultado, la pestaña “Video (MP4)” lista las calidades disponibles para ese video. Es la misma herramienta de Descargar video, que aquí se abre en la pestaña del audio.' },
      { p: '¿Puedo usar lo que descargue como quiera?', r: 'No necesariamente. Los derechos de autor siguen vigentes: descarga solo tus propios videos o contenido que tengas permiso para usar, y respeta los términos de uso de YouTube y TikTok.' },
      { p: '¿Qué diferencia hay entre MP3 y M4A?', r: 'El MP3 se reproduce en cualquier dispositivo y se arma en tu navegador a partir del audio original. El M4A, cuando aparece, es el audio en AAC tal como lo entrega la plataforma, sin conversión, y suele ser más pequeño.' },
      { p: '¿Por qué algunos videos no se pueden descargar?', r: 'Quedan fuera los videos privados o con restricción de edad, las transmisiones que siguen en vivo y los videos de YouTube de más de 2 horas. A veces la plataforma también bloquea nuestro servidor por un tiempo; la página explica el motivo y ofrece abrir el video en la plataforma.' },
      { p: '¿El enlace o el archivo quedan guardados?', r: 'No. El enlace pasa por nuestro servidor solo para buscar el audio, y los datos van directo a tu navegador. Cuando un servicio asociado prepara el archivo, recibe el video pedido y devuelve un enlace de descarga.' },
    ],
    relacionadas: ['video/baixar', 'audio/cortar', 'audio/tags', 'audio/editor', 'converter'],
  },

  'audio/editor': {
    palavraChave: 'editor de audio en línea',
    intencoes: ['editor de audio online gratis', 'editar audio en el navegador', 'editor de audio multipista', 'mezclar voz y música', 'editar un pódcast en línea'],
    sobre: [
      'El editor de audio trabaja con varias pistas en una línea de tiempo: cortas, copias, pegas y divides fragmentos, unes archivos en secuencia o en pistas separadas y mezclas todo con volumen, paneo, mute y solo. También puedes cambiar velocidad y tono, aplicar efectos de voz, ecualizador y limpieza de ruido, y grabar del micrófono directo en una pista.',
      'Todo se procesa en tu dispositivo: el archivo no sale de tu navegador. Abre MP3, WAV, FLAC, OGG, M4A y otros formatos de audio, además del sonido de videos. Al final, descargas la mezcla, solo la selección o una pista en MP3, M4A, AAC, OGG, OPUS, WAV o FLAC, con la opción de normalizar el volumen.',
    ],
    passos: [
      'Haz clic en “Elegir audio”, arrastra archivos a la línea de tiempo o haz clic en “Grabar”.',
      'Elige una herramienta en la columna de la izquierda (Editar, Volumen, Velocidad y tono, Voz, Efectos, EQ, Limpieza, Grabar o Mezclador) y ajusta las opciones en el panel de la derecha.',
      'Escucha con el botón de reproducir; el botón “A/B” reproduce el audio sin ningún efecto, para comparar.',
      'Haz clic en “Descargar”, elige qué descargar, el formato y la calidad, y confirma.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿Cuántos audios puedo abrir a la vez?', r: 'Varios: al elegir más de un archivo, entran en secuencia en la misma pista. El límite es la memoria del navegador: el proyecto completo admite cerca de 1 hora y 50 minutos de audio en estéreo.' },
      { p: '¿Cómo pongo música de fondo debajo de una narración?', r: 'En Editar → Unir, usa “En pistas” para abrir cada archivo en su propia pista. Después, en el Mezclador, baja el volumen de la pista de música y, si quieres, ajusta el paneo.' },
      { p: '¿Qué sale en el archivo final?', r: 'Exactamente lo que escuchas: cortes, efectos, volúmenes, silenciar y solo, más el limitador del máster, que contiene los picos en −0,3 dB. En la ventana de descarga, puedes normalizar el volumen final a −14, −16 o −23 LUFS.' },
      { p: '¿Puedo deshacer un cambio?', r: 'Sí. Ctrl+Z deshace y Ctrl+Shift+Z rehace; los dos botones también están en la parte de arriba del editor.' },
      { p: '¿Mi audio se sube a algún servidor?', r: 'No. La lectura del archivo, los efectos y la generación del archivo final se hacen en tu navegador; el audio no sale de tu dispositivo.' },
    ],
    relacionadas: ['audio/gravador', 'audio/melhorar-voz', 'audio/juntar-dividir', 'video/musica', 'audio/tags'],
  },

  'audio/cortar': {
    palavraChave: 'cortar audio',
    intencoes: ['cortar canciones en línea', 'cortar mp3', 'hacer un tono de llamada con una canción', 'quitar un fragmento de un audio'],
    sobre: [
      'Abre una canción o grabación, arrastra sobre la forma de onda para seleccionar un fragmento y decide qué hacer con él: borrarlo y unir lo que queda, silenciarlo, copiarlo a otro punto o quedarte solo con la selección y descartar el resto. Sirve para quitar el inicio y el final de una grabación, eliminar un error en medio del habla o separar el coro de una canción para usarlo como tono de llamada.',
      'La página abre el editor de audio ya en Editar, así que el volumen, los fades, los efectos y los demás ajustes quedan a un clic. El corte se hace en tu navegador y el archivo no sale de tu dispositivo. Al final, descarga en MP3, M4A, AAC, OGG, OPUS, WAV o FLAC.',
    ],
    passos: [
      'Haz clic en “Elegir audio” y abre la canción o la grabación.',
      'Arrastra sobre la onda para seleccionar el fragmento. Las teclas I y O marcan el inicio y el final en la posición del cursor, y los campos “Inicio” y “Fin” aceptan el tiempo exacto.',
      'Haz clic en “Conservar solo” para quedarte únicamente con la selección, o en “Borrar” para quitar el fragmento y unir el resto.',
      'Haz clic en “Descargar” y elige el formato.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿Cómo hago un tono de llamada con un fragmento de una canción?', r: 'Selecciona el fragmento, haz clic en “Conservar solo” y, si quieres, agrega fade in y fade out en Volumen. Después descárgalo en MP3 o M4A y elige el archivo en la configuración de sonido del celular.' },
      { p: '¿Qué diferencia hay entre Borrar y Silenciar?', r: '“Borrar” quita el fragmento y adelanta lo que viene después, así que el audio queda más corto. “Silenciar” deja el fragmento mudo en el mismo lugar, sin cambiar la duración.' },
      { p: '¿Puedo quitar las pausas de una grabación de una sola vez?', r: 'Sí. En Editar → Silencio, elige “Inicio y fin” o “Todas las pausas”, define qué cuenta como silencio y haz clic en “Quitar silencio”. En las pausas del medio queda un respiro de 0,1 s de cada lado.' },
      { p: '¿Puedo descargar solo el fragmento seleccionado sin cortar el resto?', r: 'Sí. Con un fragmento seleccionado, la ventana de descarga ofrece la opción “Solo la selección”, que genera un archivo únicamente con esa parte.' },
    ],
    relacionadas: ['audio/juntar-dividir', 'audio/volume', 'audio/editor', 'video/cortar', 'audio/tags'],
  },

  'audio/velocidade': {
    palavraChave: 'cambiar la velocidad',
    intencoes: ['acelerar un audio sin cambiar el tono', 'ralentizar una canción para sacarla de oído', 'cambiar el tono de una canción', 'ajustar un audio a una duración exacta', 'efecto nightcore'],
    sobre: [
      'Cambia la velocidad de un audio de 0,1× a 10× sin alterar el tono, o sube y baja el tono en semitonos y cents sin tocar la duración. También puedes escribir la duración que quieres y dejar que el editor calcule la velocidad. Sirve para acelerar clases y audios largos, ralentizar una canción para sacarla de oído o cambiar el tono para cantar encima.',
      'La página abre el editor de audio en Velocidad y tono. El ajuste es por clip: para cambiar solo un fragmento, divídelo antes y ajusta solo esa parte. Corte, volumen y efectos siguen a mano, y todo se procesa en tu navegador, sin subir el archivo.',
    ],
    passos: [
      'Haz clic en “Elegir audio” y abre el archivo.',
      'Haz clic en el clip en la línea de tiempo y ajusta la Velocidad, usa los atajos de 0,5× a 2× o escribe la Duración que quieres.',
      'Para cambiar el tono, ajusta “Semitonos” y, si hace falta, “Cents (ajuste fino)”.',
      'Haz clic en “Escuchar el clip” para revisar y en “Descargar” para guardar.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿La voz se vuelve aguda cuando acelero?', r: 'No, de forma predeterminada: la velocidad cambia y el tono sigue igual. Si quieres el efecto de cinta o disco, en el que más rápido suena más agudo, marca “El tono sigue la velocidad (efecto cinta)”.' },
      { p: '¿Cómo cambio el tono de una voz sin que suene a ardilla?', r: 'El tono de Velocidad y tono funciona bien para música. Para voz, usa el efecto “Cambiar tono” en el panel Voz, que conserva los formantes y deja el timbre más natural.' },
      { p: '¿Cuántos semitonos equivalen a una octava?', r: 'Doce. El ajuste va de −24 a +24 semitonos, y los cents, de −99 a +99, sirven para afinar entre un semitono y otro, por ejemplo para acompañar una grabación un poco desafinada.' },
      { p: '¿Puedo cambiar la velocidad solo de una parte?', r: 'Sí. Selecciona el fragmento, presiona S para dividir en los extremos de la selección y haz clic en la parte del medio. La nueva velocidad se aplica solo a ella, y lo que viene después se reubica solo.' },
    ],
    relacionadas: ['audio/bpm', 'video/velocidade', 'audio/voz', 'audio/cortar', 'audio/editor'],
  },

  'audio/volume': {
    palavraChave: 'aumentar el volumen de un audio',
    intencoes: ['audio muy bajo', 'normalizar el volumen de un mp3', 'poner fade a una canción', 'bajar el volumen de una parte', 'dejar el audio en −14 LUFS'],
    sobre: [
      'Para grabaciones demasiado bajas o canciones que empiezan de golpe: sube o baja la ganancia de un clip, de −40 a +24 dB, cambia el volumen solo de un fragmento seleccionado y agrega fade in y fade out. La normalización mide el sonido real y ajusta el nivel por el pico o por la sonoridad (loudness) en LUFS, la medida que usan los servicios de streaming.',
      'La página abre el editor de audio en Volumen. El limitador del máster queda activado y evita que el sonido sature al subirlo. Cortes, efectos y limpieza de ruido siguen a mano, y el procesamiento ocurre en tu navegador: el archivo no sale de tu dispositivo.',
    ],
    passos: [
      'Haz clic en “Elegir audio” y abre el archivo.',
      'En Clip, ajusta la “Ganancia del clip” y, si quieres, “Fade in” y “Fade out” en segundos.',
      'Para cambiar solo una parte, selecciona el fragmento en la onda, abre Fragmento, define el “Volumen del fragmento” y haz clic en “Aplicar al fragmento”.',
      'Para ajustar el nivel general, abre Normalizar, elige “Pico” o “Loudness (LUFS)”, haz clic en “Normalizar” y después en “Descargar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿Qué diferencia hay entre normalizar por pico y por LUFS?', r: 'Por pico, el punto más alto del audio llega al límite elegido, pero la sensación de volumen varía de un archivo a otro. Por LUFS, el volumen percibido queda en el objetivo (−14 para música en streaming, −16 para pódcast, −23 para TV) sin pasar del pico máximo.' },
      { p: '¿Subir mucho el volumen distorsiona el sonido?', r: 'El limitador del máster contiene los picos en −0,3 dB, así que el archivo no satura. Pero con una ganancia exagerada, el limitador trabaja de más y el sonido pierde dinámica; en ese caso, mejor normaliza por LUFS.' },
      { p: '¿Puedo bajar el volumen de una parte y dejar el resto igual?', r: 'Sí. Selecciona el fragmento, abre Volumen → Fragmento, elige el valor en dB y haz clic en “Aplicar al fragmento”. Los extremos reciben rampas cortas para que el cambio no suene como un corte.' },
      { p: '¿Cómo hago que el audio se desvanezca al final?', r: 'Haz clic en el clip y ajusta el “Fade out” en segundos. Para que el fade ocupe exactamente un fragmento, selecciónalo y usa “Fade out en el fragmento”.' },
    ],
    relacionadas: ['audio/melhorar-voz', 'audio/equalizador', 'audio/cortar', 'video/musica', 'audio/editor'],
  },

  'audio/voz': {
    palavraChave: 'cambiador de voz',
    intencoes: ['voz de robot', 'cambiar la voz de un audio', 'poner la voz más grave', 'efecto de voz de radio', 'disfrazar la voz en una grabación'],
    sobre: [
      'Elige un preset y escúchalo al instante: Robot, Grave, Aguda, Radio, Teléfono, Monstruo, Estudio, Pódcast, Vintage y Espacial. Para ir más allá, arma tu propia combinación con los efectos de voz, como megáfono, metálica, infantil, locutor, distorsionada, formantes y cambiar tono, y ajusta cada uno en la cadena.',
      'La página abre el editor de audio en Voz. El efecto puede aplicarse a un clip, a la pista completa o a todo, y también solo a un fragmento seleccionado. Puedes grabar la voz en el mismo editor, en Grabar. El procesamiento se hace en tu navegador: la grabación no sale de tu dispositivo.',
    ],
    passos: [
      'Haz clic en “Elegir audio” para abrir una grabación, o en “Grabar” para grabar tu voz.',
      'En Presets, haz clic en un efecto: reemplaza los efectos del destino y empieza a sonar enseguida.',
      'Para combinar efectos, agrégalos en “Efectos de voz” y ajusta el orden y los controles en “Cadena”.',
      'Compara con el botón “A/B” y haz clic en “Descargar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿El efecto funciona en vivo, mientras hablo?', r: 'No. Se aplica a una grabación o a un archivo. Puedes grabar en el mismo editor, en Grabar, y después elegir el preset; la vista previa ya suena con el efecto.' },
      { p: '¿Puedo cambiar la voz solo en una parte del audio?', r: 'Sí. Selecciona el fragmento y marca “Solo en el fragmento seleccionado” antes de elegir el efecto: el fragmento se vuelve un clip aparte y el resto sigue con la voz original.' },
      { p: '¿Puedo guardar una combinación de efectos para usarla después?', r: 'Sí. En Cadena, ponle un nombre a la combinación y haz clic en “Guardar”. Queda guardada en este navegador y aparece en “Mis presets”.' },
      { p: '¿Qué diferencia hay entre Cambiar tono y Formantes?', r: '“Cambiar tono” sube o baja la voz en semitonos y cents sin cambiar la duración. “Formantes” cambia el timbre, el “tamaño” de la voz, sin tocar el tono. Combinando los dos, puedes dejar la voz muy distinta de la original.' },
    ],
    relacionadas: ['audio/efeitos', 'audio/gravador', 'audio/melhorar-voz', 'audio/velocidade', 'video/musica'],
  },

  'audio/equalizador': {
    palavraChave: 'ecualizador de audio en línea',
    intencoes: ['subir los graves de una canción', 'bass boost online', 'quitar el sonido apagado de la voz', 'ecualizar un audio', 'bajar los agudos'],
    sobre: [
      'El ecualizador muestra la curva de frecuencias sobre el espectro de lo que está sonando: arrastra los puntos para reforzar o recortar graves, medios y agudos y escucha el cambio al instante. Hay dos modos, paramétrico con 5 bandas (tipo, frecuencia, ganancia y ancho en cada una) y gráfico con 10 bandas, además de presets como Graves fuertes, Voz clara, Pódcast, Cálido y Brillante.',
      'La página abre el editor de audio en EQ. La ecualización puede aplicarse a un clip, una pista, la mezcla completa o solo un fragmento, y entra en la cadena de efectos, donde se combina con compresor, reverb y limpieza de ruido. Todo se ejecuta en tu navegador, sin subir el archivo.',
    ],
    passos: [
      'Haz clic en “Elegir audio” y abre la canción o la grabación.',
      'En “Aplicar a”, elige Clip, Pista o Todo y, si quieres, empieza con un preset.',
      'Arrastra los puntos de la curva, o cambia a “Gráfico (10)” y ajusta cada banda, escuchando mientras suena.',
      'Usa el botón de apagar el EQ para comparar y haz clic en “Descargar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿Cómo subo los graves de una canción?', r: 'Haz clic en el preset Graves fuertes o sube los puntos de la izquierda de la curva, donde están las frecuencias bajas. Si el volumen general queda demasiado alto, baja la “Ganancia general” del ecualizador.' },
      { p: '¿Qué diferencia hay entre el modo paramétrico y el gráfico?', r: 'En el paramétrico, cada una de las 5 bandas tiene frecuencia, ganancia y ancho libres, lo que ayuda a corregir un problema específico. El gráfico tiene 10 bandas fijas y solo subes o bajas cada una, como en un equipo de sonido.' },
      { p: '¿Cómo hago que una voz suene menos apagada?', r: 'Prueba el preset Voz clara, que reduce los graves embarrados y realza la zona de presencia del habla. Si hay ruido de fondo, usa también la herramienta Limpieza.' },
      { p: '¿El ecualizador se aplica a todo el audio?', r: 'Tú eliges en “Aplicar a”: solo el clip seleccionado, la pista completa o Todo, que es la mezcla. Con un fragmento seleccionado, también puedes ecualizar solo esa parte.' },
    ],
    relacionadas: ['audio/efeitos', 'audio/volume', 'audio/melhorar-voz', 'audio/voz', 'audio/editor'],
  },

  'audio/efeitos': {
    palavraChave: 'efectos de audio',
    intencoes: ['poner reverb a un audio', 'efecto de eco online', 'compresor de audio online', 'efecto lo-fi', 'distorsión de audio'],
    sobre: [
      'Una biblioteca de efectos para música y voz: reverberación, eco, delay, chorus, flanger, phaser, distorsión, overdrive, bitcrusher, trémolo, vibrato, estéreo amplio, lo-fi y modulación en anillo. En la pestaña EQ y dinámica están el ecualizador, el refuerzo de graves y de agudos, los filtros pasa altos, pasa bajos y pasa banda, compresor, limitador, noise gate, de-esser y expansor.',
      'Los efectos forman una cadena: el sonido pasa por ellos en el orden de la lista, y puedes subir, bajar, desactivar para comparar o quitar cada uno. La página abre el editor de audio en Efectos; la cadena puede aplicarse a un clip, una pista, la mezcla o un fragmento. El procesamiento ocurre en tu navegador.',
    ],
    passos: [
      'Haz clic en “Elegir audio” y abre el archivo.',
      'En “Aplicar a”, elige Clip, Pista o Todo y haz clic en un efecto de la biblioteca para agregarlo.',
      'En “Cadena”, ajusta los controles de cada efecto y cambia el orden con las flechas.',
      'Escucha, compara con el botón “A/B” y haz clic en “Descargar”.',
    ],
    formatos: FORMATOS_EDITOR,
    perguntas: [
      { p: '¿El orden de los efectos cambia el resultado?', r: 'Sí. El sonido pasa por los efectos de arriba hacia abajo: un reverb después de la distorsión suena diferente de una distorsión aplicada sobre el reverb. Usa las flechas de la cadena para probar.' },
      { p: '¿El final del reverb o del eco se corta al descargar?', r: 'No, cuando descargas la mezcla completa o una pista: la cola del reverb y del eco entra en el archivo. Si descargas solo la selección, el archivo termina al final del fragmento.' },
      { p: '¿Para qué sirve el compresor?', r: 'Reduce la diferencia entre las partes fuertes y suaves, y deja la voz o el instrumento más parejos. Está en la pestaña EQ y dinámica, junto con el limitador, el noise gate y el de-esser, que reduce el siseo de la “s”.' },
      { p: '¿Cómo comparo el sonido con y sin efecto?', r: 'El botón “A/B”, junto a los controles de reproducción, reproduce el audio sin ningún efecto. En la cadena, cada efecto también tiene un botón para activarlo y desactivarlo por separado.' },
    ],
    relacionadas: ['audio/voz', 'audio/equalizador', 'audio/volume', 'audio/editor', 'video/musica'],
  },

  'audio/bpm': {
    palavraChave: 'saber el bpm de una canción',
    intencoes: ['detector de bpm', 'cuál es el tempo de una canción', 'bpm finder online', 'tap tempo', 'calcular los bpm de una canción'],
    sobre: [
      'Sube una canción y ve el tempo en pulsos por minuto (BPM), con un nivel de confianza y alternativas como la mitad, el doble y relaciones ternarias. El análisis busca tempos entre 40 y 240 BPM, marca en la onda dónde caen los pulsos y avisa cuando el tempo cambia a lo largo de la canción. Sirve para DJ, músicos y quienes arman playlists de entrenamiento o editan video al ritmo.',
      'Todo se analiza en tu navegador: la canción no sale de tu dispositivo. La página acepta archivos de audio y videos con música. Para comprobar el resultado, activa el metrónomo encima de la canción o toca al ritmo y compara.',
    ],
    passos: [
      'Elige el archivo de audio o video: el BPM de todo el archivo aparece solo.',
      'Para medir solo una parte, arrastra sobre la onda o completa “Inicio” y “Fin” y haz clic en “Analizar el fragmento”.',
      'Marca “Metrónomo encima” y dale play para escuchar si los pulsos coinciden.',
      'Si quieres, haz clic en el cuadro “Toca al ritmo” (o presiona T) en cada pulso para comparar, y haz clic en “Copiar” para llevarte el número.',
    ],
    formatos: { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: null },
    perguntas: [
      { p: '¿Por qué aparecen la mitad y el doble del BPM?', r: 'En una misma canción, 70 y 140 BPM pueden sonar correctos, según cómo cuentes. La página muestra las alternativas con el respaldo de cada una; elige la que coincida con tu conteo.' },
      { p: '¿Qué significa “Resultado incierto”?', r: 'Que el pulso no es lo bastante regular, que el sonido casi no tiene ataques o que el tempo cambia en el fragmento. Selecciona una parte más estable y analiza de nuevo.' },
      { p: '¿Cuál es el fragmento mínimo para analizar?', r: 'El mínimo son 4 segundos, pero los fragmentos cortos dan menos certeza. Para un resultado firme, usa al menos 15 a 20 segundos.' },
      { p: '¿Cómo funciona “Toca al ritmo”?', r: 'Haz clic en el cuadro (o presiona T) en cada pulso. A partir de 4 toques aparece el BPM, comparado con el resultado del análisis. Detente 2,5 segundos para empezar de nuevo.' },
    ],
    relacionadas: ['audio/velocidade', 'audio/cortar', 'audio/tags', 'audio/baixar', 'video/musica'],
  },

  'audio/gravador': {
    palavraChave: 'grabadora de voz en línea',
    intencoes: ['grabar la voz con el micrófono', 'grabar audio en la computadora', 'grabar una narración en mp3', 'grabar una nota de voz', 'grabadora de voz online'],
    sobre: [
      'Graba con el micrófono de la computadora o del celular con la reducción de ruido, la cancelación de eco y el volumen automático del propio navegador. Pausas y continúas cuando quieras, ves el nivel del micrófono mientras hablas y puedes hacer varias grabaciones seguidas, cada una con su nombre. Sirve para narraciones, mensajes, ensayos y borradores de pódcast.',
      'La grabación ocurre en tu navegador y no se sube nada. Las grabaciones quedan solo en esta pestaña: descarga cada una en MP3, M4A, AAC, OGG, OPUS, WAV o FLAC, descarga todas en un ZIP o ábrelas en el editor de audio para cortarlas y ajustarlas.',
    ],
    passos: [
      'Haz clic en el botón rojo (o presiona la barra espaciadora) y permite el uso del micrófono.',
      'Habla. El botón de pausa pausa y continúa; la papelera descarta la grabación actual.',
      'Haz clic en el botón de detener para guardar la grabación en la lista.',
      'Haz clic en “Descargar” y elige el formato y la calidad, o en “Editar” para abrirla en el editor de audio.',
    ],
    formatos: { entrada: null, saida: SAIDA_AUDIO },
    perguntas: [
      { p: 'El navegador no me deja usar el micrófono. ¿Qué hago?', r: 'Haz clic en el candado junto a la dirección del sitio, permite el micrófono y vuelve a intentarlo. Si otro programa está usando el micrófono, ciérralo antes.' },
      { p: '¿Puedo elegir qué micrófono usar?', r: 'Sí. Después del primer permiso, si hay más de un micrófono, aparece la opción “Micrófono” para elegir entre ellos.' },
      { p: '¿Cuándo conviene desactivar la reducción de ruido?', r: 'Al grabar música o sonidos del ambiente: la reducción de ruido, la cancelación de eco y el volumen automático están hechos para la voz y pueden alterar los instrumentos. Desmarca las opciones antes de empezar.' },
      { p: '¿Las grabaciones quedan guardadas?', r: 'Quedan solo en esta pestaña del navegador y no van a ningún servidor. Descárgalas o llévalas al editor antes de cerrar la pestaña.' },
    ],
    relacionadas: ['audio/editor', 'audio/melhorar-voz', 'audio/voz', 'audio/cortar', 'audio/juntar-dividir'],
  },

  'audio/melhorar-voz': {
    palavraChave: 'quitar ruido',
    intencoes: ['quitar el siseo de un audio', 'limpiar el audio de una grabación', 'mejorar la voz de un video', 'quitar el ruido de fondo', 'dejar un pódcast en el volumen estándar'],
    sobre: [
      'Para clases, entrevistas, pódcast y audios de WhatsApp grabados con ruido: elige la fuerza de la reducción del ruido de fondo, corta los graves que traen viento y golpes en la mesa, haz la voz más clara, acerca las partes bajas y altas del habla y ajusta el volumen final al estándar de los pódcast (−16 LUFS) o de la música (−14 LUFS).',
      'Antes de guardar, genera una vista previa de los primeros 20 segundos y alterna entre Antes y Después mientras suena. También funciona con videos: la imagen se copia tal cual y solo cambia el sonido. Todo se procesa en tu navegador, sin subir el archivo.',
    ],
    passos: [
      'Elige el archivo de audio o video.',
      'En “Ruido de fondo”, elige Leve, Medio o Fuerte y marca los ajustes que quieras: “Cortar zumbido grave”, “Voz más clara” y “Nivelar el volumen”.',
      'Haz clic en “Generar vista previa de 20 s” y compara Antes y Después.',
      'Elige el formato en “Guardar como” (solo para audio) y haz clic en “Limpiar y descargar”.',
    ],
    formatos: { entrada: [...ENTRADA_AUDIO, ...ENTRADA_VIDEO], saida: [...SAIDA_AUDIO, 'MP4', 'MOV', 'MKV', 'WebM'] },
    perguntas: [
      { p: '¿Qué nivel de reducción de ruido elijo?', r: 'Leve quita un siseo suave sin cambiar la voz. Medio sirve para ventilador, aire acondicionado y siseo de micrófono. Fuerte es para ruido alto, pero puede dejar la voz un poco metálica; revísalo en la vista previa.' },
      { p: '¿Funciona con video?', r: 'Sí. La imagen se copia sin recomprimir y solo se limpia el audio. MP4, MOV, MKV y WebM salen en el mismo formato; otros tipos de video salen en MP4.' },
      { p: 'Todavía queda un zumbido eléctrico constante. ¿Qué hago?', r: 'Abre el archivo en el editor de audio y usa Limpieza → “Quitar zumbido”, que elimina la frecuencia de la red eléctrica (60 o 50 Hz, según el país) y sus armónicos. Ahí también hay eliminación de clics y reparación de picos recortados.' },
      { p: '¿Qué hace “Nivelar el volumen”?', r: 'Aplica un compresor que acerca las partes bajas y altas del habla, para que quien habla bajo no desaparezca. Combínalo con el “Volumen final” para que el nivel quede parecido al de las plataformas.' },
    ],
    relacionadas: ['audio/editor', 'audio/gravador', 'audio/volume', 'audio/equalizador', 'video/musica'],
  },

  'audio/juntar-dividir': {
    palavraChave: 'unir audios',
    intencoes: ['unir mp3 en línea', 'juntar canciones en un solo archivo', 'dividir un audio largo en partes', 'separar las pistas de una grabación', 'dividir un audiolibro'],
    sobre: [
      'En Unir, elige de 2 a 50 archivos de audio, ponlos en orden y une todo en un solo archivo: pegados directamente, con 1 o 2 segundos de silencio entre ellos o con una transición suave (crossfade de 2 s). El resultado sale en el formato y la calidad que elijas.',
      'En Dividir, corta un audio largo en las pausas, en partes iguales, cada X segundos o en los tiempos que escribas. En MP3, M4A, AAC, OGG, OPUS, FLAC y WAV, las partes salen en el mismo formato y calidad del original, sin recomprimir, y se pueden descargar una por una o en un ZIP. Todo ocurre en tu navegador.',
    ],
    passos: [
      'En “¿Qué quieres hacer?”, elige Unir o Dividir.',
      'Para unir, agrega los archivos, ajusta el orden en la lista y elige qué va “Entre las pistas”.',
      'Para dividir, elige el archivo y el modo en “Cómo dividir”: En las pausas, Partes iguales, Cada X s o En los tiempos.',
      'Haz clic en “Unir audios” o “Dividir audio” y descarga el resultado.',
    ],
    formatos: { entrada: ENTRADA_AUDIO, saida: SAIDA_AUDIO },
    perguntas: [
      { p: '¿Dividir el audio hace perder calidad?', r: 'No en MP3, M4A, AAC, OGG, OPUS, FLAC y WAV: las partes se copian sin recomprimir. Otros formatos, como WMA y AMR, salen en MP3 a 192 kbps.' },
      { p: '¿Y unir hace perder calidad?', r: 'Unir genera un archivo nuevo en el formato elegido. Para no perder nada, elige WAV o FLAC; en MP3, usa una calidad alta, como 256 o 320 kbps.' },
      { p: '¿Cómo funciona la división en las pausas?', r: 'La herramienta encuentra los tramos en silencio y corta en medio de cada pausa que dure al menos el tiempo elegido. Si salen demasiadas partes o muy pocas, ajusta la “Pausa mínima para cortar” y “Qué cuenta como silencio”.' },
      { p: '¿Cómo escribo los tiempos de corte?', r: 'En En los tiempos, escribe minutos:segundos separados por comas, como 0:30, 1:15, 2:40. Cada tiempo es el inicio de una nueva parte.' },
      { p: '¿Los archivos tienen que tener el mismo formato para unirlos?', r: 'No. Puedes mezclar MP3, WAV, M4A, FLAC y otros: todos se convierten a 44,1 kHz en estéreo antes de unirse.' },
    ],
    relacionadas: ['audio/cortar', 'audio/editor', 'video/juntar-dividir', 'audio/tags', 'compactados/extrair'],
  },

  'audio/tags': {
    palavraChave: 'editar etiquetas de música',
    intencoes: ['poner portada a un mp3', 'cambiar el nombre del artista de una canción', 'editar id3 en línea', 'borrar los metadatos de un mp3', 'corregir la información del álbum'],
    sobre: [
      'Abre una canción y edita la información que aparece en el reproductor: título, artista, álbum, artista del álbum, año, número de pista, género, compositor y comentario. En MP3, M4A y FLAC también puedes poner, cambiar o quitar la portada del álbum. Las etiquetas que el archivo ya tiene se leen y aparecen completadas.',
      'El audio no se recomprime: solo cambia la información, y el sonido queda idéntico. La portada se guarda en JPEG o PNG de hasta 1400 px. Todo ocurre en tu navegador; el archivo no sale de tu dispositivo.',
    ],
    passos: [
      'Elige la canción en MP3, M4A, FLAC, OGG, OPUS o WAV.',
      'Revisa las etiquetas leídas y cambia los campos que quieras.',
      'Haz clic en “Poner portada” o “Cambiar portada” y elige una imagen (solo en MP3, M4A y FLAC).',
      'Haz clic en “Guardar y descargar”.',
    ],
    formatos: { entrada: ['MP3', 'M4A', 'FLAC', 'OGG', 'OPUS', 'WAV'], saida: ['MP3', 'M4A', 'FLAC', 'OGG', 'OPUS', 'WAV'] },
    perguntas: [
      { p: '¿Por qué no aparece la opción de portada?', r: 'OGG, OPUS y WAV no guardan portada en esta herramienta. Convierte la canción a MP3, M4A o FLAC y ábrela de nuevo para poner la imagen.' },
      { p: '¿Cambia la calidad del sonido?', r: 'No. El audio se copia tal cual; solo se vuelven a escribir la información y la portada.' },
      { p: '¿Cómo borro todos los metadatos?', r: 'Haz clic en “Borrar todas las etiquetas”, que limpia los campos y quita la portada, y después en “Guardar y descargar”. Al guardar, las etiquetas antiguas que no aparecen en el formulario también se descartan.' },
      { p: '¿Qué imagen uso como portada?', r: 'Una imagen cuadrada se ve mejor en la mayoría de los reproductores. Las imágenes de más de 1400 px o en otros formatos, como WebP, se convierten a JPEG automáticamente.' },
    ],
    relacionadas: ['audio/baixar', 'audio/cortar', 'imagem/redimensionar', 'imagem/metadados', 'converter'],
  },
}
