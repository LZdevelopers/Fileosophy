export default {
  intro: [
    'La respuesta corta: JPG para fotos que tienen que abrirse en cualquier lugar, PNG para capturas de pantalla, logotipos e imágenes con transparencia, y WebP (o AVIF) cuando el archivo va a un sitio web o una aplicación y el peso importa. La elección depende de tres preguntas: ¿la imagen es una foto o un dibujo con áreas lisas y texto? ¿Necesita fondo transparente? ¿Quien va a abrir el archivo usa programas actuales?',
    'A continuación están las diferencias que importan en la práctica, una tabla para consulta rápida y lo que pasa con la calidad cuando conviertes de un formato a otro.',
  ],
  secoes: [
    {
      titulo: 'Con pérdida y sin pérdida',
      blocos: [
        { p: 'Todos los formatos de imagen comprimen los datos, pero de dos maneras distintas. La compresión sin pérdida guarda todos los píxeles exactamente como eran: abrir y volver a guardar no cambia nada. La compresión con pérdida descarta detalles que al ojo le cuesta percibir, a cambio de archivos mucho más pequeños. Cuanto más baja es la calidad elegida, más se descarta.' },
        { p: 'En fotos, la pérdida suele pasar desapercibida, porque la imagen ya tiene ruido, texturas y transiciones suaves. En capturas de pantalla, gráficos y textos, se nota enseguida: aparecen manchas y un ligero desenfoque alrededor de las letras y las líneas, porque es en los bordes nítidos donde la compresión con pérdida más falla.' },
        { dica: 'Convertir un JPG a PNG no recupera lo que el JPG ya descartó. El archivo pesa más, pero la imagen sigue con las mismas pérdidas. El PNG solo conserva lo que existe de ahí en adelante.' },
      ],
    },
    {
      titulo: 'Los cuatro formatos, uno por uno',
      blocos: [
        { h3: 'JPG (o JPEG)' },
        { p: 'El formato estándar de fotos desde hace décadas. Usa compresión con pérdida, genera archivos pequeños y se abre en prácticamente cualquier dispositivo, programa, correo o formulario. No tiene transparencia: si la imagen tenía fondo transparente, se convierte en un color sólido (normalmente blanco). Tampoco es bueno para texto y líneas finas, que quedan con manchas alrededor.' },
        { h3: 'PNG' },
        { p: 'Sin pérdida y con transparencia, incluso parcial (bordes suaves, sombras). Es el formato adecuado para capturas de pantalla, logotipos, íconos, ilustraciones con colores planos e imágenes que vas a volver a editar. Su punto débil es el peso en fotos: una foto en PNG puede pesar varias veces más que la misma foto en JPG, sin diferencia visible.' },
        { h3: 'WebP' },
        { p: 'Creado para la web, admite compresión con y sin pérdida, y transparencia en ambos modos. Con el mismo aspecto, suele generar archivos más pequeños que JPG y PNG. Los navegadores actuales muestran WebP sin problemas, pero algunos programas más antiguos, editores de imágenes y formularios de carga todavía no lo aceptan. Es común descargar una imagen de un sitio web y descubrir que vino en WebP.' },
        { h3: 'AVIF' },
        { p: 'Más reciente, también tiene transparencia y suele generar archivos aún más pequeños que WebP con el mismo aspecto, sobre todo en fotos. A cambio, codificar en AVIF tarda más, y el soporte fuera de los navegadores es menor: versiones antiguas de sistemas, visores de fotos y aplicaciones pueden no abrir el archivo.' },
      ],
    },
    {
      titulo: 'Comparación rápida',
      blocos: [
        {
          tabela: {
            colunas: ['Característica', 'JPG', 'PNG', 'WebP', 'AVIF'],
            linhas: [
              ['Compresión', 'Con pérdida', 'Sin pérdida', 'Con o sin pérdida', 'Con o sin pérdida'],
              ['Transparencia', 'No', 'Sí', 'Sí', 'Sí'],
              ['Peso en fotos', 'Pequeño', 'Grande', 'Menor que JPG', 'En general, el menor de los cuatro'],
              ['Texto y líneas finas', 'Malo', 'Bueno', 'Bueno (mejor con calidad alta)', 'Bueno (mejor con calidad alta)'],
              ['Compatibilidad', 'Universal', 'Universal', 'Navegadores actuales; algunos programas no lo abren', 'Navegadores actuales; menos programas lo abren'],
              ['Uso típico', 'Fotos para enviar, imprimir y adjuntar', 'Capturas, logotipos, imágenes con fondo transparente', 'Imágenes de sitios web y apps', 'Imágenes de sitios web cuando el peso importa'],
            ],
          },
        },
        { p: 'Los pesos de la tabla son tendencias, no reglas: el resultado depende de la imagen y de la calidad elegida. Una captura de pantalla con pocos colores puede pesar menos en PNG que en JPG; una foto llena de detalles guardada en WebP con calidad alta puede quedar cerca del JPG.' },
      ],
    },
    {
      titulo: 'Cuál usar en cada situación',
      blocos: [
        {
          lista: [
            'Foto para mandar por mensaje, correo o adjuntar en un formulario: JPG. Quien la recibe puede abrirla, y el archivo es liviano.',
            'Captura de pantalla, tabla, gráfico o imagen con texto: PNG. Las letras siguen nítidas.',
            'Logotipo o recorte de una persona con fondo transparente: PNG para tener compatibilidad; WebP si es para un sitio web y quieres un archivo más pequeño.',
            'Imágenes de un sitio web: WebP o AVIF, si la plataforma del sitio los acepta. Las páginas más livianas cargan más rápido, sobre todo en el celular.',
            'Imagen que todavía vas a editar: guarda una copia en PNG y genera el JPG o el WebP solo al final, para no acumular pérdidas en cada guardado.',
            'Impresión en una imprenta: sigue lo que pide la imprenta. Muchas aceptan JPG en calidad alta o PDF; pocas aceptan WebP o AVIF.',
          ],
        },
        { p: 'Si el objetivo es un fondo transparente, el formato por sí solo no lo resuelve: la imagen tiene que tener la transparencia. Para quitar el fondo de una foto, usa [Quitar fondo](/image/remove-background) y descárgala en PNG o WebP. En JPG, el área sin fondo se rellena con un color.' },
        { ferramenta: 'imagem/remover-fundo', texto: 'Quita el fondo con IA en el navegador y guarda en PNG o WebP con transparencia.' },
      ],
    },
    {
      titulo: 'Cómo convertir entre formatos',
      blocos: [
        { p: 'En el [convertidor](/convert), las imágenes en JPG, PNG, WebP, AVIF, GIF, BMP, SVG e ICO pueden convertirse a JPG, PNG, WebP, AVIF o PDF. El tipo de archivo se reconoce por el contenido, no solo por la extensión: una imagen que se llama .jpg pero en realidad es WebP se trata como WebP. Puedes convertir varios archivos a la vez, y la conversión ocurre en tu dispositivo.' },
        {
          passos: [
            'Suelta las imágenes en el convertidor o haz clic en Elegir archivos.',
            'En cada archivo, elige el formato de destino; con varios, usa Convertir todos a.',
            'Si quieres, ajusta la calidad en Ajustes de conversión (para JPG, WebP y AVIF).',
            'Haz clic en Convertir y descarga cada archivo o todos en un ZIP.',
          ],
        },
        { ferramenta: 'converter', texto: 'Convierte entre JPG, PNG, WebP y AVIF, y también de imagen a PDF.' },
        { p: 'Lo que pasa en cada conversión:' },
        {
          lista: [
            'De PNG, WebP o AVIF con transparencia a JPG: el fondo transparente se vuelve blanco.',
            'De cualquier formato a JPG, WebP o AVIF: la imagen pasa por compresión con pérdida en la calidad elegida. En estos tres formatos, las herramientas del sitio siempre guardan con pérdida, aunque el original fuera PNG.',
            'De JPG a PNG: no se pierde nada en la conversión, pero tampoco se recupera nada. Es útil cuando un programa exige PNG o cuando vas a editar la imagen varias veces.',
            'De WebP o AVIF a JPG o PNG: el camino más común para abrir una imagen descargada de la web en un programa que no reconoce esos formatos.',
          ],
        },
        { p: 'Si lo que quieres es reducir el peso, y no cambiar de formato por compatibilidad, [Comprimir imagen](/image/compress) suele ser más directo. Vuelve a comprimir JPG, WebP y AVIF con la calidad del nivel elegido, comprime PNG sin pérdida y también permite cambiar el formato y limitar el lado mayor de la imagen, que es lo que más reduce el peso de las fotos de celular. Acepta hasta 200 imágenes a la vez.' },
        { ferramenta: 'imagem/comprimir', texto: 'Para reducir el peso de varias imágenes a la vez, conservando o cambiando el formato.' },
        { p: 'Para guardar una imagen que estás editando, el [Editor de imágenes](/image/editor) ofrece PNG, JPG, WebP y AVIF al descargar, con el control de calidad y una estimación del peso del archivo en cada formato, lo que ayuda a comparar antes de decidir.' },
      ],
    },
  ],
}
