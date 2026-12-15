export default {
  intro: [
    'Cada plataforma tiene sus preferencias, y las cifras cambian con frecuencia: límites de duración y de tamaño que valían el año pasado ya no valen hoy. Lo que se mantiene estable es lo esencial: la proporción de la pantalla, el formato MP4 y el cuidado de no enviar un archivo más largo o más pesado de lo que acepta el destino.',
    'Esta guía explica esas decisiones y un camino de cuatro pasos para dejar el video listo: cortar lo que sobra, recortar y encuadrar, comprimir cuando hay un límite de tamaño y convertir cuando el formato no se acepta. Todo se puede hacer en el navegador, sin subir el video.',
  ],
  secoes: [
    {
      titulo: 'Proporción: la elección que cambia el encuadre',
      blocos: [
        { p: 'La proporción es la relación entre el ancho y el alto de la imagen. Es la que decide si el video ocupa toda la pantalla del celular o aparece con franjas alrededor. Las más usadas:' },
        {
          tabela: {
            colunas: ['Proporción', 'Ejemplo en píxeles', 'Dónde suele usarse'],
            linhas: [
              ['9:16 (vertical)', '1080 × 1920', 'Reels, TikTok, Shorts, historias y estados de WhatsApp'],
              ['4:5 (casi vertical)', '1080 × 1350', 'Feed de Instagram, ocupando más pantalla que el cuadrado'],
              ['1:1 (cuadrado)', '1080 × 1080', 'Feeds en general; funciona razonablemente en casi todos lados'],
              ['16:9 (horizontal)', '1920 × 1080', 'YouTube tradicional, TV y computadora'],
            ],
          },
        },
        { p: 'Las plataformas aceptan otras proporciones, pero entonces deciden ellas qué hacer: ponen franjas negras, desenfocan los bordes o recortan la imagen. Decidir el encuadre antes evita que una cara o un texto quede afuera.' },
        { p: 'En los formatos verticales, la aplicación dibuja botones, la descripción y el nombre de usuario encima del video, sobre todo en la parte de abajo y en el lado derecho. Mantén los textos, los logotipos y las caras lejos de esos bordes.' },
        { p: 'Sobre la resolución: 1080 píxeles en el lado menor es el estándar más común y funciona bien en todas estas plataformas. Subir el video en una resolución mayor no garantiza un mejor resultado, porque la plataforma lo vuelve a comprimir después de que lo subes.' },
      ],
    },
    {
      titulo: 'Duración, tamaño y formato',
      blocos: [
        { p: 'Los formatos de video corto tienen un tope de duración, y ese tope ya lo cambiaron varias veces las propias plataformas. Los estados de WhatsApp también tienen límite, y los videos largos pueden cortarse o rechazarse. Como estas cifras cambian, revísalas en la aplicación al momento de publicar, en lugar de confiar en un valor memorizado.' },
        { p: 'Con el tamaño del archivo, la lógica es parecida. Las redes sociales suelen aceptar archivos grandes y lo vuelven a comprimir todo de su lado. Los límites ajustados aparecen en mensajes, adjuntos de correo y formularios de carga, y es ahí donde la compresión marca la diferencia.' },
        { h3: 'Por qué MP4' },
        { p: 'Un MP4 con video en H.264 y sonido en AAC se abre en prácticamente cualquier celular, computadora y red social. Otros formatos dan más trabajo: el MOV del iPhone suele venir en HEVC (H.265), que algunos programas y computadoras no abren; MKV, AVI y WMV muchas veces se rechazan al subirlos; WebM funciona bien en la web, pero no siempre en las aplicaciones. Si tienes dudas, entrégalo en MP4.' },
        { p: 'La tasa de cuadros también influye. 30 cuadros por segundo es el estándar y sirve para la mayoría de los videos. 60 hace el movimiento más fluido, útil en juegos y deportes, pero aumenta el peso del archivo y el tiempo de exportación.' },
      ],
    },
    {
      titulo: 'Paso 1: cortar lo que sobra',
      blocos: [
        { p: 'Empieza por el corte. Un video más corto retiene mejor la atención, cabe con más holgura en los límites de duración y genera un archivo más pequeño en todos los pasos siguientes.' },
        { p: 'En [Cortar video](/video/trim), lleva el cursor de la línea de tiempo hasta el punto del corte y usa “Cortar antes” (Q) para quitar el inicio o “Cortar después” (W) para quitar el final. Para quitar un fragmento del medio, divide el clip con “Dividir” (S) al inicio y al final de ese fragmento, selecciona la parte y usa “Eliminar clip”. Para cortar en el segundo exacto, escribe los tiempos en “Del archivo, desde” y “Hasta”. Un fade in o fade out corto suaviza el inicio y el final.' },
        { ferramenta: 'video/cortar', texto: 'Para quitar el inicio, el final o fragmentos del medio del video.' },
      ],
    },
    {
      titulo: 'Paso 2: recortar y encuadrar',
      blocos: [
        { p: 'Aquí hay dos cosas distintas, y conviene no confundirlas. Recortar quita una parte de la imagen: bordes, franjas negras o un logotipo en una esquina. Cambiar el formato de la pantalla define la proporción del video final, por ejemplo para convertir un video horizontal en vertical.' },
        {
          lista: [
            'Para recortar: en [Recortar video](/video/crop), elige la proporción del recorte (Libre, 16:9, 9:16, 1:1, 4:5 o 4:3), ajusta el rectángulo sobre el video y haz clic en “Aplicar”. Sin “Aplicar”, el recorte se descarta.',
            'Para cambiar el formato de la pantalla: en Medios → Proyecto, elige 9:16, 16:9, 1:1, 4:5 u otro. Después, en Transformar → Posición, usa “Rellenar” para cubrir toda la pantalla o “Ajustar” con el fondo “Desenfocado” para mostrar el video completo.',
          ],
        },
        { p: 'Al llevar un video horizontal a 9:16 con “Rellenar”, solo queda visible alrededor de un tercio del ancho original. Arrastra el encuadre hacia lo que importa en la escena. Si la acción ocupa toda la pantalla, el fondo desenfocado suele ser la opción más segura.' },
        { p: 'Recortar siempre cuesta resolución, porque la parte que queda tiene menos píxeles que el cuadro completo. Exportar en una resolución mayor hace el archivo más pesado, pero no recupera detalle.' },
        { p: 'Las páginas de cortar y de recortar abren el mismo [Editor de video](/video/editor). Haz las dos cosas en el mismo proyecto y haz clic en “Exportar” una sola vez, eligiendo MP4. Para exportar, el navegador tiene que poder codificar video; si el tuyo no puede, el editor te avisa antes.' },
        { ferramenta: 'video/recortar', texto: 'Para quitar bordes y encuadrar el video en una proporción fija.' },
      ],
    },
    {
      titulo: 'Pasos 3 y 4: comprimir y convertir',
      blocos: [
        { h3: 'Comprimir cuando hay un límite de tamaño' },
        { p: 'En [Comprimir video](/video/compress), elige un nivel o el tamaño final. “Ligera” mantiene hasta 1080p con calidad alta, “Recomendada” llega hasta 720p y “Fuerte” llega hasta 480p, generando el archivo más pequeño. Con “Tamaño final”, escribes el límite en MB y la calidad se calcula según la duración del video; si es demasiado largo para caber, la página te avisa, y entonces hay que cortar más o aceptar un límite mayor. El resultado sale en MP4 con H.264 y, si queda más pesado que el original, se conserva el original.' },
        { p: 'Para las redes que vuelven a comprimir el video, comprimir mucho antes de subirlo suele empeorar el resultado: el video pierde calidad dos veces. Deja la compresión para cuando hay un límite real, como en un mensaje, un correo o un formulario.' },
        { ferramenta: 'video/comprimir', texto: 'Para que el video quepa en un límite de tamaño en MB.' },
        { h3: 'Convertir cuando el formato no se acepta' },
        { p: 'Si el video ya está bien, pero la plataforma o la aplicación rechaza el archivo, el [convertidor](/convert) convierte MOV, MKV, AVI, WMV, WebM y otros a MP4, dando preferencia a H.264. En los ajustes de conversión, “Calidad” va de Mínima a Máxima, y “Resolución” puede mantener la original o reducirla a 1080p, 720p, 480p o 360p. El video nunca se agranda: si ya es más pequeño, queda como está. Se aceptan videos de hasta unos 2 GB.' },
        { ferramenta: 'converter', texto: 'Para convertir MOV, MKV, AVI y otros a MP4.' },
        { dica: 'Cada nueva codificación cuesta un poco de calidad. Si exportaste desde el editor en MP4 y el archivo ya cabe en el límite, no hace falta convertirlo ni comprimirlo otra vez.' },
      ],
    },
    {
      titulo: 'Antes de publicar',
      blocos: [
        {
          lista: [
            '¿La proporción coincide con el lugar donde va a aparecer el video?',
            '¿Los textos y las caras están lejos de los bordes que cubre la aplicación?',
            '¿La duración está dentro del límite actual de la plataforma?',
            '¿El archivo es MP4 y cabe en el límite de tamaño del destino, si hay uno?',
            '¿Viste el archivo final, con sonido, de principio a fin?',
          ],
        },
        { p: 'Guarda también una copia del video en la mejor calidad que tengas. Si la plataforma cambia las reglas o necesitas publicarlo en otro lugar, conviene partir de esa copia, y no de una versión ya comprimida.' },
      ],
    },
  ],
}
