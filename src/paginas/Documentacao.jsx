import { useEffect, useMemo, useRef, useState } from 'react'
import { Icone } from '../componentes/Icone'
import { SeloCategoria } from '../componentes/ui'
import { PAGINAS, caminhoDa, categoriasComFerramentas, corDa, ferramentaPorSlug, ferramentas, ferramentasDaCategoria, normalizar } from '../ferramentas/catalogo'
import { Link } from '../nucleo/roteador'
import { produto, textos as rotulos } from '../textos'

/*
 * Documentação: como o site funciona e o que cada ferramenta faz. No jeito da
 * documentação do Global-Time: índice com busca à esquerda, o texto no meio e
 * "Nesta página" à direita (com a seção atual marcada).
 *
 * Âncoras das ferramentas: /documentacao#ferramenta-pdf-editor (as páginas
 * das ferramentas apontam para elas).
 */

export const ancoraDaFerramenta = (f) => `ferramenta-${f.slug.replace(/\//g, '-')}`

const Tecla = ({ children }) => <kbd className="rounded-md border border-borda-forte bg-superficie-2 px-1.5 py-px font-mono text-[0.75rem] text-tinta">{children}</kbd>

function Tabela({ cabecalho, linhas }) {
  return (
    <div className="rolagem-fina my-4 overflow-x-auto rounded-xl border border-borda">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-superficie-2 text-xs font-semibold tracking-wide text-fraca uppercase">
          <tr>
            {cabecalho.map((c) => (
              <th key={c} className="px-3 py-2">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">
          {linhas.map((l, i) => (
            <tr key={i}>
              {l.map((c, j) => (
                <td key={j} className="px-3 py-2 align-top text-texto">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const LinkFerramenta = ({ slug, children }) => {
  const f = ferramentaPorSlug(slug)
  if (!f) return children ?? null
  return (
    <Link para={caminhoDa(f)} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta">
      {children ?? f.nome}
    </Link>
  )
}

/* ─── Conteúdo ─────────────────────────────────────────────────────────── */

const SECOES = [
  {
    grupo: 'Começando',
    id: 'visao-geral',
    titulo: 'Visão geral',
    conteudo: (
      <>
        <p>
          O {produto.nome} reúne ferramentas para tudo o que você faz com arquivos: converter, comprimir, cortar, juntar, editar e organizar vídeos, áudios, imagens, PDFs,
          documentos e arquivos compactados. São {ferramentas.length} ferramentas, todas grátis.
        </p>
        <p>
          Há dois tipos. Os <strong>editores</strong> (vídeo, áudio, imagem, PDF e documentos) ocupam a tela inteira e fazem muita coisa num lugar só. Várias funções
          deles também têm página própria, como Recortar imagem, Cortar vídeo ou Unir PDFs: abrem o editor já na ferramenta certa. As outras ferramentas fazem uma
          tarefa específica e direta, como baixar um vídeo, comprimir um PDF ou criar um QR Code. O <LinkFerramenta slug="converter">Converter arquivos</LinkFerramenta>{' '}
          transforma quase qualquer formato em outro.
        </p>
      </>
    ),
  },
  {
    grupo: 'Começando',
    id: 'privacidade',
    titulo: 'Onde os arquivos são processados',
    palavras: 'privacidade servidor upload enviar seguro',
    conteudo: (
      <>
        <p>
          Quase tudo roda <strong>no seu navegador</strong>, com WebAssembly e a aceleração de vídeo do próprio aparelho. O arquivo é lido, transformado e baixado sem sair do
          seu computador ou celular: não há envio para servidor nenhum.
        </p>
        <p>As exceções avisam na própria página, com o selo “{rotulos.noServidor}”:</p>
        <ul>
          <li>
            <LinkFerramenta slug="video/baixar" /> e <LinkFerramenta slug="audio/baixar" />: o link passa pelo nosso servidor para buscar o vídeo na plataforma. Nada fica guardado.
          </li>
          <li>Conversão de documentos num navegador que não consegue rodar o LibreOffice, quando o serviço está disponível: o arquivo vai ao servidor, é convertido e apagado em seguida.</li>
        </ul>
        <p>
          Documentos (DOCX, ODT, RTF, XLSX, PPTX…) são abertos, editados e convertidos pelo <strong>LibreOffice, rodando dentro do navegador</strong>. Da internet vem só o
          programa (do ZetaOffice, cerca de 50 MB na primeira vez); o seu arquivo não sai do aparelho.
        </p>
      </>
    ),
  },
  {
    grupo: 'Começando',
    id: 'gratis',
    titulo: 'Grátis e sem conta',
    palavras: 'preço pago assinatura cadastro anúncio marca d’água',
    conteudo: (
      <p>
        Não existe conta, cadastro, plano pago nem anúncios. O resultado sai sem marca d’água e sem limites artificiais: os únicos limites são os do seu aparelho (veja{' '}
        <a href="#limites" className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">Limites</a>).
      </p>
    ),
  },
  {
    grupo: 'Começando',
    id: 'navegadores',
    titulo: 'Navegadores e aparelhos',
    palavras: 'chrome edge firefox safari celular lento',
    conteudo: (
      <>
        <p>
          Funciona em qualquer navegador atual. Para vídeo, o <strong>Chrome</strong> e o <strong>Edge</strong> são os mais rápidos, porque usam a aceleração de vídeo do
          aparelho. Firefox e Safari funcionam, mas conversões de vídeo podem demorar mais.
        </p>
        <p>No celular tudo funciona, mas arquivos grandes dependem da memória do aparelho: se travar, feche outras abas e tente de novo.</p>
      </>
    ),
  },
  {
    grupo: 'Usando o site',
    id: 'buscar',
    titulo: 'Encontrar uma ferramenta',
    palavras: 'busca pesquisar menu atalho ctrl k',
    conteudo: (
      <>
        <p>
          Use a busca no alto da página (ou <Tecla>Ctrl</Tecla> + <Tecla>K</Tecla>, <Tecla>⌘</Tecla> + <Tecla>K</Tecla> no Mac) e escreva o que quer fazer: “juntar pdf”,
          “mp4 para mp3”, “tirar fundo”. Os menus do topo mostram as ferramentas de cada tipo de arquivo, com o editor primeiro; a página{' '}
          <Link para={PAGINAS.ferramentas} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
            Todas as ferramentas
          </Link>{' '}
          lista tudo, com filtro.
        </p>
      </>
    ),
  },
  {
    grupo: 'Usando o site',
    id: 'salvo',
    titulo: 'Seu trabalho fica salvo',
    palavras: 'salvar recuperar fechou perdi rascunho começar do zero',
    conteudo: (
      <>
        <p>
          Tudo o que você está fazendo numa ferramenta fica salvo no navegador: os arquivos escolhidos, as opções, os textos digitados, o resultado já processado e os nomes
          que você trocou. Se fechar a aba sem querer, é só abrir a mesma ferramenta de novo — aparece “Recuperamos o que você estava fazendo”.
        </p>
        <ul>
          <li>“Começar do zero”, nesse aviso, apaga o que estava salvo daquela ferramenta.</li>
          <li>Fica só neste navegador e neste aparelho: nada vai para a internet. Em janela anônima, some ao fechar.</li>
          <li>
            Nos editores (vídeo, áudio, imagem e PDF) cada edição é um projeto em <em>Meus projetos</em>: a primeira tela do editor lista todos, e abrir um volta a ele
            como estava (sem esse aviso).
          </li>
        </ul>
      </>
    ),
  },
  {
    grupo: 'Usando o site',
    id: 'baixar',
    titulo: 'Renomear e baixar',
    palavras: 'nome do arquivo renomear download zip formato qualidade',
    conteudo: (
      <>
        <p>
          Clique no nome de qualquer arquivo pronto (ou no nome do projeto, no topo dos editores) para trocar o nome antes de baixar; a extensão fica como está. Com vários
          arquivos, “Baixar tudo (.zip)” junta todos — e o nome do ZIP também pode ser trocado.
        </p>
        <p>
          Nos editores, o botão “Baixar” abre uma janela com o nome e as opções do arquivo final (formato, qualidade, tamanho estimado, páginas, senha…). Assim você decide
          tudo na hora de salvar.
        </p>
      </>
    ),
  },
  {
    grupo: 'Usando o site',
    id: 'tema',
    titulo: 'Tema claro e escuro',
    conteudo: <p>O botão de sol/lua no alto troca o tema. A escolha fica salva neste navegador. O tema escuro é o padrão.</p>,
  },
  {
    grupo: 'Editores',
    id: 'meus-projetos',
    titulo: 'Meus projetos',
    palavras: 'projetos salvar abrir renomear compartilhar enviar arquivo hipotetic duplicar excluir lista edições',
    conteudo: (
      <>
        <p>
          Os editores de vídeo, áudio, imagem e PDF abrem em <em>Meus projetos</em>: cada edição fica salva como um projeto, com uma prévia, o nome e quando foi
          editado. O último em que você mexeu vem primeiro. O cartão <em>Novo projeto</em> começa outra edição do zero.
        </p>
        <ul>
          <li>Clique no projeto para continuar de onde parou. No editor, <em>Salvar e sair</em> (ou o Voltar do navegador) leva de volta à lista, com tudo salvo.</li>
          <li>
            Os três pontinhos do cartão têm Renomear (também dá para clicar no nome, no topo do editor), Compartilhar, Duplicar (uma cópia para testar outra ideia) e
            Excluir, com confirmação.
          </li>
          <li>
            <em>Compartilhar</em> gera um arquivo <code>.hipotetic</code> com o projeto inteiro (arquivos e edições). No celular, <em>Enviar</em> abre o menu do aparelho
            (WhatsApp, e-mail…); no computador, baixe e mande como quiser. Quem recebe clica em <em>Abrir projeto recebido</em> (ou arrasta o arquivo para a lista) no
            mesmo editor e continua editando uma cópia. O arquivo não passa por servidor nenhum.
          </li>
          <li>O nome começa como o do primeiro arquivo aberto. Um projeto criado e deixado sem arquivo some da lista.</li>
          <li>O desfazer também fica salvo: reabriu o projeto, o Ctrl+Z continua voltando as últimas ações (até 60), e o Ctrl+Y refaz.</li>
          <li>Fica tudo neste navegador e neste aparelho, como o resto do site.</li>
        </ul>
      </>
    ),
  },
  {
    grupo: 'Editores',
    id: 'editor-video',
    titulo: 'Editor de vídeo',
    palavras: 'timeline clipes cortar texto música transição',
    conteudo: (
      <>
        <p>
          Linha do tempo com vídeos, imagens e GIFs: cortar, dividir, velocidade, transições, filtros, enquadramento (preencher, zoom, fundo desfocado), proporção da tela
          (9:16, 1:1…), camadas de texto e imagem, desfoque e trilha de áudio. A prévia é ao vivo. <LinkFerramenta slug="video/editor">Abrir o editor de vídeo</LinkFerramenta>.
        </p>
        <Tabela
          cabecalho={['Tecla', 'O que faz']}
          linhas={[
            [<Tecla key="a">Espaço</Tecla>, 'Tocar ou pausar'],
            [<Tecla key="a">S</Tecla>, 'Dividir no cursor'],
            [<><Tecla>Q</Tecla> / <Tecla>W</Tecla></>, 'Aparar antes / depois do cursor'],
            [<><Tecla>,</Tecla> / <Tecla>.</Tecla></>, 'Voltar / avançar um quadro'],
            [<><Tecla>←</Tecla> / <Tecla>→</Tecla></>, '1 segundo (com Shift, 5 segundos)'],
            [<><Tecla>Home</Tecla> / <Tecla>End</Tecla></>, 'Início / fim'],
            [<Tecla key="a">F</Tecla>, 'Tela cheia'],
            [<Tecla key="a">Delete</Tecla>, 'Apagar o que está selecionado'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>C</Tecla> / <Tecla>V</Tecla> / <Tecla>D</Tecla></>, 'Copiar, colar, duplicar'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Desfazer (com Shift, refazer)'],
            [<Tecla key="a">Esc</Tecla>, 'Tirar a seleção'],
          ]}
        />
      </>
    ),
  },
  {
    grupo: 'Editores',
    id: 'editor-audio',
    titulo: 'Editor de áudio',
    palavras: 'cortar fade volume silêncio velocidade mp3',
    conteudo: (
      <>
        <p>
          Cortar com fade, volume (ajustar ou normalizar), tirar silêncio e mudar a velocidade (com ou sem mudar o tom). Vários arquivos entram em sequência. Tudo toca na
          hora no player. <LinkFerramenta slug="audio/editor">Abrir o editor de áudio</LinkFerramenta>.
        </p>
        <Tabela
          cabecalho={['Tecla', 'O que faz']}
          linhas={[
            [<Tecla key="a">Espaço</Tecla>, 'Tocar ou pausar'],
            [<><Tecla>I</Tecla> / <Tecla>O</Tecla></>, 'Marcar início / fim do trecho no cursor'],
            [<><Tecla>←</Tecla> / <Tecla>→</Tecla></>, '1 segundo (com Shift, 5 segundos)'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Desfazer (com Shift, refazer)'],
          ]}
        />
      </>
    ),
  },
  {
    grupo: 'Editores',
    id: 'editor-imagem',
    titulo: 'Editor de imagem',
    palavras: 'composição montagem tela em branco separar camadas cinema teal laranja vintage retrô preto e branco tons divididos sombras realces vibração clareza desbotar pintura a óleo tilt-shift miniatura vazamento de luz desfoque de movimento efeitos lápis meio-tom pixel art glitch vhs duotone neon desfocar fundo modo retrato censurar censura pixelar tarja vidro fosco recortar girar endireitar redimensionar esticar filtros cores remover fundo máscara varinha chroma key conta-gotas apagar objeto seleção inteligente pincel borracha formas seta estrela texto camadas perspectiva distorcer inclinar bloquear colar mesclagem zoom',
    conteudo: (
      <>
        <p>
          Uma imagem por vez, ocupando a janela, com camadas por cima. Tudo fica salvo no navegador a cada mudança — inclusive a ferramenta aberta, o recorte ainda
          não aplicado e a seleção do apagar objeto: saiu e voltou, está igual. Quase tudo vale na hora — na tela, nas outras ferramentas e no arquivo
          baixado — e cada ação volta com o Ctrl+Z. Para editar outra imagem, use <em>Salvar e sair</em> e crie um projeto novo. Recorte e endireitar mostram a prévia e só valem com <em>Aplicar</em> ou Enter (Esc volta). Girar, recortar e mudar
          o tamanho se acumulam sem perder qualidade (a foto é reamostrada uma vez só). Formato, qualidade e o tamanho estimado do arquivo aparecem ao baixar. <LinkFerramenta slug="imagem/editor">Abrir o editor de imagem</LinkFerramenta>.
        </p>
        <p>
          As ferramentas ficam à esquerda, em grupos: <em>Foto</em> (Filtros, Efeitos, Recortar, Girar, Tamanho), <em>Retoque</em> (Remover fundo, Desfocar fundo, Apagar objeto),
          <em> Criar</em> (Texto, Formas, Desenhar) e <em>Camadas</em>. À direita, as opções da ferramenta escolhida, separadas em botões de tópico: só um tópico
          aparece por vez (por exemplo, no texto: Texto, Contorno, Caixa, Posição e Aparência) e o editor lembra o último aberto. A ação principal (Aplicar, Apagar a
          seleção, Voltar à foto original) fica fixa embaixo do painel.
        </p>
        <ul>
          <li>
            <strong>Filtros</strong> (tópicos Prontos e Personalizado): mais de 40 filtros em grupos — Clássicos, Cinema (Teal &amp; Laranja, Blockbuster, Noite azul,
            Matte, Bleach bypass), Vintage (anos 70, Polaroid, Cross process, anos 80), P&amp;B (Noir, Selênio, Prata, Alto contraste), Frios, Quentes, Dramáticos e
            Suaves — cada um com a prévia na sua própria foto e intensidade ajustável. <em>Personalizado</em> tem os ajustes à mão em Luz (exposição, brilho, contraste,
            sombras, realces, desbotar), Cor (temperatura, tonalidade verde/magenta, saturação, vibração, matiz, P&amp;B, sépia, negativo), Tons (uma cor nas sombras e outra
            nos realces, como no cinema) e Detalhe (nitidez, clareza, desfoque, vinheta); duplo clique num controle volta ao zero. Os ajustes ficam guardados: dá para
            testar os outros filtros e voltar neles. Com um filtro pronto escolhido, <em>Personalizado</em> começa dos valores dele (só neste projeto); <em>Redefinir</em>
            volta ao filtro como era. Com uma <em>camada de imagem selecionada</em>, Filtros e Efeitos valem só nela (o painel avisa; <em>Usar na foto</em> volta para a foto).
          </li>
          <li>
            <strong>Efeitos</strong>: combine até quatro, por cima do filtro (valem na ordem em que foram ligados), cada um com a sua intensidade e a prévia na sua foto:
            <em> Artísticos</em> (desenho a lápis, meio-tom, pixel art, pôster, relevo, pintura a óleo), <em>Retrô</em> (grão de filme, VHS, glitch, aberração cromática),
            <em> Luz e cor</em> (brilho suave, duotone, neon, vazamento de luz) e <em>Lente</em> (desfoque de movimento, miniatura/tilt-shift). Valem na tela e no arquivo baixado.
          </li>
          <li>
            <strong>Recortar</strong> começa com a imagem inteira; arraste as alças ou escolha uma proporção e clique em <em>Aplicar</em> (ou Enter) — sair
            da ferramenta sem aplicar descarta o recorte. Com <em>Encaixar no objeto</em>, clique num objeto e a IA ajusta a caixa em volta dele. <strong>Girar</strong>: 90°, espelhar e <strong>endireitar</strong> — desenhe uma linha sobre algo que deveria
            estar reto, ou use o ângulo; a prévia gira na hora, com a grade e a área que fica (cortar as bordas ou expandir a tela), e vale com <em>Aplicar</em>.
            <strong> Tamanho</strong>: digite a largura ou a altura (vale quando você para de digitar), use as porcentagens, <em>Original</em> ou arraste as alças da
            imagem (elas grudam no tamanho atual e no original); tamanhos de rede social cortam as sobras, sem esticar.
          </li>
          <li>
            <strong>Remover fundo</strong>, em cinco tópicos: Remover, Retocar, Tirar cor, Borda e Novo fundo. O botão <em>Remover fundo</em> usa IA (modelo
            BiRefNet, no seu aparelho; na primeira vez baixa 190 MB, que ficam guardados). A <em>varinha mágica</em> subtrai ou adiciona com um clique a área de cor parecida
            (tolerância e contíguo), e os pincéis <em>Ocultar</em> e <em>Revelar</em> cuidam dos detalhes; Ctrl+Z desfaz o último retoque. O que sai da máscara some da tela;
            só com o Revelar ativo ele aparece apagadinho, para você ver onde pintar. Tudo vale na hora — dá para baixar direto, sair e voltar para mexer de novo; <em>Voltar à foto original</em> desfaz tudo. Para fundos de uma cor só (tela verde, branco, preto), o <em>chroma key</em> tira a cor escolhida (conta-gotas na imagem) com intensidade e suavidade. Refine a borda (contrair/expandir, difusão, limiar de opacidade) e escolha o plano de fundo: transparente, cor sólida, desfoque ou outra imagem.
            <em> Separar em camadas</em>: a pessoa (ou o objeto) e o fundo novo viram camadas independentes — mova a pessoa sem mexer no fundo, aproxime, afaste ou
            reposicione o fundo, gire e mude o tamanho de cada um, com filtros e efeitos próprios. A foto original fica guardada (oculta) e tudo volta com Ctrl+Z.
          </li>
          <li>
            <strong>Desfocar fundo</strong>: um clique e a IA acha a pessoa (ou o objeto principal) e desfoca o resto, como o modo retrato do celular; ajuste o quanto
            desfocar. Para acertar o que a IA fez, <em>Retocar</em> tem a varinha e os pincéis <em>Desfocar</em> e <em>Nítido</em>, e <em>Borda</em> refina a transição
            (difusão, contrair/expandir, limiar). É a mesma máscara do Remover fundo; <em>Tirar o desfoque</em> volta à foto.
          </li>
          <li>
            <strong>Censurar</strong> (no Desenhar, tópico Censurar): esconda um rosto, uma placa ou um nome. <em>Caixa</em>: arraste na imagem (retângulo, arredondado ou elipse) — depois dá para
            mover, mudar o tamanho e girar. <em>Pincel</em>: pinte o que quer esconder (a borracha tira). Estilos: <em>Pixelado</em>, <em>Desfoque</em>, <em>Tarja</em>
            (cor sólida) e <em>Vidro fosco</em>, com intensidade. Cada censura é uma camada (aparece em Camadas) e entra no Ctrl+Z.
          </li>
          <li>
            <strong>Apagar objeto</strong>: circule (ou pinte) o que quer tirar e clique em Apagar; o preenchimento sensível ao conteúdo (inpainting) reconstrói o que estaria atrás.
            Com a <em>Seleção inteligente (IA)</em> ligada (vem ligada; dá para desligar), a IA encaixa a seleção no contorno exato do objeto, tanto ao circular quanto
            ao pintar (Segment Anything, no seu aparelho; ~14 MB na primeira vez). Enquanto ela detecta, aparece o aviso e o botão Apagar espera; dá para cancelar,
            e aí vale a seleção como você desenhou. Para completar a seleção da IA à mão, use o tópico <em>Completar à mão</em>: <em>Adicionar</em> e <em>Tirar</em> (pincel sem IA).
            Cada passo volta com Ctrl+Z: os traços, o Limpar e o próprio apagar (que traz a seleção de volta). O preenchimento baixa 35 MB na primeira vez.
          </li>
          <li>
            <strong>Formas</strong>: retângulo, arredondado, elipse, triângulo, losango, polígono, estrela, coração, balão de fala, linha, seta e seta dupla — arraste na
            imagem e a forma nasce selecionada (mova, mude o tamanho, gire, troque cor e estilo depois). Com a ferramenta Formas aberta, arrastar em cima de outra
            camada desenha uma forma nova (não pega a de baixo); um clique sem arrastar seleciona a camada. Preenchida, contorno ou as duas, com tracejado; Shift deixa regular
            ou trava a linha em 45°. <strong>Desenhar</strong>: pincel (com dureza), lápis, marca-texto, aerógrafo e caligrafia numa <em>camada de desenho</em>, com <em>Pegar a cor da imagem</em> (conta-gotas: uma bola em volta do mouse mostra a cor e o código dela antes do clique); a
            <strong> borracha</strong> apaga só o desenho, nunca a foto.
          </li>
          <li>
            <strong>Texto</strong>: clique na imagem (ou em “Adicionar texto”). As mesmas opções do editor de vídeo: fonte, tamanho, cor, negrito, itálico, maiúsculas,
            alinhamento, espaçamento, contorno, sombra e caixa de fundo; arraste para mover, as alças mudam o tamanho e giram. A caixa acompanha o texto: escrevendo
            mais, ela cresce e nunca fica menor que a letra.
          </li>
          <li>
            <strong>Camadas</strong>: a ferramenta Camadas mostra a lista (com rolagem própria) e, embaixo, as opções da camada escolhida. Cada linha tem a miniatura,
            o nome (duplo clique renomeia) e o tipo, com o olho (mostrar/ocultar) e o cadeado (bloquear: não seleciona nem arrasta na imagem) sempre à vista; arraste a
            linha para mudar a ordem. <em>Adicionar</em> cria imagem, texto, desenho ou forma. No topo das opções da camada ficam duplicar, trazer para frente, enviar
            para trás e excluir; os tópicos dependem do tipo (texto: Texto, Contorno, Caixa, Posição, Aparência; imagem: Tamanho, Cor, Fundo, Posição, Aparência).
            Em qualquer ferramenta, clique numa camada na imagem para mover, mudar o tamanho ou girar; o lápis da barrinha embaixo dela abre as opções.
            A imagem de fundo também pode ser ocultada ou bloqueada, ou virar uma camada comum (<em>Transformar a foto em camada</em>: mover, girar, aproximar e
            afastar a própria foto numa montagem). O que passa da borda do quadro aparece apagado na tela (não vai para o arquivo). Para montar do zero, a tela inicial
            oferece uma <em>tela em branco</em> (quadrado, retrato 4:5, story, paisagem; fundo branco ou transparente). <strong>Distorcer / perspectiva</strong> (imagem, texto e
            forma): um ponto em cada canto para inclinar a camada e encaixar uma logo numa camiseta, parede ou tela (no modo Perspectiva, o canto vizinho anda junto;
            Shift alterna). Clique em Concluir, fora da camada ou Esc para voltar à seleção normal, que continua movendo, redimensionando e girando a camada distorcida. Nas
            imagens: caber/cobrir/tamanho original, recorte, correção de cor, <em>remover fundo</em> (tira o fundo da camada; o original fica guardado), chroma key
            com conta-gotas e cantos arredondados. Cole (Ctrl+V) ou arraste uma imagem para o editor e ela vira uma camada. Clicar ao lado da imagem tira a seleção.
          </li>
          <li>
            <strong>Zoom</strong> até 3200% (vê os pixels): roda do mouse ou pinça no ponto do cursor, ou o seletor de zoom. Para mover: arraste com o botão esquerdo nas
            ferramentas que não desenham ou em volta da imagem; nas que desenham, ligue a mão (botão da mão ou H), segure Espaço ou use o botão do meio.
          </li>
        </ul>
        <Tabela
          cabecalho={['Tecla', 'O que faz']}
          linhas={[
            [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Desfazer (com Shift, refazer)'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>+</Tecla> / <Tecla>−</Tecla></>, 'Zoom'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>0</Tecla> / <Tecla>1</Tecla></>, 'Ajustar à tela / 100%'],
            [<Tecla key="h">H</Tecla>, 'Ligar/desligar a mão'],
            [<Tecla key="esp">Espaço</Tecla>, 'Mão enquanto segura'],
            [<Tecla key="a">Enter</Tecla>, 'Fazer valer o recorte, o endireitar ou o tamanho digitado (Esc volta)'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>V</Tecla></>, 'Colar uma imagem como camada'],
            [<Tecla key="d">Delete</Tecla>, 'Excluir a camada selecionada'],
            [<Tecla key="s">Setas</Tecla>, 'Mover a camada (com Shift, 10 px)'],
            [<Tecla key="e">Esc</Tecla>, 'Tirar a seleção (ou cancelar o conta-gotas)'],
          ]}
        />
      </>
    ),
  },
  {
    grupo: 'Editores',
    id: 'editor-favicon',
    titulo: 'Editor de favicon',
    palavras: 'favicon ícone do site ico png svg apple touch android manifest pwa aba navegador favoritos logo letra monograma degradê',
    conteudo: (
      <>
        <p>
          O gerador de favicon é o editor de imagem num quadrado de 512 px, com as ferramentas de ícone e uma <em>prévia ao vivo</em> embaixo da tela. Cada favicon é um
          projeto em Meus projetos. O jeito principal é enviar a sua logo; quem não tem logo pode começar do zero com letras, ícones e formas.{' '}
          <LinkFerramenta slug="imagem/favicon">Abrir o editor de favicon</LinkFerramenta>.
        </p>
        <ul>
          <li>
            <strong>Logo</strong>: a logo enviada abre nesta ferramenta, que diz como é o fundo dela. <em>Tirar o fundo</em> apaga um fundo de uma cor só (branco,
            preto ou outra) com um clique, sem IA: some só a cor que encosta na borda, então os brancos de dentro da logo ficam (ou saem também, com a opção dos
            buracos); a tolerância refaz na hora. Para fotos e fundos com degradê há o <em>Remover fundo com IA</em>. Depois de tirar o fundo, as sobras
            transparentes são aparadas sem a logo sair do lugar, e <em>Voltar ao original</em> desfaz. Em <em>Encaixe</em>, a logo inteira fica centrada e do maior
            tamanho que cabe com a margem escolhida. <em>Trocar a logo</em> põe outra no lugar.
          </li>
          <li>
            <strong>Fundo</strong>: transparente, cor ou degradê (com degradês prontos e a direção), em quadrado, arredondado ou círculo, com borda opcional. O fundo é
            uma camada que fica sempre embaixo.
          </li>
          <li>
            <strong>Biblioteca</strong>: mais de 100 ícones em categorias (com cor, espessura do traço e cheio/vazado; o ícone selecionado muda na hora),
            <em> Letras</em> (uma letra, monograma ou sigla de até 4, em seis estilos, já centrada no ícone), símbolos e emojis (entram como texto) e paletas de
            cores — clicar numa cor pinta a camada selecionada ou, sem seleção, o fundo.
          </li>
          <li>
            Do editor de imagem ficam só as ferramentas que servem para um ícone: <strong>Texto</strong> (fonte, peso, alinhamento, contorno e sombra; a caixa abraça
            o texto e o centro não sai do lugar ao escrever mais, e um texto comprido diminui sozinho para caber no ícone, voltando ao tamanho ao apagar),
            <strong> Formas</strong> (com preenchimento em degradê; arrastar em cima do fundo ou de outra forma desenha uma nova, um clique seleciona),
            <strong> Desenhar</strong> (pincéis de vários tamanhos, opacidade, cor e borracha) e Camadas (mover, girar, mudar o tamanho pelas alças, ordem, ocultar,
            bloquear, duplicar, opacidade). Em <em>Aparência</em>, qualquer camada pode ter <em>sombra</em> (cor, opacidade, desfoque e deslocamento). Ctrl+Z desfaz e
            refaz tudo.
          </li>
          <li>
            <strong>Prévia ao vivo</strong>: muda junto com cada traço, cor ou camada. <em>Navegador</em> (abas, endereço e favoritos, tema claro ou escuro),
            <em> Busca e atalhos</em> (resultado de busca e atalhos da nova aba), <em>Celular</em> (tela inicial do iPhone ou do Android) e <em>Tamanhos</em> (16 a
            128 px em tamanho real, sobre fundo claro e escuro, e o 16 e o 32 ampliados pixel a pixel, para ver o que some nos tamanhos pequenos, e se o ícone aparece bem em abas claras e escuras). Os ícones da prévia
            são os mesmos dos arquivos.
          </li>
          <li>
            <strong>Exportar</strong> (o botão no topo abre uma janela onde se escolhe o que gerar): favicon.ico (16, 32 e 48 px), PNG em 16, 32, 48, 64, 128, 180, 192 e 512 px e em
            tamanhos personalizados, apple-touch-icon (180 px, com fundo), ícones do Android (192, 512 e o adaptável), site.webmanifest com o nome do site e a cor do tema,
            favicon.svg quando o desenho é todo vetorial (só formas e ícones) e o arquivo favicon-head.html com as tags para o &lt;head&gt;. Baixe um por um ou tudo num ZIP.
          </li>
        </ul>
      </>
    ),
  },
  {
    grupo: 'Editores',
    id: 'editor-pdf',
    titulo: 'Editor de PDF',
    palavras: 'unir juntar dividir extrair organizar assinar numerar marca d’água senha',
    conteudo: (
      <>
        <p>Abra um ou vários PDFs e faça tudo numa tela:</p>
        <ul>
          <li>
            <strong>Páginas</strong> (à esquerda): arraste para reordenar, gire, duplique, exclua, junte outros PDFs, ponha páginas em branco e selecione (Ctrl+clique) as que
            quer extrair.
          </li>
          <li>
            <strong>Anotar</strong>: texto, assinatura (desenhada, digitada ou de foto), imagem, destaque, nota e retângulo.
          </li>
          <li>
            <strong>Números e marca</strong>: número em cada página (posição e formato, como “Página 1 de 3”) e marca d’água, com prévia.
          </li>
          <li>
            <strong>Documento</strong>: título, autor, assunto e palavras-chave.
          </li>
          <li>
            <strong>Baixar</strong>: todas as páginas, só as selecionadas ou as que você digitar (“3, 1-2”, na ordem digitada); um PDF, um por página ou a cada N páginas;
            reduzir o tamanho; senha para abrir.
          </li>
        </ul>
        <Tabela
          cabecalho={['Tecla', 'O que faz']}
          linhas={[
            [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Desfazer (com Shift, refazer)'],
            [<Tecla key="a">Delete</Tecla>, 'Apagar o item selecionado'],
            [<Tecla key="a">Esc</Tecla>, 'Tirar a seleção'],
          ]}
        />
        <p>
          <LinkFerramenta slug="pdf/editor">Abrir o editor de PDF</LinkFerramenta>.
        </p>
      </>
    ),
  },
  {
    grupo: 'Editores',
    id: 'editor-documentos',
    titulo: 'Editor de documentos',
    palavras: 'word docx odt rtf doc txt libreoffice editar texto tcc abnt margens',
    conteudo: (
      <>
        <p>
          Abra um DOCX, ODT, RTF, DOC ou TXT (ou comece um documento em branco) e edite direto na página, como num editor de texto. Quem desenha e edita o documento é o
          próprio LibreOffice, rodando no navegador: o layout fica como no LibreOffice instalado. Na primeira vez, o navegador baixa o programa (cerca de 50 MB).
        </p>
        <ul>
          <li>
            <strong>Texto</strong>: estilo do parágrafo (títulos, citação), fonte, tamanho, negrito, itálico, sublinhado, tachado, sobrescrito, cor e realce.
          </li>
          <li>
            <strong>Parágrafo</strong>: alinhamento, listas com marcadores ou numeradas, recuo e espaço entre as linhas.
          </li>
          <li>
            <strong>Inserir</strong>: imagem (ou arraste uma para o documento), tabela, link e quebra de página.
          </li>
          <li>
            <strong>Página</strong>: papel (A4, Carta, Ofício…), retrato ou paisagem, margens (inclusive as da ABNT) e número da página no rodapé.
          </li>
          <li>
            <strong>Buscar</strong>: localizar e substituir, um por um ou tudo de uma vez.
          </li>
          <li>
            <strong>Documento</strong>: páginas, palavras e caracteres; título, autor e assunto gravados no arquivo.
          </li>
          <li>
            <strong>Baixar</strong>: Word (DOCX), ODT, PDF, RTF, DOC, TXT ou HTML.
          </li>
        </ul>
        <p>Pouco depois de cada mudança o documento é guardado neste navegador: ele volta ao abrir o projeto em Meus projetos.</p>
        <Tabela
          cabecalho={['Tecla', 'O que faz']}
          linhas={[
            [<><Tecla>Ctrl</Tecla> + <Tecla>Z</Tecla></>, 'Desfazer'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>Y</Tecla></>, 'Refazer'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>B</Tecla> / <Tecla>I</Tecla> / <Tecla>U</Tecla></>, 'Negrito, itálico e sublinhado'],
            [<><Tecla>Ctrl</Tecla> + <Tecla>Enter</Tecla></>, 'Quebra de página'],
          ]}
        />
        <p>
          <LinkFerramenta slug="documentos/editor">Abrir o editor de documentos</LinkFerramenta>.
        </p>
      </>
    ),
  },
  // As ferramentas de cada categoria entram aqui (geradas do catálogo).
  {
    grupo: 'Ajuda',
    id: 'limites',
    titulo: 'Limites',
    palavras: 'tamanho máximo gb mb grande',
    conteudo: (
      <>
        <p>O limite é a memória do aparelho. Os valores abaixo são o máximo que cada tipo aceita:</p>
        <Tabela
          cabecalho={['Tipo', 'Até']}
          linhas={[
            ['Vídeo', '2 GB'],
            ['Áudio', '1 GB'],
            ['Imagem', '60 MB'],
            ['PDF', '300 MB'],
            ['Compactados (ZIP, 7Z, RAR…)', '1 GB'],
            ['Documentos (DOCX, ODT, XLSX, PPTX…)', '100 MB'],
            ['Documentos convertidos no servidor', '4,4 MB'],
          ]}
        />
      </>
    ),
  },
  {
    grupo: 'Ajuda',
    id: 'problemas',
    titulo: 'Problemas comuns',
    palavras: 'erro travou lento não funciona senha youtube',
    conteudo: (
      <ul>
        <li>
          <strong>Travou ou ficou muito lento</strong>: arquivos grandes usam bastante memória. Feche outras abas, use o Chrome ou o Edge e tente de novo.
        </li>
        <li>
          <strong>“Este PDF é protegido por senha”</strong>: tire a senha antes em <LinkFerramenta slug="pdf/senha" />.
        </li>
        <li>
          <strong>“Não reconhecemos este formato”</strong>: o arquivo pode estar corrompido ou ter a extensão errada. <LinkFerramenta slug="utilitarios/identificar" /> mostra
          o tipo real.
        </li>
        <li>
          <strong>O vídeo não baixa</strong>: algumas plataformas bloqueiam downloads de tempos em tempos. Tente de novo mais tarde. No baixador (vídeo ou{' '}
          <LinkFerramenta slug="audio/baixar">música</LinkFerramenta>), cada linha tem um “Baixar” que salva o arquivo direto na pasta de downloads, em qualquer
          navegador; HD e MP3 são montados no navegador antes e salvam sozinhos ao terminar (a barra mostra o progresso).
        </li>
        <li>
          <strong>Perdi o que estava fazendo</strong>: abra a mesma ferramenta neste navegador; em janela anônima, o salvo não sobrevive ao fechar.
        </li>
      </ul>
    ),
  },
  {
    grupo: 'Ajuda',
    id: 'sobre',
    titulo: 'Sobre o projeto',
    conteudo: (
      <p>
        O hipotetic é um projeto da LZdev. Veja também a{' '}
        <Link para={PAGINAS.privacidade} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
          Privacidade
        </Link>{' '}
        e os{' '}
        <Link para={PAGINAS.termos} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4">
          Termos de uso
        </Link>
        .
      </p>
    ),
  },
]

/** Uma seção por categoria, com cada ferramenta (o que faz e as dúvidas dela). */
function secoesDasFerramentas() {
  const conversor = ferramentaPorSlug('converter')
  const lista = [
    ...(conversor ? [{ id: 'categoria-conversor', titulo: 'Conversor', itens: [conversor] }] : []),
    ...categoriasComFerramentas().map((c) => ({ id: `categoria-${c.id}`, titulo: c.nome, itens: ferramentasDaCategoria(c.id) })),
  ]
  return lista.map((s) => ({
    grupo: 'Ferramentas',
    id: s.id,
    titulo: s.titulo,
    palavras: s.itens.map((f) => `${f.nome} ${f.termos?.join(' ') ?? ''}`).join(' '),
    subtitulos: s.itens.map((f) => ({ id: ancoraDaFerramenta(f), titulo: f.nome })),
    conteudo: (
      <div className="flex flex-col gap-6">
        {s.itens.map((f) => (
          <div key={f.slug} id={ancoraDaFerramenta(f)} className="scroll-mt-24">
            <h3 className="flex items-center gap-2.5 text-base">
              <SeloCategoria categoria={corDa(f)} icone={f.icone} tamanho="pp" />
              {f.nome}
            </h3>
            <p className="mt-2">
              {f.descricao}{' '}
              <Link para={caminhoDa(f)} className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta">
                Abrir
                <Icone nome="seta" tamanho={13} />
              </Link>
            </p>
            {f.perguntas?.length ? (
              <dl className="mt-3 flex flex-col gap-2.5 border-l-2 border-borda pl-4">
                {f.perguntas.map((q) => (
                  <div key={q.p}>
                    <dt className="text-sm font-semibold text-tinta">{q.p}</dt>
                    <dd className="mt-0.5 text-sm text-suave">{q.r}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ))}
      </div>
    ),
  }))
}

/* ─── Página ───────────────────────────────────────────────────────────── */

export function Documentacao() {
  const secoes = useMemo(() => {
    const ajuda = SECOES.findIndex((s) => s.grupo === 'Ajuda')
    return [...SECOES.slice(0, ajuda), ...secoesDasFerramentas(), ...SECOES.slice(ajuda)]
  }, [])
  const grupos = useMemo(() => [...new Set(secoes.map((s) => s.grupo))], [secoes])
  const [busca, setBusca] = useState('')
  const [atual, setAtual] = useState(secoes[0].id)
  const [indiceAberto, setIndiceAberto] = useState(false)
  const textos = useRef({})

  // O texto de cada seção (para a busca), lido do que foi desenhado.
  useEffect(() => {
    for (const s of secoes) textos.current[s.id] = normalizar(`${s.titulo} ${s.palavras ?? ''} ${document.getElementById(s.id)?.textContent ?? ''}`)
  }, [secoes])

  // Seção atual: a última cujo topo já passou do alto da tela (abaixo do cabeçalho).
  useEffect(() => {
    let quadro = 0
    const medir = () => {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(() => {
        let id = secoes[0].id
        for (const s of secoes) {
          const el = document.getElementById(s.id)
          if (el && !el.hidden && el.getBoundingClientRect().top <= 140) id = s.id
        }
        setAtual(id)
      })
    }
    medir()
    addEventListener('scroll', medir, { passive: true })
    addEventListener('hashchange', medir)
    return () => {
      cancelAnimationFrame(quadro)
      removeEventListener('scroll', medir)
      removeEventListener('hashchange', medir)
    }
  }, [secoes])

  const termos = normalizar(busca).split(/\s+/).filter(Boolean)
  const achadas = termos.length ? secoes.filter((s) => termos.every((t) => (textos.current[s.id] ?? normalizar(`${s.titulo} ${s.palavras ?? ''}`)).includes(t))) : secoes
  const secaoAtual = secoes.find((s) => s.id === atual) ?? secoes[0]
  const naPagina = secoes.filter((s) => s.grupo === secaoAtual.grupo)

  const indice = (
    <nav aria-label="Documentação" className="flex flex-col gap-5">
      {grupos.map((g) => {
        const itens = achadas.filter((s) => s.grupo === g)
        if (!itens.length) return null
        return (
          <div key={g}>
            <p className="mb-1.5 text-[0.6875rem] font-bold tracking-wider text-fraca uppercase">{g}</p>
            <ul className="flex flex-col">
              {itens.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={() => setIndiceAberto(false)}
                    aria-current={s.id === atual ? 'location' : undefined}
                    className={`block rounded-md px-2 py-1 text-sm transition-colors ${s.id === atual ? 'bg-superficie-2 font-semibold text-tinta' : 'text-suave hover:text-tinta'}`}
                  >
                    {s.titulo}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )

  return (
    <div className="mx-auto grid w-full max-w-[84rem] gap-8 px-4 pt-10 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:px-8 xl:grid-cols-[15rem_minmax(0,1fr)_13rem]">
      {/* Índice + busca */}
      <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
        <label className="relative block">
          <span className="sr-only">Buscar na documentação</span>
          <Icone nome="buscar" tamanho={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fraca" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar na documentação"
            className="h-10 w-full rounded-[var(--radius-controle)] border border-borda bg-superficie pr-3 pl-9 text-sm text-tinta placeholder:text-fraca focus:border-acento focus:outline-none"
          />
        </label>
        <p className="mt-2 min-h-5 text-xs text-fraca" aria-live="polite">
          {termos.length ? (achadas.length ? `${achadas.length} ${achadas.length === 1 ? 'seção' : 'seções'}` : 'Nada encontrado') : ''}
        </p>
        <button type="button" onClick={() => setIndiceAberto((a) => !a)} aria-expanded={indiceAberto} className="mt-1 flex w-full items-center justify-between rounded-lg border border-borda px-3 py-2 text-sm font-semibold text-tinta lg:hidden">
          Índice
          <Icone nome="setaBaixo" tamanho={15} className={`transition-transform ${indiceAberto ? 'rotate-180' : ''}`} />
        </button>
        <div className={`mt-3 ${indiceAberto ? '' : 'max-lg:hidden'}`}>{indice}</div>
      </aside>

      {/* Texto */}
      <article className="min-w-0 pb-10">
        <header className="mb-10">
          <p className="text-sm font-semibold text-fraca">Documentação</p>
          <h1 className="mt-1 text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight font-extrabold tracking-[-0.03em]">Como usar o hipotetic</h1>
          <p className="mt-3 max-w-2xl text-suave">Tudo sobre como o site funciona, o que cada ferramenta faz e as dúvidas mais comuns.</p>
        </header>
        <div className="flex flex-col">
          {secoes.map((s, i) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-titulo`}
              hidden={termos.length > 0 && !achadas.includes(s)}
              className={`scroll-mt-24 py-8 ${i ? 'border-t border-borda' : 'pt-0'} [&_li]:mt-1.5 [&_p]:leading-relaxed [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5`}
            >
              {i === 0 || secoes[i - 1].grupo !== s.grupo ? <p className="mb-1 text-xs font-bold tracking-wider text-fraca uppercase">{s.grupo}</p> : null}
              <h2 id={`${s.id}-titulo`} className="mb-4 text-2xl">
                {s.titulo}
              </h2>
              <div className="text-[0.9375rem] text-texto">{s.conteudo}</div>
            </section>
          ))}
        </div>
      </article>

      {/* Nesta página */}
      <aside aria-labelledby="titulo-nesta-pagina" className="hidden xl:sticky xl:top-20 xl:block xl:self-start">
        <p id="titulo-nesta-pagina" className="mb-2 text-[0.6875rem] font-bold tracking-wider text-fraca uppercase">
          Nesta página
        </p>
        <ul className="flex flex-col border-l border-borda">
          {naPagina.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className={`-ml-px block border-l-2 py-1 pl-3 text-sm transition-colors ${s.id === atual ? 'border-tinta font-semibold text-tinta' : 'border-transparent text-suave hover:text-tinta'}`}>
                {s.titulo}
              </a>
              {s.id === atual && s.subtitulos ? (
                <ul className="mb-1">
                  {s.subtitulos.map((x) => (
                    <li key={x.id}>
                      <a href={`#${x.id}`} className="block py-0.5 pl-6 text-xs text-fraca hover:text-tinta">
                        {x.titulo}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
