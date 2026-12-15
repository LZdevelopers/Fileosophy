/**
 * Conteúdo das páginas de vídeo em espanhol (ver ../README.md, "Outras línguas").
 * Mesma estrutura de ../video.js; formatos e relacionadas idênticos.
 */

const VIDEOS_ENTRADA = ['MP4', 'MOV', 'MKV', 'WebM', 'AVI', 'M4V', '3GP', 'WMV', 'FLV', 'MPEG', 'TS', 'OGV']
const SAIDA_EDITOR = ['MP4', 'WebM', 'MOV', 'MKV', 'GIF', 'MP3 (só o áudio)']

export default {
  'video/baixar': {
    palavraChave: 'descargar videos de youtube',
    intencoes: [
      'descargar video de tiktok sin marca de agua',
      'descargar música de youtube en mp3',
      'descargar shorts de youtube',
      'descargar video con el enlace',
      'descargar miniatura de youtube',
    ],
    sobre: [
      'Pega el enlace de un video de YouTube (incluidos los Shorts) o de TikTok y elige qué descargar: el video en MP4 en las calidades que ofrece la plataforma, solo el audio en MP3 o la miniatura. En TikTok, el archivo sale sin la marca de agua y sin el @ del autor. No necesitas registrarte ni instalar nada.',
      'Aquí el camino es distinto al de las otras herramientas del sitio: el enlace pasa por nuestro servidor, que busca el video y envía el archivo directo a tu navegador, sin guardar nada. Cuando YouTube bloquea nuestro servidor, algunas calidades aparecen como “preparadas por un servicio asociado”: ese servicio arma el archivo y el navegador lo descarga directo de él. En las demás opciones, unir video y audio en HD y convertir a MP3 se hace en tu dispositivo.',
    ],
    passos: [
      'Copia el enlace del video en la app o en el sitio (Compartir → Copiar enlace).',
      'Pega el enlace en el campo o haz clic en Pegar: la búsqueda empieza sola y reconoce si es YouTube o TikTok.',
      'Elige la pestaña Video (MP4) o Solo el audio (MP3) y la calidad en la tabla.',
      'Haz clic en Descargar. Las opciones que muestran una barra de progreso se arman antes en el navegador y se guardan solas al terminar.',
    ],
    formatos: {
      entrada: ['Enlace de YouTube (video o Shorts)', 'Enlace de TikTok'],
      saida: ['MP4', 'WebM', 'MP3', 'M4A', 'Miniatura (imagen)'],
    },
    perguntas: [
      {
        p: '¿El video de TikTok sale sin marca de agua?',
        r: 'Sí. Descargamos el archivo original, sin la marca de agua y sin el @ de la app. Las calidades más altas de TikTok vienen en H.265 y se convierten a H.264 en tu navegador para que se abran en cualquier reproductor; por eso tardan más.',
      },
      {
        p: '¿Puedo usar lo que descargue como quiera?',
        r: 'No necesariamente. Los derechos de autor siguen vigentes: descarga solo tus propios videos o contenido que el autor permita usar, y respeta los términos de uso de YouTube y TikTok.',
      },
      {
        p: '¿El video pasa por su servidor?',
        r: 'El enlace, sí: el servidor busca el video y envía el archivo a tu navegador, sin guardar nada. En las opciones “preparadas por un servicio asociado”, que se usan cuando YouTube bloquea nuestro servidor, ese servicio arma el archivo y se descarga directo de él.',
      },
      {
        p: '¿Por qué aparece “YouTube no habilitó este video”?',
        r: 'O el video pide iniciar sesión (restricción de edad o video privado), o YouTube bloqueó nuestro servidor por un tiempo. Los videos privados y restringidos no se descargan; si es un bloqueo, vuelve a intentarlo más tarde.',
      },
      {
        p: '¿Hay límite de duración?',
        r: 'Sí: para mantener el servicio gratis, descargamos videos de hasta 2 horas. Las transmisiones en vivo solo se pueden descargar después de que se publique la grabación, y las publicaciones de fotos de TikTok todavía no son compatibles.',
      },
    ],
    relacionadas: ['audio/baixar', 'video/cortar', 'video/comprimir', 'converter', 'video/editor'],
  },

  'video/comprimir': {
    palavraChave: 'comprimir video',
    intencoes: [
      'reducir el tamaño de un video',
      'comprimir video para whatsapp',
      'reducir un video para enviarlo por correo',
      'video muy pesado',
    ],
    sobre: [
      'Haz un video más liviano para enviarlo por mensaje, adjuntarlo a un correo o liberar espacio. Eliges un nivel de compresión (Leve, Recomendada o Fuerte) o escribes el tamaño final en MB, y la calidad se calcula para que quepa en él, como en los 16 MB de WhatsApp.',
      'La compresión se hace en tu navegador: el video no sale de tu dispositivo. Si el navegador tiene aceleración de video, se usa; si no, el trabajo se hace en WebAssembly, más despacio. El resultado sale siempre en MP4, el formato que se abre en cualquier celular, computadora y red social.',
    ],
    passos: [
      'Haz clic en Elegir archivo o arrastra el video a la página.',
      'En Cómo comprimir, elige Por nivel (Leve, Recomendada o Fuerte) o Tamaño final y escribe el límite en MB.',
      'Haz clic en Comprimir video y sigue la barra de progreso.',
      'Compara el tamaño nuevo con el original y haz clic en Descargar.',
    ],
    formatos: { entrada: VIDEOS_ENTRADA, saida: ['MP4 (H.264)'] },
    perguntas: [
      {
        p: '¿Qué nivel de compresión elijo?',
        r: 'Leve mantiene hasta 1080p con calidad alta. Recomendada llega a 720p y funciona bien para WhatsApp y correo; Fuerte llega a 480p y genera el archivo más pequeño. Si el resultado queda más grande que el original, conservamos el original.',
      },
      {
        p: '¿Cómo hago que el video quepa en 16 MB para WhatsApp?',
        r: 'Elige Tamaño final y escribe 16. La calidad se calcula según la duración del video, con espacio reservado para el audio, y la resolución baja cuando hace falta. Si el video es demasiado largo para ese tamaño, te avisamos: entonces hay que cortar un fragmento antes o aceptar un límite mayor.',
      },
      {
        p: '¿Mi video se sube a algún servidor?',
        r: 'No. La compresión ocurre en tu navegador y el archivo no sale de tu dispositivo. Por eso, el tiempo depende de la potencia de tu computadora o celular.',
      },
      {
        p: '¿Hay límite de tamaño?',
        r: 'Aceptamos un video a la vez, de hasta 2 GB. Por encima de eso, el navegador suele quedarse sin memoria.',
      },
    ],
    relacionadas: ['video/cortar', 'video/juntar-dividir', 'converter', 'imagem/comprimir', 'pdf/comprimir'],
  },

  'video/editor': {
    palavraChave: 'editor de video en línea',
    intencoes: [
      'editor de video online gratis',
      'editar video en el navegador sin instalar',
      'unir videos y fotos con música',
      'editor de video sin marca de agua',
      'hacer video vertical para reels',
    ],
    sobre: [
      'Un editor con línea de tiempo y pistas que se abre en el navegador sin instalar nada. Arma videos, imágenes y GIF en secuencia; corta, divide, cambia la velocidad, recorta y gira; aplica filtros, efectos y transiciones; escribe textos y subtítulos, tapa rostros y quita el fondo verde. En el audio hay música, narración grabada con el micrófono, reducción de ruido, normalización en LUFS y ducking.',
      'Todo se procesa en tu dispositivo: los archivos no se suben. La vista previa se dibuja con las mismas funciones que generan el archivo final, y el proyecto queda guardado en el navegador para que sigas después. Al terminar, exporta en MP4, WebM, MOV, MKV, GIF o solo el sonido en MP3, con resolución de hasta 4K.',
    ],
    passos: [
      'Haz clic en Elegir archivos o suelta videos, imágenes, GIF o audios en el área de vista previa.',
      'Elige una herramienta en la barra lateral (Cortar, Transformar, Velocidad, Texto, Audio…) y ajusta las opciones en el panel de la derecha.',
      'Organiza clips y capas en la línea de tiempo: arrástralos para cambiarlos de lugar y tira de los extremos para acortarlos o alargarlos.',
      'Haz clic en Exportar, elige formato, resolución y calidad, y confirma.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros videos', 'GIF', 'JPG', 'PNG', 'WebP', 'MP3', 'WAV', 'M4A', 'OGG', 'FLAC'],
      saida: SAIDA_EDITOR,
    },
    perguntas: [
      {
        p: '¿Necesito instalar algún programa o crear una cuenta?',
        r: 'No. El editor funciona en el navegador, sin registro, y los archivos se quedan en tu dispositivo. Para exportar, el navegador tiene que codificar video (WebCodecs), algo que hacen las versiones actuales de Chrome, Edge y Firefox; si el tuyo no puede, el editor te avisa antes.',
      },
      {
        p: '¿El video exportado sale con marca de agua?',
        r: 'No. El archivo sale solo con lo que pusiste en él.',
      },
      {
        p: 'Si cierro la pestaña, ¿pierdo la edición?',
        r: 'No. El proyecto y los archivos usados quedan guardados en el propio navegador y vuelven cuando abres el editor de nuevo. Nada de eso sale de tu dispositivo; borrar los datos del sitio elimina ese borrador.',
      },
      {
        p: '¿Puedo hacer videos verticales para Reels, TikTok y Shorts?',
        r: 'Sí. En Medios → Proyecto, elige el formato de pantalla 9:16; también hay 16:9, 1:1, 4:5, 4:3 y 21:9. En Transformar → Posición, cada clip puede verse completo, llenar la pantalla o tener los bordes desenfocados.',
      },
      {
        p: '¿Qué formatos puedo exportar?',
        r: 'MP4, WebM, MOV y MKV, con resolución de hasta 4K o personalizada; GIF animado para videos de hasta 30 segundos (sin sonido), y MP3 solo con el audio. La calidad se puede elegir por nivel, por tamaño exacto del archivo o por bitrate.',
      },
    ],
    relacionadas: ['video/juntar-dividir', 'video/comprimir', 'video/baixar', 'audio/editor', 'imagem/editor', 'converter'],
  },

  'video/cortar': {
    palavraChave: 'cortar video',
    intencoes: [
      'quitar el inicio de un video',
      'borrar una parte del medio de un video',
      'acortar un video',
      'cortar video en línea',
    ],
    sobre: [
      'Corta el inicio y el final de un video o quita un fragmento del medio sin instalar nada. Defines el tramo que se queda escribiendo los tiempos, tirando de los extremos del clip en la línea de tiempo o dividiendo en el punto del cursor y eliminando la parte que no quieres.',
      'La página abre el editor de video ya en la herramienta Cortar, con las otras ediciones a mano: texto, música, filtros y velocidad. El video se procesa en tu navegador y no sale de tu dispositivo. Al final, exporta en MP4 o en otro formato.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'Lleva el cursor de la línea de tiempo hasta el punto del corte y haz clic en Cortar antes (Q) para quitar el inicio o en Cortar después (W) para quitar el final.',
      'Para quitar un fragmento del medio, haz clic en Dividir (S) al inicio y al final de ese fragmento, selecciona la parte del medio y haz clic en Eliminar clip.',
      'Haz clic en Exportar y descarga el video cortado.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: '¿Cómo corto en el segundo exacto?',
        r: 'Selecciona el clip y escribe los tiempos en “Del archivo, desde” y “Hasta”, en el panel Cortar. Justo debajo aparece cuánto va a durar el clip en la línea de tiempo.',
      },
      {
        p: '¿Puedo quitar varios fragmentos del mismo video?',
        r: 'Sí. Divide el clip las veces que necesites y elimina las partes que no quieres: lo que queda se une, en orden. Con Mover antes y Mover después, también cambias el orden de las partes.',
      },
      {
        p: '¿Puedo suavizar el corte?',
        r: 'Sí. En el panel Cortar, usa Fade in del clip y Fade out del clip para que la imagen y el sonido entren y salgan desde negro. Entre dos partes, puedes poner una transición en Transiciones.',
      },
      {
        p: '¿Puedo cortar un fragmento y guardarlo como GIF?',
        r: 'Sí. Al exportar, elige GIF: funciona con videos de hasta 30 segundos y sale sin sonido. Reduce el ancho o los cuadros por segundo para que el archivo sea más pequeño.',
      },
      {
        p: '¿Y si solo quiero dividir el video en partes?',
        r: 'Usa la herramienta Unir y dividir videos: divide en partes iguales, cada tantos segundos o en los tiempos que escribas, y descarga todo en un ZIP.',
      },
    ],
    relacionadas: ['video/juntar-dividir', 'video/comprimir', 'video/velocidade', 'audio/cortar', 'video/editor'],
  },

  'video/recortar': {
    palavraChave: 'recortar video',
    intencoes: [
      'quitar las franjas negras de un video',
      'poner un video en vertical para reels',
      'hacer un video cuadrado',
      'crop de video online',
    ],
    sobre: [
      'Recorta la imagen del video para quitar bordes, franjas negras, un logo en la esquina o cualquier cosa que no quieras mostrar. El recorte puede ser libre o con una proporción fija: 16:9, 9:16, 1:1, 4:5 o 4:3, y ves el resultado en la vista previa antes de aplicarlo.',
      'Recortar una parte de la imagen es distinto de cambiar el formato de pantalla del video final. Para poner en vertical un video horizontal, elige 9:16 en Medios → Proyecto y ajusta el encuadre en Transformar → Posición. Todo ocurre en tu navegador; el video no se sube.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video. El editor ya se abre en Transformar → Recortar.',
      'Elige la Proporción del recorte: Libre, 16:9, 9:16, 1:1, 4:5 o 4:3.',
      'Arrastra el rectángulo y las asas sobre el video, o escribe Izquierda, Arriba, Ancho y Alto en porcentaje.',
      'Haz clic en Aplicar y después en Exportar.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: '¿Por qué el recorte no quedó en el video?',
        r: 'El recorte solo se guarda después de hacer clic en Aplicar. Si cambias de herramienta o de tema antes, el rectángulo se descarta.',
      },
      {
        p: '¿Cómo paso un video horizontal a formato vertical (9:16)?',
        r: 'En Medios → Proyecto, elige el formato de pantalla 9:16. Después, en Transformar → Posición, usa Rellenar para cubrir la pantalla y mueve el encuadre, o Ajustar con el fondo Desenfocado para mostrar el video completo.',
      },
      {
        p: '¿El recorte se aplica a todos los clips?',
        r: 'No: cada clip tiene su propio recorte, así que selecciona y recorta uno por uno. El formato de pantalla, en Medios → Proyecto, sí vale para todo el video.',
      },
      {
        p: '¿El video pierde resolución al recortarlo?',
        r: 'Un poco: la parte que queda tiene menos píxeles que el cuadro completo. Elegir una resolución mayor al exportar hace el archivo más grande, pero no recupera detalle.',
      },
    ],
    relacionadas: ['video/girar', 'video/cortar', 'imagem/recortar', 'video/comprimir', 'video/editor'],
  },

  'video/girar': {
    palavraChave: 'girar video',
    intencoes: [
      'video grabado de lado',
      'voltear un video que está de cabeza',
      'quitar el efecto espejo de la cámara frontal',
      'rotar video 90 grados',
    ],
    sobre: [
      'Endereza un video grabado de lado o de cabeza con los botones de 90°, o corrige un horizonte torcido con el ángulo libre, de -180° a 180°. También puedes voltearlo en espejo en horizontal, útil cuando la cámara frontal deja los textos al revés, o en vertical.',
      'La página abre el editor de video en Transformar → Girar. El giro de 90° cambia el formato de la imagen, así que un video acostado queda de pie; el ángulo libre gira la imagen dentro de la pantalla. El procesamiento se hace en tu navegador y el archivo exportado no lleva marca de agua.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'En Transformar → Girar, haz clic en 90° izquierda o 90° derecha hasta que el video quede en la posición correcta.',
      'Si hace falta, usa Espejo ↔ o Espejo ↕, o ajusta el Ángulo para enderezar el horizonte.',
      'Haz clic en Exportar y descarga el video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: '¿Girar 90° deja barras negras a los lados?',
        r: 'No: el giro de 90° cambia el formato de la imagen, y un video acostado se vuelve un video de pie. El ángulo libre, en cambio, gira la imagen dentro de la pantalla y puede mostrar las esquinas; aumenta el Zoom en Transformar → Posición para ocultarlas.',
      },
      {
        p: '¿Cómo giro varios videos a la vez?',
        r: 'Gira un clip y haz clic en Aplicar a todos los clips, que aparece cuando el proyecto tiene más de uno. El mismo giro y el mismo espejo pasan a los otros clips.',
      },
      {
        p: '¿Cuándo uso Espejo?',
        r: 'Cuando la cámara frontal deja textos y logos al revés, o para cambiar el lado de una escena. Espejo ↔ voltea de izquierda a derecha; Espejo ↕ voltea de arriba abajo. El sonido no cambia.',
      },
      {
        p: '¿El video pierde calidad al girarlo?',
        r: 'El video se vuelve a codificar al exportar. Con la resolución Original y la calidad Alta o Máxima, la diferencia con el archivo original es pequeña.',
      },
    ],
    relacionadas: ['video/recortar', 'video/cortar', 'imagem/girar', 'video/comprimir', 'video/editor'],
  },

  'video/velocidade': {
    palavraChave: 'acelerar un video',
    intencoes: [
      'poner un video en cámara lenta',
      'slow motion online',
      'poner un video al revés',
      'hacer un timelapse de un video',
      'video a 2x',
    ],
    sobre: [
      'Acelera un video para acortar una escena larga o ponlo en cámara lenta para mostrar un detalle. Hay velocidades listas de 0,25× a 8× y un campo para escribir cualquier valor de 0,1× a 10×. En Curva, la velocidad cambia dentro del tramo, con rampas listas como Héroe y Montaje o cinco puntos que arrastras.',
      'También puedes hacer que el video se reproduzca al revés y elegir si la voz mantiene el tono o se vuelve grave y aguda, como en una cinta. La página abre el editor de video ya en Velocidad; el procesamiento se hace en tu navegador, sin subir el archivo.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'En Velocidad → Constante, haz clic en una de las velocidades listas o escribe el valor.',
      'Para que la velocidad varíe dentro del tramo, abre Curva y elige una rampa o arrastra los puntos. Marca Al revés (reversa) si quieres el video de atrás hacia adelante.',
      'Haz clic en Exportar y descarga el video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: '¿El sonido queda raro al acelerar o ralentizar?',
        r: 'Con Mantener el tono de la voz activado, que es lo predeterminado, el habla va más rápido o más lento sin volverse aguda ni grave. Desactivado, el sonido cambia de tono junto con la velocidad, como una cinta.',
      },
      {
        p: '¿Cómo cambio la velocidad solo de una parte del video?',
        r: 'Divide el clip al inicio y al final de esa parte (Dividir, en el panel Cortar), selecciona el fragmento y cambia solo su velocidad. Para pasar de normal a lento poco a poco, usa una curva.',
      },
      {
        p: '¿Qué es la curva de velocidad?',
        r: 'Es una rampa: la velocidad cambia a lo largo del tramo. Hay rampas listas como Héroe (cámara lenta en el medio), Acelerar y Desacelerar, y puedes arrastrar los 5 puntos (inicio, ¼, mitad, ¾ y final). La duración en la línea de tiempo se ajusta sola.',
      },
      {
        p: '¿Puedo hacer un timelapse?',
        r: 'Sí. Usa 4× u 8× en las velocidades listas, o escribe hasta 10×. Si no te interesa el sonido acelerado, marca Quitar el sonido original (silencio) en Audio.',
      },
    ],
    relacionadas: ['video/cortar', 'audio/velocidade', 'video/musica', 'video/filtros', 'video/editor'],
  },

  'video/texto': {
    palavraChave: 'agregar texto y subtítulos',
    intencoes: [
      'escribir en un video',
      'poner subtítulos a un video',
      'importar un archivo srt al video',
      'título animado en un video',
      'subtítulos incrustados en el video',
    ],
    sobre: [
      'Escribe títulos, llamados y subtítulos encima del video y elige cuándo aparece y desaparece cada texto. Hay estilos listos (Título, Subtítulo, Contorno, Neón, Cine y otros), diez fuentes, contorno, sombra, caja de fondo y animaciones de entrada y salida, como deslizar, zoom y máquina de escribir.',
      'Si ya tienes los subtítulos en un archivo .srt o .vtt, impórtalo: cada línea se convierte en un texto en el momento justo, en una pista propia. El texto queda grabado en la imagen del video exportado. La página abre el editor de video en Texto, y todo se hace en tu navegador.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'Lleva el cursor hasta donde debe aparecer el texto y haz clic en un estilo en Estilos, o en Nuevo texto.',
      'Escribe el texto en el panel, ajusta fuente, color, Contorno y Animar, y arrastra la caja en el video para ubicarla. En la línea de tiempo, tira de los extremos para definir cuánto tiempo se queda.',
      'Haz clic en Exportar y descarga el video con el texto.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros', 'SRT y VTT (subtítulos)'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'GIF', 'SRT (subtítulos)'],
    },
    perguntas: [
      {
        p: '¿Cómo pongo subtítulos de un archivo .srt?',
        r: 'En Texto → Subtítulos, haz clic en Importar subtítulos y elige el archivo .srt o .vtt. Cada línea entra en el momento justo, en una pista llamada Subtítulos, con el estilo Subtítulo. Después puedes editar cada una o cambiar el estilo.',
      },
      {
        p: '¿Los subtítulos se generan automáticamente a partir del habla?',
        r: 'No. El editor no transcribe el audio: escribes los textos o importas un archivo .srt o .vtt listo. Después de editarlos, puedes descargar los textos de la pista como .srt, en Texto → Subtítulos.',
      },
      {
        p: '¿Quien ve el video puede desactivar los subtítulos?',
        r: 'No. El texto se graba en la imagen del video (subtítulos incrustados). Si necesitas subtítulos que se puedan activar y desactivar, descarga el .srt y súbelo junto con el video a la plataforma.',
      },
      {
        p: '¿Qué fuentes puedo usar?',
        r: 'Inter y Plus Jakarta Sans vienen con el sitio; Arial, Verdana, Trebuchet MS, Georgia, Times New Roman, Courier New, Impact y Comic Sans MS usan las fuentes de tu sistema. También puedes cambiar el grosor, la cursiva, las mayúsculas y el espacio entre letras y entre líneas.',
      },
    ],
    relacionadas: ['video/musica', 'video/censurar', 'imagem/texto', 'video/cortar', 'video/editor'],
  },

  'video/musica': {
    palavraChave: 'agregar música',
    intencoes: [
      'poner música de fondo a un video',
      'grabar una narración sobre un video',
      'bajar la música cuando alguien habla',
      'cambiar el audio de un video',
      'agregar efectos de sonido a un video',
    ],
    sobre: [
      'Agrega música de fondo, un efecto de sonido o una narración al video. La narración puede venir de un archivo o grabarse con el micrófono ahí mismo, con el video reproduciéndose sin sonido para que lo sigas. La música puede repetirse hasta el final y bajar sola cuando hay voz (ducking).',
      'El editor de video se abre en Audio → Agregar, con lo demás a mano: volumen por tramo, fades, reducción de ruido, ecualizador y normalización a -14 o -16 LUFS. La mezcla la hace FFmpeg en tu dispositivo; ni el video ni la música se suben.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'En Audio → Agregar, haz clic en Música, Efecto de sonido o Narración (archivo), o en Grabar para narrar con el micrófono.',
      'Selecciona la música y, en Volumen, ajusta el volumen y los fades, y marca Repetir (loop) y Bajar solo cuando haya voz (ducking).',
      'Haz clic en Exportar y descarga el video con el sonido nuevo.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM y otros videos', 'MP3', 'WAV', 'M4A', 'AAC', 'OGG', 'OPUS', 'FLAC'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'MP3 (solo el audio)'],
    },
    perguntas: [
      {
        p: '¿Cómo cambio el sonido original por la música?',
        r: 'Selecciona el clip de video y, en Audio → Volumen, marca Quitar el sonido original (silencio). Después agrega la música en Audio → Agregar.',
      },
      {
        p: '¿Qué es el ducking?',
        r: 'Es que la música baje sola mientras el video o la narración tienen sonido. Para activarlo, selecciona la música y marca Bajar solo cuando haya voz (ducking), en Audio → Volumen.',
      },
      {
        p: 'La música es más corta que el video. ¿Qué hago?',
        r: 'Marca Repetir (loop): vuelve a sonar desde el inicio hasta el final del elemento en la línea de tiempo. Tira del extremo del elemento en la pista hasta donde debe llegar la música y usa el Fade out del sonido para terminar suave.',
      },
      {
        p: '¿Puedo descargar solo el audio del montaje?',
        r: 'Sí. En Audio → General, haz clic en Descargar solo el sonido (MP3), o elige MP3 en la ventana de exportación. Sale la mezcla del sonido de los clips con la música, los efectos y la narración.',
      },
      {
        p: '¿Puedo usar cualquier canción?',
        r: 'Para publicar, usa canciones tuyas, libres de derechos o que tengas licencia para usar. Plataformas como YouTube e Instagram pueden silenciar o bloquear videos con música protegida.',
      },
    ],
    relacionadas: ['audio/editor', 'audio/gravador', 'audio/melhorar-voz', 'video/texto', 'audio/baixar', 'video/editor'],
  },

  'video/filtros': {
    palavraChave: 'filtros de video',
    intencoes: [
      'aclarar un video oscuro',
      'poner un video en blanco y negro',
      'filtro vintage para video',
      'corregir el color de un video',
      'aumentar el contraste y la saturación',
    ],
    sobre: [
      'Aplica un filtro listo al video o corrige la imagen a mano. Los filtros vienen en grupos como Cine, Vintage, B/N, Fríos, Cálidos y Dramáticos, cada uno con intensidad ajustable. En Personalizado hay controles de luz (exposición, brillo, contraste, sombras, iluminaciones), color (temperatura, saturación, intensidad), tonos y detalle (nitidez, viñeta).',
      'Ves el resultado en vivo en la vista previa, y el archivo exportado sale igual. La página abre el editor de video en Filtros; el video se procesa en tu navegador y no sale de tu dispositivo. Para efectos como VHS, glitch y grano, usa la herramienta Efectos, justo debajo en la barra lateral.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'En Filtros → Listos, haz clic en un filtro y ajusta la Intensidad.',
      'Para corregir a mano, abre Personalizado y mueve Luz, Color, Tonos o Detalle. Haz doble clic en un control para volver a cero.',
      'Haz clic en Exportar y descarga el video.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: '¿Cómo aclaro un video oscuro?',
        r: 'En Filtros → Personalizado → Luz, sube Exposición o Sombras. Sombras aclara solo las partes oscuras, sin quemar las partes claras. Si la imagen queda sin vida, sube un poco el Contraste.',
      },
      {
        p: '¿El filtro se aplica a todos los clips?',
        r: 'El filtro se aplica al clip seleccionado. Para tener el mismo aspecto en todo el video, crea una capa de ajuste en Elementos → Ajuste → En todo el video y elige el filtro en ella: se aplica a todo lo que esté debajo.',
      },
      {
        p: '¿Puedo usar el filtro solo en un tramo?',
        r: 'Sí. Crea una capa de ajuste en Elementos → Ajuste → En el cursor y tira de sus extremos en la línea de tiempo. El filtro solo se aplica mientras ella aparece, y Fuerza del ajuste controla la intensidad.',
      },
      {
        p: '¿Cómo pongo el video en blanco y negro?',
        r: 'Elige un filtro del grupo B/N, como Noir o Alto contraste, o, en Personalizado → Color, lleva Blanco y negro al 100%.',
      },
    ],
    relacionadas: ['imagem/filtros', 'video/fundo-verde', 'video/velocidade', 'video/texto', 'video/editor'],
  },

  'video/censurar': {
    palavraChave: 'difuminar rostro',
    intencoes: [
      'difuminar la placa de un auto en un video',
      'pixelar una cara en un video',
      'ocultar datos personales en un video',
      'poner una franja negra en un video',
      'censurar parte de un video',
    ],
    sobre: [
      'Oculta rostros, placas de autos, pantallas con datos y cualquier área que no deba aparecer. El área puede pixelarse, desenfocarse o taparse con una franja de color o con un vidrio esmerilado, con forma de rectángulo, rectángulo redondeado o elipse, y solo aparece en el tramo que elijas.',
      'El video se procesa en tu navegador, así que el material sensible no se sube a ningún servidor. La página abre el editor de video en Elementos → Censura; cada área de censura queda en una pista de la línea de tiempo, como un texto, y se puede mover y estirar.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video.',
      'Lleva el cursor hasta donde aparece el rostro o la placa y haz clic en Nueva censura.',
      'Arrastra el área sobre lo que quieres ocultar y elige el estilo (Pixelado, Desenfoque, Franja o Vidrio esmerilado), la forma y la Intensidad.',
      'En la línea de tiempo, tira de los extremos de la censura para cubrir el tramo correcto y haz clic en Exportar.',
    ],
    formatos: { entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros'], saida: SAIDA_EDITOR },
    perguntas: [
      {
        p: '¿La censura sigue el rostro cuando la persona se mueve?',
        r: 'No automáticamente: el área se queda donde la pusiste. Si la persona camina, divide la censura en partes (Dividir aquí, en el panel Cortar) y reubica cada una, o usa un área más grande que cubra todo el recorrido.',
      },
      {
        p: '¿Alguien puede quitar la censura del video exportado?',
        r: 'El área se graba en la imagen del archivo exportado. Aun así, el pixelado o el desenfoque con intensidad baja pueden dejar el rostro reconocible: aumenta la Intensidad o usa la Franja, que tapa por completo.',
      },
      {
        p: '¿Puedo censurar varias áreas al mismo tiempo?',
        r: 'Sí. Cada clic en Nueva censura crea otra área, con estilo, forma y tiempo propios. También puedes hacer clic derecho en el video y elegir Censurar aquí.',
      },
      {
        p: '¿Y para ocultar una grosería en el audio?',
        r: 'La censura solo oculta la imagen. Para el sonido, usa Audio → Por tramo: agrega puntos de volumen alrededor de la palabra y baja el volumen a cero entre ellos.',
      },
    ],
    relacionadas: ['imagem/pixelar', 'video/recortar', 'video/texto', 'imagem/metadados', 'video/editor'],
  },

  'video/fundo-verde': {
    palavraChave: 'quitar el fondo verde',
    intencoes: [
      'chroma key online',
      'cambiar el fondo de un video',
      'quitar la pantalla verde',
      'poner una imagen detrás de la persona en un video',
      'chroma key con fondo azul',
    ],
    sobre: [
      'Quita el fondo verde de un video y pon otra cosa en su lugar: una imagen, otro video (que se repite en bucle), un color o el mismo video desenfocado. También funciona con fondo azul, blanco, negro u otro color liso, elegido en el selector o con el cuentagotas, en los navegadores que lo ofrecen.',
      'El color se quita cuadro por cuadro en tu dispositivo, igual en la vista previa y en el archivo final, sin subir nada. La página abre el editor de video en Fondo. Para poner a la persona recortada sobre otro video del proyecto, coloca el video con pantalla verde en una pista superior y activa el chroma key en él.',
    ],
    passos: [
      'Haz clic en Elegir archivos y abre el video grabado con fondo verde.',
      'En Fondo → Quitar el color, haz clic en Verde (o en otro color, o en Tomar para usar el cuentagotas) y ajusta Tolerancia, Suavidad del borde y Quitar el reflejo del color.',
      'En Fondo nuevo, elige qué va en su lugar: Color, Imagen, Video o Desenfocado. Para Imagen o Video, haz clic en Elegir.',
      'Haz clic en Exportar y descarga el video.',
    ],
    formatos: {
      entrada: ['MP4', 'MOV', 'MKV', 'WebM', 'AVI y otros', 'JPG, PNG o WebP (fondo nuevo)'],
      saida: ['MP4', 'WebM', 'MOV', 'MKV', 'GIF'],
    },
    perguntas: [
      {
        p: 'Quedó verde en los bordes o en el cabello. ¿Cómo lo soluciono?',
        r: 'Sube Quitar el reflejo del color, que elimina el verde que se filtra en el cabello y los bordes, y sube un poco la Suavidad del borde. Si todavía queda fondo, aumenta la Tolerancia; si empieza a desaparecer parte de la persona, bájala.',
      },
      {
        p: '¿Funciona sin pantalla verde, con cualquier fondo?',
        r: 'El chroma key quita un color liso: funciona con fondo verde, azul o una pared de color uniforme y bien iluminada. Un fondo con objetos o varios colores no se quita por completo.',
      },
      {
        p: '¿Puedo poner a la persona recortada encima de otro video?',
        r: 'Sí. Deja el video de fondo en la pista principal y coloca el video con pantalla verde encima, en Elementos → Imagen. Selecciónalo, activa el chroma key en Fondo y mueve o cambia el tamaño de la persona directo en la vista previa.',
      },
      {
        p: '¿Qué hace la opción Desenfocado?',
        r: 'En vez de cambiar el fondo, usa el mismo video desenfocado detrás de quien quedó, como una cámara con fondo desenfocado. La fuerza del efecto está en Desenfoque del fondo.',
      },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/desfocar-fundo', 'video/filtros', 'video/recortar', 'video/editor'],
  },

  'video/juntar-dividir': {
    palavraChave: 'unir videos',
    intencoes: [
      'juntar varios videos en uno',
      'dividir un video en partes para historias',
      'cortar un video cada 60 segundos',
      'unir videos de diferentes tamaños',
      'separar un video largo en partes',
    ],
    sobre: [
      'Une hasta 20 videos en uno solo, en el orden que elijas, aunque tengan tamaños, proporciones o cuadros por segundo diferentes: cada uno se encaja en el tamaño final con barras negras, sin deformarse. Los videos sin sonido entran con silencio, para que el audio de los demás no se desfase.',
      'O divide un video en partes: iguales, cada tantos segundos (60 para Historias de 1 minuto, por ejemplo) o en los tiempos que escribas. Todo se ejecuta en WebAssembly en tu navegador, sin subir el archivo. Para montar con transiciones, texto y música, usa el editor de video.',
    ],
    passos: [
      'Elige Unir o Dividir arriba de la herramienta.',
      'Para unir, agrega dos o más videos, ordénalos con las flechas, elige el Tamaño del video final y haz clic en Unir videos.',
      'Para dividir, abre el video, elige Cómo dividir (En partes iguales, Cada X segundos o En los tiempos) y haz clic en Dividir video.',
      'Descarga el resultado: las partes salen una por una o todas juntas en Descargar todo (.zip).',
    ],
    formatos: { entrada: VIDEOS_ENTRADA, saida: ['MP4', 'MOV', 'MKV', 'WebM', 'ZIP (con las partes)'] },
    perguntas: [
      {
        p: '¿Puedo unir un video vertical con uno horizontal?',
        r: 'Sí. En Tamaño del video final, elige Igual al primer video o un tamaño fijo, como 1080×1920 (vertical) o 1920×1080 (horizontal). Los videos de otro formato entran con barras negras, sin deformarse.',
      },
      {
        p: '¿Por qué tarda en unirlos?',
        r: 'Para unir videos diferentes, cada uno se convierte al mismo tamaño, a 30 cuadros por segundo y al mismo formato de audio, todo en WebAssembly en tu dispositivo. Los videos largos pueden tardar algunos minutos.',
      },
      {
        p: '¿Qué es “Corte exacto al segundo”?',
        r: 'Desactivado, la división es instantánea porque no recodifica, pero cada corte cae en el fotograma clave más cercano, con una diferencia de hasta unos 2 segundos. Activado, el video se recodifica en MP4: el corte es preciso, pero más lento.',
      },
      {
        p: '¿Cómo indico los tiempos para dividir?',
        r: 'En En los tiempos, escribe minutos y segundos separados por comas, como 0:30, 1:15, 2:40. Cada tiempo es un punto de corte, así que tres tiempos generan cuatro partes.',
      },
      {
        p: '¿Cuántas partes puedo generar?',
        r: 'En partes iguales, de 2 a 50. Cada X segundos, hasta 200 partes. Todas se pueden descargar juntas en un ZIP.',
      },
    ],
    relacionadas: ['video/cortar', 'video/editor', 'video/comprimir', 'audio/juntar-dividir', 'pdf/unir'],
  },
}
