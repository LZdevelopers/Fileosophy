/**
 * Documentação em espanhol. Mesmas seções, na mesma ordem e com os mesmos ids
 * de pt.jsx (os links /docs#… valem nas três línguas).
 * As seções das ferramentas (do catálogo) entram antes do último grupo.
 */
import { PAGINAS, ferramentas } from '../../ferramentas/catalogo'
import { Link } from '../../nucleo/roteador'
import { produto, textos as rotulos } from '../../textos'
import { LinkFerramenta, Tabela, Tecla } from './comum'

export default function secoes() {
  return [
    {
      grupo: 'Primeros pasos',
      id: 'visao-geral',
      titulo: 'Visión general',
      conteudo: (
        <>
          <p>
            {produto.nome} reúne herramientas para todo lo que haces con archivos: convertir, comprimir, cortar, unir, editar y organizar videos, audios, imágenes, PDF,
            documentos y archivos comprimidos. Son {ferramentas.length} herramientas, todas gratis.
          </p>
          <p>
            Hay dos tipos. Los <strong>editores</strong> (video, audio, imagen, PDF y documentos) ocupan toda la pantalla y hacen muchas cosas en un solo lugar. Varias de sus
            funciones también tienen su propia página, como Recortar imagen, Cortar video o Unir PDF: abren el editor ya en la herramienta correcta. Las demás herramientas
            hacen una tarea específica y directa, como descargar un video, comprimir un PDF o crear un código QR. <LinkFerramenta slug="converter">Convertir archivos</LinkFerramenta>{' '}
            transforma casi cualquier formato en otro.
          </p>
        </>
      ),
    },
    {
      grupo: 'Primeros pasos',
      id: 'privacidade',
      titulo: 'Dónde se procesan los archivos',
      palavras: 'privacidad servidor subir enviar seguro',
      conteudo: (
        <>
          <p>
            Casi todo se ejecuta <strong>en tu navegador</strong>, con WebAssembly y la aceleración de video del propio dispositivo. El archivo se lee, se transforma y se descarga
            sin salir de tu computadora o celular: no se sube a ningún servidor.
          </p>
          <p>Las excepciones lo avisan en la propia página, con la etiqueta “{rotulos.noServidor}”:</p>
          <ul>
            <li>
              <LinkFerramenta slug="video/baixar" /> y <LinkFerramenta slug="audio/baixar" />: el enlace pasa por nuestro servidor para buscar el video en la plataforma. No se guarda nada.
            </li>
            <li>Conversión de documentos en un navegador que no puede ejecutar LibreOffice, cuando el servicio está disponible: el archivo va al servidor, se convierte y se borra enseguida.</li>
          </ul>
          <p>
            Los documentos (DOCX, ODT, RTF, XLSX, PPTX…) se abren, se editan y se convierten con <strong>LibreOffice, que se ejecuta dentro del navegador</strong>. De internet solo
            viene el programa (de ZetaOffice, unos 50 MB la primera vez); tu archivo no sale del dispositivo.
          </p>
        </>
      ),
    },
    {
      grupo: 'Primeros pasos',
      id: 'gratis',
      titulo: 'Gratis y sin cuenta',
      palavras: 'precio pago suscripción registro anuncio anuncios marca de agua',
      conteudo: (
        <p>
          No hay cuenta, registro{produto.semAnuncios ? ', plan de pago ni anuncios' : ' ni plan de pago'}. El resultado sale sin marca de agua y sin límites artificiales: los únicos límites son los de tu dispositivo (consulta{' '}
          <a href="#limites" className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">Límites</a>).
        </p>
      ),
    },
    {
      grupo: 'Primeros pasos',
      id: 'navegadores',
      titulo: 'Navegadores y dispositivos',
      palavras: 'chrome edge firefox safari celular lento',
      conteudo: (
        <>
          <p>
            Funciona en cualquier navegador actual. Para video, <strong>Chrome</strong> y <strong>Edge</strong> son los más rápidos, porque usan la aceleración de video del
            dispositivo. Firefox y Safari funcionan, pero las conversiones de video pueden tardar más.
          </p>
          <p>En el celular todo funciona, pero los archivos grandes dependen de la memoria del dispositivo: si se traba, cierra otras pestañas y vuelve a intentarlo.</p>
        </>
      ),
    },
    {
      grupo: 'Uso del sitio',
      id: 'buscar',
      titulo: 'Encontrar una herramienta',
      palavras: 'búsqueda buscar menú atajo ctrl k',
      conteudo: (
        <>
          <p>
            Usa la búsqueda en la parte de arriba de la página (o <Tecla>Ctrl</Tecla> + <Tecla>K</Tecla>, <Tecla>⌘</Tecla> + <Tecla>K</Tecla> en Mac) y escribe lo que quieres hacer: “unir pdf”,
            “mp4 a mp3”, “quitar fondo”. Los menús de arriba muestran las herramientas de cada tipo de archivo, con el editor primero; la página{' '}
            <Link para={PAGINAS.ferramentas} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
              Todas las herramientas
            </Link>{' '}
            lo muestra todo, con filtro.
          </p>
        </>
      ),
    },
    {
      grupo: 'Uso del sitio',
      id: 'salvo',
      titulo: 'Tu trabajo queda guardado',
      palavras: 'guardar recuperar cerré perdí borrador empezar de cero',
      conteudo: (
        <>
          <p>
            Todo lo que estás haciendo en una herramienta queda guardado en el navegador: los archivos elegidos, las opciones, los textos escritos, el resultado ya procesado y los nombres
            que cambiaste. Si cierras la pestaña sin querer, solo abre la misma herramienta otra vez — aparece “Recuperamos lo que estabas haciendo”.
          </p>
          <ul>
            <li>“Empezar de cero”, en ese aviso, borra lo que estaba guardado de esa herramienta.</li>
            <li>Queda solo en este navegador y en este dispositivo: nada va a internet. En una ventana de incógnito, desaparece al cerrarla.</li>
            <li>
              En los editores (video, audio, imagen y PDF) cada edición es un proyecto en <em>Mis proyectos</em>: la primera pantalla del editor los muestra todos, y abrir uno te lleva
              de vuelta a él tal como estaba (sin ese aviso).
            </li>
          </ul>
        </>
      ),
    },
    {
      grupo: 'Uso del sitio',
      id: 'baixar',
      titulo: 'Renombrar y descargar',
      palavras: 'nombre del archivo renombrar descarga descargar zip formato calidad',
      conteudo: (
        <>
          <p>
            Haz clic en el nombre de cualquier archivo listo (o en el nombre del proyecto, arriba en los editores) para cambiar el nombre antes de descargar; la extensión queda igual. Con varios
            archivos, “Descargar todo (.zip)” los junta todos — y el nombre del ZIP también se puede cambiar.
          </p>
          <p>
            En los editores, el botón “Descargar” abre una ventana con el nombre y las opciones del archivo final (formato, calidad, tamaño estimado, páginas, contraseña…). Así decides
            todo al momento de guardar.
          </p>
        </>
      ),
    },
    {
      grupo: 'Uso del sitio',
      id: 'tema',
      titulo: 'Tema claro y oscuro',
      conteudo: <p>El botón de sol/luna de arriba cambia el tema. La elección queda guardada en este navegador. El tema oscuro es el predeterminado.</p>,
    },
    {
      grupo: 'Editores',
      id: 'meus-projetos',
      titulo: 'Mis proyectos',
      palavras: 'proyectos guardar abrir renombrar compartir enviar archivo fileosophy duplicar eliminar lista ediciones',
      conteudo: (
        <>
          <p>
            Los editores de video, audio, imagen y PDF abren en <em>Mis proyectos</em>: cada edición queda guardada como un proyecto, con una vista previa, el nombre y cuándo se
            editó. El último que tocaste aparece primero. La tarjeta <em>Nuevo proyecto</em> empieza otra edición desde cero.
          </p>
          <ul>
            <li>Haz clic en el proyecto para seguir donde lo dejaste. En el editor, <em>Guardar y salir</em> (o el botón Atrás del navegador) te lleva de vuelta a la lista, con todo guardado.</li>
            <li>
              Los tres puntitos de la tarjeta tienen Renombrar (también puedes hacer clic en el nombre, arriba en el editor), Compartir, Duplicar (una copia para probar otra idea) y
              Eliminar, con confirmación.
            </li>
            <li>
              <em>Compartir</em> genera un archivo <code>.fileosophy</code> con el proyecto completo (archivos y ediciones). En el celular, <em>Enviar</em> abre el menú del dispositivo
              (WhatsApp, correo…); en la computadora, descárgalo y envíalo como quieras. Quien lo recibe hace clic en <em>Abrir proyecto recibido</em> (o arrastra el archivo a la lista) en el
              mismo editor y sigue editando una copia. El archivo no pasa por ningún servidor. Los archivos <code>.hipotetic</code>, del nombre antiguo del sitio, también se abren.
            </li>
            <li>El nombre empieza siendo el del primer archivo abierto. Un proyecto creado y dejado sin archivo desaparece de la lista.</li>
            <li>El deshacer también queda guardado: al reabrir el proyecto, Ctrl+Z sigue deshaciendo las últimas acciones (hasta 60), y Ctrl+Y rehace.</li>
            <li>Todo queda en este navegador y en este dispositivo, como el resto del sitio.</li>
          </ul>
        </>
      ),
    },
    {
      grupo: 'Editores',
      id: 'editor-video',
      titulo: 'Editor de video',
      palavras: 'línea de tiempo clips cortar texto música transición',
      conteudo: (
        <>
          <p>
            Línea de tiempo con videos, imágenes y GIF: cortar, dividir, velocidad, transiciones, filtros, encuadre (rellenar, zoom, fondo desenfocado), relación de aspecto
            (9:16, 1:1…), capas de texto e imagen, desenfoque y pista de audio. La vista previa es en vivo. <LinkFerramenta slug="video/editor">Abrir el editor de video</LinkFerramenta>.
          </p>
          <Tabela
            cabecalho={['Tecla', 'Qué hace']}
            linhas={[
              [<Tecla key="a">Espacio</Tecla>, 'Reproducir o pausar'],
              [<Tecla key="a">S</Tecla>, 'Dividir en el cursor'],
              [<><Tecla>Q</Tecla> / <Tecla>W</Tecla></>, 'Cortar antes / después del cursor'],
              [<><Tecla>,</Tecla> / <Tecla>.</Tecla></>, 'Retroceder / avanzar un fotograma'],
              [<><Tecla>←</Tecla> / <Tecla>→</Tecla></>, '1 segundo (con Shift, 5 segundos)'],
              [<><Tecla>Home</Tecla> / <Tecla>End</Tecla></>, 'Inicio / fin'],
              [<Tecla key="a">F</Tecla>, 'Pantalla completa'],
              [<Tecla key="a">Delete</Tecla>, 'Borrar lo seleccionado'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>C</Tecla> / <Tecla>V</Tecla> / <Tecla>D</Tecla></>, 'Copiar, pegar, duplicar'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Deshacer (con Shift, rehacer)'],
              [<Tecla key="a">Esc</Tecla>, 'Quitar la selección'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Editores',
      id: 'editor-audio',
      titulo: 'Editor de audio',
      palavras: 'cortar fade fundido volumen silencio velocidad mp3',
      conteudo: (
        <>
          <p>
            Cortar con fundido, volumen (ajustar o normalizar), quitar silencios y cambiar la velocidad (con o sin cambiar el tono). Varios archivos entran en secuencia. Todo suena
            al instante en el reproductor. <LinkFerramenta slug="audio/editor">Abrir el editor de audio</LinkFerramenta>.
          </p>
          <Tabela
            cabecalho={['Tecla', 'Qué hace']}
            linhas={[
              [<Tecla key="a">Espacio</Tecla>, 'Reproducir o pausar'],
              [<><Tecla>I</Tecla> / <Tecla>O</Tecla></>, 'Marcar inicio / fin del tramo en el cursor'],
              [<><Tecla>←</Tecla> / <Tecla>→</Tecla></>, '1 segundo (con Shift, 5 segundos)'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Deshacer (con Shift, rehacer)'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Editores',
      id: 'editor-imagem',
      titulo: 'Editor de imágenes',
      palavras: 'composición montaje lienzo en blanco separar en capas cine teal naranja vintage retro blanco y negro tonos divididos sombras luces intensidad claridad desvanecer pintura al óleo tilt-shift miniatura fuga de luz desenfoque de movimiento efectos lápiz semitono pixel art glitch vhs duotono neón desenfocar fondo modo retrato censurar censura pixelar franja vidrio esmerilado recortar girar enderezar redimensionar estirar filtros colores quitar fondo máscara varita chroma key cuentagotas borrar objeto selección inteligente pincel borrador formas flecha estrella texto capas perspectiva distorsionar inclinar bloquear pegar fusión zoom',
      conteudo: (
        <>
          <p>
            Una imagen a la vez, ocupando la ventana, con capas encima. Todo queda guardado en el navegador con cada cambio — incluso la herramienta abierta, el recorte aún
            no aplicado y la selección de borrar objeto: saliste y volviste, está igual. Casi todo se aplica al instante — en la pantalla, en las otras herramientas y en el archivo
            descargado — y cada acción se deshace con Ctrl+Z. Para editar otra imagen, usa <em>Guardar y salir</em> y crea un proyecto nuevo. Recortar y enderezar muestran la vista previa y solo se aplican con <em>Aplicar</em> o Enter (Esc cancela). Girar, recortar y cambiar
            el tamaño se acumulan sin perder calidad (la foto se remuestrea una sola vez). El formato, la calidad y el tamaño estimado del archivo aparecen al descargar. <LinkFerramenta slug="imagem/editor">Abrir el editor de imágenes</LinkFerramenta>.
          </p>
          <p>
            Las herramientas están a la izquierda, en grupos: <em>Foto</em> (Filtros, Efectos, Recortar, Girar, Tamaño), <em>Retoque</em> (Quitar fondo, Desenfocar fondo, Borrar objeto),
            <em> Crear</em> (Texto, Formas, Dibujar) y <em>Capas</em>. A la derecha, las opciones de la herramienta elegida, separadas en botones de tema: solo se ve un tema
            a la vez (por ejemplo, en el texto: Texto, Contorno, Caja, Posición y Apariencia) y el editor recuerda el último abierto. La acción principal (Aplicar, Borrar la
            selección, Volver a la foto original) queda fija abajo del panel.
          </p>
          <ul>
            <li>
              <strong>Filtros</strong> (temas Predefinidos y Personalizado): más de 40 filtros en grupos — Clásicos, Cine (Teal &amp; Naranja, Blockbuster, Noche azul,
              Matte, Bleach bypass), Vintage (años 70, Polaroid, Cross process, años 80), B/N (Noir, Selenio, Plata, Alto contraste), Fríos, Cálidos, Dramáticos y
              Suaves — cada uno con la vista previa en tu propia foto e intensidad ajustable. <em>Personalizado</em> tiene los ajustes manuales en Luz (exposición, brillo, contraste,
              sombras, luces, desvanecer), Color (temperatura, tinte verde/magenta, saturación, intensidad, matiz, B/N, sepia, negativo), Tonos (un color en las sombras y otro
              en las luces, como en el cine) y Detalle (nitidez, claridad, desenfoque, viñeta); doble clic en un control lo vuelve a cero. Los ajustes quedan guardados: puedes
              probar los otros filtros y volver a ellos. Con un filtro predefinido elegido, <em>Personalizado</em> empieza con sus valores (solo en este proyecto); <em>Restablecer</em>
              vuelve al filtro como era. Con una <em>capa de imagen seleccionada</em>, Filtros y Efectos se aplican solo a ella (el panel lo avisa; <em>Usar en la foto</em> vuelve a la foto).
            </li>
            <li>
              <strong>Efectos</strong>: combina hasta cuatro, encima del filtro (se aplican en el orden en que se activaron), cada uno con su intensidad y la vista previa en tu foto:
              <em> Artísticos</em> (dibujo a lápiz, semitono, pixel art, póster, relieve, pintura al óleo), <em>Retro</em> (grano de película, VHS, glitch, aberración cromática),
              <em> Luz y color</em> (brillo suave, duotono, neón, fuga de luz) y <em>Lente</em> (desenfoque de movimiento, miniatura/tilt-shift). Se aplican en la pantalla y en el archivo descargado.
            </li>
            <li>
              <strong>Recortar</strong> empieza con la imagen completa; arrastra las asas o elige una proporción y haz clic en <em>Aplicar</em> (o Enter) — salir
              de la herramienta sin aplicar descarta el recorte. Con <em>Ajustar al objeto</em>, haz clic en un objeto y la IA ajusta el recuadro a su alrededor. <strong>Girar</strong>: 90°, voltear y <strong>enderezar</strong> — dibuja una línea sobre algo que debería
              estar recto, o usa el ángulo; la vista previa gira al instante, con la cuadrícula y el área que queda (recortar los bordes o expandir el lienzo), y se aplica con <em>Aplicar</em>.
              <strong> Tamaño</strong>: escribe el ancho o el alto (se aplica cuando dejas de escribir), usa los porcentajes, <em>Original</em> o arrastra las asas de la
              imagen (se ajustan al tamaño actual y al original); los tamaños de redes sociales recortan lo que sobra, sin estirar.
            </li>
            <li>
              <strong>Quitar fondo</strong>, en cinco temas: Quitar, Retocar, Quitar color, Borde y Nuevo fondo. El botón <em>Quitar fondo</em> usa IA (modelo
              BiRefNet, en tu dispositivo; la primera vez descarga 190 MB, que quedan guardados). La <em>varita mágica</em> resta o suma con un clic el área de color parecido
              (tolerancia y contiguo), y los pinceles <em>Ocultar</em> y <em>Revelar</em> se encargan de los detalles; Ctrl+Z deshace el último retoque. Lo que sale de la máscara desaparece de la pantalla;
              solo con Revelar activo aparece tenue, para que veas dónde pintar. Todo se aplica al instante — puedes descargar directamente, salir y volver para cambiarlo de nuevo; <em>Volver a la foto original</em> lo deshace todo. Para fondos de un solo color (pantalla verde, blanco, negro), el <em>chroma key</em> quita el color elegido (cuentagotas en la imagen) con intensidad y suavidad. Refina el borde (contraer/expandir, difuminado, umbral de opacidad) y elige el fondo: transparente, color sólido, desenfoque u otra imagen.
              <em> Separar en capas</em>: la persona (o el objeto) y el fondo nuevo se vuelven capas independientes — mueve a la persona sin tocar el fondo, acerca, aleja o
              reubica el fondo, gira y cambia el tamaño de cada uno, con filtros y efectos propios. La foto original queda guardada (oculta) y todo se deshace con Ctrl+Z.
            </li>
            <li>
              <strong>Desenfocar fondo</strong>: un clic y la IA encuentra a la persona (o el objeto principal) y desenfoca el resto, como el modo retrato del celular; ajusta cuánto
              desenfocar. Para corregir lo que hizo la IA, <em>Retocar</em> tiene la varita y los pinceles <em>Desenfocar</em> y <em>Nítido</em>, y <em>Borde</em> refina la transición
              (difuminado, contraer/expandir, umbral). Es la misma máscara de Quitar fondo; <em>Quitar el desenfoque</em> vuelve a la foto.
            </li>
            <li>
              <strong>Censurar</strong> (en Dibujar, tema Censurar): oculta una cara, una placa o un nombre. <em>Caja</em>: arrastra en la imagen (rectángulo, redondeado o elipse) — después puedes
              moverla, cambiar el tamaño y girarla. <em>Pincel</em>: pinta lo que quieres ocultar (el borrador lo quita). Estilos: <em>Pixelado</em>, <em>Desenfoque</em>, <em>Franja</em>
              (color sólido) y <em>Vidrio esmerilado</em>, con intensidad. Cada censura es una capa (aparece en Capas) y entra en el Ctrl+Z.
            </li>
            <li>
              <strong>Borrar objeto</strong>: encierra (o pinta) lo que quieres quitar y haz clic en Borrar; el relleno según el contenido (inpainting) reconstruye lo que estaría detrás.
              Con la <em>Selección inteligente (IA)</em> activada (viene activada; puedes desactivarla), la IA ajusta la selección al contorno exacto del objeto, tanto al encerrar como
              al pintar (Segment Anything, en tu dispositivo; ~14 MB la primera vez). Mientras detecta, aparece el aviso y el botón Borrar espera; puedes cancelar,
              y entonces se usa la selección como la dibujaste. Para completar la selección de la IA a mano, usa el tema <em>Completar a mano</em>: <em>Agregar</em> y <em>Quitar</em> (pincel sin IA).
              Cada paso se deshace con Ctrl+Z: los trazos, Limpiar y el propio borrado (que trae la selección de vuelta). El relleno descarga 35 MB la primera vez.
            </li>
            <li>
              <strong>Formas</strong>: rectángulo, redondeado, elipse, triángulo, rombo, polígono, estrella, corazón, globo de diálogo, línea, flecha y flecha doble — arrastra en la
              imagen y la forma nace seleccionada (muévela, cambia el tamaño, gírala, cambia el color y el estilo después). Con la herramienta Formas abierta, arrastrar encima de otra
              capa dibuja una forma nueva (no toma la de abajo); un clic sin arrastrar selecciona la capa. Rellena, contorno o ambas, con línea discontinua; Shift la hace regular
              o fija la línea en 45°. <strong>Dibujar</strong>: pincel (con dureza), lápiz, resaltador, aerógrafo y caligrafía en una <em>capa de dibujo</em>, con <em>Tomar el color de la imagen</em> (cuentagotas: un círculo alrededor del mouse muestra el color y su código antes del clic); el
              <strong> borrador</strong> borra solo el dibujo, nunca la foto.
            </li>
            <li>
              <strong>Texto</strong>: haz clic en la imagen (o en “Agregar texto”). Las mismas opciones del editor de video: fuente, tamaño, color, negrita, cursiva, mayúsculas,
              alineación, espaciado, contorno, sombra y caja de fondo; arrastra para mover, las asas cambian el tamaño y giran. La caja acompaña al texto: si escribes
              más, crece y nunca queda más chica que la letra.
            </li>
            <li>
              <strong>Capas</strong>: la herramienta Capas muestra la lista (con desplazamiento propio) y, abajo, las opciones de la capa elegida. Cada fila tiene la miniatura,
              el nombre (doble clic para renombrar) y el tipo, con el ojo (mostrar/ocultar) y el candado (bloquear: no se selecciona ni se arrastra en la imagen) siempre a la vista; arrastra la
              fila para cambiar el orden. <em>Agregar</em> crea imagen, texto, dibujo o forma. Arriba de las opciones de la capa están duplicar, traer al frente, enviar
              atrás y eliminar; los temas dependen del tipo (texto: Texto, Contorno, Caja, Posición, Apariencia; imagen: Tamaño, Color, Fondo, Posición, Apariencia).
              En cualquier herramienta, haz clic en una capa en la imagen para moverla, cambiar el tamaño o girarla; el lápiz de la barrita debajo de ella abre las opciones.
              La imagen de fondo también se puede ocultar o bloquear, o convertir en una capa común (<em>Convertir la foto en capa</em>: mover, girar, acercar y
              alejar la propia foto en un montaje). Lo que pasa del borde del cuadro aparece atenuado en la pantalla (no va al archivo). Para armar desde cero, la pantalla inicial
              ofrece un <em>lienzo en blanco</em> (cuadrado, retrato 4:5, historia, horizontal; fondo blanco o transparente). <strong>Distorsionar / perspectiva</strong> (imagen, texto y
              forma): un punto en cada esquina para inclinar la capa y encajar un logo en una camiseta, pared o pantalla (en el modo Perspectiva, la esquina vecina se mueve junto;
              Shift alterna). Haz clic en Listo, fuera de la capa o Esc para volver a la selección normal, que sigue moviendo, redimensionando y girando la capa distorsionada. En las
              imágenes: ajustar/cubrir/tamaño original, recorte, corrección de color, <em>quitar fondo</em> (quita el fondo de la capa; el original queda guardado), chroma key
              con cuentagotas y esquinas redondeadas. Pega (Ctrl+V) o arrastra una imagen al editor y se vuelve una capa. Hacer clic al lado de la imagen quita la selección.
            </li>
            <li>
              <strong>Zoom</strong> hasta 3200% (se ven los píxeles): rueda del mouse o pellizco en el punto del cursor, o el selector de zoom. Para moverte: arrastra con el botón izquierdo en las
              herramientas que no dibujan o alrededor de la imagen; en las que dibujan, activa la mano (botón de la mano o H), mantén presionado Espacio o usa el botón del medio.
            </li>
          </ul>
          <Tabela
            cabecalho={['Tecla', 'Qué hace']}
            linhas={[
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Deshacer (con Shift, rehacer)'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>+</Tecla> / <Tecla>−</Tecla></>, 'Zoom'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>0</Tecla> / <Tecla>1</Tecla></>, 'Ajustar a la pantalla / 100%'],
              [<Tecla key="h">H</Tecla>, 'Activar/desactivar la mano'],
              [<Tecla key="esp">Espacio</Tecla>, 'Mano mientras se mantiene presionada'],
              [<Tecla key="a">Enter</Tecla>, 'Aplicar el recorte, el enderezado o el tamaño escrito (Esc cancela)'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>V</Tecla></>, 'Pegar una imagen como capa'],
              [<Tecla key="d">Delete</Tecla>, 'Eliminar la capa seleccionada'],
              [<Tecla key="s">Flechas</Tecla>, 'Mover la capa (con Shift, 10 px)'],
              [<Tecla key="e">Esc</Tecla>, 'Quitar la selección (o cancelar el cuentagotas)'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Editores',
      id: 'editor-favicon',
      titulo: 'Editor de favicon',
      palavras: 'favicon ícono del sitio icono ico png svg apple touch android manifest pwa pestaña navegador favoritos logo letra monograma degradado',
      conteudo: (
        <>
          <p>
            El generador de favicon es el editor de imágenes en un cuadrado de 512 px, con las herramientas de ícono y una <em>vista previa en vivo</em> debajo del lienzo. Cada favicon es un
            proyecto en Mis proyectos. La forma principal es subir tu logo; si no tienes logo, puedes empezar desde cero con letras, íconos y formas.{' '}
            <LinkFerramenta slug="imagem/favicon">Abrir el editor de favicon</LinkFerramenta>.
          </p>
          <ul>
            <li>
              <strong>Logo</strong>: el logo subido se abre en esta herramienta, que te dice cómo es su fondo. <em>Quitar el fondo</em> borra un fondo de un solo color (blanco,
              negro u otro) con un clic, sin IA: solo desaparece el color que toca el borde, así que los blancos de dentro del logo se quedan (o también salen, con la opción de los
              huecos); la tolerancia lo rehace al instante. Para fotos y fondos con degradado está <em>Quitar fondo con IA</em>. Después de quitar el fondo, los sobrantes
              transparentes se recortan sin que el logo se mueva, y <em>Volver al original</em> lo deshace. En <em>Encaje</em>, el logo completo queda centrado y del mayor
              tamaño que cabe con el margen elegido. <em>Cambiar el logo</em> pone otro en su lugar.
            </li>
            <li>
              <strong>Fondo</strong>: transparente, color o degradado (con degradados predefinidos y la dirección), en cuadrado, redondeado o círculo, con borde opcional. El fondo es
              una capa que siempre queda abajo.
            </li>
            <li>
              <strong>Biblioteca</strong>: más de 100 íconos en categorías (con color, grosor del trazo y relleno/contorno; el ícono seleccionado cambia al instante),
              <em> Letras</em> (una letra, monograma o sigla de hasta 4, en seis estilos, ya centrada en el ícono), símbolos y emojis (entran como texto) y paletas de
              colores — hacer clic en un color pinta la capa seleccionada o, sin selección, el fondo.
            </li>
            <li>
              Del editor de imágenes quedan solo las herramientas que sirven para un ícono: <strong>Texto</strong> (fuente, grosor, alineación, contorno y sombra; la caja abraza
              el texto y el centro no se mueve al escribir más, y un texto largo se achica solo para caber en el ícono, volviendo a su tamaño al borrar),
              <strong> Formas</strong> (con relleno degradado; arrastrar encima del fondo o de otra forma dibuja una nueva, un clic selecciona),
              <strong> Dibujar</strong> (pinceles de varios tamaños, opacidad, color y borrador) y Capas (mover, girar, cambiar el tamaño con las asas, orden, ocultar,
              bloquear, duplicar, opacidad). En <em>Apariencia</em>, cualquier capa puede tener <em>sombra</em> (color, opacidad, desenfoque y desplazamiento). Ctrl+Z deshace y
              rehace todo.
            </li>
            <li>
              <strong>Vista previa en vivo</strong>: cambia con cada trazo, color o capa. <em>Navegador</em> (pestañas, barra de direcciones y favoritos, tema claro u oscuro),
              <em> Búsqueda y accesos directos</em> (resultado de búsqueda y accesos directos de la nueva pestaña), <em>Celular</em> (pantalla de inicio del iPhone o de Android) y <em>Tamaños</em> (16 a
              128 px en tamaño real, sobre fondo claro y oscuro, y el 16 y el 32 ampliados píxel por píxel, para ver lo que desaparece en los tamaños pequeños, y si el ícono se ve bien en pestañas claras y oscuras). Los íconos de la vista previa
              son los mismos de los archivos.
            </li>
            <li>
              <strong>Exportar</strong> (el botón de arriba abre una ventana donde eliges qué generar): favicon.ico (16, 32 y 48 px), PNG en 16, 32, 48, 64, 128, 180, 192 y 512 px y en
              tamaños personalizados, apple-touch-icon (180 px, con fondo), íconos de Android (192, 512 y el adaptable), site.webmanifest con el nombre del sitio y el color del tema,
              favicon.svg cuando el diseño es todo vectorial (solo formas e íconos) y el archivo favicon-head.html con las etiquetas para el &lt;head&gt;. Descárgalos uno por uno o todos en un ZIP.
            </li>
          </ul>
        </>
      ),
    },
    {
      grupo: 'Editores',
      id: 'editor-pdf',
      titulo: 'Editor de PDF',
      palavras: 'unir juntar dividir extraer organizar firmar numerar marca de agua contraseña',
      conteudo: (
        <>
          <p>Abre uno o varios PDF y haz todo en una sola pantalla:</p>
          <ul>
            <li>
              <strong>Páginas</strong> (a la izquierda): arrastra para reordenar, gira, duplica, elimina, une otros PDF, agrega páginas en blanco y selecciona (Ctrl+clic) las que
              quieres extraer.
            </li>
            <li>
              <strong>Anotar</strong>: texto, firma (dibujada, escrita o de una foto), imagen, resaltado, nota y rectángulo.
            </li>
            <li>
              <strong>Números y marca</strong>: número en cada página (posición y formato, como “Página 1 de 3”) y marca de agua, con vista previa.
            </li>
            <li>
              <strong>Documento</strong>: título, autor, asunto y palabras clave.
            </li>
            <li>
              <strong>Descargar</strong>: todas las páginas, solo las seleccionadas o las que escribas (“3, 1-2”, en el orden escrito); un PDF, uno por página o cada N páginas;
              reducir el tamaño; contraseña para abrir.
            </li>
          </ul>
          <Tabela
            cabecalho={['Tecla', 'Qué hace']}
            linhas={[
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Deshacer (con Shift, rehacer)'],
              [<Tecla key="a">Delete</Tecla>, 'Borrar el elemento seleccionado'],
              [<Tecla key="a">Esc</Tecla>, 'Quitar la selección'],
            ]}
          />
          <p>
            <LinkFerramenta slug="pdf/editor">Abrir el editor de PDF</LinkFerramenta>.
          </p>
        </>
      ),
    },
    {
      grupo: 'Editores',
      id: 'editor-documentos',
      titulo: 'Editor de documentos',
      palavras: 'word docx odt rtf doc txt libreoffice editar texto tesis márgenes',
      conteudo: (
        <>
          <p>
            Abre un DOCX, ODT, RTF, DOC o TXT (o empieza un documento en blanco) y edita directamente en la página, como en un procesador de texto. Quien dibuja y edita el documento es el
            propio LibreOffice, que se ejecuta en el navegador: el diseño queda como en el LibreOffice instalado. La primera vez, el navegador descarga el programa (unos 50 MB).
          </p>
          <ul>
            <li>
              <strong>Texto</strong>: estilo del párrafo (títulos, cita), fuente, tamaño, negrita, cursiva, subrayado, tachado, superíndice, color y resaltado.
            </li>
            <li>
              <strong>Párrafo</strong>: alineación, listas con viñetas o numeradas, sangría e interlineado.
            </li>
            <li>
              <strong>Insertar</strong>: imagen (o arrastra una al documento), tabla, enlace y salto de página.
            </li>
            <li>
              <strong>Página</strong>: papel (A4, Carta, Oficio…), vertical u horizontal, márgenes (incluidos los de la ABNT) y número de página en el pie.
            </li>
            <li>
              <strong>Buscar</strong>: buscar y reemplazar, uno por uno o todo de una vez.
            </li>
            <li>
              <strong>Documento</strong>: páginas, palabras y caracteres; título, autor y asunto guardados en el archivo.
            </li>
            <li>
              <strong>Descargar</strong>: Word (DOCX), ODT, PDF, RTF, DOC, TXT o HTML.
            </li>
          </ul>
          <p>Poco después de cada cambio el documento se guarda en este navegador: vuelve al abrir el proyecto en Mis proyectos.</p>
          <Tabela
            cabecalho={['Tecla', 'Qué hace']}
            linhas={[
              [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Deshacer'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Y</Tecla></>, 'Rehacer'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>B</Tecla> / <Tecla>I</Tecla> / <Tecla>U</Tecla></>, 'Negrita, cursiva y subrayado'],
              [<><Tecla>Ctrl</Tecla> + <Tecla>Enter</Tecla></>, 'Salto de página'],
            ]}
          />
          <p>
            <LinkFerramenta slug="documentos/editor">Abrir el editor de documentos</LinkFerramenta>.
          </p>
        </>
      ),
    },
    // As ferramentas de cada categoria entram antes do último grupo (geradas do catálogo).
    {
      grupo: 'Ayuda',
      id: 'limites',
      titulo: 'Límites',
      palavras: 'tamaño máximo gb mb grande',
      conteudo: (
        <>
          <p>El límite es la memoria del dispositivo. Los valores de abajo son el máximo que acepta cada tipo:</p>
          <Tabela
            cabecalho={['Tipo', 'Hasta']}
            linhas={[
              ['Video', '2 GB'],
              ['Audio', '1 GB'],
              ['Imagen', '60 MB'],
              ['PDF', '300 MB'],
              ['Comprimidos (ZIP, 7Z, RAR…)', '1 GB'],
              ['Documentos (DOCX, ODT, XLSX, PPTX…)', '100 MB'],
              ['Documentos convertidos en el servidor', '4,4 MB'],
            ]}
          />
        </>
      ),
    },
    {
      grupo: 'Ayuda',
      id: 'problemas',
      titulo: 'Problemas comunes',
      palavras: 'error se trabó lento no funciona contraseña youtube',
      conteudo: (
        <ul>
          <li>
            <strong>Se trabó o se puso muy lento</strong>: los archivos grandes usan mucha memoria. Cierra otras pestañas, usa Chrome o Edge y vuelve a intentarlo.
          </li>
          <li>
            <strong>“Este PDF está protegido con contraseña”</strong>: quita la contraseña antes en <LinkFerramenta slug="pdf/senha" />.
          </li>
          <li>
            <strong>“No reconocemos este formato”</strong>: el archivo puede estar dañado o tener la extensión equivocada. <LinkFerramenta slug="utilitarios/identificar" /> muestra
            el tipo real.
          </li>
          <li>
            <strong>El video no se descarga</strong>: algunas plataformas bloquean las descargas de vez en cuando. Vuelve a intentarlo más tarde. En el descargador (video o{' '}
            <LinkFerramenta slug="audio/baixar">música</LinkFerramenta>), cada fila tiene un “Descargar” que guarda el archivo directamente en la carpeta de descargas, en cualquier
            navegador; HD y MP3 se arman antes en el navegador y se guardan solos al terminar (la barra muestra el progreso).
          </li>
          <li>
            <strong>Perdí lo que estaba haciendo</strong>: abre la misma herramienta en este navegador; en una ventana de incógnito, lo guardado no sobrevive al cerrarla.
          </li>
        </ul>
      ),
    },
    {
      grupo: 'Ayuda',
      id: 'sobre',
      titulo: 'Sobre el proyecto',
      conteudo: (
        <p>
          {produto.nome} es un proyecto de LZdev. Consulta también la{' '}
          <Link para={PAGINAS.privacidade} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
            Privacidad
          </Link>{' '}
          y los{' '}
          <Link para={PAGINAS.termos} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
            Términos de uso
          </Link>
          .
        </p>
      ),
    },
  ]
}
