import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { carregarVariante, pilhaCss, registrarNoNavegador } from '../../../motores/pdf/fontes'
import { ESTILO_TRECHO, diagramarTexto, estiloBase, normalizar, variantesDoTexto } from '../../../motores/pdf/rico'
import { caixaDe, transformavel } from './modelo'
import { t } from '../../../i18n/index.js'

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

/**
 * Todas as variantes de fonte que um texto usa (um estilo por trecho),
 * carregadas e registradas no navegador: Map chave → variante (null enquanto
 * carrega; ao mudar o texto, a anterior continua valendo até a nova chegar).
 */
export function useTexto(el) {
  const lista = variantesDoTexto(el)
  const chave = JSON.stringify(lista.map((x) => [x.chave, x.texto]))
  const [r, setR] = useState(null)
  useEffect(() => {
    let vivo = true
    Promise.all(
      variantesDoTexto(el).map(async (x) => {
        const v = await carregarVariante(x.fonte, x.negrito, x.italico, x.texto)
        await registrarNoNavegador(v)
        return [x.chave, v]
      }),
    )
      .then((pares) => vivo && setR({ vs: new Map(pares) }))
      .catch(() => {})
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])
  return r?.vs ?? null
}

/** Texto (e carimbo) em SVG: linhas e pedaços exatamente como no PDF, cada trecho com o seu estilo. */
function TextoSvg({ el, escala }) {
  const carimbo = el.tipo === 'carimbo'
  const t = carimbo ? { ...el, fonte: el.fonte ?? 'arimo', negrito: true, italico: false, alinhamento: 'centro', autoLargura: false, margem: el.margem ?? 6, entrelinha: 1.15 } : el
  const vs = useTexto(t)
  if (!vs) return null
  const pad = Number(t.margem) || 0
  const d = diagramarTexto(vs, t, t.autoLargura ? null : Math.max(1, el.w - pad * 2))
  const w = t.autoLargura ? d.largura + pad * 2 : el.w
  const h = carimbo ? el.h : d.altura + pad * 2
  const topo = carimbo ? (el.h - d.altura) / 2 : pad
  const esp = el.espessura ?? 3
  return (
    <svg width={w * escala} height={h * escala} viewBox={`0 0 ${w} ${h}`} className="block overflow-visible" aria-hidden="true">
      {carimbo ? <rect x={esp / 2} y={esp / 2} width={w - esp} height={h - esp} rx={Math.min(h * 0.18, 10)} fill="none" stroke={el.cor} strokeWidth={esp} /> : null}
      {!carimbo && el.fundo ? <rect width={w} height={h} rx={el.raio ?? 0} fill={el.fundo} /> : null}
      {!carimbo && el.borda ? <rect x={(el.larguraBorda ?? 1) / 2} y={(el.larguraBorda ?? 1) / 2} width={w - (el.larguraBorda ?? 1)} height={h - (el.larguraBorda ?? 1)} rx={el.raio ?? 0} fill="none" stroke={el.borda} strokeWidth={el.larguraBorda ?? 1} /> : null}
      <g style={{ letterSpacing: `${Number(t.espacamento) || 0}px`, fontKerning: 'none', fontVariantLigatures: 'none', whiteSpace: 'pre' }}>
        {d.linhas.map((l, i) => (
          <g key={i}>
            {l.pedacos.map((p, k) => {
              const e = d.estilos[p.e]
              return (
                <text key={k} x={pad + p.x} y={topo + l.base} fill={e.cor} style={{ fontFamily: pilhaCss(e.fonte), fontSize: e.tamanho, fontWeight: e.negrito ? 700 : 400, fontStyle: e.italico ? 'italic' : 'normal' }}>
                  {p.texto}
                </text>
              )
            })}
            {l.tracos.map((q, k) => {
              const e = d.estilos[q.e]
              const traco = Math.max(0.5, e.tamanho * 0.06)
              const y = q.tipo === 'sublinhado' ? topo + l.base + e.tamanho * 0.13 - traco / 2 : topo + l.base - e.tamanho * 0.28 - traco / 2
              return <rect key={`t${k}`} x={pad + q.x} y={y} width={q.w} height={traco} fill={e.cor} />
            })}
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
      <span className="pointer-events-auto absolute left-1/2 grid size-5 -translate-x-1/2 cursor-grab place-items-center rounded-full border-2 border-white bg-acento text-white shadow" style={{ top: -26 }} onPointerDown={arrastar('girar')} title={t('Girar (Shift: sem encaixar)')} aria-label={t('Girar')} data-alca="girar">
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

/** Estilo CSS de um trecho (na escala da tela). */
function cssDoTrecho(tr, escala) {
  return {
    fontFamily: pilhaCss(tr.fonte),
    fontSize: `${tr.tamanho * escala}px`,
    fontWeight: tr.negrito ? '700' : '400',
    fontStyle: tr.italico ? 'italic' : 'normal',
    color: tr.cor,
    textDecoration: [tr.sublinhado ? 'underline' : '', tr.tachado ? 'line-through' : ''].join(' ').trim() || 'none',
  }
}

/** Põe no campo um <span> por trecho, cada um com o que tem de próprio em data-e. */
function montarCampo(div, el, escala) {
  div.textContent = ''
  const base = estiloBase(el)
  const lista = el.trechos?.length ? el.trechos : [{ t: String(el.texto ?? '') }]
  for (const tr of lista) {
    const span = document.createElement('span')
    const meu = Object.fromEntries(ESTILO_TRECHO.filter((k) => tr[k] !== undefined).map((k) => [k, tr[k]]))
    span.dataset.e = JSON.stringify(meu)
    Object.assign(span.style, cssDoTrecho({ ...base, ...meu }, escala))
    span.textContent = tr.t
    div.append(span)
  }
}

/** Lê o campo de volta: { texto, trechos } (quebras de linha como \n). */
function lerCampo(div) {
  const trechos = []
  const por = (no, t) => {
    const span = no.parentElement?.closest('[data-e]')
    const meu = span && div.contains(span) ? JSON.parse(span.dataset.e || '{}') : {}
    const ultimo = trechos[trechos.length - 1]
    if (ultimo && JSON.stringify({ ...ultimo, t: 0 }) === JSON.stringify({ ...meu, t: 0 })) ultimo.t += t
    else trechos.push({ ...meu, t })
  }
  const andar = (no) => {
    for (const filho of no.childNodes) {
      if (filho.nodeType === Node.TEXT_NODE) por(filho, filho.data)
      else if (filho.nodeName === 'BR') por(filho, '\n')
      else {
        // Alguns navegadores põem um <div> por linha nova.
        if (/^(DIV|P)$/.test(filho.nodeName) && trechos.some((x) => x.t)) por(filho, '\n')
        andar(filho)
      }
    }
  }
  andar(div)
  return { texto: trechos.map((x) => x.t).join(''), trechos }
}

/** Posição (em letras) de um ponto do DOM dentro do campo, contando <br> como uma. */
function posicaoNoCampo(div, no, desl) {
  let pos = 0
  let achou = false
  const andar = (n) => {
    for (const [i, filho] of [...n.childNodes].entries()) {
      if (achou) return
      if (n === no && i === desl) {
        achou = true
        return
      }
      if (filho.nodeType === Node.TEXT_NODE) {
        if (filho === no) {
          pos += desl
          achou = true
          return
        }
        pos += filho.data.length
      } else if (filho.nodeName === 'BR') pos += 1
      else andar(filho)
    }
  }
  andar(div)
  return pos
}

/** Ponto do DOM (nó de texto, deslocamento) da posição `pos` no campo. */
function pontoNoCampo(div, pos) {
  const andador = document.createTreeWalker(div, NodeFilter.SHOW_TEXT)
  let resta = pos
  let ultimo = null
  for (let n = andador.nextNode(); n; n = andador.nextNode()) {
    if (resta <= n.data.length) return [n, resta]
    resta -= n.data.length
    ultimo = n
  }
  return ultimo ? [ultimo, ultimo.data.length] : [div, div.childNodes.length]
}

function faixaDoDom(div, inicio, fim) {
  const r = document.createRange()
  r.setStart(...pontoNoCampo(div, inicio))
  r.setEnd(...pontoNoCampo(div, fim))
  return r
}

const temDestaque = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined'

/**
 * Campo de digitação por cima do texto, com um estilo por trecho: selecione
 * um pedaço e mude só ele (pelo painel ou Ctrl+B/I/U). Enquanto o painel
 * tem o foco, a seleção continua marcada. Ao sair (clique fora, Esc), volta
 * a ser o desenho em SVG.
 *   aoSelecao({ inicio, fim })  a seleção mudou
 *   aoAtalho(chave)             Ctrl+B / I / U
 */
export function TextoNaPagina({ el, escala, aoMudar, aoSair, aoSelecao, aoAtalho, aoDesfazer, aoRefazer, oculto = false }) {
  const campo = useRef(null)
  const faixa = useRef({ inicio: String(el.texto ?? '').length, fim: String(el.texto ?? '').length })
  const esperado = useRef(null) // assinatura que o próprio campo acabou de mandar (não remonta)
  const vs = useTexto(el)
  const assinatura = JSON.stringify([el.texto, el.trechos ?? null, ...ESTILO_TRECHO.map((k) => el[k] ?? null), escala])
  const avisar = useRef(aoSelecao)
  avisar.current = aoSelecao
  const sair = useRef(aoSair)
  sair.current = aoSair

  const marcar = () => {
    const div = campo.current
    if (!div || !temDestaque()) return
    const { inicio, fim } = faixa.current
    if (fim > inicio && document.activeElement !== div) CSS.highlights.set('hpdf-selecao', new Highlight(faixaDoDom(div, inicio, fim)))
    else CSS.highlights.delete('hpdf-selecao')
  }

  // Monta (ou remonta quando o texto/estilo mudou por fora) e devolve a seleção.
  useLayoutEffect(() => {
    const div = campo.current
    if (!div || !vs) return
    if (esperado.current === assinatura) return
    const primeiraVez = !div.childNodes.length && !esperado.current
    montarCampo(div, el, escala)
    esperado.current = assinatura
    const total = String(el.texto ?? '').length
    faixa.current = { inicio: Math.min(faixa.current.inicio, total), fim: Math.min(faixa.current.fim, total) }
    if (primeiraVez) {
      div.focus()
      faixa.current = { inicio: total, fim: total }
    }
    if (document.activeElement === div) {
      const s = getSelection()
      s.removeAllRanges()
      s.addRange(faixaDoDom(div, faixa.current.inicio, faixa.current.fim))
    }
    marcar()
  })

  // Seleção: guarda a faixa e avisa o editor (o painel mostra o estilo dela).
  useEffect(() => {
    const aoMudarSelecao = () => {
      const div = campo.current
      const s = getSelection()
      if (!div || !s.rangeCount || document.activeElement !== div) return
      const r = s.getRangeAt(0)
      if (!div.contains(r.startContainer) || !div.contains(r.endContainer)) return
      const inicio = posicaoNoCampo(div, r.startContainer, r.startOffset)
      const fim = posicaoNoCampo(div, r.endContainer, r.endOffset)
      const f = { inicio: Math.min(inicio, fim), fim: Math.max(inicio, fim) }
      if (f.inicio === faixa.current.inicio && f.fim === faixa.current.fim) return
      faixa.current = f
      avisar.current?.(f)
    }
    document.addEventListener('selectionchange', aoMudarSelecao)
    // Clique fora do texto e fora do painel: termina a edição.
    const fora = (e) => {
      const div = campo.current
      if (!div || div.contains(e.target) || e.target.closest?.('[data-painel-opcoes]')) return
      sair.current?.()
    }
    document.addEventListener('pointerdown', fora, true)
    return () => {
      document.removeEventListener('selectionchange', aoMudarSelecao)
      document.removeEventListener('pointerdown', fora, true)
      if (temDestaque()) CSS.highlights.delete('hpdf-selecao')
    }
  }, [])

  if (!vs) return null
  const pad = Number(el.margem) || 0
  const d = diagramarTexto(vs, el, el.autoLargura ? null : Math.max(1, el.w - pad * 2))
  const maior = Math.max(...d.estilos.map((e) => e.tamanho))
  const alturaLinha = el.tamanho * (el.entrelinha || 1.2)
  return (
    <div
      ref={campo}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={t('Texto')}
      tabIndex={0}
      onInput={(e) => {
        const r = lerCampo(e.currentTarget)
        const trechos = normalizar(el, r.trechos)
        esperado.current = JSON.stringify([r.texto, trechos ?? null, ...ESTILO_TRECHO.map((k) => el[k] ?? null), escala])
        aoMudar({ texto: r.texto, trechos })
      }}
      onFocus={marcar}
      onBlur={(e) => {
        // Foi para o painel: continua editando (a seleção fica marcada). Tab para fora: sai.
        if (e.relatedTarget && !e.relatedTarget.closest?.('[data-painel-opcoes]')) aoSair()
        else requestAnimationFrame(marcar)
      }}
      onKeyDown={(e) => {
        const k = e.key.toLowerCase()
        if (e.key === 'Escape') {
          e.preventDefault()
          aoSair()
        } else if (e.key === 'Enter') {
          e.preventDefault()
          document.execCommand('insertText', false, '\n')
        } else if ((e.ctrlKey || e.metaKey) && !e.altKey && ['b', 'i', 'u'].includes(k)) {
          e.preventDefault()
          aoAtalho?.({ b: 'negrito', i: 'italico', u: 'sublinhado' }[k])
        } else if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'z' || k === 'y')) {
          e.preventDefault()
          if (k === 'z' && !e.shiftKey) aoDesfazer?.()
          else aoRefazer?.()
        }
        e.stopPropagation()
      }}
      onPaste={(e) => {
        e.preventDefault()
        document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
      }}
      onPointerDown={(e) => e.stopPropagation()}
      spellCheck={false}
      data-texto-na-pagina=""
      className="absolute overflow-hidden border-0 bg-transparent p-0 outline-2 outline-offset-2 outline-acento"
      style={{
        left: el.x * escala,
        top: el.y * escala,
        width: (el.autoLargura ? Math.max(d.largura + maior, maior * 2) : el.w) * escala,
        minHeight: alturaLinha * escala,
        padding: `${pad * escala}px`,
        transform: `rotate(${el.rot || 0}deg)`,
        transformOrigin: 'top left',
        // A fonte do campo é a do texto: a linha mínima é a dele (trechos maiores a esticam).
        fontFamily: pilhaCss(el.fonte),
        fontSize: el.tamanho * escala,
        lineHeight: el.entrelinha || 1.2,
        letterSpacing: `${(Number(el.espacamento) || 0) * escala}px`,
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
