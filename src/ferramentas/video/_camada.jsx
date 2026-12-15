import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from '../../componentes/Icone'
import { rgbDaChave, tirarCor } from '../../motores/imagem/fundo'
import { PADRAO_BLUR, PADRAO_CAMADA, estiloTexto, medirTexto } from './_projeto'
import { caminhoForma, linhaDoGradiente, pinturaDa } from '../imagem/_editor/formas'
import { conteudoDaCaixa } from '../imagem/_editor/censura'
import { caixaDosCantos, cantosPx, matrix3d, moverCanto } from '../imagem/_editor/perspectiva'
import { NOMES_TIPO } from './_paineis/comum'
import { t } from '../../i18n/index.js'

const IMA_CENTRO = 7 // px: distância para grudar no centro do vídeo

/** Sombra da camada (editor de imagem) em CSS: mesmas medidas do canvas (o desfoque do canvas e o do drop-shadow são o mesmo raio). */
const sombraCss = (s0, W, H) => {
  const s = { cor: '#000000', opacidade: 0.45, desfoque: 0.03, x: 0, y: 0.02, ...s0 }
  return `drop-shadow(${s.x * W}px ${s.y * H}px ${(s.desfoque * Math.max(W, H)) / 2}px ${hexRgba(s.cor, s.opacidade)})`
}
const hexRgba = (hex, a) => {
  const n = parseInt(String(hex).slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

function arrastar(e, mover, fim) {
  e.preventDefault()
  e.stopPropagation()
  const alvo = e.currentTarget
  try {
    alvo.setPointerCapture(e.pointerId)
  } catch {
    /* evento sintético: segue sem captura */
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

/**
 * Imagem sem fundo branco/preto para a prévia (a exportação faz o mesmo
 * com o colorkey do ffmpeg). Devolve a URL da imagem tratada, ou null.
 */
/** `tratar(canvas)`: outro tratamento da imagem (filtros e efeitos da camada); `chave` muda quando ele muda. */
function useSemFundo(fonte, modo, tolerancia, corChave, suavidade = 0.08, tratar = null, chave = '') {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (!fonte?.arquivo || (!modo && !tratar)) {
      setUrl(null)
      return undefined
    }
    let vivo = true
    let criada = null
    ;(async () => {
      // Mexendo num controle: espera parar um instante antes de refazer
      if (tratar) await new Promise((ok) => setTimeout(ok, 90))
      if (!vivo) return
      const bmp = await createImageBitmap(fonte.arquivo)
      const lado = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
      const cv = new OffscreenCanvas(Math.round(bmp.width * lado), Math.round(bmp.height * lado))
      const ctx = cv.getContext('2d')
      ctx.drawImage(bmp, 0, 0, cv.width, cv.height)
      bmp.close()
      if (modo) {
        const img = ctx.getImageData(0, 0, cv.width, cv.height)
        tirarCor(img.data, rgbDaChave(modo, corChave), tolerancia, suavidade)
        ctx.putImageData(img, 0, 0)
      }
      const pronto = tratar ? tratar(cv) : cv
      if (!vivo) return
      const blob = await pronto.convertToBlob({ type: 'image/png' })
      if (!vivo) return
      criada = URL.createObjectURL(blob)
      setUrl(criada)
    })().catch(() => vivo && setUrl(null))
    return () => {
      vivo = false
      if (criada) URL.revokeObjectURL(criada)
    }
  }, [fonte, modo, tolerancia, corChave, suavidade, chave]) // eslint-disable-line react-hooks/exhaustive-deps
  return url
}

/**
 * Uma camada no palco: conteúdo (texto, imagem, vídeo, desfoque) com recorte,
 * espelho, cores e giro; quando selecionada, alças nos 8 lados e de girar.
 */
/**
 * `sempreVisivel` (editor de imagem): a camada aparece sem depender do tempo, com
 * opacidade e modo de mesclagem (`mistura`) aplicados aqui mesmo.
 */
/** Censura em caixa (editor de imagem): o pedaço da foto já pixelado, desfocado, coberto ou fosco. */
function ConteudoCensura({ c, foto, W, H, largura, altura }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !W || !H) return
    const s = Math.max(0.05, Math.min(2, (largura / Math.max(1e-6, c.w * W)) * Math.min(2, devicePixelRatio || 1)))
    const conteudo = conteudoDaCaixa(c, foto, W, H, s)
    el.width = conteudo.width
    el.height = conteudo.height
    el.getContext('2d').drawImage(conteudo, 0, 0)
  }, [foto, c.x, c.y, c.w, c.h, c.girar, c.estilo, c.intensidade, c.cor, W, H, largura]) // eslint-disable-line react-hooks/exhaustive-deps
  const raio = c.forma === 'elipse' ? '50%' : c.forma === 'arredondado' ? `${Math.min(largura, altura) * 0.22}px` : 0
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 size-full" style={{ borderRadius: raio }} data-censura-caixa={c.estilo} />
}

/**
 * `fantasma` (editor de vídeo): só a caixa e as alças — o conteúdo é desenhado
 * por baixo, no canvas da prévia. A caixa continua pegando cliques (selecionar,
 * mover, menu) no lugar da camada.
 */
export function CamadaNoPalco({ cam, fonte, palco, sel, registrar, registrarVideo, aoSelecionar, aoMudar, aoMenu, aoGuias, sempreVisivel = false, escalaImagem = 1, editarCantos = false, foto = null, tratarImagem = null, fantasma = false }) {
  const c = { ...PADRAO_CAMADA, ...cam }
  const caixa = useRef(null)
  const [alturaTexto, setAlturaTexto] = useState(0)
  const tratar = c.tipo === 'imagem' && tratarImagem && !fantasma ? tratarImagem(c) : null
  const semFundoUrl = useSemFundo(c.tipo === 'imagem' && !fantasma ? fonte : null, c.semFundo, c.tolerancia, c.corChave, c.suavidade, tratar, tratar ? JSON.stringify([c.ajustes, c.efeitos, c.efeito]) : '')

  // Altura do texto: depende da quebra de linhas, então é medida.
  useLayoutEffect(() => {
    if (c.tipo !== 'texto' || !caixa.current || fantasma) return
    const h = caixa.current.offsetHeight
    if (Math.abs(h - alturaTexto) > 0.5) setAlturaTexto(h)
  })

  const W = palco.w
  const H = palco.h
  const largura = c.w * W
  const altura = c.tipo === 'texto' ? (fantasma ? medirTexto(c, { w: W, h: H }).altura : alturaTexto) : c.h * H
  const giro = c.girar ? `rotate(${c.girar}deg)` : undefined
  // Distorcida (editor de imagem): o conteúdo reto vai para os 4 cantos por um matrix3d.
  const quad = c.cantos ? cantosPx(c.cantos, W, H) : null
  const geometria = quad
    ? { left: 0, top: 0, width: largura, height: c.tipo === 'texto' ? undefined : altura, transform: matrix3d(largura || 1, altura || 1, quad), transformOrigin: '0 0' }
    : { left: c.x * W, top: c.y * H, width: largura, height: c.tipo === 'texto' && !fantasma ? undefined : altura, transform: giro }

  // Deltas do mouse levados para dentro da camada girada.
  const paraDentro = (dx, dy) => {
    const a = (-c.girar * Math.PI) / 180
    return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]
  }

  const mover = (e) => {
    aoSelecionar()
    if (e.button !== 0) return
    const c0 = { ...c }
    if (c0.cantos) {
      // Distorcida: arrastar leva os 4 cantos juntos.
      arrastar(e, (dx, dy) => aoMudar({ cantos: c0.cantos.map(([x, y]) => [x + dx / W, y + dy / H]) }))
      return
    }
    const alt0 = altura / H
    arrastar(
      e,
      (dx, dy) => {
        let x = c0.x + dx / W
        let y = c0.y + dy / H
        // Gruda no centro do vídeo (na horizontal e na vertical).
        const v = Math.abs(x + c0.w / 2 - 0.5) * W < IMA_CENTRO
        const h = Math.abs(y + alt0 / 2 - 0.5) * H < IMA_CENTRO
        if (v) x = 0.5 - c0.w / 2
        if (h) y = 0.5 - alt0 / 2
        aoGuias({ v, h })
        aoMudar({ x, y })
      },
      () => aoGuias(null),
    )
  }

  const redimensionar = (sx, sy) => (e) => {
    if (e.button !== 0) return
    const c0 = { ...c }
    const w0 = largura
    const h0 = altura || 1
    arrastar(e, (dx, dy) => {
      const [lx, ly] = paraDentro(dx, dy)
      let w = w0
      let h = h0
      if (sx && sy) {
        if (c.tipo === 'desfoque') {
          w = w0 + sx * lx
          h = h0 + sy * ly
        } else {
          // Canto: escala por igual (no texto, o tamanho da letra acompanha).
          const f = Math.abs(lx) / w0 >= Math.abs(ly) / h0 ? (w0 + sx * lx) / w0 : (h0 + sy * ly) / h0
          w = w0 * Math.max(0.08, f)
          h = h0 * Math.max(0.08, f)
        }
      } else if (sx) w = w0 + sx * lx
      else if (sy) h = h0 + sy * ly
      w = Math.max(14, w)
      h = Math.max(14, h)
      // O lado oposto fica parado.
      const dxPos = sx < 0 ? w0 - w : sx > 0 ? 0 : (w0 - w) / 2
      const dyPos = sy < 0 ? h0 - h : sy > 0 ? 0 : (h0 - h) / 2
      const patch = { x: c0.x + dxPos / W, y: c0.y + dyPos / H, w: w / W }
      if (c.tipo === 'texto') {
        if (sx && sy) patch.tamanho = Math.max(0.01, c0.tamanho * (w / w0))
      } else patch.h = h / H
      aoMudar(patch)
    })
  }

  const girar = (e) => {
    if (e.button !== 0) return
    const r = caixa.current.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    arrastar(e, (_, __, ev) => {
      let a = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90
      if (a > 180) a -= 360
      // Gruda em 0°, 90°, 180° e −90°.
      const reto = Math.round(a / 90) * 90
      if (Math.abs(a - reto) < 4) a = reto === -180 ? 180 : reto
      aoMudar({ girar: Math.round(a) })
    })
  }

  // ─── Distorcida, na seleção normal: a caixa em volta dos 4 cantos move, redimensiona e gira tudo junto ─
  const moldura = useRef(null)
  const caixaQuad = quad ? caixaDosCantos(quad) : null
  const redimensionarCantos = (sx, sy) => (e) => {
    if (e.button !== 0) return
    const q0 = quad
    const b = caixaQuad
    // O lado oposto (ou o centro, nas alças do meio) fica parado.
    const ax = sx > 0 ? b.x : sx < 0 ? b.x + b.w : b.x + b.w / 2
    const ay = sy > 0 ? b.y : sy < 0 ? b.y + b.h : b.y + b.h / 2
    arrastar(e, (dx, dy) => {
      let fx = sx ? Math.max(0.05, (b.w + sx * dx) / (b.w || 1)) : 1
      let fy = sy ? Math.max(0.05, (b.h + sy * dy) / (b.h || 1)) : 1
      if (sx && sy) fx = fy = Math.abs(dx) / (b.w || 1) >= Math.abs(dy) / (b.h || 1) ? fx : fy // canto: por igual
      aoMudar({ cantos: q0.map(([x, y]) => [(ax + (x - ax) * fx) / W, (ay + (y - ay) * fy) / H]) })
    })
  }
  const girarCantos = (e) => {
    if (e.button !== 0) return
    const q0 = quad
    const b = caixaQuad
    const r = moldura.current.getBoundingClientRect()
    const ccx = r.left + r.width / 2
    const ccy = r.top + r.height / 2
    const a0 = Math.atan2(e.clientY - ccy, e.clientX - ccx)
    const [px, py] = [b.x + b.w / 2, b.y + b.h / 2]
    arrastar(e, (_, __, ev) => {
      let d = ((Math.atan2(ev.clientY - ccy, ev.clientX - ccx) - a0) * 180) / Math.PI
      const reto = Math.round(d / 90) * 90
      if (Math.abs(d - reto) < 4) d = reto
      const rad = (d * Math.PI) / 180
      const [cs, sn] = [Math.cos(rad), Math.sin(rad)]
      aoMudar({ cantos: q0.map(([x, y]) => [(px + (x - px) * cs - (y - py) * sn) / W, (py + (x - px) * sn + (y - py) * cs) / H]) })
    })
  }

  // ─── Conteúdo ─────────────────────────────────────────────────────────────
  const filtro = c.tipo === 'imagem' || c.tipo === 'video' ? `brightness(${1 + c.ajuste.brilho}) contrast(${c.ajuste.contraste}) saturate(${c.ajuste.saturacao})` : undefined
  const espelho = c.espelharH || c.espelharV ? `scale(${c.espelharH ? -1 : 1}, ${c.espelharV ? -1 : 1})` : undefined
  const r = c.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
  const midia = { position: 'absolute', maxWidth: 'none', width: largura / r.w, height: altura / r.h, left: (-r.x * largura) / r.w, top: (-r.y * altura) / r.h, objectFit: 'fill' }

  let conteudo = null
  if (c.tipo === 'texto') {
    const e = estiloTexto(c, H)
    conteudo = (
      <div
        style={{
          fontSize: e.tamanho,
          lineHeight: `${e.linha}px`,
          padding: e.padding,
          fontWeight: e.peso,
          fontStyle: e.estilo,
          fontFamily: e.familia,
          letterSpacing: e.espacamento,
          textShadow: e.sombra ? `0 ${e.tamanho * 0.06}px ${e.tamanho * 0.18}px rgba(0,0,0,0.6)` : undefined,
          color: c.cor,
          textAlign: c.alinhar === 'esquerda' ? 'left' : c.alinhar === 'direita' ? 'right' : 'center',
          background: c.fundo ? hexRgba(c.corFundo, c.opacidadeFundo) : 'transparent',
          borderRadius: c.fundo ? e.tamanho * 0.35 : 0,
          WebkitTextStroke: e.contorno ? `${e.contorno}px ${e.corContorno}` : undefined,
          paintOrder: 'stroke fill',
          whiteSpace: 'pre-wrap',
          transform: espelho,
        }}
      >
        {e.texto || ' '}
      </div>
    )
  } else if (c.tipo === 'imagem') {
    conteudo = (
      <div className="relative size-full overflow-hidden" style={{ transform: espelho, filter: filtro, borderRadius: c.raio ? (c.raio * Math.min(largura, altura)) / 2 : undefined }}>
        <img src={semFundoUrl ?? fonte?.url} alt="" draggable={false} style={midia} />
      </div>
    )
  } else if (c.tipo === 'forma') {
    conteudo = <SvgForma c={c} L={largura} A={altura} esp={Math.max(0.5, (c.espessura ?? 8) * escalaImagem)} espelho={espelho} />
  } else if (c.tipo === 'video') {
    conteudo = (
      <div className="relative size-full overflow-hidden" style={{ transform: espelho, filter: filtro }}>
        <video ref={registrarVideo} src={fonte?.url} muted playsInline preload="auto" style={midia} />
      </div>
    )
  } else if (c.tipo === 'censura') {
    conteudo = <ConteudoCensura c={c} foto={foto} W={W / (escalaImagem || 1)} H={H / (escalaImagem || 1)} largura={largura} altura={altura} />
  } else if (c.tipo === 'desfoque') {
    const d = { ...PADRAO_BLUR, ...c }
    const menor = Math.min(largura, altura)
    const raio = d.estilo === 'mosaico' ? Math.max(3, menor / 30) : Math.max(3, (menor / 8) * (0.4 + 1.6 * d.intensidade) * 0.6)
    const bloco = menor / Math.max(3, Math.round(26 - d.intensidade * 22))
    conteudo = (
      <div
        className="size-full"
        style={{
          backdropFilter: `blur(${raio}px)`,
          WebkitBackdropFilter: `blur(${raio}px)`,
          borderRadius: d.forma === 'elipse' ? '50%' : 0,
          clipPath: d.forma === 'elipse' ? 'ellipse(50% 50% at 50% 50%)' : undefined,
          // Mosaico: a prévia sugere os blocos com uma grade por cima do desfoque.
          backgroundImage: d.estilo === 'mosaico' ? 'linear-gradient(rgb(0 0 0/0.12) 1px, transparent 1px), linear-gradient(90deg, rgb(0 0 0/0.12) 1px, transparent 1px)' : undefined,
          backgroundSize: d.estilo === 'mosaico' ? `${bloco}px ${bloco}px` : undefined,
        }}
      />
    )
  }

  if (fantasma) conteudo = null
  // Vídeo sem fundo na prévia: mistura (multiplicar tira o branco, "tela" tira o preto).
  const mistura = c.tipo === 'video' && c.semFundo ? (c.semFundo === 'preto' ? 'screen' : 'multiply') : undefined
  const ALCAS_TODAS = [
    [-1, -1, 'nwse'],
    [0, -1, 'ns'],
    [1, -1, 'nesw'],
    [1, 0, 'ew'],
    [1, 1, 'nwse'],
    [0, 1, 'ns'],
    [-1, 1, 'nesw'],
    [-1, 0, 'ew'],
  ]
  const ALCAS = ALCAS_TODAS.filter(([sx, sy]) => !(c.tipo === 'texto' && sx === 0))

  return (
    <>
      <div
        ref={(el) => {
          caixa.current = el
          registrar(el)
        }}
        onPointerDown={mover}
        onDoubleClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => {
          e.preventDefault()
          e.stopPropagation()
          aoSelecionar()
          aoMenu?.(e)
        }}
        className={`absolute cursor-move ${sel ? '' : 'hover:outline-1 hover:outline-white/60'}`}
        style={fantasma ? { ...geometria, visibility: 'visible', pointerEvents: c.bloqueada ? 'none' : undefined } : { ...geometria, visibility: sempreVisivel ? 'visible' : 'hidden', mixBlendMode: c.mistura && c.mistura !== 'normal' ? c.mistura : mistura, opacity: sempreVisivel ? c.opacidade : undefined, pointerEvents: c.bloqueada ? 'none' : undefined, filter: c.sombraCamada ? sombraCss(c.sombraCamada, W, H) : undefined }}
        aria-label={t('Camada: {tipo}', { tipo: NOMES_TIPO[c.tipo] ? t(NOMES_TIPO[c.tipo]) : c.tipo })}
        data-camada={c.id}
      >
        {conteudo}
      </div>

      {/* Distorcendo: o quadrilátero tracejado e um ponto grande em cada canto para arrastar */}
      {sel && quad && editarCantos ? (
        <>
          <svg className="pointer-events-none absolute top-0 left-0 z-20 overflow-visible" width="1" height="1" aria-hidden="true">
            <polygon points={quad.map((p) => p.join(',')).join(' ')} fill="var(--color-acento)" fillOpacity="0.08" stroke="#fff" strokeWidth="3" />
            <polygon points={quad.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--color-acento)" strokeWidth="2" strokeDasharray="7 5" />
          </svg>
          {quad.map(([x, y], i) => (
            <span
              key={i}
              onPointerDown={(e) => {
                if (e.button !== 0) return
                const c0 = c.cantos
                arrastar(e, (dx, dy, ev) => aoMudar({ cantos: moverCanto(c0, i, dx / W, dy / H, ev.shiftKey ? (c.modoCantos === 'perspectiva' ? 'livre' : 'perspectiva') : (c.modoCantos ?? 'livre')) }))
              }}
              className="absolute z-20 size-5 -translate-x-1/2 -translate-y-1/2 cursor-crosshair rounded-full border-[3px] border-white bg-acento shadow-[0_0_0_2px_var(--color-acento),0_2px_6px_rgb(0_0_0/0.4)]"
              style={{ left: x, top: y }}
              aria-label={t('Canto {n} (arraste para distorcer)', { n: i + 1 })}
              title={t('Arraste para distorcer')}
              data-canto={i}
            />
          ))}
        </>
      ) : null}

      {/* Distorcida, seleção normal: o contorno dela e uma caixa com alças em volta (mover, redimensionar, girar) */}
      {sel && quad && !editarCantos ? (
        <>
          <svg className="pointer-events-none absolute top-0 left-0 z-20 overflow-visible" width="1" height="1" aria-hidden="true">
            <polygon points={quad.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--color-acento)" strokeOpacity="0.6" strokeWidth="1" />
          </svg>
          <div ref={moldura} className="pointer-events-none absolute z-20" style={{ left: caixaQuad.x, top: caixaQuad.y, width: caixaQuad.w, height: caixaQuad.h }} onDoubleClick={(e) => e.stopPropagation()} data-moldura-distorcida="">
            <div className="absolute -inset-px border-2 border-acento" />
            {ALCAS_TODAS.map(([sx, sy, cursor]) => (
              <span
                key={`${sx}${sy}`}
                onPointerDown={redimensionarCantos(sx, sy)}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 border-2 border-acento bg-white shadow ${sx && sy ? 'size-3.5 rounded-full' : sx ? 'h-5 w-2 rounded-full' : 'h-2 w-5 rounded-full'}`}
                style={{ left: `${(sx + 1) * 50}%`, top: `${(sy + 1) * 50}%`, cursor: `${cursor}-resize` }}
                aria-label={t('Redimensionar')}
              />
            ))}
            <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-acento" />
            <span onPointerDown={girarCantos} className="pointer-events-auto absolute -top-9 left-1/2 grid size-6 -translate-x-1/2 cursor-grab place-items-center rounded-full border-2 border-acento bg-white text-acento shadow active:cursor-grabbing" aria-label={t('Girar')} title={t('Arraste para girar')}>
              <Icone nome="girar" tamanho={12} className="pointer-events-none" />
            </span>
          </div>
        </>
      ) : null}

      {/* Moldura e alças (fora da camada, para não herdarem a mistura) */}
      {sel && !quad ? (
        <div className="pointer-events-none absolute z-20" style={{ ...geometria, height: altura }} onDoubleClick={(e) => e.stopPropagation()}>
          <div className="absolute -inset-px border-2 border-acento" />
          {ALCAS.map(([sx, sy, cursor]) => (
            <span
              key={`${sx}${sy}`}
              onPointerDown={redimensionar(sx, sy)}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 border-2 border-acento bg-white shadow ${sx && sy ? 'size-3.5 rounded-full' : sx ? 'h-5 w-2 rounded-full' : 'h-2 w-5 rounded-full'}`}
              style={{ left: `${(sx + 1) * 50}%`, top: `${(sy + 1) * 50}%`, cursor: `${cursor}-resize` }}
              aria-label={t('Redimensionar')}
            />
          ))}
          {c.tipo !== 'desfoque' ? (
            <>
              <span className="absolute -top-6 left-1/2 h-6 w-px -translate-x-1/2 bg-acento" />
              <span onPointerDown={girar} className="pointer-events-auto absolute -top-9 left-1/2 grid size-6 -translate-x-1/2 cursor-grab place-items-center rounded-full border-2 border-acento bg-white text-[0.625rem] font-bold text-acento shadow active:cursor-grabbing" aria-label={t('Girar')} title={t('Arraste para girar')}>
                <Icone nome="girar" tamanho={12} className="pointer-events-none" />
              </span>
              {c.girar ? <span className="absolute -top-9 left-[calc(50%+1.25rem)] rounded bg-black/70 px-1 text-[0.625rem] font-semibold text-white tabular-nums">{c.girar}°</span> : null}
            </>
          ) : null}
        </div>
      ) : null}
    </>
  )
}

/** Forma geométrica (editor de imagem): o mesmo caminho que vai para o arquivo. */
function SvgForma({ c, L, A, esp, espelho }) {
  if (!(L > 0) || !(A > 0)) return null
  const { d, pontas } = caminhoForma(c, L, A, esp)
  const pintura = pinturaDa(c)
  const idGrad = c.gradiente && pintura.preencher ? `grad-${c.id}` : null
  const linha = idGrad ? linhaDoGradiente(c.anguloGradiente ?? 135, L, A) : null
  return (
    <svg width={L} height={A} viewBox={`0 0 ${L} ${A}`} className="pointer-events-none absolute inset-0 overflow-visible" style={{ transform: espelho }} aria-hidden="true">
      {idGrad ? (
        <defs>
          <linearGradient id={idGrad} gradientUnits="userSpaceOnUse" x1={linha[0]} y1={linha[1]} x2={linha[2]} y2={linha[3]}>
            <stop offset="0" stopColor={pintura.preencher} />
            <stop offset="1" stopColor={c.corGradiente ?? '#ffffff'} />
          </linearGradient>
        </defs>
      ) : null}
      <path
        d={d}
        fill={idGrad ? `url(#${idGrad})` : (pintura.preencher ?? 'none')}
        stroke={pintura.contornar ?? 'none'}
        strokeWidth={esp}
        strokeLinejoin={pintura.juncao}
        strokeLinecap={pintura.ponta}
        strokeMiterlimit={10}
        strokeDasharray={c.tracejado && pintura.contornar ? `${esp * 2.5} ${esp * 2}` : undefined}
      />
      {pontas.map((p) => (
        <path key={p} d={p} fill={pintura.corPonta} />
      ))}
    </svg>
  )
}
