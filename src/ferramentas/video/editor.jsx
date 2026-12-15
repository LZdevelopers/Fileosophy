import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AvisoRecuperado } from '../../componentes/editor/AvisoRecuperado'
import { BotaoAcao, tempo, useHistorico } from '../../componentes/editor/Comum'
import { MenuContexto } from '../../componentes/editor/MenuContexto'
import { BotaoSalvarSair } from '../../componentes/editor/SalvarSair'
import { Resultados } from '../../componentes/ferramenta/Resultados'
import { Icone } from '../../componentes/Icone'
import { Aviso, Botao, Progresso, SeloCategoria } from '../../componentes/ui'
import { EXTENSOES_IMAGEM } from '../../motores/imagem'
import { EXTENSOES_AUDIO, EXTENSOES_VIDEO, infoMidia, processarVideo } from '../../motores/midia'
import { extensaoDe } from '../../nucleo/arquivos'
import { useAlturaDaTela } from '../../nucleo/altura'
import { useEmEdicao } from '../../nucleo/edicao'
import { useProjeto, useProjetoSalvo } from '../../nucleo/projetos'
import { apagar, apagarTudo, guardar, lerSeguro } from '../../nucleo/rascunho'
import { usePrefixoSalvo } from '../../nucleo/salvo'
import { useRota } from '../../nucleo/roteador'
import { abrirPorCaminho } from '../catalogo'
import { useTarefa } from '../../nucleo/tarefa'
import { ContextoTopicos } from '../imagem/_editor/painel'
import { PADRAO_CENSURA } from '../imagem/_editor/censura'
import { DialogoExportar, FORMATOS, limparNome } from './_exportar'
import { LinhaDoTempo, alturaDaLinha } from './_linha'
import { assinaturaDoSom, gerarSom } from './_motor/audio'
import { esquecerGuardados } from './_motor/compor'
import { exportarVideo, quadroPng } from './_motor/exportar'
import { Palco } from './_palco'
import { PainelAudio } from './_paineis/audio'
import { PainelCamadas } from './_paineis/camadas'
import { PainelCortar, PainelFundo, PainelMidia, PainelTransformar, PainelVelocidade } from './_paineis/clipe'
import { nomeDoItem } from './_paineis/comum'
import { PainelElementos, PainelTexto } from './_paineis/texto'
import { PainelEfeitosVideo, PainelFiltrosVideo, PainelTransicoes } from './_paineis/visual'
import { PADRAO_AUDIO, PADRAO_PROJETO, PAPEIS, cabeNaTrilha, duracaoClipe, duracaoTotal, iniciosNaLinha, localizar, inserirTrilha, limparTrilhas, migrar, novoTexto, papelDoTipo, razao, tamanhoDoClipe, tamanhoFinal, trilhaPara } from './_projeto'
import { m, mc, t, tagIdioma, tn } from '../../i18n/index.js'

/*
 * Editor de vídeo (versão 2), no mesmo molde do editor de imagem: ferramentas
 * na lateral, a prévia no meio, as opções da ferramenta à direita (com
 * tópicos) e a linha do tempo com trilhas embaixo. Exportar é o botão do topo.
 *
 * O que se vê na prévia é desenhado pelas MESMAS funções que geram o arquivo
 * (./_motor): filtros, efeitos, chroma key, transições, textos, camadas.
 */

const FERRAMENTAS = [
  { id: 'midia', rotulo: m('Mídia'), icone: 'galeria', dica: m('Os arquivos do projeto e o formato de tela'), grupo: 'montar' },
  { id: 'cortar', rotulo: mc('vídeo', 'Cortar'), icone: 'cortar', dica: m('Trecho, dividir, congelar e fades'), grupo: 'montar' },
  { id: 'transformar', rotulo: m('Transformar'), icone: 'posicao', dica: m('Posição, zoom, girar, recortar, borda e sombra'), grupo: 'montar' },
  { id: 'velocidade', rotulo: m('Velocidade'), icone: 'velocidade', dica: m('Câmera lenta, acelerar, curvas e reverso'), grupo: 'montar' },
  { id: 'transicoes', rotulo: m('Transições'), icone: 'transicao', dica: m('Entre um clipe e o próximo'), grupo: 'montar' },
  { id: 'filtros', rotulo: m('Filtros'), icone: 'filtro', dica: m('Filtros prontos e ajustes de luz, cor e detalhe'), grupo: 'imagem' },
  { id: 'efeitos', rotulo: m('Efeitos'), icone: 'efeitos', dica: m('Glitch, VHS, grão, tremor, bloom…'), grupo: 'imagem' },
  { id: 'fundo', rotulo: m('Fundo'), icone: 'borracha', dica: m('Chroma key: tirar o fundo verde e trocar'), grupo: 'imagem' },
  { id: 'texto', rotulo: m('Texto'), icone: 'tipo', dica: m('Títulos, legendas e animações'), grupo: 'criar' },
  { id: 'elementos', rotulo: m('Elementos'), icone: 'formas', dica: m('Imagem ou logo por cima, formas, censura e camada de ajuste'), grupo: 'criar' },
  { id: 'audio', rotulo: m('Áudio'), icone: 'musica', dica: m('Volume, música, narração, ruído e equalizador'), grupo: 'criar' },
  { id: 'camadas', rotulo: m('Camadas'), icone: 'camadas', dica: m('As trilhas e a ordem das camadas'), grupo: 'camadas' },
]
const GRUPOS = ['montar', 'imagem', 'criar', 'camadas']
/** Ferramentas que servem para cada tipo de item selecionado (se a atual não servir, troca). */
const SERVE = {
  texto: ['texto', 'transformar', 'cortar', 'elementos', 'camadas'],
  forma: ['elementos', 'transformar', 'cortar', 'camadas'],
  desfoque: ['elementos', 'transformar', 'cortar', 'camadas'],
  ajuste: ['elementos', 'filtros', 'efeitos', 'cortar', 'camadas'],
  audio: ['audio', 'velocidade', 'cortar', 'camadas', 'midia'],
  imagem: ['transformar', 'filtros', 'efeitos', 'fundo', 'cortar', 'elementos', 'camadas', 'midia'],
  video: ['transformar', 'filtros', 'efeitos', 'fundo', 'cortar', 'velocidade', 'audio', 'elementos', 'camadas', 'midia'],
}
const PRIMEIRA = { texto: 'texto', forma: 'elementos', desfoque: 'elementos', ajuste: 'elementos', audio: 'audio', imagem: 'transformar', video: 'transformar' }

const ordemNatural = (a, b) => a.name.localeCompare(b.name, tagIdioma(), { numeric: true, sensitivity: 'base' })
let proximo = 0
const novoId = (prefixo) => `${prefixo}${(proximo += 1)}`
/** Depois de recuperar um rascunho, os ids novos não podem repetir os antigos. */
const reservarIds = (ids) => ids.forEach((id) => (proximo = Math.max(proximo, Number(String(id).replace(/\D/g, '')) || 0)))
const tipoDe = (arquivo) => {
  const ext = extensaoDe(arquivo.name)
  if (EXTENSOES_VIDEO.includes(ext) || ext === 'gif') return 'video'
  if (EXTENSOES_IMAGEM.includes(ext)) return 'imagem'
  if (EXTENSOES_AUDIO.includes(ext)) return 'audio'
  return null
}
const ACEITA_VISUAL = [...new Set([...EXTENSOES_VIDEO, 'gif', ...EXTENSOES_IMAGEM])].map((e) => `.${e}`).join(',')
const ACEITA_SOM = [...EXTENSOES_AUDIO, ...EXTENSOES_VIDEO].map((e) => `.${e}`).join(',')
const ACEITA_TUDO = [...new Set([...EXTENSOES_VIDEO, 'gif', ...EXTENSOES_IMAGEM, ...EXTENSOES_AUDIO])].map((e) => `.${e}`).join(',')

/* ─── Leitura das fontes ─────────────────────────────────────────────────── */

function metadadosVideo(url) {
  return new Promise((ok, falha) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () => ok({ largura: v.videoWidth, altura: v.videoHeight, duracao: Number.isFinite(v.duration) ? v.duration : null })
    v.onerror = () => falha(new Error('sem prévia'))
    v.src = url
  })
}

/** Tira de miniaturas para a linha do tempo (6 a 48 quadros). */
async function quadrosDe(url, duracao) {
  const v = document.createElement('video')
  v.muted = true
  v.preload = 'auto'
  v.src = url
  await new Promise((ok, falha) => {
    v.onloadeddata = ok
    v.onerror = falha
  })
  const alto = 104
  const largo = Math.max(1, Math.round((v.videoWidth / v.videoHeight) * alto))
  const cv = document.createElement('canvas')
  cv.width = largo
  cv.height = alto
  const ctx = cv.getContext('2d')
  const d = duracao || 1
  const n = Math.min(48, Math.max(6, Math.round(d)))
  const passo = d / n
  const quadros = []
  for (let k = 0; k < n; k += 1) {
    await new Promise((ok) => {
      v.onseeked = ok
      v.currentTime = Math.min(d - 0.05, (k + 0.5) * passo)
    })
    ctx.drawImage(v, 0, 0, largo, alto)
    quadros.push(cv.toDataURL('image/jpeg', 0.62))
  }
  v.removeAttribute('src')
  v.load()
  return { quadros, passoQuadros: passo }
}

/** Picos do som (0–1) para desenhar a onda. */
async function picosDe(arquivo) {
  if (arquivo.size > 250 * 1024 * 1024) return null
  const ctx = new OfflineAudioContext(1, 1, 8000)
  const buf = await ctx.decodeAudioData(await arquivo.arrayBuffer())
  const dados = buf.getChannelData(0)
  const n = Math.min(6000, Math.max(100, Math.round(buf.duration * 25)))
  const bloco = Math.max(1, Math.floor(dados.length / n))
  const picos = new Array(n)
  let max = 0
  for (let i = 0; i < n; i += 1) {
    let m = 0
    const fim = Math.min(dados.length, (i + 1) * bloco)
    for (let j = i * bloco; j < fim; j += 4) {
      const a = Math.abs(dados[j])
      if (a > m) m = a
    }
    picos[i] = m
    if (m > max) max = m
  }
  const k = max > 0 ? 1 / max : 1
  return { picos: picos.map((x) => Math.sqrt(x * k)), passoPicos: buf.duration / n }
}

async function lerFonte(arquivo, aoPreparar) {
  const tipo = tipoDe(arquivo)
  if (tipo === 'imagem') {
    const bitmap = await createImageBitmap(arquivo)
    return { arquivo, tipo, largura: bitmap.width, altura: bitmap.height, url: URL.createObjectURL(arquivo), bitmap }
  }
  if (tipo === 'audio') {
    const info = await infoMidia(arquivo).catch(() => ({}))
    let duracao = info.duracao ?? null
    if (!duracao) {
      // Gravação do microfone (WebM sem duração no cabeçalho): mede tocando até o fim.
      duracao = await new Promise((ok) => {
        const a = document.createElement('audio')
        a.preload = 'metadata'
        a.onloadedmetadata = () => {
          if (Number.isFinite(a.duration)) return ok(a.duration)
          a.currentTime = 1e9
          a.ontimeupdate = () => ok(a.duration)
        }
        a.onerror = () => ok(null)
        a.src = URL.createObjectURL(arquivo)
      })
    }
    return { arquivo, tipo, url: URL.createObjectURL(arquivo), duracao, temAudio: true }
  }
  const info = await infoMidia(arquivo).catch(() => ({}))
  let url = URL.createObjectURL(arquivo)
  let meta
  let arquivoVideo = null
  try {
    meta = await metadadosVideo(url)
  } catch {
    // O navegador não toca este formato (AVI, WMV…): uma cópia em MP4 só para a prévia e para ler os quadros.
    URL.revokeObjectURL(url)
    aoPreparar?.(t('Preparando {nome} (formato que o navegador não abre direto)', { nome: arquivo.name }))
    const { blob } = await processarVideo(arquivo, { formato: 'mp4', qualidade: 'alta' }, { progresso: () => {} })
    arquivoVideo = new File([blob], `${arquivo.name}.mp4`, { type: 'video/mp4' })
    url = URL.createObjectURL(blob)
    meta = await metadadosVideo(url)
  }
  return { arquivo, arquivoVideo, tipo: 'video', url, largura: meta.largura || info.largura, altura: meta.altura || info.altura, duracao: meta.duracao ?? info.duracao, temAudio: Boolean(info.temAudio) }
}

/** O quadro exato de um vídeo no tempo `local` (decodificado pelo WebCodecs), num canvas. */
async function quadroDoArquivo(fonte, local) {
  const mb = await import('mediabunny')
  const input = new mb.Input({ source: new mb.BlobSource(fonte.arquivoVideo ?? fonte.arquivo), formats: mb.ALL_FORMATS })
  try {
    const track = await input.getPrimaryVideoTrack()
    const a = await new mb.VideoSampleSink(track).getSample(local)
    if (!a) return null
    const c = new OffscreenCanvas(a.displayWidth, a.displayHeight)
    a.draw(c.getContext('2d'), 0, 0)
    a.close()
    return c
  } finally {
    input.dispose?.()
  }
}

/** Nome do arquivo exportado, editável no lugar (clique para renomear). */
function NomeArquivo({ nome, aoMudar, desativado }) {
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(nome)
  const cancelado = useRef(false)
  if (editando) {
    return (
      <input
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          else if (e.key === 'Escape') {
            cancelado.current = true
            e.currentTarget.blur()
          }
        }}
        onBlur={() => {
          const n = limparNome(texto)
          if (!cancelado.current && n && n !== nome) aoMudar(n)
          cancelado.current = false
          setEditando(false)
        }}
        aria-label={t('Nome do arquivo')}
        spellCheck={false}
        className="h-7 w-full max-w-sm rounded-md border border-acento bg-superficie px-2 text-sm font-semibold text-tinta focus:outline-none"
      />
    )
  }
  return (
    <button
      type="button"
      disabled={desativado}
      onClick={() => {
        setTexto(nome)
        setEditando(true)
      }}
      title={t('Renomear o arquivo exportado')}
      aria-label={t('Renomear o arquivo: {nome}', { nome })}
      className="group -mx-1.5 flex h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 text-left text-sm font-semibold text-tinta transition-colors hover:bg-superficie-2 disabled:pointer-events-none"
    >
      <span className="truncate">{nome}</span>
      {desativado ? null : <Icone nome="caneta" tamanho={13} className="shrink-0 text-fraca group-hover:text-tinta" />}
    </button>
  )
}

const ATALHOS = [
  [m('Espaço'), m('Tocar / pausar'), true],
  [m(', e .'), m('Quadro anterior / próximo'), true],
  [m('← e →'), m('Voltar / avançar 1 s (Shift: 5 s)'), true],
  ['S', m('Dividir no cursor')],
  ['Q / W', m('Cortar até / a partir do cursor')],
  ['Ctrl+C / V / D', m('Copiar, colar, duplicar')],
  ['Delete', m('Apagar o selecionado')],
  ['Ctrl+Z / Ctrl+Y', m('Desfazer / refazer')],
  ['M', m('Silenciar a prévia')],
  ['F', m('Tela cheia')],
  ['Ctrl+E', m('Exportar')],
  [m('Ctrl + roda'), m('Zoom na linha do tempo'), true],
]

const botaoPlayer = 'grid size-9 place-items-center rounded-full text-suave transition-colors hover:bg-superficie-2 hover:text-tinta disabled:opacity-40'

/* ─── Editor ─────────────────────────────────────────────────────────────── */

export default function EditorVideo() {
  const pre = usePrefixoSalvo('video:')
  const projeto = useProjeto()
  const [p, setPBruto] = useState(() => migrar(PADRAO_PROJETO))
  // Toda mudança passa por aqui: trilha que ficou sem item some sozinha.
  const setP = useCallback((v) => setPBruto((x) => limparTrilhas(typeof v === 'function' ? v(x) : v)), [])
  const [fontes, setFontes] = useState({})
  const [selecao, setSelecao] = useState(null)
  // Página do editor (/video/trim, /video/add-music…): abre já na ferramenta e no tópico dela.
  const { caminho } = useRota()
  const [atalho] = useState(() => abrirPorCaminho(caminho))
  const [ferramenta, setFerramenta] = useState(atalho?.ferramenta ?? 'midia')
  const [topicos, setTopicos] = useState(() => atalho?.topicos ?? {})
  // A primeira mídia enviada não tira a pessoa da ferramenta que a página abriu.
  const manterFerramenta = useRef(Boolean(atalho))
  const [verAjustes, setVerAjustes] = useState(false) // Filtros: "Prontos" ou "Personalizado" (ajustes à mão)
  const [rascunho, setRascunho] = useState(null) // recorte em edição (clipe selecionado)
  const [razaoRecorte, setRazaoRecorte] = useState(null)
  const [tocando, setTocando] = useState(false)
  const [lendo, setLendo] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [qualidade, setQualidade] = useState('auto')
  const [volumePrevia, setVolumePrevia] = useState(1)
  const [mudoPrevia, setMudoPrevia] = useState(false)
  const [ima, setIma] = useState(true)
  const [mini, setMini] = useState(null)
  const [somTratado, setSomTratado] = useState(null) // { url, assinatura }
  const [estadoSom, setEstadoSom] = useState('sem')
  const [gravacao, setGravacao] = useState({ gravando: false, segundos: 0, erro: null })
  const tarefa = useTarefa()
  const historico = useHistorico(p, setP, p.clipes.length > 0 || p.camadas.length > 0)
  const mudar = useCallback((m) => setP((x) => ({ ...x, ...(typeof m === 'function' ? m(x) : m) })), [])
  const mudarClipe = useCallback((id, d) => setP((x) => ({ ...x, clipes: x.clipes.map((c) => (c.id === id ? { ...c, ...d } : c)) })), [])
  const mudarCamada = useCallback((id, d) => setP((x) => ({ ...x, camadas: x.camadas.map((c) => (c.id === id ? { ...c, ...d } : c)) })), [])
  /** Item arrastado na linha do tempo; trilha 'nova:acima' / 'nova:abaixo' cria uma trilha para ele. */
  const moverNaLinha = useCallback(
    (id, d) =>
      setP((x) => {
        const c = x.camadas.find((k) => k.id === id)
        if (!c) return x
        if (!String(d.trilha ?? '').startsWith('nova:')) return { ...x, camadas: x.camadas.map((k) => (k.id === id ? { ...k, ...d } : k)) }
        const onde = d.trilha.slice(5)
        const tr = x.trilhas.find((t) => t.id === c.trilha)
        const doTipo = x.trilhas.filter((t) => t.tipo === tr?.tipo)
        const sozinho = !x.camadas.some((k) => k.trilha === c.trilha && k.id !== id)
        const naPonta = onde === 'acima' ? doTipo[0]?.id === c.trilha : doTipo[doTipo.length - 1]?.id === c.trilha
        const trecho = { inicio: d.inicio, fim: d.fim }
        // Já está sozinho na ponta: não cria outra igual a cada movimento do mouse.
        if (!tr || (sozinho && naPonta)) return { ...x, camadas: x.camadas.map((k) => (k.id === id ? { ...k, ...trecho } : k)) }
        const { trilha, trilhas } = inserirTrilha(x.trilhas, tr.papel, novoId, onde)
        return { ...x, trilhas, camadas: x.camadas.map((k) => (k.id === id ? { ...k, ...trecho, trilha } : k)) }
      }),
    [setP],
  )
  const mudarTrilha = useCallback((id, d) => setP((x) => (id === 'principal' ? { ...x, principal: { ...x.principal, ...d } } : { ...x, trilhas: x.trilhas.map((t) => (t.id === id ? { ...t, ...d } : t)) })), [])

  const palco = useRef(null)
  const relogio = useRef(null)
  const linha = useRef(null)
  const caixaPalco = useRef(null)
  const relogioCheio = useRef(null)
  const barraCheia = useRef(null)
  const entrada = useRef(null)
  const destinoEntrada = useRef('auto')
  const [aceita, setAceita] = useState(ACEITA_TUDO)
  const [cheia, setCheia] = useState(false)
  const [verAtalhos, setVerAtalhos] = useState(false)
  useEffect(() => {
    if (!verAtalhos) return undefined
    const fechar = (e) => !e.target.closest?.('[data-atalhos], [data-abrir-atalhos]') && setVerAtalhos(false)
    document.addEventListener('pointerdown', fechar, true)
    return () => document.removeEventListener('pointerdown', fechar, true)
  }, [verAtalhos])
  const [controlesVisiveis, setControlesVisiveis] = useState(true)
  const esconder = useRef(0)
  const [exportando, setExportando] = useState(false)
  const raiz = useRef(null)
  const altura = useAlturaDaTela(raiz)
  // Trilho de ferramentas: em telas baixas ele rola; um esmaecido no pé avisa que há mais abaixo.
  const trilho = useRef(null)
  const [maisAbaixo, setMaisAbaixo] = useState(false)
  const medirTrilho = () => {
    const n = trilho.current
    if (n) setMaisAbaixo(n.scrollHeight - n.scrollTop - n.clientHeight > 4)
  }
  useEffect(() => {
    const n = trilho.current
    if (!n || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(medirTrilho)
    ro.observe(n)
    return () => ro.disconnect()
  }, [])

  const vazio = p.clipes.length === 0 && p.camadas.length === 0
  useEmEdicao(!vazio)
  const total = duracaoTotal(p)
  const final = tamanhoFinal(p, fontes)

  const fontesRef = useRef(fontes)
  fontesRef.current = fontes
  const pAtual = useRef(p)
  pAtual.current = p
  useEffect(() => () => Object.values(fontesRef.current).forEach((f) => f.url && URL.revokeObjectURL(f.url)), [])

  const agora = () => palco.current?.tempo() ?? 0
  const buscar = (t) => palco.current?.buscar(Math.min(Math.max(0, t), duracaoTotal(pAtual.current)))

  // Fontes de texto que terminam de carregar: os textos guardados são refeitos.
  useEffect(() => {
    const f = () => {
      esquecerGuardados()
      palco.current?.redesenhar()
    }
    document.fonts?.addEventListener?.('loadingdone', f)
    return () => document.fonts?.removeEventListener?.('loadingdone', f)
  }, [])

  /* ─── Seleção e alvo das ferramentas ─────────────────────────────────── */

  const [tCursor, setTCursor] = useState(0) // atualizado devagar (painéis que dependem do cursor)
  const ultimoCursor = useRef(0)
  const aoTempo = (t) => {
    const T = duracaoTotal(pAtual.current)
    if (relogio.current) relogio.current.textContent = tempo(t)
    if (relogioCheio.current) relogioCheio.current.textContent = tempo(t)
    if (barraCheia.current) barraCheia.current.style.width = `${T ? Math.min(100, (t / T) * 100) : 0}%`
    linha.current?.mover(t, palco.current?.tocando())
    const agoraMs = performance.now()
    if (!palco.current?.tocando() || agoraMs - ultimoCursor.current > 400) {
      ultimoCursor.current = agoraMs
      setTCursor(t)
    }
  }

  const clipeSel = selecao?.tipo === 'clipe' ? p.clipes.find((c) => c.id === selecao.id) : null
  const camada = selecao?.tipo === 'camada' ? (p.camadas.find((c) => c.id === selecao.id) ?? null) : null
  const locCursor = p.clipes.length ? localizar(p, tCursor) : null
  const clipeCursor = locCursor && !locCursor.fora ? p.clipes[locCursor.indice] : null
  const clipe = camada ? null : (clipeSel ?? (selecao?.tipo === 'transicao' ? p.clipes.find((c) => c.id === selecao.id) : null) ?? clipeCursor ?? null)
  const iClipe = clipe ? p.clipes.indexOf(clipe) : -1
  let juncao = -1
  if (p.clipes.length > 1) {
    if (selecao?.tipo === 'transicao') juncao = p.clipes.findIndex((c) => c.id === selecao.id)
    else if (iClipe >= 0) juncao = Math.min(iClipe, p.clipes.length - 2)
    else if (locCursor) juncao = Math.min(locCursor.indice, p.clipes.length - 2)
  }

  const selecionar = (s, manter = false) => {
    setSelecao(s)
    if (!s || manter) return
    if (s.tipo === 'transicao') setFerramenta('transicoes')
    else if (s.tipo === 'camada') {
      const c = pAtual.current.camadas.find((x) => x.id === s.id)
      if (c && !SERVE[c.tipo]?.includes(ferramenta)) setFerramenta(PRIMEIRA[c.tipo] ?? 'cortar')
    } else if (s.tipo === 'clipe' && (ferramenta === 'texto' || ferramenta === 'elementos')) setFerramenta('cortar')
  }

  // Clique numa área vazia (fora de botões, campos, painel e itens) tira a seleção.
  useEffect(() => {
    if (!selecao) return undefined
    const aoApertar = (e) => {
      const alvo = e.target
      if (e.button !== 0 || !(alvo instanceof Element)) return
      if (alvo.closest('button, a, input, select, textarea, label, summary, [role=button], [role=slider], [role=radio], [role=tab], [role=menu], [role=menuitem], [role=dialog], dialog, [role=group], [contenteditable], aside, nav, [data-palco], [data-manter-selecao], [data-linha-do-tempo]')) return
      if (alvo.clientWidth && (e.offsetX > alvo.clientWidth || e.offsetY > alvo.clientHeight)) return
      setSelecao(null)
    }
    document.addEventListener('pointerdown', aoApertar, true)
    return () => document.removeEventListener('pointerdown', aoApertar, true)
  }, [selecao])

  // Item apagado (desfazer, por exemplo): a seleção some junto.
  useEffect(() => {
    if (selecao?.tipo === 'camada' && !camada) setSelecao(null)
    else if ((selecao?.tipo === 'clipe' || selecao?.tipo === 'transicao') && !p.clipes.some((c) => c.id === selecao.id)) setSelecao(null)
  }, [p, selecao, camada])

  const escolherFerramenta = (f) => {
    setFerramenta(f)
    // Camada selecionada que a ferramenta não trata (filtro num texto, por exemplo): o alvo passa a ser o clipe do cursor.
    if (camada && !SERVE[camada.tipo]?.includes(f) && f !== 'midia') {
      setSelecao(clipeCursor && f !== 'texto' && f !== 'elementos' && f !== 'audio' && f !== 'camadas' && f !== 'transicoes' ? { tipo: 'clipe', id: clipeCursor.id } : null)
      return
    }
    // Ferramentas que mexem no clipe: o do cursor fica selecionado (as alças aparecem no vídeo).
    if (!camada && !clipeSel && clipeCursor && ['transformar', 'cortar', 'velocidade', 'fundo', 'filtros', 'efeitos'].includes(f)) setSelecao({ tipo: 'clipe', id: clipeCursor.id })
  }

  /* ─── Miniatura do alvo (prévias dos filtros e efeitos) ──────────────── */

  const alvoMini = camada && (camada.tipo === 'imagem' || camada.tipo === 'video') ? `k:${camada.id}` : clipe ? `c:${clipe.id}` : null
  const precisaMini = ['filtros', 'efeitos'].includes(ferramenta)
  useEffect(() => {
    if (!precisaMini || !alvoMini) return undefined
    let vivo = true
    const espera = setTimeout(async () => {
      const [tipo, id] = alvoMini.split(':')
      const item = tipo === 'k' ? pAtual.current.camadas.find((c) => c.id === id) : pAtual.current.clipes.find((c) => c.id === id)
      const f = item ? fontesRef.current[item.fonte] : null
      if (!f) return
      let img = f.tipo === 'imagem' ? f.bitmap : palco.current?.quadroDe(alvoMini)
      if (!img || (img.videoWidth === 0 && !img.width)) {
        const q = f.quadros?.[Math.floor((f.quadros.length - 1) / 2)]
        if (q) {
          const im = new Image()
          im.src = q
          await im.decode().catch(() => {})
          img = im
        }
      }
      if (!img || !vivo) return
      const iw = img.videoWidth || img.width
      const ih = img.videoHeight || img.height
      if (!iw || !ih) return
      const k = Math.min(1, 360 / Math.max(iw, ih))
      const cv = new OffscreenCanvas(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k)))
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height)
      setMini((m) => ({ cv, versao: (m?.versao ?? 0) + 1 }))
    }, 250)
    return () => {
      vivo = false
      clearTimeout(espera)
    }
  }, [precisaMini, alvoMini, Math.round(tCursor * 2)]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ─── Arquivos ─────────────────────────────────────────────────────────── */

  /** Quadros e onda de cada fonte, sem travar a tela. */
  const gerarQuadros = (lista) => {
    const juntar = (id, d) => setFontes((x) => (x[id] ? { ...x, [id]: { ...x[id], ...d } } : x))
    for (const f of lista.filter((l) => l.tipo === 'video')) {
      quadrosDe(f.url, f.duracao)
        .then((d) => juntar(f.id, d))
        .catch(() => {})
    }
    for (const f of lista.filter((l) => l.tipo === 'audio' || (l.tipo === 'video' && l.temAudio))) {
      picosDe(f.arquivoVideo ?? f.arquivo)
        .then((d) => d && juntar(f.id, d))
        .catch(() => {})
    }
  }

  /**
   * Cria o item de uma fonte (já lida) num projeto x. destino: 'clipe' |
   * 'sobreposicao' | 'musica' | 'efeitos' | 'narracao' | { trilha }.
   * Devolve { p, sel } ou null.
   */
  const itemDaFonte = (x, f, id, destino, instante, F) => {
    const T = duracaoTotal(x)
    const visual = f.tipo === 'video' || f.tipo === 'imagem'
    const temSom = f.tipo === 'audio' || (f.tipo === 'video' && f.temAudio)
    let papel = null
    let trilhaPedida = null
    if (typeof destino === 'object') {
      if (destino.trilha === 'principal') destino = 'clipe'
      else {
        const tr = x.trilhas.find((y) => y.id === destino.trilha)
        if (!tr) return null
        if (tr.tipo === 'visual' && !visual) return { erro: t('Áudio vai numa trilha de som.') }
        if (tr.tipo === 'audio' && !temSom) return { erro: t('Esse arquivo não tem som.') }
        papel = tr.papel
        trilhaPedida = tr.id
        destino = tr.tipo === 'visual' ? 'sobreposicao' : tr.papel
      }
    }
    if (destino === 'clipe') {
      if (!visual) return { erro: t('Na trilha principal vão vídeos, imagens e GIFs.') }
      const novo = { id: novoId('c'), fonte: id, inicio: 0, fim: f.tipo === 'imagem' ? 3 : f.duracao || 1, velocidade: 1, volume: 1, mudo: false, manterTom: true }
      const clipes = [...x.clipes]
      // Solto no meio da trilha principal: entra na posição; sem posição, no fim.
      const pos = instante == null ? clipes.length : iniciosNaLinha(x).filter((s, i) => s + duracaoClipe(x.clipes[i]) / 2 < instante).length
      clipes.splice(pos, 0, novo)
      return { p: { ...x, clipes }, sel: { tipo: 'clipe', id: novo.id } }
    }
    const ini = Math.max(0, instante ?? 0)
    if (destino === 'sobreposicao') {
      if (!visual) return { erro: t('Por cima do vídeo vão imagens, vídeos e GIFs.') }
      const fq = tamanhoFinal(x, F)
      const aspecto = (f.altura / f.largura) * (fq.w / fq.h)
      const dur = f.tipo === 'imagem' ? Math.max(1, Math.min(5, (T || 5) - ini)) : f.duracao || 5
      const w = 0.35
      const c = { id: novoId('k'), tipo: f.tipo, fonte: id, inicio: ini, fim: ini + dur, x: 0.6, y: Math.max(0, 0.6 - Math.max(0, w * aspecto - 0.35)), w, h: w * aspecto, opacidade: 1, ...(f.tipo === 'video' ? { corte: 0, volume: 0, velocidade: 1, manterTom: true } : {}) }
      papel = papel ?? papelDoTipo(f.tipo)
      const { trilha, trilhas } = trilhaPedida && cabeNaTrilha(x, trilhaPedida, c.inicio, c.fim) ? { trilha: trilhaPedida, trilhas: x.trilhas } : trilhaPara(x, papel, c.inicio, c.fim, novoId)
      return { p: { ...x, trilhas, camadas: [...x.camadas, { ...c, trilha }] }, sel: { tipo: 'camada', id: c.id } }
    }
    // Áudio (música, efeito sonoro, narração)
    if (!temSom) return { erro: t('Esse arquivo não tem som.') }
    papel = papel ?? (PAPEIS[destino]?.tipo === 'audio' ? destino : 'musica')
    const dur = f.duracao || 5
    const c = { id: novoId('k'), tipo: 'audio', fonte: id, inicio: ini, fim: ini + dur, corte: 0, volume: papel === 'musica' ? 0.6 : 1, velocidade: 1, manterTom: true, repetir: false, ducking: papel === 'musica' && x.clipes.some((y) => F[y.fonte]?.temAudio), fadeIn: 0, fadeOut: papel === 'musica' ? 1 : 0 }
    const { trilha, trilhas } = trilhaPedida && cabeNaTrilha(x, trilhaPedida, c.inicio, c.fim) ? { trilha: trilhaPedida, trilhas: x.trilhas } : trilhaPara(x, papel, c.inicio, c.fim, novoId)
    return { p: { ...x, trilhas, camadas: [...x.camadas, { ...c, trilha }] }, sel: { tipo: 'camada', id: c.id } }
  }

  /** Usa uma fonte da biblioteca (botões ou arrastar para a linha do tempo). */
  const usarFonte = (id, destino, instante = null) => {
    const f = fontesRef.current[id]
    if (!f) return
    const x = pAtual.current
    const r = itemDaFonte(x, f, id, destino, instante ?? (destino === 'clipe' ? null : Math.min(agora(), Math.max(0, duracaoTotal(x) - 0.5))), fontesRef.current)
    if (!r) return
    if (r.erro) {
      setAviso(r.erro)
      return
    }
    setP(r.p)
    selecionar(r.sel)
  }

  /** Lê os arquivos escolhidos e os coloca onde fazem sentido. */
  const adicionar = async (lista, destino = 'auto') => {
    const arquivos = [...(lista ?? [])].filter((a) => a.size).sort(ordemNatural)
    if (!arquivos.length) return
    setAviso(null)
    const lidas = []
    for (const arquivo of arquivos) {
      if (!tipoDe(arquivo)) {
        setAviso(t('“{nome}” não é vídeo, imagem nem áudio.', { nome: arquivo.name }))
        continue
      }
      setLendo(t('Lendo {nome}', { nome: arquivo.name }))
      try {
        lidas.push({ id: novoId('f'), ...(await lerFonte(arquivo, setLendo)) })
      } catch (e) {
        console.error(e)
        setAviso(t('Não foi possível abrir “{nome}”.', { nome: arquivo.name }))
      }
    }
    setLendo(null)
    if (!lidas.length) return
    const F = { ...fontesRef.current, ...Object.fromEntries(lidas.map((l) => [l.id, l])) }
    fontesRef.current = F
    setFontes(F)
    lidas.forEach((l) => guardar(`${pre}arquivo:${l.id}`, l.arquivo))
    gerarQuadros(lidas)
    if (destino === 'biblioteca') return
    const t0 = agora()
    let x = pAtual.current
    let sel = null
    for (const f of lidas) {
      if (String(destino).startsWith('fundo:')) {
        const [, qual, clipeId] = destino.split(':')
        if (f.tipo !== (qual === 'video' ? 'video' : 'imagem')) {
          setAviso(qual === 'video' ? t('Escolha um vídeo para o fundo.') : t('Escolha uma imagem para o fundo.'))
          continue
        }
        x = { ...x, clipes: x.clipes.map((c) => (c.id === clipeId ? { ...c, chave: { ...c.chave, ativa: true, fundo: qual, fonteFundo: f.id } } : c)) }
        continue
      }
      if (destino === 'trocar-audio') {
        const c = clipe
        if (!c) continue
        const ini = iniciosNaLinha(x)[x.clipes.indexOf(c)]
        const r = itemDaFonte({ ...x, clipes: x.clipes.map((y) => (y.id === c.id ? { ...y, mudo: true } : y)) }, f, f.id, 'musica', ini, F)
        if (r?.p) {
          const item = r.p.camadas.find((k) => k.id === r.sel.id)
          x = { ...r.p, camadas: r.p.camadas.map((k) => (k.id === item.id ? { ...k, fim: ini + duracaoClipe(c), repetir: (f.duracao ?? 0) < duracaoClipe(c), ducking: false, volume: 1 } : k)) }
          sel = r.sel
        }
        continue
      }
      let d = destino
      if (d === 'auto') d = f.tipo === 'audio' ? 'musica' : 'clipe'
      else if (d.startsWith('audio:')) d = d.slice(6)
      const r = itemDaFonte(x, f, f.id, d, d === 'clipe' ? null : t0, F)
      if (r?.erro) setAviso(r.erro)
      if (r?.p) {
        x = r.p
        sel = r.sel
      }
    }
    setP(x)
    if (sel) selecionar(sel, manterFerramenta.current)
    manterFerramenta.current = false
  }

  const importar = (destino) => {
    destinoEntrada.current = destino
    const d = String(destino)
    setAceita(d.startsWith('fundo:imagem') ? EXTENSOES_IMAGEM.map((e) => `.${e}`).join(',') : d.startsWith('fundo:video') ? EXTENSOES_VIDEO.map((e) => `.${e}`).join(',') : d === 'clipe' || d === 'sobreposicao' ? ACEITA_VISUAL : d.startsWith('audio:') || d === 'trocar-audio' ? ACEITA_SOM : ACEITA_TUDO)
    requestAnimationFrame(() => entrada.current?.click())
  }

  /* ─── Rascunho: recupera ao abrir e salva a cada mudança ──────────────── */

  const restaurando = useRef(true)
  const [restaurado, setRestaurado] = useState(false)
  const salvou = useRef(false)
  const [recuperado, setRecuperado] = useState(null)
  useEffect(() => {
    let vivo = true
    ;(async () => {
      let salvo
      try {
        salvo = await lerSeguro(`${pre}projeto`)
      } catch {
        // Leitura falhou (banco ocupado): NÃO trata como "nada salvo" — senão o projeto seria apagado.
        if (vivo) setAviso(t('Não foi possível abrir o projeto salvo agora. Recarregue a página para tentar de novo.'))
        return
      }
      if (!vivo) return
      if (!salvo?.p) {
        restaurando.current = false
        setRestaurado(true)
        return
      }
      setLendo(t('Recuperando a sua edição'))
      const novas = {}
      for (const id of Object.keys(salvo.fontes ?? {})) {
        const arquivo = await lerSeguro(`${pre}arquivo:${id}`).catch(() => null)
        if (!arquivo) continue
        try {
          novas[id] = { id, ...(await lerFonte(arquivo, setLendo)) }
        } catch {
          /* arquivo que não abre mais: fica de fora */
        }
      }
      if (!vivo) return
      const p2 = migrar(salvo.p, novas)
      reservarIds([...Object.keys(novas), ...p2.clipes.map((c) => c.id), ...p2.camadas.map((c) => c.id), ...p2.trilhas.map((t) => t.id)])
      fontesRef.current = novas
      setFontes(novas)
      setP(p2)
      if (salvo.topicos) setTopicos(salvo.topicos)
      if (salvo.ferramenta) setFerramenta(salvo.ferramenta === 'ajustes' ? 'filtros' : FERRAMENTAS.some((x) => x.id === salvo.ferramenta) ? salvo.ferramenta : 'midia')
      setLendo(null)
      historico.reiniciar()
      if (p2.clipes.length || p2.camadas.length) setRecuperado(salvo.salvoEm ?? Date.now())
      salvou.current = true
      restaurando.current = false
      setRestaurado(true)
      gerarQuadros(Object.values(novas))
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const salvarPendente = useRef(null)
  useEffect(() => {
    if (restaurando.current) return undefined
    const salvar = () => {
      salvarPendente.current = null
      if (!p.clipes.length && !p.camadas.length && !Object.keys(fontes).length) {
        if (salvou.current) apagarTudo(pre)
        salvou.current = false
        return undefined
      }
      salvou.current = true
      const meta = Object.fromEntries(Object.entries(fontes).map(([id, x]) => [id, { tipo: x.tipo, nome: x.arquivo.name }]))
      return guardar(`${pre}projeto`, { p, fontes: meta, topicos, ferramenta, salvoEm: Date.now() })
    }
    salvarPendente.current = salvar
    const espera = setTimeout(salvar, 500)
    return () => clearTimeout(espera)
  }, [p, fontes, topicos, ferramenta]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => salvarPendente.current?.(), [])

  useProjetoSalvo({
    pronto: restaurado,
    vazio,
    versao: p,
    nome: fontes[p.clipes[0]?.fonte]?.arquivo?.name?.replace(/\.[^.]+$/, ''),
    gerar: () => palco.current?.capturar(),
  })

  /* ─── Som da prévia: a mesma mixagem da exportação ───────────────────── */

  // Só precisa mixar quando há algo que os próprios <video>/<audio> não fazem.
  const precisaMix = (x) => {
    const au = { ...PADRAO_AUDIO, ...x.audio }
    if (au.ruido !== 'nao' || au.voz || au.graves || au.medios || au.agudos || au.normalizar !== 'nao' || au.volume > 1) return true
    const itens = [...x.clipes, ...x.camadas.filter((c) => c.tipo === 'audio' || c.tipo === 'video')]
    return itens.some((c) => c.som || c.ducking || c.reverso || (c.volume ?? 1) > 1 || (c.envelope ?? []).some((q) => q.v > 1))
  }
  const assinatura = useMemo(() => assinaturaDoSom(p), [p])
  useEffect(() => {
    const temSom = p.clipes.some((c) => fontes[c.fonte]?.temAudio) || p.camadas.some((c) => c.tipo === 'audio' || (c.tipo === 'video' && fontes[c.fonte]?.temAudio))
    if (!temSom) {
      setEstadoSom('sem')
      setSomTratado(null)
      return undefined
    }
    if (!precisaMix(p)) {
      setEstadoSom('direto')
      setSomTratado(null)
      return undefined
    }
    if (somTratado?.assinatura === assinatura) return undefined
    setSomTratado(null)
    setEstadoSom('gerando')
    const ctl = new AbortController()
    const espera = setTimeout(async () => {
      try {
        const r = await gerarSom(pAtual.current, fontesRef.current, { codec: 'wav', sinal: ctl.signal, rotulo: t('Mixando o som da prévia') })
        if (ctl.signal.aborted) return
        if (!r) {
          setEstadoSom('sem')
          return
        }
        setSomTratado((antigo) => {
          if (antigo?.url) URL.revokeObjectURL(antigo.url)
          return { url: URL.createObjectURL(new Blob([r.dados], { type: r.mime })), assinatura }
        })
        setEstadoSom('pronto')
      } catch (e) {
        if (ctl.signal.aborted || e?.name === 'AbortError') return
        console.warn('Prévia do som:', e)
        setEstadoSom('erro')
      }
    }, 1200)
    return () => {
      clearTimeout(espera)
      ctl.abort()
    }
  }, [assinatura, fontes]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ─── Ações ───────────────────────────────────────────────────────────── */

  const copiado = useRef(null)
  const baixarArquivo = (blob, nome) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = nome
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  /** Item novo no cursor, na trilha certa (uma nova se a dele estiver ocupada). */
  const novaCamada = (tipo, d = {}) => {
    const x = pAtual.current
    const T = Math.max(duracaoTotal(x), 0.5)
    const instante = Math.min(agora(), Math.max(0, T - 0.5))
    const inicio = d.inicio ?? instante
    const fim = d.fim ?? Math.min(Math.max(T, inicio + 0.5), inicio + 3)
    const id = novoId('k')
    const W = final.w
    const H = final.h
    let c
    if (tipo === 'texto') c = novoTexto(id, null, inicio, fim, d)
    else if (tipo === 'forma') {
      const lado = 0.28
      c = { id, tipo, inicio, fim, x: 0.5 - lado / 2, y: 0.5 - (lado * W) / H / 2, w: lado, h: (lado * W) / H, opacidade: 1, ...d }
      if (d.p0) c.h = 0.12
    } else if (tipo === 'desfoque') c = { id, tipo, inicio, fim, x: 0.35, y: 0.3, w: 0.3, h: 0.3, ...PADRAO_CENSURA, ...d }
    else if (tipo === 'ajuste') c = { id, tipo, inicio, fim, x: 0, y: 0, w: 1, h: 1, opacidade: 1, rotulo: t('Camada de ajuste'), ...d }
    else return null
    c.inicio = inicio
    c.fim = fim
    const papel = tipo === 'ajuste' ? 'grafico' : papelDoTipo(tipo)
    const { trilha, trilhas } = trilhaPara(x, papel, inicio, fim, novoId)
    setP({ ...x, trilhas, camadas: [...x.camadas, { ...c, trilha }] })
    selecionar({ tipo: 'camada', id }, true)
    return id
  }

  const importarLegendas = (lista, nome) => {
    if (!lista.length) {
      setAviso(t('Não achei legendas em “{nome}”. O arquivo precisa ser .srt ou .vtt.', { nome }))
      return
    }
    const x = pAtual.current
    // Uma trilha só para as legendas (livre no trecho todo).
    const { trilha, trilhas } = inserirTrilha(x.trilhas, 'texto', novoId)
    const estilo = { tamanho: 0.055, peso: 600, negrito: true, cor: '#ffffff', fundo: true, corFundo: '#000000', opacidadeFundo: 0.6, contorno: false, sombra: false, fonte: 'inter', x: 0.1, y: 0.8, w: 0.8 }
    const novas = lista.map((l) => novoTexto(novoId('k'), trilha, l.inicio, l.fim, { ...estilo, texto: l.texto }))
    setP({ ...x, trilhas: trilhas.map((tr) => (tr.id === trilha ? { ...tr, nome: t('Legendas') } : tr)), camadas: [...x.camadas, ...novas] })
    setAviso(null)
    selecionar({ tipo: 'camada', id: novas[0].id }, true)
  }

  const acoes = {
    /** Q / W: corta do começo do clipe até o cursor, ou do cursor até o fim. */
    aparar: (lado) => {
      const instante = agora()
      const loc = localizar(p, instante)
      const c = p.clipes[loc.indice]
      if (!c || loc.fora) return
      const imagem = fontes[c.fonte]?.tipo === 'imagem'
      const dur = duracaoClipe(c)
      if (loc.s < 0.05 || dur - loc.s < 0.05) {
        setAviso(t('Leve o cursor para o meio de um clipe.'))
        return
      }
      if (imagem) mudarClipe(c.id, { inicio: 0, fim: lado === 'antes' ? c.fim - loc.s : loc.s })
      else if (lado === 'antes') mudarClipe(c.id, c.reverso ? { fim: loc.local } : { inicio: loc.local })
      else mudarClipe(c.id, c.reverso ? { inicio: loc.local } : { fim: loc.local })
      if (lado === 'antes') requestAnimationFrame(() => buscar(loc.inicio))
      selecionar({ tipo: 'clipe', id: c.id }, true)
    },
    dividir: () => {
      const instante = agora()
      if (selecao?.tipo === 'camada' && camada && instante > camada.inicio + 0.05 && instante < camada.fim - 0.05) {
        acoes.dividirCamada(camada.id)
        return
      }
      const loc = localizar(p, instante)
      const c = p.clipes[loc.indice]
      const dur = c ? duracaoClipe(c) : 0
      if (!c || loc.fora || loc.s < 0.05 || dur - loc.s < 0.05) {
        setAviso(t('Leve o cursor para o meio de um clipe para dividir.'))
        return
      }
      const imagem = fontes[c.fonte]?.tipo === 'imagem'
      const id = novoId('c')
      let a
      let b
      if (imagem) {
        a = { ...c, inicio: 0, fim: loc.s, transicao: null, fadeOut: 0 }
        b = { ...c, id, inicio: 0, fim: c.fim - loc.s, fadeIn: 0 }
      } else if (c.reverso) {
        a = { ...c, inicio: loc.local, transicao: null, fadeOut: 0 }
        b = { ...c, id, fim: loc.local, fadeIn: 0 }
      } else {
        a = { ...c, fim: loc.local, transicao: null, fadeOut: 0 }
        b = { ...c, id, inicio: loc.local, fadeIn: 0 }
      }
      if (c.envelope?.length) {
        a.envelope = c.envelope.filter((q) => q.t <= loc.s)
        b.envelope = c.envelope.filter((q) => q.t >= loc.s).map((q) => ({ ...q, t: q.t - loc.s }))
      }
      if (Array.isArray(c.curva)) setAviso(t('Clipe com curva de velocidade: cada parte ficou com a curva inteira. Ajuste em Velocidade se precisar.'))
      mudar((x) => ({ clipes: x.clipes.flatMap((y) => (y.id === c.id ? [a, b] : [y])) }))
      selecionar({ tipo: 'clipe', id }, true)
    },
    dividirCamada: (cid) => {
      const instante = agora()
      const c = p.camadas.find((x) => x.id === cid)
      if (!c || instante <= c.inicio + 0.05 || instante >= c.fim - 0.05) return
      const id = novoId('k')
      const passou = instante - c.inicio
      const a = { ...c, fim: instante, animSaida: null, fadeOut: 0 }
      const b = { ...c, id, inicio: instante, animEntrada: null, fadeIn: 0 }
      if ((c.tipo === 'video' || c.tipo === 'audio') && !c.reverso) b.corte = (c.corte ?? 0) + passou * (c.velocidade || 1)
      if ((c.tipo === 'video' || c.tipo === 'audio') && c.reverso) a.corte = (c.corte ?? 0) + (c.fim - instante) * (c.velocidade || 1)
      if (c.envelope?.length) {
        a.envelope = c.envelope.filter((q) => q.t <= passou)
        b.envelope = c.envelope.filter((q) => q.t >= passou).map((q) => ({ ...q, t: q.t - passou }))
      }
      mudar((x) => ({ camadas: x.camadas.flatMap((y) => (y.id === cid ? [a, b] : [y])) }))
      selecionar({ tipo: 'camada', id }, true)
    },
    /** O quadro do cursor vira uma imagem de 2 s (com os mesmos ajustes do clipe). */
    congelar: async () => {
      const instante = agora()
      const loc = localizar(p, instante)
      const c = p.clipes[loc.indice]
      if (!c || loc.fora) return
      const f = fontes[c.fonte]
      palco.current?.pausar()
      setLendo(t('Congelando o quadro'))
      try {
        const cv = f.tipo === 'imagem' ? null : await quadroDoArquivo(f, loc.local)
        if (f.tipo !== 'imagem' && !cv) throw new Error('sem quadro')
        const blob = f.tipo === 'imagem' ? f.arquivo : await cv.convertToBlob({ type: 'image/png' })
        const arquivo = new File([blob], `${t('quadro')}-${tempo(instante).replace(/[:.]/g, '-')}.png`, { type: 'image/png' })
        const fonte = { id: novoId('f'), ...(await lerFonte(arquivo)) }
        fontesRef.current = { ...fontesRef.current, [fonte.id]: fonte }
        setFontes((x) => ({ ...x, [fonte.id]: fonte }))
        guardar(`${pre}arquivo:${fonte.id}`, arquivo)
        const { inicio: _i, fim: _f, velocidade: _v, curva: _c, reverso: _r, transicao: _t, envelope: _e, fadeIn: _fi, fadeOut: _fo, ...resto } = c
        const congelado = { ...resto, id: novoId('c'), fonte: fonte.id, inicio: 0, fim: 2, velocidade: 1, mudo: true }
        const segunda = novoId('c')
        mudar((x) => ({
          clipes: x.clipes.flatMap((y) => {
            if (y.id !== c.id) return [y]
            if (f.tipo === 'imagem' || loc.s >= duracaoClipe(y) - 0.05) return [y, congelado]
            if (loc.s < 0.05) return [congelado, y]
            const a = y.reverso ? { ...y, inicio: loc.local, transicao: null } : { ...y, fim: loc.local, transicao: null }
            const b = y.reverso ? { ...y, id: segunda, fim: loc.local } : { ...y, id: segunda, inicio: loc.local }
            return [a, congelado, b]
          }),
        }))
        selecionar({ tipo: 'clipe', id: congelado.id }, true)
      } catch (e) {
        console.error(e)
        setAviso(t('Não foi possível congelar este quadro.'))
      } finally {
        setLendo(null)
      }
    },
    /** Salva o quadro do cursor como PNG no tamanho final, com tudo (igual ao vídeo). */
    salvarQuadro: async () => {
      const instante = agora()
      palco.current?.pausar()
      setLendo(t('Gerando a imagem do quadro'))
      try {
        const blob = await quadroPng(p, fontes, instante)
        baixarArquivo(blob, `${nomeArquivo}-${tempo(instante).replace(/[:.]/g, '-')}.png`)
      } catch (erro) {
        console.error(erro)
        setAviso(erro?.message && erro.name === 'ErroAmigavel' ? erro.message : t('Não foi possível salvar este quadro.'))
      } finally {
        setLendo(null)
      }
    },
    copiar: () => {
      if (selecao?.tipo === 'camada' && camada) copiado.current = { tipo: 'camada', dado: camada }
      else if (selecao?.tipo === 'clipe' && clipeSel) copiado.current = { tipo: 'clipe', dado: clipeSel }
    },
    colar: () => {
      const cp = copiado.current
      if (!cp?.dado) return
      if (cp.tipo === 'camada') {
        const x = pAtual.current
        const id = novoId('k')
        const d = cp.dado.fim - cp.dado.inicio
        const ini = agora()
        const papel = x.trilhas.find((t) => t.id === cp.dado.trilha)?.papel ?? papelDoTipo(cp.dado.tipo)
        const existe = x.trilhas.some((t) => t.id === cp.dado.trilha && !t.bloqueada)
        const { trilha, trilhas } = existe && cabeNaTrilha(x, cp.dado.trilha, ini, ini + d) ? { trilha: cp.dado.trilha, trilhas: x.trilhas } : trilhaPara(x, papel, ini, ini + d, novoId)
        setP({ ...x, trilhas, camadas: [...x.camadas, { ...structuredClone(cp.dado), id, inicio: ini, fim: ini + d, trilha }] })
        selecionar({ tipo: 'camada', id }, true)
      } else if (fontes[cp.dado.fonte]) {
        const id = novoId('c')
        const depois = selecao?.tipo === 'clipe' ? selecao.id : null
        mudar((x) => {
          const i = depois ? x.clipes.findIndex((c) => c.id === depois) : x.clipes.length - 1
          const clipes = [...x.clipes]
          clipes.splice(i + 1, 0, { ...structuredClone(cp.dado), id })
          return { clipes }
        })
        selecionar({ tipo: 'clipe', id }, true)
      }
    },
    duplicar: (s) => {
      if (!s) return
      if (s.tipo === 'clipe') {
        const id = novoId('c')
        mudar((x) => ({ clipes: x.clipes.flatMap((c) => (c.id === s.id ? [c, { ...structuredClone(c), id }] : [c])) }))
        selecionar({ tipo: 'clipe', id }, true)
      } else if (s.tipo === 'camada') {
        const x = pAtual.current
        const c = x.camadas.find((y) => y.id === s.id)
        if (!c) return
        const id = novoId('k')
        const d = c.fim - c.inicio
        // Logo depois do original, na mesma trilha se couber.
        const ini = c.fim
        const papel = x.trilhas.find((t) => t.id === c.trilha)?.papel ?? papelDoTipo(c.tipo)
        const { trilha, trilhas } = !x.trilhas.find((t) => t.id === c.trilha)?.bloqueada && cabeNaTrilha(x, c.trilha, ini, ini + d) ? { trilha: c.trilha, trilhas: x.trilhas } : trilhaPara(x, papel, ini, ini + d, novoId)
        setP({ ...x, trilhas, camadas: [...x.camadas, { ...structuredClone(c), id, inicio: ini, fim: ini + d, trilha }] })
        selecionar({ tipo: 'camada', id }, true)
      }
    },
    mover: (id, d) =>
      mudar((x) => {
        const i = x.clipes.findIndex((c) => c.id === id)
        const j = i + d
        if (j < 0 || j >= x.clipes.length) return {}
        const clipes = [...x.clipes]
        ;[clipes[i], clipes[j]] = [clipes[j], clipes[i]]
        return { clipes }
      }),
    reordenar: (id, destino) =>
      mudar((x) => {
        const c = x.clipes.find((y) => y.id === id)
        if (!c) return {}
        const clipes = x.clipes.filter((y) => y.id !== id)
        clipes.splice(Math.min(Math.max(0, destino), clipes.length), 0, c)
        return { clipes }
      }),
    remover: (s) => {
      if (!s) return
      if (s.tipo === 'clipe') mudar((x) => ({ clipes: x.clipes.filter((c) => c.id !== s.id) }))
      else if (s.tipo === 'camada') mudar((x) => ({ camadas: x.camadas.filter((c) => c.id !== s.id) }))
      else if (s.tipo === 'transicao') mudarClipe(s.id, { transicao: null })
      setSelecao(null)
    },
    /** O som do clipe vira um item na trilha de narração (e o clipe fica mudo). */
    separarAudio: (id) => {
      const x = pAtual.current
      const i = x.clipes.findIndex((c) => c.id === id)
      const c = x.clipes[i]
      if (!c || !fontes[c.fonte]?.temAudio) return
      if (Array.isArray(c.curva)) {
        setAviso(t('Separe o áudio antes de usar uma curva de velocidade (o som separado tem velocidade constante).'))
        return
      }
      const ini = iniciosNaLinha(x)[i]
      const dur = duracaoClipe(c)
      const item = { id: novoId('k'), tipo: 'audio', fonte: c.fonte, inicio: ini, fim: ini + dur, corte: c.inicio, velocidade: c.velocidade || 1, reverso: Boolean(c.reverso), manterTom: c.manterTom !== false, volume: c.volume ?? 1, envelope: c.envelope ?? null, som: c.som ?? null, fadeIn: c.fadeIn ?? 0, fadeOut: c.fadeOut ?? 0, rotulo: t('Som de {nome}', { nome: fontes[c.fonte].arquivo.name }) }
      const { trilha, trilhas } = trilhaPara(x, 'narracao', item.inicio, item.fim, novoId)
      setP({ ...x, trilhas, clipes: x.clipes.map((y) => (y.id === id ? { ...y, mudo: true } : y)), camadas: [...x.camadas, { ...item, trilha }] })
      selecionar({ tipo: 'camada', id: item.id }, true)
    },
  }

  /* ─── Gravar narração ─────────────────────────────────────────────────── */

  const gravador = useRef(null)
  const gravacaoApi = {
    ...gravacao,
    iniciar: async () => {
      setGravacao({ gravando: false, segundos: 0, erro: null })
      let fluxo
      try {
        fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      } catch {
        setGravacao({ gravando: false, segundos: 0, erro: t('Sem acesso ao microfone. Permita o microfone para este site (no cadeado da barra de endereço).') })
        return
      }
      const tipo = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? ''
      const rec = new MediaRecorder(fluxo, tipo ? { mimeType: tipo } : undefined)
      const partes = []
      const t0 = agora()
      const inicio = performance.now()
      rec.ondataavailable = (e) => e.data.size && partes.push(e.data)
      const relogioGravacao = setInterval(() => setGravacao((g) => ({ ...g, segundos: (performance.now() - inicio) / 1000 })), 200)
      rec.onstop = async () => {
        clearInterval(relogioGravacao)
        fluxo.getTracks().forEach((k) => k.stop())
        palco.current?.pausar()
        setMudoPrevia(false)
        setGravacao({ gravando: false, segundos: 0, erro: null })
        const ext = (rec.mimeType || 'audio/webm').includes('mp4') ? 'm4a' : (rec.mimeType || '').includes('ogg') ? 'ogg' : 'webm'
        const n = pAtual.current.camadas.filter((c) => c.tipo === 'audio').length + 1
        const arquivo = new File(partes, `narracao-${n}.${ext}`, { type: rec.mimeType || 'audio/webm' })
        if (!arquivo.size) return
        palco.current?.buscar(t0)
        await adicionar([arquivo], 'audio:narracao')
      }
      gravador.current = rec
      rec.start(250)
      setGravacao({ gravando: true, segundos: 0, erro: null })
      // O vídeo toca sem som para acompanhar (o som do vídeo não vaza para o microfone).
      setMudoPrevia(true)
      palco.current?.tocar()
    },
    parar: () => gravador.current?.state === 'recording' && gravador.current.stop(),
  }

  /** "Recomeçar" do aviso de edição recuperada: apaga o rascunho e volta ao editor vazio. */
  const recomecar = () => {
    palco.current?.pausar()
    setRecuperado(null)
    apagarTudo(pre)
    salvou.current = false
    Object.values(fontesRef.current).forEach((f) => f.url && URL.revokeObjectURL(f.url))
    fontesRef.current = {}
    setFontes({})
    setP(migrar(PADRAO_PROJETO))
    setSelecao(null)
    setRascunho(null)
    historico.reiniciar()
    tarefa.reiniciar()
  }

  /* ─── Recorte do clipe (Aplicar) ─────────────────────────────────────── */

  const recorte = {
    rascunho,
    proporcao: razaoRecorte,
    abrir: () => {
      const c = clipe
      if (!c) return
      palco.current?.pausar()
      const i = pAtual.current.clipes.indexOf(c)
      const ini = iniciosNaLinha(pAtual.current)[i]
      const instante = agora()
      if (instante < ini || instante > ini + duracaoClipe(c)) buscar(ini + Math.min(0.05, duracaoClipe(c) / 2))
      setSelecao({ tipo: 'clipe', id: c.id })
      setRascunho(c.geo?.recorte ?? { x: 0, y: 0, w: 1, h: 1 })
    },
    aplicar: () => {
      const c = clipe
      const r = rascunho
      if (!c || !r) return
      const cheio = r.w > 0.995 && r.h > 0.995
      mudarClipe(c.id, { geo: { ...c.geo, recorte: cheio ? null : r } })
      setRascunho(c.geo?.recorte || !cheio ? r : { x: 0, y: 0, w: 1, h: 1 })
      setAviso(null)
    },
    cancelar: () => setRascunho(null),
    redefinir: () => setRascunho({ x: 0, y: 0, w: 1, h: 1 }),
    mudar: setRascunho,
    setProporcao: (id) => {
      setRazaoRecorte(id)
      const c = clipe
      if (!id || !c) return
      const f = fontes[c.fonte]
      const s = tamanhoDoClipe({ ...c, geo: { ...c.geo, recorte: null } }, f)
      const k = razao(id) / (s.w / s.h) // largura/altura em frações
      const w = k >= 1 ? 1 : k
      const h = k >= 1 ? 1 / k : 1
      setRascunho({ x: (1 - w) / 2, y: (1 - h) / 2, w, h })
    },
  }
  // Saiu do clipe ou da ferramenta: o recorte não aplicado some.
  useEffect(() => {
    if (rascunho && (ferramenta !== 'transformar' || !clipeSel)) setRascunho(null)
  }, [ferramenta, clipeSel?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ─── Menus (botão direito) ──────────────────────────────────────────── */

  const [menu, setMenu] = useState(null)
  const fecharMenu = useCallback(() => setMenu(null), [])
  const abrirMenu = (e, alvo) => {
    let titulo
    let itens
    if (alvo.tipo === 'clipe') {
      const i = p.clipes.findIndex((c) => c.id === alvo.id)
      const c = p.clipes[i]
      if (!c) return
      selecionar({ tipo: 'clipe', id: c.id }, true)
      titulo = t('Clipe {n}', { n: i + 1 })
      itens = [
        {
          rotulo: t('Dividir aqui'),
          icone: 'separar',
          atalho: 'S',
          acao: () => {
            if (alvo.t != null) buscar(alvo.t)
            requestAnimationFrame(acoes.dividir)
          },
        },
        { rotulo: t('Cortar até o cursor'), icone: 'cortar', atalho: 'Q', acao: () => acoes.aparar('antes') },
        { rotulo: t('Cortar a partir do cursor'), icone: 'cortar', atalho: 'W', acao: () => acoes.aparar('depois') },
        { rotulo: t('Congelar quadro (2 s)'), icone: 'congelar', acao: acoes.congelar },
        { rotulo: t('Velocidade…'), icone: 'velocidade', acao: () => setFerramenta('velocidade') },
        { rotulo: t('Filtros…'), icone: 'filtro', acao: () => setFerramenta('filtros') },
        { rotulo: t('Transição para o próximo…'), icone: 'transicao', acao: () => selecionar({ tipo: 'transicao', id: c.id }), desativado: i === p.clipes.length - 1 },
        { rotulo: c.mudo ? t('Ativar o som') : t('Deixar mudo'), icone: 'semAudio', acao: () => mudarClipe(c.id, { mudo: !c.mudo }), desativado: !fontes[c.fonte]?.temAudio },
        { rotulo: t('Separar o áudio'), icone: 'onda', acao: () => acoes.separarAudio(c.id), desativado: !fontes[c.fonte]?.temAudio },
        { rotulo: t('Duplicar'), icone: 'duplicar', atalho: 'Ctrl+D', acao: () => acoes.duplicar({ tipo: 'clipe', id: c.id }) },
        '-',
        { rotulo: t('Excluir clipe'), icone: 'apagar', atalho: 'Del', perigo: true, acao: () => acoes.remover({ tipo: 'clipe', id: c.id }) },
      ]
    } else if (alvo.tipo === 'camada') {
      const c = p.camadas.find((x) => x.id === alvo.id)
      if (!c) return
      selecionar({ tipo: 'camada', id: c.id })
      const cursor = agora()
      titulo = nomeDoItem(c, fontes)
      itens = [
        { rotulo: t('Dividir no cursor'), icone: 'cortar', acao: () => acoes.dividirCamada(c.id), desativado: cursor <= c.inicio + 0.05 || cursor >= c.fim - 0.05 },
        { rotulo: t('Duplicar'), icone: 'duplicar', atalho: 'Ctrl+D', acao: () => acoes.duplicar({ tipo: 'camada', id: c.id }) },
        { rotulo: t('Copiar'), icone: 'copiar', atalho: 'Ctrl+C', acao: () => (copiado.current = { tipo: 'camada', dado: c }) },
        '-',
        { rotulo: t('Começar no cursor'), icone: 'tempo', acao: () => mudarCamada(c.id, { inicio: Math.min(cursor, c.fim - 0.1) }), desativado: cursor >= c.fim - 0.1 },
        { rotulo: t('Terminar no cursor'), icone: 'tempo', acao: () => mudarCamada(c.id, { fim: Math.max(cursor, c.inicio + 0.1) }), desativado: cursor <= c.inicio + 0.1 },
        { rotulo: t('No vídeo todo'), acao: () => mudarCamada(c.id, { inicio: 0, fim: Math.max(total, 0.5) }) },
        '-',
        { rotulo: t('Excluir'), icone: 'apagar', atalho: 'Del', perigo: true, acao: () => acoes.remover({ tipo: 'camada', id: c.id }) },
      ]
    } else if (alvo.tipo === 'trilha') {
      const tr = p.trilhas.find((x) => x.id === alvo.id)
      if (!tr) return
      titulo = tr.nome
      itens = [
        tr.tipo === 'visual' ? { rotulo: tr.oculta ? t('Mostrar a trilha') : t('Esconder a trilha'), icone: tr.oculta ? 'ver' : 'verNao', acao: () => mudarTrilha(tr.id, { oculta: !tr.oculta }) } : { rotulo: tr.muda ? t('Ativar o som') : t('Silenciar a trilha'), icone: 'semAudio', acao: () => mudarTrilha(tr.id, { muda: !tr.muda }) },
        { rotulo: tr.bloqueada ? t('Destravar') : t('Travar'), icone: tr.bloqueada ? 'desbloquear' : 'bloquear', acao: () => mudarTrilha(tr.id, { bloqueada: !tr.bloqueada }) },
        '-',
        { rotulo: t('Apagar a trilha e o que tem nela'), icone: 'apagar', perigo: true, acao: () => mudar((x) => ({ camadas: x.camadas.filter((c) => c.trilha !== tr.id) })) },
      ]
    } else if (alvo.tipo === 'palco') {
      if (vazio) itens = [{ rotulo: t('Escolher arquivos'), icone: 'arquivoMais', acao: () => importar('auto') }]
      else {
        itens = [
          { rotulo: palco.current?.tocando() ? t('Pausar') : t('Tocar'), icone: palco.current?.tocando() ? 'pausa' : 'play', atalho: t('Espaço'), acao: () => palco.current?.alternar() },
          '-',
          { rotulo: t('Texto aqui'), icone: 'tipo', acao: () => novaCamada('texto', alvo.pos ? { x: Math.min(Math.max(0, alvo.pos.x - 0.3), 0.4), y: Math.min(alvo.pos.y, 0.9), w: 0.6 } : {}) },
          { rotulo: t('Censura aqui'), icone: 'censura', acao: () => novaCamada('desfoque', alvo.pos ? { x: Math.min(Math.max(0, alvo.pos.x - 0.15), 0.7), y: Math.min(Math.max(0, alvo.pos.y - 0.15), 0.7) } : {}) },
          { rotulo: t('Imagem ou vídeo por cima'), icone: 'imagemMais', acao: () => importar('sobreposicao') },
          '-',
          { rotulo: t('Dividir no cursor'), icone: 'cortar', atalho: 'S', acao: acoes.dividir },
          { rotulo: t('Congelar quadro (2 s)'), icone: 'congelar', acao: acoes.congelar },
          { rotulo: t('Salvar este quadro (PNG)'), icone: 'camera', acao: acoes.salvarQuadro },
        ]
      }
    } else {
      itens = [
        { rotulo: t('Ir para cá'), icone: 'seta', acao: () => buscar(alvo.t) },
        {
          rotulo: t('Dividir aqui'),
          icone: 'separar',
          acao: () => {
            buscar(alvo.t)
            requestAnimationFrame(acoes.dividir)
          },
        },
        {
          rotulo: t('Texto aqui'),
          icone: 'tipo',
          acao: () => {
            buscar(alvo.t)
            requestAnimationFrame(() => novaCamada('texto'))
          },
        },
        { rotulo: t('Adicionar arquivos'), icone: 'arquivoMais', acao: () => importar('auto') },
      ]
    }
    setMenu({ x: e.clientX, y: e.clientY, titulo, itens })
  }

  /* ─── Tela cheia ──────────────────────────────────────────────────────── */

  useEffect(() => {
    const mudou = () => {
      const c = document.fullscreenElement === caixaPalco.current && Boolean(caixaPalco.current)
      setCheia(c)
      setControlesVisiveis(true)
      if (c) document.activeElement?.blur?.()
      requestAnimationFrame(() => aoTempo(agora()))
    }
    document.addEventListener('fullscreenchange', mudou)
    return () => document.removeEventListener('fullscreenchange', mudou)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const alternarTelaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    else caixaPalco.current?.requestFullscreen?.().catch(() => setAviso(t('O navegador não deixou abrir em tela cheia.')))
  }
  const mostrarControles = () => {
    setControlesVisiveis(true)
    clearTimeout(esconder.current)
    esconder.current = setTimeout(() => palco.current?.tocando() && setControlesVisiveis(false), 2600)
  }
  useEffect(() => {
    if (cheia && tocando) mostrarControles()
    else setControlesVisiveis(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cheia, tocando])
  /**
   * Arrastar o cursor (régua, trilhas, barra da tela cheia): o vídeo pausa para o
   * player mostrar cada quadro por onde o mouse passa; ao soltar, volta a tocar se tocava.
   */
  const tocavaAntes = useRef(false)
  const aoPercorrer = (comecou) => {
    if (comecou) {
      tocavaAntes.current = Boolean(palco.current?.tocando())
      if (tocavaAntes.current) palco.current.pausar()
    } else if (tocavaAntes.current) {
      tocavaAntes.current = false
      palco.current?.tocar()
    }
  }
  const percorrerCheia = (e) => {
    const barra = e.currentTarget
    aoPercorrer(true)
    const ir = (clientX) => {
      const r = barra.getBoundingClientRect()
      buscar(Math.min(Math.max(0, (clientX - r.left) / r.width), 1) * total)
    }
    ir(e.clientX)
    try {
      barra.setPointerCapture(e.pointerId)
    } catch {
      /* evento sintético */
    }
    const mover = (ev) => ir(ev.clientX)
    const soltar = () => {
      barra.removeEventListener('pointermove', mover)
      barra.removeEventListener('pointerup', soltar)
      barra.removeEventListener('pointercancel', soltar)
      aoPercorrer(false)
    }
    barra.addEventListener('pointermove', mover)
    barra.addEventListener('pointerup', soltar)
    barra.addEventListener('pointercancel', soltar)
  }

  /** Prévia ao arrastar bordas na linha do tempo: o player mostra o quadro da borda; ao soltar, volta. */
  const tempoAntesDaPrevia = useRef(null)
  const tocavaNaPrevia = useRef(false)
  const aoPrevia = (instante) => {
    if (instante == null) {
      if (tempoAntesDaPrevia.current != null) buscar(tempoAntesDaPrevia.current)
      tempoAntesDaPrevia.current = null
      if (tocavaNaPrevia.current) palco.current?.tocar()
      tocavaNaPrevia.current = false
      return
    }
    if (tempoAntesDaPrevia.current == null) {
      tempoAntesDaPrevia.current = agora()
      tocavaNaPrevia.current = Boolean(palco.current?.tocando())
      palco.current?.pausar()
    }
    palco.current?.buscar(instante)
  }

  const quadroAQuadro = (d) => {
    palco.current?.pausar()
    buscar(agora() + d / (p.fps || 30))
  }

  /* ─── Atalhos ─────────────────────────────────────────────────────────── */

  const teclas = useRef(null)
  teclas.current = (e) => {
    if (exportando || menu) return
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (e.target.closest?.('input:not([type=range]):not([type=checkbox]), textarea, [contenteditable]')) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault()
        historico.desfazer()
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault()
        historico.refazer()
      } else if (k === 'c' && selecao) acoes.copiar()
      else if (k === 'v' && !vazio) {
        e.preventDefault()
        acoes.colar()
      } else if (k === 'd' && selecao) {
        e.preventDefault()
        acoes.duplicar(selecao)
      } else if (k === 'e' && !vazio) {
        e.preventDefault()
        setExportando(true)
      }
      return
    }
    if (e.key === 'Escape' && rascunho && !e.target.closest?.('input, textarea')) {
      recorte.cancelar()
      return
    }
    if (e.key === 'Escape' && selecao && !e.altKey && !e.target.closest?.('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable], [role=menu], [role=dialog], dialog')) {
      setSelecao(null)
      return
    }
    if (e.target.closest?.('input, textarea, select, button, [role=slider], [contenteditable]') || e.altKey || vazio) return
    if (rascunho && e.key === 'Enter') recorte.aplicar()
    else if (e.code === 'Space') {
      e.preventDefault()
      palco.current?.alternar()
    } else if (e.key === 's' || e.key === 'S') acoes.dividir()
    else if (e.key === 'q' || e.key === 'Q') acoes.aparar('antes')
    else if (e.key === 'w' || e.key === 'W') acoes.aparar('depois')
    else if (e.key === ',' || e.key === '.') quadroAQuadro(e.key === ',' ? -1 : 1)
    else if (e.key === 'Home') buscar(0)
    else if (e.key === 'End') buscar(total)
    else if (e.key === 'f' || e.key === 'F') alternarTelaCheia()
    else if (e.key === 'm' || e.key === 'M') setMudoPrevia((v) => !v)
    else if (e.key === 'Delete' || e.key === 'Backspace') acoes.remover(selecao)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      buscar(agora() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1))
    }
  }
  useEffect(() => {
    const f = (e) => teclas.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  /* ─── Exportar ────────────────────────────────────────────────────────── */

  const primeiroArquivo = p.clipes.length ? fontes[p.clipes[0].fonte]?.arquivo.name : null
  const nomePadrao = primeiroArquivo ? t('{nome}-editado', { nome: primeiroArquivo.replace(/\.[^.]+$/, '') }) : t('video-editado')
  const nomeArquivo = p.nome || nomePadrao

  const exportar = (escolhas) => {
    setExportando(false)
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
    const q = { ...p, ...escolhas }
    mudar(escolhas)
    tarefa.executar(async (ctx) => {
      palco.current?.pausar()
      const r = await exportarVideo(q, fontes, ctx)
      return [{ nome: `${escolhas.nome}.${q.formato}`, blob: r.blob, detalhe: `${r.detalhe} · ${tempo(duracaoTotal(q))}` }]
    }, t('Preparando'))
  }
  const exportarAudio = () =>
    tarefa.executar(async (ctx) => {
      palco.current?.pausar()
      const r = await exportarVideo({ ...p, formato: 'mp3', kbpsAudio: 192 }, fontes, ctx)
      return [{ nome: `${nomeArquivo}.mp3`, blob: r.blob, detalhe: `${r.detalhe} · ${tempo(total)}` }]
    }, t('Preparando'))

  if (tarefa.fase === 'pronto') return <Resultados itens={tarefa.resultado} duracao={tarefa.duracao} aoAjustar={tarefa.reiniciar} aoReiniciar={projeto ? projeto.sair : recomecar} rotuloNovo={projeto ? t('Meus projetos') : t('Outro vídeo')} />

  const processando = tarefa.fase === 'processando'

  /* ─── Painel da ferramenta ────────────────────────────────────────────── */

  const ed = {
    p,
    fontes,
    total,
    final,
    original: tamanhoFinal({ ...p, proporcao: null }, fontes),
    mudar,
    mudarClipe,
    mudarCamada,
    mudarTrilha,
    moverNaLinha,
    selecao,
    selecionar,
    clipe,
    iClipe,
    noCursor: Boolean(clipe) && !clipeSel && selecao?.tipo !== 'transicao',
    camada,
    juncao,
    agora,
    buscar,
    acoes,
    importar,
    usarFonte,
    removerFonte: (id) => {
      apagar(`${pre}arquivo:${id}`)
      setFontes((x) => {
        const { [id]: f, ...resto } = x
        if (f?.url) URL.revokeObjectURL(f.url)
        return resto
      })
    },
    novaCamada,
    importarLegendas,
    baixarTexto: (texto, nome) => baixarArquivo(new Blob([texto], { type: 'text/plain;charset=utf-8' }), nome),
    mini,
    recorte,
    gravacao: gravacaoApi,
    somTratado: { estado: estadoSom },
    exportarAudio,
    irPara: setFerramenta,
    aviso: setAviso,
  }
  const info = FERRAMENTAS.find((f) => f.id === ferramenta)
  // A linha do tempo tem a altura das trilhas que existem (no máximo 40% da tela; daí em diante ela rola).
  const alturaLinha = Math.min(alturaDaLinha(p), Math.max(170, Math.round((altura || 760) * 0.4)))
  const cab = { icone: info.icone, titulo: t(info.rotulo), dica: t(info.dica) }
  const painel = () => {
    if (ferramenta === 'midia') return <PainelMidia cab={cab} ed={ed} />
    if (ferramenta === 'cortar') return <PainelCortar cab={cab} ed={ed} />
    if (ferramenta === 'transformar') return <PainelTransformar cab={cab} ed={ed} />
    if (ferramenta === 'velocidade') return <PainelVelocidade cab={cab} ed={ed} />
    if (ferramenta === 'transicoes') return <PainelTransicoes cab={cab} ed={ed} />
    if (ferramenta === 'filtros') return <PainelFiltrosVideo cab={cab} ed={ed} verAjustes={verAjustes} aoVerAjustes={setVerAjustes} />
    if (ferramenta === 'efeitos') return <PainelEfeitosVideo cab={cab} ed={ed} />
    if (ferramenta === 'fundo') return <PainelFundo cab={cab} ed={ed} />
    if (ferramenta === 'texto') return <PainelTexto cab={cab} ed={ed} />
    if (ferramenta === 'elementos') return <PainelElementos cab={cab} ed={ed} />
    if (ferramenta === 'audio') return <PainelAudio cab={cab} ed={ed} />
    return <PainelCamadas cab={cab} ed={ed} />
  }
  const ctxTopicos = { ler: (k) => topicos[k], definir: (k, v) => setTopicos((x) => ({ ...x, [k]: v })) }
  const modoPalco = rascunho ? 'recortar' : ferramenta === 'transformar' && (topicos.transformar ?? 'posicao') !== 'recortar' ? 'transformar' : null
  const nomes = p.clipes.map((c) => fontes[c.fonte]?.arquivo.name).filter(Boolean)

  return (
    <div
      ref={raiz}
      className="flex flex-col gap-2 overflow-y-auto overscroll-contain lg:overflow-visible"
      style={altura ? { height: altura } : undefined}
      onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
      onDrop={(e) => {
        if (!e.dataTransfer.files?.length) return
        e.preventDefault()
        adicionar(e.dataTransfer.files, vazio ? 'auto' : 'biblioteca')
      }}
      data-editor-video=""
    >
      <input
        ref={entrada}
        type="file"
        accept={aceita}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={t('Escolher arquivos')}
        data-entrada-arquivos=""
        onChange={(e) => {
          adicionar(e.target.files, destinoEntrada.current)
          e.target.value = ''
        }}
      />

      {recuperado ? <AvisoRecuperado quando={recuperado} aoFechar={() => setRecuperado(null)} aoRecomecar={recomecar} /> : null}

      {/* Barra do topo: uma faixa fina (o espaço vai para o vídeo e as ferramentas) */}
      <section aria-label={t('Arquivo')} className="cartao flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-x-3">
          <div className="min-w-0 shrink">{vazio ? <p className="text-sm font-semibold text-tinta">{t('Nenhum vídeo ainda')}</p> : <NomeArquivo key={nomeArquivo} nome={nomeArquivo} aoMudar={(n) => mudar({ nome: n })} desativado={processando} />}</div>
          <p className="min-w-0 flex-1 truncate text-xs text-fraca tabular-nums" title={nomes.join(' + ')}>
            {vazio ? t('Escolha vídeos, imagens, GIFs ou áudios para começar') : `${tempo(total)} · ${final.w} × ${final.h} px · ${tn(p.clipes.length, '{n} clipe', '{n} clipes')}${p.camadas.length ? ` · ${tn(p.camadas.length, '{n} item nas trilhas', '{n} itens nas trilhas')}` : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <BotaoAcao rotulo={t('Desfazer (Ctrl+Z)')} icone="desfazer" onClick={historico.desfazer} disabled={!historico.podeDesfazer || processando} />
          <BotaoAcao rotulo={t('Refazer (Ctrl+Shift+Z)')} icone="refazerAcao" onClick={historico.refazer} disabled={!historico.podeRefazer || processando} />
        </div>
        <BotaoSalvarSair disabled={processando} />
        {processando ? (
          <div className="w-64">
            <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
          </div>
        ) : (
          <Botao tamanho="p" icone="baixar" onClick={() => setExportando(true)} disabled={vazio || !total} data-abrir-exportar="">
            {t('Exportar')}
          </Botao>
        )}
      </section>

      {/* Avisos flutuam (não empurram a tela) */}
      {aviso || tarefa.fase === 'erro' ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
          {aviso ? (
            <div className="pointer-events-auto w-full max-w-xl shadow-[var(--shadow-flutuante)]">
              <Aviso tom="alerta" aoFechar={() => setAviso(null)}>
                {aviso}
              </Aviso>
            </div>
          ) : null}
          {tarefa.fase === 'erro' ? (
            <div className="pointer-events-auto w-full max-w-xl shadow-[var(--shadow-flutuante)]">
              <Aviso tom="erro" aoFechar={tarefa.reiniciar}>
                {tarefa.mensagem}
              </Aviso>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-2 lg:min-h-0 lg:flex-1 lg:grid-cols-[4.75rem_minmax(0,1fr)_22rem]">
        {/* Ferramentas */}
        <nav
          ref={trilho}
          onScroll={medirTrilho}
          aria-label={t('Ferramentas')}
          className={`cartao flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] lg:min-h-0 lg:flex-col lg:gap-0 lg:overflow-x-hidden lg:overflow-y-auto [&::-webkit-scrollbar]:hidden ${maisAbaixo ? 'lg:[mask-image:linear-gradient(to_bottom,#000_82%,transparent)]' : ''}`}
        >
          {GRUPOS.map((g, i) => (
            <div key={g} role="group" className={`flex shrink-0 gap-1 lg:flex-col lg:gap-0.5 ${i ? 'border-l border-borda pl-1 lg:mt-1 lg:border-t lg:border-l-0 lg:pt-1 lg:pl-0' : ''}`}>
              {FERRAMENTAS.filter((f) => f.grupo === g).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={ferramenta === f.id}
                  disabled={processando}
                  onClick={() => escolherFerramenta(f.id)}
                  title={`${t(f.rotulo)}: ${t(f.dica)}`}
                  data-ferramenta={f.id}
                  className={`flex min-w-[3.75rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-1 py-[0.1875rem] text-center text-[0.625rem] leading-tight font-semibold transition-colors disabled:opacity-40 lg:min-w-0 ${ferramenta === f.id ? 'bg-marca text-sobre-marca' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
                >
                  <Icone nome={f.icone} tamanho={17} />
                  {t(f.rotulo)}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* Prévia + controles */}
        <section aria-label={t('Prévia')} className="cartao flex min-h-0 min-w-0 flex-col overflow-hidden">
          <div
            ref={caixaPalco}
            className={cheia ? `relative flex bg-black ${controlesVisiveis ? '' : 'cursor-none'}` : 'relative flex h-[clamp(14rem,42vh,32rem)] bg-fundo-suave lg:h-auto lg:min-h-[12rem] lg:flex-1'}
            onPointerMove={cheia ? mostrarControles : undefined}
            onDoubleClick={(e) => !e.target.closest('[data-camada], [data-ajuste-clipe], [data-recorte]') && !vazio && alternarTelaCheia()}
          >
            {vazio ? (
              <div className="absolute inset-0 z-10 grid place-items-center border-2 border-dashed border-borda-forte bg-fundo-suave" data-vazio="">
                <div className="flex max-w-md flex-col items-center gap-3 px-4 text-center">
                  {lendo ? (
                    <div className="w-60">
                      <Progresso valor={null} rotulo={lendo} />
                    </div>
                  ) : (
                    <>
                      <SeloCategoria categoria="video" icone="filme" tamanho="g" />
                      <p className="font-display text-lg font-bold text-tinta">{t('Solte aqui vídeos, imagens, GIFs ou áudios')}</p>
                      <Botao icone="arquivoMais" onClick={() => importar('auto')} data-escolher-arquivos="">
                        {t('Escolher arquivos')}
                      </Botao>
                      <p className="text-xs text-fraca">{t('Vídeos e imagens entram em sequência (na ordem dos nomes); áudios viram música. Tudo é feito no seu aparelho: nada é enviado.')}</p>
                    </>
                  )}
                </div>
              </div>
            ) : null}
            <Palco
              ref={palco}
              p={p}
              fontes={fontes}
              total={total}
              final={final}
              qualidade={qualidade}
              selecao={selecao}
              aoSelecionar={selecionar}
              aoMudarCamada={mudarCamada}
              aoMudarClipe={mudarClipe}
              modo={modoPalco}
              rascunhoRecorte={rascunho}
              aoRascunhoRecorte={setRascunho}
              proporcaoRecorte={razaoRecorte ? razao(razaoRecorte) : null}
              somTratado={somTratado}
              volume={volumePrevia}
              mudo={mudoPrevia}
              aoTempo={aoTempo}
              aoTocando={setTocando}
              aoMenu={abrirMenu}
            />
            {lendo && !vazio ? (
              <div className="absolute top-3 left-1/2 z-30 w-64 -translate-x-1/2 rounded-xl bg-superficie/95 p-3 shadow">
                <Progresso valor={null} rotulo={lendo} />
              </div>
            ) : null}
            {cheia ? (
              <div className={`absolute inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-6 pt-16 pb-5 text-white transition-opacity duration-300 ${controlesVisiveis ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
                <div role="slider" tabIndex={0} aria-label={t('Posição no vídeo')} aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={0} className="group relative h-4 cursor-pointer" onPointerDown={percorrerCheia}>
                  <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/25 transition-[height] group-hover:h-1.5">
                    <div ref={barraCheia} className="relative h-full rounded-full bg-white" />
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button type="button" onClick={() => palco.current?.alternar()} aria-label={tocando ? t('Pausar') : t('Tocar')} className="grid size-11 place-items-center rounded-full hover:bg-white/15">
                    <Icone nome={tocando ? 'pausa' : 'play'} tamanho={24} fill="currentColor" className={tocando ? '' : 'translate-x-0.5'} />
                  </button>
                  <p className="ml-1 text-base font-semibold tabular-nums">
                    <span ref={relogioCheio}>0:00.0</span>
                    <span className="text-white/60"> / {tempo(total)}</span>
                  </p>
                  <p className="mx-auto truncate px-4 text-sm text-white/70">{nomeArquivo}</p>
                  <button type="button" onClick={alternarTelaCheia} aria-label={t('Sair da tela cheia')} title={t('Sair da tela cheia (F ou Esc)')} className="grid size-10 place-items-center rounded-full hover:bg-white/15">
                    <Icone nome="reduzir" tamanho={20} />
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Controles do player */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-borda px-3 py-2" data-controles-player="">
            <p className="min-w-[7.5rem] font-display text-base leading-none font-bold text-tinta tabular-nums">
              <span ref={relogio} data-relogio="">0:00.0</span>
              <span className="text-xs font-semibold text-fraca">
                {' / '}
                <span data-duracao="">{tempo(total)}</span>
              </span>
            </p>
            <div className="mx-auto flex items-center gap-0.5">
              <button type="button" onClick={() => buscar(0)} disabled={vazio} aria-label={t('Voltar ao início')} title={t('Voltar ao início (Home)')} className={botaoPlayer}>
                <Icone nome="voltarInicio" tamanho={17} />
              </button>
              <button type="button" onClick={() => quadroAQuadro(-1)} disabled={vazio} aria-label={t('Quadro anterior')} title={t('Quadro anterior (,)')} className={botaoPlayer}>
                <Icone nome="quadroAnterior" tamanho={17} />
              </button>
              <button type="button" onClick={() => palco.current?.alternar()} disabled={vazio || !total || Boolean(rascunho)} aria-label={tocando ? t('Pausar') : t('Tocar')} title={tocando ? t('Pausar (espaço)') : t('Tocar (espaço)')} className="grid size-11 place-items-center rounded-full bg-marca text-sobre-marca shadow-[var(--shadow-cartao)] transition-[background-color,transform] hover:bg-marca-hover active:scale-95 disabled:opacity-40" data-tocar="">
                <Icone nome={tocando ? 'pausa' : 'play'} tamanho={20} className={tocando ? '' : 'translate-x-0.5'} fill="currentColor" />
              </button>
              <button type="button" onClick={() => quadroAQuadro(1)} disabled={vazio} aria-label={t('Próximo quadro')} title={t('Próximo quadro (.)')} className={botaoPlayer}>
                <Icone nome="quadroSeguinte" tamanho={17} />
              </button>
              <button type="button" onClick={acoes.dividir} disabled={vazio} aria-label={t('Dividir no cursor')} title={t('Dividir no cursor (S)')} className={botaoPlayer}>
                <Icone nome="separar" tamanho={16} />
              </button>
            </div>
            <div className="flex items-center gap-0.5">
              <button type="button" onClick={() => setMudoPrevia((v) => !v)} aria-label={mudoPrevia ? t('Ativar o som da prévia') : t('Silenciar a prévia')} title={t('Som da prévia (M)')} className={botaoPlayer} data-mudo-previa={mudoPrevia ? 'sim' : 'nao'}>
                <Icone nome={mudoPrevia || !volumePrevia ? 'semAudio' : 'volume'} tamanho={16} />
              </button>
              <input type="range" min={0} max={100} value={mudoPrevia ? 0 : Math.round(volumePrevia * 100)} onChange={(e) => (setVolumePrevia(Number(e.target.value) / 100), setMudoPrevia(false))} aria-label={t('Volume da prévia')} className="w-16 accent-[var(--color-acento)] max-sm:hidden" />
              <select value={qualidade} onChange={(e) => setQualidade(e.target.value)} aria-label={t('Qualidade da prévia')} title={t('Qualidade da prévia (não muda o arquivo exportado)')} className="h-8 cursor-pointer rounded-md bg-transparent px-1 text-xs font-semibold text-suave hover:text-tinta focus:outline-none" data-qualidade-previa="">
                <option value="auto">{t('Prévia: auto')}</option>
                <option value="alta">{t('Prévia: alta')}</option>
                <option value="media">{t('Prévia: média')}</option>
                <option value="baixa">{t('Prévia: baixa')}</option>
              </select>
              <button type="button" onClick={acoes.salvarQuadro} disabled={vazio || Boolean(lendo)} aria-label={t('Salvar este quadro (PNG)')} title={t('Salvar este quadro como imagem (PNG)')} className={botaoPlayer}>
                <Icone nome="camera" tamanho={16} />
              </button>
              <div className="relative">
                <button type="button" onClick={() => setVerAtalhos((v) => !v)} aria-expanded={verAtalhos} aria-label={t('Atalhos do teclado')} title={t('Atalhos do teclado')} className={botaoPlayer} data-abrir-atalhos="">
                  <Icone nome="teclado" tamanho={16} />
                </button>
                {verAtalhos ? (
                  <div className="absolute right-0 bottom-full z-50 mb-2 w-80 rounded-xl border border-borda bg-superficie p-3 shadow-[var(--shadow-flutuante)]" data-atalhos="">
                    <p className="mb-2 text-xs font-bold text-tinta">{t('Atalhos do teclado')}</p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                      {ATALHOS.map(([k, o, traduzir]) => (
                        <div key={k} className="contents">
                          <dt className="font-semibold whitespace-nowrap text-tinta tabular-nums">{traduzir ? t(k) : k}</dt>
                          <dd className="text-suave">{t(o)}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-2 border-t border-borda pt-2 text-[0.6875rem] text-fraca">{t('Tudo é processado no seu aparelho: nada é enviado.')}</p>
                  </div>
                ) : null}
              </div>
              <button type="button" onClick={alternarTelaCheia} disabled={vazio} aria-label={t('Tela cheia')} title={t('Tela cheia (F)')} className={botaoPlayer}>
                <Icone nome="ampliar" tamanho={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Opções da ferramenta */}
        <ContextoTopicos.Provider value={ctxTopicos}>
          <aside className={`cartao flex min-h-0 flex-col overflow-hidden ${processando ? 'pointer-events-none opacity-50' : ''}`} aria-label={t('Opções da ferramenta')} data-painel-opcoes="" inert={processando ? true : undefined}>
            {painel()}
          </aside>
        </ContextoTopicos.Provider>
      </div>

      {/* Linha do tempo */}
      <section aria-label={t('Linha do tempo')} style={{ height: alturaLinha }} className={`cartao flex shrink-0 flex-col overflow-hidden ${processando ? 'pointer-events-none opacity-60' : ''}`}>
        <LinhaDoTempo
          ref={linha}
          p={p}
          fontes={fontes}
          selecao={selecao}
          aoSelecionar={selecionar}
          aoBuscar={buscar}
          aoMudarClipe={mudarClipe}
          aoMudarCamada={mudarCamada}
          aoMoverCamada={moverNaLinha}
          aoMudarTrilha={mudarTrilha}
          aoReordenar={acoes.reordenar}
          aoAdicionar={() => importar('clipe')}
          aoMenu={abrirMenu}
          aoDividir={acoes.dividir}
          aoRemover={acoes.remover}
          aoDuplicar={acoes.duplicar}
          aoPrevia={aoPrevia}
          aoPercorrer={aoPercorrer}
          aoSoltarMidia={({ fonte, trilha, t }) => usarFonte(fonte, { trilha }, Math.max(0, t))}
          agora={agora}
          ima={ima}
          aoIma={setIma}
        />
      </section>

      <MenuContexto menu={menu} aoFechar={fecharMenu} />
      <DialogoExportar aberto={exportando} aoFechar={() => setExportando(false)} p={p} fontes={fontes} nomePadrao={nomeArquivo} aoExportar={exportar} />

    </div>
  )
}

export { FORMATOS }
