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
 *
 * tirarMarca (o que o editor usa) vai além: acha cor e opacidade de cada
 * marca pelas BORDAS dela (dos dois lados da borda o fundo é o mesmo; uma
 * marca de verdade passa por cima de fundos diferentes com a mesma conta),
 * marca os pontos sob a marca sem atravessar bordas fortes, recupera as
 * partes fracas e devolve uma máscara das fortes para a IA preencher.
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
  // Passo de verdade se repete: o dobro e o triplo também casam. Espaço entre
  // letras de uma palavra (ou listras curtas) não: some logo depois da palavra.
  const perto = (dx, dy) => {
    let m = -Infinity
    for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) m = Math.max(m, R(dx + ox, dy + oy))
    return m
  }
  const repete = (p) => {
    for (const k of [2, 3]) {
      const dx = p.dx * k
      const dy = p.dy * k
      if (Math.abs(dx) > mx || Math.abs(dy) > my) break
      if (perto(dx, dy) < p.v * 0.5) return false
    }
    return true
  }
  for (let i = picos.length - 1; i >= 0; i -= 1) if (!repete(picos[i])) picos.splice(i, 1)
  if (!picos.length) return null
  const forte = Math.max(...picos.map((p) => p.v))
  // v1: o pico forte mais curto (os múltiplos dele também aparecem fortes)
  const fortes = picos.filter((p) => p.v >= forte * 0.75).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
  const p1 = fortes[0]
  // v2: o mais curto que não seja na mesma direção
  // (o mais curto entre os fortes daquela direção: um pico fraco curto costuma ser
  // detalhe de dentro da marca, como o espaço entre letras)
  const transversais = picos.filter((p) => p.v >= p1.v * 0.45 && Math.abs(p.dx * p1.dy - p.dy * p1.dx) / (Math.hypot(p.dx, p.dy) * Math.hypot(p1.dx, p1.dy)) > 0.35)
  const forteT = transversais.length ? Math.max(...transversais.map((p) => p.v)) : 0
  const outros = transversais.filter((p) => p.v >= forteT * 0.75).sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
  const p2 = outros[0]
  // Uma direção só costuma ser listra ou linhas da própria foto, não marca d'água em grade.
  if (!p2) return null
  const v1 = [p1.dx / k, p1.dy / k]
  // Sem segunda direção: repete numa fila só (a outra "repetição" é a imagem toda)
  const v2 = p2 ? [p2.dx / k, p2.dy / k] : (() => {
    const L = Math.hypot(...v1)
    return [(-v1[1] / L) * Math.max(W, H) * 2, (v1[0] / L) * Math.max(W, H) * 2]
  })()
  const area = Math.abs(v1[0] * v2[1] - v1[1] * v2[0])
  const n = Math.max(1, Math.round((W * H) / Math.max(1, area)))
  if (n < 4) return null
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
export function removerMarca(fonte, W, H, { grade = null, mascara = null, cor = 'auto', forca = 1, suavizar = 0.3, soForma = false } = {}) {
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
  if (soForma) return { forma, branca }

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

/* ─── Tirar a marca: recuperar (conta inversa, qualquer cor) ou preencher (IA) ── */

/** Limiar que separa dois grupos (Otsu) numa lista de valores 0–max. */
function limiarOtsu(valores, max = 442) {
  const BINS = 256
  const hist = new Float64Array(BINS)
  for (const v of valores) hist[Math.min(BINS - 1, Math.floor((v / max) * BINS))] += 1
  const total = valores.length
  let soma = 0
  for (let i = 0; i < BINS; i += 1) soma += i * hist[i]
  let sB = 0
  let wB = 0
  let melhor = 0
  let limiar = 0
  for (let i = 0; i < BINS; i += 1) {
    wB += hist[i]
    if (!wB) continue
    const wF = total - wB
    if (!wF) break
    sB += i * hist[i]
    const mB = sB / wB
    const mF = (soma - sB) / wF
    const entre = wB * wF * (mB - mF) ** 2
    if (entre > melhor) {
      melhor = entre
      limiar = i
    }
  }
  return ((limiar + 0.5) / BINS) * max
}

function dilatar(m, w, h, r) {
  if (r <= 0) return m
  let atual = m
  for (let passo = 0; passo < r; passo += 1) {
    const n = new Uint8Array(atual)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const j = y * w + x
        if (atual[j]) continue
        if ((x > 0 && atual[j - 1]) || (x < w - 1 && atual[j + 1]) || (y > 0 && atual[j - w]) || (y < h - 1 && atual[j + w])) n[j] = 1
      }
    }
    atual = n
  }
  return atual
}

/**
 * Cor e opacidade de uma parte da marca: visto = a·M + (1 − a)·fundo.
 * Mínimos quadrados (com o fundo variando, separa a cor da opacidade); se o
 * fundo for liso demais, supõe a cor mais forte na direção da mudança.
 */
function corEOpacidade(pontos, O, F) {
  // Sistema normal 4×4: incógnitas u = a·M (3) e a
  const A = Array.from({ length: 4 }, () => new Float64Array(4))
  const b = new Float64Array(4)
  let somaY2 = 0
  for (const j of pontos) {
    for (let c = 0; c < 3; c += 1) {
      const f = F[c][j]
      const y = O[c][j] - f
      // linha: u_c·1 + a·(−f) = y
      A[c][c] += 1
      A[c][3] -= f
      A[3][c] -= f
      A[3][3] += f * f
      b[c] += y
      b[3] -= f * y
      somaY2 += y * y
    }
  }
  // Gauss
  const M = A.map((l, i) => [...l, b[i]])
  let ok = true
  for (let i = 0; i < 4 && ok; i += 1) {
    let p = i
    for (let r = i + 1; r < 4; r += 1) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r
    if (Math.abs(M[p][i]) < 1e-6) ok = false
    else {
      ;[M[i], M[p]] = [M[p], M[i]]
      for (let r = 0; r < 4; r += 1) {
        if (r === i) continue
        const k = M[r][i] / M[i][i]
        for (let c = i; c < 5; c += 1) M[r][c] -= k * M[i][c]
      }
    }
  }
  if (ok) {
    const x = M.map((l, i) => l[4] / l[i])
    const a = x[3]
    const cor = [x[0] / a, x[1] / a, x[2] / a]
    // Ajuste: quanto do sinal o modelo explica
    let res = 0
    for (const j of pontos) for (let c = 0; c < 3; c += 1) res += (O[c][j] - F[c][j] - (x[c] - a * F[c][j])) ** 2
    const explica = 1 - res / Math.max(1e-6, somaY2)
    if (a > 0.03 && a < 0.95 && cor.every((v) => v > -30 && v < 285) && explica > 0.5) return { a, cor: cor.map((v) => Math.min(255, Math.max(0, v))), ajuste: explica }
  }
  // Fundo liso: a cor mais forte na direção da mudança (a menor opacidade que explica o que se vê)
  const dm = [0, 0, 0]
  const fm = [0, 0, 0]
  for (const j of pontos) for (let c = 0; c < 3; c += 1) (dm[c] += O[c][j] - F[c][j]), (fm[c] += F[c][j])
  const n = Math.max(1, pontos.length)
  for (let c = 0; c < 3; c += 1) (dm[c] /= n), (fm[c] /= n)
  let k = Infinity
  for (let c = 0; c < 3; c += 1) {
    if (dm[c] > 0.5) k = Math.min(k, (255 - fm[c]) / dm[c])
    else if (dm[c] < -0.5) k = Math.min(k, -fm[c] / dm[c])
  }
  if (!Number.isFinite(k) || k < 1) return null
  return { a: 1 / k, cor: [0, 1, 2].map((c) => fm[c] + k * dm[c]), ajuste: 0 }
}

/**
 * Marca achada pelas bordas dela. Na borda de uma marca semitransparente, o
 * mesmo fundo B aparece dos dois lados: fora = B, dentro = a·M + (1 − a)·B.
 * Pares de pontos dos dois lados de uma borda forte dão equações em (a, M);
 * o modelo que explica bordas sobre fundos DIFERENTES (céu, cabelo, areia…)
 * é a marca — uma borda comum da foto (cabelo contra o céu) só se explica
 * sobre um fundo. Devolve até 3 modelos { a, cor, dentro: [índices], fora: [índices] }.
 */
function modelosPelasBordas(O, w, h, onde, aMax = 0.9) {
  // Pares a 3 ou 5 px (atravessam a borda suavizada de uma foto comprimida ou
  // reduzida) e só bordas "em degrau": logo antes e logo depois a cor fica
  // parada. Textura (cabelo, areia) não é degrau.
  const dist = (i, j) => Math.hypot(O[0][i] - O[0][j], O[1][i] - O[1][j], O[2][i] - O[2][j])
  const bordas = []
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const p = y * w + x
      for (const s of [1, w]) {
        for (const PASSO of [3, 5]) {
          if (s === 1 ? x + PASSO + 1 >= w : y + PASSO + 1 >= h) continue
          const q = p + PASSO * s
          if (dist(p, q) <= 16) continue
          if (dist(p, p - s) > 8 || dist(q, q + s) > 8) continue
          bordas.push(p, q)
          break
        }
      }
    }
  }
  const total = bordas.length / 2
  if (total < 24) return []
  // Sorteio repetível (o mesmo resultado a cada clique)
  let semente = 12345
  const sortear = (n) => {
    semente = (semente * 1103515245 + 12345) & 0x7fffffff
    return semente % n
  }
  // Amostra para pontuar (rápido mesmo com muitas bordas)
  const amostra = []
  const passoA = Math.max(1, Math.floor(total / 2500))
  for (let e = 0; e < total; e += passoA) amostra.push(e)
  const TOL = 11
  // Resíduo da borda e (orientação: lado 0 dentro ou lado 1 dentro); -1 = não serve
  const lado = (e, u, a) => {
    const p = bordas[e * 2]
    const q = bordas[e * 2 + 1]
    let r0 = 0
    let r1 = 0
    for (let c = 0; c < 3; c += 1) {
      r0 += (O[c][p] - u[c] - (1 - a) * O[c][q]) ** 2
      r1 += (O[c][q] - u[c] - (1 - a) * O[c][p]) ** 2
    }
    r0 = Math.sqrt(r0)
    r1 = Math.sqrt(r1)
    if (Math.min(r0, r1) > TOL) return -1
    return r0 <= r1 ? 0 : 1
  }
  // Pontuação: bordas explicadas, com teto por cor de fundo (vale explicar fundos variados)
  const pontuar = (u, a, lista) => {
    const porFundo = new Map()
    let pontos = 0
    for (const e of lista) {
      const o = lado(e, u, a)
      if (o < 0) continue
      const fora = bordas[e * 2 + (o === 0 ? 1 : 0)]
      const dentro = bordas[e * 2 + o]
      // Marca fora do que a pessoa pintou contradiz o modelo (ex.: "o céu inteiro é uma marca branca")
      if (!onde[dentro]) {
        pontos -= 1
        continue
      }
      const k = ((O[0][fora] >> 5) << 6) | ((O[1][fora] >> 5) << 3) | (O[2][fora] >> 5)
      const n = porFundo.get(k) ?? 0
      porFundo.set(k, n + 1)
      pontos += 1
    }
    return { pontos, fundos: [...porFundo.values()].filter((n) => n >= 3).length }
  }
  // (u = a·M, a) por mínimos quadrados de pares (dentro, fora)
  const resolver = (pares) => {
    const A = Array.from({ length: 4 }, () => new Float64Array(5))
    for (const [i, f] of pares) {
      for (let c = 0; c < 3; c += 1) {
        // dentro_c = u_c + (1 − a)·fora_c  →  u_c − a·fora_c = dentro_c − fora_c
        const fc = O[c][f]
        const y = O[c][i] - fc
        A[c][c] += 1
        A[c][3] -= fc
        A[3][c] -= fc
        A[3][3] += fc * fc
        A[c][4] += y
        A[3][4] -= fc * y
      }
    }
    for (let i = 0; i < 4; i += 1) {
      let p = i
      for (let r = i + 1; r < 4; r += 1) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r
      if (Math.abs(A[p][i]) < 1e-3) return null
      ;[A[i], A[p]] = [A[p], A[i]]
      for (let r = 0; r < 4; r += 1) {
        if (r === i) continue
        const k = A[r][i] / A[i][i]
        for (let c = i; c < 5; c += 1) A[r][c] -= k * A[i][c]
      }
    }
    const a = A[3][4] / A[3][3]
    const u = [A[0][4] / A[0][0], A[1][4] / A[1][1], A[2][4] / A[2][2]]
    if (!(a > 0.04 && a < aMax)) return null
    // A cor pode sair um pouco do RGB: marca de cor saturada numa foto processada
    if (u.some((v) => v / a < -80 || v / a > 335)) return null
    return { u, a }
  }

  // A menor opacidade que explica os pares (a cor mais forte possível na direção da mudança)
  const minimaOpacidade = (pares) => {
    const dm = [0, 0, 0]
    const fm = [0, 0, 0]
    for (const [i, f] of pares) for (let c = 0; c < 3; c += 1) (dm[c] += O[c][i] - O[c][f]), (fm[c] += O[c][f])
    const n = Math.max(1, pares.length)
    let k = Infinity
    for (let c = 0; c < 3; c += 1) {
      dm[c] /= n
      fm[c] /= n
      if (dm[c] > 0.5) k = Math.min(k, (255 - fm[c]) / dm[c])
      else if (dm[c] < -0.5) k = Math.min(k, -fm[c] / dm[c])
    }
    if (!Number.isFinite(k) || k < 1.12) return null
    const a = 1 / k
    return { a, u: [0, 1, 2].map((c) => a * (fm[c] + k * dm[c])) }
  }

  const modelos = []
  let restantes = amostra
  for (let m = 0; m < 3 && restantes.length >= 24; m += 1) {
    let melhor = null
    for (let it = 0; it < 1200; it += 1) {
      const e1 = restantes[sortear(restantes.length)]
      const e2 = restantes[sortear(restantes.length)]
      const o1 = sortear(2)
      const o2 = sortear(2)
      const par = (e, o) => [bordas[e * 2 + o], bordas[e * 2 + 1 - o]]
      const [i1, f1] = par(e1, o1)
      const [i2, f2] = par(e2, o2)
      if (!onde[i1]) continue
      // Hipóteses: duas bordas sobre fundos diferentes (separa opacidade e cor) ou,
      // de uma borda só, a menor opacidade que a explica
      // (de uma borda só, só marca fraca: forte assim é quase sempre borda da própria foto)
      const uma = minimaOpacidade([[i1, f1]])
      const hipoteses = [uma && uma.a <= 0.5 ? uma : null]
      if (onde[i2] && Math.hypot(O[0][f1] - O[0][f2], O[1][f1] - O[1][f2], O[2][f1] - O[2][f2]) >= 40)
        hipoteses.push(
          resolver([
            [i1, f1],
            [i2, f2],
          ]),
        )
      for (const mod of hipoteses) {
        if (!mod) continue
        const pt = pontuar(mod.u, mod.a, restantes)
        // Marca d'água costuma ser fraca: entre explicações parecidas, a de menor opacidade
        // (ex.: "rosa claro sobre o céu" contra "céu branco forte sobre o rosa")
        pt.nota = pt.pontos * (1 - 0.6 * mod.a)
        if (pt.fundos >= 1 && (!melhor || pt.nota > melhor.nota)) melhor = { ...mod, ...pt }
      }
    }
    if (!melhor || melhor.pontos < 20 || (modelos.length && melhor.pontos < modelos[0].pontos * 0.3)) break
    // Refina com todas as bordas explicadas (na imagem inteira, não só a amostra)
    const pares = []
    for (let e = 0; e < total; e += 1) {
      const o = lado(e, melhor.u, melhor.a)
      if (o < 0) continue
      const dentro = bordas[e * 2 + o]
      if (onde[dentro]) pares.push([dentro, bordas[e * 2 + 1 - o]])
    }
    // Um fundo só (ex.: tudo sobre o céu): a mudança diz a direção, não a opacidade
    const fino = (melhor.fundos >= 2 ? resolver(pares) : minimaOpacidade(pares)) ?? melhor
    const dentro = []
    const fora = []
    for (let e = 0; e < total; e += 1) {
      const o = lado(e, fino.u, fino.a)
      if (o < 0) continue
      if (!onde[bordas[e * 2 + o]]) continue
      dentro.push(bordas[e * 2 + o])
      fora.push(bordas[e * 2 + 1 - o])
    }
    restantes = restantes.filter((e) => lado(e, fino.u, fino.a) < 0)
    const cor = fino.u.map((v) => v / fino.a)
    // Fraca demais para ser marca visível: é sombra/textura da própria foto
    if (fino.a < 0.12) continue
    // Mesma cor de uma já achada = a mesma marca medida pior (as bordas dela já valem para a primeira)
    if (modelos.some((m) => Math.hypot(m.cor[0] - cor[0], m.cor[1] - cor[1], m.cor[2] - cor[2]) < 45)) continue
    modelos.push({ a: fino.a, cor, dentro, fora, pontos: melhor.pontos })
  }
  return modelos
}

/**
 * Qual ponto está sob qual marca: as bordas explicadas dizem "dentro" e
 * "fora"; o resto herda do lado mais perto sem atravessar borda forte
 * (distância geodésica). Devolve Int8Array: 0 = sem marca, k = modelo k.
 */
function rotularPelasBordas(O, w, h, onde, modelos) {
  const total = w * h
  const rotulo = new Int8Array(total).fill(-1)
  const dist = new Float64Array(total).fill(Infinity)
  // Fila de prioridade (heap binário) de [distância, índice]
  const heapD = []
  const heapI = []
  const subir = (k) => {
    while (k > 0) {
      const pai = (k - 1) >> 1
      if (heapD[pai] <= heapD[k]) break
      ;[heapD[pai], heapD[k]] = [heapD[k], heapD[pai]]
      ;[heapI[pai], heapI[k]] = [heapI[k], heapI[pai]]
      k = pai
    }
  }
  const descer = (k) => {
    const n = heapD.length
    for (;;) {
      const l = k * 2 + 1
      const r = l + 1
      let m = k
      if (l < n && heapD[l] < heapD[m]) m = l
      if (r < n && heapD[r] < heapD[m]) m = r
      if (m === k) break
      ;[heapD[m], heapD[k]] = [heapD[k], heapD[m]]
      ;[heapI[m], heapI[k]] = [heapI[k], heapI[m]]
      k = m
    }
  }
  const por = (j, r) => {
    if (dist[j] === 0) return
    dist[j] = 0
    rotulo[j] = r
    heapD.push(0)
    heapI.push(j)
    subir(heapD.length - 1)
  }
  modelos.forEach((m, k) => {
    for (const j of m.fora) por(j, 0)
    for (const j of m.dentro) por(j, k + 1)
  })
  // Fora da área pintada não tem marca
  for (let j = 0; j < total; j += 1) if (!onde[j]) (rotulo[j] = 0), (dist[j] = 0)
  while (heapD.length) {
    const d0 = heapD[0]
    const j = heapI[0]
    const ud = heapD.pop()
    const ui = heapI.pop()
    if (heapD.length) {
      heapD[0] = ud
      heapI[0] = ui
      descer(0)
    }
    if (d0 > dist[j]) continue
    const x = j % w
    for (const v of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) {
      if (v < 0 || v >= total || !onde[v]) continue
      const passo = 1 + Math.hypot(O[0][v] - O[0][j], O[1][v] - O[1][j], O[2][v] - O[2][j])
      const nd = d0 + passo
      if (nd < dist[v]) {
        dist[v] = nd
        rotulo[v] = rotulo[j]
        heapD.push(nd)
        heapI.push(v)
        subir(heapD.length - 1)
      }
    }
  }
  // Conferência: tirar a marca de um ponto não pode dar cor impossível (ex.: branco "rosado" demais)
  for (let j = 0; j < total; j += 1) {
    const r = rotulo[j]
    if (r <= 0) {
      if (r < 0) rotulo[j] = 0
      continue
    }
    const { a, cor } = modelos[r - 1]
    let fora = 0
    for (let c = 0; c < 3; c += 1) {
      const u = (O[c][j] - a * cor[c]) / (1 - a)
      fora = Math.max(fora, -u, u - 255)
    }
    if (fora > 30) rotulo[j] = 0
  }
  afinarRotulos(O, w, h, onde, rotulo, modelos)
  return rotulo
}

/**
 * Revê cada pedaço (mesmo rótulo, ligado) como um todo: dos dois lados da
 * fronteira, tirando a marca de quem está marcado, a cor tem que continuar.
 * Troca o rótulo do pedaço quando outro explica melhor a fronteira dele
 * (ex.: um pedaço da marca sobre um objeto que não recebeu semente nenhuma).
 */
function afinarRotulos(O, w, h, onde, rotulo, modelos) {
  const total = w * h
  const K = modelos.length + 1
  const tirar = (l, c, j) => (l ? (O[c][j] - modelos[l - 1].a * modelos[l - 1].cor[c]) / (1 - modelos[l - 1].a) : O[c][j])
  const custo = (lp, p, lq, q) => {
    let s = 0
    for (let c = 0; c < 3; c += 1) s += (tirar(lp, c, p) - tirar(lq, c, q)) ** 2
    return Math.min(60, Math.sqrt(s))
  }
  const pedaco = new Int32Array(total)
  const D = 3
  for (let rodada = 0; rodada < 3; rodada += 1) {
    // Pedaços ligados de mesmo rótulo
    pedaco.fill(-1)
    const fixo = []
    let n = 0
    const pilha = []
    for (let j0 = 0; j0 < total; j0 += 1) {
      if (pedaco[j0] >= 0) continue
      pedaco[j0] = n
      pilha.push(j0)
      let preso = false
      while (pilha.length) {
        const j = pilha.pop()
        if (!onde[j]) preso = true
        const x = j % w
        for (const v of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) {
          if (v < 0 || v >= total || pedaco[v] >= 0 || rotulo[v] !== rotulo[j0]) continue
          pedaco[v] = n
          pilha.push(v)
        }
      }
      fixo.push(preso)
      n += 1
    }
    // Custo da fronteira de cada pedaço para cada rótulo possível
    const E = new Float64Array(n * K)
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = y * w + x
        for (const [ok, s] of [
          [x + D < w, D],
          [y + D < h, D * w],
        ]) {
          if (!ok) continue
          const q = p + s
          const A = pedaco[p]
          const B = pedaco[q]
          if (A === B) continue
          for (let l = 0; l < K; l += 1) {
            E[A * K + l] += custo(l, p, rotulo[q], q)
            E[B * K + l] += custo(rotulo[p], p, l, q)
          }
        }
      }
    }
    // Rótulo de cada pedaço (pela primeira posição dele)
    const atual = new Int8Array(n)
    for (let j = 0; j < total; j += 1) atual[pedaco[j]] = rotulo[j]
    // Pedaço com evidência direta (bordas explicadas dizendo o mesmo rótulo) não troca
    const provas = new Int32Array(n)
    modelos.forEach((m, k) => {
      for (const j of m.dentro) if (rotulo[j] === k + 1) provas[pedaco[j]] += 1
      for (const j of m.fora) if (rotulo[j] === 0) provas[pedaco[j]] += 1
    })
    const novo = Int8Array.from(atual)
    let mudou = false
    for (let i = 0; i < n; i += 1) {
      if (fixo[i] || provas[i] >= 8) continue
      let melhor = atual[i]
      for (let l = 0; l < K; l += 1) if (E[i * K + l] < E[i * K + melhor] * 0.85) melhor = l
      if (melhor !== atual[i]) {
        novo[i] = melhor
        mudou = true
      }
    }
    if (!mudou) break
    for (let j = 0; j < total; j += 1) rotulo[j] = novo[pedaco[j]]
  }
}

/**
 * Modo pincel pelas bordas: devolve { marca, furo, recuperadas, preenchidas,
 * partes } já aplicando a conta inversa em `d` (ImageData), ou null se não
 * achou marca semitransparente (fica com o método antigo).
 */
function tirarPelasBordas(O, d, w, h, onde, tecnica, aMax) {
  const modelos = modelosPelasBordas(O, w, h, onde, aMax)
  if (!modelos.length) return null
  const rotulo = rotularPelasBordas(O, w, h, onde, modelos)
  const total = w * h
  const furo = new Uint8Array(total)
  let recuperadas = 0
  let preenchidas = 0
  const recuperar = modelos.map((m) => (tecnica === 'recuperar' ? true : tecnica === 'preencher' ? false : m.a <= 0.5))
  // Faixa da borda (antialias): opacidade de cada ponto pela cor de fora logo ao lado
  const R = 2
  for (let j = 0; j < total; j += 1) {
    const r = rotulo[j]
    const x = j % w
    const y = (j - x) / w
    // Vizinho de outro rótulo por perto?
    let outro = 0
    let alvo = r
    for (let oy = -R; oy <= R && !outro; oy += 1) {
      const yy = y + oy
      if (yy < 0 || yy >= h) continue
      for (let ox = -R; ox <= R; ox += 1) {
        const xx = x + ox
        if (xx < 0 || xx >= w) continue
        const v = rotulo[yy * w + xx]
        if (v !== r) {
          outro = 1
          if (r === 0) alvo = v
          break
        }
      }
    }
    if (!r && !outro) continue
    const k = (r || alvo) - 1
    if (k < 0) continue
    if (!recuperar[k]) {
      if (r) furo[j] = 1
      continue
    }
    const { a, cor } = modelos[k]
    let al = a
    if (outro) {
      // Fundo: média dos pontos sem marca ao redor
      const B = [0, 0, 0]
      let n = 0
      for (let oy = -3; oy <= 3; oy += 1) {
        const yy = y + oy
        if (yy < 0 || yy >= h) continue
        for (let ox = -3; ox <= 3; ox += 1) {
          const xx = x + ox
          if (xx < 0 || xx >= w) continue
          const v = yy * w + xx
          if (rotulo[v]) continue
          for (let c = 0; c < 3; c += 1) B[c] += O[c][v]
          n += 1
        }
      }
      if (!n) continue
      let num = 0
      let den = 0
      for (let c = 0; c < 3; c += 1) {
        const bc = B[c] / n
        num += (O[c][j] - bc) * (cor[c] - bc)
        den += (cor[c] - bc) ** 2
      }
      al = den > 1 ? Math.min(a, Math.max(0, num / den)) : 0
    }
    if (al <= 0.01) continue
    const i = j * 4
    for (let c = 0; c < 3; c += 1) d[i + c] = (O[c][j] - al * cor[c]) / (1 - al)
  }
  for (let k = 0; k < modelos.length; k += 1) if (recuperar[k]) recuperadas += 1
  else preenchidas += 1
  return { furo, rotulo, recuperadas, preenchidas, partes: modelos.length, modelos }
}

/**
 * Tira a marca de uma área (canvas `fonte`, máscara opcional do mesmo tamanho,
 * ou `forma` da grade). Devolve { canvas, furo (Uint8Array: o que a IA deve
 * preencher), resumo }.
 */
function tirarNaArea(fonte, { onde = null, forma = null, tecnica = 'auto', aMax = null }) {
  const w = fonte.width
  const h = fonte.height
  const total = w * h
  const raio = raioPadrao(w, h)
  const { img } = pixels(fonte)
  const d = img.data
  const O = [new Float32Array(total), new Float32Array(total), new Float32Array(total)]
  for (let j = 0, i = 0; j < total; j += 1, i += 4) (O[0][j] = d[i]), (O[1][j] = d[i + 1]), (O[2][j] = d[i + 2])
  const fundoSem = (excluir) => [0, 1, 2].map((c) => preencher(O[c], excluir, w, h, Math.max(2, raio)))
  const distancia = (F, j) => Math.hypot(O[0][j] - F[0][j], O[1][j] - F[1][j], O[2][j] - F[2][j])

  // Pincel: primeiro pelas bordas da marca (acha cor e opacidade mesmo sobre conteúdo variado)
  // Imagem inteira: onde procurar = o formato da marca (somado das repetições), com folga
  let ondeBordas = onde
  if (!ondeBordas && forma) {
    const f0 = new Uint8Array(total)
    for (let j = 0; j < total; j += 1) if (forma[j] > 0.15) f0[j] = 1
    ondeBordas = dilatar(f0, w, h, Math.max(3, Math.round(raio * 1.5)))
  }
  // Só preencher (IA) com o pincel: basta saber onde está a marca, pelo método por partes.
  // Numa caixa do detector (aMax dado), as bordas dão o formato exato até de marca fraca.
  if (ondeBordas && (tecnica !== 'preencher' || aMax)) {
    // Com o pincel, só marca fraca/média: "forte" ali quase sempre é a foto (céu branco
    // "sobre" o rosa); a marca forte fica com o método por partes, que chama a IA
    const r = tirarPelasBordas(O, d, w, h, ondeBordas, tecnica, aMax ?? (onde ? 0.6 : 0.9))
    if (r) {
      const saida = novo(w, h)
      saida.getContext('2d').putImageData(img, 0, 0)
      return {
        canvas: saida,
        furo: r.preenchidas ? dilatar(r.furo, w, h, 2) : null,
        resumo: { partes: r.partes, recuperadas: r.recuperadas, preenchidas: r.preenchidas },
      }
    }
  }

  // 1. Quais pontos são marca
  let marca = new Uint8Array(total)
  if (forma) {
    for (let j = 0; j < total; j += 1) if (forma[j] > 0.2) marca[j] = 1
  } else if (onde) {
    // O que destoa (em cor) do fundo que vem de fora da área pintada…
    const fora = fundoSem(onde)
    const vals = []
    for (let j = 0; j < total; j += 1) if (onde[j]) vals.push(distancia(fora, j))
    const t1 = Math.max(10, limiarOtsu(vals) * 0.8)
    const cand = new Uint8Array(total)
    for (let j = 0; j < total; j += 1) if (onde[j] && distancia(fora, j) > t1) cand[j] = 1
    // …e de novo, com o fundo vindo também dos vãos (mais perto, mais fiel)
    const perto = fundoSem(cand)
    const vals2 = []
    for (let j = 0; j < total; j += 1) if (onde[j]) vals2.push(distancia(perto, j))
    const t2 = Math.max(8, limiarOtsu(vals2) * 0.7)
    for (let j = 0; j < total; j += 1) if (onde[j] && distancia(perto, j) > t2) marca[j] = 1
  }
  // A borda da marca (antialias) também
  marca = dilatar(marca, w, h, 1)
  if (onde) for (let j = 0; j < total; j += 1) if (!onde[j]) marca[j] = 0
  let algum = false
  for (let j = 0; j < total && !algum; j += 1) if (marca[j]) algum = true
  if (!algum) return { canvas: fonte, furo: null, resumo: { partes: 0, recuperadas: 0, preenchidas: 0 } }

  // 2. O fundo sem a marca (para medir cor e opacidade de cada parte)
  const F = fundoSem(marca)

  // 3. Partes (pedaços ligados): cada uma com a sua cor e opacidade
  const rotulo = new Int32Array(total).fill(-1)
  const furo = new Uint8Array(total)
  let partes = 0
  let recuperadas = 0
  let preenchidas = 0
  const pilha = []
  for (let j0 = 0; j0 < total; j0 += 1) {
    if (!marca[j0] || rotulo[j0] >= 0) continue
    const pontos = []
    rotulo[j0] = partes
    pilha.push(j0)
    while (pilha.length) {
      const j = pilha.pop()
      pontos.push(j)
      const x = j % w
      const viz = [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]
      for (const v of viz) if (v >= 0 && v < total && marca[v] && rotulo[v] < 0) (rotulo[v] = partes), pilha.push(v)
    }
    partes += 1
    const est = pontos.length >= 6 ? corEOpacidade(pontos, O, F) : null
    // Automático só recupera com a conta bem ajustada: um palpite (ajuste 0) numa parte
    // grande vira cor errada; melhor a IA preencher
    const recuperar = tecnica === 'recuperar' ? Boolean(est) : tecnica === 'preencher' ? false : Boolean(est) && est.a <= 0.6 && (est.ajuste >= 0.5 || pontos.length < 400)
    if (!recuperar) {
      for (const j of pontos) furo[j] = 1
      preenchidas += 1
      continue
    }
    recuperadas += 1
    const M = est.cor
    for (const j of pontos) {
      // Opacidade de cada ponto (borda suave), na direção da cor da marca
      let num = 0
      let den = 0
      for (let c = 0; c < 3; c += 1) {
        const wv = M[c] - F[c][j]
        num += (O[c][j] - F[c][j]) * wv
        den += wv * wv
      }
      const a = Math.min(0.85, Math.max(0, den > 1 ? num / den : 0))
      if (a <= 0.003) continue
      const i = j * 4
      for (let c = 0; c < 3; c += 1) d[i + c] = (O[c][j] - a * M[c]) / (1 - a)
    }
  }
  const saida = novo(w, h)
  saida.getContext('2d').putImageData(img, 0, 0)
  // O que a IA vai preencher: com folga de 2 px (o LaMa precisa cobrir a borda inteira)
  return { canvas: saida, furo: preenchidas ? dilatar(furo, w, h, 2) : null, resumo: { partes, recuperadas, preenchidas } }
}

/**
 * Tira a marca da imagem (W×H): `grade` (imagem inteira, marcas repetidas)
 * ou `mascara` (o que a pessoa pintou). `tecnica`: 'auto' | 'recuperar' |
 * 'preencher'. Devolve { canvas (com o que deu para recuperar), preencher
 * (canvas-máscara para a IA, ou null), resumo }.
 */
export function tirarMarca(fonte, W, H, { grade = null, mascara = null, tecnica = 'auto' } = {}) {
  const w = fonte.width
  const h = fonte.height
  const saida = novo(w, h)
  const sctx = saida.getContext('2d')
  sctx.drawImage(fonte, 0, 0, w, h)
  const furoCanvas = novo(w, h)
  const fctx = furoCanvas.getContext('2d')
  let temFuro = false
  const colarFuro = (furo, x0, y0, cw, ch) => {
    const pedaco = novo(cw, ch)
    const pctx = pedaco.getContext('2d')
    const im = pctx.createImageData(cw, ch)
    for (let j = 0; j < furo.length; j += 1) if (furo[j]) (im.data[j * 4 + 3] = 255), (temFuro = true)
    pctx.putImageData(im, 0, 0)
    fctx.drawImage(pedaco, x0, y0)
  }
  let resumo
  if (grade) {
    const r = removerMarca(fonte, W, H, { grade, soForma: true })
    if (!r.forma) return { canvas: saida, preencher: null, resumo: { partes: 0, recuperadas: 0, preenchidas: 0 } }
    const t = tirarNaArea(saida, { forma: r.forma, tecnica })
    sctx.drawImage(t.canvas, 0, 0)
    if (t.furo) colarFuro(t.furo, 0, 0, w, h)
    resumo = t.resumo
  } else {
    if (!mascara) return { canvas: saida, preencher: null, resumo: { partes: 0, recuperadas: 0, preenchidas: 0 } }
    // Cada área pintada separada é tratada sozinha (cada uma pode ser uma marca
    // diferente: o logo branco aqui, o círculo rosa ali), só ela e uma folga
    const m = pixels(mascara, w, h).img.data
    const pintado = new Uint8Array(w * h)
    for (let j = 0; j < w * h; j += 1) if (m[j * 4 + 3] > 20) pintado[j] = 1
    const grupo = new Int32Array(w * h).fill(-1)
    const caixas = []
    const pilha = []
    for (let j0 = 0; j0 < w * h; j0 += 1) {
      if (!pintado[j0] || grupo[j0] >= 0) continue
      const id = caixas.length
      const cx = { x0: w, y0: h, x1: -1, y1: -1, id }
      grupo[j0] = id
      pilha.push(j0)
      while (pilha.length) {
        const j = pilha.pop()
        const x = j % w
        const y = (j - x) / w
        if (x < cx.x0) cx.x0 = x
        if (x > cx.x1) cx.x1 = x
        if (y < cx.y0) cx.y0 = y
        if (y > cx.y1) cx.y1 = y
        for (let oy = -1; oy <= 1; oy += 1) {
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = x + ox
            const yy = y + oy
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
            const v = yy * w + xx
            if (pintado[v] && grupo[v] < 0) (grupo[v] = id), pilha.push(v)
          }
        }
      }
      caixas.push(cx)
    }
    if (!caixas.length) return { canvas: saida, preencher: null, resumo: { partes: 0, recuperadas: 0, preenchidas: 0 } }
    resumo = { partes: 0, recuperadas: 0, preenchidas: 0 }
    const folga = Math.round(raioPadrao(w, h) * 6 + 24)
    for (const cx of caixas) {
      const x0 = Math.max(0, cx.x0 - folga)
      const y0 = Math.max(0, cx.y0 - folga)
      const x1 = Math.min(w - 1, cx.x1 + folga)
      const y1 = Math.min(h - 1, cx.y1 + folga)
      const cw = x1 - x0 + 1
      const ch = y1 - y0 + 1
      const area = novo(cw, ch)
      area.getContext('2d').drawImage(saida, x0, y0, cw, ch, 0, 0, cw, ch)
      const onde = new Uint8Array(cw * ch)
      for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) if (grupo[(y + y0) * w + x + x0] === cx.id) onde[y * cw + x] = 1
      const t = tirarNaArea(area, { onde, tecnica, aMax: tecnica === 'preencher' ? 0.9 : null })
      // Só o que mudou dentro da área pintada volta para a foto (a folga é só contexto)
      const orig = area.getContext('2d').getImageData(0, 0, cw, ch)
      const nova = t.canvas.getContext('2d').getImageData(0, 0, cw, ch)
      for (let j = 0; j < cw * ch; j += 1) if (!onde[j]) for (let c = 0; c < 4; c += 1) nova.data[j * 4 + c] = orig.data[j * 4 + c]
      sctx.putImageData(nova, x0, y0)
      if (t.furo) colarFuro(t.furo, x0, y0, cw, ch)
      resumo.partes += t.resumo.partes
      resumo.recuperadas += t.resumo.recuperadas
      resumo.preenchidas += t.resumo.preenchidas
    }
  }
  return { canvas: saida, preencher: temFuro ? furoCanvas : null, resumo }
}

/**
 * Máscara do que a IA deve preencher a partir das caixas achadas pelo
 * detector: dentro das caixas, só o formato da marca (o resto é a foto e fica
 * como está). As caixas são vistas juntas (quase sempre é a mesma marca
 * repetida: mais bordas, cor e opacidade mais certas). Caixa pequena em que o
 * formato não aparece é preenchida inteira.
 */
export function mascaraDasMarcas(fonte, caixas) {
  const W = fonte.width
  const H = fonte.height
  const onde = new Uint8Array(W * H)
  const ret = caixas.map((c) => {
    const f = Math.max(3, Math.round(Math.min(c.w, c.h) * 0.12))
    const r = { x0: Math.max(0, Math.floor(c.x - f)), y0: Math.max(0, Math.floor(c.y - f)), x1: Math.min(W, Math.ceil(c.x + c.w + f)), y1: Math.min(H, Math.ceil(c.y + c.h + f)) }
    for (let y = r.y0; y < r.y1; y += 1) onde.fill(1, y * W + r.x0, y * W + r.x1)
    return r
  })
  let furo = null
  try {
    furo = tirarNaArea(fonte, { onde, tecnica: 'preencher', aMax: 0.9 }).furo
  } catch (e) {
    console.warn('Marca: formato não separado.', e)
  }
  const saida = novo(W, H)
  const sctx = saida.getContext('2d')
  if (furo) {
    const im = sctx.createImageData(W, H)
    for (let j = 0; j < furo.length; j += 1) if (furo[j]) im.data[j * 4 + 3] = 255
    sctx.putImageData(im, 0, 0)
  }
  sctx.fillStyle = '#000'
  for (const r of ret) {
    const area = (r.x1 - r.x0) * (r.y1 - r.y0)
    // Poucas marcas soltas (logo, assinatura) ou caixa bem pequena: o formato com uma folga
    // larga (não sobra contorno). Muitas (marca em grade pela foto toda): só o formato.
    if ((caixas.length <= 6 && area <= W * H * 0.05) || area <= W * H * 0.01) {
      sctx.drawImage(formaFolgada(fonte, furo, W, r), r.x0, r.y0)
      continue
    }
    if (area > W * H * 0.05) continue
    // Média: se as bordas não acharam o formato, preenche a caixa toda
    let n = 0
    if (furo) for (let y = r.y0; y < r.y1; y += 2) for (let x = r.x0; x < r.x1; x += 2) n += furo[y * W + x]
    if (n * 4 < area * 0.02) sctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0)
  }
  return saida
}

/**
 * Dentro de uma caixa pequena: o que as bordas acharam somado ao que destoa
 * do entorno, alargado (~1/5 da altura da caixa) para cobrir a marca inteira.
 * Se quase nada aparecer, a caixa toda. Devolve um canvas do tamanho da caixa.
 */
function formaFolgada(fonte, furo, W, r) {
  const bw = r.x1 - r.x0
  const bh = r.y1 - r.y0
  const m = new Uint8Array(bw * bh)
  if (furo) for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) m[y * bw + x] = furo[(y + r.y0) * W + x + r.x0]
  // O que destoa do entorno, só nesta caixa (com margem de contexto)
  const H = fonte.height
  const mg = Math.round(raioPadrao(W, H) * 6 + 16)
  const x0 = Math.max(0, r.x0 - mg)
  const y0 = Math.max(0, r.y0 - mg)
  const cw = Math.min(W, r.x1 + mg) - x0
  const ch = Math.min(H, r.y1 + mg) - y0
  const pedaco = novo(cw, ch)
  pedaco.getContext('2d').drawImage(fonte, x0, y0, cw, ch, 0, 0, cw, ch)
  const so = new Uint8Array(cw * ch)
  for (let y = r.y0 - y0; y < r.y1 - y0; y += 1) so.fill(1, y * cw + (r.x0 - x0), y * cw + (r.x1 - x0))
  try {
    const f2 = tirarNaArea(pedaco, { onde: so, tecnica: 'preencher' }).furo
    if (f2) for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) if (f2[(y + r.y0 - y0) * cw + x + r.x0 - x0]) m[y * bw + x] = 1
  } catch {
    /* fica com o das bordas */
  }
  let n = 0
  for (let j = 0; j < m.length; j += 1) n += m[j]
  const saida = novo(bw, bh)
  const sctx = saida.getContext('2d')
  if (n < m.length * 0.03) {
    sctx.fillStyle = '#000'
    sctx.fillRect(0, 0, bw, bh)
    return saida
  }
  const largo = dilatar(m, bw, bh, Math.max(3, Math.round(Math.min(bw, bh) * 0.2)))
  const im = sctx.createImageData(bw, bh)
  for (let j = 0; j < largo.length; j += 1) if (largo[j]) im.data[j * 4 + 3] = 255
  sctx.putImageData(im, 0, 0)
  return saida
}
