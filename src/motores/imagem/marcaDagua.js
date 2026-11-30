/*
 * Remover marca d'água de opacidade baixa (texto ou logo semitransparente).
 *
 * Uma marca assim é uma mistura: em cada ponto,
 *     visto = a·M + (1 − a)·original
 * (M = cor da marca, normalmente branca ou preta; a = opacidade naquele
 * ponto). A foto continua ali embaixo, só clareada/escurecida: sabendo M e a,
 * a conta ao contrário devolve o original, com os detalhes — diferente de
 * "apagar objeto", que inventa um conteúdo novo para a área.
 *
 *  1. Evidência: a luz de cada ponto menos a luz da vizinhança (um desfoque).
 *     A marca aparece como traços um pouco mais claros (ou escuros).
 *  2. Imagem inteira: a marca costuma se repetir em grade. A autocorrelação
 *     (por FFT) da evidência mostra o passo da grade; somando todas as
 *     repetições, o conteúdo da foto se cancela e sobra o formato exato da
 *     marca (até onde ela passa por cima de partes que a pessoa quer manter).
 *  3. Com o pincel: o formato vem da evidência só onde a pessoa pintou.
 *  4. A opacidade sai da própria evidência (a = diferença / (M − vizinhança));
 *     "força" ajusta. Partes quase opacas não têm o que recuperar.
 */

const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
const ALFA_MAX = 0.82 // acima disso a conta ao contrário só amplifica ruído

function pixels(fonte, w = fonte.width, h = fonte.height) {
  const c = novo(w, h)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(fonte, 0, 0, c.width, c.height)
  return { c, ctx, img: ctx.getImageData(0, 0, c.width, c.height) }
}

/** Luz (0–255) de cada ponto e da vizinhança (desfoque de raio `raio`). */
function luzes(fonte, raio, w = fonte.width, h = fonte.height) {
  const { c, img } = pixels(fonte, w, h)
  const d = img.data
  const luz = new Float32Array(c.width * c.height)
  for (let i = 0, j = 0; i < d.length; i += 4, j += 1) luz[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
  // Vizinhança: a própria imagem desfocada (com folga na borda)
  const b = novo(c.width, c.height)
  const bctx = b.getContext('2d', { willReadFrequently: true })
  bctx.filter = `blur(${raio}px)`
  bctx.drawImage(c, -raio * 2, -raio * 2, c.width + raio * 4, c.height + raio * 4)
  bctx.drawImage(c, 0, 0)
  const bd = bctx.getImageData(0, 0, c.width, c.height).data
  const viz = new Float32Array(c.width * c.height)
  for (let i = 0, j = 0; i < bd.length; i += 4, j += 1) viz[j] = 0.299 * bd[i] + 0.587 * bd[i + 1] + 0.114 * bd[i + 2]
  return { img, luz, viz, w: c.width, h: c.height }
}

/** Raio da vizinhança: um pouco maior que a espessura dos traços de uma marca típica. */
export const raioPadrao = (w, h) => Math.max(2, Math.max(w, h) * 0.008)

/* ─── FFT (para achar a repetição) ─────────────────────────────────────── */

function fft(re, im, inverso) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let tam = 2; tam <= n; tam <<= 1) {
    const ang = ((inverso ? 2 : -2) * Math.PI) / tam
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += tam) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < tam / 2; k += 1) {
        const a = i + k
        const b = a + tam / 2
        const tr = re[b] * cr - im[b] * ci
        const ti = re[b] * ci + im[b] * cr
        re[b] = re[a] - tr
        im[b] = im[a] - ti
        re[a] += tr
        im[a] += ti
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
  if (inverso) for (let i = 0; i < n; i += 1) (re[i] /= n), (im[i] /= n)
}
function fft2(re, im, N, inverso) {
  const lr = new Float64Array(N)
  const li = new Float64Array(N)
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) (lr[x] = re[y * N + x]), (li[x] = im[y * N + x])
    fft(lr, li, inverso)
    for (let x = 0; x < N; x += 1) (re[y * N + x] = lr[x]), (im[y * N + x] = li[x])
  }
  for (let x = 0; x < N; x += 1) {
    for (let y = 0; y < N; y += 1) (lr[y] = re[y * N + x]), (li[y] = im[y * N + x])
    fft(lr, li, inverso)
    for (let y = 0; y < N; y += 1) (re[y * N + x] = lr[y]), (im[y * N + x] = li[y])
  }
}

/**
 * Procura uma marca repetida pela imagem inteira. Devolve a grade
 * { v1, v2 (vetores do passo, em px da imagem W×H), n (quantas marcas),
 * confianca } ou null se não houver repetição clara.
 */
export function detectarRepeticao(fonte, W, H) {
  const LADO = 384
  const k = Math.min(1, LADO / Math.max(W, H))
  const w = Math.max(8, Math.round(W * k))
  const h = Math.max(8, Math.round(H * k))
  const { luz, viz } = luzes(fonte, Math.max(1.5, raioPadrao(w, h)), w, h)
  const N = 1 << Math.ceil(Math.log2(Math.max(w, h) * 2))
  const re = new Float64Array(N * N)
  const im = new Float64Array(N * N)
  let media = 0
  for (let i = 0; i < w * h; i += 1) media += luz[i] - viz[i]
  media /= w * h
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) re[y * N + x] = luz[y * w + x] - viz[y * w + x] - media
  fft2(re, im, N, false)
  for (let i = 0; i < N * N; i += 1) {
    re[i] = re[i] * re[i] + im[i] * im[i]
    im[i] = 0
  }
  fft2(re, im, N, true)
  const r0 = re[0] || 1
  const R = (dx, dy) => re[((dy + N) % N) * N + ((dx + N) % N)] / r0
  // Picos (máximos locais) longe do centro, até metade da imagem
  const picos = []
  const minimo = Math.max(5, Math.round(Math.min(w, h) * 0.04))
  const mx = Math.floor(w / 2)
  const my = Math.floor(h / 2)
  for (let dy = 0; dy <= my; dy += 1) {
    for (let dx = -mx; dx <= mx; dx += 1) {
      if (dy === 0 && dx <= 0) continue // metade basta (simétrico)
      if (Math.hypot(dx, dy) < minimo) continue
      const v = R(dx, dy)
      if (v < 0.12) continue
      let maior = true
      for (let oy = -1; oy <= 1 && maior; oy += 1) for (let ox = -1; ox <= 1; ox += 1) if ((ox || oy) && R(dx + ox, dy + oy) > v) maior = false
      if (maior) picos.push({ dx, dy, v })
    }
  }
  if (!picos.length) return null
  const forte = Math.max(...picos.map((p) => p.v))
  // v1: o pico forte mais curto (os múltiplos dele também aparecem fortes)
  const fortes = picos.filter((p) => p.v >= forte * 0.75).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
  const p1 = fortes[0]
  // v2: o mais curto que não seja na mesma direção
  const outros = picos
    .filter((p) => p.v >= p1.v * 0.45 && Math.abs(p.dx * p1.dy - p.dy * p1.dx) / (Math.hypot(p.dx, p.dy) * Math.hypot(p1.dx, p1.dy)) > 0.35)
    .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
  const p2 = outros[0]
  const v1 = [p1.dx / k, p1.dy / k]
  // Sem segunda direção: repete numa fila só (a outra "repetição" é a imagem toda)
  const v2 = p2 ? [p2.dx / k, p2.dy / k] : (() => {
    const L = Math.hypot(...v1)
    return [(-v1[1] / L) * Math.max(W, H) * 2, (v1[0] / L) * Math.max(W, H) * 2]
  })()
  const area = Math.abs(v1[0] * v2[1] - v1[1] * v2[0])
  const n = Math.max(1, Math.round((W * H) / Math.max(1, area)))
  if (n < 3) return null
  // O passo medido na imagem reduzida erra ~1 px lá (vários px aqui): refina.
  const fino = refinarGrade(fonte, W, H, v1, p2 ? v2 : null)
  return { v1: fino.v1, v2: p2 ? fino.v2 : v2, n, confianca: Math.round(p1.v * 100) / 100 }
}

/**
 * Refina o passo da grade com precisão de fração de pixel: correlação da
 * evidência em torno do passo (e de múltiplos dele, que dividem o erro).
 */
function refinarGrade(fonte, W, H, v1, v2) {
  const k = Math.min(1, 1100 / Math.max(W, H))
  const w = Math.max(8, Math.round(W * k))
  const h = Math.max(8, Math.round(H * k))
  const { luz, viz } = luzes(fonte, Math.max(1.5, raioPadrao(w, h)), w, h)
  const e = new Float32Array(w * h)
  for (let i = 0; i < e.length; i += 1) e[i] = luz[i] - viz[i]
  const corr = (dx, dy) => {
    const ix = Math.round(dx)
    const iy = Math.round(dy)
    let s = 0
    const x0 = Math.max(0, -ix)
    const x1 = Math.min(w, w - ix)
    const y0 = Math.max(0, -iy)
    const y1 = Math.min(h, h - iy)
    for (let y = y0; y < y1; y += 2) {
      const a = y * w
      const b = (y + iy) * w + ix
      for (let x = x0; x < x1; x += 2) s += e[a + x] * e[b + x]
    }
    return s / Math.max(1, ((x1 - x0) * (y1 - y0)) / 4)
  }
  const ajustar = (v) => {
    let atual = [v[0] * k, v[1] * k]
    // Múltiplos do passo (até onde cabem na imagem) dividem o erro
    const L = Math.hypot(...atual)
    const maxM = Math.max(1, Math.min(4, Math.floor((Math.min(w, h) * 0.75) / Math.max(1, L))))
    for (const m of [1, maxM]) {
      const alvo = [atual[0] * m, atual[1] * m]
      let melhor = { v: -Infinity, dx: 0, dy: 0 }
      const raio = 3
      const tab = {}
      for (let oy = -raio; oy <= raio; oy += 1) {
        for (let ox = -raio; ox <= raio; ox += 1) {
          const v = corr(Math.round(alvo[0]) + ox, Math.round(alvo[1]) + oy)
          tab[`${ox},${oy}`] = v
          if (v > melhor.v) melhor = { v, dx: ox, dy: oy }
        }
      }
      // Fração de pixel: parábola pelos vizinhos do pico
      const sub = (a, c, b) => {
        const den = a - 2 * c + b
        return den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - b)) / den)) : 0
      }
      const c = melhor.v
      const fx = sub(tab[`${melhor.dx - 1},${melhor.dy}`] ?? c, c, tab[`${melhor.dx + 1},${melhor.dy}`] ?? c)
      const fy = sub(tab[`${melhor.dx},${melhor.dy - 1}`] ?? c, c, tab[`${melhor.dx},${melhor.dy + 1}`] ?? c)
      const achado = [Math.round(alvo[0]) + melhor.dx + fx, Math.round(alvo[1]) + melhor.dy + fy]
      atual = [achado[0] / m, achado[1] / m]
    }
    return [atual[0] / k, atual[1] / k]
  }
  return { v1: ajustar(v1), v2: v2 ? ajustar(v2) : null }
}

/* ─── Remoção ──────────────────────────────────────────────────────────── */

/** Desfoque de um mapa (0–255) pelo canvas. */
function desfocarMapa(mapa, w, h, raio) {
  const c = novo(w, h)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  const img = ctx.createImageData(w, h)
  for (let j = 0, i = 0; j < mapa.length; j += 1, i += 4) {
    const v = mapa[j]
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const b = novo(w, h)
  const bctx = b.getContext('2d', { willReadFrequently: true })
  bctx.filter = `blur(${raio}px)`
  bctx.drawImage(c, -raio * 2, -raio * 2, w + raio * 4, h + raio * 4)
  bctx.drawImage(c, 0, 0)
  const d = bctx.getImageData(0, 0, w, h).data
  const saida = new Float32Array(w * h)
  for (let j = 0, i = 0; j < saida.length; j += 1, i += 4) saida[j] = d[i]
  return saida
}

/**
 * Estima o "fundo" nos pontos marcados em `excluir` a partir dos vizinhos não
 * marcados (convolução normalizada em escalas crescentes: área grande também enche).
 */
function preencher(luz, excluir, w, h, raio0) {
  const total = w * h
  const fundo = new Float32Array(total)
  const feito = new Uint8Array(total)
  const valor = new Float32Array(total)
  const peso = new Float32Array(total)
  for (let j = 0; j < total; j += 1) {
    if (!excluir[j]) {
      fundo[j] = luz[j]
      feito[j] = 1
      valor[j] = luz[j]
      peso[j] = 255
    }
  }
  let faltam = total - feito.reduce((a, b) => a + b, 0)
  for (let raio = raio0; faltam > 0 && raio < Math.max(w, h); raio *= 2) {
    const num = desfocarMapa(valor, w, h, raio)
    const den = desfocarMapa(peso, w, h, raio)
    faltam = 0
    for (let j = 0; j < total; j += 1) {
      if (feito[j]) continue
      if (den[j] > 20) {
        fundo[j] = (num[j] * 255) / den[j]
        feito[j] = 1
      } else faltam += 1
    }
  }
  for (let j = 0; j < total; j += 1) if (!feito[j]) fundo[j] = luz[j]
  return fundo
}

/**
 * Remove a marca de `fonte` (W×H = tamanho da imagem, para escalar a grade e
 * a máscara). Opções:
 *   grade      { v1, v2 } em px da imagem (imagem inteira) — ou
 *   mascara    canvas com o que a pessoa pintou (pincel)
 *   cor        'auto' | 'branca' | 'preta'
 *   forca      multiplica a opacidade estimada (1 = a estimada)
 *   suavizar   0–1: alisa o que sobrar do contorno
 * Devolve { canvas, cor, opacidade (estimada), area (fração com marca) }.
 */
export function removerMarca(fonte, W, H, { grade = null, mascara = null, cor = 'auto', forca = 1, suavizar = 0.3 } = {}) {
  const w = fonte.width
  const h = fonte.height
  const s = w / W
  const total = w * h
  const raio = raioPadrao(w, h)
  const { img, luz, viz } = luzes(fonte, raio)
  const d = img.data

  let onde = null
  if (!grade && mascara) {
    const m = pixels(mascara, w, h).img.data
    onde = new Uint8Array(total)
    let algum = false
    for (let i = 0, j = 0; j < total; i += 4, j += 1) if (m[i + 3] > 20) (onde[j] = 1), (algum = true)
    if (!algum) onde = null
  }
  if (!grade && !onde) return { canvas: fonte, cor: null, opacidade: 0, area: 0 }

  // Pincel: o fundo dentro da área pintada vem de fora dela
  const fundoFora = onde ? preencher(luz, onde, w, h, Math.max(2, raio)) : null
  // Cor: a marca é mais clara (branca) ou mais escura (preta) que a vizinhança?
  let branca = cor === 'branca'
  if (cor === 'auto' && onde) {
    // Conta quantos pontos ficaram um tanto mais claros / mais escuros (a marca é uniforme; o conteúdo, não)
    let claros = 0
    let escuros = 0
    for (let j = 0; j < total; j += 1) {
      if (!onde[j]) continue
      const dif = luz[j] - fundoFora[j]
      const ac = dif / Math.max(4, 255 - fundoFora[j])
      const ae = -dif / Math.max(4, fundoFora[j])
      if (ac > 0.06 && ac < 0.75) claros += 1
      if (ae > 0.06 && ae < 0.75) escuros += 1
    }
    branca = claros >= escuros * 0.8 // empate: branca (a mais comum)
  } else if (cor === 'auto') {
    let pos = 0
    let neg = 0
    for (let j = 0; j < total; j += 1) {
      if (onde && !onde[j]) continue
      const e = luz[j] - viz[j]
      if (e > 2) pos += e
      else if (e < -2) neg -= e
    }
    branca = pos >= neg
  }
  const sinal = branca ? 1 : -1

  /* 1. O formato da marca (0 a 1 em cada ponto) */
  const forma = new Float32Array(total)
  if (grade) {
    // Mediana da luz de cada ponto da célula, em todas as repetições: o conteúdo some, a marca fica.
    const a1 = [grade.v1[0] * s, grade.v1[1] * s]
    const a2 = [grade.v2[0] * s, grade.v2[1] * s]
    const det = a1[0] * a2[1] - a1[1] * a2[0]
    const L1 = Math.max(4, Math.ceil(Math.hypot(...a1)))
    const L2 = Math.max(4, Math.min(4096, Math.ceil(Math.hypot(...a2))))
    const nb = L1 * L2
    const celula = new Int32Array(total)
    const cont = new Int32Array(nb + 1)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        let u = (x * a2[1] - y * a2[0]) / det
        let v = (y * a1[0] - x * a1[1]) / det
        u -= Math.floor(u)
        v -= Math.floor(v)
        const c = Math.min(L2 - 1, Math.floor(v * L2)) * L1 + Math.min(L1 - 1, Math.floor(u * L1))
        celula[y * w + x] = c
        cont[c + 1] += 1
      }
    }
    for (let c = 0; c < nb; c += 1) cont[c + 1] += cont[c]
    const pos = Int32Array.from(cont)
    const valores = new Float32Array(total)
    // Sem a iluminação geral (a foto pode ser mais clara de um lado): luz menos um desfoque bem largo
    const larga = desfocarMapa(luz, w, h, Math.max(raio * 6, Math.hypot(...a1) * 0.6))
    for (let j = 0; j < total; j += 1) valores[pos[celula[j]]++] = luz[j] - larga[j]
    const modelo = new Float32Array(nb)
    for (let c = 0; c < nb; c += 1) {
      const ini = cont[c]
      const fim = cont[c + 1]
      if (fim <= ini) continue
      const sub = valores.subarray(ini, fim).sort()
      modelo[c] = sub[(sub.length - 1) >> 1]
    }
    // Suaviza o modelo de leve (vizinhos na célula) e normaliza: chão = mediana, topo = pico
    const ordenado = Float32Array.from(modelo).sort()
    const chao = ordenado[Math.floor(nb * 0.5)]
    const pico = sinal > 0 ? ordenado[Math.floor(nb * 0.995)] : ordenado[Math.floor(nb * 0.005)]
    const amp = (pico - chao) * sinal || 1
    const norm = new Float32Array(nb)
    for (let c = 0; c < nb; c += 1) {
      const v = ((modelo[c] - chao) * sinal) / amp
      norm[c] = v < 0.18 ? 0 : Math.min(1, v)
    }
    for (let j = 0; j < total; j += 1) forma[j] = norm[celula[j]]
  } else {
    // Pincel. 1º: o que destoa do fundo de fora (para o lado da cor da marca) é candidato a letra.
    const alfaCru = (fundo, j) => {
      const espaco = sinal > 0 ? 255 - fundo : fundo
      return espaco > 4 ? ((luz[j] - fundo) * sinal) / espaco : 0
    }
    const letras = new Uint8Array(total)
    for (let j = 0; j < total; j += 1) if (onde[j] && alfaCru(fundoFora[j], j) > 0.05) letras[j] = 1
    // 2º: o fundo de novo, agora usando também os vãos entre as letras (mais perto e mais fiel)
    const fundo = preencher(luz, letras, w, h, Math.max(2, raio))
    const amostras = []
    for (let j = 0; j < total; j += 1) {
      if (!onde[j]) continue
      const a = alfaCru(fundo[j], j)
      forma[j] = letras[j] && a > 0.02 ? a : 0
      if (forma[j] > 0) amostras.push(forma[j])
    }
    if (amostras.length < 20) return { canvas: fonte, cor: branca ? 'branca' : 'preta', opacidade: 0, area: 0 }
    // A opacidade de uma marca é uniforme: a mediana das letras é a dela
    // A marca tem opacidade uniforme: os pontos dela formam um pico no histograma (o conteúdo da foto se espalha).
    const hist = new Float32Array(100)
    for (const v of amostras) if (v < 0.95) hist[Math.floor(v * 100)] += 1
    let Am = 0
    let maior = -1
    // (abaixo de ~10% o histograma é dominado pelo ruído da foto)
    for (let b = 10; b < 92; b += 1) {
      let soma = 0
      for (let o = -3; o <= 3; o += 1) soma += hist[b + o] ?? 0
      if (soma > maior) (maior = soma), (Am = (b + 0.5) / 100)
    }
    // O granulado da foto entra na estimativa ponto a ponto: suaviza antes de decidir o que é letra
    // (média 5×5, só dentro da área pintada). Dentro da letra a opacidade vem suave e a textura de baixo fica.
    const suave = new Float32Array(total)
    for (let y = 2; y < h - 2; y += 1) {
      for (let x = 2; x < w - 2; x += 1) {
        const j = y * w + x
        if (!onde[j]) continue
        let soma = 0
        for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) soma += forma[j + dy * w + dx]
        suave[j] = soma / 25
      }
    }
    // Miolo das letras: opacidade perto da dela (no valor suavizado). Bem mais claro, ou quase nada, é a foto.
    const miolo = new Uint8Array(total)
    for (let j = 0; j < total; j += 1) if (onde[j] && suave[j] <= Am * 1.6 && suave[j] >= Am * 0.4) miolo[j] = 1
    // Borda (2 px em volta do miolo): o antialias da marca, ponto a ponto (o suavizado erra ali).
    const cru = Float32Array.from(forma)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const j = y * w + x
        if (miolo[j]) {
          forma[j] = Math.min(1, suave[j] / Am)
          continue
        }
        forma[j] = 0
        if (!onde[j]) continue
        let perto = false
        for (let dy = -2; dy <= 2 && !perto; dy += 1) {
          const yy = y + dy
          if (yy < 0 || yy >= h) continue
          for (let dx = -2; dx <= 2; dx += 1) {
            const xx = x + dx
            if (xx >= 0 && xx < w && miolo[yy * w + xx]) {
              perto = true
              break
            }
          }
        }
        if (perto && cru[j] > 0 && cru[j] <= Am * 1.6) forma[j] = Math.min(1, cru[j] / Am)
      }
    }
    // Bordas das letras ficam com a opacidade parcial (antialias); dentro, 1.
    var opacidadePincel = Am // eslint-disable-line no-var
  }

  /*
   * 2. A opacidade: numa marca d'água ela é a mesma em toda parte. É a que faz
   * o formato "sumir" da imagem recuperada (a luz recuperada deixa de
   * acompanhar o formato).
   */
  const M = sinal > 0 ? 255 : 0
  let mediaF = 0
  let nF = 0
  for (let j = 0; j < total; j += 3) {
    if (onde && !onde[j]) continue
    mediaF += forma[j]
    nF += 1
  }
  mediaF /= Math.max(1, nF)
  const correlacao = (A) => {
    let c = 0
    for (let j = 0; j < total; j += 3) {
      if (onde && !onde[j]) continue
      const a = Math.min(ALFA_MAX, A * forma[j])
      const rec = (luz[j] - a * M) / (1 - a)
      c += (forma[j] - mediaF) * rec
    }
    return c * sinal
  }
  let A = 0
  if (!grade) A = opacidadePincel
  else if (correlacao(0) > 0) {
    let lo = 0
    let hi = 0.9
    if (correlacao(hi) > 0) A = hi
    else {
      for (let it = 0; it < 22; it += 1) {
        const m = (lo + hi) / 2
        if (correlacao(m) > 0) lo = m
        else hi = m
      }
      A = (lo + hi) / 2
    }
  }

  /* 3. A conta ao contrário */
  let marcados = 0
  const alfa = new Float32Array(total)
  for (let j = 0, i = 0; j < total; j += 1, i += 4) {
    const a = Math.min(ALFA_MAX, A * forca * forma[j])
    alfa[j] = a
    if (a <= 0.004) continue
    marcados += 1
    const k = 1 / (1 - a)
    d[i] = (d[i] - a * M) * k
    d[i + 1] = (d[i + 1] - a * M) * k
    d[i + 2] = (d[i + 2] - a * M) * k
  }
  // O que sobrar do contorno (borda das letras, JPG): alisa um pouco só ali
  if (suavizar > 0 && marcados) {
    const o = new Uint8ClampedArray(d)
    for (let y = 1; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        const j = y * w + x
        // Borda da marca: onde a opacidade muda entre vizinhos
        const borda = Math.abs(alfa[j - 1] - alfa[j + 1]) + Math.abs(alfa[j - w] - alfa[j + w])
        if (borda <= 0.01) continue
        const p = Math.min(0.8, suavizar * Math.min(1, borda * 8))
        const i = j * 4
        for (let ch = 0; ch < 3; ch += 1) {
          const m = (o[i - 4 + ch] + o[i + 4 + ch] + o[i - w * 4 + ch] + o[i + w * 4 + ch] + o[i + ch] * 4) / 8
          d[i + ch] = o[i + ch] * (1 - p) + m * p
        }
      }
    }
  }
  const saida = novo(w, h)
  saida.getContext('2d').putImageData(img, 0, 0)
  return { canvas: saida, cor: branca ? 'branca' : 'preta', opacidade: Math.round(A * 100) / 100, area: marcados / total }
}
