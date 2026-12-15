import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BotaoAcao, useHistorico } from '../../componentes/editor/Comum'
import { DialogoBaixar, NomeEditavel, OpcoesCartoes } from '../../componentes/ferramenta/Baixar'
import { Icone } from '../../componentes/Icone'
import { Aviso, Botao, Caixa, Deslizante, Entrada, Progresso, SeloCategoria, Seletor } from '../../componentes/ui'
import { DESCRICAO_IMAGEM, EXTENSOES_IMAGEM, LIMITE_IMAGEM, ehSvg, rasterizarSvg } from '../../motores/imagem'
import { NEUTRO, ehNeutro, renderizarAjustes } from '../../motores/imagem/ajustes'
import { aplicarEfeitos, efeitosDe } from '../../motores/imagem/efeitos'
import { PADRAO_FUNDO, comporFundo, corNoPonto, desenharTraco, mascaraCheia, mascaraRetocada, mostrarRemovido, refinarMascara } from '../../motores/imagem/fundo'
import { apagarObjeto, mascaraDoFundo, prepararModelo, prepararSelecao, selecionarObjeto } from '../../motores/imagem/ia'
import { codificar } from '../../motores/imagem/nucleo'
import { baixarBlob, extensaoDe, formatarBytes, semExtensao } from '../../nucleo/arquivos'
import { useAlturaDaTela } from '../../nucleo/altura'
import { useEmEdicao } from '../../nucleo/edicao'
import { BotaoSalvarSair } from '../../componentes/editor/SalvarSair'
import { useProjetoSalvo } from '../../nucleo/projetos'
import { useSalvo } from '../../nucleo/salvo'
import { useRota } from '../../nucleo/roteador'
import { abrirPorCaminho } from '../catalogo'
import { ErroAmigavel, useTarefa } from '../../nucleo/tarefa'
import { CorDeFundo } from './_comum'
import { ListaCamadas, MenuAdicionar } from './_editor/Camadas'
import { ContextoTopicos, Painel } from './_editor/painel'
import { FORMAS, PADRAO_FORMA, estiloDa, formaDoArraste } from './_editor/formas'
import {
  GEOMETRIA,
  ajustarCaixaTexto,
  alturaCamada,
  bitmapDe,
  caixaGirada,
  canvasDesenho,
  maiorDentroGirado,
  migrar,
  novaCamadaDesenho,
  novaCamadaImagem,
  novaCamadaTexto,
  novaId,
  renderizarDocumento,
  temTratamento,
  tratarCamada,
  transformarBase,
  transformarCamada,
  transformarDesenho,
} from './_editor/documento'
import { Bloqueavel, BotaoSegmentar, BotaoSegmentarCamada, Escolhas, Grupo, PainelCamada, PainelEfeitos, PainelFiltros, PainelFormas, PainelFundo, PainelPincel, ajustesDoFiltro, nomeDaCamada } from './_editor/paineis'
import { PADRAO_CENSURA, caixaDoArraste } from './_editor/censura'
import { caixaDosCantos, cantosDaCaixa, cantosPx } from './_editor/perspectiva'
import { PADRAO_PINCEL, iniciarTraco, tamanhoDoCursor } from './_editor/pinceis'
import { Tela, ZOOM_MINIMO, zoomMaximo } from './_editor/Tela'
import { PreviaFavicon } from './_favicon/Previa'
import { DialogoExportarFavicon, InicioFavicon, PADRAO_EXPORTAR, PainelBiblioteca, PainelIcone, PainelLogo } from './_favicon/paineis'
import { analisarFundo, apararSobras, caixaDoPedaco, caixaEncaixada, pedacoInverso, tirarFundoLiso } from './_favicon/logo'
import { ICONES, PADRAO_ICONE, camadaDeIcone, camadaDeTexto, camadaDoFundo, recolorirIcone } from './_favicon/biblioteca'
import { LADO_DOC, gerarPacote, motivoSemSvg, svgDoDocumento } from './_favicon/motor'
import { m, t, tagIdioma, tn } from '../../i18n/index.js'

/*
 * Editor de imagem (organizado como os editores conhecidos — Photoshop
 * Express, Canva, Pixlr): à esquerda, a barra de ferramentas em grupos
 *   Foto      Filtros (Personalizado = ajustes de luz e cor) · Recortar · Girar · Tamanho
 *   Retoque   Remover fundo · Apagar objeto
 *   Criar     Texto · Formas · Desenhar
 *             Camadas
 * no meio a imagem e, à direita, as opções da ferramenta (ou da camada).
 *
 * Não há botão "Aplicar": o que se faz já vale e o Ctrl+Z desfaz. Recorte e
 * endireitar mostram a prévia e valem ao sair da ferramenta (ou Enter, ou
 * Baixar). A imagem-base nunca é reamostrada duas vezes: girar, espelhar,
 * recortar e mudar o tamanho se acumulam numa transformação só (`geo`).
 * Texto, formas, imagens e desenhos são camadas (as mesmas do editor de vídeo).
 */

const GRUPOS = [
  {
    id: 'foto',
    rotulo: m('Foto'),
    itens: [
      { id: 'filtros', rotulo: m('Filtros'), icone: 'filtro', base: true, dica: m('Cinema, vintage, P&B, frios, quentes e mais. Personalizado: luz, cor, tons e detalhe.') },
      { id: 'efeitos', rotulo: m('Efeitos'), icone: 'efeitos', base: true, dica: m('Combine até 4: óleo, grão, glitch, vazamento de luz, tilt-shift e mais.') },
      { id: 'recortar', rotulo: m('Recortar'), icone: 'recortar', base: true, dica: m('Escolha a área que fica.') },
      { id: 'girar', rotulo: m('Girar'), icone: 'girar', base: true, dica: m('Girar 90°, espelhar e endireitar.') },
      { id: 'tamanho', rotulo: m('Tamanho'), icone: 'regua', base: true, dica: m('Redimensionar a imagem.') },
    ],
  },
  {
    id: 'retoque',
    rotulo: m('Retoque'),
    itens: [
      { id: 'fundo', rotulo: m('Remover fundo'), icone: 'borracha', base: true, dica: m('Tira o fundo e troca por cor, desfoque ou imagem.') },
      { id: 'desfocar', rotulo: m('Desfocar fundo'), icone: 'abertura', base: true, dica: m('A IA acha a pessoa ou o objeto e desfoca o resto; dá para retocar.') },
      { id: 'apagar', rotulo: m('Apagar objeto'), icone: 'magica', base: true, dica: m('Circule (ou pinte) o que quer tirar: o que estava atrás volta.') },
    ],
  },
  {
    id: 'criar',
    rotulo: m('Criar'),
    itens: [
      { id: 'texto', rotulo: m('Texto'), icone: 'tipo', dica: m('Clique na imagem para escrever.') },
      { id: 'formas', rotulo: m('Formas'), icone: 'formas', dica: m('Arraste na imagem para desenhar a forma.') },
      { id: 'pincel', rotulo: m('Desenhar'), icone: 'pincel', dica: m('Pincéis e borracha numa camada própria, e censura (pixelar, desfocar, tarja).') },
    ],
  },
  { id: 'organizar', rotulo: m('Organizar'), itens: [{ id: 'camadas', rotulo: m('Camadas'), icone: 'camadas', dica: m('Ordem, visibilidade e opções de cada camada.') }] },
]
/** Modo favicon (gerador de favicon): o mesmo editor, com as ferramentas de ícone. */
const DO_EDITOR = Object.fromEntries(GRUPOS.flatMap((g) => g.itens).map((f) => [f.id, f]))
const GRUPOS_FAVICON = [
  {
    id: 'favicon',
    rotulo: m('Favicon'),
    itens: [
      { id: 'logo', rotulo: m('Logo'), icone: 'imagemMais', dica: m('Sua logo: tirar o fundo (branco ou outra cor sai com um clique) e encaixar no ícone.') },
      { id: 'icone', rotulo: m('Fundo'), icone: 'retanguloArredondado', dica: m('Fundo do ícone: transparente, cor ou degradê; quadrado, arredondado ou círculo; borda.') },
      { id: 'biblioteca', rotulo: m('Biblioteca'), icone: 'galeria', dica: m('Ícones, letras, símbolos e paletas de cores.') },
    ],
  },
  { id: 'criar', rotulo: m('Criar'), itens: [DO_EDITOR.texto, DO_EDITOR.formas, DO_EDITOR.pincel] },
  {
    id: 'organizar',
    rotulo: m('Organizar'),
    itens: [DO_EDITOR.camadas],
  },
]
const FERRAMENTAS = [...GRUPOS, ...GRUPOS_FAVICON].flatMap((g) => g.itens).filter((x, i, l) => l.findIndex((y) => y.id === x.id) === i)
const NOME_FERRAMENTA = Object.fromEntries(FERRAMENTAS.map((f) => [f.id, f.rotulo]))
const TITULO_PAINEL = { pincel: m('Desenhar') }
const PROPORCOES = [
  { id: 'livre', rotulo: m('Livre'), valor: null },
  { id: '1:1', rotulo: '1:1', valor: 1 },
  { id: '4:5', rotulo: '4:5', valor: 4 / 5 },
  { id: '4:3', rotulo: '4:3', valor: 4 / 3 },
  { id: '3:2', rotulo: '3:2', valor: 3 / 2 },
  { id: '16:9', rotulo: '16:9', valor: 16 / 9 },
  { id: '9:16', rotulo: '9:16', valor: 9 / 16 },
]
export const REDES = [
  { id: 'ig-quadrado', nome: m('Instagram · post quadrado'), w: 1080, h: 1080 },
  { id: 'ig-retrato', nome: m('Instagram · post retrato'), w: 1080, h: 1350 },
  { id: 'ig-story', nome: m('Stories, Reels e TikTok'), w: 1080, h: 1920 },
  { id: 'yt-miniatura', nome: m('YouTube · miniatura'), w: 1280, h: 720 },
  { id: 'fb-post', nome: m('Facebook · post'), w: 1200, h: 630 },
  { id: 'x-post', nome: m('X · post'), w: 1600, h: 900 },
  { id: 'li-post', nome: m('LinkedIn · post'), w: 1200, h: 627 },
  { id: 'perfil', nome: m('Foto de perfil'), w: 800, h: 800 },
  { id: 'fullhd', nome: m('Full HD'), w: 1920, h: 1080 },
]
const ZOOMS = [0.25, 0.5, 1, 2, 4, 8, 16, 32]
const PREVIA_MAX = 1800 // lado maior da prévia (px)
const ALTA_MAX = 8192 // lado maior da prévia de alta resolução (zoom alto)
const LADO_MASCARA = 2048 // resolução máxima da máscara do fundo guardada no projeto

/** O que fica guardado no projeto sobre o fundo (tudo entra no Ctrl+Z). */
const FUNDO_DOC = {
  mascara: null, // Blob (PNG, alfa = o que fica) | null = nada removido pela IA
  automatico: false,
  contorno: 0,
  limpar: 0,
  borda: 0,
  fundo: 'transparente',
  cor: '#ffffff',
  desfoque: 20,
  imagem: null,
  desfoqueImagem: 0,
  tracos: [],
  chaveAtiva: false,
  corChave: '#00b140',
  toleranciaChave: 0.15,
  suavidadeChave: 0.08,
}
/** Escolhas da ferramenta (não mudam a imagem: não entram no Ctrl+Z). */
const FUNDO_UI = { pincel: null, tamanhoPincel: null, varinhaAcao: 'apagar', tolerancia: 30, contiguo: true }
const CHEIA = typeof OffscreenCanvas === 'undefined' ? null : mascaraCheia()

const canvas = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
const limitar = (v, a, b) => Math.min(b, Math.max(a, v))
/** Apagar objeto: há algo selecionado depois do último Limpar? */
const temSelecao = (pt) => {
  if (!pt?.tracos.length) return false
  const i = pt.tracos.findLastIndex((t) => t.limpar)
  return i < pt.tracos.length - 1
}
/** Canvas/bitmap → PNG (para guardar no projeto). */
async function paraBlob(fonte) {
  if (fonte.convertToBlob) return fonte.convertToBlob({ type: 'image/png' })
  if (fonte.toBlob) return new Promise((ok) => fonte.toBlob(ok, 'image/png'))
  const c = canvas(fonte.width, fonte.height)
  c.getContext('2d').drawImage(fonte, 0, 0)
  return c.convertToBlob({ type: 'image/png' })
}
/** Duas transformações afins do canvas, uma depois da outra (primeiro m1, depois m2). */
function compor(m2, m1) {
  const [a2, b2, c2, d2, e2, f2] = m2
  const [a1, b1, c1, d1, e1, f1] = m1
  return [a2 * a1 + c2 * b1, b2 * a1 + d2 * b1, a2 * c1 + c2 * d1, b2 * c1 + d2 * d1, a2 * e1 + c2 * f1 + e2, b2 * e1 + d2 * f1 + f2]
}

const corBaseDe = (formato) => (formato === 'jpg' ? 'jpg' : formato)
/** Camadas que são uma máscara pintada do tamanho da imagem (desenho e censura com pincel). */
const ehMascara = (c) => c?.tipo === 'desenho' || (c?.tipo === 'censura' && c.forma === 'pincel')

export default function EditorImagem({ modo = 'imagem' } = {}) {
  const favicon = modo === 'favicon'
  const [p, setP, pPronto] = useSalvo('projeto', null) // { nome, base: Blob, geo, w, h, ajustes, filtro, personalizado, camadas, tipo, fundo, baseOculta, baseBloqueada }
  useEmEdicao(Boolean(p))
  const historico = useHistorico(p, setP, Boolean(p))
  const [baseBitmap, setBaseBitmap] = useState(null)
  const [previa, setPrevia] = useState(null)
  const [previaAlta, setPreviaAlta] = useState(null) // { canvas, versao }
  const [versaoPrevia, setVersaoPrevia] = useState(0)
  // Página do editor (/image/crop, /image/remove-background…): abre já na ferramenta dela.
  const { caminho } = useRota()
  const [atalho] = useState(() => abrirPorCaminho(caminho))
  // Tudo o que a pessoa escolheu nas ferramentas também fica salvo: saiu e voltou, está igual.
  const [ferramenta, setFerramenta] = useSalvo('ferramenta', atalho?.ferramenta ?? 'filtros')
  useEffect(() => {
    if (ferramenta === 'marca') return setFerramenta('filtros') // o removedor de marca d'água saiu
    if (ferramenta === 'exportar' || ferramenta === 'revisar') return setFerramenta('camadas') // exportar virou a janela do botão Exportar; o Revisar saiu (revisa-se na prévia ao vivo)
    if (modo === 'favicon' && (ferramenta === 'filtros' || ferramenta === 'efeitos')) return setFerramenta('camadas') // não fazem sentido num favicon
    if (ferramenta !== 'censurar') return
    setFerramenta('pincel')
    setTopicosSalvosRef.current?.((x) => ({ ...(x ?? {}), pincel: 'censura' }))
  }, [ferramenta, setFerramenta])
  const setTopicosSalvosRef = useRef(null)
  const [topicosSalvos, setTopicosSalvos] = useSalvo('topicos', {}) // último tópico aberto de cada ferramenta
  setTopicosSalvosRef.current = setTopicosSalvos
  const [verAjustes, setVerAjustes] = useSalvo('verAjustes', false) // Filtros → Personalizado: os ajustes à mão
  const [rascunho, setRascunho, rascunhoPronto] = useSalvo('rascunho', null) // recorte / girar / tamanho (prévia antes de valer)
  const [selecionada, setSelecionada] = useState(null)
  const [editandoCamada, setEditandoCamada] = useState(null) // id: o painel da direita mostra as opções dela
  const [focarTexto, setFocarTexto] = useState(null)
  const [zoom, setZoom] = useState('ajustar')
  const [escalaAtual, setEscalaAtual] = useState(1)
  const [mao, setMao] = useState(false)
  const [pincel, setPincel] = useSalvo('pincel', PADRAO_PINCEL)
  const [tamanhoApagar, setTamanhoApagar] = useSalvo('tamanhoApagar', 40)
  const [pinturaSalva, setPinturaSalva, pinturaSalvaPronta] = useSalvo('pinturaApagar', null) // { blob, w, h }: o que está pintado no apagar objeto
  const [pintura, setPintura] = useState(null) // máscara do "apagar objeto": { canvas, ctx, sujo, ouvir, tracos, refeitos }
  const [, setVersaoPintura] = useState(0)
  const [modoApagar, setModoApagar] = useSalvo('modoApagar', 'laco') // 'laco': circular o objeto (IA encaixa) · 'pincel': pintar à mão
  const [estadoSelecao, setEstadoSelecao] = useState(null) // null | 'preparando' | 'pronta' | 'selecionando' | 'erro' | 'grande'
  const [iaApagar, setIaApagar] = useSalvo('iaApagar', true) // a IA completa a seleção (no laço e no pincel)
  const [detectando, setDetectando] = useState(0) // seleções que a IA ainda está completando
  const deteccoes = useRef(new Set()) // AbortControllers das detecções em andamento
  const versaoSalvaPintura = useRef(0)
  const [objetoRecorte, setObjetoRecorte] = useState(false) // Recortar: clicar no objeto e a IA encaixa a caixa nele
  const [detectandoRecorte, setDetectandoRecorte] = useState(false)
  const [avisoRecorte, setAvisoRecorte] = useState(null) // null | 'nada' | 'erro'
  const ctrlRecorte = useRef(null)
  const [distorcendo, setDistorcendo] = useState(null) // id da camada com os cantos de distorcer à mostra
  const [fundoUi, setFundoUi] = useSalvo('fundoUi', FUNDO_UI)
  const [contaGotas, setContaGotas] = useState(null) // null | { alvo: 'fundo' } | { alvo: 'camada', id }
  const [soltandoArquivo, setSoltandoArquivo] = useState(false)
  const [baixando, setBaixando] = useState(null)
  const [estimativa, setEstimativa] = useState(null)
  const [erro, setErro] = useState(null)
  const [aplicando, setAplicando] = useState(false)
  const [estiloForma, setEstiloForma] = useSalvo('estiloForma', PADRAO_FORMA)
  const [estiloCensura, setEstiloCensura] = useSalvo('estiloCensura', PADRAO_CENSURA) // a próxima censura sai assim
  const [pincelCensura, setPincelCensura] = useSalvo('pincelCensura', { tamanho: 60, apagar: false })
  const [formaNova, setFormaNova] = useState(null) // forma sendo arrastada (vira camada ao soltar)
  const tarefaIa = useTarefa()
  const tarefaCamada = useTarefa() // tirar o fundo de uma camada de imagem
  // Favicon: opções da exportação, do próximo ícone da biblioteca, a mestre (prévia ao vivo) e o código gerado
  const [exportarFav, setExportarFav] = useSalvo('faviconExportar', PADRAO_EXPORTAR)
  const [opIcone, setOpIcone] = useSalvo('opIcone', PADRAO_ICONE)
  const tarefaFav = useTarefa()
  const [htmlFav, setHtmlFav] = useState('')
  const [mestre, setMestre] = useState(null)
  const [margemLogo, setMargemLogo] = useSalvo('margemLogo', 0.06)
  const [analiseLogo, setAnaliseLogo] = useState(null) // como é o fundo da logo (ferramenta Logo)
  const [exportandoFav, setExportandoFav] = useState(false) // janela de exportar aberta
  const entrada = useRef(null)
  const entradaCamada = useRef(null)
  const raiz = useRef(null)

  const mudar = useCallback((d) => setP((x) => (x ? { ...x, ...(typeof d === 'function' ? d(x) : d) } : x)), [setP])
  const camadas = useMemo(() => p?.camadas ?? [], [p?.camadas])
  // Prévia de uma camada de imagem com os filtros e efeitos dela (null: sem tratamento)
  const tratarNaTela = useCallback((c) => (temTratamento(c) ? (cv) => tratarCamada(cv, c) : null), [])

  // Projeto salvo pela versão antiga (textos soltos) → camadas.
  useEffect(() => {
    if (p && !p.camadas) setP(migrar(p))
  }, [p, setP])

  /* ─── Altura: o editor ocupa o resto da janela (o cabeçalho do site fica); a página não rola ─ */
  const altura = useAlturaDaTela(raiz)

  /* ─── Base → bitmap (com a geometria acumulada) → prévia ───────────── */
  useEffect(() => {
    if (!p?.base) {
      setBaseBitmap(null)
      return undefined
    }
    let vivo = true
    createImageBitmap(p.base).then((b) => vivo && setBaseBitmap(b))
    return () => {
      vivo = false
    }
  }, [p?.base])
  const geoM = p?.geo?.m
  const bitmap = useMemo(() => {
    if (!baseBitmap || !p) return null
    if (!geoM) return baseBitmap.width === p.w && baseBitmap.height === p.h ? baseBitmap : transformarBase(baseBitmap, { m: [p.w / baseBitmap.width, 0, 0, p.h / baseBitmap.height, 0, 0], W2: p.w, H2: p.h })
    return transformarBase(baseBitmap, { m: geoM, W2: p.w, H2: p.h })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBitmap, geoM, p?.w, p?.h])
  // Tamanho original: o da foto na resolução de origem (desfaz só a escala de redimensionamentos anteriores).
  const tamanhoOriginal = useMemo(() => {
    if (!p || !baseBitmap) return null
    if (!geoM) return { w: baseBitmap.width, h: baseBitmap.height }
    const kx = Math.hypot(geoM[0], geoM[2]) || 1
    const ky = Math.hypot(geoM[1], geoM[3]) || 1
    return { w: Math.max(1, Math.round(p.w / kx)), h: Math.max(1, Math.round(p.h / ky)) }
  }, [p?.w, p?.h, geoM, baseBitmap]) // eslint-disable-line react-hooks/exhaustive-deps
  const reduzida = useRef(null)
  const [miniCamada, setMiniCamada] = useState(null) // { chave, canvas }: a camada de imagem que os Filtros/Efeitos estão tratando
  const arquivoAlvo = (ferramenta === 'filtros' || ferramenta === 'efeitos') && selecionada ? p?.camadas?.find((c) => c.id === selecionada && c.tipo === 'imagem')?.arquivo : null
  useEffect(() => {
    if (!arquivoAlvo) return undefined
    let vivo = true
    createImageBitmap(arquivoAlvo).then((b) => {
      if (!vivo) return
      const k = Math.min(1, 600 / Math.max(b.width, b.height))
      const c = canvas(b.width * k, b.height * k)
      const ctx = c.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(b, 0, 0, c.width, c.height)
      b.close()
      setMiniCamada((m) => ({ chave: (m?.chave ?? 0) + 1, canvas: c }))
    })
    return () => {
      vivo = false
    }
  }, [arquivoAlvo])
  const [versaoReduzida, setVersaoReduzida] = useState(0)
  useEffect(() => {
    if (!bitmap) return
    const k = Math.min(1, PREVIA_MAX / Math.max(bitmap.width, bitmap.height))
    const c = canvas(bitmap.width * k, bitmap.height * k)
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, c.width, c.height)
    reduzida.current = c
    setVersaoReduzida((v) => v + 1)
  }, [bitmap])

  /* ─── Remover fundo: estado do projeto (vale na hora, entra no Ctrl+Z) ─ */
  const fundo = useMemo(() => ({ ...FUNDO_DOC, ...p?.fundo }), [p?.fundo])
  const fundoAtivo = Boolean(p?.fundo && (p.fundo.mascara || p.fundo.tracos?.length || p.fundo.chaveAtiva))
  const naMascara = ferramenta === 'fundo' || ferramenta === 'desfocar' // as duas ferramentas mexem na mesma máscara
  const usarMascara = fundoAtivo || naMascara
  const mudarFundo = useCallback((d) => mudar((x) => ({ fundo: { ...FUNDO_DOC, ...x.fundo, ...(typeof d === 'function' ? d({ ...FUNDO_DOC, ...x.fundo }) : d) } })), [mudar])
  const [mascaraDecodificada, setMascaraDecodificada] = useState(null) // { blob, bmp }
  useEffect(() => {
    const blob = p?.fundo?.mascara
    if (!blob || mascaraDecodificada?.blob === blob) return undefined
    let vivo = true
    bitmapDe(blob).then((bmp) => vivo && setMascaraDecodificada({ blob, bmp }))
    return () => {
      vivo = false
    }
  }, [p?.fundo?.mascara, mascaraDecodificada])
  const mascaraBase = !p?.fundo?.mascara ? CHEIA : mascaraDecodificada?.blob === p.fundo.mascara ? mascaraDecodificada.bmp : null
  const mascaraRefinada = useMemo(
    () => (usarMascara && mascaraBase ? refinarMascara(mascaraBase, { contorno: fundo.contorno, limpar: fundo.limpar }) : null),
    [usarMascara, mascaraBase, fundo.contorno, fundo.limpar],
  )
  const retoque = useRef(null) // { refinada, tracos, fonte, chave, canvas }
  const tracoAtual = useRef(null)
  const [versaoRetoque, setVersaoRetoque] = useState(0)
  const chaveFundo = fundo.chaveAtiva ? { cor: fundo.corChave, tolerancia: fundo.toleranciaChave, suavidade: fundo.suavidadeChave } : null
  const mascaraFinal = () => {
    if (!mascaraRefinada || !p || !bitmap) return null
    const tracos = fundo.tracos
    const chave = JSON.stringify(chaveFundo)
    const r = retoque.current
    if (!r || r.refinada !== mascaraRefinada || r.tracos !== tracos || r.fonte !== bitmap || r.chave !== chave) {
      retoque.current = { refinada: mascaraRefinada, tracos, fonte: bitmap, chave, canvas: mascaraRetocada(mascaraRefinada, tracos, p.w, p.h, bitmap, chaveFundo) }
    }
    return retoque.current.canvas
  }
  const [imagemFundo, setImagemFundo] = useState(null)
  const blobFundo = fundo.fundo === 'imagem' ? fundo.imagem : null
  useEffect(() => {
    if (!blobFundo) return setImagemFundo(null)
    let vivo = true
    createImageBitmap(blobFundo).then(
      (b) => vivo && setImagemFundo(b),
      () => vivo && setImagemFundo(null),
    )
    return () => {
      vivo = false
    }
  }, [blobFundo])

  /** O que a tela mostra da base (com fundo trocado e ajustes) a partir de `fonte`. */
  const revelando = naMascara && fundoUi.pincel === 'recuperar'
  const comporPrevia = (fonte) => {
    const m = usarMascara ? mascaraFinal() : null
    let f = fonte
    if (m) {
      f = comporFundo(fonte, m, fundo, imagemFundo)
      // O que saiu não aparece; só com o Revelar ativo ele fica apagadinho, para saber onde pintar.
      if (revelando) mostrarRemovido(f, fonte, m)
    }
    return aplicarEfeitos(renderizarAjustes(f, p?.ajustes ?? NEUTRO), efeitosDe(p))
  }
  const depsPrevia = [versaoReduzida, p?.ajustes, p?.efeito, p?.efeitos, mascaraRefinada, p?.fundo, naMascara, revelando, versaoRetoque, imagemFundo]
  useEffect(() => {
    if (!reduzida.current) return undefined
    const rodar = () => {
      setPrevia(comporPrevia(reduzida.current))
      setVersaoPrevia((v) => v + 1)
    }
    const q = requestAnimationFrame(rodar)
    return () => cancelAnimationFrame(q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, depsPrevia)

  // Zoom alto: a prévia reduzida não basta — calcula a de alta resolução (com atraso).
  const precisaAlta = Boolean(p && previa && escalaAtual * p.w > previa.width * 1.05)
  useEffect(() => {
    if (!precisaAlta || !bitmap) {
      setPreviaAlta(null)
      return undefined
    }
    if (previaAlta?.versao === versaoPrevia) return undefined
    const t = setTimeout(() => {
      const k = Math.min(1, ALTA_MAX / Math.max(bitmap.width, bitmap.height))
      let fonte = bitmap
      if (k < 1) {
        fonte = canvas(bitmap.width * k, bitmap.height * k)
        const ctx = fonte.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(bitmap, 0, 0, fonte.width, fonte.height)
      }
      setPreviaAlta({ canvas: comporPrevia(fonte), versao: versaoPrevia })
    }, 350)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [precisaAlta, versaoPrevia, bitmap])
  const alta = previaAlta?.versao === versaoPrevia ? previaAlta.canvas : null

  /* ─── Camadas: imagens (URLs) e desenhos (canvas) ───────────────────── */
  const urls = useRef(new Map()) // Blob → URL
  const fontes = useMemo(() => {
    const mapa = new Map()
    for (const c of camadas) {
      if (c.tipo !== 'imagem' || !c.arquivo) continue
      if (!urls.current.has(c.arquivo)) urls.current.set(c.arquivo, URL.createObjectURL(c.arquivo))
      mapa.set(c.id, { url: urls.current.get(c.arquivo), arquivo: c.arquivo })
    }
    return mapa
  }, [camadas])
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const desenhos = useRef(new Map()) // id → { canvas, arquivo }
  const [versaoDesenhos, setVersaoDesenhos] = useState(0)
  useEffect(() => {
    if (!p) return
    let vivo = true
    const ids = new Set()
    for (const c of camadas) {
      if (!ehMascara(c)) continue
      ids.add(c.id)
      const atual = desenhos.current.get(c.id)
      const tamanhoCerto = atual && Math.abs(atual.canvas.width / atual.canvas.height - p.w / p.h) < 0.01
      if (atual && atual.arquivo === c.arquivo && tamanhoCerto) continue
      const cv = atual && tamanhoCerto ? atual.canvas : canvasDesenho(p.w, p.h)
      desenhos.current.set(c.id, { canvas: cv, arquivo: c.arquivo })
      const ctx = cv.getContext('2d')
      if (!c.arquivo) {
        ctx.clearRect(0, 0, cv.width, cv.height)
        desenhos.current.get(c.id).versao = Date.now()
        setVersaoDesenhos((v) => v + 1)
      } else {
        bitmapDe(c.arquivo).then((b) => {
          if (!vivo || desenhos.current.get(c.id)?.arquivo !== c.arquivo) return
          ctx.clearRect(0, 0, cv.width, cv.height)
          ctx.drawImage(b, 0, 0, cv.width, cv.height)
          desenhos.current.get(c.id).versao = Date.now()
          setVersaoDesenhos((v) => v + 1)
        })
      }
    }
    for (const id of [...desenhos.current.keys()]) if (!ids.has(id)) desenhos.current.delete(id)
    return () => {
      vivo = false
    }
  }, [camadas, p?.w, p?.h, Boolean(p)]) // eslint-disable-line react-hooks/exhaustive-deps

  // Texto: a caixa acompanha o que está escrito (ver ajustarCaixaTexto)
  const mudarCamada = useCallback((id, d) => mudar((x) => ({ camadas: (x.camadas ?? []).map((c) => (c.id === id ? ajustarCaixaTexto(c, { ...c, ...d }, d, x.w, x.h) : c)) })), [mudar])
  const adicionarCamada = (c, editar = true) => {
    mudar((x) => ({ camadas: [...(x.camadas ?? []), c] }))
    setSelecionada(c.id)
    if (editar) setEditandoCamada(c.id)
  }
  const adicionarTexto = (x, y) => {
    if (favicon) {
      const nova = camadaDeTexto(t('Texto'), { tamanho: 0.2, cor: camadas.some((k) => k.fundoIcone) ? '#ffffff' : '#111827' })
      const h = alturaCamada(nova, LADO_DOC, LADO_DOC) / LADO_DOC
      const c = { ...nova, x: Math.min(1 - nova.w, Math.max(0, (x ?? 0.5) - nova.w / 2)), y: Math.min(1 - h, Math.max(0, (y ?? 0.5) - h / 2)) }
      adicionarCamada(c)
      setFocarTexto(c.id)
      return
    }
    const c = novaCamadaTexto(x ?? 0.25, y ?? 0.45)
    adicionarCamada(c)
    setFocarTexto(c.id)
  }
  const adicionarDesenho = () => {
    const c = novaCamadaDesenho(camadas.filter((x) => x.tipo === 'desenho').length + 1)
    desenhos.current.set(c.id, { canvas: canvasDesenho(p.w, p.h), arquivo: null })
    adicionarCamada(c, false)
    return c
  }
  const adicionarImagens = async (lista, nome) => {
    const imagens = [...(lista ?? [])].filter((a) => a.type?.startsWith('image/') || /\.(png|jpe?g|webp|avif|gif|bmp|svg)$/i.test(a.name ?? ''))
    if (!imagens.length) return
    for (const a of imagens) {
      try {
        const arquivo = (await ehSvg(a)) ? await rasterizarSvg(a, 2).then((f) => paraBlob(f)) : a
        const b = await bitmapDe(arquivo)
        adicionarCamada(novaCamadaImagem(arquivo, b.width, b.height, p.w, p.h, nome ?? (semExtensao(a.name ?? '') || t('Imagem'))))
      } catch {
        setErro(t('Não foi possível abrir essa imagem.'))
      }
    }
  }

  /* Colar (Ctrl+V) ou soltar uma imagem em cima do editor: vira uma camada. */
  const colar = useRef(null)
  colar.current = (e) => {
    const alvo = e.target
    if (alvo?.closest?.('input, textarea, [contenteditable]') || document.querySelector('dialog[open]')) return
    const arquivos = [...(e.clipboardData?.files ?? [])].filter((a) => a.type.startsWith('image/'))
    if (!arquivos.length) return
    e.preventDefault()
    if (p) adicionarImagens(arquivos, arquivos.length === 1 ? t('Imagem colada') : undefined)
    else abrir(arquivos)
  }
  useEffect(() => {
    const f = (e) => colar.current(e)
    addEventListener('paste', f)
    return () => removeEventListener('paste', f)
  }, [])
  const temArquivos = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files')
  const soltura = {
    onDragOver: (e) => {
      if (!temArquivos(e)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      if (!soltandoArquivo) setSoltandoArquivo(true)
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setSoltandoArquivo(false)
    },
    onDrop: (e) => {
      if (!temArquivos(e)) return
      e.preventDefault()
      setSoltandoArquivo(false)
      if (p) adicionarImagens(e.dataTransfer.files)
      else abrir(e.dataTransfer.files)
    },
  }

  /* Conta-gotas: pega a cor do ponto clicado (na camada, a cor da própria imagem dela). */
  /*
   * Conta-gotas: a cor do ponto, do mesmo jeito para a lupa (passando o mouse)
   * e para o clique. Camada: a imagem dela é lida uma vez, ao ligar.
   */
  const camadaGotas = useRef(null) // { id, bmp }
  useEffect(() => {
    if (contaGotas?.alvo !== 'camada') return undefined
    const c = camadas.find((x) => x.id === contaGotas.id)
    if (!c?.arquivo || camadaGotas.current?.id === c.id) return undefined
    let vivo = true
    bitmapDe(c.arquivo).then((bmp) => vivo && (camadaGotas.current = { id: c.id, bmp }))
    return () => {
      vivo = false
    }
  }, [contaGotas]) // eslint-disable-line react-hooks/exhaustive-deps
  const corDoAlvo = (alvo, pt, bmpCamada) => {
    if (!alvo || !bitmap) return null
    if (alvo.alvo === 'fundo') return corNoPonto(bitmap, pt.x, pt.y)
    if (alvo.alvo === 'pincel') {
      // Desenhar: a cor como ela aparece na tela (com filtros, ajustes e fundo trocado).
      const visor = raiz.current?.querySelector('canvas[data-visor]')
      const fonte = visor?.width ? visor : bitmap
      return corNoPonto(fonte, (pt.x / p.w) * fonte.width, (pt.y / p.h) * fonte.height)
    }
    const c = camadas.find((x) => x.id === alvo.id)
    if (!c?.arquivo || !bmpCamada) return corNoPonto(bitmap, pt.x, pt.y)
    const bmp = bmpCamada
    // Ponto do quadro → ponto da imagem da camada (desfaz posição, giro, espelho e recorte).
    const L = c.w * p.w
    const A = c.h * p.h
    const a = (-(c.girar ?? 0) * Math.PI) / 180
    const dx = pt.x - (c.x * p.w + L / 2)
    const dy = pt.y - (c.y * p.h + A / 2)
    let lx = dx * Math.cos(a) - dy * Math.sin(a)
    let ly = dx * Math.sin(a) + dy * Math.cos(a)
    if (c.espelharH) lx = -lx
    if (c.espelharV) ly = -ly
    const u = (lx + L / 2) / L
    const v = (ly + A / 2) / A
    const r = c.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 && !c.cantos ? corNoPonto(bmp, (r.x + u * r.w) * bmp.width, (r.y + v * r.h) * bmp.height) : corNoPonto(bitmap, pt.x, pt.y)
  }
  /** Lupa do conta-gotas: a cor sob o mouse. */
  const amostrarCor = (pt) => corDoAlvo(contaGotas, pt, contaGotas?.alvo === 'camada' && camadaGotas.current?.id === contaGotas.id ? camadaGotas.current.bmp : null)
  const aoContaGotas = async (pt) => {
    const alvo = contaGotas
    setContaGotas(null)
    if (!pt || !alvo || !bitmap) return
    if (alvo.alvo === 'fundo') return mudarFundo({ corChave: corDoAlvo(alvo, pt), chaveAtiva: true })
    if (alvo.alvo === 'pincel') return setPincel((x) => ({ ...x, cor: corDoAlvo(alvo, pt) }))
    const c = camadas.find((x) => x.id === alvo.id)
    if (!c?.arquivo) return
    const bmp = camadaGotas.current?.id === c.id ? camadaGotas.current.bmp : await bitmapDe(c.arquivo)
    mudarCamada(c.id, { semFundo: 'cor', corChave: corDoAlvo(alvo, pt, bmp) })
  }

  /** Translada uma camada (com ou sem cantos) em px do quadro. */
  const deslocarCamada = (c, dx, dy) => (c.cantos ? { cantos: c.cantos.map(([x, y]) => [x + dx / p.w, y + dy / p.h]) } : { x: c.x + dx / p.w, y: c.y + dy / p.h })
  /** Caixa (px) que a camada ocupa no quadro. */
  const caixaDaCamada = (c) => (c.cantos ? caixaDosCantos(cantosPx(c.cantos, p.w, p.h)) : { x: c.x * p.w, y: c.y * p.h, w: c.w * p.w, h: alturaCamada(c, p.w, p.h) })
  /**
   * Troca o arquivo de uma camada de imagem por uma versão tratada do ORIGINAL (sem fundo).
   * sub: o pedaço do original que o novo arquivo mostra (as sobras transparentes aparadas);
   * a caixa muda para a logo ficar exatamente no mesmo lugar da tela.
   */
  const trocarArquivoCamada = (c, arquivo, sub, extra = {}) => {
    const cheio = c.aparado ? caixaDoPedaco(c, pedacoInverso(c.aparado), p.w, p.h) : { x: c.x, y: c.y, w: c.w, h: c.h }
    const caixa = sub ? caixaDoPedaco({ ...c, ...cheio }, sub, p.w, p.h) : cheio
    mudarCamada(c.id, { arquivo, arquivoOriginal: c.arquivoOriginal ?? c.arquivo, aparado: sub, ...caixa, ...extra })
  }
  const acoesCamada = {
    filtrosDaCamada: favicon ? undefined : (id) => {
      setSelecionada(id)
      escolher('filtros')
    },
    ordem: (id, dir) =>
      mudar((x) => {
        const l = [...x.camadas]
        const i = l.findIndex((c) => c.id === id)
        const j = limitar(i + dir, 0, l.length - 1)
        ;[l[i], l[j]] = [l[j], l[i]]
        return { camadas: l }
      }),
    duplicar: (id) => {
      const c = camadas.find((x) => x.id === id)
      if (!c) return
      const copia = { ...c, id: novaId(), nome: t('{nome} (cópia)', { nome: c.nome }), ...(ehMascara(c) ? {} : deslocarCamada(c, p.w * 0.02, p.h * 0.02)) }
      if (ehMascara(c)) {
        const cv = canvasDesenho(p.w, p.h)
        const orig = desenhos.current.get(c.id)?.canvas
        if (orig) cv.getContext('2d').drawImage(orig, 0, 0, cv.width, cv.height)
        desenhos.current.set(copia.id, { canvas: cv, arquivo: c.arquivo })
      }
      mudar((x) => {
        const l = [...x.camadas]
        l.splice(l.findIndex((k) => k.id === id) + 1, 0, copia)
        return { camadas: l }
      })
      setSelecionada(copia.id)
      if (editandoCamada) setEditandoCamada(copia.id)
    },
    excluir: (id) => {
      mudar((x) => ({ camadas: x.camadas.filter((c) => c.id !== id) }))
      setSelecionada(null)
      setEditandoCamada((e) => (e === id ? null : e))
    },
    limparDesenho: (id) => {
      const e = desenhos.current.get(id)
      e?.canvas.getContext('2d').clearRect(0, 0, e.canvas.width, e.canvas.height)
      if (e) e.arquivo = null
      mudarCamada(id, { arquivo: null })
    },
    centroHorizontal: () => {
      const c = camadas.find((x) => x.id === idNoPainel)
      if (!c) return
      const b = caixaDaCamada(c)
      mudarCamada(c.id, deslocarCamada(c, p.w / 2 - (b.x + b.w / 2), 0))
    },
    centroVertical: () => {
      const c = camadas.find((x) => x.id === idNoPainel)
      if (!c) return
      const b = caixaDaCamada(c)
      mudarCamada(c.id, deslocarCamada(c, 0, p.h / 2 - (b.y + b.h / 2)))
    },
    /** Liga a distorção: os cantos começam onde a camada está (com o giro dela). */
    distorcer: favicon ? undefined : () => {
      const c = camadas.find((x) => x.id === idNoPainel)
      if (!c) return
      if (!c.cantos) {
        const q = cantosDaCaixa(c.x * p.w, c.y * p.h, c.w * p.w, alturaCamada(c, p.w, p.h), c.girar ?? 0)
        mudarCamada(c.id, { cantos: q.map(([x, y]) => [x / p.w, y / p.h]), modoCantos: c.modoCantos ?? 'livre' })
      }
      setSelecionada(c.id)
      setDistorcendo(c.id)
    },
    /** Sai da distorção: a camada continua distorcida, com a seleção normal (mover, redimensionar, girar). */
    concluirDistorcao: () => setDistorcendo(null),
    /** Desliga: a camada volta reta, centrada onde os cantos estavam. */
    semDistorcao: () => {
      const c = camadas.find((x) => x.id === idNoPainel)
      if (!c?.cantos) return
      const b = caixaDosCantos(cantosPx(c.cantos, p.w, p.h))
      const A = alturaCamada(c, p.w, p.h)
      mudarCamada(c.id, { cantos: null, girar: 0, x: (b.x + b.w / 2 - (c.w * p.w) / 2) / p.w, y: (b.y + b.h / 2 - A / 2) / p.h })
      setDistorcendo(null)
    },
    /** Tira o fundo da imagem da camada (remover fundo automático). O original fica guardado. */
    segmentar: (id) =>
      tarefaCamada.executar(async ({ progresso, sinal }) => {
        const c = camadas.find((x) => x.id === id)
        if (!c?.arquivo) return false
        const bmp = await bitmapDe(c.arquivoOriginal ?? c.arquivo) // de novo: parte do original
        const mascara = await mascaraDoFundo(bmp, { modo: 'fundo', progresso, sinal })
        const composto = comporFundo(bmp, mascara, { ...PADRAO_FUNDO, fundo: 'transparente' })
        if (favicon && !c.recorte && !c.cantos) {
          // No favicon, a logo sem fundo fica aparada (sem sobra transparente em volta)
          const r = await apararSobras(composto)
          if (!r) throw new Error(t('A IA não achou nada nesta imagem para manter.'))
          trocarArquivoCamada(c, r.arquivo, r.sub, { fundoLiso: null })
          return true
        }
        trocarArquivoCamada(c, await composto.convertToBlob({ type: 'image/png' }), null, { fundoLiso: null })
        return true
      }, t('Removendo o fundo')),
    restaurarOriginal: (id) => {
      const c = camadas.find((x) => x.id === id)
      if (!c?.arquivoOriginal) return
      const cheio = c.aparado ? caixaDoPedaco(c, pedacoInverso(c.aparado), p.w, p.h) : {}
      mudarCamada(id, { arquivo: c.arquivoOriginal, arquivoOriginal: null, aparado: null, fundoLiso: null, ...cheio })
    },
    contaGotas: (id) => setContaGotas(id ? { alvo: 'camada', id } : null),
    // Imagem: caber, cobrir ou tamanho original (mantendo a proporção da imagem recortada).
    ...Object.fromEntries(
      [
        ['ajustarTela', 'caber'],
        ['cobrirTela', 'cobrir'],
        ['tamanhoOriginal', 'original'],
      ].map(([nome, modo]) => [
        nome,
        async () => {
          const c = camadas.find((x) => x.id === idNoPainel)
          if (!c?.arquivo) return
          const b = await bitmapDe(c.arquivo)
          const r = c.recorte ?? { w: 1, h: 1 }
          const iw = b.width * r.w
          const ih = b.height * r.h
          const k = modo === 'original' ? 1 : modo === 'caber' ? Math.min(p.w / iw, p.h / ih) : Math.max(p.w / iw, p.h / ih)
          const w = (iw * k) / p.w
          const h = (ih * k) / p.h
          mudarCamada(c.id, { w, h, x: (1 - w) / 2, y: (1 - h) / 2, girar: 0, cantos: null })
        },
      ]),
    ),
  }
  /** Arrastar uma linha do painel de camadas para cima/baixo de outra. */
  const reordenar = (de, para) =>
    mudar((x) => {
      const l = [...x.camadas]
      const i = l.findIndex((c) => c.id === de)
      const j = l.findIndex((c) => c.id === para)
      if (i < 0 || j < 0) return {}
      const [c] = l.splice(i, 1)
      l.splice(j, 0, c)
      return { camadas: l }
    })
  const camadaSel = camadas.find((c) => c.id === selecionada) ?? null
  const camadaEditada = camadas.find((c) => c.id === editandoCamada) ?? null
  /** A camada cujas opções estão no painel (editada, ou a selecionada na ferramenta Camadas). */
  const idNoPainel = editandoCamada ?? (ferramenta === 'camadas' ? selecionada : null)
  // Distorcer vale só para a camada selecionada: trocou a seleção (ou ela sumiu), sai da distorção.
  useEffect(() => {
    if (distorcendo && (selecionada !== distorcendo || !camadas.some((c) => c.id === distorcendo && c.cantos))) setDistorcendo(null)
  }, [selecionada, distorcendo, camadas])
  // Texto apagado até ficar vazio: ao sair dele, a camada sai junto (não fica "fantasma" na lista).
  const selAnterior = useRef(null)
  useEffect(() => {
    const ant = selAnterior.current
    selAnterior.current = selecionada
    if (!ant || ant === selecionada) return
    const c = camadas.find((x) => x.id === ant)
    if (c?.tipo === 'texto' && !String(c.texto ?? '').trim()) mudar((x) => ({ camadas: (x.camadas ?? []).filter((k) => k.id !== ant) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionada])
  // A camada sumiu (desfez, excluiu): o painel volta para a ferramenta.
  useEffect(() => {
    if (editandoCamada && !camadaEditada) setEditandoCamada(null)
    if (selecionada && !camadaSel) setSelecionada(null)
  }, [editandoCamada, camadaEditada, selecionada, camadaSel])

  /* ─── Abrir ────────────────────────────────────────────────────────── */
  /** Começa o documento (uma imagem aberta ou uma tela em branco). */
  const comecar = (novo, ferramentaInicial = (!p && atalho?.ferramenta) || 'filtros') => {
    // Abrir outra também entra no Ctrl+Z (volta para a imagem anterior, com tudo o que tinha).
    if (!p) historico.reiniciar()
    setFerramenta(ferramentaInicial)
    setVerAjustes(false)
    setRascunho(null)
    setPintura(null)
    setPinturaSalva(null)
    setSelecionada(null)
    setEditandoCamada(null)
    setFundoUi(FUNDO_UI)
    setZoom('ajustar')
    desenhos.current.clear()
    setP(novo)
  }
  /** Tela em branco (para montar do zero): fundo branco ou transparente. */
  const novaTela = async (w, h, transparente) => {
    const c = canvas(w, h)
    if (!transparente) {
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, w, h)
    }
    const base = await c.convertToBlob({ type: 'image/png' })
    comecar({ nome: t('composicao'), base, w, h, ajustes: NEUTRO, filtro: null, camadas: [], tipo: 'png' }, 'camadas')
  }
  const [telaTransparente, setTelaTransparente] = useState(false)

  /** Favicon: um quadrado transparente de LADO_DOC px com as camadas dadas. */
  const comecarFavicon = async (camadasIniciais, ferramentaInicial = 'camadas') => {
    const vazia = canvas(LADO_DOC, LADO_DOC)
    vazia.getContext('2d') // sem contexto, o OffscreenCanvas não vira arquivo
    const base = await vazia.convertToBlob({ type: 'image/png' })
    comecar({ nome: 'favicon', base, w: LADO_DOC, h: LADO_DOC, ajustes: NEUTRO, filtro: null, camadas: camadasIniciais, tipo: 'png', favicon: true }, ferramentaInicial)
  }
  const abrir = async (lista) => {
    const a = [...(lista ?? [])][0]
    if (!a) return
    setErro(null)
    if (a.size > LIMITE_IMAGEM) return setErro(t('Essa imagem passa do limite de 60 MB.'))
    if (favicon) {
      try {
        const svg = await ehSvg(a)
        const arquivo = svg ? await paraBlob(await rasterizarSvg(a, 1, 1024)) : a
        const b = await bitmapDe(arquivo)
        // Inteira no quadro, com uma folga pequena (como a margem do gerador antigo)
        const k = Math.min(0.88 / b.width, 0.88 / b.height) * Math.max(b.width, b.height)
        const w = (b.width / Math.max(b.width, b.height)) * k
        const h = (b.height / Math.max(b.width, b.height)) * k
        const cam = { ...novaCamadaImagem(arquivo, b.width, b.height, LADO_DOC, LADO_DOC, semExtensao(a.name ?? '') || t('Imagem')), x: (1 - w) / 2, y: (1 - h) / 2, w, h }
        await comecarFavicon([cam], 'logo')
        setSelecionada(cam.id)
      } catch (e) {
        console.error(e)
        setErro(t('Não foi possível abrir essa imagem.'))
      }
      return
    }
    try {
      const fonte = (await ehSvg(a)) ? await rasterizarSvg(a, 2) : await createImageBitmap(a, { imageOrientation: 'from-image' })
      const c = canvas(fonte.width, fonte.height)
      c.getContext('2d').drawImage(fonte, 0, 0)
      const base = await c.convertToBlob({ type: 'image/png' })
      const ext = extensaoDe(a.name)
      comecar({ nome: `${semExtensao(a.name)}-editada`, base, w: c.width, h: c.height, ajustes: NEUTRO, filtro: null, camadas: [], tipo: ['jpg', 'jpeg'].includes(ext) ? 'jpg' : ['png', 'webp', 'avif'].includes(ext) ? ext : 'png' })
    } catch (e) {
      console.error(e)
      setErro(t('Não foi possível abrir essa imagem.'))
    }
  }

  /** Troca a imagem-base por pixels novos no quadro atual (apagar objeto): a geometria recomeça. */
  const comprometer = async (novo) => {
    setAplicando(true)
    try {
      const base = await novo.convertToBlob({ type: 'image/png' })
      mudar({ base, geo: undefined, w: novo.width, h: novo.height })
      return base
    } finally {
      setAplicando(false)
    }
  }

  /**
   * Leva a máscara do fundo (com os retoques) para o quadro novo da geometria.
   * O que entra de fora do quadro antigo (endireitar expandindo) fica "mantido".
   */
  const fundoNaGeometria = async ({ m, W2, H2 }) => {
    if (!fundoAtivo || !mascaraRefinada) return p.fundo
    const antiga = mascaraRetocada(mascaraRefinada, fundo.tracos, p.w, p.h, bitmap, null)
    const k1 = antiga.width / p.w
    const k2 = Math.min(1, LADO_MASCARA / Math.max(W2, H2))
    const nova = canvas(W2 * k2, H2 * k2)
    const ctx = nova.getContext('2d')
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, nova.width, nova.height)
    ctx.setTransform((k2 * m[0]) / k1, (k2 * m[1]) / k1, (k2 * m[2]) / k1, (k2 * m[3]) / k1, k2 * m[4], k2 * m[5])
    ctx.imageSmoothingQuality = 'high'
    ctx.clearRect(0, 0, antiga.width, antiga.height)
    ctx.drawImage(antiga, 0, 0)
    return { ...fundo, mascara: await paraBlob(nova), tracos: [], contorno: 0, limpar: 0 }
  }

  /** Geometria (recortar, tamanho, girar…): transformação acumulada, camadas, desenhos e máscara juntos, num passo só. */
  const aplicarGeometria = async (g, extra) => {
    if (!bitmap || !baseBitmap) return
    setAplicando(true)
    try {
      const novas = []
      for (const c of camadas) {
        if (ehMascara(c)) {
          const e = desenhos.current.get(c.id)
          if (!e) {
            novas.push(c)
            continue
          }
          const cv = transformarDesenho(e.canvas, g, p.w, p.h)
          const arquivo = c.arquivo ? await paraBlob(cv) : null
          desenhos.current.set(c.id, { canvas: cv, arquivo })
          novas.push({ ...c, arquivo })
        } else novas.push(transformarCamada(c, g, p.w, p.h))
      }
      const atual = p.geo?.m ?? [p.w / baseBitmap.width, 0, 0, p.h / baseBitmap.height, 0, 0]
      const novoFundo = await fundoNaGeometria(g)
      mudar((x) => ({ geo: { m: compor(g.m, atual) }, w: g.W2, h: g.H2, camadas: novas, fundo: novoFundo, ...extra?.(x) }))
      setVersaoDesenhos((v) => v + 1)
    } finally {
      setAplicando(false)
    }
  }

  /* ─── Ferramentas ──────────────────────────────────────────────────── */
  const novaPintura = (w, h) => {
    const c = canvas(w, h)
    return { canvas: c, ctx: c.getContext('2d'), sujo: false, ouvir: null, tracos: [], refeitos: [] }
  }
  /** Apagar objeto: traços guardados como desenho — desfazer redesenha os que sobraram. */
  const pintarTracoApagar = (ctx, t, desde = 0) => {
    if (t.limpar) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      return
    }
    if (t.laco) {
      ctx.save()
      ctx.setLineDash([t.tamanho * 3, t.tamanho * 2])
      ctx.lineWidth = t.tamanho
      ctx.strokeStyle = '#ff2d55'
      ctx.beginPath()
      t.pontos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
      ctx.restore()
      return
    }
    if (t.canvas) {
      ctx.drawImage(t.canvas, 0, 0) // o objeto que a IA completou
      return
    }
    ctx.save()
    // Tirar (à mão): apaga da seleção.
    if (t.menos) ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = t.tamanho
    ctx.strokeStyle = '#ff2d55'
    ctx.beginPath()
    const i0 = Math.max(0, desde)
    ctx.moveTo(t.pontos[i0][0], t.pontos[i0][1])
    if (t.pontos.length === 1) ctx.lineTo(t.pontos[0][0] + 0.01, t.pontos[0][1])
    for (let i = i0 + 1; i < t.pontos.length; i += 1) ctx.lineTo(t.pontos[i][0], t.pontos[i][1])
    ctx.stroke()
    ctx.restore()
  }
  const salvarPintura = (pt) => {
    // Só o último pedido vale (um PNG atrasado não pode trazer de volta uma seleção que já foi limpa).
    const vez = (versaoSalvaPintura.current += 1)
    if (!temSelecao(pt)) return setPinturaSalva(null)
    paraBlob(pt.canvas).then((blob) => vez === versaoSalvaPintura.current && setPinturaSalva({ blob, w: pt.canvas.width, h: pt.canvas.height }))
  }
  const redesenharPintura = (pt) => {
    pt.ctx.clearRect(0, 0, pt.canvas.width, pt.canvas.height)
    for (const t of pt.tracos) pintarTracoApagar(pt.ctx, t)
    pt.sujo = temSelecao(pt)
    pt.ouvir?.()
    setVersaoPintura((v) => v + 1)
    salvarPintura(pt)
  }
  useEffect(() => {
    const pt = pintura
    const salva = pinturaSalva
    if (!pt || !pinturaSalvaPronta || pt.restaurada || pt.tracos.length || !salva?.blob) return undefined
    if (salva.w !== pt.canvas.width || salva.h !== pt.canvas.height) return undefined
    pt.restaurada = true
    let vivo = true
    createImageBitmap(salva.blob).then((b) => {
      if (!vivo || pt.tracos.length) return
      const c = canvas(b.width, b.height)
      c.getContext('2d').drawImage(b, 0, 0)
      pt.tracos.push({ canvas: c })
      pt.ctx.drawImage(c, 0, 0)
      pt.sujo = true
      pt.ouvir?.()
      setVersaoPintura((v) => v + 1)
    })
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pintura, pinturaSalvaPronta])
  const desfazerApagar = () => {
    if (!pintura?.tracos.length) return
    pintura.refeitos.push(pintura.tracos.pop())
    redesenharPintura(pintura)
  }
  const refazerApagar = () => {
    if (!pintura?.refeitos.length) return
    pintura.tracos.push(pintura.refeitos.pop())
    redesenharPintura(pintura)
  }
  /** Limpar também é um passo: Ctrl+Z traz a seleção de volta. */
  const limparPintura = () => {
    if (!pintura || !temSelecao(pintura)) return
    pintura.tracos.push({ limpar: true })
    pintura.refeitos = []
    redesenharPintura(pintura)
  }

  const rascunhoInicial = (id, x = p) => {
    if (!x) return null
    if (id === 'recortar') return { x: 0, y: 0, w: x.w, h: x.h, proporcao: null, prop: 'livre' }
    if (id === 'girar') return { angulo: 0, bordas: rascunho?.bordas ?? 'recortar' }
    if (id === 'tamanho') return { w: x.w, h: x.h, trava: rascunho?.trava ?? false }
    return null
  }

  /* Prévia que vale ao sair: recorte, endireitar e tamanho digitado. */
  const pendente = () => {
    if (!p || !rascunho || aplicando) return null
    if (ferramenta === 'girar') return rascunho.angulo ? 'angulo' : null
    if (ferramenta === 'recortar') {
      const r = rascunho
      return Math.round(r.x) || Math.round(r.y) || Math.round(r.w) !== p.w || Math.round(r.h) !== p.h ? 'recorte' : null
    }
    if (ferramenta === 'tamanho' && (rascunho.w !== p.w || rascunho.h !== p.h)) return 'tamanho'
    return null
  }
  const aplicarRecorte = () => aplicarGeometria(GEOMETRIA.recorte(rascunho))
  const aplicarTamanho = (nw = rascunho.w, nh = rascunho.h, cobrir = false) => {
    clearTimeout(agendaTamanho.current)
    return aplicarGeometria(cobrir ? GEOMETRIA.cobrir(p.w, p.h, nw, nh) : GEOMETRIA.esticar(p.w, p.h, nw, nh))
  }
  const aplicarEndireitar = () => {
    const ang = rascunho?.angulo ?? 0
    if (!ang) return Promise.resolve()
    const expandir = rascunho.bordas === 'expandir'
    const { w: W2, h: H2 } = expandir ? caixaGirada(p.w, p.h, ang) : maiorDentroGirado(p.w, p.h, ang)
    return aplicarGeometria(GEOMETRIA.endireitar(p.w, p.h, ang, W2, H2), (x) => (expandir && x.tipo === 'jpg' ? { tipo: 'png' } : {}))
  }
  /** Faz valer a prévia pendente (botão Aplicar, Enter ou Baixar). Sair da ferramenta sem aplicar descarta o recorte e o endireitar. */
  const concluirPendente = () => {
    const qual = pendente()
    if (qual === 'recorte') return aplicarRecorte()
    if (qual === 'angulo') return aplicarEndireitar()
    if (qual === 'tamanho') return aplicarTamanho()
    return Promise.resolve()
  }
  // Tamanho digitado: vale sozinho quando a pessoa para de digitar.
  const agendaTamanho = useRef(0)
  const agendarTamanho = () => {
    clearTimeout(agendaTamanho.current)
    agendaTamanho.current = setTimeout(() => concluirRef.current?.(), 900)
  }
  const concluirRef = useRef(null)
  concluirRef.current = () => {
    if (pendente() === 'tamanho') aplicarTamanho()
  }
  useEffect(() => () => clearTimeout(agendaTamanho.current), [])

  const escolher = (id) => {
    // Só o tamanho digitado vale ao sair (ele já vale sozinho); recorte e endireitar só com Aplicar.
    if (id !== ferramenta && pendente() === 'tamanho') aplicarTamanho()
    if (id !== ferramenta) {
      cancelarDeteccoes()
      cancelarRecorteIa()
      setObjetoRecorte(false)
      setAvisoRecorte(null)
    }
    setDistorcendo(null)
    setFerramenta(id)
    setMao(false)
    setContaGotas(null)
    setEditandoCamada(null)
    setFormaNova(null)
    if (id !== 'filtros') setVerAjustes(false)
    if (!p) return
    setRascunho(rascunhoInicial(id))
    setPintura(id === 'apagar' ? novaPintura(p.w, p.h) : null)
  }
  // Mudou o tamanho da imagem (valeu, desfez…): a máscara do apagar e a prévia da ferramenta acompanham.
  const geoAnterior = useRef(null)
  useEffect(() => {
    if (!p) return
    if (pintura && (pintura.canvas.width !== p.w || pintura.canvas.height !== p.h)) setPintura(novaPintura(p.w, p.h))
    const chave = JSON.stringify([p.w, p.h, p.geo?.m])
    const antes = geoAnterior.current
    geoAnterior.current = chave
    if (antes === null || antes === chave) return // recém-aberto/recuperado: a prévia salva continua
    if (['recortar', 'tamanho', 'girar'].includes(ferramenta)) setRascunho((r) => ({ ...rascunhoInicial(ferramenta), ...(r ? (ferramenta === 'tamanho' ? { trava: r.trava } : ferramenta === 'girar' ? { bordas: r.bordas } : {}) : {}) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.w, p?.h, p?.geo])
  // Projeto recuperado com a ferramenta já aberta: a prévia da ferramenta nasce junto.
  useEffect(() => {
    if (p && rascunhoPronto && !rascunho && ['recortar', 'tamanho', 'girar'].includes(ferramenta)) setRascunho(rascunhoInicial(ferramenta))
    if (p && ferramenta === 'apagar' && !pintura) setPintura(novaPintura(p.w, p.h))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(p), ferramenta, rascunhoPronto])

  // Com um recorte pendente, ele vale junto (girar e espelhar partem da imagem recortada), num passo só.
  const comRecorte = (fazer) => {
    if (pendente() !== 'recorte') return aplicarGeometria(fazer(p.w, p.h))
    const r = GEOMETRIA.recorte(rascunho)
    const g = fazer(r.W2, r.H2)
    return aplicarGeometria({ m: compor(g.m, r.m), W2: g.W2, H2: g.H2 })
  }
  const girar90 = (sentido) => comRecorte((W, H) => GEOMETRIA.girar90(W, H, sentido))
  const espelhar = (horizontal) => comRecorte((W, H) => GEOMETRIA.espelhar(W, H, horizontal))

  /* Remover fundo */
  const executarIa = (tipo) =>
    tarefaIa.executar(
      async ({ progresso, sinal }) => {
        if (tipo === 'fundo') {
          const mascara = await mascaraDoFundo(bitmap, { modo: 'fundo', progresso, sinal })
          const blob = await paraBlob(mascara)
          setMascaraDecodificada({ blob, bmp: mascara })
          mudarFundo({ mascara: blob, automatico: true })
          return true
        }
        const pt = pintura
        const r = await apagarObjeto(bitmap, pt.canvas, { progresso, sinal })
        const base = await comprometer(r)
        // A seleção usada fica guardada com o passo: Ctrl+Z desfaz o apagar e traz a seleção de volta.
        pt.apagados = [...(pt.apagados ?? []), { tracos: pt.tracos, base }]
        pt.restauradoDe = null
        pt.tracos = []
        pt.refeitos = []
        redesenharPintura(pt)
        return true
      },
      tipo === 'fundo' ? t('Removendo o fundo') : t('Preenchendo'),
    )
  const restaurarFundo = () => mudar({ fundo: null })

  /*
   * Separar em camadas: a pessoa/objeto recortado vira uma camada de imagem e
   * o fundo novo (outra imagem, cor ou a foto desfocada) vira outra, embaixo.
   * Cada uma se move, gira e muda de tamanho sozinha. A foto original fica
   * guardada na base (oculta) e tudo volta com um Ctrl+Z.
   */
  const [erroSeparar, setErroSeparar] = useState(null)
  const separarEmCamadas = async () => {
    if (!p || !bitmap || aplicando) return
    const m = mascaraFinal()
    if (!m) return
    setAplicando(true)
    setErroSeparar(null)
    try {
      await new Promise((ok) => setTimeout(ok, 30))
      const W = p.w
      const H = p.h
      const tratamento = { ajustes: p.ajustes ?? NEUTRO, filtro: p.filtro ?? null, personalizado: p.personalizado ?? null, filtroBase: p.filtroBase ?? null, efeitos: efeitosDe(p) }
      // 1. O recorte, só a parte que tem algo (a caixa em volta do que ficou)
      const recorte = comporFundo(bitmap, m, { ...fundo, fundo: 'transparente' }, null)
      const rctx = recorte.getContext('2d', { willReadFrequently: true })
      const d = rctx.getImageData(0, 0, W, H).data
      let [x0, y0, x1, y1] = [W, H, -1, -1]
      for (let y = 0; y < H; y += 1) {
        const linha = y * W * 4
        for (let x = 0; x < W; x += 1) {
          if (d[linha + x * 4 + 3] > 8) {
            if (x < x0) x0 = x
            if (x > x1) x1 = x
            if (y < y0) y0 = y
            if (y > y1) y1 = y
          }
        }
      }
      if (x1 < 0) throw new ErroAmigavel(t('Não sobrou nada da foto para virar camada. Remova o fundo primeiro.'))
      const bw = x1 - x0 + 1
      const bh = y1 - y0 + 1
      const corte = canvas(bw, bh)
      corte.getContext('2d').drawImage(recorte, x0, y0, bw, bh, 0, 0, bw, bh)
      const arquivoRecorte = await corte.convertToBlob({ type: 'image/png' })
      const camRecorte = { ...novaCamadaImagem(arquivoRecorte, bw, bh, W, H, t('Recorte')), x: x0 / W, y: y0 / H, w: bw / W, h: bh / H, ...tratamento }
      // 2. O fundo, como camada própria
      let camFundo = null
      if (fundo.fundo === 'imagem' && fundo.imagem && imagemFundo && !fundo.desfoqueImagem) {
        // A imagem inteira (não só o pedaço que aparece): dá para afastar, aproximar e mover
        const iw = imagemFundo.width
        const ih = imagemFundo.height
        const k = Math.max(W / iw, H / ih)
        const w = (iw * k) / W
        const h = (ih * k) / H
        camFundo = { ...novaCamadaImagem(fundo.imagem, iw, ih, W, H, t('Fundo')), x: (1 - w) / 2, y: (1 - h) / 2, w, h, ...tratamento }
      } else if (fundo.fundo === 'cor') {
        camFundo = { id: novaId(), tipo: 'forma', nome: t('Fundo'), ...PADRAO_FORMA, forma: 'retangulo', estilo: 'preenchido', corPreenchimento: fundo.cor, raio: 0, x: 0, y: 0, w: 1, h: 1, girar: 0, opacidade: 1, mistura: 'normal', visivel: true }
      } else if (fundo.fundo === 'desfocado' || (fundo.fundo === 'imagem' && imagemFundo)) {
        // Foto desfocada (ou imagem com desfoque): o fundo como aparece hoje, do tamanho do quadro
        const vazia = canvas(W, H)
        const so = comporFundo(bitmap, vazia, fundo, imagemFundo)
        const arquivoFundo = await so.convertToBlob({ type: 'image/png' })
        camFundo = { ...novaCamadaImagem(arquivoFundo, W, H, W, H, fundo.fundo === 'desfocado' ? t('Fundo desfocado') : t('Fundo')), x: 0, y: 0, w: 1, h: 1, ...tratamento }
      }
      mudar((x) => ({ camadas: [...(camFundo ? [camFundo] : []), camRecorte, ...(x.camadas ?? [])], baseOculta: true, fundo: null }))
      escolher('camadas')
      setSelecionada(camRecorte.id)
      // O fundo cobre o quadro e passa dele: afasta o zoom para as alças dele ficarem à vista
      const ext = Math.max(1, camFundo?.w ?? 1, camFundo?.h ?? 1)
      if (ext > 1.001) setZoom(Math.max(ZOOM_MINIMO, (escalaAtual / ext) * 0.9))
    } catch (e) {
      console.error('Separar em camadas falhou:', e)
      setErroSeparar(e instanceof ErroAmigavel ? e.message : t('Não foi possível separar agora. Tente de novo.'))
    } finally {
      setAplicando(false)
    }
  }

  /*
   * A foto vira uma camada comum (mover, girar, mudar de tamanho, ordem), com os
   * filtros e efeitos dela. A base fica oculta (volta em Camadas, no olho).
   */
  const fotoEmCamada = async () => {
    if (!p || !bitmap || aplicando) return
    setAplicando(true)
    try {
      await new Promise((ok) => setTimeout(ok, 30))
      const semGeometria = !p.geo?.m && baseBitmap && baseBitmap.width === p.w && baseBitmap.height === p.h
      const arquivo = semGeometria ? p.base : await (bitmap instanceof OffscreenCanvas ? bitmap : (() => {
        const c = canvas(p.w, p.h)
        c.getContext('2d').drawImage(bitmap, 0, 0)
        return c
      })()).convertToBlob({ type: 'image/png' })
      const cam = { ...novaCamadaImagem(arquivo, p.w, p.h, p.w, p.h, t('Foto')), x: 0, y: 0, w: 1, h: 1, ajustes: p.ajustes ?? NEUTRO, filtro: p.filtro ?? null, personalizado: p.personalizado ?? null, filtroBase: p.filtroBase ?? null, efeitos: efeitosDe(p) }
      mudar((x) => ({ camadas: [cam, ...(x.camadas ?? [])], baseOculta: true }))
      setSelecionada(cam.id)
    } finally {
      setAplicando(false)
    }
  }
  // Deixa o modelo pronto em segundo plano ao abrir a ferramenta (se já foi baixado).
  useEffect(() => {
    if (!p || tarefaIa.fase === 'processando') return
    if ((ferramenta === 'fundo' || ferramenta === 'desfocar') && !fundo.automatico) prepararModelo('fundo')
    else if (ferramenta === 'apagar') prepararModelo('apagar')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ferramenta, Boolean(p)])

  /* Apagar objeto: com a IA ligada, a seleção inteligente lê a imagem assim que a ferramenta abre. */
  useEffect(() => {
    if (ferramenta !== 'apagar' || !iaApagar || !bitmap) return undefined
    let vivo = true
    setEstadoSelecao((e) => (e === 'selecionando' ? e : 'preparando'))
    prepararSelecao(bitmap).then(
      () => vivo && setEstadoSelecao((e) => (e === 'selecionando' ? e : 'pronta')),
      (e) => {
        console.warn('Seleção inteligente indisponível:', e)
        if (vivo) setEstadoSelecao('erro')
      },
    )
    return () => {
      vivo = false
    }
  }, [ferramenta, iaApagar, bitmap])
  /** Para a IA no meio (botão Cancelar, trocar de ferramenta): a seleção fica como a pessoa desenhou. */
  const cancelarDeteccoes = () => {
    for (const c of deteccoes.current) c.abort()
  }
  /**
   * Roda a IA para um traço do apagar objeto. Enquanto ela trabalha, "Apagar a
   * seleção" espera e dá para cancelar. `fazer(sinal)` devolve a seleção que a
   * IA achou (canvas) ou null; `semIa()` é a seleção como a pessoa desenhou
   * (canvas, ou null para deixar o traço como está).
   */
  const detectar = async (traco, fazer, semIa) => {
    const pt = pintura
    const ctrl = new AbortController()
    deteccoes.current.add(ctrl)
    setDetectando(deteccoes.current.size)
    setEstadoSelecao('selecionando')
    const trocar = (cv) => {
      if (!pt.tracos.includes(traco)) return
      if (!cv) return salvarPintura(pt)
      pt.tracos.splice(pt.tracos.indexOf(traco), 1, { canvas: cv, ia: true, origem: traco })
      redesenharPintura(pt)
    }
    let estado = 'pronta'
    try {
      const cv = await fazer(ctrl.signal)
      if (ctrl.signal.aborted) throw new DOMException('cancelado', 'AbortError')
      if (cv) trocar(cv)
      else {
        trocar(semIa())
        estado = 'inteira'
      }
    } catch (e) {
      if (!ctrl.signal.aborted) console.warn('Seleção inteligente falhou:', e)
      trocar(semIa())
      estado = ctrl.signal.aborted ? 'cancelada' : 'erro'
    } finally {
      deteccoes.current.delete(ctrl)
      setDetectando(deteccoes.current.size)
      setEstadoSelecao(estado)
    }
  }
  /** Máscara da IA (região em rx, ry) levada à imagem inteira, um pouco maior, só dentro de `limite` (Path2D). */
  const mascaraDaIa = (r, rx, ry, limite) => {
    const dilatar = Math.max(2, Math.round(Math.max(p.w, p.h) / 500))
    const cv = canvas(p.w, p.h)
    const ctx = cv.getContext('2d')
    ctx.save()
    ctx.clip(limite)
    for (let i = 0; i < 12; i += 1) ctx.drawImage(r.mascara, rx + Math.cos((i / 12) * Math.PI * 2) * dilatar, ry + Math.sin((i / 12) * Math.PI * 2) * dilatar)
    ctx.drawImage(r.mascara, rx, ry)
    ctx.restore()
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = '#ff2d55'
    ctx.fillRect(0, 0, cv.width, cv.height)
    return cv
  }
  /**
   * Circular o objeto: a pessoa desenha uma volta em torno do que quer apagar.
   * Com a IA ligada, ela (Segment Anything) acha o objeto dentro da volta e a
   * seleção fica no contorno exato dele. A linha do laço diz à IA o que NÃO é
   * o objeto; o centro, o que é. Sem a IA (ou se ela não achar nada razoável),
   * vale a área circulada inteira. Um Ctrl+Z desfaz.
   */
  const selecionarNoLaco = (laco) => {
    const pt = pintura
    if (!pt || !bitmap) return
    const pts = laco.pontos
    const caminho = new Path2D()
    pts.forEach(([x, y], i) => (i ? caminho.lineTo(x, y) : caminho.moveTo(x, y)))
    caminho.closePath()
    const area = Math.abs(pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + x * y2 - x2 * y }, 0)) / 2
    const xs = pts.map((q) => q[0])
    const ys = pts.map((q) => q[1])
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    const lado = Math.max(x1 - x0, y1 - y0)
    // A área circulada inteira: um pouco maior que a linha.
    const areaInteira = () => {
      const cv = canvas(p.w, p.h)
      const ctx = cv.getContext('2d')
      ctx.fillStyle = '#ff2d55'
      ctx.strokeStyle = '#ff2d55'
      ctx.lineWidth = laco.tamanho * 2
      ctx.lineJoin = 'round'
      ctx.fill(caminho)
      ctx.stroke(caminho)
      return cv
    }
    if (pts.length < 3 || area < 64 || lado < 10) {
      // Só um clique ou um risco: não é um laço.
      pt.tracos.splice(pt.tracos.indexOf(laco), 1)
      return redesenharPintura(pt)
    }
    if (!iaApagar) {
      pt.tracos.splice(pt.tracos.indexOf(laco), 1, { canvas: areaInteira(), origem: laco })
      return redesenharPintura(pt)
    }
    return detectar(
      laco,
      async (sinal) => {
        const folga = Math.max(16, lado * 0.12)
        const rx = Math.max(0, Math.floor(x0 - folga))
        const ry = Math.max(0, Math.floor(y0 - folga))
        const rw = Math.min(p.w, Math.ceil(x1 + folga)) - rx
        const rh = Math.min(p.h, Math.ceil(y1 + folga)) - ry
        const regiao = canvas(rw, rh)
        const rctx = regiao.getContext('2d')
        rctx.drawImage(bitmap, rx, ry, rw, rh, 0, 0, rw, rh)
        // Dentro: o centro do laço e pontos entre o centro e a linha (só os que caem dentro dele).
        const cx = xs.reduce((a, v) => a + v, 0) / xs.length
        const cy = ys.reduce((a, v) => a + v, 0) / ys.length
        const passo = Math.max(1, Math.floor(pts.length / 6))
        const dentro = [[cx, cy], ...pts.filter((_, i) => i % passo === 0).map(([x, y]) => [cx + (x - cx) * 0.35, cy + (y - cy) * 0.35])].filter(([x, y]) => rctx.isPointInPath(caminho, x, y))
        if (!dentro.length) dentro.push([cx, cy])
        // Fora: a própria linha do laço.
        const passoFora = Math.max(1, Math.floor(pts.length / 12))
        const fora = pts.filter((_, i) => i % passoFora === 0).slice(0, 12)
        const r = await selecionarObjeto(
          regiao,
          dentro.map(([x, y]) => [x - rx, y - ry]),
          { sinal, negativos: fora.map(([x, y]) => [x - rx, y - ry]) },
        )
        const achada = r ? r.fracao * rw * rh : 0
        if (!r || achada < area * 0.03 || achada > area * 1.6) return null
        return mascaraDaIa(r, rx, ry, caminho)
      },
      areaInteira,
    )
  }
  /* Recortar com a IA: a pessoa clica no objeto e a caixa de recorte encaixa em volta dele. */
  useEffect(() => {
    if (ferramenta === 'recortar' && objetoRecorte && bitmap) prepararSelecao(bitmap).catch(() => {})
  }, [ferramenta, objetoRecorte, bitmap])
  const cancelarRecorteIa = () => {
    ctrlRecorte.current?.abort()
    ctrlRecorte.current = null
    setDetectandoRecorte(false)
  }
  const encaixarRecorte = async (pt) => {
    if (!bitmap || !p) return
    cancelarRecorteIa()
    const ctrl = new AbortController()
    ctrlRecorte.current = ctrl
    setDetectandoRecorte(true)
    setAvisoRecorte(null)
    try {
      const r = await selecionarObjeto(bitmap, [[pt.x, pt.y]], { sinal: ctrl.signal, escolha: 'melhor' })
      if (ctrl.signal.aborted) return
      // Caixa do objeto (lida numa cópia pequena da máscara).
      const k = r ? Math.min(1, 512 / Math.max(r.mascara.width, r.mascara.height)) : 1
      let caixa = null
      if (r) {
        const pq = canvas(r.mascara.width * k, r.mascara.height * k)
        const pctx = pq.getContext('2d', { willReadFrequently: true })
        pctx.drawImage(r.mascara, 0, 0, pq.width, pq.height)
        const d = pctx.getImageData(0, 0, pq.width, pq.height).data
        let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1]
        for (let y = 0; y < pq.height; y += 1)
          for (let x = 0; x < pq.width; x += 1)
            if (d[(y * pq.width + x) * 4 + 3] > 127) {
              if (x < x0) x0 = x
              if (x > x1) x1 = x
              if (y < y0) y0 = y
              if (y > y1) y1 = y
            }
        if (x1 >= 0) caixa = { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k }
      }
      if (!caixa || caixa.w < 4 || caixa.h < 4 || caixa.w * caixa.h > p.w * p.h * 0.97) return setAvisoRecorte('nada')
      // Uma folguinha em volta e, se houver, a proporção escolhida (crescendo a partir do centro).
      const m = Math.max(caixa.w, caixa.h) * 0.04
      let w = caixa.w + m * 2
      let h = caixa.h + m * 2
      const prop = rascunho?.proporcao
      if (prop) {
        if (w / h < prop) w = h * prop
        else h = w / prop
        if (w > p.w) [w, h] = [p.w, p.w / prop]
        if (h > p.h) [w, h] = [p.h * prop, p.h]
      }
      w = Math.min(w, p.w)
      h = Math.min(h, p.h)
      const x = limitar(caixa.x + caixa.w / 2 - w / 2, 0, p.w - w)
      const y = limitar(caixa.y + caixa.h / 2 - h / 2, 0, p.h - h)
      setRascunho((q) => ({ ...q, x, y, w, h }))
      setObjetoRecorte(false)
    } catch (e) {
      if (!ctrl.signal.aborted) {
        console.warn('Recorte com IA falhou:', e)
        setAvisoRecorte('erro')
      }
    } finally {
      if (ctrlRecorte.current === ctrl) {
        ctrlRecorte.current = null
        setDetectandoRecorte(false)
      }
    }
  }
  /**
   * Pincel com a IA: depois do traço, ela acha o objeto pintado e a seleção vira
   * o contorno exato dele (ninguém precisa pintar milimetricamente). Ela olha
   * bastante em volta do traço (o objeto pode ser maior que o que foi pintado)
   * e fica com a resposta de maior confiança. Se não fizer sentido, fica o traço.
   */
  const completarTraco = (traco) => {
    const pt = pintura
    if (!pt || !bitmap || !traco?.pontos.length) return
    const raio = traco.tamanho / 2
    const xs = traco.pontos.map((q) => q[0])
    const ys = traco.pontos.map((q) => q[1])
    const x0 = Math.max(0, Math.min(...xs) - raio)
    const y0 = Math.max(0, Math.min(...ys) - raio)
    const x1 = Math.min(p.w, Math.max(...xs) + raio)
    const y1 = Math.min(p.h, Math.max(...ys) + raio)
    const lado = Math.max(x1 - x0, y1 - y0)
    return detectar(
      traco,
      async (sinal) => {
        // A IA vê bastante em volta do traço: o objeto pode ser bem maior que o que foi pintado.
        const folga = Math.max(160, lado * 1.5)
        const rx = Math.max(0, Math.floor(x0 - folga))
        const ry = Math.max(0, Math.floor(y0 - folga))
        const rw = Math.min(p.w, Math.ceil(x1 + folga)) - rx
        const rh = Math.min(p.h, Math.ceil(y1 + folga)) - ry
        if (rw < 8 || rh < 8) return null
        const regiao = canvas(rw, rh)
        regiao.getContext('2d').drawImage(bitmap, rx, ry, rw, rh, 0, 0, rw, rh)
        // Do objeto: o centro do que foi pintado e pontos ao longo do traço perto dele (as pontas costumam passar do contorno).
        const cx = xs.reduce((a, v) => a + v, 0) / xs.length
        const cy = ys.reduce((a, v) => a + v, 0) / ys.length
        const dist = traco.pontos.map(([x, y]) => Math.hypot(x - cx, y - cy))
        const longe = Math.max(...dist)
        const perto = traco.pontos.filter((_, i) => dist[i] <= longe * 0.6)
        const passo = Math.max(1, Math.floor(perto.length / 8))
        const positivos = [[cx, cy], ...perto.filter((_, i) => i % passo === 0).slice(0, 8)].map(([x, y]) => [x - rx, y - ry])
        const r = await selecionarObjeto(regiao, positivos, { sinal, escolha: 'melhor' })
        // Pegou quase a região toda (o fundo, uma parede) ou quase nada: melhor ficar o traço.
        if (!r || r.fracao > 0.85 || r.fracao * rw * rh < Math.PI * raio * raio * 0.15) return null
        const limite = new Path2D()
        limite.rect(rx, ry, rw, rh)
        return mascaraDaIa(r, rx, ry, limite)
      },
      () => null,
    )
  }

  /* Retoque da máscara (varinha, ocultar, revelar) */
  const pincelFundoPadrao = p ? Math.max(4, Math.round(Math.max(p.w, p.h) / 30)) : 40
  const agendado = useRef(0)
  const agendar = (f) => {
    if (agendado.current) return
    agendado.current = requestAnimationFrame(() => {
      agendado.current = 0
      f()
    })
  }
  const pintarRetoque = ({ x, y }, comeco) => {
    const m = mascaraFinal()
    if (!m || !fundoUi.pincel) return
    const ponto = [Math.round(x * 10) / 10, Math.round(y * 10) / 10]
    if (fundoUi.pincel === 'varinha') {
      if (!comeco) return
      tracoAtual.current = { modo: 'varinha', acao: fundoUi.varinhaAcao, tolerancia: fundoUi.tolerancia, contiguo: fundoUi.contiguo, pontos: [ponto] }
      desenharTraco(m.getContext('2d'), tracoAtual.current, m.width / p.w, 0, bitmap)
    } else {
      if (comeco) tracoAtual.current = { modo: fundoUi.pincel, tamanho: fundoUi.tamanhoPincel ?? pincelFundoPadrao, pontos: [] }
      const t = tracoAtual.current
      if (!t) return
      t.pontos.push(ponto)
      desenharTraco(m.getContext('2d'), t, m.width / p.w, t.pontos.length - 2)
    }
    agendar(() => setVersaoRetoque((v) => v + 1))
  }
  const soltarRetoque = () => {
    const t = tracoAtual.current
    tracoAtual.current = null
    if (!t?.pontos.length) return
    const tracos = [...fundo.tracos, t]
    if (retoque.current) retoque.current.tracos = tracos // a máscara na tela já tem o traço: não refaz
    mudarFundo({ tracos })
  }

  /* Pincéis (camada de desenho) */
  const traco = useRef(null) // { id, t }
  const camadaDesenhoAlvo = () => {
    if (camadaSel?.tipo === 'desenho') return camadaSel
    const ultima = [...camadas].reverse().find((c) => c.tipo === 'desenho' && c.visivel !== false)
    return ultima ?? adicionarDesenho()
  }
  const pintarDesenho = (pt, comeco, ev) => {
    if (comeco) {
      const c = camadaDesenhoAlvo()
      let e = desenhos.current.get(c.id)
      if (!e) {
        e = { canvas: canvasDesenho(p.w, p.h), arquivo: c.arquivo }
        desenhos.current.set(c.id, e)
      }
      setSelecionada(c.id)
      traco.current = { id: c.id, t: iniciarTraco(pincel, e.canvas, e.canvas.width / p.w) }
    }
    const tr = traco.current
    if (!tr) return
    tr.t.mover([pt.x, pt.y], ev?.shiftKey)
    agendar(() => tr.t.compor())
  }
  const soltarDesenho = async () => {
    const tr = traco.current
    traco.current = null
    if (!tr) return
    tr.t.compor() // (forma sem tamanho: volta a camada como estava)
    if (tr.t.vazio()) return
    const e = desenhos.current.get(tr.id)
    if (!e) return
    const arquivo = await paraBlob(e.canvas)
    e.arquivo = arquivo
    mudarCamada(tr.id, { arquivo })
  }

  /* Formas: o arraste mostra a forma; ao soltar, ela vira uma camada já selecionada. */
  const inicioForma = useRef(null)
  const formaAtual = useRef(null) // (o soltar roda com o estado do começo do arraste: lê daqui)
  const arrastarForma = (pt, comeco, ev) => {
    if (comeco) inicioForma.current = [pt.x, pt.y]
    const a = inicioForma.current
    if (!a) return
    formaAtual.current = formaDoArraste(estiloForma, a, [pt.x, pt.y], p.w, p.h, ev?.shiftKey)
    setFormaNova(formaAtual.current)
  }
  /** A camada de cima que está no ponto (px do quadro), para o clique simples nas Formas. */
  const camadaNoPonto = (x, y) =>
    [...camadas].reverse().find((c) => {
      if (c.visivel === false || c.bloqueada || (favicon && c.fundoIcone) || ehMascara(c)) return false
      const b = caixaDaCamada(c)
      const a = (-(c.cantos ? 0 : (c.girar ?? 0)) * Math.PI) / 180
      const dx = x - (b.x + b.w / 2)
      const dy = y - (b.y + b.h / 2)
      return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= b.w / 2 && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= b.h / 2
    }) ?? null
  const soltarForma = () => {
    const ini = inicioForma.current
    inicioForma.current = null
    const c = formaAtual.current
    formaAtual.current = null
    setFormaNova(null)
    if (!c) {
      // Só um clique (sem arrastar): seleciona o que está ali; no vazio, tira a seleção.
      const alvo = ini ? camadaNoPonto(ini[0], ini[1]) : null
      setSelecionada(alvo?.id ?? null)
      setEditandoCamada(null)
      return
    }
    adicionarCamada({ ...c, nome: `${c.nome} ${camadas.filter((x) => x.tipo === 'forma').length + 1}` }, false)
  }
  /* Censurar: caixa (arraste na imagem) ou pincel (pinta a máscara de uma camada de censura). */
  const modoCensura = topicosSalvos?.censurar === 'pincel' ? 'pincel' : 'caixa'
  const censurando = !favicon && ferramenta === 'pincel' && topicosSalvos?.pincel === 'censura'
  const censuraSel = camadaSel?.tipo === 'censura' ? camadaSel : null
  const censuraPincelAlvo = () => (censuraSel?.forma === 'pincel' ? censuraSel : ([...camadas].reverse().find((c) => c.tipo === 'censura' && c.forma === 'pincel' && c.visivel !== false) ?? null))
  const inicioCensura = useRef(null)
  const censuraAtual = useRef(null)
  const arrastarCensura = (pt, comeco) => {
    if (comeco) inicioCensura.current = [pt.x, pt.y]
    const a = inicioCensura.current
    if (!a) return
    const c = caixaDoArraste(estiloCensura, a, [pt.x, pt.y], p.w, p.h)
    censuraAtual.current = c ? { ...c, id: 'censura-nova', nome: t('Censura') } : null
    setFormaNova(censuraAtual.current)
  }
  const soltarCensura = () => {
    inicioCensura.current = null
    const c = censuraAtual.current
    censuraAtual.current = null
    setFormaNova(null)
    if (!c) {
      setSelecionada(null)
      return
    }
    adicionarCamada({ ...c, id: novaId(), nome: t('Censura {n}', { n: camadas.filter((x) => x.tipo === 'censura').length + 1 }) }, false)
  }
  const tracoCensura = useRef(null)
  const pintarCensura = (pt, comeco) => {
    if (comeco) {
      let c = censuraPincelAlvo()
      if (!c) {
        if (pincelCensura.apagar) return // borracha sem censura pintada: nada a apagar
        c = { ...PADRAO_CENSURA, ...estiloCensura, forma: 'pincel', tipo: 'censura', id: novaId(), nome: t('Censura {n}', { n: camadas.filter((x) => x.tipo === 'censura').length + 1 }), x: 0, y: 0, w: 1, h: 1, girar: 0, opacidade: 1, visivel: true, arquivo: null }
        desenhos.current.set(c.id, { canvas: canvasDesenho(p.w, p.h), arquivo: null, versao: 0 })
        mudar((x) => ({ camadas: [...(x.camadas ?? []), c] }))
      }
      let e = desenhos.current.get(c.id)
      if (!e) {
        e = { canvas: canvasDesenho(p.w, p.h), arquivo: c.arquivo, versao: 0 }
        desenhos.current.set(c.id, e)
      }
      setSelecionada(c.id)
      tracoCensura.current = { id: c.id, e, t: iniciarTraco({ ...PADRAO_PINCEL, tipo: pincelCensura.apagar ? 'borracha' : 'pincel', cor: '#ffffff', tamanho: pincelCensura.tamanho, dureza: 100, opacidade: 100 }, e.canvas, e.canvas.width / p.w) }
    }
    const tr = tracoCensura.current
    if (!tr) return
    tr.t.mover([pt.x, pt.y])
    agendar(() => {
      tr.t.compor()
      tr.e.versao = (tr.e.versao ?? 0) + 1
    })
  }
  const soltarPincelCensura = async () => {
    const tr = tracoCensura.current
    tracoCensura.current = null
    if (!tr) return
    tr.t.compor()
    tr.e.versao = (tr.e.versao ?? 0) + 1
    const arquivo = await paraBlob(tr.e.canvas)
    tr.e.arquivo = arquivo
    mudarCamada(tr.id, { arquivo })
  }
  /** Estilo da censura: muda a selecionada (ou a pintada que o pincel usa) e as próximas. */
  const mudarEstiloCensura = (d) => {
    setEstiloCensura((x) => ({ ...x, ...d }))
    const alvo = modoCensura === 'pincel' ? censuraPincelAlvo() : censuraSel?.forma !== 'pincel' ? censuraSel : null
    if (alvo) {
      const { forma, ...semForma } = d
      mudarCamada(alvo.id, alvo.forma === 'pincel' ? semForma : d)
    }
  }

  /** Estilo da forma: muda a selecionada (se houver) e as próximas. */
  const formaSel = camadaSel?.tipo === 'forma' ? camadaSel : null
  const mudarEstiloForma = (d) => {
    setEstiloForma((x) => ({ ...x, ...d }))
    if (formaSel) mudarCamada(formaSel.id, d)
  }

  /* Pintura: roteia para a ferramenta */
  const aoPintar = (pt, comeco, ev) => {
    if (ferramenta === 'formas') return arrastarForma(pt, comeco, ev)
    if (censurando) return modoCensura === 'pincel' ? pintarCensura(pt, comeco) : arrastarCensura(pt, comeco)
    if (naMascara) return pintarRetoque(pt, comeco)
    if (ferramenta === 'pincel') return pintarDesenho(pt, comeco, ev)
    // Apagar objeto: máscara vermelha (cada traço fica guardado, para desfazer).
    if (!pintura) return
    if (comeco) {
      // Circular (laço), pincel (com a IA, se ligada) ou o ajuste à mão: Adicionar / Tirar (sem IA).
      pintura.tracos.push(modoApagar === 'laco' ? { laco: true, tamanho: Math.max(1.5, Math.max(p.w, p.h) / 400), pontos: [[pt.x, pt.y]] } : { tamanho: tamanhoApagar, pontos: [[pt.x, pt.y]], ...(modoApagar === 'menos' ? { menos: true } : modoApagar === 'mais' ? { mao: true } : {}) })
      pintura.refeitos = []
    } else pintura.tracos.at(-1)?.pontos.push([pt.x, pt.y])
    const t = pintura.tracos.at(-1)
    if (!t) return
    pintarTracoApagar(pintura.ctx, t, t.pontos.length - 2)
    pintura.sujo = true
    pintura.ouvir?.()
  }
  const aoSoltarPintura = () => {
    if (ferramenta === 'formas') return soltarForma()
    if (censurando) return modoCensura === 'pincel' ? soltarPincelCensura() : soltarCensura()
    if (naMascara) return soltarRetoque()
    if (ferramenta === 'pincel') return soltarDesenho()
    if (ferramenta === 'apagar') {
      const t = pintura?.tracos.at(-1)
      if (t?.laco) selecionarNoLaco(t)
      else if (t?.pontos && iaApagar && modoApagar === 'pincel') completarTraco(t)
      else salvarPintura(pintura)
      setVersaoPintura((v) => v + 1)
    }
  }

  /* Desfazer/refazer: prévia pendente primeiro (cancela), depois os traços do apagar objeto, depois o projeto. */
  /*
   * Cada ação volta com Ctrl+Z, na ordem em que foi feita: a prévia pendente,
   * os traços da seleção do apagar objeto (Limpar também é um passo), o próprio
   * apagar (que traz a seleção usada de volta) e o resto do projeto.
   */
  const desfazer = () => {
    if (pendente()) return setRascunho(rascunhoInicial(ferramenta))
    if (ferramenta === 'apagar' && pintura?.tracos.length) return desfazerApagar()
    const apagado = ferramenta === 'apagar' ? pintura?.apagados?.at(-1) : null
    if (apagado && apagado.base === p?.base && historico.podeDesfazer) {
      historico.desfazer()
      pintura.apagados.pop()
      pintura.reapagar = [...(pintura.reapagar ?? []), apagado]
      pintura.restauradoDe = apagado
      pintura.tracos = [...apagado.tracos]
      pintura.refeitos = []
      return redesenharPintura(pintura)
    }
    historico.desfazer()
  }
  const refazer = () => {
    if (ferramenta === 'apagar' && pintura?.refeitos.length) return refazerApagar()
    const apagado = ferramenta === 'apagar' ? pintura?.reapagar?.at(-1) : null
    if (apagado && pintura.restauradoDe === apagado && pintura.tracos.length === apagado.tracos.length && historico.podeRefazer) {
      historico.refazer()
      pintura.reapagar.pop()
      pintura.apagados.push(apagado)
      pintura.restauradoDe = null
      pintura.tracos = []
      return redesenharPintura(pintura)
    }
    historico.refazer()
  }
  const podeDesfazer = historico.podeDesfazer || Boolean(pendente()) || (ferramenta === 'apagar' && Boolean(pintura?.tracos.length))
  const podeRefazer = historico.podeRefazer || (ferramenta === 'apagar' && Boolean(pintura?.refeitos.length))

  /* Clique no vazio da imagem: no Texto cria (ou só tira a seleção); nas outras, tira a seleção. */
  const aoClicarVazio = ({ x, y }) => {
    // Distorcendo: clicar fora sai da distorção e volta à seleção normal da camada.
    if (distorcendo) return setDistorcendo(null)
    if (ferramenta !== 'texto' || (camadaSel && !ehMascara(camadaSel))) {
      setSelecionada(null)
      setEditandoCamada(null)
      return
    }
    adicionarTexto(limitar(x / p.w - 0.25, 0, 0.75), limitar(y / p.h - 0.05, 0, 0.9))
  }
  const aoSelecionarNaTela = (id) => {
    if (distorcendo && id !== distorcendo) {
      // Clicou fora da camada distorcida: sai da distorção (fica a seleção normal dela).
      setDistorcendo(null)
      if (!id) return
    }
    setSelecionada(id)
    // No Texto (ou já editando outra camada), clicar numa camada abre as opções dela.
    const c = camadas.find((x) => x.id === id)
    if (id && (ferramenta === 'texto' || editandoCamada) && !ehMascara(c)) setEditandoCamada(id)
    if (c?.tipo === 'forma') setEstiloForma(estiloDa(c))
    if (c?.tipo === 'censura') setEstiloCensura((x) => ({ ...x, estilo: c.estilo, intensidade: c.intensidade, cor: c.cor, ...(c.forma !== 'pincel' ? { forma: c.forma } : {}) }))
  }
  const editarCamada = (id) => {
    setSelecionada(id)
    setEditandoCamada(id)
  }

  /* ─── Baixar ───────────────────────────────────────────────────────── */
  const contadorDoc = useRef(0)
  const versaoDoc = useMemo(() => (contadorDoc.current += 1), [p]) // muda a cada mudança no projeto
  const chaveEstimativa = baixando ? JSON.stringify([baixando.formato, baixando.qualidade, baixando.fundo, versaoDoc]) : null
  const transparente = Boolean(p) && (p.baseOculta || (fundoAtivo && (fundo.fundo === 'transparente' || (fundo.fundo === 'imagem' && !imagemFundo))))
  const final = () => {
    const m = fundoAtivo ? mascaraFinal() : null
    const base = m ? comporFundo(bitmap, m, fundo, imagemFundo) : bitmap
    return renderizarDocumento({ base, ajustes: p.ajustes, efeitos: efeitosDe(p), camadas, W: p.w, H: p.h, desenhos: desenhos.current, baseOculta: p.baseOculta })
  }
  // Favicon: a imagem-mestre (o arquivo de LADO_DOC px), refeita logo depois de cada mudança: a prévia ao vivo e o arquivo saem dela.
  useEffect(() => {
    if (!favicon || !p || !bitmap) return undefined
    let vivo = true
    const t = setTimeout(async () => {
      try {
        const cv = await final()
        if (vivo) setMestre(cv)
      } catch (e) {
        console.warn('Prévia do favicon:', e)
      }
    }, 90)
    return () => {
      vivo = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favicon, p, bitmap, versaoDesenhos])
  const camFundoIcone = favicon ? (camadas.find((c) => c.fundoIcone) ?? null) : null
  const mudarFundoIcone = (cfg) =>
    mudar((x) => {
      const l = x.camadas ?? []
      const atual = l.find((c) => c.fundoIcone)
      if (!cfg) return { camadas: l.filter((c) => !c.fundoIcone) }
      const nova = camadaDoFundo(cfg, atual?.id)
      return { camadas: atual ? l.map((c) => (c.id === atual.id ? { ...nova, visivel: atual.visivel, bloqueada: atual.bloqueada, sombraCamada: atual.sombraCamada } : c)) : [nova, ...l] }
    })
  const iconeSel = camadaSel?.icone ? camadaSel : null
  const ultimoIcone = useRef(0)
  const mudarIconeSel = async (d) => {
    if (!iconeSel) return
    const n = (ultimoIcone.current += 1)
    const r = await recolorirIcone(iconeSel, d)
    if (n === ultimoIcone.current) mudarCamada(iconeSel.id, r)
  }
  const adicionarIcone = async (id) => {
    const c = await camadaDeIcone(id, opIcone)
    adicionarCamada(c, false)
  }
  const adicionarSimbolo = (txt) => {
    const c = camadaDeTexto(txt, { cor: camFundoIcone ? '#ffffff' : '#111827', tamanho: [...txt].length > 1 ? 0.45 : 0.6 })
    adicionarCamada(c, false)
  }
  const adicionarLetras = (txt, fonte) => {
    const n = [...txt].length
    const c = camadaDeTexto(txt, { fonte, tamanho: n <= 1 ? 0.6 : n === 2 ? 0.42 : n === 3 ? 0.32 : 0.26, cor: camFundoIcone ? '#ffffff' : '#111827' })
    adicionarCamada(c, false)
  }
  /* Ferramenta Logo: a camada de imagem escolhida ou, sem escolha, a de cima */
  const logoAlvo = favicon ? (camadaSel?.tipo === 'imagem' ? camadaSel : ([...camadas].reverse().find((c) => c.tipo === 'imagem') ?? null)) : null
  const camadasAgora = useRef(camadas)
  camadasAgora.current = camadas
  const pedidoLiso = useRef(0)
  /** Tira o fundo liso da logo (a partir do original). false: a logo inteira sumiria. */
  const tirarFundoLisoLogo = async (cfg) => {
    const pedido = ++pedidoLiso.current
    const c = camadasAgora.current.find((x) => x.id === logoAlvo?.id)
    if (!c?.arquivo) return true
    const aparar = !c.recorte && !c.cantos
    const r = await tirarFundoLiso(await bitmapDe(c.arquivoOriginal ?? c.arquivo), cfg, aparar)
    if (pedido !== pedidoLiso.current) return true // veio outro pedido depois (a tolerância mudou)
    if (!r) return false
    trocarArquivoCamada(camadasAgora.current.find((x) => x.id === c.id) ?? c, r.arquivo, aparar ? r.sub : null, { fundoLiso: { ...cfg } })
    return true
  }
  const encaixarLogo = (m) => {
    setMargemLogo(m)
    if (logoAlvo) mudarCamada(logoAlvo.id, caixaEncaixada(logoAlvo, m, p.w, p.h))
  }
  const enviarLogo = async (lista, trocar) => {
    const a = [...(lista ?? [])][0]
    if (!a) return
    try {
      const arquivo = (await ehSvg(a)) ? await paraBlob(await rasterizarSvg(a, 1, 1024)) : a
      const b = await bitmapDe(arquivo)
      const forma = { w: b.width / Math.max(b.width, b.height), h: b.height / Math.max(b.width, b.height) }
      const caixa = caixaEncaixada(forma, margemLogo, p.w, p.h)
      const nome = semExtensao(a.name ?? '') || t('Logo')
      if (trocar && logoAlvo) {
        mudarCamada(logoAlvo.id, { arquivo, arquivoOriginal: null, aparado: null, fundoLiso: null, semFundo: null, recorte: null, cantos: null, nome, ...caixa })
        setSelecionada(logoAlvo.id)
      } else adicionarCamada({ ...novaCamadaImagem(arquivo, b.width, b.height, p.w, p.h, nome), ...caixa }, false)
    } catch {
      setErro(t('Não foi possível abrir essa imagem.'))
    }
  }
  const arquivoDaLogo = logoAlvo?.arquivoOriginal ?? logoAlvo?.arquivo ?? null
  const arquivoAtualLogo = logoAlvo?.arquivo ?? null
  useEffect(() => {
    if (!favicon || ferramenta !== 'logo' || !arquivoAtualLogo) return setAnaliseLogo(null)
    let vivo = true
    setAnaliseLogo(null)
    // Já sem fundo: diz isso; senão, como é o fundo do original
    Promise.all([bitmapDe(arquivoAtualLogo), arquivoDaLogo !== arquivoAtualLogo ? bitmapDe(arquivoDaLogo) : null])
      .then(([agora, antes]) => {
        if (!vivo) return
        const a = analisarFundo(agora)
        setAnaliseLogo(a.transparente || !antes ? a : analisarFundo(antes))
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [favicon, ferramenta, arquivoDaLogo, arquivoAtualLogo])
  const usarCor = (cor) => {
    const c = camadaSel
    if (!c) return mudarFundoIcone({ ...(camFundoIcone?.fundoIcone ?? {}), tipo: camFundoIcone?.fundoIcone?.tipo ?? 'cor', cor1: cor })
    if (c.fundoIcone) return mudarFundoIcone({ ...c.fundoIcone, cor1: cor })
    if (c.icone) return mudarIconeSel({ cor })
    if (c.tipo === 'texto') return mudarCamada(c.id, { cor })
    if (c.tipo === 'forma') return mudarCamada(c.id, c.estilo === 'ambos' ? { corPreenchimento: cor } : { cor })
    return undefined
  }
  const gerarFavicon = () =>
    tarefaFav.executar(async ({ progresso }) => {
      const m = await final()
      const svg = svgDoDocumento(camadas, { baseVisivel: false, icones: ICONES })
      const { itens, html } = await gerarPacote(m, { ...PADRAO_EXPORTAR, ...exportarFav, svg }, progresso)
      setHtmlFav(html)
      return itens
    }, t('Gerando os ícones'))

  // "Meus projetos": nome e prévia (a imagem como sai no Baixar).
  useProjetoSalvo({
    pronto: pPronto && (!p || Boolean(bitmap)),
    vazio: !p,
    versao: p,
    nome: p?.nome?.replace(/-editad[ao]$/, ''),
    gerar: () => (p && bitmap ? final() : null),
  })
  useEffect(() => {
    if (!baixando || !bitmap) return undefined
    let vivo = true
    const t = setTimeout(async () => {
      try {
        const blob = await codificar(await final(), { formato: baixando.formato, qualidade: baixando.qualidade, fundo: baixando.fundo, otimizar: baixando.formato === 'png' })
        if (vivo) setEstimativa({ chave: chaveEstimativa, blob })
      } catch (e) {
        console.error(e)
        if (vivo) setEstimativa(null)
      }
    }, 450)
    return () => {
      vivo = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveEstimativa])
  const abrirBaixar = async () => {
    await concluirPendente()
    setBaixando({ formato: transparente && p.tipo === 'jpg' ? 'png' : p.tipo, qualidade: 90, fundo: '#ffffff' })
  }
  const baixarAgora = async (nome) => {
    const s = baixando
    const chave = chaveEstimativa
    setBaixando(null)
    if (nome !== p.nome) mudar({ nome }) // (sem passo vazio no Ctrl+Z)
    const pronta = estimativa?.chave === chave ? estimativa.blob : null
    const blob = pronta ?? (await codificar(await final(), { formato: s.formato, qualidade: s.qualidade, fundo: s.fundo, otimizar: s.formato === 'png' }))
    baixarBlob(blob, `${nome}.${s.formato}`)
  }

  /* ─── Zoom ─────────────────────────────────────────────────────────── */
  const maximo = p ? zoomMaximo(p.w, p.h) : 8
  const zoomEm = (fator) => setZoom(limitar((zoom === 'ajustar' ? escalaAtual : zoom) * fator, ZOOM_MINIMO, maximo))

  /* ─── Atalhos ──────────────────────────────────────────────────────── */
  const teclas = useRef(null)
  teclas.current = (e) => {
    if (document.querySelector('dialog[open]')) return
    const digitando = e.target.closest?.('input:not([type=range]):not([type=checkbox]), textarea, select, [contenteditable]')
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (digitando) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault()
        desfazer()
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault()
        refazer()
      } else if (p && (k === '=' || k === '+' || k === '-' || k === '0' || k === '1')) {
        e.preventDefault()
        if (k === '0') setZoom('ajustar')
        else if (k === '1') setZoom(1)
        else zoomEm(k === '-' ? 1 / 1.25 : 1.25)
      }
      return
    }
    // Enter faz valer a prévia (recorte, endireitar, tamanho digitado) — também de dentro do campo de tamanho.
    if (e.key === 'Enter' && pendente() && (!digitando || e.target.closest?.('[data-campo-tamanho]'))) {
      e.preventDefault()
      concluirPendente()
      return
    }
    if (digitando) return
    if (contaGotas && e.key === 'Escape') setContaGotas(null)
    else if (e.key === 'h' || e.key === 'H') setMao((m) => !m)
    else if (camadaSel && (camadasInterativas || editandoCamada) && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault()
      acoesCamada.excluir(camadaSel.id)
    } else if (camadaSel && e.key.startsWith('Arrow') && !ehMascara(camadaSel)) {
      e.preventDefault()
      const passo = e.shiftKey ? 10 : 1
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      mudarCamada(camadaSel.id, deslocarCamada(camadaSel, d[0] * passo, d[1] * passo))
    } else if (e.key === 'Escape') {
      if (detectando) cancelarDeteccoes()
      else if (detectandoRecorte) cancelarRecorteIa()
      else if (objetoRecorte) setObjetoRecorte(false)
      else if (distorcendo) setDistorcendo(null)
      else if (pendente()) setRascunho(rascunhoInicial(ferramenta))
      else if (editandoCamada) setEditandoCamada(null)
      else setSelecionada(null)
    }
  }
  useEffect(() => {
    const f = (e) => teclas.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  const ocupado = aplicando || tarefaIa.fase === 'processando' || tarefaCamada.fase === 'processando'
  const estimado = estimativa && estimativa.chave === chaveEstimativa ? estimativa.blob : null
  const pintando = ferramenta === 'apagar' || ferramenta === 'pincel' || ferramenta === 'formas' || (naMascara && Boolean(fundoUi.pincel))
  // Formas e censura em caixa: arrastar no vazio cria; clicar numa camada a seleciona (e move).
  const camadasInterativas = !mao && !contaGotas && (ferramenta === 'formas' || (censurando && modoCensura === 'caixa') || !pintando) && ferramenta !== 'recortar'
  const pincelTela = censurando ? { tamanho: modoCensura === 'pincel' ? pincelCensura.tamanho : 0 } : ferramenta === 'apagar' ? { tamanho: modoApagar === 'laco' ? 0 : tamanhoApagar } : ferramenta === 'pincel' ? { tamanho: tamanhoDoCursor(pincel) } : naMascara && fundoUi.pincel ? { tamanho: fundoUi.pincel === 'varinha' ? 0 : (fundoUi.tamanhoPincel ?? pincelFundoPadrao) } : null
  const zoomPct = Math.round(escalaAtual * 100)
  const baseBloqueada = Boolean(p?.baseBloqueada)
  const ferramentaDaBase = FERRAMENTAS.find((f) => f.id === ferramenta)?.base
  // Filtros e Efeitos valem na camada de imagem selecionada (como nos editores profissionais); sem ela, na foto.
  const camAlvo = ferramenta === 'filtros' || ferramenta === 'efeitos' ? (camadas.find((c) => c.id === selecionada && c.tipo === 'imagem') ?? null) : null
  const fa = camAlvo ?? p ?? {}
  const mudarAlvo = (d) => (camAlvo ? mudarCamada(camAlvo.id, d) : mudar(d))
  const alvoAjuste = camAlvo ? { camada: { nome: nomeDaCamada(camAlvo) }, aoUsarFoto: () => setSelecionada(null) } : null

  /* ─── Painéis ──────────────────────────────────────────────────────── */
  // Cada ferramenta: cabeçalho, botões de tópico (um aberto por vez), conteúdo e rodapé (painel.jsx).
  const infoFerramenta = FERRAMENTAS.find((x) => x.id === ferramenta)
  const tituloPainel = TITULO_PAINEL[ferramenta] ?? NOME_FERRAMENTA[ferramenta]
  const cab = { icone: infoFerramenta?.icone, titulo: tituloPainel ? t(tituloPainel) : tituloPainel, dica: infoFerramenta?.dica ? t(infoFerramenta.dica) : undefined }
  const topicoDe = (chave, itens) => (itens.some((t) => t.id === topicosSalvos?.[chave]) ? topicosSalvos[chave] : itens[0].id)
  const definirTopico = (chave, v) => setTopicosSalvos((x) => ({ ...(x ?? {}), [chave]: v }))
  const ctxTopicos = { ler: (k) => topicosSalvos?.[k], definir: definirTopico }

  const painelDaCamada = (cam, extra = {}) => (
    <PainelCamada
      key={cam.id}
      camada={cam}
      mudar={mudarCamada}
      acoes={acoesCamada}
      focarTexto={focarTexto === cam.id}
      distorcendo={distorcendo === cam.id}
      aoFocado={() => setFocarTexto(null)}
      contaGotasAtivo={contaGotas?.alvo === 'camada' && contaGotas.id === cam.id}
      segmentar={
        cam.tipo === 'imagem' ? (
          <BotaoSegmentarCamada tarefa={tarefaCamada} aoClicar={() => acoesCamada.segmentar(cam.id)} aoRestaurar={cam.arquivoOriginal ? () => acoesCamada.restaurarOriginal(cam.id) : null} desativado={ocupado} />
        ) : null
      }
      {...extra}
    />
  )

  /** "+ Adicionar" das camadas. */
  const adicionarDoMenu = (tipo) => {
    if (tipo === 'imagem') return entradaCamada.current?.click()
    if (tipo === 'texto') return adicionarTexto()
    if (tipo === 'forma') return escolher('formas')
    const c = adicionarDesenho()
    escolher('pincel')
    return setSelecionada(c.id)
  }

  const botoesAplicar = ({ cancelar, aplicar, pode, icone = 'check', dados = {} }) => (
    <div className="grid grid-cols-2 gap-2">
      <Botao variante="secundario" onClick={cancelar} disabled={!pode || ocupado} {...dados.cancelar}>
        {t('Cancelar')}
      </Botao>
      <Botao icone={icone} onClick={aplicar} disabled={!pode || ocupado} {...dados.aplicar}>
        {t('Aplicar')}
      </Botao>
    </div>
  )

  const painelDaFerramenta = () => {
    if (!p) {
      return (
        <Painel icone="imagem" titulo={favicon ? t('Novo favicon') : t('Nenhuma imagem aberta')} dica={favicon ? t('Envie sua logo ou comece do zero.') : t('Escolha uma imagem para começar.')}>
          <p className="text-sm text-suave">{favicon ? t('Depois de começar, as ferramentas, as camadas e a prévia ao vivo aparecem aqui.') : t('Abra uma imagem para ver as opções.')}</p>
        </Painel>
      )
    }
    if (ferramenta === 'logo')
      return (
        <PainelLogo
          key={logoAlvo?.id ?? 'sem-logo'}
          cab={cab}
          logo={logoAlvo}
          analise={analiseLogo}
          extensoes={EXTENSOES_IMAGEM.map((e) => `.${e}`).join(',')}
          aoEnviar={(l) => enviarLogo(l, false)}
          aoTrocar={(l) => enviarLogo(l, true)}
          aoTirarLiso={tirarFundoLisoLogo}
          aoIa={() => logoAlvo && acoesCamada.segmentar(logoAlvo.id)}
          aoRestaurar={() => logoAlvo && acoesCamada.restaurarOriginal(logoAlvo.id)}
          tarefa={tarefaCamada}
          ocupado={ocupado}
          margem={margemLogo}
          aoMargem={encaixarLogo}
          aoCentralizar={() => logoAlvo && mudarCamada(logoAlvo.id, { x: (1 - logoAlvo.w) / 2, y: (1 - logoAlvo.h) / 2 })}
        />
      )
    if (ferramenta === 'icone') return <PainelIcone cab={cab} cfg={camFundoIcone?.fundoIcone ?? null} aoMudar={mudarFundoIcone} />
    if (ferramenta === 'biblioteca')
      return (
        <PainelBiblioteca
          cab={cab}
          opIcone={opIcone}
          setOpIcone={setOpIcone}
          iconeSel={iconeSel}
          aoMudarIcone={mudarIconeSel}
          aoAdicionarIcone={adicionarIcone}
          aoSimbolo={adicionarSimbolo}
          aoLetras={adicionarLetras}
          aoCor={usarCor}
          alvoCor={camadaSel ? t('a camada {nome}', { nome: nomeDaCamada(camadaSel) }) : t('o fundo do ícone')}
        />
      )
    if (ferramentaDaBase && baseBloqueada && !camAlvo) {
      return (
        <Painel {...cab}>
          <p className="rounded-lg border border-borda bg-superficie-2 p-3 text-sm text-suave">{t('A imagem de fundo está bloqueada. Desbloqueie em Camadas (o cadeado) para mexer nela.')}</p>
          <Botao variante="secundario" tamanho="p" icone="desbloquear" className="self-start" onClick={() => mudar({ baseBloqueada: false })}>
            {t('Desbloquear')}
          </Botao>
        </Painel>
      )
    }
    if (ferramenta === 'filtros') {
      const personalizadoSalvo = fa.personalizado ?? (!fa.filtro && !ehNeutro(fa.ajustes) ? fa.ajustes : null)
      return (
        <PainelFiltros
          cab={cab}
          reduzida={camAlvo ? miniCamada?.canvas : reduzida.current}
          versao={camAlvo ? miniCamada?.chave : versaoReduzida}
          filtro={fa.filtro?.id === 'personalizado' || (!fa.filtro && !ehNeutro(fa.ajustes)) ? { id: 'personalizado', k: 1 } : fa.filtro}
          personalizado={personalizadoSalvo}
          aoEscolher={(id, k) => mudarAlvo({ ajustes: ajustesDoFiltro(id, k), filtro: id === 'original' ? null : { id, k } })}
          aoPersonalizar={() => {
            const f = fa.filtro
            if (f && f.id !== 'personalizado' && f.id !== 'original') {
              // Com um filtro pronto escolhido: o Personalizado começa dos valores dele (só neste projeto).
              const a = ajustesDoFiltro(f.id, f.k ?? 1)
              mudarAlvo({ ajustes: a, filtro: { id: 'personalizado', k: 1 }, personalizado: a, filtroBase: { id: f.id, k: f.k ?? 1 } })
            } else {
              mudarAlvo({ ajustes: personalizadoSalvo ?? NEUTRO, filtro: personalizadoSalvo ? { id: 'personalizado', k: 1 } : null, personalizado: personalizadoSalvo, ...(personalizadoSalvo ? {} : { filtroBase: null }) })
            }
            setVerAjustes(true)
          }}
          filtroBase={fa.filtroBase}
          aoRedefinir={() => {
            const b = fa.filtroBase
            const a = b ? ajustesDoFiltro(b.id, b.k) : NEUTRO
            mudarAlvo({ ajustes: a, filtro: b ? { id: 'personalizado', k: 1 } : null, personalizado: b ? a : null })
          }}
          verAjustes={verAjustes}
          aoVerAjustes={setVerAjustes}
          ajustes={fa.ajustes}
          // Mexer nos ajustes = o filtro "Personalizado" (fica guardado mesmo trocando de filtro).
          alvo={alvoAjuste}
          mudarAjustes={(a) => mudarAlvo({ ajustes: a, filtro: ehNeutro(a) ? null : { id: 'personalizado', k: 1 }, personalizado: ehNeutro(a) ? null : a })}
        />
      )
    }
    if (ferramenta === 'efeitos') {
      return <PainelEfeitos cab={cab} reduzida={camAlvo ? miniCamada?.canvas : reduzida.current} versao={camAlvo ? miniCamada?.chave : versaoReduzida} ajustes={fa.ajustes} efeitos={efeitosDe(fa)} aoMudar={(efeitos) => mudarAlvo({ efeitos, efeito: null })} alvo={alvoAjuste} />
    }
    if (ferramenta === 'desfocar') {
      const desfocado = Boolean(fundo.automatico) && fundo.fundo === 'desfocado'
      const desfocar = () => {
        mudarFundo({ fundo: 'desfocado', desfoque: fundo.fundo === 'desfocado' ? fundo.desfoque : Math.max(fundo.desfoque ?? 0, 18) })
        if (!fundo.automatico) executarIa('fundo')
      }
      return (
        <PainelFundo
          cab={cab}
          modo="desfocar"
          principal={
            <>
              {tarefaIa.fase === 'processando' ? (
                <Progresso valor={tarefaIa.progresso} rotulo={tarefaIa.rotulo} aoCancelar={tarefaIa.cancelar} />
              ) : desfocado ? (
                <p className="flex items-center gap-2 rounded-lg border border-acento/40 bg-acento/10 p-2.5 text-sm text-tinta" data-fundo-desfocado="">
                  <Icone nome="check" tamanho={16} className="shrink-0 text-acento" />
                  {t('Fundo desfocado. Sobrou ou faltou algo? Use Retocar.')}
                </p>
              ) : (
                <Botao tamanho="g" icone="abertura" onClick={desfocar} disabled={ocupado} data-desfocar-fundo="">
                  {fundo.automatico ? t('Usar o fundo desfocado') : t('Desfocar o fundo')}
                </Botao>
              )}
              {tarefaIa.fase === 'erro' ? <Aviso tom="erro">{tarefaIa.mensagem}</Aviso> : null}
              <Bloqueavel ativo={desfocado}>
                <Deslizante rotulo={t('Quanto desfocar')} valor={fundo.desfoque} aoMudar={(v) => mudarFundo({ desfoque: v })} min={2} max={60} formatar={(v) => `${Math.round((v / 60) * 100)}%`} />
              </Bloqueavel>
              <p className="text-xs text-fraca">
                {desfocado
                  ? t('A pessoa (ou o objeto principal) fica nítida e o resto desfoca, como no modo retrato do celular.')
                  : t('A IA reconhece a pessoa ou o objeto principal e desfoca o resto, como no modo retrato. Processado no seu aparelho.')}
              </p>
            </>
          }
          r={{ ...fundo, ...fundoUi, automatico: fundo.automatico }}
          mudar={(d) => {
            const ui = {}
            const doc = {}
            for (const [k, v] of Object.entries(d)) (k in FUNDO_UI ? ui : doc)[k] = v
            if (Object.keys(ui).length) setFundoUi((x) => ({ ...x, ...ui }))
            if (Object.keys(doc).length) mudarFundo(doc)
          }}
          restaurar={restaurarFundo}
          desfazerTraco={desfazer}
          tamanhoPadrao={pincelFundoPadrao}
          tamanhoMax={Math.max(20, Math.round(Math.max(p.w, p.h) / 4))}
        />
      )
    }
    if (ferramenta === 'girar' && rascunho) {
      const temAngulo = Boolean(rascunho.angulo)
      const itens = [
        { id: 'girar', rotulo: t('Girar e espelhar'), icone: 'girar' },
        { id: 'endireitar', rotulo: t('Endireitar'), icone: 'regua' },
      ]
      const topico = topicoDe('girar', itens)
      return (
        <Painel
          {...cab}
          topicos={{ chave: 'girar', itens, valor: topico, aoMudar: (v) => definirTopico('girar', v), rotulo: t('Girar') }}
          rodape={
            topico === 'endireitar' || temAngulo ? (
              <>
                {botoesAplicar({ cancelar: () => setRascunho(rascunhoInicial('girar')), aplicar: aplicarEndireitar, pode: temAngulo, dados: { cancelar: { 'data-cancelar-endireitar': '' }, aplicar: { 'data-aplicar-endireitar': '' } } })}
                <p className="text-xs text-fraca">{t('O endireitar só vale quando você aplica. Esc desfaz a prévia.')}</p>
              </>
            ) : null
          }
        >
          {topico === 'girar' ? (
            <>
              <Grupo titulo={t('Girar 90°')}>
                <div className="grid grid-cols-2 gap-2">
                  <Botao variante="secundario" icone="girarAnti" onClick={() => girar90(-1)} disabled={ocupado} data-girar="anti">
                    {t('90° esquerda')}
                  </Botao>
                  <Botao variante="secundario" icone="girar" onClick={() => girar90(1)} disabled={ocupado} data-girar="horario">
                    {t('90° direita')}
                  </Botao>
                </div>
              </Grupo>
              <Grupo titulo={t('Espelhar')}>
                <div className="grid grid-cols-2 gap-2">
                  <Botao variante="secundario" icone="espelhar" onClick={() => espelhar(true)} disabled={ocupado} title={t('Espelhar na horizontal (esquerda e direita trocam)')} data-girar="horizontal">
                    {t('Horizontal')}
                  </Botao>
                  <Botao variante="secundario" icone="espelharV" onClick={() => espelhar(false)} disabled={ocupado} title={t('Espelhar na vertical (cima e baixo trocam)')} data-girar="vertical">
                    {t('Vertical')}
                  </Botao>
                </div>
              </Grupo>
            </>
          ) : (
            <>
              <p className="text-xs text-fraca">{t('Desenhe uma linha na imagem por cima de algo que deveria estar reto (horizonte, parede), ou use o ângulo.')}</p>
              <Deslizante rotulo={t('Ângulo')} valor={rascunho.angulo} aoMudar={(v) => setRascunho((r) => ({ ...r, angulo: v }))} min={-45} max={45} passo={0.1} formatar={(v) => `${v.toLocaleString(tagIdioma())}°`} />
              <Bloqueavel ativo={temAngulo}>
                <Escolhas
                  rotulo={t('Bordas')}
                  atributo="data-bordas"
                  valor={rascunho.bordas}
                  aoMudar={(v) => setRascunho((r) => ({ ...r, bordas: v }))}
                  opcoes={[
                    ['recortar', t('Cortar as bordas')],
                    ['expandir', t('Expandir a tela')],
                  ]}
                />
              </Bloqueavel>
            </>
          )}
        </Painel>
      )
    }
    if (ferramenta === 'recortar' && rascunho) {
      const temRecorte = pendente() === 'recorte'
      const itens = [
        { id: 'proporcao', rotulo: t('Proporção'), icone: 'recortar' },
        { id: 'objeto', rotulo: t('Objeto (IA)'), icone: 'magica', titulo: t('Encaixar a caixa num objeto, com a IA') },
      ]
      const topico = topicoDe('recortar', itens)
      return (
        <Painel
          {...cab}
          topicos={{
            chave: 'recortar',
            itens,
            valor: topico,
            aoMudar: (v) => {
              if (v !== 'objeto') setObjetoRecorte(false)
              definirTopico('recortar', v)
            },
            rotulo: t('Recortar'),
          }}
          rodape={
            <>
              {botoesAplicar({ cancelar: () => setRascunho(rascunhoInicial('recortar')), aplicar: aplicarRecorte, pode: temRecorte, icone: 'recortar', dados: { cancelar: { 'data-cancelar-recorte': '' }, aplicar: { 'data-aplicar-recorte': '' } } })}
              <p className="text-xs text-fraca tabular-nums">
                {t('{w} × {h} px · só vale quando você aplica (ou Enter).', { w: Math.round(rascunho.w), h: Math.round(rascunho.h) })}
              </p>
            </>
          }
        >
          {topico === 'proporcao' ? (
            <>
              <div className="grid grid-cols-4 gap-1.5">
                {PROPORCOES.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    aria-pressed={rascunho.prop === pr.id}
                    onClick={() => {
                      if (!pr.valor) return setRascunho((r) => ({ ...r, x: 0, y: 0, w: p.w, h: p.h, proporcao: null, prop: 'livre' }))
                      const w = Math.min(p.w, p.h * pr.valor)
                      const h = w / pr.valor
                      return setRascunho((r) => ({ ...r, x: (p.w - w) / 2, y: (p.h - h) / 2, w, h, proporcao: pr.valor, prop: pr.id }))
                    }}
                    className={`h-9 rounded-lg border text-xs font-semibold tabular-nums transition-colors disabled:opacity-40 ${rascunho.prop === pr.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}
                  >
                    {pr.id === 'livre' ? t(pr.rotulo) : pr.rotulo}
                  </button>
                ))}
              </div>
              <p className="text-xs text-fraca">{t('Arraste as alças na imagem para ajustar a área que fica.')}</p>
            </>
          ) : (
            <>
              <Botao
                variante={objetoRecorte ? 'primario' : 'secundario'}
                icone="magica"
                onClick={() => {
                  setAvisoRecorte(null)
                  setObjetoRecorte((x) => !x)
                }}
                aria-pressed={objetoRecorte}
                disabled={ocupado || detectandoRecorte}
                data-recorte-objeto=""
              >
                {objetoRecorte ? t('Clique no objeto na imagem…') : t('Encaixar no objeto')}
              </Botao>
              <p className="text-xs text-fraca">
                {avisoRecorte === 'nada'
                  ? t('A IA não achou um objeto nesse ponto. Tente clicar mais no meio dele.')
                  : avisoRecorte === 'erro'
                    ? t('A IA não funcionou neste aparelho. Ajuste a caixa pelas alças.')
                    : t('Clique no objeto e a caixa de recorte encaixa em volta dele (com a proporção escolhida). Depois é só Aplicar.')}
              </p>
            </>
          )}
        </Painel>
      )
    }

    if (ferramenta === 'tamanho' && rascunho) {
      const itens = [
        { id: 'medidas', rotulo: t('Medidas'), icone: 'regua' },
        { id: 'redes', rotulo: t('Redes sociais'), icone: 'compartilhar' },
      ]
      const topico = topicoDe('tamanho', itens)
      return (
        <Painel {...cab} topicos={{ chave: 'tamanho', itens, valor: topico, aoMudar: (v) => definirTopico('tamanho', v), rotulo: t('Tamanho') }}>
          {topico === 'medidas' ? (
            <>
              <div className="grid grid-cols-2 gap-3" data-campo-tamanho="">
                <Entrada
                  rotulo={t('Largura')}
                  type="number"
                  min="1"
                  sufixo="px"
                  valor={String(rascunho.w)}
                  onBlur={() => concluirRef.current?.()}
                  aoMudar={(v) => {
                    const nw = Math.max(1, Math.round(Number(v) || 1))
                    setRascunho((r) => ({ ...r, w: nw, h: r.trava ? Math.max(1, Math.round((nw * p.h) / p.w)) : r.h }))
                    agendarTamanho()
                  }}
                />
                <Entrada
                  rotulo={t('Altura')}
                  type="number"
                  min="1"
                  sufixo="px"
                  valor={String(rascunho.h)}
                  onBlur={() => concluirRef.current?.()}
                  aoMudar={(v) => {
                    const nh = Math.max(1, Math.round(Number(v) || 1))
                    setRascunho((r) => ({ ...r, h: nh, w: r.trava ? Math.max(1, Math.round((nh * p.w) / p.h)) : r.w }))
                    agendarTamanho()
                  }}
                />
              </div>
              <Caixa rotulo={t('Manter a proporção')} marcado={rascunho.trava} aoMudar={(v) => setRascunho((r) => ({ ...r, trava: v }))} />
              <Grupo titulo={t('Atalhos')}>
                <div className="flex flex-wrap gap-1.5">
                  {[25, 50, 75, 150, 200].map((pc) => (
                    <button key={pc} type="button" disabled={ocupado} onClick={() => aplicarTamanho(Math.max(1, Math.round((p.w * pc) / 100)), Math.max(1, Math.round((p.h * pc) / 100)))} className="h-8 rounded-lg border border-borda px-2.5 text-xs font-semibold text-suave tabular-nums hover:text-tinta disabled:opacity-40">
                      {pc}%
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={ocupado || !tamanhoOriginal || (tamanhoOriginal.w === p.w && tamanhoOriginal.h === p.h)}
                    onClick={() => aplicarTamanho(tamanhoOriginal.w, tamanhoOriginal.h)}
                    title={tamanhoOriginal ? t('Volta à resolução da foto: {w} × {h}', { w: tamanhoOriginal.w, h: tamanhoOriginal.h }) : undefined}
                    className="h-8 rounded-lg border border-borda px-2.5 text-xs font-semibold text-suave tabular-nums hover:text-tinta disabled:opacity-40"
                    data-tamanho-original=""
                  >
                    {t('Original')}
                  </button>
                </div>
              </Grupo>
              <p className="text-xs text-fraca">{t('Também dá para arrastar as alças da imagem: perto do tamanho atual ou do original, ela gruda nele.')}</p>
            </>
          ) : (
            <ul className="flex flex-col gap-1.5" aria-label={t('Tamanhos de rede social')}>
              {REDES.map((r) => {
                const atual = p.w === r.w && p.h === r.h
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => aplicarTamanho(r.w, r.h, true)}
                      aria-pressed={atual}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:opacity-40 ${atual ? 'border-acento bg-acento/10 text-tinta' : 'border-borda text-suave hover:border-borda-forte hover:text-tinta'}`}
                      data-rede={r.id}
                    >
                      <span className="min-w-0 truncate font-semibold">{t(r.nome)}</span>
                      <span className="shrink-0 text-xs text-fraca tabular-nums">
                        {r.w}×{r.h}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Painel>
      )
    }
    if (ferramenta === 'fundo') {
      return (
        <PainelFundo
          cab={cab}
          r={{ ...fundo, ...fundoUi, automatico: fundo.automatico }}
          mudar={(d) => {
            const ui = {}
            const doc = {}
            for (const [k, v] of Object.entries(d)) (k in FUNDO_UI ? ui : doc)[k] = v
            if (Object.keys(ui).length) setFundoUi((x) => ({ ...x, ...ui }))
            if (Object.keys(doc).length) mudarFundo(doc)
          }}
          restaurar={restaurarFundo}
          desfazerTraco={desfazer}
          tamanhoPadrao={pincelFundoPadrao}
          tamanhoMax={Math.max(20, Math.round(Math.max(p.w, p.h) / 4))}
          carregandoImagem={Boolean(fundo.imagem) && fundo.fundo === 'imagem' && !imagemFundo}
          segmentar={<BotaoSegmentar tarefa={tarefaIa} aoClicar={() => executarIa('fundo')} desativado={ocupado} feito={Boolean(fundo.automatico)} />}
          aoContaGotas={() => setContaGotas((x) => (x ? null : { alvo: 'fundo' }))}
          contaGotasAtivo={contaGotas?.alvo === 'fundo'}
          separar={
            <div className="flex flex-col gap-1.5 rounded-lg border border-borda bg-superficie-2 p-2.5">
              <Botao variante="secundario" tamanho="p" icone="camadas" className="self-start" onClick={separarEmCamadas} disabled={!fundoAtivo || ocupado} data-separar-camadas="">
                {t('Separar em camadas')}
              </Botao>
              <p className="text-xs text-fraca">{fundoAtivo ? t('A pessoa (ou o objeto) e o fundo viram camadas: mova, gire e mude o tamanho de cada um sozinho.') : t('Depois de remover o fundo: a pessoa e o fundo viram camadas separadas.')}</p>
              {erroSeparar ? <Aviso tom="erro">{erroSeparar}</Aviso> : null}
            </div>
          }
        />
      )
    }
    if (ferramenta === 'apagar') {
      const haSelecao = temSelecao(pintura)
      const dica = {
        preparando: t('Preparando a IA (na primeira vez baixa ~14 MB)…'),
        inteira: modoApagar === 'laco' ? t('A IA não achou um objeto ali: vale a área circulada inteira.') : t('A IA não achou um objeto ali: vale o que você pintou.'),
        erro: t('A IA não funcionou neste aparelho: vale a seleção como você desenhou.'),
        cancelada: t('Detecção cancelada: vale a seleção como você desenhou.'),
      }
      const itens = [
        { id: 'selecionar', rotulo: t('Selecionar'), icone: 'laco', titulo: t('Circular ou pintar o objeto (com a IA)') },
        { id: 'mao', rotulo: t('Completar à mão'), icone: 'pincel', titulo: t('Adicionar ou tirar da seleção, sem IA') },
      ]
      const aMao = modoApagar === 'mais' || modoApagar === 'menos'
      return (
        <Painel
          {...cab}
          topicos={{ chave: 'apagar', itens, valor: aMao ? 'mao' : 'selecionar', aoMudar: (v) => setModoApagar(v === 'mao' ? (aMao ? modoApagar : 'mais') : aMao ? 'laco' : modoApagar), rotulo: t('Apagar objeto') }}
          rodape={
            <>
              {detectando ? null : (
                <p className="text-xs text-fraca" data-estado-selecao={iaApagar ? (estadoSelecao ?? '') : 'sem-ia'}>
                  {modoApagar === 'mais'
                    ? t('Pinte o que faltou na seleção da IA: entra do jeito que você pintar.')
                    : modoApagar === 'menos'
                      ? t('Pinte o que não deve ser apagado: sai da seleção.')
                      : (iaApagar && dica[estadoSelecao]) || (modoApagar === 'laco' ? t('Desenhe uma volta em torno do que quer apagar (uma logo, uma pessoa).') : t('Pinte por cima do que quer apagar.'))}
                </p>
              )}
              {tarefaIa.fase === 'processando' ? (
                <Progresso valor={tarefaIa.progresso} rotulo={tarefaIa.rotulo} aoCancelar={tarefaIa.cancelar} />
              ) : (
                <Botao tamanho="g" icone="magica" onClick={() => executarIa('apagar')} disabled={ocupado || !haSelecao || detectando > 0} title={detectando ? t('Espere a IA terminar de detectar o objeto') : undefined} data-ia="apagar">
                  {t('Apagar a seleção')}
                </Botao>
              )}
              {tarefaIa.fase === 'erro' ? <Aviso tom="erro">{tarefaIa.mensagem}</Aviso> : null}
              <div className="flex flex-wrap gap-1.5">
                <Botao variante="secundario" tamanho="p" icone="desfazer" onClick={desfazer} disabled={!podeDesfazer} data-desfazer-apagar="">
                  {t('Desfazer (Ctrl+Z)')}
                </Botao>
                <Botao variante="fantasma" tamanho="p" onClick={limparPintura} disabled={!haSelecao}>
                  {t('Limpar')}
                </Botao>
              </div>
            </>
          }
        >
          {aMao ? (
            <Escolhas
              rotulo={t('Completar à mão')}
              atributo="data-modo-apagar"
              valor={modoApagar}
              aoMudar={setModoApagar}
              opcoes={[
                ['mais', t('Adicionar'), 'pincel'],
                ['menos', t('Tirar'), 'borracha'],
              ]}
            />
          ) : (
            <Escolhas
              rotulo={t('Como selecionar')}
              atributo="data-modo-apagar"
              valor={modoApagar}
              aoMudar={setModoApagar}
              opcoes={[
                ['laco', t('Circular o objeto'), 'laco'],
                ['pincel', t('Pincel'), 'pincel'],
              ]}
            />
          )}
          <Bloqueavel ativo={modoApagar !== 'laco'}>
            <Deslizante rotulo={t('Tamanho do pincel')} valor={tamanhoApagar} aoMudar={setTamanhoApagar} min={4} max={300} formatar={(v) => `${v} px`} />
          </Bloqueavel>
          {aMao ? (
            <p className="text-xs text-fraca">{t('Aqui a IA não entra: a seleção fica exatamente como você pintar.')}</p>
          ) : (
            <div className="rounded-lg border border-borda p-2.5">
              <Caixa
                rotulo={t('Seleção inteligente (IA)')}
                dica={modoApagar === 'laco' ? t('A IA acha o objeto dentro da volta e a seleção encaixa no contorno dele.') : t('A IA completa o objeto que você pintou, no contorno exato dele.')}
                marcado={iaApagar}
                aoMudar={(v) => {
                  if (!v) cancelarDeteccoes()
                  setIaApagar(v)
                }}
              />
            </div>
          )}
        </Painel>
      )
    }

    if (ferramenta === 'pincel') {
      return (
        <PainelPincel
          cab={cab}
          pincel={pincel}
          mudar={(d) => setPincel((x) => ({ ...x, ...d }))}
          camada={camadaSel?.tipo === 'desenho' ? camadaSel : ([...camadas].reverse().find((c) => c.tipo === 'desenho' && c.visivel !== false) ?? null)}
          aoNovaCamada={adicionarDesenho}
          aoContaGotas={() => setContaGotas((x) => (x?.alvo === 'pincel' ? null : { alvo: 'pincel' }))}
          contaGotasAtivo={contaGotas?.alvo === 'pincel'}
          semCensura={favicon}
          censura={{
            estilo: censuraSel ? { ...PADRAO_CENSURA, ...censuraSel } : modoCensura === 'pincel' && censuraPincelAlvo() ? { ...PADRAO_CENSURA, ...censuraPincelAlvo() } : { ...PADRAO_CENSURA, ...estiloCensura },
            mudarEstilo: mudarEstiloCensura,
            pincel: pincelCensura,
            mudarPincel: (d) => setPincelCensura((x) => ({ ...x, ...d })),
            selecionada: censuraSel,
            aoMudarModo: () => setSelecionada(null),
            aoExcluir: () => censuraSel && acoesCamada.excluir(censuraSel.id),
          }}
        />
      )
    }
    if (ferramenta === 'texto') {
      return (
        <Painel {...cab}>
          <Botao tamanho="g" icone="tipo" onClick={() => adicionarTexto()} data-add-texto="">
            {t('Adicionar texto')}
          </Botao>
          <p className="text-xs text-fraca">{t('Ou clique na imagem onde quer escrever. Para mudar um texto que já existe, clique nele.')}</p>
        </Painel>
      )
    }
    if (ferramenta === 'formas') {
      return <PainelFormas cab={cab} estilo={formaSel ? estiloDa(formaSel) : estiloForma} mudar={mudarEstiloForma} selecionada={formaSel} formas={FORMAS} aoEditar={() => formaSel && editarCamada(formaSel.id)} aoExcluir={() => formaSel && acoesCamada.excluir(formaSel.id)} />
    }
    if (ferramenta === 'camadas') {
      return (
        <div className="flex min-h-0 flex-col lg:flex-1" data-ferramenta-camadas="">
          <header className="flex shrink-0 items-start gap-2.5 px-4 pt-4 pb-3" data-cabecalho-painel="">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-superficie-2 text-tinta">
              <Icone nome="camadas" tamanho={16} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-tinta">{t('Camadas')}</h2>
              <p className="text-xs text-fraca">{t('A de cima fica na frente.')}</p>
            </div>
            <MenuAdicionar aoAdicionar={adicionarDoMenu} />
          </header>
          <ListaCamadas
            className="max-h-64 shrink-0 border-t border-borda p-2 lg:max-h-[34%]"
            camadas={camadas}
            selecionada={selecionada}
            aoSelecionar={setSelecionada}
            aoMudar={mudarCamada}
            aoReordenar={reordenar}
            base={favicon ? null : { oculta: Boolean(p.baseOculta), bloqueada: baseBloqueada, mini: reduzida.current }}
            aoMudarBase={(d) => mudar(d)}
            aoEditarBase={() => {
              setSelecionada(null)
              escolher('filtros')
            }}
          />
          {camadaSel ? (
            painelDaCamada(camadaSel, { embutido: true })
          ) : (
            <div className="flex flex-col gap-3 border-t border-borda px-4 py-4">
              <p className="text-xs text-fraca">{t('Clique numa camada (aqui ou na imagem) para ver as opções dela. Arraste para mover; as alças mudam o tamanho e giram.')}</p>
              {!p.baseOculta && !favicon ? (
                <div className="flex flex-col gap-1.5">
                  <Botao variante="secundario" tamanho="p" icone="camadas" className="self-start" onClick={fundoAtivo ? () => escolher('fundo') : fotoEmCamada} disabled={ocupado} data-foto-em-camada="">
                    {fundoAtivo ? t('Separar a pessoa e o fundo') : t('Transformar a foto em camada')}
                  </Botao>
                  <p className="text-xs text-fraca">{fundoAtivo ? t('O fundo foi removido: separe em camadas no Remover fundo.') : t('Para mover, girar, aproximar ou afastar a própria foto (ex.: numa montagem).')}</p>
                </div>
              ) : null}
            </div>
          )}
        </div>
      )
    }
    return null
  }

  /*
   * O que responde ao clique na tela: com a ferramenta Formas, arrastar em cima
   * de outra forma (ou do fundo) desenha uma forma nova — só a selecionada
   * continua com alças. No favicon, o fundo do ícone (camada inteira) não é
   * pego sem querer: escolha-o em Camadas ou mude-o em Fundo.
   */
  const camadasNaTela = (formaNova ? [...camadas, formaNova] : camadas).map((c) => {
    const travar = (ferramenta === 'formas' && (c.id !== selecionada || c.tipo !== 'forma')) || (favicon && c.fundoIcone && c.id !== selecionada)
    return travar && !c.bloqueada ? { ...c, bloqueada: true } : c
  })

  /* ─── Tela ─────────────────────────────────────────────────────────── */
  return (
    <div ref={raiz} className="flex flex-col gap-3 overflow-y-auto overscroll-contain lg:overflow-hidden" style={altura ? { height: altura } : undefined} data-editor-imagem="">
      {/* Barra do topo */}
      <section aria-label={t('Imagem')} className="cartao flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5">
        <SeloCategoria categoria="imagem" icone="imagem" tamanho="p" />
        <div className="min-w-0 flex-1 basis-40">
          {p ? <NomeEditavel key={p.nome} nome={p.nome} extensao={corBaseDe(p.tipo)} aoMudar={(n) => mudar({ nome: n })} rotulo={t('Renomear a imagem final')} /> : <p className="text-sm font-semibold text-tinta">{favicon ? t('Novo favicon') : t('Nenhuma imagem aberta')}</p>}
          <p className="text-xs text-fraca tabular-nums">{p ? (camadas.length ? tn(camadas.length, '{w} × {h} px · 1 camada', '{w} × {h} px · {n} camadas', { w: p.w, h: p.h }) : `${p.w} × ${p.h} px`) : favicon ? t('Envie sua logo ou comece do zero') : t('Escolha uma imagem para começar')}</p>
        </div>
        <input
          ref={entrada}
          type="file"
          accept={EXTENSOES_IMAGEM.map((e) => `.${e}`).join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-label={t('Escolher imagem')}
          onChange={(e) => {
            abrir(e.target.files)
            e.target.value = ''
          }}
        />
        <input
          ref={entradaCamada}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label={t('Adicionar imagem como camada')}
          data-entrada-camada=""
          onChange={(e) => {
            adicionarImagens(e.target.files)
            e.target.value = ''
          }}
        />
        <BotaoSalvarSair disabled={ocupado} />
        <div className="flex items-center gap-0.5">
          <BotaoAcao rotulo={t('Desfazer (Ctrl+Z)')} icone="desfazer" onClick={desfazer} disabled={!podeDesfazer || ocupado} />
          <BotaoAcao rotulo={t('Refazer (Ctrl+Shift+Z)')} icone="refazerAcao" onClick={refazer} disabled={!podeRefazer || ocupado} />
        </div>
        <div className="flex items-center gap-0.5 rounded-lg border border-borda px-0.5" title={t('Roda do mouse: zoom · H ou Espaço: mão · Ctrl 0: ajustar · Ctrl 1: 100%')}>
          <BotaoAcao rotulo={t('Diminuir o zoom (Ctrl −)')} icone="zoomMenos" onClick={() => zoomEm(1 / 1.25)} disabled={!p} />
          <label className="relative">
            <span className="sr-only">{t('Zoom')}</span>
            <select
              value={zoom === 'ajustar' ? 'ajustar' : String(zoom)}
              onChange={(e) => setZoom(e.target.value === 'ajustar' ? 'ajustar' : Number(e.target.value))}
              disabled={!p}
              className="h-8 w-[4.5rem] cursor-pointer appearance-none rounded-md bg-transparent text-center text-xs font-semibold text-suave tabular-nums hover:text-tinta focus:outline-none"
              aria-label={t('Zoom')}
              data-zoom=""
            >
              <option value="ajustar">{zoom === 'ajustar' ? `${zoomPct}%` : t('Ajustar')}</option>
              {zoom !== 'ajustar' && !ZOOMS.includes(zoom) ? <option value={String(zoom)}>{zoomPct}%</option> : null}
              {ZOOMS.filter((z) => z <= maximo).map((z) => (
                <option key={z} value={String(z)}>
                  {Math.round(z * 100)}%
                </option>
              ))}
            </select>
          </label>
          <BotaoAcao rotulo={t('Aumentar o zoom (Ctrl +)')} icone="zoomMais" onClick={() => zoomEm(1.25)} disabled={!p} />
          <button
            type="button"
            aria-pressed={mao}
            onClick={() => setMao((m) => !m)}
            disabled={!p}
            title={t('Mão (H): arrastar move a imagem também nas ferramentas que desenham ou selecionam. Segurar Espaço faz o mesmo.')}
            aria-label={t('Mão (mover a imagem)')}
            data-mao=""
            className={`grid size-8 place-items-center rounded-md transition-colors ${mao ? 'bg-marca text-sobre-marca' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
          >
            <Icone nome="mao" tamanho={16} />
          </button>
        </div>
        {favicon ? (
          <Botao
            icone="baixar"
            onClick={() => {
              // Abre nas opções (o resultado anterior pode não valer mais: o desenho mudou)
              if (tarefaFav.fase !== 'processando') tarefaFav.reiniciar()
              setExportandoFav(true)
            }}
            disabled={!p || ocupado}
            data-exportar-favicon=""
          >
            {t('Exportar')}
          </Botao>
        ) : (
          <Botao icone="baixar" onClick={abrirBaixar} disabled={!p || ocupado}>
            {t('Baixar')}
          </Botao>
        )}
      </section>

      {erro ? (
        <Aviso tom="erro" aoFechar={() => setErro(null)}>
          {erro}
        </Aviso>
      ) : null}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[4.75rem_minmax(0,1fr)_22rem]">
        {/* Ferramentas, em grupos (Foto · Retoque · Criar · Camadas) */}
        <nav aria-label={t('Ferramentas')} className="cartao flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] lg:min-h-0 lg:flex-col lg:gap-0 lg:overflow-x-hidden lg:overflow-y-auto [&::-webkit-scrollbar]:hidden">
          {(favicon ? GRUPOS_FAVICON : GRUPOS).map((g, i) => (
            <div key={g.id} role="group" aria-label={t(g.rotulo)} className={`flex shrink-0 gap-1 lg:flex-col lg:gap-0.5 ${i ? 'border-l border-borda pl-1 lg:mt-1.5 lg:border-t lg:border-l-0 lg:pt-1.5 lg:pl-0' : ''}`}>
              {g.itens.map((f) => {
                const bloqueada = f.base && baseBloqueada
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={ferramenta === f.id}
                    disabled={!p || ocupado}
                    onClick={() => escolher(f.id)}
                    title={bloqueada ? t('A imagem de fundo está bloqueada') : t('{rotulo}: {dica}', { rotulo: t(f.rotulo), dica: t(f.dica) })}
                    data-ferramenta={f.id}
                    className={`flex min-w-[3.75rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-center text-[0.625rem] leading-tight font-semibold transition-colors disabled:opacity-40 lg:min-w-0 ${ferramenta === f.id ? 'bg-marca text-sobre-marca' : 'text-suave hover:bg-superficie-2 hover:text-tinta'} ${bloqueada ? 'opacity-50' : ''}`}
                  >
                    <Icone nome={bloqueada ? 'bloquear' : f.icone} tamanho={18} />
                    {t(f.rotulo)}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Imagem (soltar uma imagem aqui = nova camada) */}
        <div className="relative flex min-h-0 flex-col" {...(p ? soltura : {})}>
          {soltandoArquivo && p ? (
            <div className="pointer-events-none absolute inset-0 z-50 grid place-items-center rounded-[var(--radius-cartao)] border-2 border-dashed border-acento bg-acento/10" data-soltar-camada="">
              <span className="flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 text-sm font-semibold text-white">
                <Icone nome="imagemMais" tamanho={16} />
                {t('Solte para adicionar como camada')}
              </span>
            </div>
          ) : null}
          {p && previa ? (
            <Tela
              previa={previa}
              previaAlta={alta}
              w={p.w}
              h={p.h}
              zoom={zoom}
              aoZoom={setZoom}
              aoEscala={setEscalaAtual}
              mao={mao}
              ferramenta={baseBloqueada && ferramentaDaBase ? 'filtros' : ferramenta}
              rascunho={baseBloqueada && ferramentaDaBase ? null : rascunho}
              setRascunho={setRascunho}
              camadas={camadasNaTela}
              fontes={fontes}
              tratarImagem={tratarNaTela}
              desenhos={desenhos.current}
              versaoDesenhos={versaoDesenhos}
              selecionada={selecionada}
              aoSelecionar={aoSelecionarNaTela}
              aoMudarCamada={mudarCamada}
              camadasInterativas={camadasInterativas}
              aoClicarVazio={aoClicarVazio}
              pintura={ferramenta === 'apagar' && !baseBloqueada ? pintura : null}
              aoPintar={aoPintar}
              aoSoltarPintura={aoSoltarPintura}
              pincel={pincelTela}
              pintando={pintando && !mao && !(baseBloqueada && ferramentaDaBase)}
              aoEndireitar={(angulo) => setRascunho((r) => ({ ...r, angulo }))}
              aoFimTamanho={() => concluirRef.current?.()}
              tamanhoOriginal={tamanhoOriginal}
              distorcendo={distorcendo}
              aoConcluirDistorcao={() => setDistorcendo(null)}
              detectando={(ferramenta === 'apagar' && detectando > 0) || (ferramenta === 'recortar' && detectandoRecorte)}
              aoCancelarDeteccao={ferramenta === 'recortar' ? cancelarRecorteIa : cancelarDeteccoes}
              aoClicarObjeto={ferramenta === 'recortar' && objetoRecorte && !detectandoRecorte ? encaixarRecorte : null}
              aoEditarCamada={editarCamada}
              aoExcluirCamada={acoesCamada.excluir}
              contaGotas={Boolean(contaGotas)}
              aoContaGotas={aoContaGotas}
              amostrarCor={amostrarCor}
              baseOculta={Boolean(p.baseOculta)}
            />
          ) : favicon ? (
            <InicioFavicon aoArquivos={abrir} aoBranco={() => comecarFavicon([], 'icone')} extensoes={EXTENSOES_IMAGEM.map((e) => `.${e}`).join(',')} />
          ) : (
            <div className="flex min-h-[22rem] flex-1 flex-col gap-3">
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  abrir(e.dataTransfer.files)
                }}
                className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-cartao)] border-2 border-dashed border-borda-forte bg-superficie-2 px-6 py-8 text-center hover:border-fraca"
              >
                <input type="file" accept={EXTENSOES_IMAGEM.map((e) => `.${e}`).join(',')} className="sr-only" onChange={(e) => abrir(e.target.files)} />
                <SeloCategoria categoria="imagem" icone="imagem" tamanho="gg" />
                <span className="font-display text-lg font-bold text-tinta">{t('Escolha ou arraste uma imagem')}</span>
                <span className="max-w-sm text-sm text-suave">{t('{formatos} · até 60 MB. Ajuste, recorte, remova o fundo, apague objetos, desenhe, escreva e monte camadas — tudo no seu aparelho.', { formatos: DESCRICAO_IMAGEM })}</span>
              </label>
              <div className="cartao flex flex-col gap-3 p-4" data-tela-em-branco="">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-tinta">{t('Ou comece com uma tela em branco')}</p>
                    <p className="text-xs text-fraca">{t('Para montar do zero: adicione imagens, textos e formas como camadas.')}</p>
                  </div>
                  <Caixa rotulo={t('Fundo transparente')} marcado={telaTransparente} aoMudar={setTelaTransparente} />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    [m('Quadrado'), 1080, 1080],
                    [m('Retrato 4:5'), 1080, 1350],
                    [m('Story'), 1080, 1920],
                    [m('Paisagem'), 1920, 1080],
                  ].map(([rot, w, h]) => (
                    <button
                      key={rot}
                      type="button"
                      onClick={() => novaTela(w, h, telaTransparente)}
                      className="flex items-center gap-2.5 rounded-lg border border-borda p-2.5 text-left transition-colors hover:border-borda-forte hover:bg-superficie-2"
                      data-nova-tela={`${w}x${h}`}
                    >
                      <span className={`shrink-0 rounded-sm border-2 border-fraca/60 ${telaTransparente ? 'xadrez' : 'bg-white'}`} style={{ width: (20 * w) / Math.max(w, h), height: (20 * h) / Math.max(w, h) }} />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-tinta">{t(rot)}</span>
                        <span className="block text-[0.6875rem] text-fraca tabular-nums">
                          {w} × {h}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {favicon && p ? <PreviaFavicon mestre={mestre} nome={exportarFav.nome} fundoApp={exportarFav.fundoApp ?? '#ffffff'} className="mt-3 shrink-0" /> : null}
        </div>

        {/* Direita: as opções da ferramenta (ou da camada que se está editando) */}
        {/* (no favicon, a prévia ao vivo fica embaixo da tela, na coluna do meio) */}
        <ContextoTopicos.Provider value={ctxTopicos}>
          <aside className="cartao flex min-h-0 flex-col overflow-hidden" aria-label={t('Opções da ferramenta')} data-painel-opcoes="">
            {camadaEditada ? painelDaCamada(camadaEditada, { voltar: { rotulo: t(NOME_FERRAMENTA[ferramenta]), aoClicar: () => setEditandoCamada(null) } }) : painelDaFerramenta()}
            {aplicando ? <p className="shrink-0 border-t border-borda px-4 py-2 text-xs text-fraca">{t('Aplicando…')}</p> : null}
          </aside>
        </ContextoTopicos.Provider>
      </div>

      {favicon ? (
        <DialogoExportarFavicon
          aberto={exportandoFav}
          aoFechar={() => setExportandoFav(false)}
          o={{ ...PADRAO_EXPORTAR, ...exportarFav }}
          mudarO={(d) => setExportarFav((x) => ({ ...x, ...(typeof d === 'function' ? d({ ...PADRAO_EXPORTAR, ...x }) : d) }))}
          gerar={gerarFavicon}
          tarefa={tarefaFav}
          html={htmlFav}
          motivoSvg={motivoSemSvg(camadas, { baseVisivel: false })}
          mestre={mestre}
        />
      ) : null}

      {/* Baixar: nome, formato, qualidade e o tamanho estimado */}
      <DialogoBaixar
        aberto={Boolean(baixando)}
        aoFechar={() => setBaixando(null)}
        titulo={t('Baixar a imagem')}
        nome={p?.nome ?? t('imagem')}
        extensao={baixando?.formato}
        resumo={
          baixando && p ? (
            <span data-estimativa="">
              {t('{w} × {h} px · Tamanho estimado: {tamanho}', { w: p.w, h: p.h, tamanho: estimado ? `~${formatarBytes(estimado.size)}` : t('calculando…') })}
            </span>
          ) : null
        }
        aoConfirmar={baixarAgora}
      >
        {baixando ? (
          <>
            <OpcoesCartoes
              rotulo={t('Formato')}
              valor={baixando.formato}
              aoMudar={(v) => setBaixando((b) => ({ ...b, formato: v }))}
              colunas="grid-cols-2 sm:grid-cols-4"
              opcoes={[
                { valor: 'png', rotulo: 'PNG', dica: t('Sem perdas, transparência') },
                { valor: 'jpg', rotulo: 'JPG', dica: t('Abre em tudo') },
                { valor: 'webp', rotulo: 'WebP', dica: t('Menor, transparência') },
                { valor: 'avif', rotulo: 'AVIF', dica: t('O menor de todos') },
              ]}
            />
            {baixando.formato === 'png' ? null : <Deslizante rotulo={t('Qualidade')} valor={baixando.qualidade} aoMudar={(v) => setBaixando((b) => ({ ...b, qualidade: v }))} min={10} max={100} formatar={(v) => `${v}%`} />}
            {baixando.formato === 'jpg' ? <CorDeFundo valor={baixando.fundo} aoMudar={(v) => setBaixando((b) => ({ ...b, fundo: v }))} /> : null}
            <p className="text-xs text-fraca">{t('Ao salvar, os metadados (EXIF, GPS) saem junto.')}</p>
          </>
        ) : null}
      </DialogoBaixar>
    </div>
  )
}
