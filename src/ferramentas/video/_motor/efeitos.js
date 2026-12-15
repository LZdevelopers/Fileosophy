/**
 * Efeitos de vídeo. Os 16 do editor de imagem entram direto (as MESMAS
 * funções, com o grão, o glitch e o VHS mudando a cada quadro); aqui ficam os
 * que dependem do tempo ou do quadro anterior: tremor, rastro (obturador
 * lento), zoom pulsante, onda, separação RGB, ruído, luz em movimento, flash,
 * bloom, desfoque, distorção de lente e vinheta.
 *
 * Cada efeito recebe a imagem (canvas) e devolve outra do mesmo tamanho.
 * Tudo que tem tamanho é proporcional ao lado maior: a prévia reduzida e o
 * arquivo em tamanho cheio ficam iguais.
 */
import { m } from '../../../i18n/index.js'
import { EFEITOS as EFEITOS_IMAGEM, INTENSIDADE_PADRAO, aplicarEfeito } from '../../../motores/imagem/efeitos'

export const GRUPOS_EFEITO = [
  { id: 'retro', rotulo: m('Retrô'), icone: 'filme', titulo: m('Grão, ruído, VHS, glitch, aberração cromática, separação RGB') },
  { id: 'movimento', rotulo: m('Movimento'), icone: 'arrastar', titulo: m('Tremor de câmera, desfoque de movimento, rastro, zoom pulsante') },
  { id: 'lente', rotulo: m('Lente'), icone: 'abertura', titulo: m('Desfoque, distorção, onda, pixelização, miniatura') },
  { id: 'luz', rotulo: m('Luz'), icone: 'brilho', titulo: m('Brilho, bloom, vinheta, vazamento de luz, flash, neon') },
  { id: 'artistico', rotulo: m('Artísticos'), icone: 'pincel', titulo: m('Pôster, lápis, meio-tom, relevo, óleo, duotone') },
]

const daImagem = (id) => EFEITOS_IMAGEM.find((e) => e.id === id)?.nome ?? id
/** anima: muda a cada quadro; pesado: demora mais para exportar. */
export const EFEITOS_VIDEO = [
  { id: 'grao', nome: daImagem('grao'), grupo: 'retro', anima: true },
  { id: 'ruido', nome: m('Ruído colorido'), grupo: 'retro', anima: true },
  { id: 'vhs', nome: daImagem('vhs'), grupo: 'retro', anima: true },
  { id: 'glitch', nome: daImagem('glitch'), grupo: 'retro', anima: true },
  { id: 'cromatica', nome: daImagem('cromatica'), grupo: 'retro' },
  { id: 'rgb', nome: m('Separação RGB'), grupo: 'retro', anima: true },
  { id: 'tremor', nome: m('Tremor de câmera'), grupo: 'movimento', anima: true },
  { id: 'movimento', nome: daImagem('movimento'), grupo: 'movimento' },
  { id: 'rastro', nome: m('Obturador lento (rastro)'), grupo: 'movimento', anima: true },
  { id: 'pulso', nome: m('Zoom pulsante'), grupo: 'movimento', anima: true },
  { id: 'desfoque', nome: m('Desfoque'), grupo: 'lente' },
  { id: 'lente', nome: m('Distorção de lente'), grupo: 'lente' },
  { id: 'onda', nome: m('Distorção em onda'), grupo: 'lente', anima: true },
  { id: 'pixel', nome: m('Pixelização'), grupo: 'lente' },
  { id: 'miniatura', nome: daImagem('miniatura'), grupo: 'lente' },
  { id: 'brilho', nome: m('Brilho (glow)'), grupo: 'luz' },
  { id: 'bloom', nome: m('Bloom'), grupo: 'luz' },
  { id: 'vinheta', nome: m('Vinheta'), grupo: 'luz' },
  { id: 'vazamento', nome: daImagem('vazamento'), grupo: 'luz' },
  { id: 'luz', nome: m('Luz em movimento'), grupo: 'luz', anima: true },
  { id: 'piscar', nome: m('Flash (pisca)'), grupo: 'luz', anima: true },
  { id: 'neon', nome: daImagem('neon'), grupo: 'luz' },
  { id: 'posterizar', nome: daImagem('posterizar'), grupo: 'artistico' },
  { id: 'duotone', nome: daImagem('duotone'), grupo: 'artistico' },
  { id: 'lapis', nome: daImagem('lapis'), grupo: 'artistico', pesado: true },
  { id: 'meio-tom', nome: daImagem('meio-tom'), grupo: 'artistico' },
  { id: 'relevo', nome: daImagem('relevo'), grupo: 'artistico' },
  { id: 'oleo', nome: daImagem('oleo'), grupo: 'artistico', pesado: true },
]
export { INTENSIDADE_PADRAO }
/** Quantos efeitos podem ficar ligados juntos num clipe (ou camada). */
export const MAX_EFEITOS_VIDEO = 6
const DA_IMAGEM = new Set(EFEITOS_IMAGEM.map((e) => e.id))
const ANIMA = new Set(EFEITOS_VIDEO.filter((e) => e.anima).map((e) => e.id))

/** A lista de efeitos (aceita o formato antigo, um efeito só). */
export function efeitosDe(x) {
  if (!x) return []
  if (Array.isArray(x.efeitos)) return x.efeitos.filter((e) => e?.id)
  return x.efeito?.id ? [x.efeito] : []
}
/** Algum efeito que muda com o tempo? (a imagem não pode ficar guardada) */
export const animaComTempo = (lista) => (lista ?? []).some((e) => ANIMA.has(e.id))

/* ─── Peças ─────────────────────────────────────────────────────────────── */

const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
function copia(f) {
  const c = novo(f.width, f.height)
  c.getContext('2d').drawImage(f, 0, 0)
  return c
}
/** Aleatório com semente (mulberry32). */
function aleatorio(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Ruído suave (soma de senos com frequências que não se repetem): -1…1. */
const suave = (t, s) => (Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.13 + s * 2.1) * 0.3 + Math.sin(t * 7.41 + s * 0.7) * 0.2)

/** Desfoque gaussiano sem bordas transparentes (estica as bordas antes). */
export function desfocar(f, raio) {
  const c = novo(f.width, f.height)
  if (raio < 0.3) {
    c.getContext('2d').drawImage(f, 0, 0)
    return c
  }
  const ctx = c.getContext('2d')
  const m = Math.ceil(raio * 2)
  ctx.filter = `blur(${raio}px)`
  ctx.drawImage(f, -m, -m, f.width + m * 2, f.height + m * 2)
  ctx.drawImage(f, 0, 0)
  ctx.filter = 'none'
  return c
}

/** Um canal (0 = R, 1 = G, 2 = B) da imagem, com o alfa dela. */
export function canal(f, i) {
  const c = copia(f)
  const ctx = c.getContext('2d')
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = ['#ff0000', '#00ff00', '#0000ff'][i]
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(f, 0, 0)
  return c
}

/** Separação dos canais com deslocamentos (px) para R e B. */
export function separarRgb(f, dxR, dyR, dxB, dyB) {
  const c = novo(f.width, f.height)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'lighter'
  ctx.drawImage(canal(f, 0), dxR, dyR)
  ctx.drawImage(canal(f, 1), 0, 0)
  ctx.drawImage(canal(f, 2), dxB, dyB)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(f, 0, 0)
  return c
}

/** Desenha `f` escalado (s) e deslocado em volta do centro, girado (graus). */
function transformar(f, s, dx, dy, giro = 0) {
  const c = novo(f.width, f.height)
  const ctx = c.getContext('2d')
  ctx.translate(f.width / 2 + dx, f.height / 2 + dy)
  if (giro) ctx.rotate((giro * Math.PI) / 180)
  ctx.scale(s, s)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(f, -f.width / 2, -f.height / 2)
  return c
}

/** Faixas horizontais deslocadas em onda (amplitude A px, fase). */
export function ondular(f, A, ciclos, fase) {
  const c = copia(f)
  if (A < 0.3) return c
  const ctx = c.getContext('2d')
  const H = f.height
  const faixa = Math.max(1, Math.round(H / 180))
  for (let y = 0; y < H; y += faixa) {
    const dx = A * Math.sin(((y / H) * ciclos + fase) * Math.PI * 2)
    ctx.drawImage(f, 0, y, f.width, faixa, dx, y, f.width, faixa)
  }
  return c
}

/* ─── Os efeitos ────────────────────────────────────────────────────────── */

function tremor(f, k, { t }) {
  const L = Math.max(f.width, f.height)
  const a = L * 0.025 * k
  const dx = a * suave(t * 6, 1.3)
  const dy = a * suave(t * 6, 4.7)
  const giro = 1.6 * k * suave(t * 5, 9.1)
  // Aproxima o suficiente para as bordas nunca aparecerem.
  const s = 1 + (2.2 * a) / Math.min(f.width, f.height) + Math.abs(giro) * 0.012
  return transformar(f, s, dx, dy, giro)
}

function pulso(f, k, { t }) {
  const fase = (t * 2) % 1 // 2 batidas por segundo
  const bate = Math.exp(-fase * 6)
  return transformar(f, 1 + 0.09 * k * bate, 0, 0)
}

function desfoque(f, k) {
  return desfocar(f, Math.max(f.width, f.height) * 0.012 * k)
}

/** Distorção de lente (barril): o centro cresce, os cantos ficam no lugar. */
function lente(f, k) {
  const W = f.width
  const H = f.height
  const src = f.getContext ? f.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H) : copia(f).getContext('2d').getImageData(0, 0, W, H)
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  const out = ctx.createImageData(W, H)
  const s = src.data
  const d = out.data
  const kk = 0.38 * k
  const cx = W / 2
  const cy = H / 2
  const diag2 = cx * cx + cy * cy
  for (let y = 0; y < H; y += 1) {
    const ny = y - cy
    for (let x = 0; x < W; x += 1) {
      const nx = x - cx
      const r2 = (nx * nx + ny * ny) / diag2
      const f2 = 1 - kk * (1 - r2)
      const sx = cx + nx * f2
      const sy = cy + ny * f2
      // bilinear
      const x0 = Math.min(W - 2, Math.max(0, Math.floor(sx)))
      const y0 = Math.min(H - 2, Math.max(0, Math.floor(sy)))
      const fx = Math.min(1, Math.max(0, sx - x0))
      const fy = Math.min(1, Math.max(0, sy - y0))
      const i00 = (y0 * W + x0) * 4
      const i10 = i00 + 4
      const i01 = i00 + W * 4
      const i11 = i01 + 4
      const j = (y * W + x) * 4
      for (let ch = 0; ch < 4; ch += 1) {
        const a = s[i00 + ch] + (s[i10 + ch] - s[i00 + ch]) * fx
        const b = s[i01 + ch] + (s[i11 + ch] - s[i01 + ch]) * fx
        d[j + ch] = a + (b - a) * fy
      }
    }
  }
  ctx.putImageData(out, 0, 0)
  return c
}

function onda(f, k, { t }) {
  return ondular(f, f.width * 0.025 * k, 2.5, t * 0.8)
}

function rgb(f, k, { t }) {
  const L = Math.max(f.width, f.height)
  const o = L * 0.012 * k * (0.65 + 0.35 * Math.sin(t * 5.3))
  const v = L * 0.004 * k * Math.sin(t * 3.1)
  return separarRgb(f, -o, v, o, -v)
}

const ruidos = new Map() // tamanho → canvas reaproveitado
function ruido(f, k, { quadro }) {
  const w = Math.max(2, Math.round(f.width / 2))
  const h = Math.max(2, Math.round(f.height / 2))
  let n = ruidos.get(`${w}x${h}`)
  if (!n) {
    if (ruidos.size > 4) ruidos.clear()
    n = novo(w, h)
    ruidos.set(`${w}x${h}`, n)
  }
  const nctx = n.getContext('2d')
  const img = nctx.createImageData(w, h)
  const d = img.data
  const rnd = aleatorio(101 + quadro * 7919)
  for (let i = 0; i < d.length; i += 4) {
    d[i] = rnd() * 255
    d[i + 1] = rnd() * 255
    d[i + 2] = rnd() * 255
    d[i + 3] = 255
  }
  nctx.putImageData(img, 0, 0)
  const c = copia(f)
  const ctx = c.getContext('2d')
  ctx.globalAlpha = 0.35 * k
  ctx.globalCompositeOperation = 'overlay'
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(n, 0, 0, f.width, f.height)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(f, 0, 0)
  return c
}

/** Obturador lento: o quadro anterior fica por cima, apagando aos poucos (rastro). */
function rastro(f, k, { t, estado, chave }) {
  const c = copia(f)
  const memoria = estado?.get(chave)
  if (memoria && Math.abs(t - memoria.t) < 0.3 && memoria.cv.width === f.width && memoria.cv.height === f.height) {
    const ctx = c.getContext('2d')
    ctx.globalAlpha = Math.min(0.92, 0.88 * k)
    ctx.drawImage(memoria.cv, 0, 0)
  }
  estado?.set(chave, { t, cv: copia(c) })
  return c
}

function bloom(f, k) {
  const w = Math.max(2, Math.round(f.width / 4))
  const h = Math.max(2, Math.round(f.height / 4))
  const p = novo(w, h)
  const pctx = p.getContext('2d', { willReadFrequently: true })
  pctx.drawImage(f, 0, 0, w, h)
  const img = pctx.getImageData(0, 0, w, h)
  const d = img.data
  const limiar = 0.62
  for (let i = 0; i < d.length; i += 4) {
    const L = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255
    const m = Math.max(0, (L - limiar) / (1 - limiar))
    d[i] *= m
    d[i + 1] *= m
    d[i + 2] *= m
  }
  pctx.putImageData(img, 0, 0)
  const c = copia(f)
  const ctx = c.getContext('2d')
  const raio = Math.max(f.width, f.height) * 0.02
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = Math.min(1, 1.2 * k)
  ctx.filter = `blur(${raio}px)`
  ctx.drawImage(p, 0, 0, f.width, f.height)
  ctx.filter = `blur(${raio * 2.5}px)`
  ctx.globalAlpha = Math.min(1, 0.8 * k)
  ctx.drawImage(p, 0, 0, f.width, f.height)
  ctx.filter = 'none'
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(f, 0, 0)
  return c
}

function vinheta(f, k) {
  const c = copia(f)
  const ctx = c.getContext('2d')
  const W = f.width
  const H = f.height
  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.scale(W / 2, H / 2)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.45, 'rgba(0,0,0,0)')
  g.addColorStop(1, `rgba(0,0,0,${Math.min(1, 0.95 * k)})`)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = g
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
  return c
}

/** Luz em movimento: manchas quentes que atravessam o quadro devagar. */
function luz(f, k, { t }) {
  const c = copia(f)
  const ctx = c.getContext('2d')
  const W = f.width
  const H = f.height
  const L = Math.max(W, H)
  ctx.globalCompositeOperation = 'screen'
  const manchas = [
    { x: 0.5 + 0.55 * Math.sin(t * 0.35), y: 0.2 + 0.25 * Math.sin(t * 0.27 + 1), r: 0.55, cor: [255, 140, 60] },
    { x: 0.5 + 0.6 * Math.sin(t * 0.22 + 2.3), y: 0.75 + 0.2 * Math.sin(t * 0.31), r: 0.45, cor: [255, 70, 120] },
    { x: 0.15 + 0.3 * Math.sin(t * 0.41 + 4), y: 0.5, r: 0.35, cor: [255, 210, 120] },
  ]
  for (const m of manchas) {
    const g = ctx.createRadialGradient(m.x * W, m.y * H, 0, m.x * W, m.y * H, m.r * L)
    const a = 0.55 * k * (0.75 + 0.25 * Math.sin(t * 1.3 + m.x * 5))
    g.addColorStop(0, `rgba(${m.cor.join(',')},${a})`)
    g.addColorStop(1, `rgba(${m.cor.join(',')},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(f, 0, 0)
  return c
}

/** Flash: pisca em branco no ritmo (2 por segundo), como luz de balada. */
function piscar(f, k, { t }) {
  const fase = (t * 2) % 1
  const a = k * Math.exp(-fase * 9)
  const c = copia(f)
  if (a < 0.01) return c
  const ctx = c.getContext('2d')
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, a)})`
  ctx.fillRect(0, 0, c.width, c.height)
  return c
}

/** Pixelização própria do vídeo (a do editor de imagem é "pixel art", com paleta). */
function pixelizar(f, k) {
  const L = Math.max(f.width, f.height)
  const bloco = Math.max(2, L * (0.006 + 0.04 * k))
  const w = Math.max(1, Math.round(f.width / bloco))
  const h = Math.max(1, Math.round(f.height / bloco))
  const p = novo(w, h)
  const pctx = p.getContext('2d')
  pctx.imageSmoothingQuality = 'high'
  pctx.drawImage(f, 0, 0, w, h)
  const c = novo(f.width, f.height)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(p, 0, 0, f.width, f.height)
  return c
}

const PROPRIOS = { tremor, pulso, desfoque, lente, onda, rgb, ruido, rastro, bloom, vinheta, luz, piscar, pixel: pixelizar }

/**
 * Aplica um efeito `{ id, k }` na imagem. `ctx`: { t (segundos no clipe),
 * quadro (número do quadro, para o "acaso" andar), estado (Map dos efeitos
 * que lembram o quadro anterior), chave (de quem é o estado) }.
 */
export function aplicarEfeitoVideo(fonte, e, ctx = {}) {
  if (!e?.id || !fonte?.width) return fonte
  const k = Math.min(1, Math.max(0, e.k ?? INTENSIDADE_PADRAO))
  const fn = PROPRIOS[e.id]
  try {
    if (fn) return fn(fonte, k, { t: ctx.t ?? 0, quadro: ctx.quadro ?? 0, estado: ctx.estado, chave: `${ctx.chave ?? ''}:${e.id}` })
    if (DA_IMAGEM.has(e.id)) return aplicarEfeito(fonte, { id: e.id, k }, ANIMA.has(e.id) ? (ctx.quadro ?? 0) : 0)
  } catch (erro) {
    console.warn('Efeito falhou:', e.id, erro)
  }
  return fonte
}

/** Aplica os efeitos na ordem em que foram ligados. */
export function aplicarEfeitosVideo(fonte, lista, ctx = {}) {
  let atual = fonte
  for (const e of lista ?? []) atual = aplicarEfeitoVideo(atual, e, ctx)
  return atual
}
