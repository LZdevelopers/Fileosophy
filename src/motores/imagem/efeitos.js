/*
 * Efeitos do editor de imagem (por cima dos ajustes e do filtro): artísticos,
 * retrô e de luz. Cada um recebe a imagem (canvas/bitmap) e a intensidade
 * k (0 a 1) e devolve outra imagem do mesmo tamanho.
 *
 * Tudo o que tem tamanho (grão, blocos, pontos, deslocamentos) é proporcional
 * ao lado maior da imagem: a prévia reduzida na tela e o arquivo em tamanho
 * real ficam iguais. O "aleatório" tem semente fixa pelo mesmo motivo.
 */

export const EFEITOS = [
  { id: 'lapis', nome: 'Desenho a lápis', grupo: 'artistico' },
  { id: 'meio-tom', nome: 'Meio-tom', grupo: 'artistico' },
  { id: 'pixel', nome: 'Pixel art', grupo: 'artistico' },
  { id: 'posterizar', nome: 'Pôster', grupo: 'artistico' },
  { id: 'relevo', nome: 'Relevo', grupo: 'artistico' },
  { id: 'grao', nome: 'Grão de filme', grupo: 'retro' },
  { id: 'vhs', nome: 'VHS', grupo: 'retro' },
  { id: 'glitch', nome: 'Glitch', grupo: 'retro' },
  { id: 'cromatica', nome: 'Aberração cromática', grupo: 'retro' },
  { id: 'brilho', nome: 'Brilho suave', grupo: 'luz' },
  { id: 'duotone', nome: 'Duotone', grupo: 'luz' },
  { id: 'neon', nome: 'Neon', grupo: 'luz' },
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

function grao(f, k) {
  const c = copia(f)
  const [ctx, img] = pixels(c)
  const d = img.data
  const W = c.width
  const H = c.height
  const celula = Math.max(1, Math.round(Math.max(W, H) / 1400))
  const cw = Math.ceil(W / celula)
  const ruido = new Float32Array(cw * Math.ceil(H / celula))
  const rnd = aleatorio(7)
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

function glitch(f, k) {
  const c = copia(f)
  const ctx = c.getContext('2d')
  const W = c.width
  const H = c.height
  const rnd = aleatorio(3)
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

function vhs(f, k) {
  const W = f.width
  const H = f.height
  const c = cromatica(f, 0.45 * k)
  const [ctx, img] = pixels(c)
  const d = img.data
  const linha = Math.max(2, Math.round(H / 240))
  const rnd = aleatorio(11)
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
      const m = Math.min(1, Math.hypot(gx, gy) / 255)
      // A borda com a própria cor, saturada; o resto escuro
      const max = Math.max(o[i], o[i + 1], o[i + 2], 1)
      d[i] = (o[i] / max) * 255 * m
      d[i + 1] = (o[i + 1] / max) * 255 * m
      d[i + 2] = (o[i + 2] / max) * 255 * m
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

const FUNCOES = { grao, cromatica, glitch, posterizar, 'meio-tom': meioTom, pixel, lapis, relevo, brilho, duotone, vhs, neon }

/** Aplica o efeito `{ id, k }` (ou devolve a própria imagem, se não houver). */
export function aplicarEfeito(fonte, efeito) {
  const fn = efeito?.id ? FUNCOES[efeito.id] : null
  if (!fn || !fonte?.width) return fonte
  try {
    return fn(fonte, Math.min(1, Math.max(0, efeito.k ?? INTENSIDADE_PADRAO)))
  } catch (e) {
    console.warn('Efeito falhou:', e)
    return fonte
  }
}
