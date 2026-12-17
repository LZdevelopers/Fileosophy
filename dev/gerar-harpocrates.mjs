// Seção da privacidade: a estátua de Harpócrates (o deus do silêncio, com o
// dedo nos lábios), recortada da arte de referência dev/arte/harpocrates.png
// para a cena de componentes/inicio/Harpocrates.jsx.
//
//   node dev/gerar-harpocrates.mjs
//
// O fundo da arte é um azul-escuro quase do tom do mármore, então o recorte é
// feito em três passadas (cada pixel comparado ao fundo mais próximo na mesma
// linha) e, onde nem isso separa, por um contorno medido à mão. A bolha de
// vidro da arte sai: na página ela é feita em CSS (a redoma).

import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
// pngjs vem junto com o qrcode (dependência do site); só este script o usa.
const { PNG } = require('pngjs')
const LIMIAR = 16
const src = PNG.sync.read(readFileSync(join(RAIZ, 'dev/arte/harpocrates.png')))
const W = src.width, H = src.height, D = src.data
const ROI = { x0: 232, x1: 532, y0: 44, y1: 642 }
const BOLHA = { x: 500, y: 420, r: 110 }
/** O emblema que a arte tinha no manto (centro e raio, px) e de quantos px à esquerda vem o remendo. */
const EMBLEMA = { x: 412, y: 333, r: 15, dx: 30 }
const px = (x, y) => { const i = (y * W + x) * 4; return [D[i], D[i + 1], D[i + 2]] }
// modelo do fundo: por linha, a média de uma faixa logo fora da ROI de cada lado, interpolada em x
const media = (x0, x1, y) => { let s = [0, 0, 0], n = 0; for (let x = x0; x <= x1; x++) for (let yy = Math.max(0, y - 2); yy <= Math.min(H - 1, y + 2); yy++) { const c = px(x, yy); s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; n++ } return s.map((v) => v / n) }
// classifica cada pixel da ROI dado um modelo de fundo fundoEm(x, y) → [r, g, b]
function classificar(fundoEm) {
  const ehEstatua = new Uint8Array(W * H)
  for (let y = ROI.y0; y <= ROI.y1; y++) {
    for (let x = ROI.x0; x <= ROI.x1; x++) {
      const B = fundoEm(x, y)
      const c = px(x, y)
      const dist = Math.hypot(c[0] - B[0], c[1] - B[1], c[2] - B[2])
      const azulFundo = B[2] - B[0], azul = c[2] - c[0]
      const neutro = azulFundo >= 9 && azul <= azulFundo * 0.45
      const lum = (c[0] + c[1] + c[2]) / 3
      let fora = false
      if (x > 420 && y >= 262 && y <= 350) {
        const dentro = Math.hypot(x - BOLHA.x, y - BOLHA.y) < BOLHA.r + 2
        fora = dentro ? !(lum > 70 && azul < 40) : azul >= 14 && lum < 50
      } else if (x > 405) fora = azul >= 8 && lum < 75
      if (neutro || (dist > LIMIAR && !fora)) ehEstatua[y * W + x] = 1
    }
  }
  return limpar(ehEstatua)
}
function limpar(ehEstatua) {
// contorno permitido: o manto vai até x≈452; só o antebraço e a mão passam disso
// (y 262–350); embaixo, só o plinto quadrado (x 248–460), sem o pedestal redondo
const permitido = (x, y) => {
  if (y >= 262 && y <= 350) return x <= 526
  if (y > 600) return x >= 248 && x <= 460
  return x <= 452
}
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!permitido(x, y)) ehEstatua[y * W + x] = 0
// a bolha (e o arquivo antigo) saem: dentro dela só fica o manto (x <= 414) e a mão (y < 346)
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
  if (Math.hypot(x - BOLHA.x, y - BOLHA.y) < BOLHA.r && x > 414 && y >= 346) ehEstatua[y * W + x] = 0
// borda direita do manto, da perna e do plinto, medida à mão (o fundo ali é tão escuro quanto o mármore)
const PONTOS = [[352, 422], [400, 429], [440, 431], [500, 431], [515, 428], [527, 425], [532, 415], [578, 415], [585, 422], [590, 430], [597, 446], [604, 448], [606, 454], [639, 454]]
const borda = (y) => { for (let i = 1; i < PONTOS.length; i++) { const [y0, x0] = PONTOS[i - 1], [y1, x1] = PONTOS[i]; if (y <= y1) return x0 + (x1 - x0) * (y - y0) / (y1 - y0) } }
for (let y = 352; y <= 639; y++) for (let x = 360; x <= ROI.x1; x++) ehEstatua[y * W + x] = x <= borda(y) ? 1 : 0
for (let y = 598; y <= 639; y++) for (let x = 300; x <= 454; x++) ehEstatua[y * W + x] = 1
for (let y = 640; y < H; y++) for (let x = 0; x < W; x++) ehEstatua[y * W + x] = 0
// fecha buracos: o fundo é só o que se alcança da borda da ROI sem passar pela estátua
const fundo = new Uint8Array(W * H)
const pilha = []
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < ROI.x0 || x > ROI.x1 || y < ROI.y0 || y > ROI.y1) { fundo[y * W + x] = 1 }
for (let x = ROI.x0; x <= ROI.x1; x++) for (const y of [ROI.y0, ROI.y1]) if (!ehEstatua[y * W + x]) { fundo[y * W + x] = 1; pilha.push(y * W + x) }
for (let y = ROI.y0; y <= ROI.y1; y++) for (const x of [ROI.x0, ROI.x1]) if (!ehEstatua[y * W + x]) { fundo[y * W + x] = 1; pilha.push(y * W + x) }
while (pilha.length) {
  const p = pilha.pop(), x = p % W, y = (p / W) | 0
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const xx = x + dx, yy = y + dy, q = yy * W + xx
    if (xx < ROI.x0 || xx > ROI.x1 || yy < ROI.y0 || yy > ROI.y1 || fundo[q] || ehEstatua[q]) continue
    fundo[q] = 1; pilha.push(q)
  }
}
// abre (tira fiapos de 1-2 px) e depois suaviza a borda
let m = new Uint8Array(W * H)
for (let i = 0; i < W * H; i++) m[i] = fundo[i] ? 0 : 1
const morf = (a, f) => { const b = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let v = f === 'min' ? 1 : 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = a[(y + dy) * W + x + dx]; v = f === 'min' ? Math.min(v, q) : Math.max(v, q) } b[y * W + x] = v } return b }
m = morf(morf(m, 'min'), 'max')
// só a maior peça (a estátua)
const rot = new Int32Array(W * H).fill(-1); let maior = -1, tamMaior = 0
for (let s = 0, id = 0; s < W * H; s++) {
  if (!m[s] || rot[s] >= 0) continue
  const p2 = [s]; rot[s] = id; let n = 0
  while (p2.length) { const p = p2.pop(); n++; const x = p % W, y = (p / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (y + dy) * W + x + dx; if (m[q] && rot[q] < 0) { rot[q] = id; p2.push(q) } } }
  if (n > tamMaior) { tamMaior = n; maior = id }
  id++
}
const A = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) A[i] = rot[i] === maior ? 1 : 0
  return A
}

// 1ª passada: fundo interpolado entre as laterais de cada linha
const lados = []
for (let y = 0; y < H; y++) lados[y] = [media(ROI.x0 - 14, ROI.x0 - 4, Math.min(Math.max(y, 0), H - 1)), media(ROI.x1 + 4, ROI.x1 + 14, Math.min(Math.max(y, 0), H - 1))]
let A = classificar((x, y) => { const t = (x - ROI.x0) / (ROI.x1 - ROI.x0), [e, d] = lados[y]; return [0, 1, 2].map((k) => e[k] * (1 - t) + d[k] * t) })
// 2ª e 3ª passadas: o fundo de cada pixel é o fundo mais próximo na mesma linha (dos dois lados)
for (let volta = 0; volta < 2; volta++) {
  const ant = A
  A = classificar((x, y) => {
    let xl = x, xr = x
    while (xl > ROI.x0 - 14 && ant[y * W + xl] > 0) xl--
    while (xr < ROI.x1 + 14 && ant[y * W + xr] > 0) xr++
    const cl = media(Math.max(0, xl - 3), xl, y), cr = media(xr, Math.min(W - 1, xr + 3), y)
    const wl = 1 / (x - xl + 1), wr = 1 / (xr - x + 1)
    return [0, 1, 2].map((k) => (cl[k] * wl + cr[k] * wr) / (wl + wr))
  })
}
// borda suave (média 3x3)
const out = new PNG({ width: ROI.x1 - ROI.x0 + 1, height: ROI.y1 - ROI.y0 + 1 })
for (let y = ROI.y0; y <= ROI.y1; y++) for (let x = ROI.x0; x <= ROI.x1; x++) {
  let s = 0
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += A[(y + dy) * W + x + dx]
  const a = s / 9
  let [r, g, b] = px(x, y)
  // o emblema que a arte tinha no manto, fora da redoma: coberto pela textura
  // do manto logo à esquerda dele, em cinza, com a borda misturada
  const dEmb = Math.hypot(x - EMBLEMA.x, y - EMBLEMA.y)
  if (dEmb < EMBLEMA.r + 4) {
    const [cr, cg, cb] = px(x - EMBLEMA.dx, y)
    const t = Math.min(1, Math.max(0, (EMBLEMA.r + 4 - dEmb) / 4))
    const l = 0.3 * cr + 0.59 * cg + 0.11 * cb
    r = Math.round(r * (1 - t) + l * t); g = Math.round(g * (1 - t) + l * t); b = Math.round(b * (1 - t) + l * t)
  }
  // franja azul-escura da borda, e o manto sob a bolha (tingido pela luz dela), viram cinza neutro
  const naBolha = Math.hypot(x - BOLHA.x, y - BOLHA.y) < BOLHA.r + 8, sobBolha = (naBolha && y >= 312) || (x > 392 && y >= 270 && y <= 380 && b - r > 10)
  if ((a < 1 && (r + g + b) / 3 < 60 && b - r > 5) || sobBolha) { const l = Math.round(0.3 * r + 0.59 * g + 0.11 * b); r = g = b = sobBolha ? Math.round(l * 0.8) : l }
  const o = ((y - ROI.y0) * out.width + (x - ROI.x0)) * 4
  out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = Math.round(a * 255)
}
const { default: encode, init } = await import('@jsquash/webp/encode.js')
await init(await WebAssembly.compile(readFileSync(require.resolve('@jsquash/webp/codec/enc/webp_enc_simd.wasm'))))
const webp = await encode({ data: new Uint8ClampedArray(out.data), width: out.width, height: out.height }, { quality: 90, alpha_quality: 100 })
writeFileSync(join(RAIZ, 'src/componentes/inicio/harpocrates.webp'), Buffer.from(webp))
console.log('harpocrates.webp', `${out.width}×${out.height}`, `${(webp.byteLength / 1024).toFixed(1)} kB`)
