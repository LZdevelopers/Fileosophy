/*
 * Efeitos do editor de imagem (por cima dos ajustes e do filtro): artísticos,
 * retrô e de luz. Cada um recebe a imagem (canvas/bitmap) e a intensidade
 * k (0 a 1) e devolve outra imagem do mesmo tamanho.
 *
 * Tudo o que tem tamanho (grão, blocos, pontos, deslocamentos) é proporcional
 * ao lado maior da imagem: a prévia reduzida na tela e o arquivo em tamanho
 * real ficam iguais. O "aleatório" tem semente fixa pelo mesmo motivo.
 */
import { m } from '../../i18n/index.js'

export const EFEITOS = [
  { id: 'lapis', nome: m('Desenho a lápis'), grupo: 'artistico' },
  { id: 'meio-tom', nome: m('Meio-tom'), grupo: 'artistico' },
  { id: 'pixel', nome: m('Pixel art'), grupo: 'artistico' },
  { id: 'posterizar', nome: m('Pôster'), grupo: 'artistico' },
  { id: 'relevo', nome: m('Relevo'), grupo: 'artistico' },
  { id: 'oleo', nome: m('Pintura a óleo'), grupo: 'artistico' },
  { id: 'grao', nome: m('Grão de filme'), grupo: 'retro' },
  { id: 'vhs', nome: m('VHS'), grupo: 'retro' },
  { id: 'glitch', nome: m('Glitch'), grupo: 'retro' },
  { id: 'cromatica', nome: m('Aberração cromática'), grupo: 'retro' },
  { id: 'brilho', nome: m('Brilho suave'), grupo: 'luz' },
  { id: 'duotone', nome: m('Duotone'), grupo: 'luz' },
  { id: 'neon', nome: m('Neon'), grupo: 'luz' },
  { id: 'vazamento', nome: m('Vazamento de luz'), grupo: 'luz' },
  { id: 'movimento', nome: m('Desfoque de movimento'), grupo: 'lente' },
  { id: 'miniatura', nome: m('Miniatura (tilt-shift)'), grupo: 'lente' },
]
export const INTENSIDADE_PADRAO = 0.7

const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
function copia(fonte) {
  const c = novo(fonte.width, fonte.height)
  c.getContext('2d').drawImage(fonte, 0, 0)
  return c
}
function pixels(c) {
  const ctx = c.getContext('2d', { willReadFrequently: true })
  return [ctx, ctx.getImageData(0, 0, c.width, c.height)]
}
/** Aleatório com semente (mulberry32): o mesmo "acaso" na prévia e no arquivo. */
function aleatorio(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Original → efeito na proporção k. */
function misturar(orig, efeito, k) {
  if (k >= 0.999) return efeito
  const c = copia(orig)
  const ctx = c.getContext('2d')
  ctx.globalAlpha = Math.max(0, k)
  ctx.drawImage(efeito, 0, 0)
  return c
}
function desfocar(fonte, raio) {
  const c = novo(fonte.width, fonte.height)
  const ctx = c.getContext('2d')
  // Desenha a própria imagem por baixo, maior, para a borda não ficar transparente.
  ctx.filter = `blur(${raio}px)`
  ctx.drawImage(fonte, -raio, -raio, fonte.width + raio * 2, fonte.height + raio * 2)
  ctx.drawImage(fonte, 0, 0)
  return c
}
/** Reduz tirando a média de verdade (metade por metade): reduzir muito de uma vez só amostra alguns pixels. */
export function reduzir(fonte, w, h) {
  w = Math.max(1, Math.round(w))
  h = Math.max(1, Math.round(h))
  let atual = fonte
  let cw = fonte.width
  let ch = fonte.height
  while (cw / 2 >= w && ch / 2 >= h) {
    cw = Math.max(w, Math.floor(cw / 2))
    ch = Math.max(h, Math.floor(ch / 2))
    const c = new OffscreenCanvas(cw, ch)
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(atual, 0, 0, cw, ch)
    atual = c
  }
  const c = new OffscreenCanvas(w, h)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(atual, 0, 0, w, h)
  return c
}
const luz = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]

/* ─── Os efeitos ───────────────────────────────────────────────────────── */

function grao(f, k, semente = 0) {
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const W = c.width
  const H = c.height
  const celula = Math.max(1, Math.round(Math.max(W, H) / 1400))
  const cw = Math.ceil(W / celula)
  const ruido = new Float32Array(cw * Math.ceil(H / celula))
  const rnd = aleatorio(7 + semente * 7919)
  for (let i = 0; i < ruido.length; i += 1) ruido[i] = (rnd() + rnd() - 1) * 90 * k
  for (let y = 0; y < H; y += 1) {
    const linha = Math.floor(y / celula) * cw
    for (let x = 0; x < W; x += 1) {
      const n = ruido[linha + Math.floor(x / celula)]
      const i = (y * W + x) * 4
      d[i] += n
      d[i + 1] += n
      d[i + 2] += n
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function cromatica(f, k) {
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const o = new Uint8ClampedArray(d)
  const W = c.width
  const H = c.height
  const s = Math.max(1, Math.round(Math.max(W, H) * 0.009 * k))
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      d[i] = o[(y * W + Math.min(W - 1, x + s)) * 4]
      d[i + 2] = o[(y * W + Math.max(0, x - s)) * 4 + 2]
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function glitch(f, k, semente = 0) {
  const c = copia(f)
  const ctx = c.getContext('2d')
  const W = c.width
  const H = c.height
  const rnd = aleatorio(3 + semente * 7919)
  for (let b = 0; b < 16; b += 1) {
    const y = rnd() * H
    const h = (0.008 + rnd() * 0.05) * H
    const dx = (rnd() - 0.5) * W * 0.14 * k
    ctx.drawImage(f, 0, y, W, h, dx, y, W, h)
    if (rnd() < 0.35) {
      // Algumas faixas com a cor estourada
      ctx.save()
      ctx.globalCompositeOperation = 'difference'
      ctx.globalAlpha = 0.35 * k
      ctx.fillStyle = rnd() < 0.5 ? '#00ffd0' : '#ff2a6d'
      ctx.fillRect(0, y, W, h)
      ctx.restore()
    }
  }
  return cromatica(c, 0.6 * k)
}

function posterizar(f, k) {
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const n = Math.max(2, Math.round(2 + (1 - k) * 8))
  const passo = 255 / (n - 1)
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.round(d[i] / passo) * passo
    d[i + 1] = Math.round(d[i + 1] / passo) * passo
    d[i + 2] = Math.round(d[i + 2] / passo) * passo
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function meioTom(f, k) {
  const W = f.width
  const H = f.height
  const celula = Math.max(3, Math.max(W, H) * (0.005 + 0.014 * k))
  const gw = Math.max(1, Math.ceil(W / celula))
  const gh = Math.max(1, Math.ceil(H / celula))
  const peq = reduzir(f, gw, gh)
  const d = peq.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, peq.width, peq.height).data
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f4f0e6'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#141414'
  for (let gy = 0; gy < gh; gy += 1) {
    for (let gx = 0; gx < gw; gx += 1) {
      const escuro = 1 - luz(d, (gy * gw + gx) * 4) / 255
      const r = celula * 0.56 * Math.sqrt(escuro)
      if (r < 0.3) continue
      ctx.beginPath()
      ctx.arc((gx + 0.5) * celula, (gy + 0.5) * celula, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return c
}

function pixel(f, k) {
  const W = f.width
  const H = f.height
  const bloco = Math.max(2, Math.max(W, H) * (0.004 + 0.03 * k))
  const peq = reduzir(f, W / bloco, H / bloco)
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(peq, 0, 0, W, H)
  return c
}

function lapis(f, k) {
  const W = f.width
  const H = f.height
  const cinza = novo(W, H)
  const gctx = cinza.getContext('2d', { willReadFrequently: true })
  gctx.filter = 'grayscale(1)'
  gctx.drawImage(f, 0, 0)
  const borrado = novo(W, H)
  const bctx = borrado.getContext('2d', { willReadFrequently: true })
  const r = Math.max(1, Math.max(W, H) * 0.004)
  bctx.filter = `invert(1) blur(${r}px)`
  bctx.drawImage(cinza, -r, -r, W + r * 2, H + r * 2)
  bctx.drawImage(cinza, 0, 0)
  const g = gctx.getImageData(0, 0, W, H)
  const b = bctx.getImageData(0, 0, W, H).data
  const d = g.data
  for (let i = 0; i < d.length; i += 4) {
    // "Subexposição de cor" (color dodge): sobram as linhas
    const v = Math.min(255, (d[i] * 255) / (256 - b[i]))
    const t = 255 * (v / 255) ** 1.6 // linhas mais firmes
    d[i] = t
    d[i + 1] = t
    d[i + 2] = t
  }
  gctx.putImageData(g, 0, 0)
  return misturar(f, cinza, k)
}

function convoluir(f, nucleo, desvio = 0) {
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const o = new Uint8ClampedArray(d)
  const W = c.width
  const H = c.height
  for (let y = 1; y < H - 1; y += 1) {
    for (let x = 1; x < W - 1; x += 1) {
      const i = (y * W + x) * 4
      for (let ch = 0; ch < 3; ch += 1) {
        let s = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) s += o[((y + dy) * W + x + dx) * 4 + ch] * nucleo[n++]
        d[i + ch] = s + desvio
      }
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function relevo(f, k) {
  return misturar(f, convoluir(f, [-2, -1, 0, -1, 1, 1, 0, 1, 2]), k)
}

function brilho(f, k) {
  const W = f.width
  const H = f.height
  const b = desfocar(f, Math.max(2, Math.max(W, H) * 0.014))
  const c = copia(f)
  const ctx = c.getContext('2d')
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = 0.75 * k
  ctx.drawImage(b, 0, 0)
  return c
}

function duotone(f, k) {
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const A = [28, 20, 82] // sombras: azul-escuro
  const B = [255, 128, 170] // luzes: rosa
  for (let i = 0; i < d.length; i += 4) {
    const t = luz(d, i) / 255
    d[i] = A[0] + (B[0] - A[0]) * t
    d[i + 1] = A[1] + (B[1] - A[1]) * t
    d[i + 2] = A[2] + (B[2] - A[2]) * t
  }
  ctx.putImageData(img, 0, 0)
  return misturar(f, c, k)
}

function vhs(f, k, semente = 0) {
  const W = f.width
  const H = f.height
  const c = cromatica(f, 0.45 * k)
  const [ctx, img] = pixels(c)
  const d = img.data
  const linha = Math.max(2, Math.round(H / 240))
  const rnd = aleatorio(11 + semente * 7919)
  for (let y = 0; y < H; y += 1) {
    const escura = Math.floor(y / linha) % 2 === 1 ? 1 - 0.22 * k : 1
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      const n = (rnd() - 0.5) * 40 * k
      // Cor lavada, puxando para o magenta, com as linhas de varredura
      d[i] = (d[i] * 0.92 + 14 + n) * escura
      d[i + 1] = (d[i + 1] * 0.86 + 6 + n) * escura
      d[i + 2] = (d[i + 2] * 0.9 + 18 + n) * escura
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function neon(f, k) {
  const W = f.width
  const H = f.height
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const o = new Uint8ClampedArray(d)
  const g = new Float32Array(W * H)
  for (let i = 0, j = 0; i < o.length; i += 4, j += 1) g[j] = luz(o, i)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) {
        d[i] = d[i + 1] = d[i + 2] = 0
        continue
      }
      const p = (yy, xx) => g[yy * W + xx]
      const gx = -p(y - 1, x - 1) - 2 * p(y, x - 1) - p(y + 1, x - 1) + p(y - 1, x + 1) + 2 * p(y, x + 1) + p(y + 1, x + 1)
      const gy = -p(y - 1, x - 1) - 2 * p(y - 1, x) - p(y - 1, x + 1) + p(y + 1, x - 1) + 2 * p(y + 1, x) + p(y + 1, x + 1)
      const borda = Math.min(1, Math.hypot(gx, gy) / 255)
      // A borda com a própria cor, saturada; o resto escuro
      const max = Math.max(o[i], o[i + 1], o[i + 2], 1)
      d[i] = (o[i] / max) * 255 * borda
      d[i + 1] = (o[i + 1] / max) * 255 * borda
      d[i + 2] = (o[i + 2] / max) * 255 * borda
    }
  }
  ctx.putImageData(img, 0, 0)
  // Brilho em volta das linhas
  const b = desfocar(c, Math.max(2, Math.max(W, H) * 0.006))
  ctx.globalCompositeOperation = 'screen'
  ctx.drawImage(b, 0, 0)
  ctx.drawImage(b, 0, 0)
  return misturar(f, c, k)
}

/** Volta a transparência da original (efeitos que pintam por cima não "vazam" para o vazio de um recorte). */
function manterAlfa(c, f) {
  const ctx = c.getContext('2d')
  ctx.save()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(f, 0, 0)
  ctx.restore()
  return c
}

function movimento(f, k) {
  // Desfoque de movimento na horizontal: média de cópias deslocadas
  const W = f.width
  const H = f.height
  const comprimento = Math.max(2, Math.max(W, H) * 0.045 * k)
  const n = Math.max(6, Math.min(28, Math.round(comprimento / 2)))
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  for (let i = 0; i < n; i += 1) {
    const dx = -comprimento / 2 + (comprimento * i) / (n - 1)
    ctx.globalAlpha = 1 / (i + 1)
    ctx.drawImage(f, dx, 0)
  }
  return manterAlfa(c, f)
}

function miniatura(f, k) {
  // Tilt-shift: faixa do meio nítida, em cima e embaixo desfocado, cores mais vivas
  const W = f.width
  const H = f.height
  const borrada = desfocar(f, Math.max(2, Math.max(W, H) * 0.01 * (0.4 + k)))
  const nitida = copia(f)
  const nctx = nitida.getContext('2d')
  const g = nctx.createLinearGradient(0, 0, 0, H)
  const meia = 0.12 + 0.1 * (1 - k)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(Math.max(0, 0.5 - meia * 2.2), 'rgba(0,0,0,0)')
  g.addColorStop(0.5 - meia, 'rgba(0,0,0,1)')
  g.addColorStop(0.5 + meia, 'rgba(0,0,0,1)')
  g.addColorStop(Math.min(1, 0.5 + meia * 2.2), 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  nctx.globalCompositeOperation = 'destination-in'
  nctx.fillStyle = g
  nctx.fillRect(0, 0, W, H)
  const junta = copia(borrada)
  junta.getContext('2d').drawImage(nitida, 0, 0)
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  ctx.filter = `saturate(${1 + 0.35 * k}) contrast(${1 + 0.08 * k})`
  ctx.drawImage(junta, 0, 0)
  return manterAlfa(c, f)
}

function vazamento(f, k) {
  // Vazamento de luz: manchas quentes entrando pelos cantos, como em filme velado
  const W = f.width
  const H = f.height
  const M = Math.max(W, H)
  const c = copia(f)
  const ctx = c.getContext('2d')
  ctx.globalCompositeOperation = 'screen'
  const mancha = (x, y, r, [cr, cg, cb]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(${cr},${cg},${cb},${0.85 * k})`)
    g.addColorStop(0.45, `rgba(${cr},${cg},${cb},${0.35 * k})`)
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  mancha(W * 0.02, H * 0.25, M * 0.55, [255, 95, 40])
  mancha(W * 0.98, H * 0.05, M * 0.45, [255, 190, 70])
  mancha(W * 0.85, H * 1.02, M * 0.35, [255, 60, 120])
  return manterAlfa(c, f)
}

function oleo(f, k) {
  // Pintura a óleo (Kuwahara): cada ponto vira a média do canto mais "liso" da vizinhança.
  // Somas acumuladas (integrais): o tempo não cresce com o tamanho do pincel.
  const LADO = 1600
  const W0 = f.width
  const H0 = f.height
  const red = Math.max(W0, H0) > LADO ? reduzir(f, (W0 * LADO) / Math.max(W0, H0), (H0 * LADO) / Math.max(W0, H0)) : copia(f)
  const W = red.width
  const H = red.height
  const [ctx, img] = pixels(red)
  const d = img.data
  const r = Math.max(2, Math.round(Math.max(W, H) * 0.004 * (0.6 + 1.4 * k)))
  const W1 = W + 1
  const tam = W1 * (H + 1)
  const soma = [new Float64Array(tam), new Float64Array(tam), new Float64Array(tam), new Float64Array(tam), new Float64Array(tam)]
  for (let y = 0; y < H; y += 1) {
    const acc = [0, 0, 0, 0, 0]
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4
      const l = luz(d, i)
      acc[0] += d[i]
      acc[1] += d[i + 1]
      acc[2] += d[i + 2]
      acc[3] += l
      acc[4] += l * l
      const o = (y + 1) * W1 + x + 1
      for (let q = 0; q < 5; q += 1) soma[q][o] = soma[q][o - W1] + acc[q]
    }
  }
  const area = (q, x0, y0, x1, y1) => soma[q][y1 * W1 + x1] - soma[q][y0 * W1 + x1] - soma[q][y1 * W1 + x0] + soma[q][y0 * W1 + x0]
  const saida = new Uint8ClampedArray(d)
  const cantos = [
    [-r, -r],
    [0, -r],
    [-r, 0],
    [0, 0],
  ]
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      let melhor = Infinity
      let q0 = 0
      let q1 = 0
      let q2 = 0
      for (const [ox, oy] of cantos) {
        const x0 = Math.max(0, x + ox)
        const y0 = Math.max(0, y + oy)
        const x1 = Math.min(W, x + ox + r + 1)
        const y1 = Math.min(H, y + oy + r + 1)
        const n = (x1 - x0) * (y1 - y0)
        if (n <= 0) continue
        const media = area(3, x0, y0, x1, y1) / n
        const variancia = area(4, x0, y0, x1, y1) / n - media * media
        if (variancia < melhor) {
          melhor = variancia
          q0 = area(0, x0, y0, x1, y1) / n
          q1 = area(1, x0, y0, x1, y1) / n
          q2 = area(2, x0, y0, x1, y1) / n
        }
      }
      const i = (y * W + x) * 4
      saida[i] = q0
      saida[i + 1] = q1
      saida[i + 2] = q2
    }
  }
  img.data.set(saida)
  ctx.putImageData(img, 0, 0)
  let pintado = red
  if (W !== W0 || H !== H0) {
    pintado = novo(W0, H0)
    const pctx = pintado.getContext('2d')
    pctx.imageSmoothingQuality = 'high'
    pctx.drawImage(red, 0, 0, W0, H0)
  }
  return misturar(f, manterAlfa(pintado, f), Math.min(1, 0.55 + k))
}

const FUNCOES = { grao, cromatica, glitch, posterizar, 'meio-tom': meioTom, pixel, lapis, relevo, brilho, duotone, vhs, neon, oleo, vazamento, movimento, miniatura }

/**
 * Aplica o efeito `{ id, k }` (ou devolve a própria imagem, se não houver).
 * `semente` (opcional): muda o "acaso" do grão, do glitch e do VHS — o editor
 * de vídeo passa o número do quadro, para o efeito andar; sem ela, fica fixo.
 */
export function aplicarEfeito(fonte, efeito, semente = 0) {
  const fn = efeito?.id ? FUNCOES[efeito.id] : null
  if (!fn || !fonte?.width) return fonte
  try {
    return fn(fonte, Math.min(1, Math.max(0, efeito.k ?? INTENSIDADE_PADRAO)), semente)
  } catch (e) {
    console.warn('Efeito falhou:', e)
    return fonte
  }
}

/** Quantos efeitos podem ficar ligados juntos. */
export const MAX_EFEITOS = 4

/** A lista de efeitos de um documento ou camada (aceita o formato antigo, um efeito só). */
export function efeitosDe(x) {
  if (!x) return []
  if (Array.isArray(x.efeitos)) return x.efeitos.filter((e) => e?.id)
  return x.efeito?.id ? [x.efeito] : []
}

/** Aplica os efeitos um depois do outro, na ordem em que foram ligados. */
export function aplicarEfeitos(fonte, lista, semente = 0) {
  let atual = fonte
  for (const e of lista ?? []) atual = aplicarEfeito(atual, e, semente)
  return atual
}
