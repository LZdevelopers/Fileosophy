/**
 * Texto de las páginas de PDF, en español (ver ../README.md).
 * Misma estructura que ../pdf.js.
 */
export default {
  'pdf/editor': {
    palavraChave: 'editor de pdf',
    intencoes: ['editar texto de un pdf en línea', 'modificar un pdf sin instalar programas', 'corregir un error en un pdf', 'cambiar una imagen de un pdf', 'escribir sobre un pdf'],
    sobre: [
      'El Editor de PDF muestra el documento como un lector de PDF y te deja modificarlo: corregir el texto que ya está en el archivo, mover, cambiar y recortar imágenes, escribir textos nuevos, dibujar formas, resaltar partes, dejar comentarios y poner sellos o tu firma. Al editar un texto del PDF, el anterior sale del archivo y el nuevo entra en el mismo lugar, sin parches blancos encima.',
      'En la misma pantalla organizas las páginas, unes otros PDF, numeras, pones marca de agua, llenas formularios y haces OCR de páginas escaneadas. Todo funciona en el navegador: el archivo no sale de tu dispositivo, y el proyecto queda guardado en este navegador hasta que descargues el PDF listo.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre uno o varios archivos (de hasta 300 MB cada uno).',
      'Elige la herramienta en la barra de la izquierda: Texto, Imágenes, Formas, Anotar, Sellos, Firmar, Páginas, Campos, OCR o Datos.',
      'Haz clic en lo que quieres cambiar en la página y ajústalo en el panel de la derecha. Ctrl+Z deshace.',
      'Haz clic en “Descargar”, elige las páginas, si quieres reducir el tamaño o poner contraseña, y descarga el PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Puedo editar el texto que ya está en el PDF?', r: 'Sí, en la herramienta Texto: el texto anterior sale del archivo y el nuevo entra en el mismo lugar, con una fuente de medidas iguales (o la más parecida, cuando la original no se puede reutilizar; el panel te avisa). El texto inclinado, dentro de grupos o con fuentes sin medidas aparece bloqueado, con el motivo.' },
      { p: '¿Es una firma digital con certificado?', r: 'No. En el editor, es la imagen de tu firma en el documento, como firmar en papel. Para firmar con tu certificado digital A1 (ICP-Brasil, .pfx), usa la herramienta Firma digital.' },
      { p: '¿Si cierro la página, pierdo lo que hice?', r: 'No. El proyecto (los PDF y todo lo que hiciste) queda guardado solo en este navegador y vuelve cuando abres el editor otra vez.' },
      { p: '¿El editor abre PDF con contraseña?', r: 'Solo después de quitar la contraseña. Usa “Quitar contraseña” en la herramienta Contraseña del PDF, con la contraseña que tienes, y abre el archivo desbloqueado en el editor. Al descargar, puedes poner una contraseña nueva.' },
      { p: '¿Puedo convertir el PDF a Word?', r: 'El editor siempre guarda en PDF. Para pasar el contenido a Word (DOCX), ODT, PowerPoint, Excel o imágenes, usa el Convertidor.' },
    ],
    relacionadas: ['pdf/comprimir', 'pdf/assinatura-digital', 'converter', 'pdf/senha', 'documentos/editor'],
  },

  'pdf/unir': {
    palavraChave: 'unir pdf',
    intencoes: ['juntar pdf', 'combinar archivos pdf', 'unir varios pdf en uno solo', 'fusionar pdf en un archivo'],
    sobre: [
      'Esta página abre el Editor de PDF ya en la organización de páginas, para que juntes varios PDF en un solo archivo. Las páginas de todos los archivos aparecen en miniaturas, en una sola columna, y las arrastras para ponerlas en el orden correcto. Antes de descargar, puedes girar páginas acostadas, quitar las que sobran e insertar páginas en blanco.',
      'Los PDF se leen y se unen en el navegador: ningún archivo sale de tu dispositivo. Si lo necesitas, las demás herramientas del editor (texto, numeración, marca de agua, firma) siguen a mano en el mismo proyecto.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y selecciona todos los archivos a la vez.',
      'Para agregar otro después, usa “Páginas de otro PDF al final”, en el panel Páginas.',
      'Arrastra las miniaturas para acomodar el orden; gira o elimina lo que haga falta.',
      'Haz clic en “Descargar”, deja “Un PDF” en “Cómo guardar” y descarga el archivo unido.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Los archivos entran en el orden en que los elegí?', r: 'Entran uno después del otro, pero el orden final es el de las miniaturas. Arrastra las páginas a donde quieras; Ctrl+clic selecciona varias para moverlas o eliminarlas juntas.' },
      { p: '¿Puedo unir solo algunas páginas de cada PDF?', r: 'Sí. Ábrelos todos, elimina las páginas que no quieres y descarga. Otra forma: en “Descargar”, elige “Escribir” e indica las páginas, como 1-3, 7, 10-.' },
      { p: '¿Los campos de formulario siguen funcionando?', r: 'Sí. Los campos de los PDF unidos pasan al archivo final y se pueden seguir llenando.' },
      { p: '¿Y si uno de los PDF tiene firma digital?', r: 'La firma con certificado vale para el archivo exacto que se firmó. Al unir, se crea un archivo nuevo y la firma deja de ser válida. Une primero y firma el resultado con la herramienta Firma digital.' },
    ],
    relacionadas: ['pdf/organizar', 'pdf/dividir', 'pdf/numerar', 'pdf/comprimir', 'compactados/compactar'],
  },

  'pdf/dividir': {
    palavraChave: 'dividir pdf',
    intencoes: ['separar páginas de un pdf', 'extraer páginas de un pdf', 'un pdf por página', 'dividir un pdf grande en partes'],
    sobre: [
      'Esta página abre el Editor de PDF con la opción de separar ya elegida en la ventana de descarga. Puedes generar un PDF por página, partes con el mismo número de páginas (cada 2, 5, 10…) o un solo archivo con las páginas que elijas, marcándolas en las miniaturas o escribiendo los números.',
      'La separación se hace en el navegador, sin subir el PDF a ningún lado. Cada parte sale como un archivo y puedes descargarlas una por una o todas en un ZIP. Si quieres, antes de separar puedes girar, eliminar o editar páginas en el mismo editor.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre el archivo.',
      'Haz clic en “Descargar” y, en “Cómo guardar”, elige “Un PDF por página” o “Cada N páginas”.',
      'En “Qué páginas”, deja “Todas” o usa “Seleccionadas” y “Escribir” para separar solo una parte.',
      'Haz clic en “Descargar” y guarda los archivos, uno por uno o en un ZIP.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF', 'ZIP'] },
    perguntas: [
      { p: '¿Cómo saco solo algunas páginas a un archivo nuevo?', r: 'Marca las páginas en las miniaturas (Ctrl+clic) y usa “Extraer” en el panel Páginas, o, en “Descargar”, elige “Escribir” e indica algo como 1-3, 5, 8-. Con “Un PDF” en “Cómo guardar”, salen juntas en un solo archivo.' },
      { p: '¿Qué significa “8-” en el campo de páginas?', r: 'Desde la página 8 hasta el final. Las páginas salen en el orden en que las escribas, así que “5, 1-4” pone la página 5 al principio.' },
      { p: '¿Qué nombre tienen los archivos separados?', r: 'Con “Un PDF por página”, cada archivo lleva el nombre del documento y el número de página. Con “Cada N páginas”, el final es “parte-1”, “parte-2” y así sucesivamente.' },
      { p: '¿El PDF original cambia?', r: 'No. El archivo que abriste queda como estaba; las partes son archivos nuevos.' },
    ],
    relacionadas: ['pdf/unir', 'pdf/organizar', 'pdf/extrair-imagens', 'pdf/comprimir', 'compactados/extrair'],
  },

  'pdf/organizar': {
    palavraChave: 'organizar páginas del pdf',
    intencoes: ['cambiar el orden de las páginas de un pdf', 'girar una página de un pdf', 'eliminar una página de un pdf', 'insertar una página en blanco en un pdf', 'reemplazar una página de un pdf'],
    sobre: [
      'Esta página abre el Editor de PDF en el panel Páginas, para ordenar el documento: arrastrar las miniaturas para cambiar el orden, girar páginas que vinieron acostadas o de cabeza, duplicar, eliminar y reemplazar páginas por otras de otro PDF. También puedes insertar páginas en blanco o las páginas de otro archivo en medio del documento.',
      'Todo ocurre en el navegador y el archivo no sale de tu dispositivo. Cada cambio se puede deshacer con Ctrl+Z, y las demás herramientas del editor quedan a mano para corregir texto, numerar o firmar antes de descargar.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre el archivo.',
      'Arrastra las miniaturas para reordenar; Ctrl+clic selecciona varias páginas.',
      'Con las páginas seleccionadas, usa “90° izquierda”, “90° derecha”, “Duplicar”, “Reemplazar” o “Eliminar”; en “Insertar”, agrega una “Página en blanco” o páginas de otro PDF.',
      'Haz clic en “Descargar” para guardar el PDF organizado.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Girar la página deja el contenido torcido o cortado?', r: 'No. La página completa gira de 90 en 90 grados, junto con el texto y las imágenes, y sale así en el archivo.' },
      { p: '¿Cómo pongo páginas de otro PDF en medio del documento?', r: 'Selecciona la página que va antes y haz clic en “Páginas de otro PDF después de la selección”. Sin nada seleccionado, las páginas nuevas entran al final.' },
      { p: '¿Para qué sirve el botón “Reemplazar”?', r: 'Cambia las páginas seleccionadas por las de otro PDF, en el mismo lugar. Es útil para poner una página corregida o firmada en lugar de la anterior.' },
      { p: 'Eliminé la página equivocada. ¿Tiene arreglo?', r: 'Sí. Ctrl+Z deshace la última acción, y el PDF original no cambia hasta que descargues un archivo nuevo.' },
    ],
    relacionadas: ['pdf/unir', 'pdf/dividir', 'pdf/numerar', 'pdf/editor', 'pdf/comprimir'],
  },

  'pdf/assinar': {
    palavraChave: 'firmar pdf',
    intencoes: ['firmar un documento pdf en línea', 'poner firma en un pdf', 'firmar un contrato desde el celular', 'poner rúbrica en un pdf', 'insertar la imagen de mi firma en un pdf'],
    sobre: [
      'Esta página abre el Editor de PDF en la herramienta Firmar. Creas tu firma dibujando con el mouse o el dedo, escribiendo tu nombre en letra cursiva o subiendo una foto de la firma hecha en papel, con el fondo blanco eliminado. Después solo haces clic donde debe ir, ajustas el tamaño y la repites en otras páginas, como una rúbrica.',
      'Es una firma visual, como firmar en papel: la imagen pasa al documento. La firma y el PDF se quedan solo en tu navegador. Para firmar con certificado digital A1, usa la herramienta Firma digital.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre el documento.',
      'Haz clic en “Crear firma” y elige “Dibujar”, “Escribir” o “Imagen”; después, “Usar firma”.',
      'Haz clic en la página donde debe ir la firma y ajusta la posición y el tamaño.',
      'Haz clic en “Descargar” para guardar el PDF firmado.',
    ],
    formatos: { entrada: ['PDF', 'PNG, JPG o WEBP (imagen de la firma)'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Esta firma tiene validez legal?', r: 'Es la imagen de tu firma en el documento, como firmar en papel y escanearlo, sin certificado: vale si quien lo recibe acepta ese tipo de firma. Cuando se exija una firma con certificado digital, usa la herramienta Firma digital, con un certificado A1.' },
      { p: '¿Puedo usar una foto de la firma hecha en papel?', r: 'Sí. En “Imagen”, sube la foto y deja marcado “Quitar el fondo blanco”: el papel queda transparente y solo el trazo pasa al documento.' },
      { p: '¿Tengo que crear la firma cada vez?', r: 'No. Queda guardada solo en este navegador y aparece en el panel la próxima vez. Para cambiarla, usa “Cambiar la firma”.' },
      { p: '¿Puedo elegir el color de la tinta?', r: 'Sí. Al dibujar o escribir, hay tres colores: azul oscuro, negro y azul.' },
    ],
    relacionadas: ['pdf/assinatura-digital', 'pdf/preencher', 'pdf/editor', 'imagem/remover-fundo', 'pdf/senha'],
  },

  'pdf/numerar': {
    palavraChave: 'numerar páginas del pdf',
    intencoes: ['poner número de página en un pdf', 'paginar un pdf', 'agregar pie de página a un pdf', 'página 1 de 10 en un pdf', 'encabezado en todas las páginas del pdf'],
    sobre: [
      'Esta página abre el Editor de PDF en Encabezado y pie de página. Con un clic numeras las páginas abajo, con el formato “1 / 10” o “Página 1 de 10”, y puedes escribir lo que quieras en seis posiciones: arriba y abajo, a la izquierda, al centro o a la derecha. Códigos como {n}, {total}, {data} y {titulo} se convierten en el número, el total, la fecha de hoy y el título del documento.',
      'La fuente, el tamaño, el color y la distancia al borde se pueden ajustar, y la vista previa muestra el resultado en la página. Todo se hace en el navegador, sin subir el archivo.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre el archivo.',
      'Marca “Encabezado y pie de página en todas las páginas” y haz clic en “Numerar abajo” o en “Página 1 de N”.',
      'Si quieres, escribe en las otras posiciones y ajusta “Empezar en”, el tamaño, la distancia al borde, la fuente y el color.',
      'Haz clic en “Descargar” para guardar el PDF numerado.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Puedo empezar la numeración en otro número?', r: 'Sí, en “Empezar en”. Si el archivo es la continuación de otro documento, empieza en 21, por ejemplo. El {total} se ajusta al cambio.' },
      { p: '¿Puedo poner texto junto con el número?', r: 'Sí. Cada posición acepta texto libre con los códigos, como “Contrato de arrendamiento · {n}/{total}” abajo o “{titulo}” arriba.' },
      { p: '¿Si descargo solo algunas páginas, cambia la numeración?', r: 'Sí. La cuenta se hace sobre las páginas que descargas: si descargas 5 páginas, salen numeradas del 1 al 5 (o a partir del número de “Empezar en”).' },
      { p: '¿El número puede quedar encima del texto de la página?', r: 'Puede pasar, si la página tiene contenido cerca del margen. La vista previa muestra dónde cae; ajusta la “Distancia al borde” o el tamaño hasta que quede en un espacio libre.' },
    ],
    relacionadas: ['pdf/marca-dagua', 'pdf/organizar', 'pdf/unir', 'pdf/metadados', 'pdf/editor'],
  },

  'pdf/marca-dagua': {
    palavraChave: 'poner marca de agua en un pdf',
    intencoes: ['marca de agua en pdf', 'escribir confidencial en todas las páginas', 'watermark en pdf', 'marcar un pdf como copia'],
    sobre: [
      'Esta página abre el Editor de PDF en la sección Marca de agua. Escribes un texto, como “CONFIDENCIAL”, “COPIA” o el nombre de la empresa, y aparece en el centro de todas las páginas, con la transparencia, el tamaño, la inclinación, la fuente y el color que elijas. La vista previa muestra cómo queda antes de descargar.',
      'La marca de agua se escribe en el navegador, sin subir el documento. En el mismo editor puedes numerar las páginas, poner sellos en páginas específicas o proteger el archivo con contraseña al descargarlo.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre el archivo.',
      'Marca “Escribir en todas las páginas” y escribe el texto.',
      'Ajusta “Transparencia”, “Tamaño”, “Inclinación”, la fuente y el color mirando la vista previa.',
      'Haz clic en “Descargar” para guardar el PDF con la marca de agua.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Puedo usar el logotipo como marca de agua?', r: 'La marca de agua automática es de texto. Para un logotipo, usa la herramienta Imágenes, pon la imagen en la página y baja la opacidad; esto se hace página por página.' },
      { p: '¿La marca de agua dificulta la lectura del texto?', r: 'Depende de la transparencia. Entre 10% y 20% se ve sin tapar el contenido; por encima de eso, el texto de abajo se lee con más dificultad.' },
      { p: '¿Alguien puede quitar la marca de agua después?', r: 'Pasa al contenido de la página, pero quien tenga un editor de PDF todavía puede borrarla. Sirve para identificar y desalentar copias, no para impedirlas.' },
      { p: '¿Puedo poner la marca solo en algunas páginas?', r: 'La marca de agua se aplica a todas las páginas que descargues. Para marcar páginas sueltas, usa Sellos, que tiene “CONFIDENCIAL” y otros listos.' },
    ],
    relacionadas: ['pdf/numerar', 'pdf/senha', 'pdf/assinar', 'imagem/texto', 'pdf/editor'],
  },

  'pdf/preencher': {
    palavraChave: 'llenar formulario pdf',
    intencoes: ['llenar un pdf en línea', 'llenar una solicitud en pdf', 'escribir en los campos de un pdf', 'rellenar formulario pdf'],
    sobre: [
      'Esta página abre el Editor de PDF en la herramienta Campos. Los campos del formulario aparecen en azul en la página: haces clic y llenas textos, eliges opciones en listas, marcas casillas y seleccionas alternativas. Al descargar, los valores quedan guardados en los campos, y el lector de PDF de quien lo abra muestra lo que escribiste.',
      'El formulario se llena en el navegador, así que tus datos no salen de tu dispositivo. Si el PDF no tiene campos, o si todavía falta firmar, las herramientas Texto y Firmar están en el mismo editor.',
    ],
    passos: [
      'Haz clic en “Elegir PDF” y abre el formulario.',
      'Haz clic en los campos en azul y llénalos.',
      'Para empezar de nuevo, usa “Volver a los valores originales”.',
      'Haz clic en “Descargar” para guardar el PDF lleno.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'El panel dice que el PDF no tiene campos. ¿Y ahora?', r: 'Algunos formularios son solo dibujos de líneas y cuadros, sin campos reales, como los escaneados. Usa la herramienta Texto: haz clic en un espacio vacío de la página y escribe encima.' },
      { p: '¿Qué tipos de campo se pueden llenar?', r: 'Cuadros de texto, listas de opciones, casillas de verificación y botones de opción (alternativas). Los botones de acción y los campos ocultos quedan fuera.' },
      { p: '¿Los campos siguen siendo editables después de descargar?', r: 'Sí. Los valores quedan guardados en los propios campos, así que quien lo reciba todavía puede ver y cambiar lo que está lleno en un lector de PDF.' },
      { p: '¿Cómo firmo el formulario?', r: 'Después de llenarlo, abre la herramienta Firmar en el mismo editor, crea tu firma y haz clic donde debe ir.' },
    ],
    relacionadas: ['pdf/assinar', 'pdf/assinatura-digital', 'pdf/editor', 'pdf/ocr', 'pdf/unir'],
  },

  'pdf/comprimir': {
    palavraChave: 'comprimir pdf',
    intencoes: ['reducir el tamaño de un pdf', 'reducir un pdf para enviarlo por correo', 'pdf muy pesado', 'comprimir pdf sin perder calidad'],
    sobre: [
      'Esta herramienta hace más liviano el PDF recomprimiendo las fotos en JPEG, que suelen ser la mayor parte del peso, y optimizando la estructura del archivo. El texto, los dibujos y las fuentes no cambian, y el texto sigue siendo seleccionable. Eliges entre cuatro niveles listos o el modo “A medida”, en el que defines la resolución y la calidad de las fotos y qué más se quita del archivo.',
      'La compresión se hace en tu navegador, con archivos de hasta 300 MB: el PDF no se sube a ningún servidor. Si el resultado no queda más liviano, la herramienta te avisa y mantiene el original.',
    ],
    passos: [
      'Elige el PDF.',
      'En “Compresión”, elige “Sin pérdida”, “Ligera”, “Recomendada”, “Fuerte” o “Personalizada”.',
      'En “Personalizada”, ajusta “Resolución máxima”, “Calidad” y qué quitar (adjuntos, metadatos, miniaturas…).',
      'Haz clic en “Comprimir PDF” y descarga el archivo más liviano.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Qué nivel debo elegir?', r: '“Recomendada” sirve para correo y mensajes. “Ligera” casi no cambia las fotos, “Fuerte” deja el archivo mucho más liviano, pero las fotos pueden perder nitidez al ampliarlas, y “Sin pérdida” solo reorganiza la estructura, sin tocar la apariencia.' },
      { p: '¿Por qué mi PDF casi no se redujo?', r: 'Solo se recomprimen las fotos en JPEG (a color o en escala de grises). Los PDF que son solo texto ya suelen ser livianos, y las imágenes en CMYK o en otros formatos quedan como están.' },
      { p: '¿Qué resolución uso en “Personalizada”?', r: 'La resolución se aplica al tamaño en que cada foto aparece en la página. 150 DPI se ve bien en pantalla y en impresión común; 300 DPI es calidad de imprenta. Una calidad por debajo del 60% puede mostrar manchas cuadriculadas.' },
      { p: '¿Comprimir quita la contraseña o la firma del PDF?', r: 'Los PDF con contraseña tienen que desbloquearse antes. Una firma digital deja de ser válida en cualquier archivo que se vuelva a guardar, así que comprime primero y firma después.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/dividir', 'pdf/senha', 'imagem/comprimir', 'compactados/compactar'],
  },

  'pdf/ocr': {
    palavraChave: 'pdf escaneado',
    intencoes: ['ocr en pdf', 'convertir un pdf escaneado en texto', 'hacer un pdf buscable', 'copiar texto de un pdf escaneado', 'extraer texto de la foto de un documento'],
    sobre: [
      'Cuando el PDF es un escaneo, cada página es una imagen y no puedes buscar ni copiar el texto. El OCR reconoce las letras y genera un PDF con búsqueda, con el texto invisible detrás de cada página, sin cambiar la apariencia. También puede entregarte solo un archivo .txt. Acepta PDF de hasta 200 páginas y fotos de documentos.',
      'El reconocimiento se hace en tu dispositivo: el archivo no se sube. La primera vez, el navegador descarga el modelo del idioma elegido y lo guarda para las siguientes. Cada página tarda desde unos segundos hasta medio minuto.',
    ],
    passos: [
      'Elige el PDF escaneado o la foto del documento (JPG, PNG o WEBP).',
      'En “Idioma del documento”, elige el idioma del texto.',
      'En “Resultado”, elige “PDF con búsqueda”, “Solo el texto” o “Los dos”.',
      'Haz clic en “Reconocer texto” y descarga el resultado.',
    ],
    formatos: { entrada: ['PDF', 'JPG', 'PNG', 'WEBP'], saida: ['PDF', 'TXT'] },
    perguntas: [
      { p: '¿Qué idiomas reconoce el OCR?', r: 'Español, inglés, portugués, francés, alemán e italiano, además de “Portugués + Inglés” para documentos que mezclan los dos.' },
      { p: '¿El texto reconocido sale sin errores?', r: 'Depende de la imagen. Los escaneos nítidos y derechos dan buenos resultados; las fotos torcidas, borrosas o con poca luz generan más errores. El OCR está hecho para texto impreso, y la letra a mano suele salir con muchos errores.' },
      { p: '¿El PDF con búsqueda se ve distinto al original?', r: 'No en la apariencia. El texto reconocido queda invisible detrás de cada página: puedes buscarlo, seleccionarlo y copiarlo, pero la página sigue con la misma imagen.' },
      { p: 'Mi PDF tiene más de 200 páginas. ¿Qué hago?', r: 'Divide el archivo en partes con la herramienta Dividir PDF, haz el OCR de cada una y después únelas con Unir PDF.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/comprimir', 'pdf/dividir', 'pdf/comparar', 'utilitarios/texto'],
  },

  'pdf/senha': {
    palavraChave: 'contraseña de un pdf',
    intencoes: ['proteger un pdf con contraseña', 'quitar la contraseña de un pdf', 'desbloquear pdf', 'encriptar pdf', 'evitar que copien o impriman un pdf'],
    sobre: [
      'Esta herramienta tiene dos modos. En “Poner contraseña”, el PDF pasa a pedir una contraseña para abrirse, con cifrado AES-256, y tú decides si quien lo abra puede imprimir, copiar el texto y las imágenes o modificar el documento. En “Quitar contraseña”, indicas la contraseña que ya tienes y descargas una copia que se abre sin ella.',
      'Todo ocurre en el navegador: el PDF y la contraseña no salen de tu dispositivo. La herramienta no descubre contraseñas: sin la contraseña correcta, no hay forma de desbloquearlo.',
    ],
    passos: [
      'Elige el modo: “Poner contraseña” o “Quitar contraseña”.',
      'Elige el PDF.',
      'Para proteger, llena “Contraseña para abrir”, “Repite la contraseña” y los permisos; para quitarla, escribe la contraseña del PDF.',
      'Haz clic en “Proteger PDF” o “Desbloquear” y descarga el archivo.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Olvidé la contraseña del PDF. ¿Ustedes pueden abrirlo?', r: 'No. La herramienta solo quita la contraseña si la tienes. Sin la contraseña correcta, el archivo sigue protegido.' },
      { p: 'El PDF se abre sin contraseña, pero no deja imprimir ni copiar. ¿Se puede liberar?', r: 'Solo con la contraseña del propietario del archivo (la de permisos), que es distinta de la contraseña para abrir. Sin ella, las restricciones se mantienen.' },
      { p: '¿Los permisos realmente impiden copiar?', r: 'Los lectores de PDF respetan los permisos, pero no son una protección absoluta. La protección fuerte es la contraseña para abrir: sin ella, el contenido no se puede leer.' },
      { p: '¿Cómo cambio la contraseña de un PDF?', r: 'Primero usa “Quitar contraseña” con la contraseña actual. Después, abre el archivo desbloqueado en “Poner contraseña” y elige la nueva, de al menos 4 caracteres.' },
    ],
    relacionadas: ['pdf/assinatura-digital', 'pdf/metadados', 'pdf/editor', 'compactados/compactar', 'utilitarios/hash'],
  },

  'pdf/comparar': {
    palavraChave: 'comparar dos pdf',
    intencoes: ['diferencias entre dos pdf', 'ver qué cambió en un contrato en pdf', 'comparar versiones de un pdf', 'encontrar cambios en un documento revisado'],
    sobre: [
      'Para revisar una nueva versión de un contrato, una licitación o un informe, elige el PDF original y la nueva versión. La comparación muestra, página por página, las palabras que entraron (en verde) y las que salieron (en rojo), cuántas páginas cambiaron y cuántas palabras se agregaron o se quitaron. En el modo Visual, los puntos de la página que cambiaron aparecen en rojo sobre la nueva versión.',
      'Los dos archivos se leen en tu navegador y no se suben. No se modifica nada en los PDF: la herramienta solo muestra las diferencias.',
    ],
    passos: [
      'En “PDF A (original)”, elige la versión anterior.',
      'En “PDF B (nueva versión)”, elige la versión nueva y haz clic en “Comparar”.',
      'Usa los números de página para navegar; las que tienen diferencias quedan resaltadas.',
      'Cambia entre “Texto” y “Visual” para ver los cambios de cada forma.',
    ],
    formatos: { entrada: ['PDF'], saida: null },
    perguntas: [
      { p: '¿Qué diferencia hay entre los modos Texto y Visual?', r: 'Texto compara las palabras de cada página y muestra lo que entró y salió. Visual compara la imagen de las páginas y marca en rojo cualquier cambio, como una figura reemplazada, una firma o un ajuste de diseño.' },
      { p: '¿Funciona con PDF escaneados?', r: 'El modo Visual funciona. El modo Texto necesita texto seleccionable; para documentos escaneados, pasa los dos por el OCR antes de comparar.' },
      { p: '¿Qué pasa si se insertó una página en medio?', r: 'La comparación se hace página con página del mismo número. Con una página de más en medio, las siguientes aparecen como diferentes, aunque el texto solo haya cambiado de lugar.' },
      { p: '¿Puedo descargar el resultado?', r: 'No hay archivo de salida: las diferencias aparecen en pantalla, para que las revises página por página.' },
    ],
    relacionadas: ['pdf/ocr', 'utilitarios/comparar', 'pdf/editor', 'pdf/metadados', 'utilitarios/hash'],
  },

  'pdf/assinatura-digital': {
    palavraChave: 'certificado digital a1',
    intencoes: ['firmar pdf con certificado digital', 'firmar con e-cpf', 'firmar pdf con e-cnpj', 'firma digital icp-brasil', 'firmar pdf con archivo pfx'],
    sobre: [
      'Esta herramienta firma PDF con tu certificado digital A1 (e-CPF o e-CNPJ, en archivo .pfx o .p12), en el estándar PAdES, que Adobe Acrobat Reader y otros lectores verifican. La firma puede tener un sello visible, con tu nombre y la fecha, en una esquina de la primera o la última página, o ser invisible. Puedes indicar motivo y lugar y firmar varios PDF a la vez.',
      'El certificado y la contraseña se leen solo en tu navegador, quedan en la memoria de esta página y desaparecen cuando sales de ella. La fecha de la firma es la del reloj de tu dispositivo, sin sello de tiempo de una autoridad.',
    ],
    passos: [
      'Haz clic en “Elegir el certificado (.pfx o .p12)”, escribe la “Contraseña del certificado” y haz clic en “Abrir certificado”.',
      'Revisa el nombre, el CPF o CNPJ y la vigencia que aparecen.',
      'Elige el sello (“Visible” o “Invisible”), la página, la esquina y, si quieres, el motivo y el lugar.',
      'Elige los PDF, haz clic en “Firmar PDF” y descarga los archivos firmados.',
    ],
    formatos: { entrada: ['PDF', 'PFX o P12 (certificado A1)'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Mi certificado se envía a algún lado?', r: 'No. El .pfx y la contraseña se leen solo en tu navegador, quedan en la memoria de esta página y desaparecen cuando sales de ella. No se guarda nada.' },
      { p: '¿Funciona con certificado A3 (token o tarjeta)?', r: 'No. El navegador no tiene acceso al token ni a la tarjeta. Solo certificados A1, que son un archivo .pfx o .p12.' },
      { p: '¿Quien lo recibe puede verificar la firma?', r: 'Sí. La firma sigue el estándar PAdES y aparece en el panel de firmas de Adobe Acrobat Reader y de otros lectores, con el certificado de quien firmó.' },
      { p: '¿Si el PDF ya está firmado, la firma anterior se invalida?', r: 'No. La nueva firma se agrega al final del archivo, sin tocar lo que ya estaba firmado.' },
      { p: '¿La firma tiene validez legal?', r: 'Con un certificado ICP-Brasil, se apoya en la MP 2.200-2/2001 de Brasil. La fecha viene del reloj del dispositivo, sin sello de tiempo; si quien la recibe exige sello de tiempo o un firmador específico, confírmalo antes. Los certificados que no son de ICP-Brasil firman, pero solo son confiables para quien confía en el emisor.' },
    ],
    relacionadas: ['pdf/assinar', 'pdf/senha', 'pdf/unir', 'pdf/comprimir', 'utilitarios/hash'],
  },

  'pdf/extrair-imagens': {
    palavraChave: 'extraer imágenes del pdf',
    intencoes: ['guardar las fotos de un pdf', 'sacar imágenes de un pdf', 'descargar las imágenes de un pdf', 'pdf a png sin perder calidad'],
    sobre: [
      'Esta herramienta saca las fotos y figuras guardadas dentro del PDF en el tamaño en que están en el archivo, y no una captura de la página. Las fotos en JPEG salen con los bytes originales, sin perder calidad; las demás salen en PNG, sin pérdida y con transparencia. Una imagen repetida en varias páginas sale una sola vez, y los íconos pequeños pueden quedar fuera.',
      'La extracción se hace en el navegador, sin subir el PDF. Los archivos llevan el número de la página de donde vienen y se pueden descargar uno por uno o todos en un ZIP.',
    ],
    passos: [
      'Elige uno o varios PDF.',
      'Deja marcado “Ignorar imágenes pequeñas” para saltar íconos y adornos de menos de 48 px.',
      'Haz clic en “Extraer imágenes”.',
      'Descarga las imágenes una por una o todas en un ZIP.',
    ],
    formatos: { entrada: ['PDF'], saida: ['JPG', 'PNG', 'ZIP'] },
    perguntas: [
      { p: '¿Por qué un gráfico del PDF no apareció entre las imágenes?', r: 'Los gráficos, las tablas y los logotipos muchas veces son dibujos vectoriales, no imágenes guardadas. Para tener la página completa como imagen, convierte el PDF a PNG o JPG en el Convertidor.' },
      { p: '¿La imagen sale con la misma calidad que la original?', r: 'Sale en el tamaño en que está guardada en el PDF. El JPEG sale con los bytes originales; los demás formatos se convierten a PNG, sin pérdida. Si el PDF guardó una versión reducida de la foto, esa es la que sale.' },
      { p: '¿Qué sale de un PDF escaneado?', r: 'En general, una imagen por página, porque cada página escaneada es una foto completa del papel.' },
    ],
    relacionadas: ['converter', 'imagem/comprimir', 'imagem/editor', 'pdf/comprimir', 'imagem/metadados'],
  },

  'pdf/metadados': {
    palavraChave: 'metadatos del pdf',
    intencoes: ['ver las propiedades de un pdf', 'cambiar el autor de un pdf', 'cambiar el título de un pdf', 'quitar metadatos de un pdf', 'borrar información oculta de un pdf'],
    sobre: [
      'Esta herramienta muestra la información de un PDF: número de páginas, tamaño del papel (A4, Carta, Oficio…), versión del PDF, fechas de creación y modificación y si tiene formulario o metadatos XMP. También lista el título, el autor, el asunto, las palabras clave y los programas que crearon el archivo, que puedes editar o borrar de una sola vez.',
      'Todo se lee y se guarda en el navegador, sin subir el archivo. Conviene revisarlo antes de publicar o enviar un documento: el campo de autor y el nombre del programa suelen revelar más de lo que parece.',
    ],
    passos: [
      'Elige el PDF.',
      'Revisa la información en “Documento” y los campos de metadatos al lado.',
      'Edita el título, el autor y los otros campos y haz clic en “Guardar cambios”, o haz clic en “Quitar todos los metadatos”.',
      'Descarga el PDF actualizado.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: '¿Qué se quita con “Quitar todos los metadatos”?', r: 'El título, el autor, el asunto, las palabras clave, los programas, las fechas de creación y modificación, los metadatos XMP y los datos privados que programas como Illustrator guardan en el archivo. El contenido de las páginas no cambia.' },
      { p: '¿Al guardar los cambios, se conservan las fechas?', r: 'No. El archivo se vuelve a guardar solo con los campos que están llenos en el panel: título, autor, asunto, palabras clave y los dos campos de programa. Las fechas de creación y modificación se quitan.' },
      { p: '¿Quitar los metadatos borra mi nombre del documento?', r: 'Lo borra de los campos de propiedades. Un nombre escrito en las páginas, en un encabezado o en una firma sigue ahí; para cambiarlo, usa el Editor de PDF.' },
      { p: '¿Modificar los metadatos invalida una firma digital?', r: 'Sí. Cualquier cambio en el archivo hace que la firma deje de ser válida. Ajusta los metadatos antes de firmar.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/senha', 'imagem/metadados', 'documentos/metadados', 'audio/tags'],
  },
}
