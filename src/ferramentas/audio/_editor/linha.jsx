import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { tempo } from '../../../componentes/editor/Comum'
import { useTema } from '../../../nucleo/preferencias'
import { TAXA } from './dsp.js'
import { comprimento, fimDe, fadesEfetivos, valorEnvelope } from './projeto.js'
import { t, tagIdioma, tn } from '../../../i18n/index.js'

/*
 * Linha do tempo multipista: régua, faixas (cabeçalho + clipes com a forma
 * de onda), seleção de trecho, cabeça de leitura e o navegador embaixo.
 *
 *   faixa do clipe (topo, 16 px)  arrasta = move o clipe (também para outra faixa)
 *   bordas do clipe               arrasta = apara o começo/fim
 *   corpo                         arrasta = seleciona um trecho; clique = posiciona o cursor
 *   duplo clique                  seleciona o clipe inteiro
 */

export const CORES = ['#8b5cf6', '#0ea5e9', '#f59e0b', '#ec4899', '#10b981', '#ef4444']
export const PPS_MIN = 0.5
export const PPS_MAX = 600
const CAB = 16 // altura da faixa de título do clipe
const BORDA = 7 // px para pegar a borda do clipe
const REGUA = 26
const LARGURA_CAB = 148

const limitar = (v, a, b) => Math.min(Math.max(v, a), b)
const dbParaGanho = (db) => 10 ** (db / 20)

/** Passo das marcas da régua para ~90 px entre rótulos. */
function passoRegua(pps) {
  const alvo = 90 / pps
  const passos = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200, 1800, 3600]
  return passos.find((p) => p >= alvo) ?? 3600
}

function rotuloRegua(t, passo) {
  const m = Math.floor(t / 60)
  const s = t - m * 60
  if (passo >= 1) return `${m}:${String(Math.round(s)).padStart(2, '0')}`
  const casas = passo >= 0.1 ? 1 : 2
  return `${m}:${s.toFixed(casas).padStart(3 + casas, '0')}`
}

function prepararCanvas(cv) {
  const dpr = window.devicePixelRatio || 1
  const w = cv.clientWidth
  const h = cv.clientHeight
  if (!w || !h) return null
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr)
    cv.height = Math.round(h * dpr)
  }
  const c = cv.getContext('2d')
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  return { c, w, h }
}

const corCss = (el, nome) => getComputedStyle(el).getPropertyValue(nome).trim()

/** Nível de picos certo para `quadrosPorPx` (o mais grosso que ainda tem detalhe). */
function nivelPara(analise, quadrosPorPx) {
  let nv = analise.niveis[0]
  for (const n of analise.niveis) if (n.porColuna <= quadrosPorPx) nv = n
  return nv
}

/**
 * Desenha a onda de um clipe entre x0 e x1 (px da tela). Mostra o ganho e os
 * fades do clipe (a onda sobe e desce como vai soar).
 */
function desenharOndaClipe(c, { clipe, fonte, fades, x0, x1, y, h, inicio, pps, ampliar, cor }) {
  const a = fonte?.analise
  if (!a) return
  const vel = clipe.velocidade
  const quadrosPorPx = (vel * TAXA) / pps
  const nv = nivelPara(a, quadrosPorPx)
  const meio = y + h / 2
  const escala = (h / 2 - 1) * ampliar * dbParaGanho(clipe.ganho)
  const comp = comprimento(clipe)
  c.fillStyle = cor
  for (let x = Math.floor(x0); x < x1; x += 1) {
    const t = inicio + x / pps - clipe.inicio
    const t2 = t + 1 / pps
    if (t2 <= 0 || t >= comp) continue
    // Trecho da fonte coberto por este pixel.
    let s0
    let s1
    if (clipe.inverter) {
      s1 = clipe.de + clipe.dur - Math.max(0, t) * vel
      s0 = clipe.de + clipe.dur - Math.min(comp, t2) * vel
    } else {
      s0 = clipe.de + Math.max(0, t) * vel
      s1 = clipe.de + Math.min(comp, t2) * vel
    }
    const i0 = Math.floor((s0 * TAXA) / nv.porColuna)
    const i1 = Math.max(i0 + 1, Math.ceil((s1 * TAXA) / nv.porColuna))
    let mi = 0
    let ma = 0
    for (let i = i0; i < i1 && i < nv.min.length; i += 1) {
      if (nv.min[i] < mi) mi = nv.min[i]
      if (nv.max[i] > ma) ma = nv.max[i]
    }
    // Fades (o que se ouve).
    let g = 1
    const tm = t + 0.5 / pps
    if (fades) {
      if (fades.fadeIn > 0 && tm < fades.fadeIn) g *= tm / fades.fadeIn
      if (fades.fadeOut > 0 && tm > comp - fades.fadeOut) g *= (comp - tm) / fades.fadeOut
    }
    const topo = Math.max(y, meio - (ma / 32767) * escala * g)
    const base = Math.min(y + h, meio - (mi / 32767) * escala * g)
    c.fillRect(x, topo, 1, Math.max(1, base - topo))
  }
}

/**
 * Linha do tempo. Recebe o projeto, as fontes (com análise), a vista
 * { inicio, pps } e a seleção { a, b, faixas } (ou null); avisa as mudanças.
 */
export function Linha({
  projeto,
  fontes,
  vista,
  aoVista,
  aoLargura,
  sel,
  aoSel,
  cursor,
  aoCursor,
  clipeSel,
  aoClipe,
  faixaSel,
  aoFaixa,
  alturaFaixa,
  ampliar,
  ima,
  aoMoverClipe,
  aoAparar,
  aoSoltar,
  aoMenu,
  aoMudarFaixa,
  cabecaRef,
  gravando,
  desativado,
  aoArquivos,
}) {
  const tema = useTema()
  const area = useRef(null) // área rolável das faixas
  const tela = useRef(null)
  const regua = useRef(null)
  const nav = useRef(null)
  const [largura, setLargura] = useState(0)
  const arrasto = useRef(null)
  const [cursorCss, setCursorCss] = useState('default')
  const [soltando, setSoltando] = useState(false)
  const [renomeando, setRenomeando] = useState(null)

  const faixas = projeto.faixas
  const alturaTotal = faixas.length * alturaFaixa
  const duracao = projeto.clipes.reduce((m, c) => Math.max(m, fimDe(c)), 0)
  const visivel = largura / vista.pps
  const extensao = Math.max(duracao + 10, vista.inicio + visivel, 30)

  // Largura da área de desenho.
  useLayoutEffect(() => {
    const el = tela.current?.parentElement
    if (!el) return undefined
    const ro = new ResizeObserver(() => {
      setLargura(el.clientWidth)
      aoLargura?.(el.clientWidth)
    })
    ro.observe(el)
    setLargura(el.clientWidth)
    aoLargura?.(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const xDe = (t) => (t - vista.inicio) * vista.pps
  const tDe = (x) => vista.inicio + x / vista.pps

  /* ─── Desenho das faixas ─────────────────────────────────────────────── */
  useLayoutEffect(() => {
    const cv = tela.current
    if (!cv) return
    const r = prepararCanvas(cv)
    if (!r) return
    const { c, w } = r
    const borda = corCss(cv, '--color-borda')
    const tinta = corCss(cv, '--color-tinta')
    const acento = corCss(cv, '--color-acento')
    const fundoSuave = corCss(cv, '--color-superficie-2')
    // Grade de tempo (fraca) atrás de tudo.
    const passo = passoRegua(vista.pps)
    c.strokeStyle = borda
    c.globalAlpha = 0.5
    c.lineWidth = 1
    for (let t = Math.floor(vista.inicio / passo) * passo; t < vista.inicio + w / vista.pps; t += passo) {
      const x = Math.round(xDe(t)) + 0.5
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, alturaTotal)
      c.stroke()
    }
    c.globalAlpha = 1
    faixas.forEach((f, i) => {
      const y0 = i * alturaFaixa
      if (f.id === faixaSel) {
        c.fillStyle = fundoSuave
        c.globalAlpha = 0.6
        c.fillRect(0, y0, w, alturaFaixa)
        c.globalAlpha = 1
      }
      c.strokeStyle = borda
      c.beginPath()
      c.moveTo(0, y0 + alturaFaixa - 0.5)
      c.lineTo(w, y0 + alturaFaixa - 0.5)
      c.stroke()
      const cor = CORES[f.cor % CORES.length]
      const fades = fadesEfetivos(projeto, f.id)
      const mudo = f.mudo || (faixas.some((x) => x.solo) && !f.solo)
      for (const cl of projeto.clipes) {
        if (cl.faixa !== f.id) continue
        const xa = xDe(cl.inicio)
        const xb = xDe(fimDe(cl))
        if (xb < 0 || xa > w) continue
        const y = y0 + 3
        const h = alturaFaixa - 6
        const escolhido = cl.id === clipeSel
        c.globalAlpha = mudo ? 0.35 : 1
        // Corpo
        c.fillStyle = cor
        c.globalAlpha = (mudo ? 0.35 : 1) * 0.16
        c.beginPath()
        c.roundRect(xa, y, xb - xa, h, 5)
        c.fill()
        // Faixa de título
        c.globalAlpha = (mudo ? 0.35 : 1) * (escolhido ? 0.9 : 0.55)
        c.beginPath()
        c.roundRect(xa, y, xb - xa, CAB, [5, 5, 0, 0])
        c.fill()
        c.globalAlpha = mudo ? 0.35 : 1
        // Onda
        c.save()
        c.beginPath()
        c.rect(Math.max(0, xa), y + CAB, Math.min(w, xb) - Math.max(0, xa), h - CAB)
        c.clip()
        desenharOndaClipe(c, { clipe: cl, fonte: fontes.get(cl.fonte), fades: fades.get(cl.id), x0: Math.max(0, xa), x1: Math.min(w, xb), y: y + CAB, h: h - CAB, inicio: vista.inicio, pps: vista.pps, ampliar, cor })
        // Linhas dos fades
        const fd = fades.get(cl.id)
        if (fd && (fd.fadeIn > 0 || fd.fadeOut > 0)) {
          c.strokeStyle = tinta
          c.globalAlpha = 0.5
          c.setLineDash([3, 3])
          c.beginPath()
          c.moveTo(xa, y + h)
          c.lineTo(xa + fd.fadeIn * vista.pps, y + CAB)
          c.lineTo(xb - fd.fadeOut * vista.pps, y + CAB)
          c.lineTo(xb, y + h)
          c.stroke()
          c.setLineDash([])
        }
        c.restore()
        // Nome e marcas (velocidade, tom, invertido, efeitos)
        c.globalAlpha = mudo ? 0.5 : 1
        c.fillStyle = '#fff'
        c.font = '600 10.5px system-ui, sans-serif'
        c.textBaseline = 'middle'
        const marcas = [
          cl.velocidade !== 1 ? `${cl.velocidade.toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })}×` : '',
          cl.tom ? `${cl.tom > 0 ? '+' : ''}${cl.tom.toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })} st` : '',
          cl.inverter ? '⇆' : '',
          cl.ganho ? `${cl.ganho > 0 ? '+' : ''}${cl.ganho.toLocaleString(tagIdioma(), { maximumFractionDigits: 1 })} dB` : '',
          cl.efeitos.length ? `fx ${cl.efeitos.length}` : '',
        ]
          .filter(Boolean)
          .join(' · ')
        const nome = fontes.get(cl.fonte)?.nome ?? t('Áudio')
        const tx = Math.max(xa, 0) + 6
        const maxw = xb - tx - 4
        if (maxw > 12) {
          c.save()
          c.beginPath()
          c.rect(tx, y, maxw, CAB)
          c.clip()
          c.fillText(marcas ? `${nome}  ${marcas}` : nome, tx, y + CAB / 2 + 0.5)
          c.restore()
        }
        // Contorno
        c.globalAlpha = 1
        c.strokeStyle = escolhido ? acento : cor
        c.lineWidth = escolhido ? 2 : 1
        c.beginPath()
        c.roundRect(xa + 0.5, y + 0.5, xb - xa - 1, h - 1, 5)
        c.stroke()
        c.lineWidth = 1
      }
      // Envelope de volume da faixa
      if (f.envelope.length) {
        const y = y0 + 3 + CAB
        const h = alturaFaixa - 6 - CAB
        const yDb = (db) => y + h * (1 - limitar((db + 36) / 48, 0, 1)) // −36…+12 dB
        c.strokeStyle = '#facc15'
        c.lineWidth = 1.5
        c.beginPath()
        for (let x = 0; x <= w; x += 3) {
          const yy = yDb(valorEnvelope(f.envelope, tDe(x)))
          if (x === 0) c.moveTo(x, yy)
          else c.lineTo(x, yy)
        }
        c.stroke()
        c.fillStyle = '#facc15'
        for (const pt of f.envelope) {
          const x = xDe(pt.t)
          if (x < -4 || x > w + 4) continue
          c.beginPath()
          c.arc(x, yDb(pt.db), 2.5, 0, Math.PI * 2)
          c.fill()
        }
        c.lineWidth = 1
      }
    })
    // Seleção
    if (sel && sel.b - sel.a > 1e-4) {
      const xa = xDe(sel.a)
      const xb = xDe(sel.b)
      c.fillStyle = acento
      faixas.forEach((f, i) => {
        if (!sel.faixas.includes(f.id)) return
        c.globalAlpha = 0.22
        c.fillRect(xa, i * alturaFaixa, xb - xa, alturaFaixa)
      })
      c.globalAlpha = 0.9
      c.fillRect(Math.round(xa), 0, 1, alturaTotal)
      c.fillRect(Math.round(xb), 0, 1, alturaTotal)
      c.globalAlpha = 1
    }
    // Cursor de edição (onde cola, divide, grava)
    const xc = Math.round(xDe(cursor)) + 0.5
    if (xc >= 0 && xc <= w) {
      c.strokeStyle = tinta
      c.globalAlpha = 0.7
      c.setLineDash([4, 3])
      c.beginPath()
      c.moveTo(xc, 0)
      c.lineTo(xc, alturaTotal)
      c.stroke()
      c.setLineDash([])
      c.globalAlpha = 1
    }
    // Gravando: o trecho que está entrando
    if (gravando) {
      const i = faixas.findIndex((f) => f.id === gravando.faixa)
      if (i >= 0) {
        const xa = xDe(gravando.inicio)
        const xb = xDe(gravando.inicio + gravando.duracao)
        const y = i * alturaFaixa + 3
        const h = alturaFaixa - 6
        c.fillStyle = '#ef4444'
        c.globalAlpha = 0.18
        c.fillRect(xa, y, Math.max(1, xb - xa), h)
        c.globalAlpha = 0.85
        const picos = gravando.picos
        const porPx = picos.length / Math.max(1, xb - xa)
        for (let x = Math.max(0, Math.floor(xa)); x < Math.min(w, xb); x += 1) {
          const k0 = Math.floor((x - xa) * porPx)
          const k1 = Math.max(k0 + 1, Math.floor((x - xa + 1) * porPx))
          let v = 0
          for (let k = k0; k < k1 && k < picos.length; k += 1) v = Math.max(v, picos[k])
          const hh = Math.max(1, v * (h / 2 - 2) * ampliar)
          c.fillRect(x, y + h / 2 - hh, 1, hh * 2)
        }
        c.globalAlpha = 1
      }
    }
    // tema entra para redesenhar com as cores novas
  }, [projeto, fontes, vista, sel, cursor, clipeSel, faixaSel, alturaFaixa, ampliar, largura, tema, gravando, alturaTotal])

  /* ─── Régua ──────────────────────────────────────────────────────────── */
  useLayoutEffect(() => {
    const cv = regua.current
    if (!cv) return
    const r = prepararCanvas(cv)
    if (!r) return
    const { c, w, h } = r
    const fraca = corCss(cv, '--color-fraca')
    const acento = corCss(cv, '--color-acento')
    const passo = passoRegua(vista.pps)
    if (sel && sel.b - sel.a > 1e-4) {
      c.fillStyle = acento
      c.globalAlpha = 0.25
      c.fillRect(xDe(sel.a), 0, xDe(sel.b) - xDe(sel.a), h)
      c.globalAlpha = 1
    }
    c.fillStyle = fraca
    c.strokeStyle = fraca
    c.font = '500 10px system-ui, sans-serif'
    c.textBaseline = 'top'
    const sub = passo / 5
    for (let t = Math.floor(vista.inicio / sub) * sub; t < vista.inicio + w / vista.pps; t += sub) {
      const x = Math.round(xDe(t)) + 0.5
      const grande = Math.abs(t / passo - Math.round(t / passo)) < 1e-6
      c.globalAlpha = grande ? 0.9 : 0.45
      c.beginPath()
      c.moveTo(x, grande ? h - 10 : h - 5)
      c.lineTo(x, h)
      c.stroke()
      if (grande && t >= 0) c.fillText(rotuloRegua(Math.round(t / passo) * passo, passo), x + 3, 4)
    }
    c.globalAlpha = 1
  }, [vista, largura, sel, tema])

  /* ─── Navegador (o projeto inteiro e a parte que se vê) ─────────────── */
  useLayoutEffect(() => {
    const cv = nav.current
    if (!cv) return
    const r = prepararCanvas(cv)
    if (!r) return
    const { c, w, h } = r
    const total = extensao
    const pps = w / total
    const tinta = corCss(cv, '--color-tinta')
    const nf = Math.max(1, faixas.length)
    faixas.forEach((f, i) => {
      const y = (i / nf) * h
      const hh = h / nf
      for (const cl of projeto.clipes) {
        if (cl.faixa !== f.id) continue
        c.fillStyle = CORES[f.cor % CORES.length]
        c.globalAlpha = 0.35
        c.fillRect(cl.inicio * pps, y + 1, Math.max(1, comprimento(cl) * pps), hh - 2)
        c.globalAlpha = 0.9
        desenharOndaClipe(c, { clipe: cl, fonte: fontes.get(cl.fonte), x0: Math.max(0, cl.inicio * pps), x1: Math.min(w, fimDe(cl) * pps), y: y + 1, h: hh - 2, inicio: 0, pps, ampliar: 1, cor: CORES[f.cor % CORES.length] })
      }
    })
    c.globalAlpha = 1
    c.strokeStyle = tinta
    c.lineWidth = 1.5
    c.strokeRect(vista.inicio * pps + 0.75, 0.75, Math.max(4, visivel * pps) - 1.5, h - 1.5)
  }, [projeto, fontes, vista, largura, tema, extensao, visivel])

  /* ─── Interação nas faixas ───────────────────────────────────────────── */
  const ponto = (e) => {
    const r = tela.current.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const i = Math.floor(y / alturaFaixa)
    const faixa = faixas[limitar(i, 0, faixas.length - 1)]
    const t = tDe(x)
    const yl = y - i * alturaFaixa
    let clipe = null
    // O de cima (último na lista) ganha quando se sobrepõem.
    for (let k = projeto.clipes.length - 1; k >= 0; k -= 1) {
      const cl = projeto.clipes[k]
      if (cl.faixa === faixa?.id && t >= cl.inicio && t <= fimDe(cl)) {
        clipe = cl
        break
      }
    }
    let zona = 'vazio'
    if (clipe) {
      const xa = xDe(clipe.inicio)
      const xb = xDe(fimDe(clipe))
      if (yl >= 3 && yl < 3 + CAB) zona = 'mover'
      else if (x - xa < BORDA && xb - xa > BORDA * 3) zona = 'aparar-ini'
      else if (xb - x < BORDA && xb - xa > BORDA * 3) zona = 'aparar-fim'
      else zona = 'corpo'
    }
    return { x, y, t, i, faixa, clipe, zona }
  }

  /** Ímã: encosta em bordas de clipes, no cursor e no zero (8 px). */
  const pontosIma = (ignorar) => {
    const lista = [0, cursor]
    for (const cl of projeto.clipes) {
      if (cl.id === ignorar) continue
      lista.push(cl.inicio, fimDe(cl))
    }
    if (sel) lista.push(sel.a, sel.b)
    return lista
  }
  const encostar = (t, ignorar, extra = []) => {
    if (!ima) return t
    let melhor = t
    let dist = 8 / vista.pps
    for (const p of [...pontosIma(ignorar), ...extra]) {
      if (Math.abs(p - t) < dist) {
        dist = Math.abs(p - t)
        melhor = p
      }
    }
    return melhor
  }

  const aoApertar = (e) => {
    if (desativado || e.button === 1) return
    const p = ponto(e)
    if (e.button === 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (p.faixa) aoFaixa(p.faixa.id)
    if (p.zona === 'mover') {
      aoClipe(p.clipe.id)
      arrasto.current = { tipo: 'mover', id: p.clipe.id, x0: e.clientX, y0: e.clientY, inicio0: p.clipe.inicio, i0: p.i, comp: comprimento(p.clipe), moveu: false }
      return
    }
    if (p.zona === 'aparar-ini' || p.zona === 'aparar-fim') {
      aoClipe(p.clipe.id)
      arrasto.current = { tipo: p.zona, id: p.clipe.id, clipe0: p.clipe, moveu: false }
      return
    }
    // Corpo ou vazio: seleção de trecho (Shift estende a seleção atual).
    if (p.clipe) aoClipe(p.clipe.id)
    else aoClipe(null)
    const t = Math.max(0, encostar(p.t))
    if (e.shiftKey && sel) {
      const a = Math.min(sel.a, t)
      const b = Math.max(sel.b, t)
      aoSel({ a, b, faixas: sel.faixas.includes(p.faixa.id) ? sel.faixas : [...sel.faixas, p.faixa.id] })
      arrasto.current = { tipo: 'selecionar', ancora: t === a ? sel.b : sel.a, i0: p.i, moveu: true }
      return
    }
    arrasto.current = { tipo: 'selecionar', ancora: t, i0: p.i, moveu: false, x0: e.clientX }
    aoCursor(t)
  }

  const aoMover = (e) => {
    const d = arrasto.current
    if (!d) {
      if (desativado) return
      const p = ponto(e)
      setCursorCss(p.zona === 'mover' ? 'grab' : p.zona.startsWith('aparar') ? 'ew-resize' : 'text')
      return
    }
    const p = ponto(e)
    if (d.tipo === 'mover') {
      const dx = (e.clientX - d.x0) / vista.pps
      if (!d.moveu && Math.abs(e.clientX - d.x0) < 3 && Math.abs(e.clientY - d.y0) < 4) return
      d.moveu = true
      let inicio = Math.max(0, d.inicio0 + dx)
      // Ímã nas duas pontas do clipe.
      const a = encostar(inicio, d.id)
      const b = encostar(inicio + d.comp, d.id)
      if (a !== inicio) inicio = a
      else if (b !== inicio + d.comp) inicio = b - d.comp
      setCursorCss('grabbing')
      aoMoverClipe(d.id, Math.max(0, inicio), faixas[limitar(p.i, 0, faixas.length - 1)].id)
      return
    }
    if (d.tipo === 'aparar-ini' || d.tipo === 'aparar-fim') {
      d.moveu = true
      aoAparar(d.clipe0, d.tipo === 'aparar-ini' ? 'inicio' : 'fim', encostar(p.t, d.id))
      return
    }
    if (d.tipo === 'selecionar') {
      if (!d.moveu && Math.abs(e.clientX - d.x0) < 3) return
      d.moveu = true
      const t = Math.max(0, encostar(p.t))
      const i0 = Math.min(d.i0, p.i)
      const i1 = Math.max(d.i0, p.i)
      const ids = faixas.slice(limitar(i0, 0, faixas.length - 1), limitar(i1, 0, faixas.length - 1) + 1).map((f) => f.id)
      aoSel({ a: Math.min(d.ancora, t), b: Math.max(d.ancora, t), faixas: ids })
      // Rola sozinho perto das bordas.
      const r = tela.current.getBoundingClientRect()
      if (e.clientX > r.right - 20) aoVista({ ...vista, inicio: vista.inicio + 20 / vista.pps })
      else if (e.clientX < r.left + 20 && vista.inicio > 0) aoVista({ ...vista, inicio: Math.max(0, vista.inicio - 20 / vista.pps) })
    }
  }

  const aoSoltarPonteiro = () => {
    const d = arrasto.current
    arrasto.current = null
    if (!d) return
    if (d.tipo === 'selecionar' && !d.moveu) aoSel(null)
    if ((d.tipo === 'mover' || d.tipo.startsWith('aparar')) && d.moveu) aoSoltar?.()
  }

  const aoDuplo = (e) => {
    const p = ponto(e)
    if (p.clipe) aoSel({ a: p.clipe.inicio, b: fimDe(p.clipe), faixas: [p.faixa.id] })
  }

  const aoMenuCtx = (e) => {
    e.preventDefault()
    if (desativado) return
    const p = ponto(e)
    if (p.faixa) aoFaixa(p.faixa.id)
    if (p.clipe) aoClipe(p.clipe.id)
    // Clique direito fora da seleção: o cursor vai para lá.
    if (!sel || p.t < sel.a || p.t > sel.b) {
      if (!sel || !sel.faixas.includes(p.faixa?.id)) aoSel(null)
      aoCursor(Math.max(0, p.t))
    }
    aoMenu({ x: e.clientX, y: e.clientY, clipe: p.clipe, faixa: p.faixa, t: Math.max(0, p.t) })
  }

  // Roda: Ctrl = zoom no mouse; Shift ou trackpad lateral = rolar no tempo.
  useEffect(() => {
    const el = area.current
    if (!el) return undefined
    const roda = (e) => {
      const r = tela.current.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        const x = e.clientX - r.left
        const t = tDeRef.current(x)
        const v = vistaRef.current
        const pps = limitar(v.pps * Math.exp(-e.deltaY * 0.0025), PPS_MIN, PPS_MAX)
        aoVistaRef.current({ pps, inicio: Math.max(0, t - x / pps) })
        return
      }
      const dx = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX
      if (Math.abs(dx) > 0.5 && Math.abs(dx) >= Math.abs(e.shiftKey ? 0 : e.deltaY)) {
        e.preventDefault()
        const v = vistaRef.current
        aoVistaRef.current({ ...v, inicio: Math.max(0, v.inicio + dx / v.pps) })
      }
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  }, [])
  const vistaRef = useRef(vista)
  vistaRef.current = vista
  const aoVistaRef = useRef(aoVista)
  aoVistaRef.current = aoVista
  const tDeRef = useRef(tDe)
  tDeRef.current = tDe

  // Régua: clicar/arrastar posiciona o cursor (e a reprodução).
  const aoRegua = (e) => {
    if (desativado || e.button !== 0) return
    const alvo = e.currentTarget
    alvo.setPointerCapture(e.pointerId)
    const ir = (ev) => {
      const r = alvo.getBoundingClientRect()
      aoCursor(Math.max(0, tDe(ev.clientX - r.left)), { tocar: true })
    }
    ir(e)
    const soltar = () => {
      alvo.removeEventListener('pointermove', ir)
      alvo.removeEventListener('pointerup', soltar)
    }
    alvo.addEventListener('pointermove', ir)
    alvo.addEventListener('pointerup', soltar)
  }

  // Navegador: arrastar move a janela visível.
  const aoNav = (e) => {
    if (e.button !== 0) return
    const alvo = e.currentTarget
    alvo.setPointerCapture(e.pointerId)
    const ir = (ev) => {
      const r = alvo.getBoundingClientRect()
      const t = ((ev.clientX - r.left) / r.width) * extensao
      aoVista({ ...vista, inicio: Math.max(0, t - visivel / 2) })
    }
    ir(e)
    const soltar = () => {
      alvo.removeEventListener('pointermove', ir)
      alvo.removeEventListener('pointerup', soltar)
    }
    alvo.addEventListener('pointermove', ir)
    alvo.addEventListener('pointerup', soltar)
  }

  // Cabeça de leitura: posicionada de fora (laço de animação), sem re-render.
  useEffect(() => {
    if (cabecaRef) cabecaRef.current.posicionar = (t) => {
      const el = cabecaRef.current.el
      if (!el) return
      const x = (t - vistaRef.current.inicio) * vistaRef.current.pps
      el.style.transform = `translateX(${x}px)`
      el.style.opacity = x < -1 || x > (tela.current?.clientWidth ?? 0) + 1 ? '0' : '1'
    }
  }, [cabecaRef])

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-linha-tempo="">
      {/* Régua */}
      <div className="flex shrink-0 border-b border-borda">
        <div className="shrink-0 border-r border-borda" style={{ width: LARGURA_CAB }} />
        <div className="relative min-w-0 flex-1">
          <canvas ref={regua} className="block w-full cursor-pointer" style={{ height: REGUA }} onPointerDown={aoRegua} aria-label={t('Régua de tempo: clique para ir a um ponto')} data-regua="" />
        </div>
      </div>
      {/* Faixas */}
      <div
        ref={area}
        className={`relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain ${soltando ? 'ring-2 ring-acento ring-inset' : ''}`}
        onDragOver={(e) => {
          if (!aoArquivos || !e.dataTransfer?.types?.includes('Files')) return
          e.preventDefault()
          setSoltando(true)
        }}
        onDragLeave={() => setSoltando(false)}
        onDrop={(e) => {
          if (!aoArquivos) return
          e.preventDefault()
          setSoltando(false)
          const r = tela.current.getBoundingClientRect()
          const i = Math.floor((e.clientY - r.top) / alturaFaixa)
          aoArquivos(e.dataTransfer.files, { t: Math.max(0, tDe(e.clientX - r.left)), faixa: i >= faixas.length ? 'nova' : (faixas[Math.max(0, i)]?.id ?? null) })
        }}
      >
        <div className="flex" style={{ minHeight: alturaTotal }}>
          {/* Cabeçalhos */}
          <div className="sticky left-0 z-10 shrink-0 border-r border-borda bg-superficie" style={{ width: LARGURA_CAB }}>
            {faixas.map((f) => {
              const ativo = f.id === faixaSel
              const algumSolo = faixas.some((x) => x.solo)
              return (
                <div
                  key={f.id}
                  className={`flex flex-col justify-center gap-1 border-b border-borda px-2 ${ativo ? 'bg-superficie-2' : ''}`}
                  style={{ height: alturaFaixa }}
                  onPointerDown={() => aoFaixa(f.id)}
                  data-faixa={f.id}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: CORES[f.cor % CORES.length] }} />
                    {renomeando === f.id ? (
                      <input
                        autoFocus
                        defaultValue={f.nome}
                        onBlur={(e) => {
                          aoMudarFaixa(f.id, { nome: e.target.value.trim() || f.nome })
                          setRenomeando(null)
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur()
                          if (e.key === 'Escape') setRenomeando(null)
                        }}
                        className="h-6 min-w-0 flex-1 rounded border border-acento bg-superficie px-1 text-xs font-semibold text-tinta focus:outline-none"
                        aria-label={t('Nome da faixa')}
                      />
                    ) : (
                      <button type="button" onDoubleClick={() => setRenomeando(f.id)} title={t('{nome} (duplo clique para renomear)', { nome: f.nome })} className={`min-w-0 flex-1 truncate text-left text-xs font-semibold ${f.mudo || (algumSolo && !f.solo) ? 'text-fraca' : 'text-tinta'}`}>
                        {f.nome}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-pressed={f.mudo}
                      onClick={() => aoMudarFaixa(f.id, { mudo: !f.mudo })}
                      title={t('Silenciar a faixa (M)')}
                      className={`grid h-6 w-7 place-items-center rounded text-[0.6875rem] font-bold transition-colors ${f.mudo ? 'bg-alerta text-white' : 'bg-superficie-3 text-suave hover:text-tinta'}`}
                      data-mudo={f.id}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      aria-pressed={f.solo}
                      onClick={() => aoMudarFaixa(f.id, { solo: !f.solo })}
                      title={t('Solo: ouvir só esta faixa (e as outras em solo)')}
                      className={`grid h-6 w-7 place-items-center rounded text-[0.6875rem] font-bold transition-colors ${f.solo ? 'bg-acento text-white' : 'bg-superficie-3 text-suave hover:text-tinta'}`}
                      data-solo={f.id}
                    >
                      S
                    </button>
                    {alturaFaixa >= 76 ? (
                      <input
                        type="range"
                        min={-30}
                        max={12}
                        step={0.5}
                        value={f.volume}
                        onChange={(e) => aoMudarFaixa(f.id, { volume: Number(e.target.value) })}
                        onDoubleClick={() => aoMudarFaixa(f.id, { volume: 0 })}
                        aria-label={t('Volume de {nome}', { nome: f.nome })}
                        title={t('Volume: {valor} dB (duplo clique: 0 dB)', { valor: `${f.volume > 0 ? '+' : ''}${f.volume.toLocaleString(tagIdioma())}` })}
                        className="deslizante min-w-0 flex-1"
                        style={{ '--preenchido': `${((f.volume + 30) / 42) * 100}%` }}
                      />
                    ) : null}
                  </div>
                  {f.efeitos.length && alturaFaixa >= 76 ? <span className="truncate text-[0.625rem] text-fraca">{tn(f.efeitos.length, '1 efeito na faixa', '{n} efeitos na faixa')}</span> : null}
                </div>
              )
            })}
          </div>
          {/* Clipes */}
          <div className="relative min-w-0 flex-1">
            <canvas
              ref={tela}
              className="block w-full touch-none select-none"
              style={{ height: alturaTotal, cursor: desativado ? 'default' : cursorCss }}
              onPointerDown={aoApertar}
              onPointerMove={aoMover}
              onPointerUp={aoSoltarPonteiro}
              onPointerCancel={aoSoltarPonteiro}
              onDoubleClick={aoDuplo}
              onContextMenu={aoMenuCtx}
              aria-label={t('Faixas e clipes: arraste no corpo para selecionar, na barra do clipe para mover, nas bordas para aparar')}
              data-faixas=""
            />
            <div ref={(el) => cabecaRef && (cabecaRef.current.el = el)} className="pointer-events-none absolute inset-y-0 left-0 z-10 w-0.5 -translate-x-1/2 bg-tinta shadow-[0_0_0_1px_var(--color-fundo)]" style={{ transform: `translateX(${xDe(cursor)}px)` }} data-cabeca="">
              <span className="absolute -top-1 left-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-tinta" />
            </div>
          </div>
        </div>
      </div>
      {/* Navegador */}
      <div className="flex shrink-0 items-center gap-2 border-t border-borda px-2 py-1.5">
        <span className="shrink-0 text-[0.6875rem] font-semibold text-fraca tabular-nums" style={{ width: LARGURA_CAB - 16 }} title={t('Tempo visível')}>
          {tempo(vista.inicio)} – {tempo(vista.inicio + visivel)}
        </span>
        <canvas ref={nav} className="block h-7 min-w-0 flex-1 cursor-pointer rounded bg-superficie-2" onPointerDown={aoNav} aria-label={t('Visão geral: arraste para ver outra parte')} data-navegador="" />
        <Icone nome="onda" tamanho={14} className="shrink-0 text-fraca" />
      </div>
    </div>
  )
}

export { LARGURA_CAB }
