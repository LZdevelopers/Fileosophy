export default {
  intro: [
    'Recortar una imagen, por sí solo, no empeora la calidad: la parte que queda conserva los mismos píxeles de la foto original. Lo que hace que una foto recortada se vea borrosa o llena de manchas son los pasos que suelen venir después: volver a guardarla en JPG con calidad baja, ampliar un trozo pequeño para que llene un tamaño mayor o dejar que la red social reduzca y vuelva a comprimir la imagen a su manera.',
    'Esta guía explica dónde se pierde realmente la calidad, qué proporciones se usan más y cómo recortar, ajustar el tamaño y guardar la imagen en un orden que evita esos problemas.',
  ],
  secoes: [
    {
      titulo: 'Dónde se pierde la calidad (y dónde no)',
      blocos: [
        { p: 'Una foto digital es una cuadrícula de píxeles. Recortar es elegir un rectángulo de esa cuadrícula y descartar el resto. Ningún píxel del área elegida se recalcula, así que el recorte en sí no pierde nada. Lo que cambia es la resolución total: si recortas la mitad de una foto de 4000 × 3000 px, te queda una imagen de unos 2000 × 3000 px, con el mismo nivel de detalle por píxel.' },
        { p: 'La pérdida aparece en otros momentos:' },
        {
          lista: [
            'Al volver a guardar en JPG. El JPG descarta información para ser liviano, y cada vez que la imagen se guarda en ese formato hay una nueva ronda de descarte. Con calidad alta la diferencia es pequeña; con calidad baja, o después de varios guardados, aparecen bloques y manchas alrededor de los bordes.',
            'Al ampliar un recorte pequeño. Si recortas un detalle de 500 px de ancho y luego lo estiras a 1080 px, el programa tiene que inventar los píxeles que faltan. La imagen queda más grande, pero más suave y sin nitidez vista de cerca.',
            'Al publicar. Las redes sociales y las aplicaciones de mensajería suelen reducir y volver a comprimir las imágenes que subes. Si tu imagen llega con una proporción distinta de la que usa la plataforma, además puede quedar recortada o con franjas a los lados.',
          ],
        },
        { dica: 'Guardar varias veces en JPG es el error más común. Haz todos los ajustes (recorte, tamaño, color, texto) y guarda el archivo final una sola vez.' },
      ],
    },
    {
      titulo: 'Proporciones más usadas',
      blocos: [
        { p: 'La proporción es la relación entre el ancho y el alto. Recortar desde el principio en la proporción correcta evita que la plataforma corte la imagen por su cuenta, en un lugar que no elegiste. Las especificaciones de cada red cambian con el tiempo, así que toma la tabla siguiente como práctica común, no como regla fija, y revisa la indicación de la plataforma cuando el detalle importe.' },
        {
          tabela: {
            colunas: ['Proporción', 'Formato', 'Uso común'],
            linhas: [
              ['1:1', 'Cuadrado', 'Publicaciones del feed, fotos de perfil, catálogos de productos'],
              ['4:5', 'Retrato', 'Publicaciones verticales del feed, que ocupan más espacio en la pantalla del celular'],
              ['9:16', 'Vertical, pantalla completa', 'Historias, Reels, TikTok y estados de mensajería'],
              ['16:9', 'Horizontal', 'Miniaturas de video, presentaciones, pantallas de computadora y TV'],
              ['4:3 y 3:2', 'Horizontal clásico', 'Fotos de cámara y de celular sin recortar, impresión de fotos'],
            ],
          },
        },
        { p: 'Las fotos de perfil suelen mostrarse dentro de un círculo. Aunque recortes en 1:1, deja un margen alrededor de la cara, porque las esquinas del cuadrado quedan ocultas.' },
        { p: 'Recuerda que cambiar la proporción siempre elimina alguna parte de la foto. Una foto horizontal 4:3 convertida en 9:16 pierde buena parte de los lados. Si el sujeto principal está cerca del borde, quizá convenga usar otra foto o elegir una proporción más cercana a la original.' },
      ],
    },
    {
      titulo: 'Revisa cuántos píxeles te quedan',
      blocos: [
        { p: 'Antes de confirmar el recorte, mira el tamaño final en píxeles. Lo ideal es que el área recortada tenga al menos el tamaño en que se va a mostrar la imagen. Para una publicación vertical 4:5, por ejemplo, muchos usan 1080 × 1350 px: si tu recorte tiene 2000 × 2500 px, sobra resolución y reducirla después es seguro. Si tiene 600 × 750 px, la imagen se ampliará y perderá nitidez.' },
        { p: 'Para imprimir, la cuenta se hace en puntos por pulgada (DPI). Una referencia común es 300 DPI para impresiones que se ven de cerca: una foto de 10 × 15 cm necesita unos 1181 × 1772 px. Para pósteres que se ven de lejos, suele bastar con menos.' },
        { p: 'Si el recorte quedó demasiado pequeño, las opciones honestas son recortar menos (incluyendo más de la escena), usar una foto de mayor resolución o aceptar una imagen un poco más suave. Ampliar no recupera detalles que la foto no tenía.' },
      ],
    },
    {
      titulo: 'Recortar, redimensionar y guardar, en ese orden',
      blocos: [
        { p: 'El orden importa: primero eliges el encuadre, después ajustas el tamaño en píxeles y solo al final guardas el archivo. En el sitio, [Recortar imagen](/image/crop) abre el editor de imágenes directamente en la herramienta Recortar, con las proporciones Libre, 1:1, 4:5, 4:3, 3:2, 16:9 y 9:16, y el tamaño final en píxeles aparece debajo del panel mientras ajustas.' },
        {
          passos: [
            'Abre la imagen en el recorte. En Proporción, elige Libre o una de las proporciones predefinidas.',
            'Arrastra los controles hasta encuadrar lo que quieres conservar y revisa el tamaño en píxeles. Haz clic en Aplicar (o presiona Enter): hasta entonces, el recorte es solo una vista previa.',
            'Si necesitas un tamaño exacto, abre la herramienta Tamaño en la misma barra y escribe el ancho o el alto, con Mantener la proporción marcado.',
            'Haz clic en Descargar y elige el formato y la calidad. La ventana muestra las dimensiones y una estimación del peso del archivo antes de guardar.',
          ],
        },
        { ferramenta: 'imagem/recortar', texto: 'Recorte libre o en las proporciones 1:1, 4:5, 4:3, 3:2, 16:9 y 9:16, en el navegador.' },
        { p: 'En la herramienta Tamaño también hay, en Redes sociales, formatos listos como publicación cuadrada, publicación vertical e Historias. No estiran la foto: la imagen cubre el nuevo formato y lo que sobra se recorta desde el centro. Si el sujeto no está en el medio, recorta antes para elegir el encuadre y usa el formato listo solo para ajustar los píxeles. La misma herramienta está disponible como página propia en [Redimensionar imagen](/image/resize).' },
        { ferramenta: 'imagem/redimensionar', texto: 'Para llegar a un ancho y un alto exactos después del recorte.' },
        { p: 'Como el recorte, el tamaño, los filtros y el texto están en el mismo [Editor de imágenes](/image/editor), puedes hacerlo todo y descargar una sola vez, sin volver a guardar el archivo a mitad de camino.' },
      ],
    },
    {
      titulo: 'PNG o JPG a la hora de guardar',
      blocos: [
        { p: 'El formato de salida decide si habrá una pérdida más o no:' },
        {
          lista: [
            'JPG sirve para fotos. Se abre en prácticamente cualquier programa y genera archivos pequeños, pero descarta información. En el editor, el control de Calidad empieza en 90%, un valor en el que la pérdida suele ser difícil de notar. JPG no guarda transparencia: las áreas transparentes se rellenan con el color de fondo que elijas.',
            'PNG no pierde nada y guarda transparencia. Es la opción para capturas de pantalla, logotipos, imágenes con texto y cualquier cosa con fondo transparente. En fotos, sin embargo, el archivo pesa bastante más que un JPG.',
            'WebP y AVIF también aparecen en la ventana de descarga. Generan archivos más pequeños que JPG con el mismo aspecto y guardan transparencia, pero algunos programas y formularios más antiguos no los aceptan.',
          ],
        },
        { p: 'Una regla práctica: para una foto que va a una red social o a un mensaje, JPG con calidad entre 80% y 90%; para una imagen con texto, líneas finas o transparencia, PNG. Si vas a volver a editar el archivo después, guarda también una copia en PNG para no acumular pérdidas.' },
        { p: 'Si el archivo final sigue pesando demasiado para un formulario o un sitio web, pásalo por [Comprimir imagen](/image/compress). Te permite elegir el nivel (Ligera, Equilibrada, Fuerte o Manual), cambiar el formato y limitar el lado mayor de la imagen. Si la imagen ya estaba optimizada y quedaría más pesada, te devuelve la original. Para comparar formatos con más calma, consulta [PNG, JPG o WebP](/guides/png-vs-jpg-vs-webp).' },
        { ferramenta: 'imagem/comprimir', texto: 'Para reducir el peso del archivo final sin rehacer el recorte.' },
      ],
    },
  ],
}
