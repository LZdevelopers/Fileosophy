import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BotaoAcao, useHistorico } from '../../componentes/editor/Comum'
import { BotaoSalvarSair } from '../../componentes/editor/SalvarSair'
import { DialogoBaixar, NomeEditavel, OpcoesCartoes } from '../../componentes/ferramenta/Baixar'
import { Resultados } from '../../componentes/ferramenta/Resultados'
import { Icone } from '../../componentes/Icone'
import { Aviso, Botao, Caixa, Entrada, Progresso, SeloCategoria } from '../../componentes/ui'
import { criarOcr, reconhecer } from '../../motores/ocr'
import { LIMITE_PDF, abrirLeitura, desenharPagina } from '../../motores/pdf'
import { medirTexto } from '../../motores/pdf/desenho'
import { AVISO_MISTO } from '../../motores/pdf/blocos'
import { carregarVariante, diagramar, FONTES } from '../../motores/pdf/fontes'
import { estiloEm, mudarTexto } from '../../motores/pdf/rico'
import { DICAS_COMPRESSAO } from '../../motores/pdf/otimizar'
import { useAlturaDaTela } from '../../nucleo/altura'
import { baixarBlob, semExtensao } from '../../nucleo/arquivos'
import { useEmEdicao } from '../../nucleo/edicao'
import { useProjeto, useProjetoSalvo } from '../../nucleo/projetos'
import { useRota } from '../../nucleo/roteador'
import { abrirPorCaminho } from '../catalogo'
import { useSalvo, useTarefaSalva } from '../../nucleo/salvo'
import { ContextoTopicos } from '../imagem/_editor/painel'
import { DialogoAssinatura } from './_assinatura'
import { gerarPdfs, girarRetangulo } from './_editor/exportar'
import { camposDe, desenhar, extrairImagem, paginaLimpa, reconhecerPagina, temRemocao, textoDe } from './_editor/leitura'
import { A4, FERRAMENTAS, GRUPOS, PADRAO_TEXTO, girarComPagina, migrar, mover, novaId, tamanhoDaPagina, vazio as projetoVazio } from './_editor/modelo'
import { Pagina } from './_editor/Pagina'
import {
  PainelAnotar,
  PainelAssinatura,
  PainelCarimbo,
  PainelDocumento,
  PainelFormas,
  PainelFormulario,
  PainelImagem,
  PainelItem,
  PainelOcr,
  PainelPaginas,
  PainelSelecionar,
  PainelTexto,
} from './_editor/paineis'
import { m, t, tagIdioma, tn } from '../../i18n/index.js'

/*
 * Editor de PDF. A página é desenhada pelo pdf.js (igual a um leitor de
 * PDF) e tudo o que se edita fica por cima, na mesma posição do arquivo:
 *
 *   ferramentas (esquerda)  Editar · Anotar · Documento
 *   miniaturas              ordem das páginas (arrastar), seleção
 *   páginas (meio)          zoom, largura/página inteira, busca, navegação
 *   painel (direita)        opções da ferramenta ou do item selecionado
 *
 * Editar um texto do PDF tira os trechos dele do conteúdo da página
 * (motores/pdf/conteudo.js) e põe no lugar um texto editável com uma fonte
 * de mesmas medidas — não é uma caixa branca por cima. O projeto inteiro
 * fica salvo no navegador, com desfazer.
 */

const PT = 96 / 72 // 100% = tamanho real numa tela de 96 dpi (como os leitores de PDF)
const ZOOMS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]
const limitar = (v, a, b) => Math.min(b, Math.max(a, v))
const normalizar = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const chavePagina = (pg) => `${pg.fonte}:${pg.indice}`

const NOMES = {
  texto: ['tipo', m('Texto')],
  imagem: ['imagem', m('Imagem')],
  retangulo: ['retangulo', m('Retângulo')],
  elipse: ['circulo', m('Círculo')],
  linha: ['linha', m('Linha')],
  seta: ['setaReta', m('Seta')],
  caneta: ['caneta', m('Desenho')],
  marcacao: ['marcaTexto', m('Marcação')],
  comentario: ['balao', m('Comentário')],
  carimbo: ['carimbo', m('Carimbo')],
}
function nomeDe(el) {
  const [icone, r] = NOMES[el.tipo] ?? ['formas', m('Item')]
  if (['texto', 'carimbo', 'comentario'].includes(el.tipo)) return { icone, rotulo: t('{tipo}: {texto}', { tipo: t(r), texto: (el.texto || '').replace(/\s+/g, ' ').slice(0, 32) || t('(vazio)') }) }
  return { icone, rotulo: el.origem ? t('{tipo} do PDF', { tipo: t(r) }) : t(r) }
}

/** "nome-editado" (o sufixo muda com a língua; nomes salvos em outra língua também perdem o dela). */
const semSufixoEditado = (nome) => {
  const sufixo = t('{nome}-editado', { nome: '' })
  return nome?.endsWith(sufixo) ? nome.slice(0, -sufixo.length) : nome?.replace(/-editado$/, '')
}

/** Texto das palavras do OCR em linhas (de cima para baixo). */
function textoDoOcr(palavras) {
  const ordem = [...palavras].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2) || a.x - b.x)
  const linhas = []
  for (const w of ordem) {
    const l = linhas.find((x) => Math.abs(x.meio - (w.y + w.h / 2)) < w.h * 0.6)
    if (l) l.palavras.push(w)
    else linhas.push({ meio: w.y + w.h / 2, palavras: [w] })
  }
  return linhas
    .sort((a, b) => a.meio - b.meio)
    .map((l) => l.palavras.sort((a, b) => a.x - b.x).map((w) => w.t).join(' '))
    .join('\n')
}

/** Imagem espelhada (a imagem do PDF volta à orientação dela: o espelho fica no elemento). */
async function espelharUrl(url, h, v) {
  const img = new Image()
  img.src = url
  await img.decode()
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const ctx = c.getContext('2d')
  ctx.translate(h ? c.width : 0, v ? c.height : 0)
  ctx.scale(h ? -1 : 1, v ? -1 : 1)
  ctx.drawImage(img, 0, 0)
  return c.toDataURL('image/png')
}

/** Imagem escolhida → dataURL leve (até 2000 px), JPEG se veio JPEG (o PDF fica menor). */
async function lerImagem(arquivo) {
  const bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(bmp.width * k))
  c.height = Math.max(1, Math.round(bmp.height * k))
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  const jpeg = /jpe?g/i.test(arquivo.type)
  return { url: jpeg ? c.toDataURL('image/jpeg', 0.92) : c.toDataURL('image/png'), w: c.width, h: c.height }
}

/* ─── Tamanho dos textos e carimbos (sempre o do texto diagramado) ────── */

const chaveMedida = (el) => JSON.stringify([el.texto, el.trechos ?? null, el.fonte, el.negrito, el.italico, el.tamanho, el.entrelinha, el.espacamento, el.alinhamento, el.autoLargura, el.margem, el.espessura, el.autoLargura || el.tipo === 'carimbo' ? null : el.w])
async function medidaDe(el) {
  if (el.tipo === 'carimbo') {
    const pad = el.margem ?? 6
    const esp = el.espessura ?? 3
    const { d } = await medirTexto({ ...el, fonte: el.fonte ?? 'arimo', negrito: true, italico: false, autoLargura: true, margem: 0, entrelinha: 1.15, alinhamento: 'centro' })
    return { w: d.largura + 2 * pad + 2 * esp, h: d.altura + 2 * pad + esp }
  }
  const { w, h } = await medirTexto(el)
  return { w, h }
}
/** Posição nova quando o tamanho muda: o lado "preso" depende do alinhamento. */
function ancorar(el, w, h) {
  if (el.tipo === 'carimbo') return { x: el.x + (el.w - w) / 2, y: el.y + (el.h - h) / 2, w, h }
  if (!el.autoLargura) return { h }
  const x = el.alinhamento === 'direita' ? el.x + el.w - w : el.alinhamento === 'centro' ? el.x + (el.w - w) / 2 : el.x
  return { x, w, h }
}

/* ─── Miniatura ─────────────────────────────────────────────────────────── */

const cacheMiniaturas = new Map()
function Miniatura({ leitura, fonte, pg }) {
  const [url, setUrl] = useState(null)
  const caixa = useRef(null)
  const chaveRem = JSON.stringify(pg.removidos ?? null)
  useEffect(() => {
    if (pg.branca || !leitura?.doc) return undefined
    const chave = `${pg.fonte}:${pg.indice}:${pg.giro}:${chaveRem}`
    let vivo = true
    const gerar = () => {
      if (!cacheMiniaturas.has(chave)) {
        const t = leitura.tamanhos[pg.indice]
        const c = document.createElement('canvas')
        const escala = (150 * (devicePixelRatio || 1)) / Math.max(t.w, t.h)
        const doc = temRemocao(pg) ? paginaLimpa(pg.fonte, fonte.arquivo, pg.indice, pg.removidos) : Promise.resolve(leitura.doc)
        cacheMiniaturas.set(
          chave,
          doc
            .then((d) => desenhar(d, temRemocao(pg) ? 1 : pg.indice + 1, pg.giro, escala, c))
            .then(() => c.toDataURL('image/jpeg', 0.75))
            .catch(() => null),
        )
      }
      cacheMiniaturas.get(chave).then((u) => vivo && setUrl(u))
    }
    if (cacheMiniaturas.has(chave)) {
      gerar()
      return () => {
        vivo = false
      }
    }
    const obs = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        obs.disconnect()
        gerar()
      },
      { rootMargin: '300px' },
    )
    obs.observe(caixa.current)
    return () => {
      vivo = false
      obs.disconnect()
    }
  }, [leitura, fonte, pg.fonte, pg.indice, pg.giro, pg.branca, chaveRem]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={caixa} className="grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-md border border-borda bg-white">
      {pg.branca ? <span className="text-[0.625rem] text-neutral-400">{t('em branco')}</span> : url ? <img src={url} alt="" draggable={false} className="max-h-full max-w-full object-contain" /> : <span className="esqueleto size-full" />}
    </div>
  )
}

/* ─── Editor ────────────────────────────────────────────────────────────── */

export default function EditorPdf() {
  const raiz = useRef(null)
  const altura = useAlturaDaTela(raiz)
  const [pBruto, setP, pPronto] = useSalvo('projeto', projetoVazio())
  const p = useMemo(() => migrar(pBruto), [pBruto])
  const projeto = useProjeto()
  /** Muda o projeto (sempre já no formato novo). */
  const mudar = useCallback((d) => setP((x0) => {
    const x = migrar(x0)
    return { ...x, ...(typeof d === 'function' ? d(x) : d) }
  }), [setP])
  useEffect(() => {
    if (pPronto && pBruto && pBruto.versao !== 2) setP(migrar(pBruto))
  }, [pPronto, pBruto, setP])
  const vazio = p.fontes.length === 0 && p.paginas.length === 0
  useEmEdicao(!vazio)
  const historico = useHistorico(p, setP, pPronto)
  const tarefa = useTarefaSalva()

  const [leituras, setLeituras] = useState({}) // id da fonte → { doc, tamanhos, rotacoes } | { erro }
  const abertos = useRef({})
  const [selecao, setSelecao] = useState(() => new Set())
  const [selecionado, setSelecionado] = useState(null)
  const [editando, setEditando] = useState(null)
  // Trecho selecionado no texto que está sendo editado: o painel muda só ele.
  const [faixa, setFaixa] = useState(null) // { id, inicio, fim }
  // Atalho (/pdf/unir, /pdf/numerar…): abre já na ferramenta e no tópico certos.
  const { caminho } = useRota()
  const [atalho] = useState(() => abrirPorCaminho(caminho))
  const [topicoDoAtalho, setTopicoDoAtalho] = useState(atalho?.topico ?? null)
  const [ferramenta, setFerramenta] = useState(atalho?.ferramenta ?? 'selecionar')
  const [estiloTexto, setEstiloTexto] = useSalvo('estiloTexto', PADRAO_TEXTO)
  const [estiloForma, setEstiloForma] = useSalvo('estiloForma', { forma: 'retangulo', cor: '#c8242b', espessura: 2, tracejado: false, preenchimento: null })
  const [estiloAnotar, setEstiloAnotar] = useSalvo('estiloAnotar', { modo: 'destaque', corMarca: '#ffe600', cores: { destaque: '#ffe600', sublinhado: '#1d5bd8', tachado: '#c8242b', marca: '#ffe600' }, cor: '#c8242b', espessura: 2, larguraMarca: 12, autor: '' })
  const [estiloCarimbo, setEstiloCarimbo] = useSalvo('estiloCarimbo', { texto: t('APROVADO'), cor: '#15803d', data: false })
  const [topicosSalvos, setTopicosSalvos] = useSalvo('topicos', {})
  const [assinatura, setAssinatura] = useSalvo('assinatura', null) // { url, w, h }
  const [idiomaOcr, setIdiomaOcr] = useSalvo('idiomaOcr', 'por')
  const [verMiniaturas, setVerMiniaturas] = useSalvo('miniaturas', true)
  const [zoom, setZoom] = useState('largura') // 'largura' | 'pagina' | número (1 = 100%)
  const [paginaAtual, setPaginaAtual] = useState(0)
  const [dialogo, setDialogo] = useState(null)
  const [baixando, setBaixando] = useState(null)
  const [arrastando, setArrastando] = useState(null)
  const [soltando, setSoltando] = useState(false)
  const [erro, setErro] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [ocupado, setOcupado] = useState(null)
  const [tamanhoArea, setTamanhoArea] = useState({ w: 800, h: 600 })
  const [busca, setBusca] = useState({ termo: '', atual: 0 })
  const [achados, setAchados] = useState([])
  const [ocrTarefa, setOcrTarefa] = useState(null)
  const [temTexto, setTemTexto] = useState({}) // `${fonte}:${indice}` → a página tem texto?
  const [mostrarIncertas, setMostrarIncertas] = useState(true)
  const [totalCampos, setTotalCampos] = useState(null)
  const area = useRef(null)
  const paginasEl = useRef({})
  const entradaPdf = useRef(null)
  const modoPdf = useRef(null) // { depoisDe } | { substituir } ao escolher um PDF
  const entradaImagem = useRef(null)
  const pendente = useRef(null) // onde pôr a imagem/assinatura escolhida
  const campoBusca = useRef(null)
  const inicioMudanca = useRef(null) // { id, el } no começo de um arrasto

  // Aviso que some sozinho.
  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(null), 6000)
    return () => clearTimeout(t)
  }, [aviso])

  /* ─── Abrir os PDFs ─────────────────────────────────────────────────── */

  const abrir = useCallback((fonte) => {
    if (abertos.current[fonte.id]) return abertos.current[fonte.id]
    abertos.current[fonte.id] = abrirLeitura(fonte.arquivo).then(async (doc) => {
      const tamanhos = []
      const rotacoes = []
      for (let n = 1; n <= doc.numPages; n += 1) {
        const pg = await doc.getPage(n)
        const v = pg.getViewport({ scale: 1 })
        tamanhos.push({ w: v.width, h: v.height })
        rotacoes.push(pg.rotate % 360)
      }
      const leitura = { doc, tamanhos, rotacoes }
      setLeituras((l) => ({ ...l, [fonte.id]: leitura }))
      return leitura
    })
    abertos.current[fonte.id].catch((e) => setLeituras((l) => ({ ...l, [fonte.id]: { erro: e?.mensagem ?? t('Não foi possível abrir este PDF.') } })))
    return abertos.current[fonte.id]
  }, [])
  useEffect(() => {
    p.fontes.forEach((f) => abrir(f).catch(() => {}))
  }, [p.fontes, abrir])
  useEffect(() => () => Object.values(abertos.current).forEach((x) => x.then((l) => l.doc.destroy()).catch(() => {})), [])

  const adicionarArquivos = async (lista, { depoisDe = null, substituir = null } = {}) => {
    const pdfs = [...(lista ?? [])].filter((a) => /\.pdf$/i.test(a.name) || a.type === 'application/pdf')
    if (!pdfs.length) return
    if (pdfs.some((a) => a.size > LIMITE_PDF)) return setErro(t('Algum PDF passa do limite de 300 MB.'))
    setErro(null)
    const fontes = []
    const novas = []
    for (const arquivo of pdfs) {
      const fonte = { id: novaId('f'), arquivo }
      try {
        const leitura = await abrir(fonte)
        fontes.push(fonte)
        novas.push(...leitura.tamanhos.map((_, indice) => ({ id: novaId('p'), fonte: fonte.id, indice, giro: 0 })))
      } catch (e) {
        setErro(e?.mensagem ?? t('Não foi possível abrir {nome}.', { nome: arquivo.name }))
      }
    }
    if (!novas.length) return
    mudar((x) => {
      let paginas = [...x.paginas]
      let elementos = x.elementos
      let pos = paginas.length
      if (substituir?.size) {
        pos = Math.max(0, paginas.findIndex((pg) => substituir.has(pg.id)))
        paginas = paginas.filter((pg) => !substituir.has(pg.id))
        elementos = elementos.filter((e) => !substituir.has(e.pagina))
      } else if (depoisDe?.size) {
        const ultima = paginas.findLastIndex((pg) => depoisDe.has(pg.id))
        if (ultima >= 0) pos = ultima + 1
      }
      paginas.splice(pos, 0, ...novas)
      return { fontes: [...x.fontes, ...fontes], paginas, elementos, nome: x.nome ?? t('{nome}-editado', { nome: semExtensao(pdfs[0].name) }) }
    })
    if (substituir?.size) {
      setSelecao(new Set())
      setSelecionado(null)
    }
  }
  const escolherPdf = (modo = null) => {
    modoPdf.current = modo
    entradaPdf.current?.click()
  }

  /* ─── "Meus projetos": nome e prévia (a primeira página, já girada) ─── */

  const primeira = p.paginas[0]
  useProjetoSalvo({
    pronto: pPronto && (vazio || !primeira || primeira.branca || Boolean(leituras[primeira.fonte])),
    vazio,
    versao: p,
    nome: semSufixoEditado(p.nome),
    gerar: async () => {
      if (!primeira) return null
      let pagina
      if (primeira.branca) {
        pagina = document.createElement('canvas')
        const [w, h] = primeira.tamanho
        const k = 480 / Math.max(w, h)
        pagina.width = Math.round(w * k)
        pagina.height = Math.round(h * k)
        const c = pagina.getContext('2d')
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, pagina.width, pagina.height)
      } else {
        const l = leituras[primeira.fonte]
        const t = l?.tamanhos?.[primeira.indice]
        if (!l?.doc || !t) return null
        pagina = await desenharPagina(l.doc, primeira.indice + 1, 480 / Math.max(t.w, t.h))
      }
      if (!primeira.giro) return pagina
      const de = primeira.giro % 180 !== 0
      const g = document.createElement('canvas')
      g.width = de ? pagina.height : pagina.width
      g.height = de ? pagina.width : pagina.height
      const c = g.getContext('2d')
      c.translate(g.width / 2, g.height / 2)
      c.rotate((primeira.giro * Math.PI) / 180)
      c.drawImage(pagina, -pagina.width / 2, -pagina.height / 2)
      return g
    },
  })

  /* ─── Zoom e rolagem ────────────────────────────────────────────────── */

  useEffect(() => {
    if (!area.current) return undefined
    const obs = new ResizeObserver(([e]) => setTamanhoArea({ w: e.contentRect.width, h: e.contentRect.height }))
    obs.observe(area.current)
    return () => obs.disconnect()
  }, [vazio])

  const total = p.paginas.length
  const atual = Math.min(paginaAtual, Math.max(0, total - 1))
  const pgAtual = p.paginas[atual]
  const vAtual = pgAtual ? tamanhoDaPagina(pgAtual, leituras) : null
  const maxLargura = Math.max(...p.paginas.map((pg) => tamanhoDaPagina(pg, leituras)?.w ?? 0), 1)
  const escala =
    zoom === 'largura'
      ? limitar((tamanhoArea.w - 40) / maxLargura, 0.2, 6)
      : zoom === 'pagina'
        ? vAtual
          ? limitar(Math.min((tamanhoArea.w - 40) / vAtual.w, (tamanhoArea.h - 40) / vAtual.h), 0.15, 6)
          : 1
        : zoom * PT
  const zoomPct = Math.round((escala / PT) * 100)
  const zoomEm = (f) => setZoom(limitar(Math.round(((escala / PT) * f) * 100) / 100, 0.25, 4))

  // Zoom mantém o lugar que se está lendo.
  const escalaAntes = useRef(escala)
  useLayoutEffect(() => {
    const a = area.current
    const antes = escalaAntes.current
    escalaAntes.current = escala
    if (!a || !antes || antes === escala) return
    const k = escala / antes
    a.scrollTop = (a.scrollTop + a.clientHeight / 3) * k - a.clientHeight / 3
    a.scrollLeft = (a.scrollLeft + a.clientWidth / 2) * k - a.clientWidth / 2
  }, [escala])

  // Ctrl + roda do mouse = zoom.
  const zoomRef = useRef(zoomEm)
  zoomRef.current = zoomEm
  useEffect(() => {
    const a = area.current
    if (!a) return undefined
    const f = (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      zoomRef.current(e.deltaY < 0 ? 1.1 : 1 / 1.1)
    }
    a.addEventListener('wheel', f, { passive: false })
    return () => a.removeEventListener('wheel', f)
  }, [vazio])

  const aoRolar = () => {
    const a = area.current
    if (!a) return
    const linha = a.getBoundingClientRect().top + a.clientHeight * 0.35
    let idx = 0
    p.paginas.forEach((pg, i) => {
      const el = paginasEl.current[pg.id]
      if (el && el.getBoundingClientRect().top <= linha) idx = i
    })
    if (idx !== paginaAtual) setPaginaAtual(idx)
  }
  const irPara = (i, comportamento = 'smooth', deslocar = 0) => {
    const pg = p.paginas[i]
    const el = pg && paginasEl.current[pg.id]
    if (!el || !area.current) return
    area.current.scrollTo({ top: el.offsetTop - 16 + deslocar, behavior: comportamento })
    setPaginaAtual(i)
  }

  /* ─── Páginas ───────────────────────────────────────────────────────── */

  const alternarSelecao = (id, multipla) =>
    setSelecao((s) => {
      const n = new Set(multipla ? s : [])
      if (multipla && s.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const girar = (ids, delta) =>
    mudar((x) => {
      const elementos = x.elementos.map((el) => {
        const pg = x.paginas.find((q) => q.id === el.pagina)
        if (!pg || !ids.has(pg.id)) return el
        const v = tamanhoDaPagina(pg, leituras)
        return v ? girarComPagina(el, delta, v) : el
      })
      return { paginas: x.paginas.map((pg) => (ids.has(pg.id) ? { ...pg, giro: (pg.giro + delta + 360) % 360 } : pg)), elementos }
    })
  const excluir = (ids) => {
    if (!ids.size) return
    if (ids.size >= total) return setAviso(t('Não dá para excluir todas as páginas: o PDF precisa de pelo menos uma.'))
    mudar((x) => ({ paginas: x.paginas.filter((pg) => !ids.has(pg.id)), elementos: x.elementos.filter((el) => !ids.has(el.pagina)) }))
    setSelecao(new Set())
    setSelecionado(null)
  }
  const duplicar = (ids) =>
    mudar((x) => {
      const paginas = []
      const elementos = [...x.elementos]
      for (const pg of x.paginas) {
        paginas.push(pg)
        if (ids.has(pg.id)) {
          const copia = { ...pg, id: novaId('p') }
          paginas.push(copia)
          x.elementos.filter((el) => el.pagina === pg.id).forEach((el) => elementos.push({ ...el, id: novaId('e'), pagina: copia.id }))
        }
      }
      return { paginas, elementos }
    })
  const moverPagina = (de, para) =>
    mudar((x) => {
      if (para < 0 || para >= x.paginas.length || de === para) return {}
      const c = [...x.paginas]
      const [pg] = c.splice(de, 1)
      c.splice(para, 0, pg)
      return { paginas: c }
    })
  const paginaEmBranco = () =>
    mudar((x) => {
      const ultima = x.paginas.findLastIndex((pg) => selecao.has(pg.id))
      const pos = ultima >= 0 ? ultima + 1 : x.paginas.length
      const ref = x.paginas[Math.max(0, pos - 1)]
      const v = ref ? tamanhoDaPagina({ ...ref, giro: 0 }, leituras) : null
      const c = [...x.paginas]
      c.splice(pos, 0, { id: novaId('p'), branca: true, tamanho: v ? [v.w, v.h] : A4, giro: 0 })
      return { paginas: c, nome: x.nome ?? t('documento') }
    })
  const acoesPaginas = {
    girar: (d) => girar(selecao, d),
    duplicar: () => duplicar(selecao),
    excluir: () => excluir(selecao),
    extrair: () => abrirBaixar({ paginas: 'selecionadas' }),
    substituir: () => escolherPdf({ substituir: new Set(selecao) }),
    inserirPdf: () => escolherPdf({ depoisDe: new Set(selecao) }),
    branca: paginaEmBranco,
  }

  /* ─── Elementos ─────────────────────────────────────────────────────── */

  const sel = p.elementos.find((e) => e.id === selecionado) ?? null
  const mudarElementos = (fn) => mudar((x) => ({ elementos: fn(x.elementos) }))
  const atualizar = (id, d) => mudarElementos((els) => els.map((e) => (e.id === id ? { ...e, ...(typeof d === 'function' ? d(e) : d) } : e)))
  const adicionar = (el, { editar = false } = {}) => {
    mudarElementos((els) => [...els, el])
    setSelecionado(el.id)
    if (editar) setEditando(el.id)
  }
  const tirarDeRemovidos = (x, el) => {
    const o = el.origem
    if (!o) return x.paginas
    return x.paginas.map((pg) => {
      if (pg.id !== el.pagina || !pg.removidos) return pg
      const textos = (pg.removidos.textos ?? []).filter((t) => !(o.trechos ?? []).includes(t))
      const imagens = (pg.removidos.imagens ?? []).filter((t) => t !== o.imagem)
      const tracos = (pg.removidos.tracos ?? []).filter((t) => !(o.tracos ?? []).includes(t))
      const { removidos, ...resto } = pg // eslint-disable-line no-unused-vars
      return textos.length || imagens.length || tracos.length ? { ...resto, removidos: { textos, imagens, tracos } } : resto
    })
  }
  const remover = (id) => {
    mudarElementos((els) => els.filter((e) => e.id !== id))
    if (selecionado === id) setSelecionado(null)
    if (editando === id) setEditando(null)
  }
  const acoesItem = sel
    ? {
        frente: () => mudarElementos((els) => [...els.filter((e) => e.id !== sel.id), sel]),
        tras: () => mudarElementos((els) => [sel, ...els.filter((e) => e.id !== sel.id)]),
        duplicar: () => {
          const copia = { ...sel, id: novaId('e'), origem: sel.origem?.nome ? { nome: sel.origem.nome } : undefined, ...mover(sel, 12, 12) }
          adicionar(copia)
        },
        excluir: () => remover(sel.id),
        trocarImagem: () => {
          pendente.current = { trocar: sel.id }
          entradaImagem.current?.click()
        },
        recortar: (k, v) =>
          atualizar(sel.id, (el) => {
            const c0 = { e: 0, d: 0, t: 0, b: 0, ...(el.corte ?? {}) }
            const c = { ...c0, [k]: v }
            if (c.e + c.d > 0.9 || c.t + c.b > 0.9) return {}
            const fw = el.w / Math.max(0.05, 1 - c0.e - c0.d)
            const fh = el.h / Math.max(0.05, 1 - c0.t - c0.b)
            return { corte: c, w: fw * (1 - c.e - c.d), h: fh * (1 - c.t - c.b), x: el.x + (c.e - c0.e) * fw, y: el.y + (c.t - c0.t) * fh }
          }),
        restaurar: () => {
          mudar((x) => ({ paginas: tirarDeRemovidos(x, sel), elementos: x.elementos.filter((e) => e.id !== sel.id) }))
          setSelecionado(null)
          setEditando(null)
        },
      }
    : null

  // Textos e carimbos: a caixa sempre do tamanho do texto diagramado (igual à prévia e ao PDF).
  useEffect(() => {
    let vivo = true
    const alvos = p.elementos.filter((e) => e.tipo === 'texto' || e.tipo === 'carimbo')
    if (!alvos.length) return undefined
    ;(async () => {
      const mudancas = {}
      for (const el of alvos) {
        const m = await medidaDe(el)
        if (Math.abs(m.w - (el.w ?? 0)) > 0.05 || Math.abs(m.h - (el.h ?? 0)) > 0.05) mudancas[el.id] = { chave: chaveMedida(el), ...m }
      }
      if (!vivo || !Object.keys(mudancas).length) return
      setP((x0) => {
        const x = migrar(x0)
        return { ...x, elementos: x.elementos.map((e) => (mudancas[e.id] && chaveMedida(e) === mudancas[e.id].chave ? { ...e, ...ancorar(e, mudancas[e.id].w, mudancas[e.id].h) } : e)) }
      })
    })().catch(() => {})
    return () => {
      vivo = false
    }
  }, [p.elementos, setP])

  /* Editar o texto do PDF: tira os trechos do conteúdo e põe um texto igual, editável. */
  const aoBloco = async (pg, b) => {
    try {
      setOcupado(t('Preparando o texto'))
      const fonte = p.fontes.find((f) => f.id === pg.fonte)
      // A página sem o texto original já começa a ser montada (troca mais rápida na tela).
      const proximos = { textos: [...new Set([...(pg.removidos?.textos ?? []), ...b.trechos])], imagens: pg.removidos?.imagens ?? [], tracos: [...new Set([...(pg.removidos?.tracos ?? []), ...(b.tracos ?? [])])] }
      const limpa = paginaLimpa(pg.fonte, fonte.arquivo, pg.indice, proximos).catch(() => null)
      const v = await carregarVariante(b.fonte, b.negrito, b.italico, b.texto)
      await limpa
      const multi = b.linhas.length > 1
      const entrelinha = multi && b.passo ? b.passo / b.tamanho : 1.2
      const d = diagramar(v, { texto: b.texto, tamanho: b.tamanho, largura: null, alinhamento: 'esquerda', entrelinha, espacamento: 0 })
      const el = {
        ...PADRAO_TEXTO,
        id: novaId('e'),
        pagina: pg.id,
        tipo: 'texto',
        texto: b.texto,
        fonte: b.fonte,
        negrito: Boolean(b.negrito),
        italico: Boolean(b.italico),
        tamanho: Math.round(b.tamanho * 100) / 100,
        cor: b.cor ?? '#000000',
        alinhamento: multi ? b.alinhamento : b.alinhamento === 'justificado' ? 'esquerda' : b.alinhamento,
        entrelinha,
        x: b.x0,
        y: b.linhas[0].base - d.primeiraBase,
        w: multi ? b.x1 - b.x0 + 1 : d.largura,
        h: d.altura,
        autoLargura: !multi,
        sublinhado: Boolean(b.sublinhado),
        tachado: Boolean(b.tachado),
        origem: { trechos: b.trechos, tracos: b.tracos ?? [], fonteOriginal: b.fonteOriginal, exata: b.fonteExata },
      }
      mudar((x) => ({
        paginas: x.paginas.map((q) =>
          q.id === pg.id
            ? { ...q, removidos: { textos: [...new Set([...(q.removidos?.textos ?? []), ...b.trechos])], imagens: q.removidos?.imagens ?? [], tracos: [...new Set([...(q.removidos?.tracos ?? []), ...(b.tracos ?? [])])] } }
            : q,
        ),
        elementos: [...x.elementos, el],
      }))
      setSelecionado(el.id)
      setEditando(el.id)
      if (b.misto) setAviso(t(AVISO_MISTO))
    } catch {
      setAviso(t('Não foi possível preparar este texto para edição.'))
    } finally {
      setOcupado(null)
    }
  }

  /* Mexer numa imagem do PDF: vira um item (a mesma imagem do arquivo, sem recomprimir). */
  const aoImagemDaPagina = async (pg, im) => {
    try {
      setOcupado(t('Preparando a imagem'))
      const fonte = p.fontes.find((f) => f.id === pg.fonte)
      let url = await extrairImagem(fonte.arquivo, pg.indice, im)
      if (im.espelhoH || im.espelhoV) url = await espelharUrl(url, im.espelhoH, im.espelhoV)
      const el = { id: novaId('e'), pagina: pg.id, tipo: 'imagem', url, x: im.x, y: im.y, w: im.w, h: im.h, espelhoH: im.espelhoH, espelhoV: im.espelhoV, rot: 0, opacidade: 100, origem: { imagem: im.id, nome: im.nome ?? null } }
      mudar((x) => ({
        paginas: x.paginas.map((q) => (q.id === pg.id ? { ...q, removidos: { textos: q.removidos?.textos ?? [], imagens: [...new Set([...(q.removidos?.imagens ?? []), im.id])], tracos: q.removidos?.tracos ?? [] } } : q)),
        elementos: [...x.elementos, el],
      }))
      setSelecionado(el.id)
      if (im.recortada) setAviso(t('Esta imagem tinha um recorte no PDF: aqui ela aparece inteira. Use Recortar no painel para cortar de novo.'))
    } catch {
      setAviso(t('Não foi possível separar esta imagem da página.'))
    } finally {
      setOcupado(null)
    }
  }

  const inserirImagem = (pagina, x, y, { url, w: w0, h: h0 }, larguraMax = 220) => {
    const w = Math.min(larguraMax, w0)
    const h = (w * h0) / w0
    adicionar({ id: novaId('e'), tipo: 'imagem', pagina, x: x - w / 2, y: y - h / 2, w, h, url, rot: 0, opacidade: 100 })
  }

  const estiloAnotarDesenho = estiloAnotar.modo === 'marca' ? { cor: estiloAnotar.corMarca, espessura: estiloAnotar.larguraMarca, corMarca: estiloAnotar.corMarca } : { cor: estiloAnotar.cor, espessura: estiloAnotar.espessura, corMarca: estiloAnotar.corMarca }

  const aoClicar = (pagina, x, y) => {
    if (ferramenta === 'texto') {
      if (selecionado) return setSelecionado(null)
      const el = { ...PADRAO_TEXTO, ...estiloTexto, id: novaId('e'), pagina, tipo: 'texto', texto: '', x, y: y - estiloTexto.tamanho * 0.6, w: 1, h: estiloTexto.tamanho * (estiloTexto.entrelinha || 1.2), autoLargura: true, rot: 0, opacidade: 100 }
      return adicionar(el, { editar: true })
    }
    if (ferramenta === 'imagem') {
      pendente.current = { pagina, x, y }
      return entradaImagem.current?.click()
    }
    if (ferramenta === 'assinatura') {
      if (assinatura) return inserirImagem(pagina, x, y, assinatura, 160)
      pendente.current = { pagina, x, y }
      return setDialogo('assinatura')
    }
    if (ferramenta === 'carimbo') {
      const texto = `${estiloCarimbo.texto || t('CARIMBO')}${estiloCarimbo.data ? `\n${new Date().toLocaleDateString(tagIdioma())}` : ''}`
      const tamanho = 18
      const w = Math.max(...texto.split('\n').map((l) => l.length)) * tamanho * 0.72 + 24
      const h = texto.split('\n').length * tamanho * 1.15 + 15
      return adicionar({ id: novaId('e'), pagina, tipo: 'carimbo', texto, cor: estiloCarimbo.cor, tamanho, espessura: 3, margem: 6, x: x - w / 2, y: y - h / 2, w, h, rot: 0, opacidade: 90 })
    }
    if (ferramenta === 'anotar' && estiloAnotar.modo === 'comentario') return adicionar({ id: novaId('e'), pagina, tipo: 'comentario', texto: '', autor: estiloAnotar.autor ?? '', cor: '#f5c400', x: x - 10, y: y - 10 })
    if (ferramenta === 'anotar' && estiloAnotar.modo === 'nota') {
      return adicionar({ ...PADRAO_TEXTO, id: novaId('e'), pagina, tipo: 'texto', texto: '', tamanho: 12, cor: '#3d3200', fundo: '#fff3a3', margem: 6, autoLargura: false, x, y, w: 160, h: 26, rot: 0, opacidade: 100 }, { editar: true })
    }
    setSelecionado(null)
    return undefined
  }

  const aoArrastar = (pagina, d) => {
    const id = novaId('e')
    if (d.tipo === 'forma') {
      const forma = estiloForma.forma
      const base = { id, pagina, cor: estiloForma.cor, espessura: estiloForma.espessura, tracejado: Boolean(estiloForma.tracejado), opacidade: 100 }
      if (forma === 'linha' || forma === 'seta') {
        const [x2, y2] = d.clique ? [d.x1, (d.y0 + d.y1) / 2] : [d.x1, d.y1]
        const y1 = d.clique ? (d.y0 + d.y1) / 2 : d.y0
        if (!d.clique && Math.hypot(x2 - d.x0, y2 - y1) < 3) return
        return adicionar({ ...base, tipo: forma, x1: d.x0, y1, x2, y2 })
      }
      let w = Math.abs(d.x1 - d.x0)
      let h = Math.abs(d.y1 - d.y0)
      if (d.shift) w = h = Math.max(w, h)
      if (w < 3 || h < 3) return
      const x = d.x1 < d.x0 ? d.x0 - w : d.x0
      const y = d.y1 < d.y0 ? d.y0 - h : d.y0
      return adicionar({ ...base, tipo: forma, x, y, w, h, rot: 0, preenchimento: estiloForma.preenchimento ?? null, raio: 0 })
    }
    if (d.tipo === 'caneta') {
      if (!d.pontos?.length) return
      const marca = estiloAnotar.modo === 'marca'
      return adicionar({ id, pagina, tipo: 'caneta', modo: marca ? 'marca' : 'caneta', pontos: d.pontos, cor: marca ? estiloAnotar.corMarca : estiloAnotar.cor, espessura: marca ? estiloAnotar.larguraMarca : estiloAnotar.espessura })
    }
    if (d.tipo === 'marcacao' && d.retangulos?.length) return adicionar({ id, pagina, tipo: 'marcacao', estilo: d.estilo, retangulos: d.retangulos, cor: estiloAnotar.corMarca })
    return undefined
  }

  const aoComecarMudanca = (id) => {
    const el = p.elementos.find((e) => e.id === id)
    inicioMudanca.current = el ? { id, el } : null
  }
  const aoMoverElemento = (id, dx, dy) => {
    const ini = inicioMudanca.current?.id === id ? inicioMudanca.current.el : null
    if (!ini) return
    atualizar(id, mover(ini, dx, dy))
  }
  const aoMudarElemento = (id, patch) => {
    atualizar(id, (el) => {
      if (el.tipo === 'carimbo' && patch.w != null && el.w) {
        // Carimbo: mudar o tamanho da caixa muda o tamanho da letra.
        const ini = inicioMudanca.current?.id === id ? inicioMudanca.current.el : el
        return { ...patch, tamanho: limitar((ini.tamanho * patch.w) / ini.w, 4, 200) }
      }
      return patch
    })
  }
  const faixaDe = (el) => (editando === el.id && faixa?.id === el.id && faixa.fim > faixa.inicio ? faixa : null)
  /** Mudança no texto selecionado: com um trecho marcado, os estilos valem só para ele. */
  const mudarTextoSel = (el, d) => (el.tipo === 'texto' ? mudarTexto(el, d, faixaDe(el)) : d)
  const edicaoTexto = {
    aoSelecao: (f) => setFaixa({ id: editando, ...f }),
    aoAtalho: (chave) =>
      atualizar(editando, (el) => {
        const f = faixaDe(el)
        const atual = f ? estiloEm(el, f.inicio, f.fim) : el
        return mudarTexto(el, { [chave]: !atual[chave] }, f)
      }),
    aoDesfazer: () => historico.desfazer(),
    aoRefazer: () => historico.refazer(),
  }
  useEffect(() => {
    if (!editando) setFaixa(null)
  }, [editando])
  const aoSairTexto = () => {
    const el = p.elementos.find((e) => e.id === editando)
    setEditando(null)
    // Texto vazio: o item sai (se era um texto do PDF, ele fica apagado do arquivo).
    if (el && !el.texto.trim()) remover(el.id)
  }
  const aoMudarCampo = (fonteId, campo, valor) => mudar((x) => ({ formulario: { ...x.formulario, [fonteId]: { ...(x.formulario?.[fonteId] ?? {}), [campo.id]: valor } } }))

  const escolher = (id) => {
    setEditando(null)
    setSelecionado(null)
    setFerramenta(id)
    if (id === 'assinatura' && !assinatura) setDialogo('assinatura')
  }
  // Veio pela página "Assinar PDF": assim que o PDF abre, já pede a assinatura (se ainda não tem uma).
  const pediuAssinatura = useRef(false)
  useEffect(() => {
    if (atalho?.ferramenta !== 'assinatura' || ferramenta !== 'assinatura' || vazio || assinatura || pediuAssinatura.current) return
    pediuAssinatura.current = true
    setDialogo('assinatura')
  }, [atalho, ferramenta, vazio, assinatura])

  /* ─── Busca ─────────────────────────────────────────────────────────── */

  useEffect(() => {
    const termo = normalizar(busca.termo.trim())
    if (termo.length < 2) {
      setAchados([])
      return undefined
    }
    let vivo = true
    const t = setTimeout(async () => {
      const lista = []
      for (const pg of p.paginas) {
        if (pg.branca) continue
        const leitura = leituras[pg.fonte]
        if (!leitura?.doc) continue
        const fonte = p.fontes.find((f) => f.id === pg.fonte)
        const limpa = temRemocao(pg)
        const doc = limpa ? await paginaLimpa(pg.fonte, fonte.arquivo, pg.indice, pg.removidos).catch(() => null) : leitura.doc
        if (!vivo) return
        if (doc) {
          const { itens, paraVista } = await textoDe(doc, limpa ? 0 : pg.indice)
          for (const it of itens) {
            if (!it.str || !it.transform) continue
            const s = normalizar(it.str)
            const [, b, c, d, e, f] = it.transform
            const tam = Math.hypot(c, d)
            if (!tam || Math.abs(b) > tam * 0.02) continue
            let i = s.indexOf(termo)
            while (i >= 0) {
              const x0 = e + (it.width * i) / s.length
              const x1 = e + (it.width * (i + termo.length)) / s.length
              const [a0, b0, a1, b1] = paraVista([x0, f - tam * 0.22, x1, f + tam * 0.88])
              lista.push({ pagina: pg.id, x: Math.min(a0, a1), y: Math.min(b0, b1), w: Math.abs(a1 - a0), h: Math.abs(b1 - b0) })
              i = s.indexOf(termo, i + termo.length)
            }
          }
        }
        for (const w of p.ocr?.[chavePagina(pg)]?.palavras ?? []) if (normalizar(w.t).includes(termo)) lista.push({ pagina: pg.id, x: w.x, y: w.y, w: w.w, h: w.h })
        const v = tamanhoDaPagina(pg, leituras)
        for (const el of p.elementos) {
          if (el.pagina !== pg.id || el.tipo !== 'texto' || !normalizar(el.texto).includes(termo) || !v) continue
          const [x, y, w, h] = girarRetangulo([el.x, el.y, el.w, el.h], (360 - pg.giro) % 360, v)
          lista.push({ pagina: pg.id, x, y, w, h })
        }
      }
      // Na ordem das páginas e, em cada uma, de cima para baixo.
      const ordem = new Map(p.paginas.map((pg, i) => [pg.id, i]))
      lista.sort((a, b) => ordem.get(a.pagina) - ordem.get(b.pagina) || a.y - b.y || a.x - b.x)
      if (vivo) setAchados(lista)
    }, 250)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [busca.termo, p.paginas, p.fontes, p.ocr, p.elementos, leituras])

  const irParaAchado = (n) => {
    if (!achados.length) return
    const k = ((n % achados.length) + achados.length) % achados.length
    setBusca((b) => ({ ...b, atual: k }))
    const r = achados[k]
    const i = p.paginas.findIndex((pg) => pg.id === r.pagina)
    const pg = p.paginas[i]
    const base = tamanhoDaPagina({ ...pg, giro: 0 }, leituras)
    const [, y] = base ? girarRetangulo([r.x, r.y, r.w, r.h], pg.giro, base) : [0, r.y]
    irPara(i, 'smooth', Math.max(0, y * escala - tamanhoArea.h / 3))
  }

  /* ─── OCR ───────────────────────────────────────────────────────────── */

  // Quais páginas não têm texto (só quando a ferramenta OCR está aberta).
  useEffect(() => {
    if (ferramenta !== 'ocr') return undefined
    let vivo = true
    ;(async () => {
      for (const pg of p.paginas) {
        if (pg.branca || !leituras[pg.fonte]?.doc) continue
        const k = chavePagina(pg)
        if (k in temTexto) continue
        const t = await textoDe(leituras[pg.fonte].doc, pg.indice).catch(() => null)
        if (!vivo) return
        setTemTexto((m) => ({ ...m, [k]: Boolean(t?.itens.some((i) => i.str?.trim())) }))
      }
    })()
    return () => {
      vivo = false
    }
  }, [ferramenta, p.paginas, leituras]) // eslint-disable-line react-hooks/exhaustive-deps

  const semTexto = p.paginas.map((pg, i) => (!pg.branca && temTexto[chavePagina(pg)] === false && !p.ocr?.[chavePagina(pg)] ? i : -1)).filter((i) => i >= 0)

  const reconhecerPaginas = async (alvo) => {
    const lista = (alvo === 'atual' ? [pgAtual] : alvo === 'sem-texto' ? semTexto.map((i) => p.paginas[i]) : p.paginas.filter((pg) => selecao.has(pg.id))).filter((pg) => pg && !pg.branca && leituras[pg.fonte]?.doc)
    if (!lista.length) return setAviso(alvo === 'selecionadas' ? t('Selecione as páginas nas miniaturas (Ctrl+clique para várias).') : t('Nenhuma página para reconhecer.'))
    const ctl = new AbortController()
    let n = 0
    setOcrTarefa({ progresso: null, rotulo: t('Preparando o OCR'), cancelar: () => ctl.abort() })
    let ocr = null
    try {
      ocr = await criarOcr(idiomaOcr, (v, rotulo) => setOcrTarefa((anterior) => anterior && { ...anterior, ...(rotulo ? { rotulo } : { rotulo: t('Reconhecendo a página {n} de {total}', { n: n + 1, total: lista.length }) }), ...(v != null ? { progresso: (n + v) / lista.length } : {}) }))
      ctl.signal.addEventListener('abort', () => ocr?.terminate().catch(() => {}), { once: true })
      for (const pg of lista) {
        if (ctl.signal.aborted) break
        const r = await reconhecerPagina(leituras[pg.fonte].doc, pg.indice, ocr, reconhecer, ctl.signal)
        mudar((x) => ({ ocr: { ...x.ocr, [chavePagina(pg)]: { ...r, idioma: idiomaOcr } } }))
        n += 1
      }
    } catch (e) {
      if (!ctl.signal.aborted) setErro(e?.mensagem ?? t('O OCR não conseguiu terminar. Tente de novo ou escolha outro idioma.'))
    } finally {
      ocr?.terminate().catch(() => {})
      setOcrTarefa(null)
    }
    return undefined
  }
  const ocrAtual = pgAtual ? p.ocr?.[chavePagina(pgAtual)] : null

  /* ─── Formulário ────────────────────────────────────────────────────── */

  useEffect(() => {
    if (ferramenta !== 'formulario') return undefined
    let vivo = true
    setTotalCampos(null)
    ;(async () => {
      let n = 0
      const vistos = new Set()
      for (const pg of p.paginas) {
        if (pg.branca || !leituras[pg.fonte]?.doc || vistos.has(chavePagina(pg))) continue
        vistos.add(chavePagina(pg))
        n += (await camposDe(leituras[pg.fonte].doc, pg.indice).catch(() => [])).length
      }
      if (vivo) setTotalCampos(n)
    })()
    return () => {
      vivo = false
    }
  }, [ferramenta, p.paginas, leituras])
  const preenchidos = Object.values(p.formulario ?? {}).reduce((s, v) => s + Object.keys(v).length, 0)

  /* ─── Atalhos ───────────────────────────────────────────────────────── */

  const teclas = useRef(null)
  teclas.current = (e) => {
    if (document.querySelector('dialog[open]')) return
    const emCampo = e.target.closest?.('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]')
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = e.key.toLowerCase()
      if (k === 'f') {
        e.preventDefault()
        campoBusca.current?.focus()
        campoBusca.current?.select()
        return
      }
      if (emCampo) return
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault()
        historico.desfazer()
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault()
        historico.refazer()
      } else if (k === 'd' && sel) {
        e.preventDefault()
        acoesItem.duplicar()
      } else if (k === '0') {
        e.preventDefault()
        setZoom('largura')
      } else if (k === '=' || k === '+') {
        e.preventDefault()
        zoomEm(1.25)
      } else if (k === '-') {
        e.preventDefault()
        zoomEm(1 / 1.25)
      }
      return
    }
    if (emCampo) return
    if (sel && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault()
      remover(sel.id)
    } else if (sel && e.key.startsWith('Arrow')) {
      e.preventDefault()
      const passo = e.shiftKey ? 10 : 1
      const [dx, dy] = { ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo] }[e.key]
      atualizar(sel.id, (el) => mover(el, dx, dy))
    } else if (sel && e.key === 'Enter' && sel.tipo === 'texto') {
      e.preventDefault()
      setEditando(sel.id)
    } else if (e.key === 'Escape') {
      setSelecionado(null)
      setSelecao(new Set())
    } else if (e.key === 'PageDown') {
      e.preventDefault()
      irPara(Math.min(total - 1, atual + 1))
    } else if (e.key === 'PageUp') {
      e.preventDefault()
      irPara(Math.max(0, atual - 1))
    }
  }
  useEffect(() => {
    const f = (e) => teclas.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  /* ─── Baixar ────────────────────────────────────────────────────────── */

  const abrirBaixar = (extra = {}) => setBaixando({ paginas: 'todas', intervalo: '', separar: atalho?.separar ?? 'um', cada: 2, compressao: 'nao', senha: '', pesquisavel: true, ...extra })
  const recomecar = () => {
    setP(projetoVazio())
    historico.reiniciar()
    setSelecao(new Set())
    setSelecionado(null)
    setEditando(null)
    tarefa.reiniciar()
  }
  const baixar = (s) => {
    const arquivoDa = (id) => p.fontes.find((f) => f.id === id).arquivo
    const leituraDa = (id) => leituras[id]
    mudar({ nome: s.nome })
    setEditando(null)
    tarefa.executar((ctx) => gerarPdfs({ p, selecao, arquivoDa, leituraDa, opcoes: s, nome: s.nome }, ctx), t('Montando o PDF'))
  }

  const nomeAtual = p.nome ?? t('documento-editado')
  if (tarefa.fase === 'pronto') return <Resultados itens={tarefa.resultado} duracao={tarefa.duracao} nomeZip={`${nomeAtual}.zip`} aoAjustar={tarefa.reiniciar} aoReiniciar={projeto ? projeto.sair : recomecar} rotuloNovo={projeto ? t('Meus projetos') : t('Outro PDF')} />

  const processando = tarefa.fase === 'processando'
  const nSel = selecao.size
  const nBaixar = baixando?.paginas === 'selecionadas' ? nSel : total
  const temOcr = Object.keys(p.ocr ?? {}).length > 0
  const conteudoEditavelAtual = pgAtual && !pgAtual.branca && ((leituras[pgAtual.fonte]?.rotacoes?.[pgAtual.indice] ?? 0) + pgAtual.giro) % 360 === 0
  const rotuloFerramenta = FERRAMENTAS.find((f) => f.id === ferramenta)?.rotulo
  const nomeFerramenta = rotuloFerramenta ? t(rotuloFerramenta) : t('Ferramenta')
  const modo = ferramenta === 'formas' ? estiloForma.forma : estiloAnotar.modo
  const ctxTopicos = {
    ler: (k) => (k === 'paginas' && topicoDoAtalho) || topicosSalvos?.[k],
    definir: (k, v) => {
      if (k === 'paginas') setTopicoDoAtalho(null)
      setTopicosSalvos((x) => ({ ...(x ?? {}), [k]: v }))
    },
  }

  const infoItem = (el) => {
    if (!el?.origem) return null
    if (el.tipo === 'texto') {
      const f = FONTES.find((x) => x.id === el.fonte)
      return el.origem.exata
        ? t('Texto do PDF, na fonte {original} (mesmas medidas: {fonte}). O texto antigo já saiu do arquivo.', { original: el.origem.fonteOriginal ?? '', fonte: f?.rotulo })
        : t('Texto do PDF. A fonte original ({original}) não pode ser reaproveitada: usamos a mais parecida, {fonte}. Confira se a linha continua cabendo.', { original: el.origem.fonteOriginal ?? t('desconhecida'), fonte: f?.rotulo })
    }
    if (el.tipo === 'imagem') return t('Imagem do PDF. Mover, girar, recortar ou espelhar usa a imagem original do arquivo, sem perder qualidade.')
    return null
  }

  const painel = () => {
    if (sel) return <PainelItem key={sel.id} el={sel} trecho={sel.tipo === 'texto' && faixaDe(sel) ? estiloEm(sel, faixaDe(sel).inicio, faixaDe(sel).fim) : null} mudar={(d) => atualizar(sel.id, (el) => mudarTextoSel(el, d))} acoes={acoesItem} voltar={{ rotulo: nomeFerramenta, aoClicar: () => setSelecionado(null) }} info={infoItem(sel)} />
    switch (ferramenta) {
      case 'texto':
        return <PainelTexto estilo={estiloTexto} mudar={(d) => setEstiloTexto((s) => ({ ...s, ...d }))} editavel={pgAtual ? conteudoEditavelAtual || pgAtual.branca : true} />
      case 'imagem':
        return (
          <PainelImagem
            aoEscolher={() => {
              const v = vAtual ?? { w: A4[0], h: A4[1] }
              pendente.current = pgAtual ? { pagina: pgAtual.id, x: v.w / 2, y: v.h / 2 } : null
              entradaImagem.current?.click()
            }}
          />
        )
      case 'formas':
        return <PainelFormas estilo={estiloForma} mudar={(d) => setEstiloForma((s) => ({ ...s, ...d }))} />
      case 'anotar':
        return (
          <PainelAnotar
            estilo={estiloAnotar}
            mudar={(d) =>
              setEstiloAnotar((s) => ({
                ...s,
                ...d,
                ...(d.modo ? { corMarca: s.cores?.[d.modo] ?? s.corMarca } : {}),
                ...(d.corMarca ? { cores: { ...(s.cores ?? {}), [s.modo]: d.corMarca } } : {}),
              }))
            }
          />
        )
      case 'carimbo':
        return <PainelCarimbo estilo={estiloCarimbo} mudar={(d) => setEstiloCarimbo((s) => ({ ...s, ...d }))} />
      case 'assinatura':
        return <PainelAssinatura assinatura={assinatura} aoCriar={() => setDialogo('assinatura')} />
      case 'paginas':
        return <PainelPaginas nSel={nSel} total={total} acoes={acoesPaginas} margens={p.margens} marca={p.marca} mudar={mudar} />
      case 'formulario':
        return <PainelFormulario campos={totalCampos} preenchidos={preenchidos} aoLimpar={() => mudar({ formulario: {} })} />
      case 'ocr':
        return (
          <PainelOcr
            estado={null}
            idioma={idiomaOcr}
            setIdioma={setIdiomaOcr}
            paginaAtual={atual}
            semTexto={semTexto}
            reconhecidas={p.paginas.map((pg) => p.ocr?.[chavePagina(pg)])}
            aoReconhecer={reconhecerPaginas}
            tarefa={ocrTarefa}
            mostrarIncertas={mostrarIncertas}
            setMostrarIncertas={setMostrarIncertas}
            aoCopiar={async () => {
              await navigator.clipboard?.writeText(textoDoOcr(ocrAtual?.palavras ?? [])).catch(() => {})
              setAviso(t('Texto copiado.'))
            }}
            aoBaixarTxt={() => baixarBlob(new Blob([textoDoOcr(ocrAtual?.palavras ?? [])], { type: 'text/plain;charset=utf-8' }), t('{nome}-pagina-{n}.txt', { nome: nomeAtual, n: atual + 1 }))}
            aoApagar={() =>
              mudar((x) => {
                const ocr = { ...x.ocr }
                delete ocr[chavePagina(pgAtual)]
                return { ocr }
              })
            }
          />
        )
      case 'documento':
        return <PainelDocumento meta={p.meta} mudar={mudar} />
      default:
        return <PainelSelecionar elementos={pgAtual ? p.elementos.filter((e) => e.pagina === pgAtual.id) : []} aoSelecionar={setSelecionado} nomeDe={nomeDe} pagina={atual + 1} />
    }
  }

  const dicaStatus = {
    selecionar: t('Clique num item para mexer · arraste para selecionar o texto do PDF'),
    texto: t('Clique num texto do PDF para editar · clique num espaço vazio para escrever'),
    imagem: t('Clique numa imagem do PDF para mexer · clique num espaço vazio para pôr uma imagem'),
    formas: t('Arraste para desenhar · Shift = proporção certa'),
    anotar: t('Arraste por cima do texto ou desenhe'),
    carimbo: t('Clique onde quer o carimbo'),
    assinatura: assinatura ? t('Clique onde quer a assinatura') : t('Crie a sua assinatura no painel'),
    paginas: t('Arraste as miniaturas para mudar a ordem'),
    formulario: t('Clique nos campos azuis e preencha'),
    ocr: t('Reconheça o texto das páginas digitalizadas'),
    documento: t('Título, autor e assunto do arquivo'),
  }[ferramenta]
  const ehAchado = busca.termo.trim().length >= 2

  return (
    <div ref={raiz} className="flex flex-col gap-3 overflow-y-auto overscroll-contain lg:overflow-hidden" style={altura ? { height: altura } : undefined} data-editor-pdf="">
      {/* Barra do topo */}
      <section aria-label={t('Documento')} className="cartao flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5">
        <SeloCategoria categoria="pdf" icone="pdf" tamanho="p" />
        <div className="min-w-0 flex-1 basis-40">
          {vazio ? <p className="text-sm font-semibold text-tinta">{t('Nenhum PDF aberto')}</p> : <NomeEditavel key={nomeAtual} nome={nomeAtual} extensao="pdf" aoMudar={(n) => mudar({ nome: n })} desativado={processando} rotulo={t('Renomear o PDF final')} />}
          <p className="text-xs text-fraca tabular-nums">{vazio ? t('Escolha um ou mais PDFs para começar') : `${p.fontes.length > 1 ? tn(total, '1 página de {pdfs} PDFs', '{n} páginas de {pdfs} PDFs', { pdfs: p.fontes.length }) : tn(total, '1 página', '{n} páginas')}${p.elementos.length ? ` · ${tn(p.elementos.length, '1 edição', '{n} edições')}` : ''}`}</p>
        </div>
        <input
          ref={entradaPdf}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          className="sr-only"
          tabIndex={-1}
          aria-label={t('Escolher PDFs')}
          onChange={(e) => {
            adicionarArquivos(e.target.files, modoPdf.current ?? {})
            modoPdf.current = null
            e.target.value = ''
          }}
        />
        {vazio ? (
          <Botao variante="secundario" tamanho="p" icone="arquivoMais" onClick={() => escolherPdf()} disabled={processando}>
            {t('Escolher PDF')}
          </Botao>
        ) : null}
        <BotaoSalvarSair disabled={processando} />
        <div className="flex items-center gap-0.5">
          <BotaoAcao rotulo={t('Desfazer (Ctrl+Z)')} icone="desfazer" onClick={historico.desfazer} disabled={!historico.podeDesfazer || processando} />
          <BotaoAcao rotulo={t('Refazer (Ctrl+Shift+Z)')} icone="refazerAcao" onClick={historico.refazer} disabled={!historico.podeRefazer || processando} />
        </div>
        <div className="flex items-center gap-0.5 rounded-lg border border-borda px-0.5" title={t('Ctrl + roda do mouse: zoom · Ctrl 0: largura da tela')}>
          <BotaoAcao rotulo={t('Diminuir o zoom (Ctrl −)')} icone="zoomMenos" onClick={() => zoomEm(1 / 1.25)} disabled={vazio} />
          <label className="relative">
            <span className="sr-only">{t('Zoom')}</span>
            <select
              value={typeof zoom === 'number' ? String(zoom) : zoom}
              onChange={(e) => setZoom(['largura', 'pagina'].includes(e.target.value) ? e.target.value : Number(e.target.value))}
              disabled={vazio}
              className="h-8 w-[6.25rem] cursor-pointer appearance-none rounded-md bg-transparent text-center text-xs font-semibold text-suave tabular-nums hover:text-tinta focus:outline-none"
              aria-label={t('Zoom')}
              data-zoom=""
            >
              <option value="largura">{zoom === 'largura' ? t('Largura · {pct}%', { pct: zoomPct }) : t('Largura da tela')}</option>
              <option value="pagina">{zoom === 'pagina' ? t('Página · {pct}%', { pct: zoomPct }) : t('Página inteira')}</option>
              {typeof zoom === 'number' && !ZOOMS.includes(zoom) ? <option value={String(zoom)}>{zoomPct}%</option> : null}
              {ZOOMS.map((z) => (
                <option key={z} value={String(z)}>
                  {Math.round(z * 100)}%
                </option>
              ))}
            </select>
          </label>
          <BotaoAcao rotulo={t('Aumentar o zoom (Ctrl +)')} icone="zoomMais" onClick={() => zoomEm(1.25)} disabled={vazio} />
        </div>
        {processando ? (
          <div className="w-60">
            <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
          </div>
        ) : (
          <Botao icone="baixar" onClick={() => abrirBaixar()} disabled={!total || Boolean(ocrTarefa)}>
            {t('Baixar')}
          </Botao>
        )}
      </section>

      {erro ? (
        <Aviso tom="erro" aoFechar={() => setErro(null)}>
          {erro}
        </Aviso>
      ) : null}
      {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}

      <div className={`grid gap-3 lg:min-h-0 lg:flex-1 ${verMiniaturas && !vazio ? 'lg:grid-cols-[4.75rem_8.5rem_minmax(0,1fr)_22rem]' : 'lg:grid-cols-[4.75rem_minmax(0,1fr)_22rem]'} ${processando ? 'pointer-events-none opacity-60' : ''}`}>
        {/* Ferramentas */}
        <nav aria-label={t('Ferramentas')} className="cartao flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] lg:min-h-0 lg:flex-col lg:gap-0 lg:overflow-x-hidden lg:overflow-y-auto [&::-webkit-scrollbar]:hidden">
          {GRUPOS.map((g, i) => (
            <div key={g.id} role="group" aria-label={t(g.rotulo)} className={`flex shrink-0 gap-1 lg:flex-col lg:gap-0.5 ${i ? 'border-l border-borda pl-1 lg:mt-1.5 lg:border-t lg:border-l-0 lg:pt-1.5 lg:pl-0' : ''}`}>
              {g.itens.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={ferramenta === f.id}
                  disabled={vazio || processando}
                  onClick={() => escolher(f.id)}
                  title={t('{ferramenta}: {dica}', { ferramenta: t(f.rotulo), dica: t(f.dica) })}
                  data-ferramenta={f.id}
                  className={`flex min-w-[3.75rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-center text-[0.625rem] leading-tight font-semibold transition-colors disabled:opacity-40 lg:min-w-0 ${ferramenta === f.id ? 'bg-marca text-sobre-marca' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
                >
                  <Icone nome={f.icone} tamanho={18} />
                  {t(f.rotulo)}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* Miniaturas */}
        {verMiniaturas && !vazio ? (
          <section aria-label={t('Páginas')} className="cartao flex min-h-0 flex-col overflow-hidden max-lg:max-h-[16rem]">
            <div className="flex min-h-9 items-center gap-1 border-b border-borda px-2 py-1">
              {nSel ? (
                <>
                  <span className="mr-auto text-[0.6875rem] font-semibold text-tinta">{t('{n} sel.', { n: nSel })}</span>
                  <BotaoAcao rotulo={t('Tirar a seleção')} icone="fechar" onClick={() => setSelecao(new Set())} />
                </>
              ) : (
                <span className="text-[0.6875rem] text-fraca">{t('Arraste para mover')}</span>
              )}
            </div>
            <ol className="rolagem-fina grid flex-1 grid-cols-4 content-start gap-1.5 overflow-y-auto p-2 sm:grid-cols-6 lg:grid-cols-1" aria-label={t('Ordem das páginas')}>
              {p.paginas.map((pg, i) => {
                const marcada = selecao.has(pg.id)
                return (
                  <li
                    key={pg.id}
                    draggable
                    onDragStart={(e) => {
                      setArrastando(i)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      if (arrastando != null && arrastando !== i) {
                        moverPagina(arrastando, i)
                        setArrastando(i)
                      }
                    }}
                    onDragEnd={() => setArrastando(null)}
                    className={`group relative flex cursor-grab flex-col gap-1 rounded-lg border-2 p-1 transition-[border-color,opacity] active:cursor-grabbing ${marcada ? 'border-acento bg-acento-suave' : i === atual ? 'border-borda-forte' : 'border-transparent hover:border-borda'} ${arrastando === i ? 'opacity-40' : ''}`}
                    data-miniatura={i + 1}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        if (e.ctrlKey || e.metaKey || e.shiftKey) alternarSelecao(pg.id, true)
                        else setSelecao(new Set([pg.id]))
                        irPara(i)
                      }}
                      aria-pressed={marcada}
                      aria-label={t('Página {n}', { n: i + 1 })}
                      className="block w-full"
                    >
                      <Miniatura leitura={leituras[pg.fonte]} fonte={p.fontes.find((f) => f.id === pg.fonte)} pg={pg} />
                    </button>
                    <div className="flex items-center justify-between">
                      <span className="pl-0.5 text-[0.6875rem] font-semibold text-suave tabular-nums">{i + 1}</span>
                      <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        {[
                          ['girar', t('Girar'), t('Girar a página {n}', { n: i + 1 }), () => girar(new Set([pg.id]), 90)],
                          ['duplicar', t('Duplicar'), t('Duplicar a página {n}', { n: i + 1 }), () => duplicar(new Set([pg.id]))],
                          ['apagar', t('Excluir'), t('Excluir a página {n}', { n: i + 1 }), () => excluir(new Set([pg.id]))],
                        ].map(([icone, rotulo, rotuloCompleto, acao]) => (
                          <button key={icone} type="button" onClick={acao} aria-label={rotuloCompleto} title={rotulo} className="grid size-5 place-items-center rounded text-fraca hover:bg-superficie-2 hover:text-tinta">
                            <Icone nome={icone} tamanho={12} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        ) : null}

        {/* Páginas em tamanho de leitura */}
        <div className="flex min-h-0 flex-col gap-2">
          {!vazio ? (
            <div className="cartao flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1" aria-label={t('Navegação')} role="toolbar">
              <BotaoAcao rotulo={verMiniaturas ? t('Esconder as miniaturas') : t('Mostrar as miniaturas')} icone="painelLateral" onClick={() => setVerMiniaturas((v) => !v)} aria-pressed={verMiniaturas} />
              <div className="flex items-center gap-0.5">
                <BotaoAcao rotulo={t('Página anterior (Page Up)')} icone="setaCima" onClick={() => irPara(Math.max(0, atual - 1))} disabled={atual <= 0} />
                <label className="flex items-center gap-1 text-xs text-suave tabular-nums">
                  <span className="sr-only">{t('Página')}</span>
                  <input
                    key={atual}
                    type="number"
                    min="1"
                    max={total}
                    defaultValue={atual + 1}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') irPara(limitar(Number(e.currentTarget.value) - 1 || 0, 0, total - 1))
                    }}
                    onBlur={(e) => irPara(limitar(Number(e.currentTarget.value) - 1 || 0, 0, total - 1))}
                    className="h-7 w-11 rounded-md border border-borda bg-transparent text-center text-xs font-semibold text-tinta [appearance:textfield] focus:border-acento focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                    aria-label={t('Ir para a página')}
                    data-pagina-atual=""
                  />
                  {t('de {total}', { total })}
                </label>
                <BotaoAcao rotulo={t('Próxima página (Page Down)')} icone="setaBaixo" onClick={() => irPara(Math.min(total - 1, atual + 1))} disabled={atual >= total - 1} />
              </div>
              <div className="ml-auto flex min-w-0 flex-1 basis-52 items-center gap-1 sm:max-w-80">
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">{t('Buscar no documento')}</span>
                  <Icone nome="buscar" tamanho={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fraca" />
                  <input
                    ref={campoBusca}
                    type="search"
                    value={busca.termo}
                    onChange={(e) => setBusca({ termo: e.target.value, atual: 0 })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        // 1º Enter: vai ao primeiro achado; os seguintes, ao próximo (Shift: ao anterior).
                        const primeiro = !busca.visto
                        irParaAchado(primeiro ? busca.atual : busca.atual + (e.shiftKey ? -1 : 1))
                        setBusca((b) => ({ ...b, visto: true }))
                      } else if (e.key === 'Escape') setBusca({ termo: '', atual: 0 })
                    }}
                    placeholder={t('Buscar (Ctrl+F)')}
                    className="h-8 w-full rounded-lg border border-borda bg-transparent pr-2 pl-8 text-xs text-tinta placeholder:text-fraca focus:border-acento focus:outline-none"
                    data-busca-campo=""
                  />
                </label>
                {ehAchado ? (
                  <span className="shrink-0 text-[0.6875rem] text-fraca tabular-nums" data-busca-total="">
                    {achados.length ? `${busca.atual + 1}/${achados.length}` : '0'}
                  </span>
                ) : null}
                <BotaoAcao rotulo={t('Anterior (Shift+Enter)')} icone="setaEsquerda" onClick={() => irParaAchado(busca.atual - 1)} disabled={!achados.length} />
                <BotaoAcao rotulo={t('Próximo (Enter)')} icone="setaDireita" onClick={() => irParaAchado(busca.atual + 1)} disabled={!achados.length} />
              </div>
            </div>
          ) : null}

          <section
            aria-label={t('Páginas do PDF')}
            ref={area}
            onScroll={aoRolar}
            onDragOver={(e) => {
              if (![...(e.dataTransfer?.types ?? [])].includes('Files')) return
              e.preventDefault()
              setSoltando(true)
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSoltando(false)}
            onDrop={(e) => {
              if (!e.dataTransfer.files?.length) return
              e.preventDefault()
              setSoltando(false)
              adicionarArquivos(e.dataTransfer.files)
            }}
            className={`rolagem-fina relative flex min-h-[24rem] flex-1 flex-col items-center gap-5 overflow-auto rounded-[var(--radius-cartao)] bg-superficie-2 p-4 lg:min-h-0 ${soltando ? 'outline-2 outline-dashed outline-acento' : ''}`}
          >
            {vazio ? (
              <div className="m-auto flex w-full flex-col items-center gap-8 py-6">
                <button type="button" onClick={() => escolherPdf()} className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-borda-forte px-10 py-12 text-center hover:border-fraca">
                  <SeloCategoria categoria="pdf" icone="pdf" tamanho="gg" />
                  <span className="font-display text-lg font-bold text-tinta">{t('Escolha ou arraste PDFs aqui')}</span>
                  <span className="max-w-sm text-sm text-suave">{t('Edite o texto e as imagens do próprio PDF, anote, assine, preencha formulários, reconheça texto (OCR) e organize as páginas. Nada sai do seu aparelho.')}</span>
                </button>
              </div>
            ) : null}
            {p.paginas.map((pg, i) => {
              const visual = tamanhoDaPagina(pg, leituras)
              const base = tamanhoDaPagina({ ...pg, giro: 0 }, leituras)
              if (leituras[pg.fonte]?.erro) {
                return (
                  <div key={pg.id} className="grid aspect-[3/4] w-full max-w-md shrink-0 place-items-center rounded bg-white p-6 text-center text-sm text-perigo">
                    {leituras[pg.fonte].erro}
                  </div>
                )
              }
              if (!visual) return <div key={pg.id} className="esqueleto aspect-[3/4] w-full max-w-xl shrink-0 rounded" />
              return (
                <Pagina
                  key={pg.id}
                  leitura={leituras[pg.fonte]}
                  fonte={p.fontes.find((f) => f.id === pg.fonte)}
                  pg={pg}
                  numero={i + 1}
                  total={total}
                  visual={visual}
                  base={base}
                  escala={escala}
                  ferramenta={ferramenta}
                  modo={modo}
                  elementos={p.elementos.filter((e) => e.pagina === pg.id)}
                  selecionado={selecionado}
                  editando={editando}
                  formulario={p.formulario}
                  ocr={pg.branca ? null : p.ocr?.[chavePagina(pg)]}
                  busca={ehAchado ? achados.map((r, k) => (r.pagina === pg.id ? { ...r, atual: k === busca.atual } : null)).filter(Boolean) : null}
                  margens={p.margens}
                  marca={p.marca}
                  meta={p.meta}
                  mostrarIncertas={ferramenta === 'ocr' && mostrarIncertas}
                  estiloAnotar={estiloAnotarDesenho}
                  aoClicar={aoClicar}
                  aoArrastar={aoArrastar}
                  aoSelecionar={(id) => {
                    if (editando && editando !== id) setEditando(null)
                    setSelecionado(id)
                    if (id) setPaginaAtual(i)
                  }}
                  aoMoverElemento={aoMoverElemento}
                  aoComecarMudanca={aoComecarMudanca}
                  aoEditarTexto={(id) => {
                    setSelecionado(id)
                    setEditando(id)
                  }}
                  aoSairTexto={aoSairTexto}
                  edicaoTexto={edicaoTexto}
                  aoMudarElemento={aoMudarElemento}
                  aoBloco={aoBloco}
                  aoImagemDaPagina={aoImagemDaPagina}
                  aoMudarCampo={aoMudarCampo}
                  aoAviso={setAviso}
                  registrar={(id, el) => (el ? (paginasEl.current[id] = el) : delete paginasEl.current[id])}
                />
              )
            })}
          </section>

          {!vazio ? (
            <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[0.6875rem] text-fraca" aria-label={t('Status')} data-status="">
              <span className="tabular-nums">
                {t('Página {n} de {total}', { n: atual + 1, total })}
                {vAtual ? ` · ${Math.round(vAtual.w * 0.3528)} × ${Math.round(vAtual.h * 0.3528)} mm` : ''}
              </span>
              <span className="min-w-0 flex-1 truncate">{ocupado ? `${ocupado}…` : dicaStatus}</span>
              {temOcr ? <span>{t('Texto reconhecido em {n} pág.', { n: Object.keys(p.ocr).length })}</span> : null}
            </footer>
          ) : null}
          {aviso ? (
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" role="status" data-aviso-editor="">
              <p className="pointer-events-auto max-w-lg rounded-xl bg-black/85 px-4 py-2.5 text-sm text-white shadow-lg">{aviso}</p>
            </div>
          ) : null}
        </div>

        {/* Painel da ferramenta ou do item */}
        <ContextoTopicos.Provider value={ctxTopicos}>
          <aside className="cartao flex min-h-0 flex-col overflow-hidden" aria-label={t('Opções da ferramenta')} data-painel-opcoes="">
            {vazio ? <p className="p-4 text-sm text-fraca">{t('Abra um PDF para ver as ferramentas.')}</p> : painel()}
          </aside>
        </ContextoTopicos.Provider>
      </div>

      <input
        ref={entradaImagem}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label={t('Escolher imagem')}
        data-entrada-imagem=""
        onChange={async (e) => {
          const a = e.target.files?.[0]
          e.target.value = ''
          const alvo = pendente.current
          pendente.current = null
          if (!a || !alvo) return
          try {
            const img = await lerImagem(a)
            if (alvo.trocar) {
              // Trocar: a nova ocupa a mesma caixa (na largura), mantendo a proporção dela.
              atualizar(alvo.trocar, (el) => ({ url: img.url, h: (el.w * img.h) / img.w, corte: null, origem: el.origem ? { ...el.origem, nome: null } : el.origem }))
            } else inserirImagem(alvo.pagina, alvo.x, alvo.y, img)
          } catch {
            setErro(t('Não foi possível abrir esta imagem.'))
          }
        }}
      />
      <DialogoAssinatura
        aberto={dialogo === 'assinatura'}
        aoFechar={() => setDialogo(null)}
        aoConfirmar={(canvas) => {
          const a = { url: canvas.toDataURL('image/png'), w: canvas.width, h: canvas.height }
          setAssinatura(a)
          setDialogo(null)
          setFerramenta('assinatura')
          if (pendente.current) {
            const { pagina, x, y } = pendente.current
            pendente.current = null
            inserirImagem(pagina, x, y, a, 160)
          }
        }}
      />

      {/* Hora de baixar */}
      <DialogoBaixar
        aberto={Boolean(baixando)}
        aoFechar={() => setBaixando(null)}
        titulo={t('Baixar o PDF')}
        nome={nomeAtual}
        extensao={baixando?.separar === 'paginas' ? 'zip' : 'pdf'}
        rotuloConfirmar={t('Baixar')}
        resumo={baixando ? `${baixando.paginas === 'intervalo' ? t('Páginas digitadas') : tn(nBaixar, '1 página', '{n} páginas')}${baixando.senha ? ` · ${t('com senha')}` : ''}` : null}
        aoConfirmar={(nome) => {
          if (baixando.senha && baixando.senha.length < 4) return // a dica no campo explica
          if (baixando.paginas === 'intervalo' && !baixando.intervalo.trim()) return
          const s = { ...baixando, nome }
          setBaixando(null)
          baixar(s)
        }}
      >
        {baixando ? (
          <>
            <OpcoesCartoes
              rotulo={t('Quais páginas')}
              valor={baixando.paginas}
              aoMudar={(v) => setBaixando((b) => ({ ...b, paginas: v }))}
              colunas="grid-cols-1 sm:grid-cols-3"
              opcoes={[
                { valor: 'todas', rotulo: t('Todas ({n})', { n: total }), dica: t('O documento inteiro') },
                { valor: 'selecionadas', rotulo: t('Selecionadas ({n})', { n: nSel }), dica: nSel ? t('As marcadas nas miniaturas') : t('Marque nas miniaturas'), desativado: !nSel },
                { valor: 'intervalo', rotulo: t('Digitar'), dica: t('Ex.: 1-3, 5, 8-') },
              ]}
            />
            {baixando.paginas === 'intervalo' ? (
              <Entrada rotulo={t('Páginas')} valor={baixando.intervalo} aoMudar={(v) => setBaixando((b) => ({ ...b, intervalo: v }))} placeholder="1-3, 5, 8-" dica={t('Na ordem que você digitar. “8-” vai da 8 até o fim.')} className="-mt-3" />
            ) : null}
            <OpcoesCartoes
              rotulo={t('Como salvar')}
              valor={baixando.separar}
              aoMudar={(v) => setBaixando((b) => ({ ...b, separar: v }))}
              colunas="grid-cols-1 sm:grid-cols-3"
              opcoes={[
                { valor: 'um', rotulo: t('Um PDF'), dica: t('Tudo num arquivo só') },
                { valor: 'paginas', rotulo: t('Um PDF por página'), dica: t('Vários arquivos') },
                { valor: 'cada', rotulo: t('A cada N páginas'), dica: t('Partes do mesmo tamanho') },
              ]}
            />
            {baixando.separar === 'cada' ? <Entrada rotulo={t('Páginas em cada parte')} type="number" min="1" valor={String(baixando.cada)} aoMudar={(v) => setBaixando((b) => ({ ...b, cada: v }))} className="-mt-3 max-w-48" /> : null}
            <OpcoesCartoes
              rotulo={t('Reduzir o tamanho')}
              valor={baixando.compressao}
              aoMudar={(v) => setBaixando((b) => ({ ...b, compressao: v }))}
              colunas="grid-cols-2 sm:grid-cols-3"
              opcoes={[
                { valor: 'nao', rotulo: t('Não'), dica: t('Como está') },
                { valor: 'sem-perdas', rotulo: t('Sem perdas'), dica: t('Só a estrutura') },
                { valor: 'leve', rotulo: t('Leve'), dica: t('Fotos quase iguais') },
                { valor: 'recomendado', rotulo: t('Recomendada'), dica: t('Para e-mail') },
                { valor: 'forte', rotulo: t('Forte'), dica: t('O menor possível') },
              ]}
            />
            {baixando.compressao !== 'nao' ? <p className="-mt-3 text-xs text-fraca">{t(DICAS_COMPRESSAO[baixando.compressao])}</p> : null}
            {temOcr ? <Caixa rotulo={t('PDF pesquisável (com o texto reconhecido pelo OCR)')} dica={t('O texto vai invisível por trás das páginas: dá para buscar, selecionar e copiar, sem mudar a aparência.')} marcado={baixando.pesquisavel !== false} aoMudar={(v) => setBaixando((b) => ({ ...b, pesquisavel: v }))} /> : null}
            <Entrada
              rotulo={t('Senha para abrir (opcional)')}
              type="password"
              autoComplete="new-password"
              valor={baixando.senha}
              aoMudar={(v) => setBaixando((b) => ({ ...b, senha: v }))}
              dica={baixando.senha && baixando.senha.length < 4 ? t('Use pelo menos 4 caracteres.') : t('Criptografia AES-256. Guarde a senha: sem ela não há como abrir.')}
            />
          </>
        ) : null}
      </DialogoBaixar>
    </div>
  )
}
