export default {
  intro: [
    'Puedes convertir un PDF en una presentación de PowerPoint (PPTX) en el mismo navegador, y cada página se convierte en una diapositiva. Lo que decide el resultado es otra pregunta: qué vas a hacer con las diapositivas después. Si solo las vas a proyectar o enviar, una copia fiel basta. Si vas a cambiar el texto, el modo de conversión marca la diferencia, y no todo vuelve como objeto editable.',
    'Los documentos de Word, ODT y RTF pasan antes por PDF: aquí no hay conversión directa de documento de texto a PPTX. Esta guía muestra el camino, qué conserva cada modo, cómo preparar el archivo y los límites que conviene conocer antes de convertir.',
  ],
  secoes: [
    {
      titulo: 'El camino: del documento al PDF, del PDF a PowerPoint',
      blocos: [
        { p: 'En el [convertidor de archivos](/convert), un PDF puede convertirse en PPTX. Cada página se vuelve una diapositiva, en el mismo orden. El tamaño de la diapositiva es el de la primera página: un PDF en A4 vertical genera diapositivas verticales, y un PDF horizontal genera diapositivas horizontales. Las páginas de otro tamaño quedan centradas en la diapositiva, con espacio sobrante en los bordes.' },
        { h3: 'Si el archivo es DOCX, ODT o RTF' },
        { p: 'Un documento de texto puede convertirse a PDF, DOCX, ODT, RTF, DOC, TXT o HTML, pero no a PPTX: para LibreOffice, que hace estas conversiones, texto y presentación son tipos distintos de documento. El camino tiene dos pasos:' },
        {
          passos: [
            'Genera el PDF: suelta el DOCX en el convertidor y elige PDF, o ábrelo en el [Editor de documentos](/documents/editor), ajusta lo que necesites y descárgalo en PDF.',
            'Lleva el PDF de vuelta al convertidor, elige PPTX y el modo de conversión.',
          ],
        },
        { p: 'En la primera conversión de un documento de Office, el navegador descarga LibreOffice (unos 50 MB), que queda guardado para las siguientes veces. Los archivos se convierten en tu dispositivo. Si lo que tienes es una presentación en PPT antiguo u ODP, pasa directo a PPTX, sin pasar por PDF.' },
        { ferramenta: 'converter', texto: 'Convierte el documento a PDF y el PDF a PowerPoint, en los tres modos.' },
      ],
    },
    {
      titulo: 'Qué conserva cada modo de conversión',
      blocos: [
        { p: 'Al elegir PPTX, los ajustes de conversión muestran el campo “Modo”, que empieza en Equilibrado. La explicación del modo elegido aparece justo debajo del archivo, antes de convertir.' },
        {
          tabela: {
            colunas: ['Modo', 'Cómo queda la diapositiva', 'Texto editable', 'Sirve para'],
            linhas: [
              ['Fidelidad visual', 'Idéntica a la página, pero como una sola imagen', 'No', 'Proyectar o enviar sin cambiar nada'],
              ['Equilibrado', 'Casi igual: la página sin el texto de fondo y el texto encima, en el mismo lugar', 'Sí, línea por línea', 'Corregir palabras, números y fechas sin perder el diseño'],
              ['Editable', 'Parecida, con fuentes y saltos de línea que pueden cambiar', 'Sí, en párrafos que se ajustan', 'Reutilizar el contenido y reorganizar las diapositivas'],
            ],
          },
        },
        { h3: 'Fidelidad visual' },
        { p: 'Cada página se convierte en la imagen de fondo de la diapositiva. Nada se desplaza, porque nada se recrea: fuentes, colores y gráficos quedan como en el PDF. A cambio, PowerPoint no ve el texto, así que no puedes corregir una palabra ni buscar un término. Aun así, puedes poner cuadros de texto, flechas o formas encima.' },
        { h3: 'Equilibrado' },
        { p: 'El fondo de la diapositiva es la página sin el texto, y el texto vuelve en cuadros de texto de PowerPoint, en el mismo lugar y con la misma fuente, tamaño, color, negrita y cursiva. Cada línea del PDF sigue siendo una línea en el cuadro. Eso mantiene el aspecto, pero tiene un efecto práctico: si agregas muchas palabras, la línea no se reacomoda como en un párrafo común y puede salirse del borde. Para correcciones pequeñas, funciona bien. Las imágenes, los dibujos y los gráficos quedan en el fondo, así que no puedes mover una foto.' },
        { h3: 'Editable' },
        { p: 'El texto entra en párrafos corridos, que PowerPoint ajusta solo cuando editas. Las imágenes del PDF se vuelven imágenes sueltas, que puedes mover, redimensionar o reemplazar. En el fondo queda solo lo que no es texto ni foto: líneas, fondos de color y gráficos. El precio es la fidelidad: como PowerPoint rehace los saltos de línea, un párrafo puede quedar un poco más ancho o más angosto que en el PDF.' },
      ],
    },
    {
      titulo: 'Cuándo el texto sigue editable y cuándo no',
      blocos: [
        { p: 'En los modos Equilibrado y Editable, un fragmento solo se convierte en cuadro de texto cuando se puede sacar de la página sin estropear el resto. Lo que no cumple esa condición queda en el fondo, como imagen, en el mismo lugar:' },
        {
          lista: [
            'Texto inclinado o girado.',
            'Texto dentro de grupos del PDF, como sellos y plantillas repetidas en varias páginas.',
            'Texto con una fuente que no indica el ancho de las letras.',
            'Texto grabado junto con otro fragmento que no se puede separar.',
            'Páginas con rotación grabada en el PDF: en ellas, todo el texto queda en el fondo.',
            'Dibujos, diagramas y gráficos vectoriales, que entran como imagen y no como formas de PowerPoint.',
          ],
        },
        { p: 'Las tablas tampoco se convierten en tablas de PowerPoint: el texto de las celdas se vuelve cuadros de texto y las líneas de la cuadrícula quedan en el fondo. Corregir un número en una celda es sencillo; agregar una columna, no.' },
        { p: 'Un PDF escaneado es un caso aparte. Cada página es una foto del papel y no tiene texto que recrear, así que las diapositivas salen como imágenes en cualquier modo. Si necesitas el texto, [OCR en PDF](/pdf/ocr) reconoce las letras y puede entregarte un archivo .txt para copiar a las diapositivas.' },
        { p: 'Los cuadros de texto usan el nombre de la fuente que tenía el PDF. Si la computadora que abre la presentación no tiene esa fuente, PowerPoint usa otra en su lugar, y algunas líneas pueden cambiar de ancho.' },
        { dica: 'Después de convertir, el resultado muestra cuántas diapositivas y cuadros de texto salieron y, cuando ocurre, cuántas páginas quedaron solo como imagen. Si ese número es alto, el modo Fidelidad visual da el mismo efecto con un archivo más simple.' },
      ],
    },
    {
      titulo: 'Cómo preparar el archivo antes de convertir',
      blocos: [
        { p: 'La conversión no une ni divide páginas: es una página por diapositiva. Así que lo que debe aparecer en una diapositiva tiene que estar en una página, y lo que no va a la presentación debe salir antes. Ordenar el PDF primero da menos trabajo que borrar y reordenar diapositivas después.' },
        {
          passos: [
            'Abre el PDF en [Organizar páginas](/pdf/organize), elimina las páginas que no van, arrastra las miniaturas al orden correcto y, si quieres una diapositiva de separación, inserta una página en blanco.',
            'Si solo te interesa una parte del documento, separa esas páginas con [Dividir PDF](/pdf/split) o escribe el intervalo en el campo “Páginas” de los ajustes del convertidor, por ejemplo 1-3, 5.',
            'Si el original es un documento de texto, deja cada bloque de contenido en una página antes de generar el PDF: en el editor de documentos, usa Insertar → “Salto de página” donde debe empezar cada diapositiva y, en Página, cambia la orientación a Horizontal.',
            'Convierte, abre el PPTX y revisa las diapositivas con más texto o con gráficos.',
          ],
        },
        { p: 'Un cuidado con las páginas horizontales: girar una página en el organizador graba la rotación en el PDF, y en las páginas giradas así el texto queda en el fondo en los modos Equilibrado y Editable. Si necesitas editar el texto de una página de costado, conviene corregir la orientación en el documento original y volver a generar el PDF.' },
        { p: 'Sobre la proporción: los tamaños de papel comunes, como A4 y Carta, no tienen el formato 16:9 de las pantallas. Un documento en A4 horizontal genera diapositivas con el formato del A4. Si necesitas 16:9, cambia el tamaño de la diapositiva en PowerPoint después de convertir, sabiendo que reajustará el contenido y que algunas diapositivas pueden necesitar retoques.' },
        { p: 'Cada conversión acepta hasta 300 páginas, y el PDF puede pesar hasta 300 MB. Para documentos más grandes, divídelos en partes y convierte una a la vez.' },
        { ferramenta: 'pdf/organizar', texto: 'Quita páginas, cambia el orden e inserta páginas en blanco antes de convertir.' },
        { ferramenta: 'documentos/editor', texto: 'Divide el documento en páginas, cambia a horizontal y descarga en PDF.' },
        { ferramenta: 'pdf/dividir', texto: 'Separa solo las páginas que se convertirán en diapositivas.' },
      ],
    },
    {
      titulo: 'Límites que conviene conocer',
      blocos: [
        { p: 'La conversión lleva el contenido a PowerPoint, pero no transforma un documento en una presentación pensada para proyectarse. Algunos puntos a tener en cuenta:' },
        {
          lista: [
            'Las diapositivas están en blanco, con objetos sueltos. No hay diseños ni marcadores de título, así que cambiar el tema de PowerPoint no reformatea el contenido y la vista de esquema no muestra los títulos.',
            'No hay animaciones, transiciones ni notas del orador: eso lo agregas después.',
            'Los gráficos entran como imagen. Para cambiar los datos de un gráfico, rehazlo en PowerPoint.',
            'Una página de documento tiene mucho más texto del que suele tener una diapositiva. La conversión no resume: en general, conviene repartir el contenido de una página en dos o tres diapositivas después.',
          ],
        },
        { p: 'En la práctica, el mejor resultado viene de elegir el modo según el uso: Fidelidad visual para mostrar, Equilibrado para corregir detalles sin tocar el diseño y Editable para reutilizar el contenido en un material nuevo. Si tienes dudas, convierte las primeras páginas en los dos modos editables, usando el campo “Páginas”, y compara antes de convertir el documento completo.' },
      ],
    },
  ],
}
