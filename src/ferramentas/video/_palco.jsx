import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { CamadaNoPalco } from './_camada'
import { volumeNoEnvelope } from './_motor/audio'
import { ativa, clipeNativo, cssDoClipe, desenharQuadro, tempoDaCamada, usosNoTempo } from './_motor/compor'
import { QuadrosDoArrasto, TelaDoArrasto } from './_motor/arrasto'
import { QuadrosReversos } from './_motor/reverso'
import { PADRAO_AUDIO, PADRAO_ENQUADRO, caixaDoClipe, duracaoClipe, enquadroDoClipe, iniciosNaLinha, localizar, tamanhoDoClipe, velocidadeNoClipe } from './_projeto'

/*
 * Prévia do editor de vídeo. No caso comum (vídeo sem efeito de pixel), o
 * próprio <video> do clipe aparece no palco, posicionado em CSS com as mesmas
 * contas da exportação, e um canvas transparente por cima desenha as camadas
 * (texto, imagens, formas) — o navegador mostra o vídeo nítido e leve.
 * Arrastando a régua, uma borda ou um item com o vídeo parado, o quadro exato
 * vem do decodificador do arrasto (./_motor/arrasto.js), num canvas WebGL por
 * cima do <video>, até o <video> chegar ao ponto. Quando o quadro precisa
 * de pixel (transição, chroma key, filtros/efeitos, reverso…), o canvas
 * desenha tudo pelo MESMO compositor da exportação (./_motor/compor.js).
 * Os <video> seguem um relógio próprio (performance.now): cada clipe/camada
 * toca no tempo e na velocidade certos (curvas também); trechos ao contrário
 * vêm do WebCodecs. Por cima ficam só as alças (camadas, recorte e ajuste do clipe).
 *
 * Som: o arquivo "tratado" (montado pelo ffmpeg, igual ao da exportação) toca
 * sincronizado quando está pronto; enquanto isso, o som dos próprios <video>/<audio>.
 */

const limitar = (v, a, b) => Math.min(b, Math.max(a, v))
const QUALIDADE = { alta: 1, media: 0.6, baixa: 0.35 }

function arrastar(e, mover, fim) {
  e.preventDefault()
  e.stopPropagation()
  const alvo = e.currentTarget
  try {
    alvo.setPointerCapture(e.pointerId)
  } catch {
    /* evento sintético */
  }
  const x0 = e.clientX
  const y0 = e.clientY
  const aoMover = (ev) => mover(ev.clientX - x0, ev.clientY - y0, ev)
  const soltar = () => {
    alvo.removeEventListener('pointermove', aoMover)
    alvo.removeEventListener('pointerup', soltar)
    alvo.removeEventListener('pointercancel', soltar)
    fim?.()
  }
  alvo.addEventListener('pointermove', aoMover)
  alvo.addEventListener('pointerup', soltar)
  alvo.addEventListener('pointercancel', soltar)
}

/** O clipe na tela (Transformar): arrastar move, os cantos dão zoom, a alça de cima gira. */
function AjusteClipe({ caixa: b, palco, enquadro, angulo, aoMudar, aoGirar, aoGuias }) {
  const mover = (e) => {
    const e0 = { ...enquadro }
    arrastar(
      e,
      (dx, dy) => {
        let x = e0.x + dx / palco.w
        let y = e0.y + dy / palco.h
        const gx = Math.abs(x) < 8 / palco.w
        const gy = Math.abs(y) < 8 / palco.h
        if (gx) x = 0
        if (gy) y = 0
        aoGuias({ v: gx, h: gy })
        aoMudar({ ...e0, x: Math.round(x * 1e4) / 1e4, y: Math.round(y * 1e4) / 1e4 })
      },
      () => aoGuias(null),
    )
  }
  const zoom = (e) => {
    const e0 = { ...enquadro }
    const area = e.currentTarget.closest('[data-palco]').getBoundingClientRect()
    const cx = area.left + b.x + b.w / 2
    const cy = area.top + b.y + b.h / 2
    const d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1
    arrastar(e, (dx, dy) => {
      const d = Math.hypot(e.clientX + dx - cx, e.clientY + dy - cy)
      aoMudar({ ...e0, zoom: Math.round(limitar((e0.zoom * d) / d0, 0.1, 5) * 100) / 100 })
    })
  }
  const girar = (e) => {
    const area = e.currentTarget.closest('[data-palco]').getBoundingClientRect()
    const cx = area.left + b.x + b.w / 2
    const cy = area.top + b.y + b.h / 2
    arrastar(e, (_, __, ev) => {
      let a = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90
      if (a > 180) a -= 360
      const reto = Math.round(a / 90) * 90
      if (Math.abs(a - reto) < 4) a = reto
      aoGirar(Math.round(a))
    })
  }
  return (
    <div
      role="group"
      aria-label="Ajustar o clipe na tela"
      title="Arraste para mover; puxe os cantos para dar zoom; a alça de cima gira"
      onPointerDown={(e) => e.button === 0 && mover(e)}
      className="absolute z-10 cursor-move outline-2 outline-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)]"
      style={{ left: b.x, top: b.y, width: b.w, height: b.h, transform: angulo ? `rotate(${angulo}deg)` : undefined }}
      data-ajuste-clipe=""
    >
      {[
        [0, 0, 'nwse'],
        [1, 0, 'nesw'],
        [1, 1, 'nwse'],
        [0, 1, 'nesw'],
      ].map(([x, y, cursor]) => (
        <span key={`${x}${y}`} aria-label="Zoom do clipe" onPointerDown={(e) => e.button === 0 && zoom(e)} className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-black/40 bg-white" style={{ left: `${x * 100}%`, top: `${y * 100}%`, cursor: `${cursor}-resize` }} />
      ))}
      <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-white" />
      <span onPointerDown={(e) => e.button === 0 && girar(e)} className="absolute -top-9 left-1/2 size-5 -translate-x-1/2 cursor-grab rounded-full border-2 border-black/40 bg-white" aria-label="Girar o clipe" title="Arraste para girar" />
      <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 rounded bg-black/70 px-1.5 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap text-white tabular-nums">
        {Math.round(enquadro.zoom * 100)}%{angulo ? ` · ${angulo}°` : ''}
      </span>
    </div>
  )
}

/** Retângulo do recorte com 8 alças (frações da imagem do clipe). */
function Recorte({ valor: r, aoMudar, largura, altura, proporcao }) {
  const alca = (dx, dy) => (e) => {
    const r0 = { ...r }
    arrastar(e, (mx, my) => {
      const fx = mx / largura
      const fy = my / altura
      let { x, y, w, h } = r0
      if (dx === 0 && dy === 0) {
        x = limitar(r0.x + fx, 0, 1 - r0.w)
        y = limitar(r0.y + fy, 0, 1 - r0.h)
      } else {
        if (dx < 0) {
          x = limitar(r0.x + fx, 0, r0.x + r0.w - 0.05)
          w = r0.x + r0.w - x
        }
        if (dx > 0) w = limitar(r0.w + fx, 0.05, 1 - r0.x)
        if (dy < 0) {
          y = limitar(r0.y + fy, 0, r0.y + r0.h - 0.05)
          h = r0.y + r0.h - y
        }
        if (dy > 0) h = limitar(r0.h + fy, 0.05, 1 - r0.y)
        // Proporção travada: a altura acompanha a largura (em px da imagem).
        if (proporcao) {
          const k = proporcao * (altura / largura)
          if (dx) {
            h = Math.min(w * k, 1)
            if (dy < 0) y = r0.y + r0.h - h
            if (y + h > 1) y = 1 - h
          } else {
            w = Math.min(h / k, 1)
            if (x + w > 1) x = 1 - w
          }
        }
      }
      aoMudar({ x, y, w, h })
    })
  }
  const pos = (v) => `${v * 100}%`
  const alcas = [
    [-1, -1, 'nwse'],
    [0, -1, 'ns'],
    [1, -1, 'nesw'],
    [1, 0, 'ew'],
    [1, 1, 'nwse'],
    [0, 1, 'ns'],
    [-1, 1, 'nesw'],
    [-1, 0, 'ew'],
  ]
  return (
    <div className="absolute inset-0" data-recorte="">
      <div className="pointer-events-none absolute inset-0" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0,${pos(r.x)} ${pos(r.y)},${pos(r.x)} ${pos(r.y + r.h)},${pos(r.x + r.w)} ${pos(r.y + r.h)},${pos(r.x + r.w)} ${pos(r.y)},${pos(r.x)} ${pos(r.y)})`, background: 'rgb(0 0 0 / 0.6)' }} />
      <div role="group" aria-label="Área do recorte" onPointerDown={alca(0, 0)} className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" style={{ left: pos(r.x), top: pos(r.y), width: pos(r.w), height: pos(r.h) }}>
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="border border-white/25" />
          ))}
        </div>
        {alcas.map(([dx, dy, cursor]) => (
          <span key={`${dx}${dy}`} onPointerDown={alca(dx, dy)} className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-black/40 bg-white" style={{ left: `${(dx + 1) * 50}%`, top: `${(dy + 1) * 50}%`, cursor: `${cursor}-resize` }} />
        ))}
        <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 rounded bg-black/70 px-1.5 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap text-white tabular-nums">
          {Math.round(r.w * 1000) / 10}% × {Math.round(r.h * 1000) / 10}%
        </span>
      </div>
    </div>
  )
}

/* ─── Mídias escondidas, sincronizadas com o relógio ────────────────────── */

function novaMidia(tipo, url, caixa) {
  const el = document.createElement(tipo)
  el.preload = 'auto'
  el.playsInline = true
  el.crossOrigin = 'anonymous'
  el.muted = true
  el.src = url
  // Escondido até virar o vídeo da tela (modo nativo): aí ganha tamanho e posição.
  Object.assign(el.style, ESCONDIDO)
  // O quadro que o navegador de fato pôs na tela (para saber se o <video> já chegou ao ponto).
  if (tipo === 'video' && el.requestVideoFrameCallback) {
    const aoQuadro = (_, m) => {
      el._apresentado = m.mediaTime
      el._aoApresentar?.()
      el.requestVideoFrameCallback(aoQuadro)
    }
    el.requestVideoFrameCallback(aoQuadro)
  }
  caixa?.append(el)
  return el
}

const ESCONDIDO = { position: 'absolute', left: '0', top: '0', width: '1px', height: '1px', maxWidth: 'none', maxHeight: 'none', opacity: '0', transform: 'none', transformOrigin: '0 0', clipPath: 'none', objectFit: 'fill', pointerEvents: 'none' }

/** Põe o <video> na tela, nas medidas do clipe (ou o esconde, com css = null). */
function mostrarNoPalco(el, css, iw, ih, opacidade) {
  if (!css) {
    if (!el._nativo) return
    el._nativo = false
    Object.assign(el.style, ESCONDIDO)
    return
  }
  el._nativo = true
  const s = el.style
  const w = `${iw}px`
  const h = `${ih}px`
  if (s.width !== w) s.width = w
  if (s.height !== h) s.height = h
  if (s.transform !== css.transform) s.transform = css.transform
  if (s.clipPath !== css.clipPath) s.clipPath = css.clipPath
  const op = String(opacidade)
  if (s.opacity !== op) s.opacity = op
}

/**
 * Copia o quadro atual do <video> para `el._quadro` (um canvas, no máximo 1920 px).
 * Enquanto o vídeo busca outro ponto, o player mostra essa cópia em vez de apagar.
 */
function guardarQuadro(el) {
  // Na tela (modo nativo) o próprio <video> segura o quadro enquanto busca.
  if (el._nativo || el.tagName !== 'VIDEO' || el.seeking || el.readyState < 2 || !el.videoWidth) return
  const k = Math.min(1, 1920 / Math.max(el.videoWidth, el.videoHeight))
  const w = Math.max(1, Math.round(el.videoWidth * k))
  const h = Math.max(1, Math.round(el.videoHeight * k))
  const cv = el._quadro ?? document.createElement('canvas')
  if (cv.width !== w || cv.height !== h) {
    cv.width = w
    cv.height = h
  }
  cv.getContext('2d').drawImage(el, 0, 0, w, h)
  el._quadro = cv
  el._quadroT = el.currentTime
}

/** Busca o ponto `local`, guardando antes o quadro que está na tela. */
function irAte(el, local) {
  guardarQuadro(el)
  el.currentTime = local
}

/**
 * Parado, com o decodificador do arrasto mostrando os quadros: o <video> só busca
 * o ponto quando o mouse para. No Firefox, buscar a cada movimento disputa o
 * decodificador com o arrasto e os dois chegam a travar.
 */
function adiarBusca(el, local) {
  if (!el.paused) el.pause()
  // Redesenhar no mesmo ponto não adia de novo (senão o <video> nunca chegaria lá).
  if (el._adiado && el._pontoAdiado === local) return
  if (!el._adiado && !el.seeking && Math.abs(el.currentTime - local) <= 0.015) return
  clearTimeout(el._adiado)
  el._pontoAdiado = local
  el._adiado = setTimeout(() => {
    el._adiado = 0
    sincronizar(el, local, 1, false)
  }, 200)
}

/** Leva o elemento ao ponto `local` tocando a `taxa` (ou parado, no quadro certo). */
function sincronizar(el, local, taxa, tocar, manterTom) {
  if (!el || (el.readyState === 0 && el.networkState === 3)) return
  if (el._adiado) {
    clearTimeout(el._adiado)
    el._adiado = 0
  }
  if (!tocar) {
    if (!el.paused) el.pause()
    if (Math.abs(el.currentTime - local) > 0.015) {
      if (el.seeking) el._alvo = local
      else irAte(el, local)
    }
    return
  }
  const t = limitar(taxa, 0.0625, 16)
  if ('preservesPitch' in el) el.preservesPitch = manterTom !== false
  const d = el.currentTime - local
  if (el.paused) {
    if (Math.abs(d) > 0.05) irAte(el, local)
    el.playbackRate = t
    el.play().catch(() => {})
    return
  }
  if (Math.abs(d) > 0.35) {
    irAte(el, local)
    el.playbackRate = t
  } else {
    // Pequena diferença: acelera ou freia um pouco até alcançar (sem pular).
    el.playbackRate = limitar(t * (1 - limitar(d, -0.08, 0.08) * 2.5), 0.0625, 16)
  }
}

/**
 * Props: p, fontes, total, final ({w,h} do vídeo final), qualidade ('auto' | 'alta' | 'media' | 'baixa'),
 * selecao, aoSelecionar, aoMudarCamada, aoMudarClipe, modo (null | 'transformar' | 'recortar'),
 * rascunhoRecorte, aoRascunhoRecorte, proporcaoRecorte, somTratado ({ url } | null), volume, mudo,
 * aoTempo(t), aoTocando(bool), aoMenu(e, alvo).
 */
export const Palco = forwardRef(function Palco({ p, fontes, total, final, qualidade = 'auto', selecao, aoSelecionar, aoMudarCamada, aoMudarClipe, modo, rascunhoRecorte, aoRascunhoRecorte, proporcaoRecorte, somTratado, volume = 1, mudo = false, aoTempo, aoTocando, aoMenu }, ref) {
  const area = useRef(null)
  const canvas = useRef(null)
  const caixaMidias = useRef(null)
  const caixaRef = useRef(null)
  const [tam, setTam] = useState({ w: 0, h: 0 })
  const [guias, setGuias] = useState(null)
  const [tempoVisto, setTempoVisto] = useState(0) // para as alças acompanharem o cursor (sem re-render a cada quadro tocando)
  const tRef = useRef(0)
  const tocandoRef = useRef(false)
  const relogio = useRef({ t0: 0, p0: 0 })
  const mestre = useRef(null) // tocando: o <video> do clipe principal, que dita o ritmo do relógio
  const midias = useRef(new Map()) // chave → { el, url }
  const reversos = useRef(new Map()) // chave → QuadrosReversos
  const arrastos = useRef(new Map()) // id da fonte → QuadrosDoArrasto (só depois do primeiro arrasto)
  const telaArrasto = useRef(undefined) // TelaDoArrasto | null (sem WebGL2)
  const locais = useRef(new Map()) // chave → tempo no arquivo, no último sincronizarTudo
  const somRef = useRef(null)
  const estado = useRef(new Map())
  const fator = useRef(1) // qualidade adaptativa (Auto)
  const pedido = useRef(0)
  const atual = useRef({})
  atual.current = { p, fontes, total, final, qualidade, somTratado, volume, mudo, modo, selecao }

  // Tamanho da área → caixa do vídeo (encaixada).
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return undefined
    const medir = () => setTam({ w: el.clientWidth, h: el.clientHeight })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const k = final.w && final.h && tam.w && tam.h ? Math.min(tam.w / final.w, tam.h / final.h) : 0
  const caixa = { w: Math.max(1, Math.floor(final.w * k)), h: Math.max(1, Math.floor(final.h * k)) }
  caixa.x = Math.floor((tam.w - caixa.w) / 2)
  caixa.y = Math.floor((tam.h - caixa.h) / 2)

  /** Resolução em que a prévia é desenhada. */
  const resolucao = () => {
    const { final: f, qualidade: q } = atual.current
    const dpr = Math.min(2, devicePixelRatio || 1)
    const base = Math.min(1, (caixa.w * dpr) / Math.max(1, f.w))
    const kq = q === 'auto' ? fator.current : (QUALIDADE[q] ?? 1)
    const s = Math.max(0.05, base * kq)
    return { w: Math.max(2, Math.round(f.w * s)), h: Math.max(2, Math.round(f.h * s)) }
  }

  /* ─── Quadros ─────────────────────────────────────────────────────────── */

  const midia = (chave, tipo, url) => {
    let m = midias.current.get(chave)
    if (m && m.url !== url) {
      m.el.pause()
      m.el.remove()
      m = null
    }
    if (!m) {
      const el = novaMidia(tipo, url, caixaMidias.current)
      el._aoApresentar = () => !tocandoRef.current && pedirDesenho()
      el.addEventListener('seeked', () => {
        if (!el.requestVideoFrameCallback) el._apresentado = el.currentTime
        // Arrastando a régua ou uma borda, o mouse pede outro ponto antes de este
        // chegar: o próximo é buscado já, e o quadro que chegou fica guardado
        // (irAte) para o player mostrar enquanto isso — senão nada aparece até soltar.
        if (el._alvo != null) {
          const a = el._alvo
          el._alvo = null
          irAte(el, a)
        }
        if (!tocandoRef.current) pedirDesenho()
      })
      el.addEventListener('loadeddata', () => !tocandoRef.current && pedirDesenho())
      m = { el, url }
      midias.current.set(chave, m)
    }
    return m
  }

  const reverso = (chave, fonte) => {
    let r = reversos.current.get(chave)
    if (r && r.arquivo !== (fonte.arquivoVideo ?? fonte.arquivo)) {
      r.fechar()
      r = null
    }
    if (!r) {
      r = new QuadrosReversos(fonte.arquivoVideo ?? fonte.arquivo, 720)
      r.aoCarregar = () => !tocandoRef.current && pedirDesenho()
      reversos.current.set(chave, r)
    }
    return r
  }

  /** Volume (0–1) que o elemento toca enquanto o som tratado não fica pronto. */
  const volumeDireto = (vol) => {
    const { volume: v, mudo: m } = atual.current
    return m ? 0 : limitar(vol * v, 0, 1)
  }

  /** Ganho de um fade linear (como o afade da mixagem): s = segundos desde o começo do trecho de duração dur. */
  const ganhoFade = (s, dur, entrada, saida) => {
    let g = 1
    if (entrada > 0) g = Math.min(g, s / Math.min(entrada, dur))
    if (saida > 0) g = Math.min(g, (dur - s) / Math.min(saida, dur))
    return Math.min(1, Math.max(0, g))
  }

  /** Acerta todos os <video>/<audio> para o instante t. */
  const sincronizarTudo = (t, tocando) => {
    const { p: pp, fontes: ff, total: T, somTratado: st } = atual.current
    const usos = usosNoTempo(pp, ff, t)
    // Os próximos já vão se posicionando (a troca de clipe não pisca).
    const futuros = tocando ? usosNoTempo(pp, ff, Math.min(T, t + 0.5)).filter((u) => !usos.some((x) => x.chave === u.chave)) : []
    const vivos = new Set()
    const somDireto = !st
    const inicios = iniciosNaLinha(pp)
    const mudasTrilha = new Set(pp.trilhas.filter((x) => x.muda).map((x) => x.id))
    mestre.current = null
    // Som geral (volume, mudo e fades do vídeo todo), igual ao da mixagem.
    const au = { ...PADRAO_AUDIO, ...pp.audio }
    const geral = au.mudo ? 0 : (au.volume ?? 1) * ganhoFade(t, T, Math.max(pp.fadeIn ?? 0, au.fadeIn ?? 0), Math.max(pp.fadeOut ?? 0, au.fadeOut ?? 0))
    for (const u of [...usos, ...futuros]) {
      const agora = usos.includes(u)
      const f = ff[u.fonte]
      if (!f) continue
      const it = u.item
      if (it?.reverso && !u.chave.startsWith('f:')) {
        reverso(u.chave, f).quadro(u.local)
        vivos.add(u.chave)
        const antigo = midias.current.get(u.chave)
        if (antigo && !antigo.el.paused) antigo.el.pause()
        continue
      }
      vivos.add(u.chave)
      const m = midia(u.chave, 'video', f.url)
      let taxa = 1
      let vol = 0
      if (u.chave.startsWith('c:')) {
        const i = pp.clipes.indexOf(it)
        const s = Math.max(0, t - (inicios[i] ?? 0))
        taxa = velocidadeNoClipe(it, s)
        const dur = duracaoClipe(it)
        // Fades do clipe e o crossfade das transições (como na mixagem).
        const anterior = pp.clipes[i - 1]
        const proximo = pp.clipes[i + 1]
        const antes = anterior?.transicao?.tipo ? Math.min(anterior.transicao.dur ?? 0.8, duracaoClipe(anterior) / 2, dur / 2) : 0
        const depois = it.transicao?.tipo && proximo ? Math.min(it.transicao.dur ?? 0.8, dur / 2, duracaoClipe(proximo) / 2) : 0
        const fade = ganhoFade(s, dur, Math.max(antes, it.fadeIn ?? 0), Math.max(depois, it.fadeOut ?? 0))
        vol = pp.principal?.muda || it.mudo || !f.temAudio ? 0 : (it.volume ?? 1) * volumeNoEnvelope(it.envelope, s) * fade * geral
      } else if (u.chave.startsWith('k:')) {
        taxa = it.velocidade || 1
        vol = mudasTrilha.has(it.trilha) || it.mudo || !f.temAudio ? 0 : (it.volume ?? 0) * volumeNoEnvelope(it.envelope, t - it.inicio) * ganhoFade(t - it.inicio, it.fim - it.inicio, it.fadeIn ?? 0, it.fadeOut ?? 0) * geral
      }
      m.el.muted = !somDireto || !agora || vol <= 0
      m.el.volume = volumeDireto(vol)
      locais.current.set(u.chave, u.local)
      if (tocando && agora && !mestre.current && u.chave.startsWith('c:') && f.tipo === 'video' && !m.el.paused) {
        mestre.current = { el: m.el, d: m.el.currentTime - u.local, taxa }
      }
      // Arrastando (o decodificador do arrasto mostra o quadro): a busca do <video> espera o mouse parar.
      const arrasto = !tocando && agora && u.chave.startsWith('c:') && telaArrasto.current && arrastos.current.get(it?.fonte)
      if (arrasto?.ok) adiarBusca(m.el, u.local)
      else sincronizar(m.el, u.local, taxa, tocando && agora, it?.manterTom)
    }
    // Itens de áudio (enquanto o som tratado não fica pronto).
    if (somDireto) {
      for (const c of pp.camadas) {
        if (c.tipo !== 'audio' || mudasTrilha.has(c.trilha) || c.mudo) continue
        const chave = `a:${c.id}`
        if (!ativa(c, t) && !(tocando && ativa(c, t + 0.5))) continue
        const f = ff[c.fonte]
        if (!f) continue
        vivos.add(chave)
        const m = midia(chave, 'audio', f.url)
        const agora = ativa(c, t)
        const local = tempoDaCamada(c, t, f.duracao)
        m.el.muted = !agora || c.reverso
        m.el.volume = volumeDireto((c.volume ?? 1) * volumeNoEnvelope(c.envelope, t - c.inicio) * ganhoFade(t - c.inicio, c.fim - c.inicio, c.fadeIn ?? 0, c.fadeOut ?? 0) * geral)
        sincronizar(m.el, local, c.velocidade || 1, tocando && agora && !c.reverso, c.manterTom)
      }
    }
    // O resto para (e sai da memória depois de um tempo parado).
    for (const [chave, m] of midias.current) {
      if (vivos.has(chave)) {
        m.parado = 0
        continue
      }
      if (!m.el.paused) m.el.pause()
      m.parado = (m.parado || performance.now())
      if (performance.now() - m.parado > 20000) {
        m.el.removeAttribute('src')
        m.el.load()
        m.el.remove()
        midias.current.delete(chave)
      }
    }
    for (const [chave, r] of reversos.current) {
      if (!vivos.has(chave) && !tocando) {
        r.fechar()
        reversos.current.delete(chave)
      }
    }
    for (const [chave, a] of arrastos.current) {
      if (performance.now() - a.usado > 20000) {
        a.fechar()
        telaArrasto.current?.esquecer(chave)
        arrastos.current.delete(chave)
      }
    }
    // Som tratado: um arquivo só, no mesmo relógio.
    const s = somRef.current
    if (s) {
      if (st?.url && s.src !== st.url) s.src = st.url
      const { volume: v, mudo: md } = atual.current
      s.volume = limitar(v, 0, 1)
      s.muted = md || !st
      if (st && t < (T ?? Infinity)) sincronizar(s, t, 1, tocando, true)
      else if (!s.paused) s.pause()
    }
  }

  /** Quem desenha pega o quadro daqui. */
  const obter = (chave) => {
    const r = reversos.current.get(chave)
    const { p: pp } = atual.current
    if (r) {
      const id = chave.slice(2)
      const item = chave.startsWith('c:') ? pp.clipes.find((c) => c.id === id) : pp.camadas.find((c) => c.id === id)
      if (item?.reverso) return r.quadro(tempoDoItem(chave, item))
    }
    const m = midias.current.get(chave)
    if (!m) return null
    // Buscando outro ponto: mostra o último quadro que chegou (a régua anda sem o player apagar).
    if (m.el.seeking || m.el.readyState < 2) return m.el._quadro ?? null
    return m.el
  }
  const tempoDoItem = (chave, item) => {
    const { p: pp, fontes: ff } = atual.current
    const u = usosNoTempo(pp, ff, tRef.current).find((x) => x.chave === chave)
    return u?.local ?? 0
  }

  const desenhar = () => {
    const cv = canvas.current
    const { p: pp, fontes: ff, total: T, final: f, modo: md, selecao: sel } = atual.current
    if (!cv || !f.w) return
    const { w, h } = resolucao()
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    const ctx = cv.getContext('2d')
    const ini = performance.now()
    const t = tRef.current
    const semRecorte = md === 'recortar' && sel?.tipo === 'clipe' ? sel.id : null
    // Vídeo sem efeito de pixel: o próprio <video> na tela; o canvas só desenha o que vai por cima.
    const nat = clipeNativo(pp, ff, t, { semRecorte })
    const elNativo = nat?.clipe ? midias.current.get(`c:${nat.clipe.id}`)?.el : null
    const nativo = nat && (!nat.clipe || elNativo) ? nat : null
    const cx = caixaRef.current
    for (const m of midias.current.values()) if (m.el !== elNativo || !nativo) mostrarNoPalco(m.el, null)
    if (nativo?.clipe) {
      const iw = elNativo.videoWidth || nativo.fonte.largura || 1280
      const ih = elNativo.videoHeight || nativo.fonte.altura || 720
      const css = cssDoClipe(nativo, iw, ih, cx?.clientWidth || caixa.w, cx?.clientHeight || caixa.h, f)
      mostrarNoPalco(elNativo, css, iw, ih, nativo.clipe.opacidade ?? 1)
      if (cx) cx.style.background = css.fundo ?? (pp.corFundo || '#000000')
      quadroDoArrasto(nativo, elNativo, css, iw, ih)
    } else {
      if (cx) cx.style.background = pp.corFundo || '#000000'
      esconderArrasto()
    }
    desenharQuadro(ctx, pp, ff, t, w, h, obter, { fps: pp.fps || 30, estado: estado.current, duracao: T, semRecorte, escalaForma: w / f.w, nativo })
    cv.dataset.tempo = t // o instante do quadro na tela (os testes comparam com o quadro do arquivo)
    cv.dataset.modo = nativo ? 'nativo' : 'canvas'
    // Auto: se desenhar está pesado tocando, a prévia diminui um pouco; leve, volta a crescer.
    const gasto = performance.now() - ini
    if (atual.current.qualidade === 'auto' && tocandoRef.current) {
      if (gasto > 34) fator.current = Math.max(0.6, fator.current * 0.9)
      else if (gasto < 14 && fator.current < 1) fator.current = Math.min(1, fator.current * 1.08)
    }
  }

  const esconderArrasto = () => {
    const tl = telaArrasto.current
    if (tl) mostrarNoPalco(tl.canvas, null)
  }

  /**
   * Parado, se o <video> ainda não mostra o ponto (no Firefox cada busca leva
   * 100–400 ms), o quadro exato vem do decodificador do arrasto, por cima dele.
   */
  const quadroDoArrasto = (nativo, el, css, iw, ih) => {
    const fonte = nativo.fonte
    const arquivo = fonte.arquivoVideo ?? fonte.arquivo
    const local = locais.current.get(`c:${nativo.clipe.id}`)
    if (tocandoRef.current || !arquivo || local == null) return esconderArrasto()
    const chave = nativo.clipe.fonte
    const ap = el._apresentado
    const tl0 = telaArrasto.current
    let g = tl0?.quadroEm(chave, local)
    // O <video> já está no ponto (o mesmo quadro da exportação): ele basta, nítido.
    const noPonto = !el.seeking && ap != null && Math.abs(ap - (g ? g.ts : local)) < 0.002
    if (noPonto) return esconderArrasto()
    if (tl0 === undefined) {
      telaArrasto.current = TelaDoArrasto.criar()
      const c = telaArrasto.current?.canvas
      if (c) {
        Object.assign(c.style, ESCONDIDO, { zIndex: '1' })
        c.dataset.arrasto = ''
        caixaMidias.current?.append(c)
      }
    }
    const tl = telaArrasto.current
    if (!tl) return undefined
    let a = arrastos.current.get(chave)
    if (a && a.arquivo !== arquivo) {
      a.fechar()
      tl.esquecer(chave)
      a = null
    }
    if (!a) {
      const novo = new QuadrosDoArrasto(arquivo, {
        guardado: (t) => Boolean(tl.quadroEm(chave, t)),
        coberto: (de, ate) => tl.coberto(chave, de, ate),
        aoQuadro: (s, mostrar, conferir) => {
          tl.receber(chave, s, mostrar, novo.alvo, conferir)
          if (mostrar && !tocandoRef.current) pedirDesenho()
        },
      })
      a = novo
      arrastos.current.set(chave, a)
    }
    if (!a.ok) return esconderArrasto()
    if (g && !tl.mostrarGuardado(chave, g)) g = null
    a.pedir(local)
    // Mostra o que estiver mais perto do ponto: o quadro do arrasto ou o do <video>.
    const m = tl.mostrado
    const dur = g?.dur ?? m?.dur ?? 1 / 30
    const longe = (ts) => (ts == null ? Infinity : ts <= local + 1e-6 && local < ts + dur - 1e-6 ? 0 : Math.abs(local - ts))
    const dArrasto = m && m.chave === chave ? longe(m.ts) : Infinity
    const vista = ap ?? (el.seeking || el.readyState < 2 ? null : el.currentTime)
    const dVideo = el.seeking ? Math.max(longe(vista), 1e-3) : longe(vista)
    if (dArrasto < dVideo) mostrarNoPalco(tl.canvas, css, iw, ih, nativo.clipe.opacidade ?? 1)
    else esconderArrasto()
    return undefined
  }

  /** O quadro inteiro (vídeo + camadas) num canvas, pelo compositor — para a miniatura e os testes. */
  const quadroCompleto = () => {
    const { p: pp, fontes: ff, total: T, final: f } = atual.current
    if (!f.w) return null
    const { w, h } = resolucao()
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    desenharQuadro(cv.getContext('2d', { willReadFrequently: true }), pp, ff, tRef.current, w, h, obter, { fps: pp.fps || 30, estado: new Map(), duracao: T, escalaForma: w / f.w })
    return cv
  }

  const pedirDesenho = () => {
    if (pedido.current) return
    pedido.current = requestAnimationFrame(() => {
      pedido.current = 0
      if (tocandoRef.current) return
      sincronizarTudo(tRef.current, false)
      desenhar()
    })
  }

  /* ─── Relógio ─────────────────────────────────────────────────────────── */

  const laco = useRef(0)
  const avisarTempo = (t) => {
    aoTempo?.(t)
  }
  const passo = () => {
    if (!tocandoRef.current) return
    const { total: T } = atual.current
    const agora = performance.now()
    let t = relogio.current.t0 + (agora - relogio.current.p0) / 1000
    // Quem dita o ritmo é o vídeo (como no player de antes): enquanto ele busca ou
    // carrega, o relógio espera; se ficou para trás, o relógio volta a andar junto
    // com ele. Assim o player nunca entra numa fila de buscas atrás do relógio.
    const ms = mestre.current
    if (ms) {
      if (ms.el.error) {
        // Vídeo com erro: o relógio segue sozinho.
      } else if (ms.el.seeking || ms.el.readyState < 3) {
        t = tRef.current
      } else if (ms.d < -0.1) {
        t = Math.max(tRef.current, t + ms.d / ms.taxa)
      }
      if (t !== relogio.current.t0 + (agora - relogio.current.p0) / 1000) relogio.current = { t0: t, p0: agora }
    }
    if (t >= T) {
      t = T
      tRef.current = t
      pausar()
      avisarTempo(t)
      return
    }
    tRef.current = t
    sincronizarTudo(t, true)
    desenhar()
    avisarTempo(t)
    laco.current = requestAnimationFrame(passo)
  }

  const tocar = () => {
    const { total: T } = atual.current
    if (tocandoRef.current || !(T > 0)) return
    if (tRef.current >= T - 0.02) tRef.current = 0
    tocandoRef.current = true
    esconderArrasto()
    for (const a of arrastos.current.values()) a.descansar()
    relogio.current = { t0: tRef.current, p0: performance.now() }
    aoTocando?.(true)
    sincronizarTudo(tRef.current, true)
    laco.current = requestAnimationFrame(passo)
  }
  const pausar = () => {
    if (!tocandoRef.current) return
    tocandoRef.current = false
    cancelAnimationFrame(laco.current)
    fator.current = 1
    aoTocando?.(false)
    setTempoVisto(tRef.current)
    sincronizarTudo(tRef.current, false)
    desenhar()
  }
  const buscar = (t) => {
    const { total: T } = atual.current
    tRef.current = limitar(t, 0, T || 0)
    if (tocandoRef.current) {
      relogio.current = { t0: tRef.current, p0: performance.now() }
      sincronizarTudo(tRef.current, true)
    } else {
      setTempoVisto(tRef.current)
      pedirDesenho()
    }
    avisarTempo(tRef.current)
  }

  useImperativeHandle(ref, () => ({
    tocar,
    pausar,
    alternar: () => (tocandoRef.current ? pausar() : tocar()),
    buscar,
    tempo: () => tRef.current,
    tocando: () => tocandoRef.current,
    redesenhar: pedirDesenho,
    /** O quadro que está na tela (PNG) — para a miniatura do projeto. */
    capturar: () =>
      new Promise((ok) => {
        const cv = quadroCompleto()
        if (!cv) return ok(null)
        cv.toBlob((b) => ok(b), 'image/png')
      }),
    /** O <video> de uma chave (o quadro atual), para salvar um quadro sem decodificar de novo. */
    quadroDe: (chave) => obter(chave),
  }))

  // Mudou o projeto, a qualidade ou o tamanho: redesenha (tocando, o laço já redesenha).
  useEffect(() => {
    const { total: T } = atual.current
    if (tRef.current > T) tRef.current = T
    if (!tocandoRef.current) pedirDesenho()
  }, [p, fontes, qualidade, tam.w, tam.h, modo, selecao?.id, somTratado, volume, mudo]) // eslint-disable-line react-hooks/exhaustive-deps

  // Ao sair: para e solta tudo.
  useEffect(
    () => () => {
      cancelAnimationFrame(laco.current)
      cancelAnimationFrame(pedido.current)
      for (const m of midias.current.values()) {
        clearTimeout(m.el._adiado)
        m.el.pause()
        m.el.removeAttribute('src')
        m.el.load()
        m.el.remove()
      }
      midias.current.clear()
      for (const r of reversos.current.values()) r.fechar()
      reversos.current.clear()
      for (const a of arrastos.current.values()) a.fechar()
      arrastos.current.clear()
      telaArrasto.current?.descartar()
      telaArrasto.current = undefined
    },
    [],
  )

  /* ─── Alças por cima ──────────────────────────────────────────────────── */

  const t = tocandoRef.current ? tRef.current : tempoVisto
  const palco = { w: caixa.w, h: caixa.h }
  const trilhaDe = new Map(p.trilhas.map((x) => [x.id, x]))
  // Camadas visuais que aparecem agora (as de cima por último, para pegarem o clique).
  const ordemTrilha = new Map(p.trilhas.map((x, i) => [x.id, i]))
  const visiveis = p.camadas
    .filter((c) => c.tipo !== 'audio' && c.tipo !== 'ajuste' && ativa(c, t) && !trilhaDe.get(c.trilha)?.oculta && !c.oculta)
    .sort((a, b) => (ordemTrilha.get(b.trilha) ?? 0) - (ordemTrilha.get(a.trilha) ?? 0))

  // Clipe selecionado (Transformar / Recortar)
  const clipeSel = selecao?.tipo === 'clipe' ? p.clipes.find((c) => c.id === selecao.id) : null
  let ajuste = null
  if (clipeSel && (modo === 'transformar' || modo === 'recortar') && caixa.w > 1) {
    const f = fontes[clipeSel.fonte]
    const i = p.clipes.indexOf(clipeSel)
    const ini = iniciosNaLinha(p)[i]
    const noTempo = t >= ini - 1e-3 && t <= ini + duracaoClipe(clipeSel) + 1e-3
    if (f && noTempo) {
      if (modo === 'recortar') {
        const semCorte = tamanhoDoClipe({ ...clipeSel, geo: { ...clipeSel.geo, recorte: null } }, f)
        const b = caixaDoClipe(PADRAO_ENQUADRO, semCorte.w, semCorte.h, caixa.w, caixa.h)
        ajuste = (
          <div className="absolute z-10" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}>
            <Recorte valor={rascunhoRecorte ?? { x: 0, y: 0, w: 1, h: 1 }} aoMudar={aoRascunhoRecorte} largura={b.w} altura={b.h} proporcao={proporcaoRecorte ? proporcaoRecorte / (semCorte.w / semCorte.h) : null} />
          </div>
        )
      } else {
        const { w, h } = tamanhoDoClipe(clipeSel, f)
        const e = enquadroDoClipe(clipeSel)
        const b = caixaDoClipe(e, w, h, caixa.w, caixa.h)
        ajuste = <AjusteClipe caixa={b} palco={palco} enquadro={e} angulo={clipeSel.geo?.angulo ?? 0} aoMudar={(en) => aoMudarClipe(clipeSel.id, { enquadro: en })} aoGirar={(a) => aoMudarClipe(clipeSel.id, { geo: { ...clipeSel.geo, angulo: a } })} aoGuias={setGuias} />
      }
    }
  }

  const clicarNoVideo = (e) => {
    if (e.button !== 0) return
    const { p: pp } = atual.current
    if (!pp.clipes.length) return
    const loc = localizar(pp, tRef.current)
    const c = pp.clipes[loc.indice]
    if (c && !loc.fora) aoSelecionar?.({ tipo: 'clipe', id: c.id })
    // Um clique (sem arrastar) no vídeo toca/pausa, como em qualquer player — menos
    // transformando ou recortando, quando o clique é para as alças.
    const { modo: md } = atual.current
    if (md === 'transformar' || md === 'recortar') return
    const x0 = e.clientX
    const y0 = e.clientY
    const alvo = e.currentTarget
    const soltar = (ev) => {
      alvo.removeEventListener('pointerup', soltar)
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) >= 6) return
      if (tocandoRef.current) pausar()
      else tocar()
    }
    alvo.addEventListener('pointerup', soltar)
  }

  return (
    <div ref={area} className="relative min-h-0 flex-1 overflow-hidden" data-palco="" onContextMenu={(e) => {
      e.preventDefault()
      const r = canvas.current?.getBoundingClientRect()
      aoMenu?.(e, { tipo: 'palco', pos: r ? { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } : null })
    }}>
      <audio ref={somRef} preload="auto" className="hidden" data-som-tratado="" />
      <div ref={caixaRef} className="absolute overflow-hidden bg-black" style={{ left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h }} data-caixa-video="">
        {/* Os <video>/<audio> do projeto: escondidos, menos o do clipe na tela (modo nativo). */}
        <div ref={caixaMidias} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" data-midias="" />
        <canvas ref={(el) => {
          canvas.current = el
          if (el) el.quadroCompleto = quadroCompleto // os testes leem o quadro inteiro daqui
        }} onPointerDown={clicarNoVideo} className="absolute inset-0 size-full" aria-label="Prévia do vídeo" data-previa="" />
        {visiveis.map((c) => (
          <CamadaNoPalco
            key={c.id}
            fantasma
            cam={trilhaDe.get(c.trilha)?.bloqueada ? { ...c, bloqueada: true } : c}
            fonte={fontes[c.fonte]}
            palco={palco}
            sel={selecao?.tipo === 'camada' && selecao.id === c.id}
            registrar={() => {}}
            aoSelecionar={() => aoSelecionar?.({ tipo: 'camada', id: c.id })}
            aoMudar={(d) => aoMudarCamada(c.id, d)}
            aoMenu={(e) => aoMenu?.(e, { tipo: 'camada', id: c.id })}
            aoGuias={setGuias}
          />
        ))}
        {ajuste}
        {guias?.v ? <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 z-30 w-px bg-acento" /> : null}
        {guias?.h ? <div className="pointer-events-none absolute top-1/2 right-0 left-0 z-30 h-px bg-acento" /> : null}
      </div>
    </div>
  )
})
