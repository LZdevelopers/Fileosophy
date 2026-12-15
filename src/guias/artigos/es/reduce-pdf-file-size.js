export default {
  intro: [
    'En la mayoría de los PDF pesados, el peso está en las imágenes: páginas escaneadas, fotos de celular insertadas en su tamaño original o figuras guardadas en un formato que no comprime bien. El texto casi no pesa. Por eso, reducir el tamaño de un PDF casi siempre significa reducir las imágenes que contiene, y cuánto se puede achicar depende de cómo estén guardadas.',
    'Esta guía muestra de dónde viene el peso, qué hace la compresión del sitio (y qué no hace) y qué probar cuando el archivo todavía supera el límite del correo o de un formulario.',
  ],
  secoes: [
    {
      titulo: 'Por qué un PDF pesa tanto',
      blocos: [
        {
          lista: [
            'Páginas escaneadas. En un PDF escaneado, cada página es una foto completa del papel. Escanear a color y en alta resolución, cuando el documento es solo texto en blanco y negro, multiplica el tamaño.',
            'Fotos insertadas sin reducir. Una foto de celular suele tener 4000 px o más de ancho. Colocada en una página A4 se ve pequeña, pero el archivo guarda todos los píxeles.',
            'Imágenes en formato sin pérdida. Las fotos que entran al PDF como PNG (o que se convirtieron a PNG en el camino) ocupan mucho más espacio que la misma foto en JPEG.',
            'Fuentes incrustadas. Para que el documento se vea igual en cualquier computadora, el PDF puede llevar las fuentes dentro. Varias fuentes completas, o fuentes con muchos caracteres, suman algunos megabytes.',
            'Datos que no se ven en la página. Programas como Illustrator y Photoshop pueden guardar una copia de edición dentro del PDF; también hay adjuntos, miniaturas incrustadas y metadatos.',
            'Páginas unidas de varios archivos. Al unir PDF, los recursos repetidos (como la misma fuente o el mismo logotipo) pueden entrar más de una vez.',
          ],
        },
        { p: 'Una forma rápida de saber qué pesa: divide el tamaño del archivo entre el número de páginas. Si cada página tiene varios cientos de kB o más, hay imágenes grandes. Si el PDF tiene pocas páginas, es solo texto y aun así pesa varios MB, la sospecha recae en las fuentes o en datos ocultos.' },
      ],
    },
    {
      titulo: 'Qué hace la compresión del sitio',
      blocos: [
        { p: '[Comprimir PDF](/pdf/compress) hace dos cosas. Primero, vuelve a comprimir las fotos guardadas en JPEG (a color o en escala de grises) y reduce las que tienen más píxeles de los necesarios. Después, optimiza la estructura del archivo, reorganizando y volviendo a comprimir las partes internas. El texto, los dibujos vectoriales y las fuentes no se modifican, y el texto sigue siendo seleccionable. Todo se ejecuta en el navegador, con archivos de hasta 300 MB.' },
        {
          tabela: {
            colunas: ['Nivel', 'Qué hace con las fotos', 'Cuándo usarlo'],
            linhas: [
              ['Sin pérdida', 'No toca las fotos; solo optimiza la estructura', 'Cuando nada puede cambiar en el aspecto'],
              ['Ligera', 'Lado mayor hasta 2400 px, calidad alta', 'Documentos que pueden ampliarse o imprimirse'],
              ['Recomendada', 'Lado mayor hasta 1600 px, calidad media', 'Correo y mensajes; es el nivel inicial'],
              ['Fuerte', 'Lado mayor hasta 1100 px, calidad más baja', 'Cuando el límite es ajustado y basta con leer en pantalla'],
              ['Personalizada', 'Tú defines la resolución (72 a 300 DPI) y la calidad (30% a 95%)', 'Cuando quieres controlar el resultado'],
            ],
          },
        },
        { p: 'En el modo Personalizada, la resolución se calcula según el tamaño con el que cada foto aparece en la página: una foto pequeña en una esquina se reduce más que una foto de página completa. Como referencia, 150 DPI se ve bien en pantalla y en una impresión común, y 300 DPI es calidad de imprenta. Por debajo del 60% de calidad, las fotos pueden mostrar manchas cuadriculadas.' },
        { p: 'Personalizada también permite quitar lo que no se ve en la página: datos privados de programas y miniaturas incrustadas (marcados de entrada), metadatos, JavaScript y acciones automáticas, y adjuntos. Quitar los scripts hace que los formularios pierdan cálculos y validaciones automáticas, así que marca esa opción solo si el PDF no depende de ellos.' },
        { ferramenta: 'pdf/comprimir', texto: 'Vuelve a comprimir las fotos y optimiza la estructura, con el texto seleccionable.' },
        { h3: 'Por qué a veces casi no se reduce' },
        { p: 'Solo se vuelven a comprimir las fotos en JPEG a color o en escala de grises. Quedan como están las imágenes en CMYK (comunes en archivos preparados para imprenta), las guardadas en otros formatos (como las que vinieron de archivos PNG y las compresiones propias de muchos escaneos en blanco y negro) y las fuentes. Además, una foto solo se reemplaza si la nueva versión queda al menos un poco más pequeña. Si el resultado final no es más pequeño que el original, la herramienta te avisa y deja el archivo como estaba.' },
        { dica: 'Un PDF con contraseña hay que desbloquearlo antes. Y una firma digital deja de ser válida en cualquier archivo que se vuelva a guardar: comprime primero y firma después.' },
      ],
    },
    {
      titulo: 'Si todavía es demasiado grande',
      blocos: [
        { p: 'Cuando la compresión no alcanza, hay tres caminos, que se pueden combinar.' },
        { h3: 'Quitar lo que no hace falta enviar' },
        { p: 'Páginas en blanco, portadas repetidas, anexos que el destinatario no pidió: cada página con imagen que sale del archivo es peso de menos. En [Organizar páginas](/pdf/organize) puedes eliminar, reordenar y girar páginas antes de descargar.' },
        { ferramenta: 'pdf/organizar', texto: 'Para eliminar páginas innecesarias antes de enviar.' },
        { h3: 'Dividir en partes' },
        { p: 'Si el archivo va por correo y el límite es por mensaje, enviarlo en dos o tres partes suele resolverlo. En [Dividir PDF](/pdf/split) puedes generar un PDF por página, partes cada N páginas o un solo archivo con las páginas elegidas. En la misma ventana de descarga está la opción Reducir el tamaño, con los niveles Sin pérdida, Ligera, Recomendada y Fuerte, así que puedes dividir y comprimir de una vez.' },
        { ferramenta: 'pdf/dividir', texto: 'Para separar el documento en partes más pequeñas, con compresión en el mismo paso.' },
        { h3: 'Rehacer el PDF con imágenes más pequeñas' },
        { p: 'Si tú mismo armas el PDF a partir de fotos o escaneos, la mayor ganancia está antes: reducir las imágenes y solo después unirlas. En [Comprimir imagen](/image/compress), elige el formato JPG y, en Reducir dimensiones, un límite como 1920 px o 1280 px, suficiente para leer un documento en pantalla. Después, une las imágenes en un PDF con el [convertidor](/convert), eligiendo PDF como destino y marcando Unir las imágenes en un solo PDF.' },
        { ferramenta: 'imagem/comprimir', texto: 'Para reducir las fotos antes de convertirlas en PDF.' },
        { p: 'El formato importa en este camino: en el convertidor, las imágenes en JPG y PNG entran al PDF tal como están, mientras que WebP, AVIF y GIF se convierten a PNG, que ocupa más espacio en fotos. Para fotos, convertirlas antes a JPG suele dar un PDF mucho más liviano.' },
      ],
    },
    {
      titulo: 'Último recurso: convertir las páginas en imagen',
      blocos: [
        { p: 'Cuando el peso viene de las fuentes, de dibujos muy complejos o de imágenes que la compresión no alcanza, una salida es convertir las páginas a JPG en el convertidor, con una resolución moderada, y unir las imágenes en un PDF nuevo. El tamaño del archivo tiende a ser predecible, pero hay costos reales: el texto deja de ser seleccionable y buscable, los enlaces y los campos de formulario desaparecen, y la lectura ampliada empeora. Para recuperar la búsqueda en el texto, puedes pasar el resultado por el [OCR](/pdf/ocr), que reconoce las letras y las vuelve a colocar, invisibles, detrás de cada página.' },
        { p: 'Por eso, usa este camino solo con documentos que únicamente se van a leer, como un comprobante o una copia escaneada, y guarda el PDF original.' },
      ],
    },
    {
      titulo: 'Sobre los límites de adjuntos',
      blocos: [
        { p: 'Los servicios de correo suelen limitar el tamaño de los adjuntos a algunas decenas de MB por mensaje, y las cifras varían entre proveedores y cambian con el tiempo. Los formularios de inscripción, los portales de organismos públicos y los sistemas de empresas muchas veces aceptan bastante menos, a veces pocos MB por archivo. Revisa el límite indicado en la propia página donde vas a subir el archivo.' },
        { p: 'Dos detalles ayudan a evitar sorpresas. Primero, un adjunto de correo ocupa más espacio en el mensaje que en tu computadora, porque se codifica para viajar como texto; deja un margen respecto al límite. Segundo, si el archivo sigue siendo grande incluso después de comprimirlo y dividirlo, compartir un enlace de un servicio de almacenamiento suele ser más práctico que forzar la compresión hasta que las páginas queden ilegibles.' },
      ],
    },
  ],
}
