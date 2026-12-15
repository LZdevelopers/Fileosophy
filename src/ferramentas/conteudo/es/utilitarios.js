/** Contenido de las páginas de utilidades, en español (ver ../README.md). */
export default {
  'utilitarios/qr-code': {
    palavraChave: 'generador de códigos qr',
    intencoes: ['crear código qr de un enlace', 'código qr para la contraseña del wifi', 'código qr para whatsapp', 'código qr que no caduca', 'código qr en svg para imprimir'],
    sobre: [
      'Crea un código QR para un enlace, un texto, la contraseña del Wi-Fi, un chat de WhatsApp con mensaje listo, un correo o una tarjeta de contacto. Eliges el color de los módulos y del fondo, el margen y el nivel de corrección de errores, y ves cómo cambia el código mientras completas los datos.',
      'El código QR se genera en el navegador y guarda el contenido en el propio dibujo: no pasa por un acortador ni por un servidor, por eso no caduca y no tiene límite de escaneos. Descárgalo en PNG, de 512 a 4096 px, o en SVG para imprimir en cualquier tamaño.',
    ],
    passos: [
      'Elige el tipo arriba: Enlace, Texto, Wi-Fi, WhatsApp, Correo o Contacto.',
      'Completa los campos. El código QR aparece al lado.',
      'En Apariencia, ajusta los colores, el margen y la corrección de errores, si quieres.',
      'Haz clic en “Descargar” y elige PNG, con el tamaño, o SVG.',
    ],
    formatos: { entrada: null, saida: ['PNG', 'SVG'] },
    perguntas: [
      {
        p: '¿El código QR caduca?',
        r: 'No. El contenido queda grabado en el propio código, sin pasar por ningún sitio intermediario. Funciona mientras exista el enlace de destino, o para siempre en el caso de Wi-Fi, texto y contacto.',
      },
      {
        p: '¿Cómo funciona el código QR del Wi-Fi?',
        r: 'Escribe el nombre de la red y la contraseña y elige la seguridad (WPA/WPA2/WPA3, WEP o abierta). Al escanear el código con la cámara, el celular ofrece conectarse a la red sin escribir la contraseña.',
      },
      {
        p: '¿Puedo cambiar los colores?',
        r: 'Sí, pero mantén los módulos oscuros sobre un fondo claro y con buen contraste. Si los dos colores se parecen demasiado, la página te avisa, porque algunos celulares no lo pueden leer.',
      },
      {
        p: '¿Qué corrección de errores uso?',
        r: 'La media (15%) sirve para la mayoría de los casos. Usa alta o máxima si el código se va a imprimir en un lugar donde se puede ensuciar o arrugar; a cambio, el dibujo queda más denso.',
      },
    ],
    relacionadas: ['imagem/editor', 'imagem/redimensionar', 'pdf/editor', 'utilitarios/base64'],
  },

  'utilitarios/hash': {
    palavraChave: 'hash md5',
    intencoes: ['verificar el checksum sha256 de un archivo', 'generar md5 de un texto', 'comprobar la integridad de una descarga', 'calcular sha-512', 'crc32 de un archivo'],
    sobre: [
      'Calcula de una vez MD5, SHA-1, SHA-256, SHA-512 y CRC32 de uno o varios archivos, o de un texto que escribas. El uso más común es verificar una descarga: pega el hash publicado por el sitio y la página te dice si el archivo es idéntico al original o si llegó dañado, incompleto o alterado.',
      'El archivo se lee en partes de 8 MB, así que imágenes de disco y videos de varios GB funcionan sin agotar la memoria del navegador. Todo se calcula en tu dispositivo; no se sube nada.',
    ],
    passos: [
      'Elige “Archivos” y agrega uno o más archivos, o elige “Texto” y escribe.',
      'Si tienes el hash oficial, pégalo en “Comparar con un hash (opcional)”.',
      'Haz clic en “Calcular hashes”.',
      'Copia el valor que necesites con el botón al lado de cada línea. Si pegaste un hash, mira si el aviso dice “El hash coincide”.',
    ],
    formatos: { entrada: ['Cualquier archivo', 'Texto'], saida: ['MD5', 'SHA-1', 'SHA-256', 'SHA-512', 'CRC32'] },
    perguntas: [
      {
        p: '¿Qué algoritmo debo usar?',
        r: 'Usa el que publicó el sitio; hoy el más común es SHA-256. MD5 y SHA-1 todavía sirven para detectar un archivo dañado, pero no son seguros contra una alteración intencional. CRC32 es una verificación rápida, común en archivos comprimidos.',
      },
      {
        p: '¿El hash de un texto cambia con acentos y espacios?',
        r: 'Sí. Cualquier diferencia altera el resultado, incluso un espacio o un salto de línea al final. El texto se lee en UTF-8, el estándar de la mayoría de los sistemas.',
      },
      {
        p: '¿Importa si pego el hash en mayúsculas?',
        r: 'No. La verificación ignora mayúsculas y minúsculas y los espacios en los extremos.',
      },
    ],
    relacionadas: ['utilitarios/comparar', 'utilitarios/identificar', 'compactados/extrair', 'utilitarios/base64'],
  },

  'utilitarios/identificar': {
    palavraChave: 'formato real de un archivo',
    intencoes: ['saber qué tipo de archivo es', 'abrir un archivo sin extensión', 'extensión de archivo equivocada', 'ver el tipo mime de un archivo', 'saber si un archivo es un programa disfrazado'],
    sobre: [
      'La extensión del nombre puede estar equivocada o faltar; los primeros bytes del archivo, no. Esta herramienta lee esa firma y muestra el formato real de un archivo, la extensión correcta y el tipo MIME, y avisa cuando el nombre no coincide con el contenido, como un .jpg que en realidad es PNG.',
      'También muestra las dimensiones de imágenes y videos, la duración y los códecs de audio y video, el número de páginas de los PDF y la fecha de modificación. Si un archivo se presenta como documento o imagen pero es un programa ejecutable, aparece una alerta. El análisis se hace en tu dispositivo, sin subir nada.',
    ],
    passos: [
      'Haz clic en “Elegir archivos” o arrastra uno o más archivos a la página.',
      'Mira, para cada uno, el formato reconocido, la extensión real y el tipo MIME.',
      'Lee los avisos: extensión distinta del contenido o programa disfrazado.',
      'Si quieres ver los bytes en hexadecimal, abre “Primeros bytes (firma)”.',
    ],
    formatos: { entrada: ['Cualquier archivo'], saida: null },
    perguntas: [
      {
        p: '¿Cómo se descubre el formato sin la extensión?',
        r: 'Casi todo formato empieza con una secuencia fija de bytes, la firma: un PDF empieza con %PDF, un PNG con los bytes 89 50 4E 47. La herramienta compara el comienzo del archivo con una lista de esas firmas.',
      },
      {
        p: '¿Qué hago cuando la extensión está equivocada?',
        r: 'Cambia el nombre del archivo con la extensión indicada, por ejemplo de .jpg a .png, y se abrirá en el programa correcto. El contenido no cambia, solo el nombre.',
      },
      {
        p: '¿La herramienta detecta virus?',
        r: 'No. Avisa cuando un programa ejecutable se esconde detrás de otra extensión, un truco común en estafas, pero no hace un análisis antivirus.',
      },
      {
        p: '¿Por qué un CSV o un JSON aparece solo como “Texto”?',
        r: 'Los formatos de texto no tienen firma en los bytes. En esos casos la herramienta reconoce que el contenido es texto, y la extensión define el resto.',
      },
    ],
    relacionadas: ['converter', 'utilitarios/hash', 'utilitarios/comparar', 'utilitarios/texto', 'imagem/metadados'],
  },

  'utilitarios/comparar': {
    palavraChave: 'comparar dos archivos',
    intencoes: ['saber si dos archivos son iguales', 'comparar dos textos y ver las diferencias', 'diff de archivos en línea', 'encontrar archivos duplicados'],
    sobre: [
      'Elige un archivo en A y otro en B para saber si son idénticos byte a byte, aunque tengan nombres distintos. La comparación usa el SHA-256 de los dos y funciona con cualquier formato: fotos, videos, instaladores, copias de seguridad.',
      'Cuando son archivos de texto (TXT, CSV, JSON, código, subtítulos…), la página muestra línea por línea lo que se agregó y lo que se quitó. Si son binarios del mismo tamaño, indica cuántos bytes difieren y la posición del primero. La comparación ocurre en tu dispositivo, sin subir nada.',
    ],
    passos: [
      'En “Archivo A”, elige el primer archivo; en “Archivo B”, el segundo.',
      'Haz clic en “Comparar”.',
      'Lee el resultado: “Los archivos son idénticos” o “Los archivos son diferentes”.',
      'En textos, recorre la lista de diferencias: las líneas con + se agregaron, y las líneas con −, se quitaron.',
    ],
    formatos: { entrada: ['Cualquier archivo'], saida: null },
    perguntas: [
      {
        p: '¿Archivos con nombres distintos pueden ser idénticos?',
        r: 'Sí. El nombre y la fecha no cuentan en la comparación, solo el contenido. Dos copias de la misma foto con nombres distintos dan “idénticos”.',
      },
      {
        p: '¿Puedo ver qué cambió entre dos documentos de Word?',
        r: 'Aquí, las líneas modificadas aparecen solo en archivos de texto plano. Un DOCX es binario por dentro: sabrás si los dos son iguales, pero no qué cambió. Para PDF, usa Comparar PDF, que muestra el texto que se agregó y se quitó.',
      },
      {
        p: '¿Los archivos se suben para compararlos?',
        r: 'No. Los dos se leen por partes en tu dispositivo, lo que permite comparar archivos grandes sin subir nada.',
      },
    ],
    relacionadas: ['utilitarios/hash', 'pdf/comparar', 'utilitarios/texto', 'utilitarios/identificar'],
  },

  'utilitarios/calculadoras': {
    palavraChave: 'calcular el tiempo de descarga',
    intencoes: ['convertir mb a gb', 'cuántos mb tiene un gb', 'cuánto tarda en descargarse un archivo', 'diferencia entre gb y gib', 'calcular la tasa de compresión'],
    sobre: [
      'En “Convertir unidades”, escribe un valor y mira al instante su equivalente en bits, bytes, KB, MB, GB y TB y en las unidades binarias KiB, MiB, GiB y TiB. Así se entiende por qué un disco de 1 TB aparece con unos 931 GB en Windows.',
      'En “Descarga y compresión”, indica el tamaño del archivo y la velocidad de internet para calcular el tiempo de descarga o de subida. Al lado, compara el tamaño antes y después de comprimir y mira la reducción en porcentaje, la proporción y el espacio ahorrado.',
    ],
    passos: [
      'Elige “Convertir unidades” o “Descarga y compresión” arriba.',
      'Para convertir, escribe el valor y elige la unidad: la tabla muestra todas las demás.',
      'Para el tiempo de descarga, completa “Tamaño del archivo” y “Velocidad de internet”, cada uno con su unidad.',
      'Para la compresión, completa “Antes” y “Después” y mira la reducción y la proporción.',
    ],
    formatos: null,
    perguntas: [
      {
        p: '¿Por qué mi disco de 1 TB aparece con 931 GB?',
        r: 'Los fabricantes usan unidades decimales: 1 TB son 10¹² bytes. Windows cuenta en binario, donde 1 TiB son 2⁴⁰ bytes, pero escribe “GB”. Es la misma cantidad de bytes, medida con otra regla.',
      },
      {
        p: '¿Qué diferencia hay entre Mbps y MB/s?',
        r: 'Mbps (megabits por segundo) es como los proveedores anuncian internet; MB/s (megabytes por segundo) es lo que suele aparecer al descargar. Un byte tiene 8 bits, así que 100 Mbps dan como máximo 12,5 MB/s.',
      },
      {
        p: '¿El tiempo calculado es exacto?',
        r: 'Es el tiempo ideal, con la velocidad completa todo el tiempo. En la práctica, cuenta de un 10% a un 30% más, porque los protocolos y las variaciones de la red consumen parte de la velocidad.',
      },
    ],
    relacionadas: ['compactados/compactar', 'video/comprimir', 'imagem/comprimir', 'pdf/comprimir', 'utilitarios/identificar'],
  },

  'utilitarios/texto': {
    palavraChave: 'abrir y crear archivos de texto',
    intencoes: ['arreglar acentos raros en un archivo txt', 'abrir un archivo csv sin excel', 'formatear json', 'convertir un archivo de texto a utf-8', 'crear un archivo txt en línea'],
    sobre: [
      'Abre TXT, CSV, JSON, LOG, XML, Markdown y archivos de código con números de línea y búsqueda. Si los acentos aparecen como “Ã©” o “�”, cambia la codificación (UTF-8, Windows-1252, ISO-8859-1 o UTF-16) hasta que el texto se vea bien y usa “Guardar en UTF-8” para guardar la versión corregida. El JSON se puede mostrar formateado, con sangría.',
      'En “Escribir nuevo”, escribes o pegas el contenido y eliges el nombre, el tipo (.txt, .csv, .json, .md, .html, .srt y otros), el fin de línea de Windows o de Linux y, para un CSV que se abrirá en Excel, UTF-8 con BOM. El archivo se lee y se crea en tu dispositivo.',
    ],
    passos: [
      'Para leer un archivo, quédate en “Abrir archivo” y elige o arrastra el archivo.',
      'Si los acentos se ven mal, cambia la “Codificación”; usa “Buscar” para encontrar un fragmento.',
      'Haz clic en “Guardar en UTF-8” para descargar la versión corregida.',
      'Para crear un archivo, ve a “Escribir nuevo”, completa el contenido, el nombre y el tipo, y haz clic en “Descargar archivo”.',
    ],
    formatos: { entrada: ['TXT', 'CSV', 'JSON', 'LOG', 'XML', 'MD', 'código fuente'], saida: ['TXT', 'CSV', 'JSON', 'MD', 'HTML', 'XML', 'LOG', 'INI', 'SRT'] },
    perguntas: [
      {
        p: '¿Por qué los acentos aparecen mal?',
        r: 'El archivo se guardó con una codificación y se está leyendo con otra, normalmente Windows-1252 (ANSI) leído como UTF-8. La detección automática acierta en la mayoría de los casos; si no, elige la codificación a mano y guarda en UTF-8.',
      },
      {
        p: '¿Cómo hago que un CSV se abra con los acentos bien en Excel?',
        r: 'En “Escribir nuevo”, elige el tipo .csv y marca “UTF-8 con BOM”. Sin esa marca al comienzo del archivo, Excel suele leer mal los acentos.',
      },
      {
        p: '¿Hay un límite de tamaño?',
        r: 'Para abrir, hasta 30 MB. Los archivos con más de 20.000 líneas se abren, pero la pantalla muestra solo las primeras 20.000.',
      },
    ],
    relacionadas: ['documentos/texto', 'utilitarios/comparar', 'documentos/markdown', 'utilitarios/base64', 'utilitarios/identificar'],
  },

  'utilitarios/base64': {
    palavraChave: 'convertir archivo a base64',
    intencoes: ['imagen a base64', 'base64 a imagen', 'generar data uri', 'decodificar base64 a archivo', 'base64 a pdf'],
    sobre: [
      'Convierte una imagen, una fuente, un PDF o cualquier archivo de hasta 20 MB en texto Base64, listo para pegar: como data URI, solo el Base64, una regla de CSS, una etiqueta img de HTML o una imagen en Markdown. Sirve para incrustar íconos pequeños en una página o enviar un archivo por un sistema que solo acepta texto.',
      'En el camino inverso, pega un Base64 o un data URI y descarga el archivo de vuelta. El tipo se reconoce por los bytes, y las imágenes aparecen en una vista previa antes de descargar. Todo se hace en el navegador; el archivo y el texto no salen de tu dispositivo.',
    ],
    passos: [
      'Elige “Archivo → Base64” o “Base64 → Archivo”.',
      'Para codificar, elige o arrastra el archivo y selecciona la salida: Data URI, Solo Base64, CSS, HTML o Markdown.',
      'Haz clic en “Copiar” o en “Descargar como .txt”.',
      'Para decodificar, pega el texto en el campo y haz clic en “Descargar archivo”.',
    ],
    formatos: { entrada: ['Cualquier archivo de hasta 20 MB', 'Texto en Base64 o data URI'], saida: ['Data URI', 'Base64', 'CSS', 'HTML', 'Markdown', 'Archivo original'] },
    perguntas: [
      {
        p: '¿Por qué el Base64 queda más grande que el archivo?',
        r: 'Base64 escribe cada 3 bytes con 4 caracteres de texto, así que el resultado queda alrededor de un 33% más grande. Para imágenes grandes, un archivo aparte suele cargar mejor que uno incrustado.',
      },
      {
        p: '¿Qué diferencia hay entre data URI y solo Base64?',
        r: 'El data URI lleva delante el tipo del archivo (por ejemplo, data:image/png;base64,) y puede ir directo en un src de HTML o en un url() de CSS. “Solo Base64” es el texto puro, para API y sistemas que piden el tipo por separado.',
      },
      {
        p: '¿Acepta Base64 con - y _ (URL-safe)?',
        r: 'Sí. Al decodificar, se acepta la variante con - y _, así como saltos de línea y espacios en medio del texto.',
      },
    ],
    relacionadas: ['imagem/comprimir', 'imagem/favicon', 'utilitarios/hash', 'utilitarios/identificar', 'utilitarios/qr-code'],
  },
}
