/** Contenido de las páginas de documentos, en español (ver ../README.md). */
export default {
  'documentos/editor': {
    palavraChave: 'editor de documentos en línea',
    intencoes: ['editar docx online', 'editar un documento de word sin tener word', 'abrir y editar un archivo odt', 'guardar un documento de word en pdf', 'editor de word gratis en línea'],
    sobre: [
      'El editor de documentos abre archivos DOCX, DOC, ODT, RTF y TXT con su diseño original: fuentes, tablas, imágenes y saltos de página se ven como en el archivo. Por dentro está el propio LibreOffice, compilado a WebAssembly y funcionando dentro del navegador, con una barra más sencilla encima: Texto, Párrafo, Insertar, Página, Buscar y Documento.',
      'No se sube nada: de internet solo llega el programa, unos 50 MB la primera vez, y el documento se abre, se edita y se guarda en tu dispositivo. Cuando termines, descárgalo en DOCX, ODT, PDF, RTF, DOC, TXT o HTML. También puedes empezar un documento en blanco.',
    ],
    passos: [
      'Haz clic en “Elegir documento” o arrastra el archivo al área central. Para empezar de cero, usa “Empezar un documento en blanco”.',
      'Espera a que cargue LibreOffice (solo tarda la primera vez) y haz clic en el documento para escribir.',
      'Usa las herramientas de la izquierda: Texto para fuente y estilo, Párrafo para alineación y listas, Insertar para imágenes y tablas, Página para papel y márgenes.',
      'Haz clic en “Descargar” y elige el formato: Word (DOCX), ODT, PDF u otro.',
    ],
    formatos: { entrada: ['DOCX', 'DOC', 'ODT', 'RTF', 'TXT'], saida: ['DOCX', 'ODT', 'PDF', 'RTF', 'DOC', 'TXT', 'HTML'] },
    perguntas: [
      {
        p: '¿El documento queda igual al original?',
        r: 'Queda como en el LibreOffice instalado en una computadora, porque es el propio LibreOffice funcionando dentro del navegador. Los documentos de Word muy elaborados pueden tener pequeñas diferencias, las mismas que tendrían en LibreOffice.',
      },
      {
        p: '¿El archivo se sube a algún servidor?',
        r: 'No. De internet solo llega el programa (unos 50 MB, la primera vez); el documento se abre, se edita y se guarda en tu dispositivo.',
      },
      {
        p: 'Si cierro la página, ¿pierdo lo que hice?',
        r: 'No. Poco después de cada cambio, el documento se guarda en este navegador y vuelve cuando abres el proyecto de nuevo en Mis proyectos.',
      },
      {
        p: '¿Puedo configurar márgenes y números de página para un trabajo escolar?',
        r: 'En Página hay márgenes listos según la norma brasileña ABNT (3 cm arriba y a la izquierda, 2 cm abajo y a la derecha), papel A4 y número de página en el pie. Fuente, tamaño e interlineado están en Texto y Párrafo.',
      },
      {
        p: '¿Puedo editar hojas de cálculo y presentaciones?',
        r: 'El editor abre documentos de texto (DOCX, ODT, RTF, DOC y TXT). Las hojas de cálculo (XLSX, ODS) y las presentaciones (PPTX, ODP) se pueden convertir, incluso a PDF, en Convertir archivos.',
      },
    ],
    relacionadas: ['converter', 'documentos/texto', 'documentos/metadados', 'pdf/editor', 'pdf/assinar', 'pdf/unir'],
  },

  'documentos/visualizar': {
    palavraChave: 'abrir docx',
    intencoes: ['abrir archivo docx sin word', 'leer un documento de word en el celular', 'ver un archivo odt', 'abrir archivo rtf en línea'],
    sobre: [
      '¿Te llegó un DOCX y no tienes Word? Aquí puedes abrir y leer el documento en el navegador con su formato: páginas, fuentes, tablas e imágenes aparecen como en el archivo. ODT, RTF, HTML, TXT y Markdown también se abren, pero se muestran como texto corrido, sin el diseño.',
      'El archivo se lee en tu dispositivo y no se sube a ningún servidor. Esta página sirve solo para leer y abre al instante, sin la descarga de LibreOffice que el editor hace la primera vez. Para cambiar el texto, usa el Editor de documentos.',
    ],
    passos: [
      'Haz clic en “Elegir archivo” o arrastra el documento a la página.',
      'Espera a que la página lo muestre: un DOCX aparece en hojas, como en Word; los demás formatos, como texto.',
      'Para abrir otro, haz clic en “Otro documento”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT', 'RTF', 'HTML', 'TXT', 'MD'], saida: null },
    perguntas: [
      {
        p: '¿El DOCX se ve igual que en Word?',
        r: 'Se ve muy parecido: páginas, fuentes, tablas e imágenes se dibujan en el navegador. Funciones menos comunes, como cuadros de texto y gráficos complejos, pueden verse distintas. Para verlo con la fidelidad de LibreOffice y editarlo, usa el Editor de documentos.',
      },
      {
        p: '¿Por qué el ODT aparece sin formato?',
        r: 'En esta página, solo el DOCX se dibuja con su diseño. ODT, RTF, HTML y TXT muestran el texto corrido, suficiente para leer. Para ver un ODT con su formato, ábrelo en el Editor de documentos.',
      },
      {
        p: '¿Abre archivos .doc del Word antiguo?',
        r: 'Aquí no. El Editor de documentos abre archivos .doc, y Convertir archivos transforma un .doc en DOCX o PDF.',
      },
      {
        p: '¿El documento se envía a algún lugar?',
        r: 'No. El archivo se lee y se dibuja en tu dispositivo, hasta 100 MB, y no queda nada guardado en un servidor.',
      },
    ],
    relacionadas: ['documentos/editor', 'converter', 'documentos/texto', 'documentos/metadados', 'pdf/editor'],
  },

  'documentos/texto': {
    palavraChave: 'contar palabras',
    intencoes: ['contador de palabras de un documento de word', 'contar caracteres de un texto', 'extraer texto de un pdf', 'cuántas palabras tiene mi tesis', 'tiempo de lectura de un texto'],
    sobre: [
      'Esta herramienta saca el texto de un documento DOCX, ODT, RTF, PDF, HTML, TXT o Markdown y muestra los conteos: palabras, caracteres con y sin espacios, oraciones, párrafos, líneas, tiempo de lectura y de habla, además de las palabras más usadas. Sirve para revisar el límite de un ensayo, un artículo o una tesis.',
      'Si el texto no está en un archivo, elige “Pegar texto” y los conteos aparecen mientras escribes. El documento se lee en tu dispositivo, sin subirlo, y el texto extraído se puede descargar en TXT.',
    ],
    passos: [
      'Deja marcado “Documento” y elige el archivo, o haz clic en “Pegar texto” para usar un texto copiado.',
      'Con el archivo elegido, haz clic en “Leer documento”.',
      'Revisa los conteos y las palabras más usadas.',
      'Si necesitas el texto aparte, descarga el .txt en “Descargar”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT', 'RTF', 'PDF', 'HTML', 'TXT', 'MD'], saida: ['TXT'] },
    perguntas: [
      {
        p: '¿Cómo se calcula el tiempo de lectura?',
        r: 'Con un promedio de 200 palabras por minuto, redondeado. El tiempo de habla usa 130 palabras por minuto, un ritmo común en presentaciones.',
      },
      {
        p: '¿El conteo de caracteres incluye los espacios?',
        r: 'Hay dos números: “Caracteres” cuenta todo, con espacios, y “Sin espacios” descuenta espacios, tabulaciones y saltos de línea.',
      },
      {
        p: '¿Por qué el PDF aparece sin texto?',
        r: 'Cuando el PDF está escaneado, las páginas son imágenes y no hay texto que extraer. Pasa antes el archivo por OCR en PDF, que reconoce el texto, y después cuenta las palabras.',
      },
      {
        p: '¿Funciona con archivos .doc antiguos?',
        r: 'No directamente. Convierte el .doc a DOCX en Convertir archivos, o ábrelo en el Editor de documentos, y después cuenta las palabras.',
      },
    ],
    relacionadas: ['pdf/ocr', 'documentos/editor', 'utilitarios/texto', 'documentos/visualizar', 'converter'],
  },

  'documentos/metadados': {
    palavraChave: 'quitar metadatos de docx',
    intencoes: ['quitar el nombre del autor de un documento de word', 'ver quién creó un archivo docx', 'borrar las propiedades de un odt', 'limpiar metadatos antes de enviar un documento'],
    sobre: [
      'Todo DOCX y ODT guarda información además del texto: quién lo creó y quién lo editó por última vez, empresa, fechas, número de revisiones, tiempo de edición y el programa usado. Esta herramienta muestra esos datos y avisa cuando el archivo identifica a personas, algo que conviene revisar antes de enviar un currículum, una propuesta o un trabajo anónimo.',
      '“Quitar metadatos” genera una copia sin esas propiedades, incluidas las personalizadas, con el texto y el formato intactos. La lectura y la limpieza ocurren en tu dispositivo: el documento no se sube.',
    ],
    passos: [
      'Haz clic en “Elegir archivo” y selecciona un DOCX u ODT.',
      'Revisa la lista: autor, “Modificado por”, empresa, fechas y tiempo de edición.',
      'Haz clic en “Quitar metadatos” y descarga la copia, cuyo nombre termina en “-sin-metadatos”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT'], saida: ['DOCX', 'ODT'] },
    perguntas: [
      {
        p: '¿Cambia el contenido del documento?',
        r: 'No. Solo se borran las propiedades del archivo: texto, imágenes, tablas y formato quedan iguales.',
      },
      {
        p: '¿También se quitan los comentarios y el control de cambios?',
        r: 'No. La herramienta limpia las propiedades del archivo, y los comentarios y los cambios controlados guardan el nombre de quien los hizo dentro del propio texto. Borra los comentarios y acepta o rechaza los cambios en Word o LibreOffice antes de limpiar.',
      },
      {
        p: '¿Funciona con PDF y fotos?',
        r: 'Esta página es para DOCX y ODT. Para PDF, usa Metadatos del PDF; para fotos, Metadatos de imagen, que también quita la ubicación GPS.',
      },
      {
        p: '¿Y los archivos .doc del Word antiguo?',
        r: 'El .doc guarda los datos en un formato que esta herramienta no lee. Conviértelo a DOCX en Convertir archivos y después quita los metadatos.',
      },
    ],
    relacionadas: ['pdf/metadados', 'imagem/metadados', 'documentos/editor', 'converter', 'utilitarios/identificar'],
  },

  'documentos/markdown': {
    palavraChave: 'convertir markdown a html',
    intencoes: ['md a html', 'markdown a pdf', 'ver un archivo readme.md', 'editor de markdown con vista previa'],
    sobre: [
      'Escribe Markdown a la izquierda y mira el resultado a la derecha, actualizado mientras escribes. La conversión sigue el estándar de GitHub (GFM), con tablas, listas, enlaces y bloques de código. Puedes abrir un archivo .md, como un README, y descargar el HTML solo con el contenido o como página completa, ya con un estilo de lectura.',
      'Para PDF, “Guardar como PDF” usa la impresión del propio navegador y convierte la vista previa en un documento listo para enviar. Todo funciona en la página: el texto queda guardado en tu navegador y no se sube.',
    ],
    passos: [
      'Escribe en el campo Markdown o haz clic en “Abrir archivo .md”.',
      'Revisa el resultado en “Vista previa” o el código en “HTML”.',
      'Marca “Página completa (con estilo)” si quieres un HTML que se abra solo en el navegador.',
      'Haz clic en “Descargar HTML”, o en “Guardar como PDF” y elige “Guardar como PDF” como destino de la impresión.',
    ],
    formatos: { entrada: ['MD', 'MARKDOWN', 'TXT'], saida: ['HTML', 'PDF'] },
    perguntas: [
      {
        p: '¿Qué diferencia hay entre la página completa y solo el HTML?',
        r: 'La página completa es un archivo .html con encabezado y estilo de lectura, que se abre solo en el navegador. Sin esa opción, obtienes solo el HTML del contenido, para pegarlo en un sitio o sistema que ya tiene su propio diseño.',
      },
      {
        p: '¿Cómo lo guardo en PDF?',
        r: 'Haz clic en “Guardar como PDF”: se abre la ventana de impresión del navegador con la vista previa. En destino, elige “Guardar como PDF”. El botón solo funciona con la pestaña “Vista previa” abierta.',
      },
      {
        p: '¿Se ejecutan los scripts pegados en el Markdown?',
        r: 'En la vista previa no: funciona aislada, sin permiso para ejecutar scripts. El HTML descargado, en cambio, lleva todo lo que haya en el texto, así que revísalo antes de publicarlo.',
      },
      {
        p: '¿Puedo convertir Markdown a Word?',
        r: 'Sí, en Convertir archivos: suelta el .md y elige DOCX, ODT o PDF. La conversión se hace en tu dispositivo, con el LibreOffice que funciona en el navegador.',
      },
    ],
    relacionadas: ['converter', 'documentos/editor', 'utilitarios/texto', 'documentos/texto', 'pdf/unir'],
  },
}
