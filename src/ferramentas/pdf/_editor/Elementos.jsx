import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { carregarVariante, diagramar, pilhaCss, registrarNoNavegador } from '../../../motores/pdf/fontes'
import { caixaDe, transformavel } from './modelo'

/*
 * Elementos por cima da página (o que a pessoa pôs ou editou). Tudo em
 * pontos × escala. O texto é desenhado em SVG com a mesma quebra de linha
 * (diagramar) que vai para o PDF, então a prévia é o arquivo final.
 */

/** Variante da fonte carregada e registrada no navegador (null enquanto carrega). */
export function useVariante(fonte, negrito, italico, texto) {
  const [v, setV] = useState(null)
  useEffect(() => {
    let vivo = true
    carregarVariante(fonte, negrito, italico, texto)
      .then(async (x) => {
        await registrarNoNavegador(x)
        if (vivo) setV({ x, texto })
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [fonte, negrito, italico, texto])
  return v?.x ?? null
}

/** Texto (e carimbo) em SVG: linhas e pedaços exatamente como no PDF. */
function TextoSvg({ el, escala }) {
  const carimbo = el.tipo === 'carimbo'
  const t = carimbo ? { ...el, fonte: el.fonte ?? 'arimo', negrito: true, italico: false, alinhamento: 'centro', autoLargura: false, margem: el.margem ?? 6, entrelinha: 1.15 } : el
  const v = useVariante(t.fonte, t.negrito, t.italico, t.texto)
  if (!v) return null
  const pad = Number(t.margem) || 0
  const d = diagramar(v, { ...t, largura: t.autoLargura ? null : Math.max(1, el.w - pad * 2) })
  const w = t.autoLargura ? d.largura + pad * 2 : el.w
  const h = carimbo ? el.h : d.altura + pad * 2
  const topo = carimbo ? (el.h - d.altura) / 2 : pad
  const traco = Math.max(0.5, t.tamanho * 0.06)
  const esp = el.espessura ?? 3
  return (
    <svg width={w * escala} height={h * escala} viewBox={`0 0 ${w} ${h}`} className="block overflow-visible" aria-hidden="true">
      {carimbo ? <rect x={esp / 2} y={esp / 2} width={w - esp} height={h - esp} rx={Math.min(h * 0.18, 10)} fill="none" stroke={el.cor} strokeWidth={esp} /> : null}
      {!carimbo && el.fundo ? <rect width={w} height={h} rx={el.raio ?? 0} fill={el.fundo} /> : null}
      {!carimbo && el.borda ? <rect x={(el.larguraBorda ?? 1) / 2} y={(el.larguraBorda ?? 1) / 2} width={w - (el.larguraBorda ?? 1)} height={h - (el.larguraBorda ?? 1)} rx={el.raio ?? 0} fill="none" stroke={el.borda} strokeWidth={el.larguraBorda ?? 1} /> : null}
      <g
        fill={t.cor}
        style={{ fontFamily: pilhaCss(t.fonte), fontSize: t.tamanho, fontWeight: t.negrito ? 700 : 400, fontStyle: t.italico ? 'italic' : 'normal', letterSpacing: `${Number(t.espacamento) || 0}px`, fontKerning: 'none', fontVariantLigatures: 'none', whiteSpace: 'pre' }}
      >
        {d.linhas.map((l, i) => (
          <g key={i}>
            {l.pedacos.map((p, k) => (
              <text key={k} x={pad + p.x} y={topo + l.base}>
                {p.texto}
              </text>
            ))}
            {t.sublinhado && l.largura ? <rect x={pad + (l.pedacos[0]?.x ?? 0)} y={topo + l.base + t.tamanho * 0.13 - traco / 2} width={l.largura} height={traco} /> : null}
            {t.tachado && l.largura ? <rect x={pad + (l.pedacos[0]?.x ?? 0)} y={topo + l.base - t.tamanho * 0.28 - traco / 2} width={l.largura} height={traco} /> : null}
          </g>
        ))}
      </g>
    </svg>
  )
}

function Imagem({ el, escala }) {
  const c = { e: 0, d: 0, t: 0, b: 0, ...(el.corte ?? {}) }
  const fw = el.w / Math.max(0.05, 1 - c.e - c.d)
  const fh = el.h / Math.max(0.05, 1 - c.t - c.b)
  return (
    <div className="relative overflow-hidden" style={{ width: el.w * escala, height: el.h * escala }}>
      <img src={el.url} alt="" draggable={false} className="absolute max-w-none select-none" style={{ width: fw * escala, height: fh * escala, left: -c.e * fw * escala, top: -c.t * fh * escala }} />
    </div>
  )
}

function Forma({ el, escala }) {
  const esp = el.espessura ?? 2
  const props = { fill: el.preenchimento ?? 'none', stroke: esp > 0 ? el.cor : 'none', strokeWidth: esp, strokeDasharray: el.tracejado ? `${esp * 3} ${esp * 2}` : undefined }
  return (
    <svg width={el.w * escala} height={el.h * escala} viewBox={`0 0 ${el.w} ${el.h}`} className="block overflow-visible" aria-hidden="true">
      {el.tipo === 'elipse' ? <ellipse cx={el.w / 2} cy={el.h / 2} rx={Math.max(0, el.w / 2 - esp / 2)} ry={Math.max(0, el.h / 2 - esp / 2)} {...props} /> : <rect x={esp / 2} y={esp / 2} width={Math.max(0, el.w - esp)} height={Math.max(0, el.h - esp)} rx={el.raio ?? 0} {...props} />}
    </svg>
  )
}

/** Linha, seta, caneta e marcações: desenhadas na página inteira (coordenadas da página). */
export function Traco({ el, escala, W, H }) {
  const esp = el.espessura ?? 2
  const opac = (el.opacidade ?? (el.tipo === 'caneta' && el.modo === 'marca' ? 45 : el.tipo === 'marcacao' && (el.estilo ?? 'destaque') === 'destaque' ? 40 : 100)) / 100
  const misturar = (el.tipo === 'caneta' && el.modo === 'marca') || (el.tipo === 'marcacao' && (el.estilo ?? 'destaque') === 'destaque')
  let corpo = null
  if (el.tipo === 'linha' || el.tipo === 'seta') {
    const ang = Math.atan2(el.y2 - el.y1, el.x2 - el.x1)
    const ponta = Math.max(6, esp * 3.2)
    const recuo = el.tipo === 'seta' ? ponta * 0.8 : 0
    const cabeca = (x, y, a) => `M${x},${y} L${x - Math.cos(a - 0.45) * ponta},${y - Math.sin(a - 0.45) * ponta} L${x - Math.cos(a + 0.45) * ponta},${y - Math.sin(a + 0.45) * ponta} Z`
    corpo = (
      <g>
        <line x1={el.x1 + (el.tipo === 'seta' && el.duasPontas ? Math.cos(ang) * recuo : 0)} y1={el.y1 + (el.tipo === 'seta' && el.duasPontas ? Math.sin(ang) * recuo : 0)} x2={el.x2 - Math.cos(ang) * recuo} y2={el.y2 - Math.sin(ang) * recuo} stroke={el.cor} strokeWidth={esp} strokeLinecap="round" strokeDasharray={el.tracejado ? `${esp * 3} ${esp * 2}` : undefined} />
        {el.tipo === 'seta' ? <path d={cabeca(el.x2, el.y2, ang)} fill={el.cor} /> : null}
        {el.tipo === 'seta' && el.duasPontas ? <path d={cabeca(el.x1, el.y1, ang + Math.PI)} fill={el.cor} /> : null}
      </g>
    )
  } else if (el.tipo === 'caneta') {
    const d = el.pontos.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ') + (el.pontos.length === 1 ? ` l0.01,0` : '')
    corpo = <path d={d} fill="none" stroke={el.cor} strokeWidth={esp} strokeLinecap={el.modo === 'marca' ? 'square' : 'round'} strokeLinejoin="round" />
  } else if (el.tipo === 'marcacao') {
    const estilo = el.estilo ?? 'destaque'
    corpo = (
      <g fill={el.cor ?? '#ffe600'}>
        {el.retangulos.map(([x, y, w, h], i) => {
          const t = Math.max(0.8, h * 0.08)
          return estilo === 'destaque' ? <rect key={i} x={x} y={y} width={w} height={h} /> : estilo === 'sublinhado' ? <rect key={i} x={x} y={y + h - t * 1.2} width={w} height={t} /> : <rect key={i} x={x} y={y + h / 2 - t / 2} width={w} height={t} />
        })}
      </g>
    )
  }
  return (
    <svg width={W * escala} height={H * escala} viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 overflow-visible" style={{ opacity: opac, mixBlendMode: misturar ? 'multiply' : undefined }} aria-hidden="true">
      {corpo}
    </svg>
  )
}

/** Um elemento de caixa (texto, imagem, forma, carimbo, comentário). */
export function ElementoCaixa({ el, escala, editando }) {
  if (el.tipo === 'comentario') {
    return (
      <span className="grid size-full place-items-center rounded-md shadow-md" style={{ background: el.cor ?? '#f5c400', color: '#1d1d1f' }} title={el.texto}>
        <Icone nome="balao" tamanho={Math.max(10, 13 * escala)} />
      </span>
    )
  }
  const estilo = { transform: `rotate(${el.rot || 0}deg) scale(${el.espelhoH ? -1 : 1}, ${el.espelhoV ? -1 : 1})`, opacity: (el.opacidade ?? 100) / 100, transformOrigin: 'center' }
  let corpo = null
  if (el.tipo === 'texto' || el.tipo === 'carimbo') corpo = editando ? null : <TextoSvg el={el} escala={escala} />
  else if (el.tipo === 'imagem') corpo = <Imagem el={el} escala={escala} />
  else if (el.tipo === 'retangulo' || el.tipo === 'elipse') corpo = <Forma el={el} escala={escala} />
  return (
    <div className="size-full" style={estilo}>
      {corpo}
    </div>
  )
}

/* ─── Seleção: mover, girar e mudar o tamanho ─────────────────────────── */

const ALCAS = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
const CURSOR = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize' }
const POS = { nw: [0, 0], n: [0.5, 0], ne: [1, 0], e: [1, 0.5], se: [1, 1], s: [0.5, 1], sw: [0, 1], w: [0, 0.5] }

/**
 * Moldura da seleção. `aoMudar(patch, fim)` recebe x/y/w/h/rot novos.
 * Imagens e carimbos mantêm a proporção nos cantos (Shift solta).
 */
export function Moldura({ el, escala, aoMudar, aoComecar }) {
  const caixa = caixaDe(el)
  const giravel = transformavel(el)
  const proporcao = el.tipo === 'imagem' || el.tipo === 'carimbo'
  const so = !giravel

  const arrastar = (modo) => (e) => {
    e.stopPropagation()
    e.preventDefault()
    aoComecar?.()
    const ini = { x: e.clientX, y: e.clientY, el: { ...el } }
    const rot = ((el.rot || 0) * Math.PI) / 180
    const cos = Math.cos(rot)
    const sin = Math.sin(rot)
    const centro = { x: el.x + el.w / 2, y: el.y + el.h / 2 }
    const r0 = e.currentTarget.closest('[data-pagina]').getBoundingClientRect()
    const mover = (ev) => {
      const dx = (ev.clientX - ini.x) / escala
      const dy = (ev.clientY - ini.y) / escala
      if (modo === 'girar') {
        const px = (ev.clientX - r0.left) / escala
        const py = (ev.clientY - r0.top) / escala
        let a = (Math.atan2(py - centro.y, px - centro.x) * 180) / Math.PI + 90
        a = ((a % 360) + 360) % 360
        if (!ev.shiftKey) for (const alvo of [0, 90, 180, 270, 360]) if (Math.abs(a - alvo) < 4) a = alvo % 360
        aoMudar({ rot: Math.round(a * 10) / 10 })
        return
      }
      // Delta no sistema da caixa (girada).
      const lx = dx * cos + dy * sin
      const ly = -dx * sin + dy * cos
      let { w, h } = ini.el
      let cxL = 0
      let cyL = 0
      if (modo.includes('e')) {
        w = Math.max(6, ini.el.w + lx)
        cxL = (w - ini.el.w) / 2
      }
      if (modo.includes('w')) {
        w = Math.max(6, ini.el.w - lx)
        cxL = -(w - ini.el.w) / 2
      }
      if (modo.includes('s')) {
        h = Math.max(6, ini.el.h + ly)
        cyL = (h - ini.el.h) / 2
      }
      if (modo.includes('n')) {
        h = Math.max(6, ini.el.h - ly)
        cyL = -(h - ini.el.h) / 2
      }
      if (proporcao !== ev.shiftKey && modo.length === 2) {
        const k = Math.max(w / ini.el.w, h / ini.el.h)
        const nw = ini.el.w * k
        const nh = ini.el.h * k
        cxL = (modo.includes('e') ? 1 : -1) * (nw - ini.el.w) / 2
        cyL = (modo.includes('s') ? 1 : -1) * (nh - ini.el.h) / 2
        w = nw
        h = nh
      }
      const cx = ini.el.x + ini.el.w / 2 + cxL * cos - cyL * sin
      const cy = ini.el.y + ini.el.h / 2 + cxL * sin + cyL * cos
      const patch = { x: cx - w / 2, y: cy - h / 2, w, ...(el.tipo === 'texto' ? { autoLargura: false } : { h }) }
      aoMudar(patch)
    }
    const soltar = () => {
      removeEventListener('pointermove', mover)
      removeEventListener('pointerup', soltar)
      aoMudar({}, true)
    }
    addEventListener('pointermove', mover)
    addEventListener('pointerup', soltar)
  }

  if (so) {
    return <div className="pointer-events-none absolute rounded-sm outline-2 outline-offset-2 outline-acento" style={{ left: caixa.x * escala, top: caixa.y * escala, width: caixa.w * escala, height: caixa.h * escala }} data-moldura="" />
  }
  return (
    <div className="pointer-events-none absolute" style={{ left: el.x * escala, top: el.y * escala, width: el.w * escala, height: el.h * escala, transform: `rotate(${el.rot || 0}deg)` }} data-moldura="">
      <div className="absolute -inset-px outline-2 outline-acento" />
      <span className="pointer-events-auto absolute left-1/2 grid size-5 -translate-x-1/2 cursor-grab place-items-center rounded-full border-2 border-white bg-acento text-white shadow" style={{ top: -26 }} onPointerDown={arrastar('girar')} title="Girar (Shift: sem encaixar)" aria-label="Girar" data-alca="girar">
        <Icone nome="girar" tamanho={11} />
      </span>
      {ALCAS.filter((a) => (el.tipo === 'texto' ? a === 'e' || a === 'w' : true)).map((a) => (
        <span
          key={a}
          onPointerDown={arrastar(a)}
          className="pointer-events-auto absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-white bg-acento shadow"
          style={{ left: `${POS[a][0] * 100}%`, top: `${POS[a][1] * 100}%`, cursor: CURSOR[a] }}
          data-alca={a}
          aria-hidden="true"
        />
      ))}
    </div>
  )
}

/** Pontas arrastáveis da linha/seta. */
export function PontasLinha({ el, escala, aoMudar, aoComecar }) {
  const arrastar = (qual) => (e) => {
    e.stopPropagation()
    e.preventDefault()
    aoComecar?.()
    const r0 = e.currentTarget.closest('[data-pagina]').getBoundingClientRect()
    const mover = (ev) => {
      const x = (ev.clientX - r0.left) / escala
      const y = (ev.clientY - r0.top) / escala
      aoMudar(qual === 1 ? { x1: x, y1: y } : { x2: x, y2: y })
    }
    const soltar = () => {
      removeEventListener('pointermove', mover)
      removeEventListener('pointerup', soltar)
      aoMudar({}, true)
    }
    addEventListener('pointermove', mover)
    addEventListener('pointerup', soltar)
  }
  return (
    <>
      {[1, 2].map((q) => (
        <span key={q} onPointerDown={arrastar(q)} className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-full border-2 border-white bg-acento shadow" style={{ left: el[`x${q}`] * escala, top: el[`y${q}`] * escala }} data-ponta={q} aria-hidden="true" />
      ))}
    </>
  )
}

/* ─── Escrever direto na página ──────────────────────────────────────── */

/**
 * Caixa de digitação por cima do texto (mesma fonte, tamanho, cor e
 * entrelinha). Ao sair (clique fora, Esc), volta a ser o desenho em SVG.
 */
export function TextoNaPagina({ el, escala, aoMudar, aoSair, oculto = false }) {
  const area = useRef(null)
  const v = useVariante(el.fonte, el.negrito, el.italico, el.texto)
  useLayoutEffect(() => {
    const t = area.current
    if (!t) return
    t.focus()
    t.setSelectionRange(t.value.length, t.value.length)
  }, [Boolean(v)])
  useLayoutEffect(() => {
    const t = area.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = `${t.scrollHeight}px`
  })
  if (!v) return null
  const pad = Number(el.margem) || 0
  const d = diagramar(v, { ...el, largura: el.autoLargura ? null : Math.max(1, el.w - pad * 2) })
  const alturaLinha = el.tamanho * (el.entrelinha || 1.2)
  return (
    <textarea
      ref={area}
      value={el.texto}
      onChange={(e) => aoMudar({ texto: e.target.value })}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          aoSair()
        }
        e.stopPropagation()
      }}
      onBlur={aoSair}
      onPointerDown={(e) => e.stopPropagation()}
      spellCheck={false}
      wrap={el.autoLargura ? 'off' : 'soft'}
      aria-label="Texto"
      data-texto-na-pagina=""
      className="absolute resize-none overflow-hidden border-0 bg-transparent p-0 outline-2 outline-offset-2 outline-acento"
      style={{
        left: el.x * escala,
        top: el.y * escala,
        width: (el.autoLargura ? Math.max(d.largura + el.tamanho, el.tamanho * 2) : el.w) * escala,
        padding: `${pad * escala}px`,
        transform: `rotate(${el.rot || 0}deg)`,
        transformOrigin: 'top left',
        fontFamily: pilhaCss(el.fonte),
        fontSize: el.tamanho * escala,
        lineHeight: `${alturaLinha * escala}px`,
        fontWeight: el.negrito ? 700 : 400,
        fontStyle: el.italico ? 'italic' : 'normal',
        letterSpacing: `${(Number(el.espacamento) || 0) * escala}px`,
        textDecoration: [el.sublinhado ? 'underline' : '', el.tachado ? 'line-through' : ''].join(' ').trim() || 'none',
        color: el.cor,
        textAlign: el.alinhamento === 'centro' ? 'center' : el.alinhamento === 'direita' ? 'right' : el.alinhamento === 'justificado' ? 'justify' : 'left',
        fontKerning: 'none',
        fontVariantLigatures: 'none',
        background: el.fundo ?? 'transparent',
        caretColor: el.cor,
        whiteSpace: el.autoLargura ? 'pre' : 'pre-wrap',
        // Oculto: a página ainda mostra o original (não duplica); o foco já fica aqui.
        opacity: oculto ? 0 : (el.opacidade ?? 100) / 100,
      }}
    />
  )
}
