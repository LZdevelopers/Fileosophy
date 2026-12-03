/**
 * Ferramenta Logo do favicon: tirar o fundo liso de uma logo (o branco em volta,
 * por exemplo), aparar as sobras transparentes e encaixar a logo no ícone.
 *
 * O fundo liso sai por "inundação" a partir das bordas: só some a cor que encosta
 * na borda, então os brancos DENTRO da logo ficam (a não ser que a pessoa peça os
 * buracos também). Tudo roda no navegador, sem IA.
 */

const LADO_MAX = 1024 // o favicon tem 512 px: mais que isso só gasta memória

export const PADRAO_FUNDO_LISO = { tolerancia: 0.14, buracos: false }
const SUAVE = 0.08 // faixa da borda que fica meio transparente (sem serrilhado)

function pixels(bmp) {
  const k = Math.min(1, LADO_MAX / Math.max(bmp.width, bmp.height))
  const w = Math.max(1, Math.round(bmp.width * k))
  const h = Math.max(1, Math.round(bmp.height * k))
  const cv = new OffscreenCanvas(w, h)
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bmp, 0, 0, w, h)
  return { cv, ctx, w, h, img: ctx.getImageData(0, 0, w, h) }
}

function indicesDaBorda(w, h) {
  const l = []
  for (let x = 0; x < w; x += 1) l.push(x, (h - 1) * w + x)
  for (let y = 1; y < h - 1; y += 1) l.push(y * w, y * w + w - 1)
  return l
}

const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/**
 * Como é o fundo da logo, olhando a borda: { transparente } se ela já não tem fundo,
 * ou { cor, hex, liso } (liso: fração da borda com a cor mais comum).
 */
export function analisarFundo(bmp) {
  const { w, h, img } = pixels(bmp)
  const d = img.data
  const borda = indicesDaBorda(w, h)
  let transp = 0
  const conta = new Map()
  for (const p of borda) {
    const i = p * 4
    if (d[i + 3] < 32) {
      transp += 1
      continue
    }
    const q = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4)
    conta.set(q, (conta.get(q) ?? 0) + 1)
  }
  if (transp / borda.length > 0.5) return { transparente: true }
  let moda = 0
  let max = 0
  for (const [q, n] of conta) if (n > max) [moda, max] = [q, n]
  const soma = [0, 0, 0]
  let n = 0
  for (const p of borda) {
    const i = p * 4
    if (d[i + 3] < 32 || (((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4)) !== moda) continue
    soma[0] += d[i]
    soma[1] += d[i + 1]
    soma[2] += d[i + 2]
    n += 1
  }
  const cor = soma.map((v) => v / Math.max(1, n))
  return { transparente: false, cor, hex: hex(cor), liso: max / borda.length }
}

/** Corta a imagem na parte que sobrou (sem as sobras transparentes). sub: o pedaço da imagem, em frações. */
function aparar(cv, ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data
  let x0 = w
  let y0 = h
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1)
      if (d[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  if (x1 < 0) return null // não sobrou nada
  x0 = Math.max(0, x0 - 1)
  y0 = Math.max(0, y0 - 1)
  x1 = Math.min(w - 1, x1 + 1)
  y1 = Math.min(h - 1, y1 + 1)
  const cw = x1 - x0 + 1
  const ch = y1 - y0 + 1
  if (cw === w && ch === h) return { cv, sub: null }
  const out = new OffscreenCanvas(cw, ch)
  out.getContext('2d').drawImage(cv, x0, y0, cw, ch, 0, 0, cw, ch)
  return { cv: out, sub: { x: x0 / w, y: y0 / h, w: cw / w, h: ch / h } }
}

/**
 * Tira o fundo liso da logo. Devolve { arquivo (PNG), sub } — sub é o pedaço da
 * imagem original que sobrou (null = ela inteira) — ou null se não sobrar nada.
 */
export async function tirarFundoLiso(bmp, cfg = {}, cortarSobras = true) {
  const { tolerancia, buracos } = { ...PADRAO_FUNDO_LISO, ...cfg }
  const a = analisarFundo(bmp)
  const { cv, ctx, w, h, img } = pixels(bmp)
  const d = img.data
  if (!a.transparente) {
    const [br, bg, bb] = a.cor
    const limite = tolerancia + SUAVE
    const dist = new Float32Array(w * h)
    for (let p = 0, i = 0; p < w * h; p += 1, i += 4) {
      dist[p] = d[i + 3] < 32 ? 0 : Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb) / 441.7
    }
    const fora = new Uint8Array(w * h)
    if (buracos) {
      for (let p = 0; p < w * h; p += 1) if (dist[p] <= limite) fora[p] = 1
    } else {
      // Inundação a partir da borda (4 vizinhos)
      const pilha = []
      for (const p of indicesDaBorda(w, h))
        if (!fora[p] && dist[p] <= limite) {
          fora[p] = 1
          pilha.push(p)
        }
      while (pilha.length) {
        const p = pilha.pop()
        const x = p % w
        const viz = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]
        for (const q of viz)
          if (q >= 0 && q < w * h && !fora[q] && dist[q] <= limite) {
            fora[q] = 1
            pilha.push(q)
          }
      }
    }
    for (let p = 0, i = 0; p < w * h; p += 1, i += 4) {
      if (!fora[p]) continue
      const k = Math.min(1, Math.max(0, (dist[p] - tolerancia) / SUAVE)) // 0 = some, 1 = fica
      if (k <= 0) {
        d[i + 3] = 0
        continue
      }
      // Meio transparente: tira o "halo" da cor do fundo que estava misturada
      d[i] = Math.min(255, Math.max(0, (d[i] - br * (1 - k)) / k))
      d[i + 1] = Math.min(255, Math.max(0, (d[i + 1] - bg * (1 - k)) / k))
      d[i + 2] = Math.min(255, Math.max(0, (d[i + 2] - bb * (1 - k)) / k))
      d[i + 3] = Math.round(d[i + 3] * k)
    }
    ctx.putImageData(img, 0, 0)
  }
  const r = aparar(cv, ctx, w, h)
  if (!r) return null
  if (!cortarSobras) return { arquivo: await cv.convertToBlob({ type: 'image/png' }), sub: null }
  return { arquivo: await r.cv.convertToBlob({ type: 'image/png' }), sub: r.sub }
}

/** Só apara as sobras transparentes (depois do remover fundo com IA). */
export async function apararSobras(bmp) {
  const { cv, ctx, w, h } = pixels(bmp)
  const r = aparar(cv, ctx, w, h)
  if (!r) return null
  return { arquivo: await r.cv.convertToBlob({ type: 'image/png' }), sub: r.sub }
}

/**
 * A caixa da camada que mostra só o pedaço `s` (frações) da imagem que hoje ocupa
 * a caixa de `c`, no MESMO lugar da tela (vale com a camada girada ou espelhada).
 */
export function caixaDoPedaco(c, s, W, H) {
  const L = c.w * W
  const A = c.h * H
  let dx = (s.x + s.w / 2 - 0.5) * L
  let dy = (s.y + s.h / 2 - 0.5) * A
  if (c.espelharH) dx = -dx
  if (c.espelharV) dy = -dy
  const g = ((c.girar ?? 0) * Math.PI) / 180
  const cx = c.x * W + L / 2 + dx * Math.cos(g) - dy * Math.sin(g)
  const cy = c.y * H + A / 2 + dx * Math.sin(g) + dy * Math.cos(g)
  const nL = s.w * L
  const nA = s.h * A
  return { x: (cx - nL / 2) / W, y: (cy - nA / 2) / H, w: nL / W, h: nA / H }
}

/** O pedaço inverso: da caixa aparada de volta para a imagem inteira. */
export const pedacoInverso = (s) => ({ x: -s.x / s.w, y: -s.y / s.h, w: 1 / s.w, h: 1 / s.h })

/** A logo inteira no ícone, centrada, com `margem` (fração de cada lado). */
export function caixaEncaixada(c, margem, W, H) {
  const prop = (c.w * W) / (c.h * H)
  const lado = (1 - 2 * margem) * Math.min(W, H)
  const L = prop >= 1 ? lado : lado * prop
  const A = prop >= 1 ? lado / prop : lado
  return { x: (W - L) / 2 / W, y: (H - A) / 2 / H, w: L / W, h: A / H }
}
