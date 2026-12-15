/**
 * Contenido de las páginas de imagen, en español (ver ../README.md).
 * Misma estructura que ../imagem.js.
 */
export default {
  'imagem/comprimir': {
    palavraChave: 'comprimir imágenes',
    intencoes: ['reducir el tamaño de una foto', 'bajar el peso de imágenes para una página web', 'comprimir jpg y png sin perder calidad', 'reducir kb de una foto para enviarla'],
    sobre: [
      'Reduce el peso de fotos e imágenes JPG, PNG, WebP y AVIF para enviarlas por mensaje, adjuntarlas en un formulario o publicarlas en un sitio web. El JPG pasa por MozJPEG, WebP y AVIF salen con la calidad ajustada, y el PNG se recomprime sin pérdida con OxiPNG. Puedes agregar varias imágenes a la vez y descargarlas una por una o todas en un ZIP.',
      'La compresión se hace en tu navegador: las imágenes no salen de tu dispositivo. Si una imagen ya estaba optimizada y quedaría más pesada, la herramienta te devuelve la original en lugar de empeorar el archivo.',
    ],
    passos: [
      'Arrastra las imágenes a la página, haz clic en Elegir archivos o pégalas con Ctrl+V.',
      'En Compresión, elige Ligera, Equilibrada, Fuerte o Manual (para definir la calidad exacta).',
      'Si quieres, cambia el Formato y usa Reducir dimensiones para limitar el lado mayor de la imagen.',
      'Haz clic en Comprimir y descarga cada archivo o usa Descargar todo (.zip).',
    ],
    formatos: { entrada: ['JPG', 'PNG', 'WebP', 'AVIF'], saida: ['JPG', 'PNG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Comprimir la imagen le quita calidad?', r: 'Depende del nivel. En Ligera la diferencia no se nota a simple vista; Equilibrada sirve bien para sitios web y mensajes; Fuerte genera archivos muy livianos, pero los detalles finos pueden perder nitidez. Un PNG que se mantiene en PNG se recomprime sin pérdida.' },
      { p: '¿Por qué mi PNG casi no se redujo?', r: 'Si mantienes el formato PNG, la compresión es sin pérdida y la ganancia suele ser menor. Para reducir más, cambia el Formato a WebP (conserva la transparencia) o JPG (sin transparencia), o baja las dimensiones en Reducir dimensiones.' },
      { p: '¿Qué es lo que más reduce el tamaño de una foto del celular?', r: 'Reducir las dimensiones. Las fotos del celular suelen tener 4000 px o más de ancho; limitar el lado mayor a 1920 px (Full HD) o 1280 px quita buena parte del peso sin diferencia visible en una pantalla común.' },
      { p: '¿Cuántas imágenes puedo comprimir a la vez?', r: 'Hasta 200 imágenes por vez, de hasta 60 MB cada una. Al final, las descargas una por una o todas juntas en un archivo ZIP.' },
      { p: '¿La imagen comprimida conserva los datos EXIF, como el GPS?', r: 'No. La imagen se genera de nuevo a partir de los píxeles, así que la cámara, la fecha y la ubicación quedan fuera. La excepción es cuando la original ya estaba optimizada y se devuelve sin cambios.' },
    ],
    relacionadas: ['imagem/redimensionar', 'converter', 'imagem/metadados', 'pdf/comprimir', 'video/comprimir'],
  },

  'imagem/editor': {
    palavraChave: 'editor de fotos en línea',
    intencoes: ['editar fotos en el navegador sin instalar nada', 'alternativa a photoshop en línea gratis', 'editar imagen con capas', 'quitar fondo y recortar foto en el mismo lugar'],
    sobre: [
      'Un editor de imágenes en el navegador: filtros y ajustes de luz y color, efectos, recorte, giro, cambio de tamaño, quitar el fondo, desenfocar el fondo y borrar objetos con IA. También puedes escribir, dibujar, insertar formas y otras imágenes, cada una en una capa que mueves, giras, deformas en perspectiva y reorganizas.',
      'Todo se procesa en tu dispositivo y la imagen no se sube. Las herramientas de IA descargan el modelo de Hugging Face la primera vez y lo guardan en el navegador. El trabajo queda guardado en este navegador: si sales y vuelves, sigues donde lo dejaste, y Ctrl+Z deshace cada paso.',
    ],
    passos: [
      'Haz clic en Elegir o arrastra una imagen, o empieza con un lienzo en blanco.',
      'Elige una herramienta en la barra de la izquierda (Foto, Retoque, Crear u Organizar) y ajusta las opciones en el panel de la derecha.',
      'Usa Capas para cambiar el orden, ocultar o bloquear textos, formas e imágenes.',
      'Haz clic en Descargar, elige PNG, JPG, WebP o AVIF y la calidad, y guarda.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Tengo que instalar algo o crear una cuenta?', r: 'No. El editor funciona directo en el navegador, sin registro. La imagen se abre y se procesa en tu dispositivo.' },
      { p: '¿Cuál es el tamaño máximo de imagen?', r: 'Hasta 60 MB por imagen. Los GIF se abren por el primer cuadro, y los SVG se convierten en imagen de píxeles al abrirlos.' },
      { p: '¿Cómo funciona la IA sin subir la foto?', r: 'Los modelos de IA (quitar fondo, borrar objeto, selección inteligente) se descargan de Hugging Face la primera vez que usas cada uno y quedan guardados en el navegador. Después se ejecutan en tu dispositivo, con la tarjeta de video o el procesador.' },
      { p: '¿Pierdo lo que hice si cierro la página?', r: 'No. El proyecto queda guardado en este navegador, con las capas y el historial de edición. Al volver a la página, la imagen se abre como la dejaste.' },
      { p: '¿La imagen descargada lleva los metadatos de la foto original?', r: 'No. Al descargar, los metadatos como EXIF y GPS quedan fuera del archivo.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/favicon', 'imagem/cores', 'video/editor', 'pdf/editor'],
  },

  'imagem/recortar': {
    palavraChave: 'recortar imagen',
    intencoes: ['recortar foto cuadrada para instagram', 'recortar foto en 9:16 para historias', 'cortar una parte de una imagen', 'encuadrar foto en línea'],
    sobre: [
      'Elige la parte de la foto que se queda y descarta el resto. Ajustas el área con las manijas, libre o fija en una proporción lista: 1:1, 4:5, 4:3, 3:2, 16:9 o 9:16. En Objeto (IA), basta con hacer clic en un objeto de la foto para que el cuadro de recorte se ajuste alrededor de él.',
      'La página abre el editor de imágenes ya en Recortar, así que girar, cambiar el tamaño, los filtros, el texto y quitar el fondo siguen a un clic. El recorte se hace en tu navegador y la imagen no sale de tu dispositivo.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Proporción, elige Libre o una proporción y arrastra las manijas hasta encuadrar lo que quieres conservar.',
      'Haz clic en Aplicar (o presiona Enter) para confirmar el recorte.',
      'Haz clic en Descargar y elige el formato.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Qué proporción uso para Instagram y las historias?', r: 'Para el feed, 1:1 (cuadrada) o 4:5 (vertical); para historias, Reels y TikTok, 9:16. La proporción 16:9 es la de videos y pantallas en horizontal.' },
      { p: '¿Por qué el recorte no cambió la imagen?', r: 'El recorte es una vista previa hasta que haces clic en Aplicar o presionas Enter. Si sales de la herramienta sin aplicarlo, se descarta; Cancelar regresa el cuadro a la imagen completa.' },
      { p: '¿Recortar baja la calidad de la foto?', r: 'No. La parte que se queda conserva los mismos píxeles; solo baja la resolución total, porque la imagen queda más chica. El tamaño final en píxeles aparece debajo del panel mientras ajustas.' },
      { p: '¿Cómo recorto a un tamaño exacto en píxeles?', r: 'Recorta en la proporción correcta y después usa la herramienta Tamaño, al lado, para definir el ancho y el alto. En Tamaño, los formatos de redes sociales ya recortan y ajustan la foto de una sola vez.' },
    ],
    relacionadas: ['imagem/redimensionar', 'imagem/girar', 'imagem/miniatura', 'video/recortar', 'imagem/comprimir'],
  },

  'imagem/redimensionar': {
    palavraChave: 'redimensionar imagen',
    intencoes: ['cambiar el tamaño de una foto en píxeles', 'bajar la resolución de una imagen', 'ajustar foto al tamaño de instagram', 'agrandar imagen'],
    sobre: [
      'Cambia el ancho y el alto de una imagen en píxeles. Con Mantener la proporción marcado, escribes una sola medida y la otra se ajusta sola; si lo desmarcas, la imagen se estira a las medidas que indiques. Hay atajos del 25% al 200% y, en Redes sociales, tamaños listos para Instagram, historias, YouTube, Facebook, X y LinkedIn.',
      'La página abre el editor de imágenes ya en Tamaño, con recortar, girar, filtros y texto en la misma barra, por si quieres ajustar algo más antes de descargar. Todo se hace en el navegador, sin subir la imagen.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Medidas, escribe el Ancho o el Alto en px, o usa uno de los Atajos de porcentaje.',
      'Para redes sociales, abre Redes sociales y haz clic en el formato que necesitas.',
      'Haz clic en Descargar y elige el formato y la calidad.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Los tamaños de redes sociales estiran la foto?', r: 'No. La foto cubre el nuevo formato y lo que sobra se recorta, centrado. Si la foto tiene otra proporción, parte de los bordes se pierde; recórtala antes si quieres elegir el encuadre.' },
      { p: '¿Agrandar la imagen mejora la resolución?', r: 'No crea detalles que la foto no tenía. La imagen gana más píxeles, pero se ve más suave de cerca. Agrandar sirve para llegar a un tamaño mínimo exigido, no para recuperar nitidez.' },
      { p: '¿Puedo volver al tamaño original?', r: 'Sí. En Atajos, el botón Original regresa a la resolución de la foto, y Ctrl+Z deshace cada cambio.' },
      { p: '¿Puedo redimensionar varias imágenes a la vez?', r: 'El editor trabaja con una imagen a la vez. Para un lote, usa Comprimir imagen: la opción Reducir dimensiones limita el lado mayor de todas las imágenes de una sola vez.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/recortar', 'imagem/miniatura', 'imagem/favicon', 'converter'],
  },

  'imagem/girar': {
    palavraChave: 'girar imagen',
    intencoes: ['girar una foto que quedó de lado', 'voltear imagen en espejo', 'enderezar un horizonte chueco', 'voltear foto de cabeza', 'invertir una selfie'],
    sobre: [
      'Gira la foto 90° a la izquierda o a la derecha, voltéala en espejo en horizontal o en vertical y endereza un horizonte chueco. En Enderezar, dibujas una línea sobre algo que debería estar recto, como el horizonte o una pared, o ajustas el ángulo entre -45° y 45°, y eliges si recortas los bordes o amplías el lienzo.',
      'La página abre el editor de imágenes ya en Girar, con recortar, tamaño, filtros y las demás herramientas en la misma barra, para terminar la foto sin cambiar de página. La imagen se procesa en tu navegador y no se sube.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Girar y voltear, usa 90° izquierda, 90° derecha, Horizontal o Vertical.',
      'Para corregir un ángulo, abre Enderezar, dibuja una línea en la imagen o usa el control Ángulo, y haz clic en Aplicar.',
      'Haz clic en Descargar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Girar 90° o voltear en espejo baja la calidad?', r: 'No. Girar 90° y voltear solo reorganizan los píxeles. El archivo se codifica de nuevo al descargarlo, en el formato y la calidad que elijas.' },
      { p: '¿Qué diferencia hay entre Recortar los bordes y Ampliar el lienzo?', r: 'Al enderezar, la imagen inclinada deja esquinas vacías. Recortar los bordes corta al rectángulo más grande sin esquinas vacías; Ampliar el lienzo mantiene la foto completa y deja las esquinas transparentes, por eso un JPG pasa a guardarse como PNG.' },
      { p: 'Mi foto se ve de lado en un programa y derecha en otro. ¿Por qué?', r: 'Muchas cámaras guardan la orientación en los metadatos, y no todos los programas la respetan. El editor aplica esa orientación al abrir, y la imagen descargada ya sale con los píxeles en la posición correcta.' },
      { p: '¿Cómo volteo una selfie con el texto al revés?', r: 'Usa Voltear en Horizontal: la izquierda y la derecha se intercambian y el texto vuelve a leerse bien.' },
    ],
    relacionadas: ['imagem/recortar', 'imagem/redimensionar', 'video/girar', 'pdf/organizar', 'imagem/metadados'],
  },

  'imagem/filtros': {
    palavraChave: 'filtros de fotos',
    intencoes: ['poner una foto en blanco y negro', 'aclarar una foto oscura', 'filtro vintage en línea', 'ajustar brillo y contraste de una imagen', 'aumentar la nitidez de una foto'],
    sobre: [
      'Elige entre filtros listos, organizados en Clásicos, Cine, Vintage, B/N, Fríos, Cálidos, Dramáticos y Suaves, con la vista previa de cada uno en tu propia foto y un control de intensidad. En Personalizado, ajustas a mano la luz (exposición, brillo, contraste, sombras, luces), el color (temperatura, saturación, intensidad, tono), los tonos y el detalle (nitidez, claridad, viñeta).',
      'La página abre el editor de imágenes ya en Filtros; al lado están Efectos (grano de película, glitch, óleo y otros), recorte y texto, para combinarlos con el filtro. Todo funciona en el navegador, sin subir la foto.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Listos, elige un grupo y haz clic en un filtro; ajusta la Intensidad.',
      'Para ajustar a mano, abre Personalizado y usa las secciones Luz, Color, Tonos y Detalle.',
      'Haz clic en Descargar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Puedo partir de un filtro listo y ajustarlo después?', r: 'Sí. Con un filtro elegido, abre Personalizado: sus valores ya aparecen en los controles para que los cambies. El botón Restablecer regresa al filtro como era.' },
      { p: '¿Cómo pongo la foto en blanco y negro?', r: 'En el grupo B/N hay opciones como B/N, Noir, B/N suave y Alto contraste. En Personalizado, el control Blanco y negro, en la sección Color, da el mismo efecto en la medida que quieras.' },
      { p: '¿Cómo quito el filtro o pongo un ajuste en cero?', r: 'En Listos, haz clic en Quitar el filtro. En Personalizado, haz doble clic en un control para volverlo a cero, o usa Restablecer ajustes.' },
      { p: '¿Puedo aplicar el filtro solo a una parte del montaje?', r: 'Sí, a una capa de imagen: selecciona la capa antes y el filtro se aplica solo a ella. El panel indica en qué capa lo estás aplicando, y Usar en la foto regresa a la imagen principal.' },
    ],
    relacionadas: ['imagem/texto', 'imagem/desfocar-fundo', 'imagem/cores', 'video/filtros', 'imagem/comprimir'],
  },

  'imagem/texto': {
    palavraChave: 'agregar texto a imagen',
    intencoes: ['escribir sobre una foto', 'poner texto a una foto', 'agregar un pie de foto', 'hacer un meme con texto', 'escribir una frase en una foto con contorno'],
    sobre: [
      'Haz clic donde quieres escribir y el texto aparece en la foto. Eliges entre 10 fuentes, como Inter, Arial, Georgia e Impact, el tamaño, el color, negrita, cursiva, mayúsculas y la alineación. Puedes ponerles contorno a las letras, sombra y un cuadro de fondo con opacidad ajustable, útil cuando la foto es clara o tiene muchos detalles.',
      'La página abre el editor de imágenes ya en Texto. Cada texto es una capa que mueves, giras y editas cuando quieras, y las formas, el dibujo y los filtros están en la misma barra. No se sube nada.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'Haz clic en la imagen donde quieres escribir, o en Agregar texto.',
      'Escribe el texto y ajusta la fuente, el tamaño y el color; en Contorno y cuadro, activa el contorno, la sombra o el fondo detrás del texto.',
      'Arrastra el texto a la posición correcta y haz clic en Descargar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Cómo hago que el texto se lea bien sobre una foto clara?', r: 'Activa el Contorno (stroke) con un color oscuro, o la opción Fondo detrás del texto, en Cuadro, y ajusta la opacidad del cuadro. La sombra también ayuda a destacar las letras.' },
      { p: '¿Puedo cambiar el texto después de escribirlo?', r: 'Sí. Haz clic en el texto para editar el contenido y el estilo. Sigue siendo editable mientras el proyecto esté abierto o guardado en el navegador; en la imagen descargada, pasa a ser parte de la foto.' },
      { p: '¿Puedo poner más de un texto en la misma imagen?', r: 'Sí. Cada texto es una capa aparte. En Capas, cambias el orden, ocultas o duplicas cada uno.' },
      { p: '¿Qué fuentes hay disponibles?', r: 'Inter, Plus Jakarta Sans, Arial, Verdana, Trebuchet MS, Georgia, Times New Roman, Courier New, Impact y Comic Sans MS.' },
    ],
    relacionadas: ['imagem/miniatura', 'imagem/filtros', 'video/texto', 'pdf/marca-dagua', 'imagem/cores'],
  },

  'imagem/remover-fundo': {
    palavraChave: 'quitar el fondo de una imagen',
    intencoes: ['quitar fondo a una foto', 'imagen con fondo transparente', 'hacer un png sin fondo', 'cambiar el fondo de una foto', 'recortar una persona de una foto'],
    sobre: [
      'La IA reconoce a la persona o el objeto principal de la foto y quita el resto. Después eliges qué va en su lugar: fondo transparente, un color sólido, un desenfoque u otra imagen. Si sobra o falta alguna parte, la varita mágica y los pinceles de Retocar corrigen la máscara, y Borde suaviza el contorno. Para fondos de un solo color, como pantalla verde o blanco, está Quitar color.',
      'El modelo de IA se descarga de Hugging Face la primera vez (unos 190 MB) y queda guardado en el navegador. La foto se procesa en tu dispositivo y no se sube.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Quitar, haz clic en Quitar fondo y espera a que la IA termine.',
      'Si hace falta, corrige en Retocar y Borde; en Nuevo fondo, elige Transparente, Color sólido, Desenfoque o Imagen.',
      'Haz clic en Descargar y elige PNG o WebP para mantener la transparencia.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Cómo guardo la imagen con fondo transparente?', r: 'Deja el Nuevo fondo en Transparente y descarga en PNG o WebP. El JPG no guarda transparencia: en él, el área sin fondo se rellena con el color que elijas al descargar.' },
      { p: '¿Por qué tarda la primera vez?', r: 'La primera vez el navegador descarga el modelo de IA, de unos 190 MB, y lo guarda para las siguientes. Después solo se ejecuta en tu dispositivo; el botón muestra una estimación del tiempo.' },
      { p: 'La IA dejó un pedazo del fondo o cortó parte de la persona. ¿Cómo lo corrijo?', r: 'En Retocar, usa Ocultar (pincel) para quitar lo que sobró y Revelar (pincel) para recuperar lo que desapareció. La Varita mágica actúa sobre áreas del mismo color con un clic.' },
      { p: '¿Puedo mover a la persona a otro lugar de la imagen?', r: 'Sí. Después de quitar el fondo, Separar en capas convierte a la persona (o el objeto) y el fondo en capas separadas, que mueves, giras y cambias de tamaño.' },
    ],
    relacionadas: ['imagem/desfocar-fundo', 'imagem/apagar-objeto', 'imagem/favicon', 'video/fundo-verde', 'imagem/comprimir'],
  },

  'imagem/apagar-objeto': {
    palavraChave: 'borrar objetos',
    intencoes: ['quitar a una persona de una foto', 'eliminar objetos de una imagen con ia', 'borrar texto de una foto', 'limpiar una foto con borrador mágico'],
    sobre: [
      'Encierra o pinta lo que quieres quitar de la foto, como una persona al fondo, un poste, un texto o un objeto, y la IA recrea lo que había detrás a partir de lo que hay alrededor. Con la Selección inteligente activada, la selección se ajusta al contorno del objeto; en Completar a mano, agregas o quitas partes sin la IA.',
      'Solo se reemplaza el área seleccionada; el resto de la foto queda como estaba. Los modelos de IA se descargan de Hugging Face la primera vez y quedan en el navegador, y la imagen no sale de tu dispositivo.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Cómo seleccionar, elige Encerrar el objeto y dibuja una vuelta alrededor de él, o Pincel y pinta encima.',
      'Revisa la selección y, si falta algo, ajústala en Completar a mano.',
      'Haz clic en Borrar la selección y después en Descargar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿El resto de la foto pierde calidad?', r: 'No. Solo el área que seleccionaste se reemplaza con el relleno de la IA; todo el resto de la imagen conserva los píxeles originales.' },
      { p: 'El resultado quedó con marcas. ¿Qué hago?', r: 'Deshaz con Ctrl+Z y selecciona con un poco de margen alrededor del objeto, incluida su sombra. En áreas grandes o con mucho detalle, borrar en partes más pequeñas, una a la vez, suele dar un resultado más natural.' },
      { p: '¿Para qué sirve la Selección inteligente?', r: 'Usa la IA para encontrar el objeto dentro de la vuelta o del trazo que hiciste y ajustar la selección a su contorno. Desactivada, vale exactamente lo que dibujaste o pintaste.' },
      { p: '¿Cuánto descarga la IA la primera vez?', r: 'La selección inteligente descarga unos 14 MB y el modelo de relleno, unos 35 MB. Los dos quedan guardados en el navegador y no se vuelven a descargar.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/pixelar', 'imagem/recortar', 'imagem/desfocar-fundo'],
  },

  'imagem/desfocar-fundo': {
    palavraChave: 'desenfocar el fondo',
    intencoes: ['efecto modo retrato en una foto', 'difuminar el fondo de una foto', 'fondo desenfocado bokeh en línea', 'resaltar a la persona en la foto'],
    sobre: [
      'Deja el fondo desenfocado como en el modo retrato del celular: la IA reconoce a la persona o el objeto principal, mantiene esa parte nítida y desenfoca el resto. Eliges cuánto desenfocar y, si la IA se equivoca en alguna parte, lo corriges en Retocar con la varita mágica o con los pinceles Desenfocar y Nítido.',
      'La página abre el editor de imágenes ya en Desenfocar fondo. El modelo de IA es el mismo de Quitar fondo, descargado de Hugging Face la primera vez; la foto se procesa en tu dispositivo y no se sube.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'Haz clic en Desenfocar el fondo y espera a que la IA termine.',
      'Ajusta Cuánto desenfocar y, si hace falta, corrige en Retocar y Borde.',
      'Haz clic en Descargar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: 'Parte del cabello o del brazo quedó desenfocada. ¿Cómo lo corrijo?', r: 'En Retocar, elige Nítido (pincel) y pinta lo que debería estar nítido. Para lo contrario, Desenfocar (pincel). En Borde, la Difusión suaviza el paso entre lo nítido y lo desenfocado.' },
      { p: '¿Funciona con objetos, no solo con personas?', r: 'Sí. La IA busca el elemento principal de la foto, ya sea una persona, un animal o un producto, y desenfoca lo que está alrededor.' },
      { p: '¿Tengo que quitar el fondo antes?', r: 'No. El botón Desenfocar el fondo hace todo. Las dos herramientas usan la misma máscara: lo que corriges aquí también vale en Quitar fondo.' },
      { p: '¿Cómo vuelvo a la foto sin desenfoque?', r: 'Haz clic en Quitar el desenfoque, al final del panel, o usa Ctrl+Z para deshacer paso a paso.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/filtros', 'imagem/apagar-objeto', 'imagem/pixelar'],
  },

  'imagem/pixelar': {
    palavraChave: 'pixelar',
    intencoes: ['difuminar una cara en una foto', 'ocultar la placa de un auto en una imagen', 'censurar datos en una captura de pantalla', 'desenfocar parte de una imagen', 'poner una franja negra en una foto'],
    sobre: [
      'Oculta rostros, placas, nombres, direcciones y otros datos de una imagen antes de compartirla. Arrastra un cuadro sobre el área o pinta con el pincel, y elige cómo ocultarla: pixelado, desenfoque, franja de color o vidrio esmerilado, con la intensidad que quieras. Los cuadros pueden ser rectángulo, redondeado o elipse, y se pueden seguir ajustando después.',
      'La página abre el editor de imágenes ya en Dibujar, en la sección Censurar, con recortar, texto y las demás herramientas a mano. Todo ocurre en el navegador: la imagen, con los datos que quieres ocultar, no se sube.',
    ],
    passos: [
      'Abre la imagen en el editor.',
      'En Cómo censurar, elige Cuadro y arrastra sobre el área, o Pincel y pinta encima.',
      'En Cómo ocultar, elige Pixelado, Desenfoque, Franja o Vidrio esmerilado y ajusta la Intensidad.',
      'Haz clic en Descargar.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['PNG', 'JPG', 'WebP', 'AVIF'] },
    perguntas: [
      { p: '¿Qué estilo oculta mejor?', r: 'La franja cubre el área con un color sólido y no deja nada visible. El pixelado y el desenfoque ocultan más según la intensidad: para texto pequeño o rostros, usa una intensidad alta.' },
      { p: '¿Alguien puede deshacer la censura en la imagen descargada?', r: 'En el archivo descargado, el área censurada se graba encima de la foto y los píxeles originales de esa parte no van incluidos. Con intensidad baja, sin embargo, el contenido todavía puede reconocerse.' },
      { p: '¿Puedo mover o cambiar la censura después?', r: 'Sí. Cada censura en cuadro es una capa: arrástrala para moverla, usa las manijas para cambiar el tamaño y girarla, y cambia el estilo cuando quieras. Con el pincel, el Borrador quita la censura por donde pasa.' },
      { p: '¿También se ocultan los metadatos de la foto?', r: 'Al descargar desde el editor, los metadatos como EXIF y GPS quedan fuera del archivo. Para limpiar fotos sin editarlas, usa la herramienta de metadatos.' },
    ],
    relacionadas: ['video/censurar', 'imagem/metadados', 'imagem/apagar-objeto', 'imagem/desfocar-fundo', 'pdf/editor'],
  },

  'imagem/metadados': {
    palavraChave: 'quitar metadatos exif',
    intencoes: ['ver la ubicación de una foto', 'borrar el gps de una foto antes de enviarla', 'ver los datos de la cámara de una imagen', 'eliminar información oculta de una foto'],
    sobre: [
      'Mira lo que una foto lleva además de la imagen: formato real, dimensiones, proporción, ubicación GPS, cámara, lente, exposición, fechas, software y autor. Cuando la foto tiene coordenadas, la página te avisa y muestra el lugar en el mapa. Después, quita los metadatos de JPG, PNG y WebP sin recomprimir: la imagen queda idéntica, píxel por píxel.',
      'La lectura y la limpieza se hacen en el navegador y la foto no se sube. Puedes agregar varias fotos a la vez, de hasta 100 MB cada una. Solo el botón Ver en el mapa abre OpenStreetMap con las coordenadas, si haces clic en él.',
    ],
    passos: [
      'Arrastra las fotos a la página, haz clic en Elegir archivos o pégalas con Ctrl+V.',
      'Revisa la información de cada foto; si hay varias, cambia de foto en Ver.',
      'Haz clic en Quitar metadatos.',
      'Descarga cada foto o todas en un ZIP.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['JPG', 'PNG', 'WebP'] },
    perguntas: [
      { p: '¿Quitar los metadatos baja la calidad de la foto?', r: 'No. Solo se quitan los bloques de información del archivo; los datos de la imagen no se recomprimen y los píxeles quedan idénticos.' },
      { p: '¿La foto va a quedar acostada después de limpiarla?', r: 'No. Si la foto depende de la orientación que guardó la cámara, ese único dato se conserva. El perfil de color también se queda, para que los colores no cambien.' },
      { p: '¿En qué formatos se pueden quitar?', r: 'JPG, PNG y WebP. Los otros formatos solo se pueden ver aquí; para limpiarlos, ábrelos en el editor de imágenes, que guarda sin metadatos.' },
      { p: '¿Qué información puede revelar dónde estaba?', r: 'Las coordenadas GPS que muchos celulares guardan en la foto. Cuando existen, la página muestra un aviso y el botón Ver en el mapa. Quítalas antes de compartir el archivo original.' },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/pixelar', 'pdf/metadados', 'documentos/metadados', 'audio/tags'],
  },

  'imagem/favicon': {
    palavraChave: 'generador de favicon',
    intencoes: ['crear un favicon a partir del logo', 'convertir png a ico', 'generar apple touch icon', 'hacer el ícono de un sitio web'],
    sobre: [
      'Crea el ícono que aparece en la pestaña del navegador, en los favoritos y en la pantalla de inicio del celular. Sube tu logo y quita el fondo liso con un clic (o con IA, si el fondo tiene detalles), o empieza desde cero con letras, íconos listos y formas. La vista previa muestra el resultado en vivo en la pestaña, en el buscador, en el celular y en cada tamaño.',
      'Al exportar obtienes favicon.ico, PNG en varios tamaños, Apple Touch, íconos de Android, el manifiesto y las líneas para pegar en el HTML, todo en un ZIP. El favicon.svg se incluye cuando el diseño es completamente vectorial. Todo se genera en el navegador.',
    ],
    passos: [
      'Haz clic en Sube tu logo, o empieza desde cero con letras, íconos y formas.',
      'En Logo, quita el fondo y ajusta el encaje; en Fondo, elige el color, la forma y el borde del ícono.',
      'Revisa la vista previa y haz clic en Exportar.',
      'Elige los tamaños, escribe el nombre del sitio, haz clic en Generar favicon y descarga el ZIP.',
    ],
    formatos: { entrada: ['SVG', 'PNG', 'JPG', 'WebP'], saida: ['ICO', 'PNG', 'SVG', 'WEBMANIFEST', 'HTML'] },
    perguntas: [
      { p: '¿Qué archivos trae el ZIP?', r: 'favicon.ico (con 16, 32 y 48 px), PNG en los tamaños elegidos, apple-touch-icon.png (180 px), íconos de Android de 192 y 512 px más uno adaptable, site.webmanifest y favicon-head.html con las etiquetas. El favicon.svg se incluye cuando el diseño es vectorial.' },
      { p: '¿Cómo pongo el favicon en mi sitio web?', r: 'Coloca los archivos en la raíz del sitio, en la misma carpeta que el index.html, y pega en el <head> las líneas que la página muestra al terminar. También van en el ZIP, en favicon-head.html.' },
      { p: '¿Por qué no se generó el favicon.svg?', r: 'El SVG solo se genera cuando todo el diseño es vectorial. Si hay una foto o una capa con fusión, deformación o sombra, queda fuera; el ICO y los PNG salen iguales a la vista previa.' },
      { p: 'No tengo logo. ¿Puedo crear uno de todos modos?', r: 'Sí. Empieza desde cero y usa la Biblioteca, con íconos listos, letras, monogramas, símbolos y paletas de colores, además de texto y formas.' },
      { p: '¿Por qué el ícono del iPhone tiene fondo?', r: 'iOS pinta de negro las partes transparentes, así que el apple-touch-icon sale con el color de Fondo en iPhone y Android que eliges al exportar.' },
    ],
    relacionadas: ['imagem/remover-fundo', 'imagem/cores', 'imagem/redimensionar', 'utilitarios/qr-code', 'converter'],
  },

  'imagem/miniatura': {
    palavraChave: 'crear miniatura',
    intencoes: ['hacer una miniatura para youtube', 'sacar una captura de un cuadro del video', 'portada de video con título', 'imagen de 1280x720 para youtube'],
    sobre: [
      'Genera la miniatura de un video o de una imagen en el tamaño correcto para YouTube, redes sociales o la vista previa de un enlace. Con un video, arrastras hasta el cuadro que quieres usar; con una imagen, esta llena el formato elegido. Si quieres, escribe un título, con posición arriba, al centro o abajo, color, franja oscura detrás y contorno en las letras.',
      'El video se abre en tu navegador y no se sube: solo el cuadro elegido se convierte en imagen. Acepta videos de hasta 2 GB, siempre que el navegador pueda reproducir el formato, y la miniatura sale en JPG, PNG o WebP.',
    ],
    passos: [
      'Elige una imagen o un video, o pega una imagen con Ctrl+V.',
      'Con un video, arrastra el control Cuadro del video hasta el momento que quieres.',
      'Elige el Tamaño y, si quieres, escribe el Título y ajusta el estilo.',
      'Elige el formato y haz clic en Generar miniatura.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'MP4', 'WebM', 'MOV', 'M4V'], saida: ['JPG', 'PNG', 'WebP'] },
    perguntas: [
      { p: '¿Qué tamaño uso para YouTube?', r: 'El tamaño predeterminado de la herramienta ya es 1280×720, el de las miniaturas de YouTube. También hay Full HD, cuadrada, vertical, vista previa de enlace (1200×630) y una versión pequeña.' },
      { p: '¿La imagen se estira para caber en el tamaño?', r: 'No. Cubre todo el cuadro y lo que pasa de los bordes se recorta, centrado. Para elegir el encuadre, recorta la imagen antes.' },
      { p: '¿Por qué no se abrió mi video?', r: 'El cuadro lo lee el propio navegador, que puede no tener el códec del video, como H.265 en algunos navegadores. Prueba con otro navegador o convierte el video a MP4 H.264.' },
      { p: '¿Puedo guardar en AVIF?', r: 'Aquí no: si eliges AVIF, la miniatura sale en WebP, que también genera archivos livianos.' },
    ],
    relacionadas: ['imagem/texto', 'imagem/redimensionar', 'video/cortar', 'video/editor', 'imagem/comprimir'],
  },

  'imagem/cores': {
    palavraChave: 'paleta de colores',
    intencoes: ['saber el código de un color de una imagen', 'cuentagotas en línea', 'sacar el color hex de una foto', 'obtener los colores de un logo'],
    sobre: [
      'Descubre los colores predominantes de una imagen, de 2 a 12, con el porcentaje que ocupa cada uno y sus valores en HEX, RGB y HSL. Para un color exacto, haz clic en cualquier punto de la imagen con el cuentagotas. Puedes copiar un color con un clic, o la paleta completa como variables CSS o lista JSON, para usarla en tu sitio web, una presentación o tu identidad visual. La imagen se lee en tu navegador y no se sube.',
    ],
    passos: [
      'Arrastra la imagen a la página, elige el archivo o pégala con Ctrl+V.',
      'Ajusta la Cantidad de colores predominantes.',
      'Haz clic en la imagen para tomar el color de un punto exacto.',
      'Haz clic en un color para copiar el HEX, o usa Copiar como CSS o Copiar como JSON.',
    ],
    formatos: { entrada: ['PNG', 'JPG', 'WebP', 'AVIF', 'GIF', 'BMP', 'SVG'], saida: ['HEX', 'CSS', 'JSON'] },
    perguntas: [
      { p: '¿Cómo se eligen los colores predominantes?', r: 'Los píxeles se agrupan por colores parecidos y cada grupo se convierte en un color de la paleta, con el porcentaje de la imagen que ocupa. Las áreas transparentes quedan fuera. La misma imagen siempre genera la misma paleta.' },
      { p: '¿Qué se copia como CSS y como JSON?', r: 'En CSS, la paleta se convierte en variables dentro de :root (--cor-1, --cor-2…), listas para pegar en una hoja de estilos. En JSON, sale una lista con los códigos HEX.' },
      { p: '¿Puedo tomar un color de fuera de la imagen?', r: 'En los navegadores que ofrecen el cuentagotas del sistema, aparece el botón Tomar color de la pantalla, que toma el color de cualquier punto de la pantalla. Los colores elegidos quedan en la lista Colores elegidos.' },
      { p: '¿El cuentagotas usa la imagen reducida?', r: 'No. La paleta se calcula en una versión más pequeña, por rapidez, pero el clic en la imagen lee el color del píxel en la resolución original.' },
    ],
    relacionadas: ['imagem/favicon', 'imagem/editor', 'imagem/filtros', 'utilitarios/qr-code'],
  },
}
