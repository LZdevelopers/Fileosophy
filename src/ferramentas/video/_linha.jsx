import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from '../../componentes/Icone'
import { tempo } from '../../componentes/editor/Comum'
import { transicaoInfo } from './_motor/transicoes'
import { PAPEIS, cabeNaTrilha, duracaoClipe, duracaoTotal, duracaoTransicao, iniciosNaLinha, tempoNoArquivo } from './_projeto'
import { m, t, tagIdioma, tn } from '../../i18n/index.js'

const ICONES = { texto: 'tipo', imagem: 'imagem', video: 'arquivoVideo', desfoque: 'censura', forma: 'formas', audio: 'musica', ajuste: 'ajustar' }
const NOMES = { texto: m('Texto'), imagem: m('Imagem'), video: m('Vídeo'), desfoque: m('Censura'), forma: m('Forma'), audio: m('Áudio'), ajuste: m('Ajuste') }
const CORES = {
  texto: 'var(--color-cat-documentos)',
  imagem: 'var(--color-cat-imagem)',
  forma: 'var(--color-cat-imagem)',
  video: 'var(--color-cat-video)',
  desfoque: 'var(--color-cat-utilitarios)',
  ajuste: 'var(--color-cat-utilitarios)',
  audio: 'color-mix(in oklab, var(--color-cat-audio) 80%, black)',
}
const CAB = 184 // px: coluna com o nome das trilhas (cabe "Principal" com os 3 botões)
const IMA = 8 // px: distância em que uma borda gruda no cursor (e em outras bordas)
const PPS_MAX = 400
const ALTURA_CLIPE = 52
const ALTURA = { visual: 36, principal: 64, audio: 44 }
export const TIPO_MIDIA = 'text/x-hipotetic-fonte' // arrastar da biblioteca para a linha do tempo
/**
 * Altura (px) que a linha do tempo precisa para mostrar todas as trilhas sem
 * rolar: barra de botões (41) + régua (28) + trilhas + bordas e a barra de
 * rolagem horizontal (12). Cresce conforme as trilhas aparecem.
 */
export const alturaDaLinha = (p) => 41 + 28 + 12 + ALTURA.principal + p.trilhas.reduce((a, t) => a + (ALTURA[t.tipo] ?? 36), 0)

const passoRegua = (pps) => [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200].find((s) => s * pps >= 76) ?? 1800
const rotuloTempo = (t, passo) => (passo < 1 ? tempo(t) : tempo(t).replace(/\.\d$/, ''))

/**
 * Arrasto com rolagem automática: perto das bordas da linha do tempo ela
 * rola sozinha e o deslocamento entra na conta. mover(dx, ev); fim(ev).
 */
function arrastar(rolagem, e, mover, fim) {
  e.preventDefault()
  e.stopPropagation()
  const alvo = e.currentTarget
  try {
    alvo.setPointerCapture(e.pointerId)
  } catch {
    /* evento sintético */
  }
  const x0 = e.clientX
  let ultimo = x0
  let ultimoY = e.clientY
  let rolado = 0
  let moveu = false
  const limitar = (cx) => {
    const v = rolagem.current
    if (!v) return cx
    const r = v.getBoundingClientRect()
    return Math.min(Math.max(cx, r.left + CAB + 1), r.right - 1)
  }
  const aoMover = (ev) => {
    ultimo = ev.clientX
    ultimoY = ev.clientY
    if (Math.abs(ultimo - x0) > 3 || Math.abs(ev.clientY - e.clientY) > 3) moveu = true
    mover(limitar(ultimo) - x0 + rolado, { clientX: limitar(ultimo), clientY: ev.clientY })
  }
  const ZONA = 40
  const relogio = setInterval(() => {
    const v = rolagem.current
    if (!v || !moveu) return
    const r = v.getBoundingClientRect()
    const esq = r.left + CAB + ZONA
    const dir = r.right - ZONA
    let d = 0
    if (ultimo < esq && ultimo < x0 - 2) d = -Math.min(30, 1 + (esq - ultimo) * 0.12)
    else if (ultimo > dir && ultimo > x0 + 2) d = Math.min(30, 1 + (ultimo - dir) * 0.12)
    if (!d) return
    const antes = v.scrollLeft
    v.scrollLeft += d
    const real = v.scrollLeft - antes
    if (real) {
      rolado += real
      mover(limitar(ultimo) - x0 + rolado, { clientX: limitar(ultimo), clientY: ultimoY })
    }
  }, 16)
  const soltar = (ev) => {
    clearInterval(relogio)
    alvo.removeEventListener('pointermove', aoMover)
    alvo.removeEventListener('pointerup', soltar)
    alvo.removeEventListener('pointercancel', soltar)
    fim?.({ clientX: limitar(ev?.clientX ?? ultimo), clientY: ev?.clientY ?? ultimoY, moveu })
  }
  alvo.addEventListener('pointermove', aoMover)
  alvo.addEventListener('pointerup', soltar)
  alvo.addEventListener('pointercancel', soltar)
}

function quadroEm(fonte, t) {
  const q = fonte.quadros
  const passo = fonte.passoQuadros || (fonte.duracao || 1) / q.length
  return q[Math.min(q.length - 1, Math.max(0, Math.floor(t / passo)))]
}

/** Tira de miniaturas: `tempoEm(s)` diz o tempo do arquivo em s segundos do item (velocidade, curva, reverso). */
function Filme({ fonte, tempoEm, largura, pps, altura = ALTURA_CLIPE }) {
  if (!fonte) return null
  const asp = fonte.largura && fonte.altura ? fonte.largura / fonte.altura : 16 / 9
  const w = Math.max(18, Math.round(altura * asp))
  const n = Math.min(300, Math.max(1, Math.ceil(largura / w)))
  if (fonte.tipo !== 'imagem' && !fonte.quadros?.length) return null
  return (
    <div className="pointer-events-none absolute inset-0 flex overflow-hidden">
      {Array.from({ length: n }, (_, k) => {
        const src = fonte.tipo === 'imagem' ? fonte.url : quadroEm(fonte, tempoEm(((k + 0.5) * w) / pps))
        return <img key={k} src={src} alt="" draggable={false} className="h-full flex-none object-cover" style={{ width: w }} />
      })}
    </div>
  )
}

/** Forma de onda: `tempoEm(s)` → tempo do arquivo; `dur` segundos na linha. */
function Onda({ fonte, tempoEm, dur, pps, altura, repetir = false, className = '' }) {
  const picos = fonte?.picos
  if (!picos?.length) return null
  const passo = fonte.passoPicos
  const largura = dur * pps
  if (largura < 3) return null
  const barras = Math.min(3000, Math.max(1, Math.floor(largura / 2.5)))
  const larguraBarra = largura / barras
  const meio = altura / 2
  const n = picos.length
  let d = ''
  for (let k = 0; k < barras; k += 1) {
    const a = tempoEm((k * larguraBarra) / pps)
    const b = tempoEm(((k + 1) * larguraBarra) / pps)
    let b0 = Math.floor(Math.min(a, b) / passo)
    const b1 = Math.max(b0 + 1, Math.floor(Math.max(a, b) / passo))
    let v = 0
    for (let j = 0; b0 < b1 && j < 48; b0 += 1, j += 1) {
      const i = repetir ? ((b0 % n) + n) % n : b0
      if (i >= 0 && i < n && picos[i] > v) v = picos[i]
    }
    const h = Math.max(0.6, v * meio * 0.92)
    const x = (k + 0.5) * larguraBarra
    d += `M${x.toFixed(1)} ${(meio - h).toFixed(1)}V${(meio + h).toFixed(1)}`
  }
  return (
    <svg className={`pointer-events-none absolute left-0 ${className}`} width={largura} height={altura} aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth={Math.max(1, larguraBarra * 0.55)} strokeLinecap="round" />
    </svg>
  )
}

/** Linha do volume por trecho (envelope) por cima do item. */
function Envelope({ pontos, dur, pps, altura, volume = 1 }) {
  if (!pontos?.length) return null
  const ps = [...pontos].sort((a, b) => a.t - b.t)
  const y = (v) => altura - 3 - Math.min(1, (v * volume) / 2) * (altura - 6)
  const d = [`M0 ${y(ps[0].v)}`, ...ps.map((q) => `L${q.t * pps} ${y(q.v)}`), `L${dur * pps} ${y(ps[ps.length - 1].v)}`].join(' ')
  return (
    <svg className="pointer-events-none absolute inset-0 z-10" width={dur * pps} height={altura} aria-hidden="true">
      <path d={d} fill="none" stroke="#facc15" strokeWidth="1.5" />
      {ps.map((q) => (
        <circle key={q.t} cx={q.t * pps} cy={y(q.v)} r="2.5" fill="#facc15" />
      ))}
    </svg>
  )
}

function BotaoLinha({ rotulo, icone, onClick, disabled, children, ativo }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={rotulo}
      aria-pressed={ativo}
      title={rotulo}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[0.8125rem] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-35 ${ativo ? 'bg-acento-suave text-acento' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
    >
      <Icone nome={icone} tamanho={16} />
      {children}
    </button>
  )
}

function AlternarTrilha({ ativo, icone, iconeDesligado, rotulo, onClick }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={rotulo}
      aria-pressed={ativo}
      title={rotulo}
      className={`grid size-6 shrink-0 place-items-center rounded-md transition-colors ${ativo ? 'bg-acento-suave text-acento' : 'text-fraca hover:bg-superficie-2 hover:text-tinta'}`}
    >
      <Icone nome={ativo ? iconeDesligado : icone} tamanho={13} />
    </button>
  )
}

/**
 * Linha do tempo com trilhas: as visuais em cima (a de cima aparece na frente),
 * a principal (clipes em sequência, com transições) e as de áudio embaixo.
 * Zoom (botões, controle ou Ctrl + roda), régua presa, ímã nas bordas, aparar
 * com o trecho escondido à vista, mover entre trilhas do mesmo tipo (sem cobrir
 * outro item), soltar mídia da biblioteca numa trilha.
 *
 * ref: { mover(t, seguir) } — posiciona o cursor sem re-renderizar.
 */
export const LinhaDoTempo = forwardRef(function LinhaDoTempo(
  { p, fontes, selecao, aoSelecionar, aoBuscar, aoMudarClipe, aoMudarCamada, aoMoverCamada, aoMudarTrilha, aoReordenar, aoAdicionar, aoMenu, aoDividir, aoRemover, aoDuplicar, aoPrevia, aoPercorrer, aoSoltarMidia, agora, ima = true, aoIma },
  ref,
) {
  const total = duracaoTotal(p)
  const inicios = iniciosNaLinha(p)
  const rolagem = useRef(null)
  const regua = useRef(null)
  const linhaCursor = useRef(null)
  const pinoCursor = useRef(null)
  const [largVista, setLargVista] = useState(900)
  const [zoom, setZoom] = useState(null)
  const [desloc, setDesloc] = useState(0)
  const [guia, setGuia] = useState(null)
  const [fixos, setFixos] = useState(null)
  const [aparando, setAparando] = useState(null)
  const [arrastando, setArrastando] = useState(null)
  const [reordenando, setReordenando] = useState(null)
  const [soltandoEm, setSoltandoEm] = useState(null) // trilha sob a mídia arrastada da biblioteca
  const ajusteRolagem = useRef(0)
  const ancora = useRef(null)
  const voltarAjuste = useRef(false)
  const previaPendente = useRef(null)
  const cursorTravado = useRef(null)

  useLayoutEffect(() => {
    const el = rolagem.current
    if (!el) return undefined
    const medir = () => setLargVista(el.clientWidth)
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const comprimento = Math.max(total, 0.5)
  const ppsAjuste = Math.max(0.5, (largVista - CAB - 72) / comprimento)
  const ppsMax = Math.max(PPS_MAX, ppsAjuste * 12)
  const pps = zoom ?? ppsAjuste
  const x = (t) => (t + desloc) * pps
  const atual = useRef(null)
  atual.current = { pps, desloc, ppsAjuste, ppsMax }
  // O projeto mais recente (durante um arrasto, uma trilha pode nascer ou sumir).
  const pAtual = useRef(p)
  pAtual.current = p

  const posicao = (i, c) => {
    const dur = duracaoClipe(c)
    if (!fixos) return { left: inicios[i], dur }
    const base = fixos.inicios[i] ?? inicios[i]
    if (c.id === fixos.id) return { left: base + (fixos.dur - dur), dur }
    return { left: base, dur }
  }
  const posicoes = p.clipes.map((c, i) => posicao(i, c))
  const fimClipes = posicoes.reduce((m, q) => Math.max(m, q.left + q.dur), 0)
  let fantasma = null
  if (aparando) {
    const i = p.clipes.findIndex((c) => c.id === aparando.id)
    const c = p.clipes[i]
    const fonte = c && fontes[c.fonte]
    if (c && fonte?.tipo === 'video') {
      const vm = (c.fim - c.inicio) / duracaoClipe(c) // velocidade média
      const escondidoInicio = c.inicio / vm
      const escondidoFim = Math.max(0, ((fonte.duracao ?? c.fim) - c.fim) / vm)
      fantasma = { pos: posicoes[i], antes: c.reverso ? escondidoFim : escondidoInicio, depois: c.reverso ? escondidoInicio : escondidoFim }
    }
  }
  const fimVisual = Math.max(comprimento, fimClipes, fantasma ? fantasma.pos.left + fantasma.pos.dur + fantasma.depois : 0)
  const larguraConteudo = Math.max(largVista - CAB, x(fimVisual) + 110)

  const tempoNoPonto = (clientX, limitar = true) => {
    const r = regua.current.getBoundingClientRect()
    const t = (clientX - r.left) / atual.current.pps - atual.current.desloc
    return limitar ? Math.min(Math.max(0, t), total) : t
  }

  const mover = (t, seguir = false) => {
    const { pps: k, desloc: dl } = atual.current
    const px = ((cursorTravado.current ?? t) + dl) * k
    if (linhaCursor.current) linhaCursor.current.style.transform = `translateX(${CAB + px}px)`
    if (pinoCursor.current) pinoCursor.current.style.transform = `translateX(${px}px)`
    const v = rolagem.current
    if (seguir && v) {
      const vista = v.clientWidth - CAB
      if (px < v.scrollLeft || px > v.scrollLeft + vista - 24) v.scrollLeft = Math.max(0, px - 24)
    }
  }
  useImperativeHandle(ref, () => ({ mover }))

  useLayoutEffect(() => {
    const v = rolagem.current
    if (v && ajusteRolagem.current) {
      v.scrollLeft += ajusteRolagem.current
      ajusteRolagem.current = 0
    }
    if (v && ancora.current) {
      const { t, xTela } = ancora.current
      v.scrollLeft = Math.max(0, (t + desloc) * pps - xTela)
      ancora.current = null
    }
    const pv = previaPendente.current
    if (pv && aoPrevia) {
      previaPendente.current = null
      if (pv.tipo === 'clipe') {
        const i = p.clipes.findIndex((c) => c.id === pv.id)
        if (i >= 0) {
          const ini = inicios[i]
          const dur = duracaoClipe(p.clipes[i])
          cursorTravado.current = pv.lado === 'inicio' ? posicoes[i].left : ini + dur
          aoPrevia(pv.lado === 'inicio' ? ini + 0.001 : Math.max(ini, ini + dur - 0.034))
        }
      } else {
        const cam = p.camadas.find((c) => c.id === pv.id)
        if (cam) {
          cursorTravado.current = pv.lado === 'fim' ? cam.fim : cam.inicio
          aoPrevia(pv.lado === 'fim' ? Math.max(cam.inicio, cam.fim - 0.02) : cam.inicio + 0.001)
        }
      }
    }
    mover(agora())
  })

  const mudarZoom = (novo, t = agora(), xTela) => {
    const { ppsAjuste: a, pps: k, ppsMax: mx } = atual.current
    const v = rolagem.current
    const xt = xTela ?? Math.min(Math.max(0, (t + atual.current.desloc) * k - (v?.scrollLeft ?? 0)), (v?.clientWidth ?? 0) - CAB)
    ancora.current = { t, xTela: xt }
    setZoom(novo <= a * 1.001 ? null : Math.min(mx, novo))
  }

  useEffect(() => {
    const v = rolagem.current
    if (!v) return undefined
    const roda = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const r = v.getBoundingClientRect()
        const xTela = e.clientX - r.left - CAB
        const t = (v.scrollLeft + xTela) / atual.current.pps - atual.current.desloc
        mudarZoom(atual.current.pps * Math.exp(-e.deltaY * 0.0018), t, xTela)
      } else if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        v.scrollLeft += e.deltaY
      }
    }
    v.addEventListener('wheel', roda, { passive: false })
    return () => v.removeEventListener('wheel', roda)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const congelar = () => {
    if (zoom == null) {
      setZoom(pps)
      voltarAjuste.current = true
    }
  }
  const soltar = () => {
    previaPendente.current = null
    if (cursorTravado.current != null) {
      cursorTravado.current = null
      aoPrevia?.(null)
    }
    setGuia(null)
    setFixos(null)
    setAparando(null)
    setArrastando(null)
    setReordenando(null)
    if (voltarAjuste.current) {
      voltarAjuste.current = false
      setZoom(null)
    }
  }

  const grudar = (t, lista, k) => {
    if (!ima) return null
    let melhor = null
    let dist = IMA / k
    for (const q of lista) {
      const d = Math.abs(q - t)
      if (d < dist) {
        dist = d
        melhor = q
      }
    }
    return melhor
  }
  const bordas = (ignorar) => [agora(), 0, total, ...inicios, ...inicios.map((s, i) => s + duracaoClipe(p.clipes[i])), ...p.camadas.filter((c) => c.id !== ignorar).flatMap((c) => [c.inicio, c.fim])]

  const percorrer = (e) => {
    if (e.button !== 0 || !total) return
    aoPercorrer?.(true)
    aoBuscar(tempoNoPonto(e.clientX))
    arrastar(rolagem, e, (_, ev) => aoBuscar(tempoNoPonto(ev.clientX)), () => aoPercorrer?.(false))
  }

  const travada = (id) => (id === 'principal' ? p.principal?.bloqueada : p.trilhas.find((t) => t.id === id)?.bloqueada)

  /* ─── Clipes da trilha principal ──────────────────────────────────────── */

  const aparar = (c, i, lado) => (e) => {
    if (e.button !== 0 || travada('principal')) return
    aoSelecionar({ tipo: 'clipe', id: c.id })
    const fonte = fontes[c.fonte]
    const imagem = fonte?.tipo === 'imagem'
    const c0 = { ...c }
    const k = pps
    const base = inicios[i]
    const durOrig = duracaoClipe(c)
    const vm = (c0.fim - c0.inicio) / durOrig // velocidade média (curva também)
    const max = imagem ? 600 : (fonte?.duracao ?? c.fim)
    const pontoDePartida = lado === 'inicio' ? base : base + durOrig
    const lista = bordas(null).filter((q) => Math.abs(q - pontoDePartida) > 1e-3)
    congelar()
    // No reverso, o começo na linha é o fim do trecho no arquivo.
    const campoInicio = c0.reverso ? 'fim' : 'inicio'
    const escondidoAntes = c0.reverso ? (fonte?.duracao ?? c0.fim) - c0.fim : c0.inicio
    const folga = lado === 'inicio' && !imagem ? Math.max(0, escondidoAntes / vm - base) : 0
    if (folga) {
      setDesloc(folga)
      ajusteRolagem.current += folga * k
    }
    if (lado === 'inicio') setFixos({ inicios: [...inicios], id: c.id, dur: durOrig })
    setAparando({ id: c.id, lado })
    setArrastando(c.id)
    arrastar(
      rolagem,
      e,
      (dx) => {
        const dt = dx / k
        if (lado === 'inicio') {
          let borda = base + dt
          const g = grudar(borda, lista, k)
          setGuia(g)
          if (g != null) borda = g
          const delta = borda - base
          if (imagem) {
            const d = Math.min(Math.max(delta, -base), durOrig - 0.2)
            aoMudarClipe(c.id, { inicio: 0, fim: Math.min(600, durOrig - d) })
          } else if (campoInicio === 'inicio') aoMudarClipe(c.id, { inicio: Math.min(Math.max(0, c0.inicio + delta * vm), c0.fim - 0.1) })
          else aoMudarClipe(c.id, { fim: Math.max(Math.min(max, c0.fim - delta * vm), c0.inicio + 0.1) })
        } else {
          let borda = base + durOrig + dt
          const g = grudar(borda, lista, k)
          setGuia(g)
          if (g != null) borda = g
          const delta = borda - (base + durOrig)
          if (imagem || !c0.reverso) aoMudarClipe(c.id, { fim: Math.max(Math.min(max, c0.fim + delta * (imagem ? 1 : vm)), c0.inicio + 0.1) })
          else aoMudarClipe(c.id, { inicio: Math.min(Math.max(0, c0.inicio - delta * vm), c0.fim - 0.1) })
        }
        if (Math.abs(dx) >= 2) previaPendente.current = { tipo: 'clipe', id: c.id, lado }
      },
      () => {
        if (folga) {
          setDesloc(0)
          ajusteRolagem.current -= folga * k
        }
        soltar()
      },
    )
  }

  /* ─── Itens das outras trilhas ────────────────────────────────────────── */

  /**
   * Trilha (do mesmo tipo) embaixo do ponteiro. Fora delas, uma trilha nova:
   * { id: 'nova:acima' } acima da primeira (ou, para o som, em cima da
   * principal) e { id: 'nova:abaixo' } embaixo da última (ou, para imagem,
   * em cima da principal: vai para trás de tudo).
   */
  const trilhaNoPonto = (clientY, tipo) => {
    const q = pAtual.current
    const linhas = [...(rolagem.current?.querySelectorAll('[data-trilha]') ?? [])]
    const doTipo = linhas.filter((el) => q.trilhas.find((x) => x.id === el.getAttribute('data-trilha'))?.tipo === tipo)
    for (const el of linhas) {
      const r = el.getBoundingClientRect()
      if (clientY >= r.top && clientY < r.bottom) {
        const id = el.getAttribute('data-trilha')
        if (id === 'principal') return { id: tipo === 'visual' ? 'nova:abaixo' : 'nova:acima', nova: true }
        const t = q.trilhas.find((x) => x.id === id)
        return t && t.tipo === tipo ? t : null
      }
    }
    if (!doTipo.length) return null
    if (tipo === 'visual' && clientY < doTipo[0].getBoundingClientRect().top) return { id: 'nova:acima', nova: true }
    if (tipo === 'audio' && clientY >= doTipo[doTipo.length - 1].getBoundingClientRect().bottom) return { id: 'nova:abaixo', nova: true }
    return null
  }

  /** Limites para mover sem cobrir os vizinhos da trilha. */
  const vizinhos = (trilha, id, inicio) => {
    let antes = 0
    let depois = Infinity
    for (const c of p.camadas) {
      if (c.trilha !== trilha || c.id === id) continue
      if (c.fim <= inicio + 1e-3) antes = Math.max(antes, c.fim)
      else if (c.inicio >= inicio - 1e-3) depois = Math.min(depois, c.inicio)
    }
    return { antes, depois }
  }

  const moverCamada = (cam, modo) => (e) => {
    if (e.button !== 0) return
    aoSelecionar({ tipo: 'camada', id: cam.id })
    if (travada(cam.trilha)) return
    const c0 = { ...cam }
    const k = pps
    const lista = bordas(cam.id)
    const fonte = fontes[cam.fonte]
    const temCorte = cam.tipo === 'video' || cam.tipo === 'audio'
    const vel = cam.velocidade || 1
    const viz = vizinhos(cam.trilha, cam.id, cam.inicio)
    congelar()
    setArrastando(cam.id)
    const ladoPrevia = modo === 'fim' ? 'fim' : 'inicio'
    let trilhaAlvo = cam.trilha
    arrastar(
      rolagem,
      e,
      (dx, ev) => {
        const dt = dx / k
        if (modo === 'mover') {
          const d = c0.fim - c0.inicio
          // Outra trilha do mesmo tipo embaixo do mouse (ou uma nova, fora delas)?
          const q = pAtual.current
          const tipoTrilha = q.trilhas.find((t) => t.id === c0.trilha)?.tipo ?? p.trilhas.find((t) => t.id === c0.trilha)?.tipo
          const alvo = ev.clientY != null ? trilhaNoPonto(ev.clientY, tipoTrilha) : null
          let inicio = c0.inicio + dt
          const gi = grudar(inicio, lista, k)
          const gf = grudar(inicio + d, lista, k)
          if (gi != null && (gf == null || Math.abs(gi - inicio) <= Math.abs(gf - inicio - d))) inicio = gi
          else if (gf != null) inicio = gf - d
          setGuia(gi != null && inicio === gi ? gi : gf != null && inicio === gf - d ? gf : null)
          inicio = Math.max(0, inicio)
          if (alvo?.nova) trilhaAlvo = alvo.id
          else if (alvo && alvo.id !== c0.trilha && !alvo.bloqueada && cabeNaTrilha(q, alvo.id, inicio, inicio + d, cam.id)) trilhaAlvo = alvo.id
          else if (alvo && alvo.id === c0.trilha) trilhaAlvo = c0.trilha
          if (trilhaAlvo === c0.trilha) {
            // Na mesma trilha: para encostado no vizinho.
            inicio = Math.min(Math.max(viz.antes, inicio), viz.depois - d)
            if (viz.depois - viz.antes < d) inicio = c0.inicio
          } else if (!String(trilhaAlvo).startsWith('nova:') && !cabeNaTrilha(q, trilhaAlvo, inicio, inicio + d, cam.id)) trilhaAlvo = c0.trilha
          aoMoverCamada(cam.id, { inicio, fim: inicio + d, trilha: trilhaAlvo })
        } else if (modo === 'inicio') {
          let t = c0.inicio + dt
          const g = grudar(t, lista, k)
          setGuia(g)
          if (g != null) t = g
          // Vídeo/áudio: não começa antes do começo do arquivo.
          const minimo = temCorte && !c0.reverso && !c0.repetir ? c0.inicio - (c0.corte ?? 0) / vel : 0
          t = Math.min(Math.max(Math.max(0, minimo, viz.antes), t), c0.fim - 0.2)
          const d = { inicio: t }
          if (temCorte && !c0.reverso) d.corte = Math.max(0, (c0.corte ?? 0) + (t - c0.inicio) * vel)
          aoMudarCamada(cam.id, d)
        } else {
          let t = c0.fim + dt
          const g = grudar(t, lista, k)
          setGuia(g)
          if (g != null) t = g
          const maximo = temCorte && !c0.repetir && fonte?.duracao ? c0.inicio + (fonte.duracao - (c0.corte ?? 0)) / vel : Infinity
          aoMudarCamada(cam.id, { fim: Math.max(Math.min(t, maximo, viz.depois), c0.inicio + 0.2) })
        }
        if (Math.abs(dx) >= 2 && modo !== 'mover') previaPendente.current = { tipo: 'camada', id: cam.id, lado: ladoPrevia }
      },
      soltar,
    )
  }

  const menu = (alvo) => (e) => {
    e.preventDefault()
    e.stopPropagation()
    aoMenu(e, { ...alvo, t: regua.current ? tempoNoPonto(e.clientX) : 0 })
  }

  /* ─── Soltar mídia da biblioteca ──────────────────────────────────────── */

  const soltura = (trilha) => ({
    onDragOver: (e) => {
      if (!e.dataTransfer.types.includes(TIPO_MIDIA)) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      if (soltandoEm !== trilha) setSoltandoEm(trilha)
    },
    onDragLeave: () => setSoltandoEm((s) => (s === trilha ? null : s)),
    onDrop: (e) => {
      const id = e.dataTransfer.getData(TIPO_MIDIA)
      setSoltandoEm(null)
      if (!id) return
      e.preventDefault()
      e.stopPropagation()
      aoSoltarMidia?.({ fonte: id, trilha, t: tempoNoPonto(e.clientX, false) })
    },
  })

  /* ─── Desenho ─────────────────────────────────────────────────────────── */

  const passo = passoRegua(pps)
  const sub = passo / (passo >= 1 && passo % 5 === 0 ? 5 : 2)
  const marcas = []
  const inicioRegua = -Math.floor(desloc / passo) * passo
  for (let t = inicioRegua; x(t) <= larguraConteudo && marcas.length < 4000; t += sub) marcas.push(Math.round(t * 1000) / 1000)

  const cabecalho = 'sticky left-0 z-30 flex shrink-0 items-center gap-1 border-r border-b border-borda bg-superficie px-2 text-[0.6875rem] font-semibold text-fraca'
  const largura = { width: larguraConteudo }
  const sliderMax = Math.log(ppsMax / ppsAjuste)
  const valorSlider = sliderMax > 0 ? Math.round((Math.log(pps / ppsAjuste) / sliderMax) * 100) : 0
  const selTem = selecao && (selecao.tipo === 'clipe' || selecao.tipo === 'camada')

  const visuais = p.trilhas.filter((tr) => tr.tipo === 'visual')
  const sons = p.trilhas.filter((tr) => tr.tipo === 'audio')

  const cabecalhoTrilha = (tr) => (
    <div
      className={`${cabecalho} ${selecao?.tipo === 'trilha' && selecao.id === tr.id ? 'text-tinta' : ''}`}
      style={{ width: CAB, height: ALTURA[tr.tipo] }}
      onContextMenu={menu({ tipo: 'trilha', id: tr.id })}
      onClick={() => aoSelecionar({ tipo: 'trilha', id: tr.id })}
      title={tr.nome}
      data-cabecalho-trilha={tr.id}
    >
      <Icone nome={PAPEIS[tr.papel]?.icone ?? 'camadas'} tamanho={13} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{tr.nome}</span>
      {tr.tipo === 'visual' ? <AlternarTrilha ativo={tr.oculta} icone="ver" iconeDesligado="verNao" rotulo={tr.oculta ? t('Mostrar a trilha') : t('Esconder a trilha')} onClick={() => aoMudarTrilha(tr.id, { oculta: !tr.oculta })} /> : <AlternarTrilha ativo={tr.muda} icone="volume" iconeDesligado="semAudio" rotulo={tr.muda ? t('Ativar o som da trilha') : t('Silenciar a trilha')} onClick={() => aoMudarTrilha(tr.id, { muda: !tr.muda })} />}
      <AlternarTrilha ativo={tr.bloqueada} icone="desbloquear" iconeDesligado="bloquear" rotulo={tr.bloqueada ? t('Destravar a trilha') : t('Travar a trilha (nada muda nela)')} onClick={() => aoMudarTrilha(tr.id, { bloqueada: !tr.bloqueada })} />
    </div>
  )

  const item = (cam, alturaTrilha) => {
    const sel = selecao?.tipo === 'camada' && selecao.id === cam.id
    const fonte = fontes[cam.fonte]
    const nome = cam.tipo === 'texto' ? cam.texto?.split('\n')[0] || t('Texto') : cam.rotulo || (fonte?.arquivo.name ?? t(NOMES[cam.tipo]))
    const dur = Math.max(0.05, cam.fim - cam.inicio)
    const w = Math.max(6, dur * pps)
    const vel = cam.velocidade || 1
    const tempoEm = (s) => {
      const a = (cam.reverso ? dur - s : s) * vel
      const disp = (fonte?.duracao ?? Infinity) - (cam.corte ?? 0)
      return (cam.corte ?? 0) + (cam.repetir && Number.isFinite(disp) && disp > 0 ? a % disp : a)
    }
    const miniatura = cam.tipo === 'imagem' ? fonte?.url : null
    const travadaT = travada(cam.trilha)
    return (
      <div
        key={cam.id}
        role="button"
        tabIndex={0}
        aria-label={`${t(NOMES[cam.tipo])}: ${nome}`}
        aria-pressed={sel}
        data-item={cam.id}
        onPointerDown={moverCamada(cam, 'mover')}
        onContextMenu={menu({ tipo: 'camada', id: cam.id })}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && aoSelecionar({ tipo: 'camada', id: cam.id })}
        className={`group absolute top-1 bottom-1 flex items-center gap-1.5 overflow-hidden rounded-md pr-3.5 pl-3.5 text-[0.6875rem] font-semibold text-white ${travadaT ? 'cursor-not-allowed opacity-70' : 'cursor-grab active:cursor-grabbing'} ${sel ? 'z-10 ring-2 ring-white' : 'ring-1 ring-black/15'} ${cam.oculta ? 'opacity-50' : ''}`}
        style={{ left: x(cam.inicio), width: w, backgroundColor: CORES[cam.tipo] }}
      >
        {cam.tipo === 'video' && fonte?.quadros?.length ? <Filme fonte={fonte} tempoEm={tempoEm} largura={w} pps={pps} altura={alturaTrilha - 8} /> : null}
        {(cam.tipo === 'audio' || (cam.tipo === 'video' && (cam.volume ?? 0) > 0)) && fonte?.picos ? (
          <div className={`pointer-events-none absolute inset-x-0 bottom-0 text-white/75 ${cam.tipo === 'audio' ? 'top-0' : 'h-3 bg-black/50'}`}>
            <Onda fonte={fonte} tempoEm={tempoEm} dur={dur} pps={pps} altura={cam.tipo === 'audio' ? alturaTrilha - 8 : 12} repetir={cam.repetir} className="top-0" />
          </div>
        ) : null}
        <Envelope pontos={cam.envelope} dur={dur} pps={pps} altura={alturaTrilha - 8} volume={cam.volume ?? 1} />
        {miniatura ? <img src={miniatura} alt="" draggable={false} className="pointer-events-none relative h-5 w-7 shrink-0 rounded-sm object-cover" /> : <Icone nome={ICONES[cam.tipo]} tamanho={12} className="pointer-events-none relative shrink-0 opacity-80" />}
        <span className="pointer-events-none relative truncate rounded bg-black/30 px-1">
          {nome}
          {vel !== 1 ? ` · ${vel.toLocaleString(tagIdioma())}×` : ''}
          {cam.reverso ? ` · ${t('reverso')}` : ''}
          {cam.repetir ? ` · ${t('loop')}` : ''}
          {cam.ducking ? ` · ${t('ducking')}` : ''}
        </span>
        <span onPointerDown={moverCamada(cam, 'inicio')} className={`absolute inset-y-0 left-0 z-20 grid w-3 cursor-ew-resize place-items-center bg-black/35 ${sel ? '' : 'opacity-0 group-hover:opacity-100'}`} aria-label={t('Início do item')}>
          <span className="h-3.5 w-0.5 rounded-full bg-white/90" />
        </span>
        <span onPointerDown={moverCamada(cam, 'fim')} className={`absolute inset-y-0 right-0 z-20 grid w-3 cursor-ew-resize place-items-center bg-black/35 ${sel ? '' : 'opacity-0 group-hover:opacity-100'}`} aria-label={t('Fim do item')}>
          <span className="h-3.5 w-0.5 rounded-full bg-white/90" />
        </span>
        {arrastando === cam.id ? <span className="pointer-events-none absolute right-4 z-20 rounded bg-black/70 px-1 text-[0.625rem] font-bold tabular-nums">{tempo(dur)}</span> : null}
      </div>
    )
  }

  const linhaTrilha = (tr) => (
    <div key={tr.id} className="flex" data-trilha={tr.id}>
      {cabecalhoTrilha(tr)}
      <div className={`relative cursor-pointer border-b border-borda/60 ${soltandoEm === tr.id ? 'bg-acento/10' : tr.oculta || tr.muda ? 'bg-superficie-2/60' : ''}`} style={{ ...largura, height: ALTURA[tr.tipo] }} onPointerDown={percorrer} {...soltura(tr.id)}>
        {p.camadas.filter((c) => c.trilha === tr.id).map((c) => item(c, ALTURA[tr.tipo]))}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-0 flex-col" onContextMenu={menu({ tipo: 'linha' })}>
      <div className="flex items-center gap-1 border-b border-borda px-3 py-1">
        <BotaoLinha rotulo={t('Dividir no cursor (S)')} icone="separar" onClick={aoDividir} disabled={!total}>
          <span className="max-md:hidden">{t('Dividir')}</span>
        </BotaoLinha>
        <BotaoLinha rotulo={t('Duplicar selecionado (Ctrl+D)')} icone="copiar" onClick={() => aoDuplicar(selecao)} disabled={!selTem}>
          <span className="max-md:hidden">{t('Duplicar')}</span>
        </BotaoLinha>
        <BotaoLinha rotulo={t('Excluir selecionado (Delete)')} icone="apagar" onClick={() => aoRemover(selecao)} disabled={!selTem && selecao?.tipo !== 'transicao'}>
          <span className="max-md:hidden">{t('Excluir')}</span>
        </BotaoLinha>
        <BotaoLinha rotulo={ima ? t('Ímã ligado: as bordas grudam no cursor e nos outros itens') : t('Ímã desligado')} icone="regua" onClick={() => aoIma?.(!ima)} ativo={ima} />
        <span className="ml-2 text-xs text-fraca tabular-nums max-lg:hidden">{total ? `${tempo(total)} · ${tn(p.clipes.length, '{n} clipe', '{n} clipes')} · ${tn(p.camadas.length, '{n} item', '{n} itens')}` : ''}</span>
        <div className="ml-auto flex items-center gap-1">
          <BotaoLinha rotulo={t('Diminuir zoom')} icone="zoomMenos" onClick={() => mudarZoom(pps / 1.6)} disabled={zoom == null} />
          <input type="range" min={0} max={100} value={valorSlider} disabled={sliderMax <= 0} onChange={(e) => mudarZoom(ppsAjuste * Math.exp((Number(e.target.value) / 100) * sliderMax))} aria-label={t('Zoom da linha do tempo')} className="w-24 accent-[var(--color-acento)] sm:w-32" />
          <BotaoLinha rotulo={t('Aumentar zoom')} icone="zoomMais" onClick={() => mudarZoom(pps * 1.6)} disabled={pps >= ppsMax - 0.01} />
          <BotaoLinha rotulo={t('Ajustar à largura')} icone="encaixar" onClick={() => mudarZoom(0)} disabled={zoom == null} />
        </div>
      </div>

      <div ref={rolagem} className="rolagem-fina relative min-h-0 flex-1 overflow-auto [overflow-anchor:none]" data-linha-do-tempo="">
        <div className="relative" style={{ width: CAB + larguraConteudo }}>
          {/* Régua */}
          <div className="sticky top-0 z-40 flex h-7 border-b border-borda bg-superficie">
            <div className="sticky left-0 z-50 shrink-0 border-r border-borda bg-superficie" style={{ width: CAB }} />
            <div ref={regua} data-regua="" data-manter-selecao="" className="relative h-full cursor-pointer" style={largura} onPointerDown={percorrer}>
              {marcas.map((t) => {
                const principal = Math.abs(t / passo - Math.round(t / passo)) < 1e-6
                return (
                  <span key={t} className="pointer-events-none absolute top-0 h-full" style={{ left: x(t) }}>
                    <span className={`absolute bottom-0 left-0 w-px ${principal ? 'h-2.5 bg-fraca/70' : 'h-1.5 bg-borda-forte'}`} />
                    {principal && t >= 0 ? <span className="absolute top-1 left-1 text-[0.625rem] whitespace-nowrap text-fraca tabular-nums">{rotuloTempo(t, passo)}</span> : null}
                  </span>
                )
              })}
              {total ? (
                <div ref={pinoCursor} className="absolute top-0 left-0 z-10 h-full w-3 -translate-x-1/2 cursor-ew-resize" onPointerDown={percorrer} aria-hidden="true">
                  <span className="absolute top-0 left-0 h-3.5 w-3 rounded-b-[4px] bg-tinta [clip-path:polygon(0_0,100%_0,100%_60%,50%_100%,0_60%)]" />
                </div>
              ) : null}
            </div>
          </div>

          <div className="relative">
            {visuais.map(linhaTrilha)}

            {/* Trilha principal */}
            <div className="flex" data-trilha="principal">
              <div className={`${cabecalho} text-tinta`} style={{ width: CAB, height: ALTURA.principal }} onContextMenu={menu({ tipo: 'linha' })} title={t('Trilha principal: os clipes tocam um depois do outro')}>
                <Icone nome="filme" tamanho={13} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{t('Principal')}</span>
                <AlternarTrilha ativo={p.principal?.oculta} icone="ver" iconeDesligado="verNao" rotulo={p.principal?.oculta ? t('Mostrar a trilha principal') : t('Esconder a trilha principal')} onClick={() => aoMudarTrilha('principal', { oculta: !p.principal?.oculta })} />
                <AlternarTrilha ativo={p.principal?.muda} icone="volume" iconeDesligado="semAudio" rotulo={p.principal?.muda ? t('Ativar o som dos clipes') : t('Silenciar os clipes')} onClick={() => aoMudarTrilha('principal', { muda: !p.principal?.muda })} />
                <AlternarTrilha ativo={p.principal?.bloqueada} icone="desbloquear" iconeDesligado="bloquear" rotulo={p.principal?.bloqueada ? t('Destravar a trilha principal') : t('Travar a trilha principal')} onClick={() => aoMudarTrilha('principal', { bloqueada: !p.principal?.bloqueada })} />
              </div>
              <div className={`relative cursor-pointer border-b border-borda/60 ${soltandoEm === 'principal' ? 'bg-acento/10' : p.principal?.oculta ? 'bg-superficie-2/60' : ''}`} style={{ ...largura, height: ALTURA.principal }} onPointerDown={percorrer} {...soltura('principal')}>
                {p.clipes.length ? null : (
                  <p className="pointer-events-none absolute inset-y-1.5 left-2 flex items-center rounded-lg border border-dashed border-borda px-4 text-xs text-fraca" style={{ width: Math.max(220, largVista - CAB - 120) }}>
                    {t('Vídeos, imagens e GIFs aparecem aqui, em sequência')}
                  </p>
                )}
                {fantasma && fantasma.antes > 0.02 ? (
                  <div className="pointer-events-none absolute top-1.5 bottom-1.5 z-20 flex items-center justify-end overflow-hidden rounded-lg border-2 border-dashed border-acento/70 bg-acento/15 pr-1.5 text-[0.625rem] font-bold text-acento tabular-nums" style={{ left: x(fantasma.pos.left - fantasma.antes), width: fantasma.antes * pps }}>
                    +{tempo(fantasma.antes)}
                  </div>
                ) : null}
                {fantasma && fantasma.depois > 0.02 ? (
                  <div className="pointer-events-none absolute top-1.5 bottom-1.5 z-20 flex items-center overflow-hidden rounded-lg border-2 border-dashed border-acento/70 bg-acento/15 pl-1.5 text-[0.625rem] font-bold text-acento tabular-nums" style={{ left: x(fantasma.pos.left + fantasma.pos.dur), width: fantasma.depois * pps }}>
                    +{tempo(fantasma.depois)}
                  </div>
                ) : null}

                {p.clipes.map((c, i) => {
                  const fonte = fontes[c.fonte]
                  const sel = selecao?.tipo === 'clipe' && selecao.id === c.id
                  const pos = posicoes[i]
                  const larguraClipe = Math.max(4, pos.dur * pps - 3)
                  const vm = (c.fim - c.inicio) / duracaoClipe(c)
                  const escondidoInicio = fonte?.tipo === 'video' ? (c.reverso ? (fonte.duracao ?? c.fim) - c.fim : c.inicio) : 0
                  const escondidoFim = fonte?.tipo === 'video' ? (c.reverso ? c.inicio : (fonte.duracao ?? c.fim) - c.fim) : 0
                  const movendo = reordenando?.id === c.id
                  const largo = larguraClipe > 110
                  const curva = Array.isArray(c.curva) && c.curva.length > 1
                  const temSom = fonte?.tipo === 'video' && fonte.picos && !c.mudo
                  return (
                    <div
                      key={c.id}
                      role="button"
                      tabIndex={0}
                      aria-label={t('Clipe {n}: {nome}', { n: i + 1, nome: fonte?.arquivo.name })}
                      aria-pressed={sel}
                      data-clipe={c.id}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return
                        aoSelecionar({ tipo: 'clipe', id: c.id })
                        const t0 = tempoNoPonto(e.clientX)
                        if (travada('principal')) {
                          aoBuscar(t0)
                          return
                        }
                        let modo = null
                        const meios = p.clipes.map((y, j) => ({ id: y.id, meio: inicios[j] + duracaoClipe(y) / 2 }))
                        const destinoEm = (clientX) => meios.filter((m) => m.id !== c.id && m.meio < tempoNoPonto(clientX, false)).length
                        arrastar(
                          rolagem,
                          e,
                          (dx, ev) => {
                            if (!modo && Math.abs(dx) > 6 && p.clipes.length > 1) {
                              modo = 'reordenar'
                              congelar()
                            }
                            if (modo) setReordenando({ id: c.id, dx, destino: destinoEm(ev.clientX) })
                          },
                          (ev) => {
                            if (modo) {
                              const d = destinoEm(ev?.clientX ?? e.clientX)
                              soltar()
                              if (d !== i) aoReordenar(c.id, d)
                            } else aoBuscar(t0)
                          },
                        )
                      }}
                      onContextMenu={menu({ tipo: 'clipe', id: c.id })}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && aoSelecionar({ tipo: 'clipe', id: c.id })}
                      className={`group absolute top-1.5 bottom-1.5 overflow-hidden rounded-lg bg-superficie-3 ${movendo ? 'z-30 cursor-grabbing opacity-90 shadow-[0_10px_28px_-6px_rgb(0_0_0/0.7)] ring-2 ring-acento' : sel ? 'z-10 ring-2 ring-white' : 'ring-1 ring-black/20 hover:ring-2 hover:ring-borda-forte'}`}
                      style={{ left: x(pos.left) + 1.5, width: larguraClipe, transform: movendo ? `translateX(${reordenando.dx}px)` : undefined }}
                    >
                      <Filme fonte={fonte} tempoEm={(s) => tempoNoArquivo(c, s)} largura={larguraClipe} pps={pps} />
                      {temSom ? (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3.5 bg-black/55 text-white/80">
                          <Onda fonte={fonte} tempoEm={(s) => tempoNoArquivo(c, s)} dur={pos.dur} pps={pps} altura={14} className="top-0" />
                        </div>
                      ) : null}
                      <Envelope pontos={c.envelope} dur={pos.dur} pps={pps} altura={ALTURA_CLIPE} volume={c.volume ?? 1} />
                      {escondidoInicio > 0.05 ? (
                        <>
                          <span className="pointer-events-none absolute inset-y-0 left-3.5 w-1 bg-[repeating-linear-gradient(180deg,white_0_3px,transparent_3px_6px)] opacity-80" />
                          <button
                            type="button"
                            className="absolute top-0.5 left-5 z-20 rounded bg-black/75 px-1.5 py-px text-[0.625rem] font-bold text-white tabular-nums transition-colors hover:bg-acento"
                            title={t('Trecho escondido antes. Clique para trazer tudo de volta (ou arraste a ponta para a esquerda)')}
                            aria-label={t('Restaurar o começo: {tempo} escondidos', { tempo: tempo(escondidoInicio / vm) })}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation()
                              aoMudarClipe(c.id, c.reverso ? { fim: fonte.duracao ?? c.fim } : { inicio: 0 })
                            }}
                          >
                            ‹ {tempo(escondidoInicio / vm)}
                          </button>
                        </>
                      ) : null}
                      {escondidoFim > 0.05 ? (
                        <>
                          <span className="pointer-events-none absolute inset-y-0 right-3.5 w-1 bg-[repeating-linear-gradient(180deg,white_0_3px,transparent_3px_6px)] opacity-80" />
                          <button
                            type="button"
                            className="absolute top-0.5 right-5 z-20 rounded bg-black/75 px-1.5 py-px text-[0.625rem] font-bold text-white tabular-nums transition-colors hover:bg-acento"
                            title={t('Trecho escondido depois. Clique para trazer tudo de volta (ou arraste a ponta para a direita)')}
                            aria-label={t('Restaurar o fim: {tempo} escondidos', { tempo: tempo(escondidoFim / vm) })}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation()
                              aoMudarClipe(c.id, c.reverso ? { inicio: 0 } : { fim: fonte.duracao ?? c.fim })
                            }}
                          >
                            {tempo(escondidoFim / vm)} ›
                          </button>
                        </>
                      ) : null}
                      <span className={`pointer-events-none absolute left-4 max-w-[calc(100%-2rem)] truncate rounded bg-black/65 px-1 text-[0.625rem] font-semibold text-white tabular-nums ${temSom ? 'bottom-4' : 'bottom-1'}`}>
                        {largo && fonte ? `${fonte.arquivo.name} · ` : ''}
                        {fonte?.tipo === 'imagem' ? `${t('imagem')} · ` : ''}
                        {curva ? `${t('curva')} · ` : c.velocidade !== 1 ? `${c.velocidade.toLocaleString(tagIdioma())}× · ` : ''}
                        {c.reverso ? `${t('reverso')} · ` : ''}
                        {c.mudo ? `${t('mudo')} · ` : ''}
                        {c.efeitos?.length ? 'fx · ' : ''}
                        {tempo(pos.dur)}
                      </span>
                      <span onPointerDown={aparar(c, i, 'inicio')} title={t('Arraste para aparar')} className={`absolute inset-y-0 left-0 z-10 grid w-3.5 cursor-ew-resize place-items-center rounded-l-lg ${sel ? 'bg-white' : 'bg-white/85 opacity-0 group-hover:opacity-100'}`} aria-label={t('Aparar o início')}>
                        <span className="h-5 w-0.5 rounded-full bg-black/45" />
                      </span>
                      <span onPointerDown={aparar(c, i, 'fim')} title={t('Arraste para aparar')} className={`absolute inset-y-0 right-0 z-10 grid w-3.5 cursor-ew-resize place-items-center rounded-r-lg ${sel ? 'bg-white' : 'bg-white/85 opacity-0 group-hover:opacity-100'}`} aria-label={t('Aparar o fim')}>
                        <span className="h-5 w-0.5 rounded-full bg-black/45" />
                      </span>
                      {arrastando === c.id && aparando ? <span className="pointer-events-none absolute top-1 left-1/2 z-20 -translate-x-1/2 rounded bg-black/80 px-1.5 py-0.5 text-[0.6875rem] font-bold text-white tabular-nums">{tempo(pos.dur)}</span> : null}
                    </div>
                  )
                })}

                {!reordenando && !aparando
                  ? p.clipes.slice(0, -1).map((c, i) => {
                      const d = duracaoTransicao(p, i)
                      const sel = selecao?.tipo === 'transicao' && selecao.id === c.id
                      const nome = d > 0 ? transicaoInfo(c.transicao.tipo)?.rotulo : null
                      return (
                        <div key={`t${c.id}`}>
                          {d > 0 ? <div className="pointer-events-none absolute top-1.5 bottom-1.5 z-20 rounded-md bg-[repeating-linear-gradient(135deg,rgb(255_255_255/0.28)_0_4px,transparent_4px_8px)] ring-1 ring-white/50" style={{ left: x(posicoes[i + 1].left), width: d * pps }} /> : null}
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => aoSelecionar({ tipo: 'transicao', id: c.id })}
                            aria-label={t('Transição entre o clipe {a} e o {b}', { a: i + 1, b: i + 2 })}
                            title={nome ? t('Transição: {nome} ({duracao})', { nome: t(nome), duracao: tempo(d) }) : t('Adicionar transição')}
                            data-transicao={c.id}
                            className={`absolute top-1/2 z-30 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-md border-2 border-white shadow-md transition-[opacity,transform] hover:scale-110 ${d > 0 || sel ? 'bg-acento text-white' : 'bg-black/70 text-white opacity-75 hover:opacity-100'} ${sel ? 'ring-2 ring-acento ring-offset-2 ring-offset-superficie' : ''}`}
                            style={{ left: x(posicoes[i + 1].left + d / 2) }}
                          >
                            <Icone nome="transicao" tamanho={12} />
                          </button>
                        </div>
                      )
                    })
                  : null}

                {reordenando
                  ? (() => {
                      const outros = p.clipes.map((y, j) => ({ y, j })).filter(({ y }) => y.id !== reordenando.id)
                      const antes = outros[reordenando.destino - 1]
                      const em = antes ? inicios[antes.j] + duracaoClipe(antes.y) : 0
                      return <div className="pointer-events-none absolute inset-y-0 z-40 w-1 -translate-x-1/2 rounded-full bg-acento shadow-[0_0_10px_var(--color-acento)]" style={{ left: x(em) }} />
                    })()
                  : null}

                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={aoAdicionar}
                  aria-label={t('Adicionar vídeo, imagem ou GIF')}
                  title={t('Adicionar vídeo, imagem ou GIF ao fim')}
                  className="absolute top-1/2 grid h-[3.25rem] w-11 -translate-y-1/2 place-items-center rounded-lg border-2 border-dashed border-borda-forte bg-superficie text-suave transition-colors hover:border-acento hover:bg-acento-suave hover:text-acento"
                  style={{ left: p.clipes.length ? x(fimClipes) + 8 : Math.max(240, largVista - CAB - 100) }}
                >
                  <Icone nome="mais" tamanho={20} />
                </button>
              </div>
            </div>

            {sons.map(linhaTrilha)}

            {total ? <div ref={linhaCursor} data-cursor="" className="pointer-events-none absolute inset-y-0 left-0 z-20 w-0.5 -translate-x-1/2 bg-tinta" /> : null}
            {guia != null ? <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 -translate-x-1/2 bg-acento shadow-[0_0_8px_var(--color-acento)]" style={{ left: CAB + x(guia) }} /> : null}
          </div>
        </div>
      </div>
    </div>
  )
})
