/** Contenido de las páginas de archivos comprimidos, en español (ver ../README.md). */
export default {
  'compactados/compactar': {
    palavraChave: 'comprimir archivos',
    intencoes: ['crear un archivo zip en línea', 'comprimir una carpeta en zip', 'poner contraseña a un archivo zip', 'comprimir en 7z', 'juntar varios archivos para enviar'],
    sobre: [
      'Junta archivos sueltos o carpetas enteras en un solo ZIP, 7Z, TAR.GZ o TAR, manteniendo la estructura de carpetas. El ZIP se abre en cualquier computadora y celular; el 7Z comprime más, pero necesita 7-Zip o un programa parecido; el TAR.GZ es el habitual en Linux y servidores. En ZIP y 7Z puedes poner contraseña, con cifrado AES-256.',
      'La compresión usa 7-Zip compilado a WebAssembly y ocurre en tu dispositivo: no se sube ningún archivo. Caben hasta 5.000 archivos por vez, cada uno de hasta 1 GB y 1,5 GB en total.',
    ],
    passos: [
      'Haz clic en “Elegir archivos” o “Elegir carpeta”, o arrastra todo a la página.',
      'Elige el formato (ZIP, 7Z, TAR.GZ o TAR) y el nivel de compresión.',
      'Si quieres, escribe una contraseña y el nombre del archivo final.',
      'Haz clic en “Comprimir” y descarga el resultado.',
    ],
    formatos: { entrada: ['Cualquier tipo de archivo', 'carpetas completas'], saida: ['ZIP', '7Z', 'TAR.GZ', 'TAR'] },
    perguntas: [
      {
        p: '¿Puedo crear un RAR?',
        r: 'No. RAR es un formato propietario: solo WinRAR lo crea. Usa ZIP (se abre en todo) o 7Z (mayor compresión).',
      },
      {
        p: '¿La contraseña oculta los nombres de los archivos?',
        r: 'En 7Z, sí: sin la contraseña, ni siquiera aparece la lista de archivos. En ZIP, el contenido queda cifrado, pero los nombres siguen visibles. Algunos programas antiguos, como el compresor integrado de Windows, no abren ZIP con AES; en ese caso, usa 7-Zip.',
      },
      {
        p: '¿Por qué el tamaño casi no bajó?',
        r: 'Fotos, videos, música y PDF ya vienen comprimidos, así que comprimirlos cambia poco su tamaño. Textos, hojas de cálculo y programas suelen reducirse bastante. Para reducir multimedia, usa las herramientas para comprimir video, imagen o PDF.',
      },
      {
        p: '¿Qué nivel de compresión elijo?',
        r: 'El nivel va de 0, que solo guarda los archivos, a 9, el máximo. El predeterminado, 5, equilibra tiempo y tamaño; los niveles más altos tardan más y ganan poco en archivos que ya están comprimidos.',
      },
    ],
    relacionadas: ['compactados/extrair', 'imagem/comprimir', 'video/comprimir', 'pdf/comprimir', 'utilitarios/hash'],
  },

  'compactados/extrair': {
    palavraChave: 'extraer zip',
    intencoes: ['abrir archivo rar sin winrar', 'descomprimir archivos en línea', 'abrir un zip con contraseña', 'extraer 7z en el celular', 'convertir rar a zip'],
    sobre: [
      'Abre un ZIP, RAR, 7Z, TAR, GZ, BZ2, XZ, ISO u otro archivo comprimido y mira la lista de lo que tiene dentro antes de extraer: nombres, carpetas y tamaños. Puedes descargar un solo archivo, algunos marcados o todo de una vez, sin instalar WinRAR ni 7-Zip. Los archivos protegidos también se abren, siempre que tengas la contraseña.',
      'La extracción usa 7-Zip en WebAssembly, en tu dispositivo; el comprimido no se sube. Antes de extraer, el archivo se revisa: los comprimidos que se expanden a un tamaño absurdo (las “bombas zip”) se bloquean, y las rutas que intentarían salir de la carpeta de extracción se corrigen.',
    ],
    passos: [
      'Haz clic en “Elegir archivo” o arrastra el comprimido a la página.',
      'Si tiene contraseña, escríbela y haz clic en “Abrir”.',
      'Marca los archivos que quieres. Con muchos elementos, usa el campo “Filtrar” para encontrarlos por nombre.',
      'Haz clic en “Descargar lo seleccionado” o, con varios marcados, en “Descargar seleccionados (.zip)”, que muestra cuántos son.',
    ],
    formatos: { entrada: ['ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'TGZ', 'BZ2', 'XZ', 'ISO', 'CAB', 'JAR', 'APK', 'EPUB'], saida: ['Archivos originales', 'ZIP (varios a la vez)'] },
    perguntas: [
      {
        p: '¿Por qué varios archivos se descargan en un ZIP?',
        r: 'El navegador no puede crear carpetas en tu computadora. Por eso, cuando extraes más de un archivo, llegan juntos en un ZIP, que se abre en cualquier sistema sin instalar nada. Un archivo solo se descarga directo.',
      },
      {
        p: '¿Puedo convertir un RAR en ZIP?',
        r: 'Sí. Marca todo y descarga: el resultado ya es un ZIP con el contenido del RAR. Convertir archivos también convierte comprimidos a ZIP, 7Z, TAR y TAR.GZ.',
      },
      {
        p: '¿Cuál es el tamaño máximo?',
        r: 'El comprimido puede tener hasta 1 GB y, descomprimido, hasta 2 GB, con un máximo de 20.000 archivos. Por encima de eso, el navegador suele quedarse sin memoria.',
      },
    ],
    relacionadas: ['compactados/compactar', 'converter', 'utilitarios/identificar', 'utilitarios/hash', 'documentos/visualizar'],
  },
}
