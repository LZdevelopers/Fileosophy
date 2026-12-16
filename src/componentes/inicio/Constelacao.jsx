import { useEffect, useRef, useState } from 'react'
import { CAMINHO_CONVERSOR } from '../../ferramentas/catalogo'
import { entregar } from '../../nucleo/entrega'
import { useRota } from '../../nucleo/roteador'
import { ESTRELAS, LIGACOES } from './constelacaoDados'
import { CORES_3D } from './Glifo'

/*
 * Palco da abertura: "A criação do arquivo". Duas mãos feitas de estrelas
 * (uma constelação, tirada da silhueta em dev/arte/maos.png pelo
 * dev/gerar-constelacao.mjs) quase se tocam, e entre os dedos flutua um
 * arquivo em 3D.
 *
 * POR QUE CANVAS 2D (como a estrela do LZdev): são ~400 pontos, ~600 linhas
 * e um sólido de 14 faces. A projeção é feita à mão, sem biblioteca (three.js
 * custaria ~150 kB comprimidos para isso).
 *
 * O QUE SE MEXE
 *   · ENTRADA: as estrelas chegam espalhadas e se juntam; as linhas acendem
 *     depois e o arquivo aparece por último.
 *   · As mãos vivem: cada uma gira um pouco em torno do pulso, chega mais perto
 *     e mais longe do arquivo, e uma onda leve passa pelos dedos. Movem-se como
 *     um corpo só (se a ponta andasse muito mais que a palma, a mão entortaria).
 *   · Pontos de luz correm pelas linhas; uma faísca vai de cada dedo ao arquivo.
 *   · O arquivo balança e flutua (sempre de frente, para o canto dobrado aparecer).
 *   · HOVER: a cena inclina em 3D seguindo o mouse.
 *   · CLIQUE: o arquivo dá uma volta e troca de tipo (vídeo, áudio, imagem,
 *     PDF, documento, compactado, e de volta ao genérico), com as cores e os
 *     ícones das categorias do site.
 *
 * OS DEDOS NUNCA ENCOSTAM NO ARQUIVO (é o conceito: o quase toque). O arquivo
 * fica no meio do vão entre as pontas dos dedos e, a cada quadro, a medida na
 * tela é conferida: se as mãos chegarem perto demais (movimento, inclinação,
 * pulo do clique), o arquivo encolhe no mesmo quadro e volta devagar.
 *
 * DESEMPENHO: para quando sai da tela (IntersectionObserver) ou a aba fica
 * oculta (o rAF para sozinho); densidade de pixels limitada pela área.
 * MOVIMENTO REDUZIDO: um quadro parado, já montado; o clique ainda troca o tipo.
 * TEMA: as cores vêm de --color-tinta / --color-fundo e mudam com o tema.
 * Soltar um arquivo em cima abre o conversor (como a janela que ficava aqui).
 */

const N = ESTRELAS.length / 4
const NL = LIGACOES.length / 2
const ENTRADA_S = 2.2
const BALANCO = { yaw: 0.16, pitch: 0.07 } // rad, sozinha
const INCLINA = { yaw: 0.3, pitch: 0.16 } // rad, com o mouse
const CAMERA = 3.4 // distância da câmera (unidades da cena)
const OCUPA = 0.47 // metade da largura das mãos em fração da largura do palco
const MAX_PIXELS = 1.8e6
const POEIRA = 80
const PULSOS = 16
const GIRO_CLIQUE = 0.85 // s
const FOLGA_PX = 14 // distância mínima, na tela, entre a ponta do dedo e o arquivo
const TIPOS = [null, 'video', 'audio', 'imagem', 'pdf', 'documentos', 'compactados']

const semMovimento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const suave = (k) => k * k * (3 - 2 * k)
const saida = (k) => 1 - (1 - k) ** 3
const vaiVolta = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
const pico = (k, em, largura) => Math.max(0, 1 - Math.abs(k - em) / largura)

// Sorteio com semente: o mesmo céu a cada visita.
function sorteador(semente) {
  let s = semente >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

/* ─── Dados derivados ─────────────────────────────────────────────────────── */

const sorte = sorteador(7)
/** Cada estrela: de onde vem na entrada, atraso, ritmo e fase do pisca. */
const VIDA = Array.from({ length: N }, () => {
  const a = sorte() * Math.PI * 2
  const r = 0.6 + sorte() * 1.6
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.6, dz: (sorte() - 0.5) * 2, atraso: sorte() * 0.55, ritmo: 0.6 + sorte() * 1.8, fase: sorte() * Math.PI * 2 }
})
/** Pontas dos dedos que apontam para o arquivo: a estrela de cada mão mais perto do meio. */
const PONTAS = (() => {
  let esq = -1
  let dir = -1
  for (let i = 0; i < N; i++) {
    const x = ESTRELAS[i * 4]
    if (x < 0 && (esq < 0 || x > ESTRELAS[esq * 4])) esq = i
    if (x > 0 && (dir < 0 || x < ESTRELAS[dir * 4])) dir = i
  }
  return { esq, dir }
})()
/** O arquivo fica no meio do vão entre as pontas (o vão não é centrado na cena). */
const MEIO_X = (ESTRELAS[PONTAS.esq * 4] + ESTRELAS[PONTAS.dir * 4]) / 2
/** Poeira em volta: uma casca achatada, girando devagar e sozinha. */
const PO = Array.from({ length: POEIRA }, () => {
  const a = sorte() * Math.PI * 2
  const r = 0.35 + sorte() * 0.95
  return { a, r, y: (sorte() - 0.5) * 1.1, z: (sorte() - 0.5) * 0.8, b: 0.15 + sorte() * 0.5, ritmo: 0.5 + sorte(), fase: sorte() * 6.3 }
})
const hash = (n) => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  x ^= x >>> 13
  x = Math.imul(x, 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}

/* ─── O arquivo 3D ────────────────────────────────────────────────────────── */

// Folha com o canto de cima à direita dobrado; espessura pequena.
const FL = { w: 0.16, h: 0.21, e: 0.022, dobra: 0.055 }
const ARQ = (() => {
  const { w, h, e, dobra } = FL
  const x0 = -w / 2
  const x1 = w / 2
  const y0 = -h / 2
  const y1 = h / 2
  const perfil = [
    [x0, y0],
    [x1 - dobra, y0],
    [x1, y0 + dobra],
    [x1, y1],
    [x0, y1],
  ]
  const v = [...perfil.map(([x, y]) => [x, y, e / 2]), ...perfil.map(([x, y]) => [x, y, -e / 2])]
  v.push([x1 - dobra, y0, e / 2], [x1 - dobra, y0 + dobra, e / 2 + 0.003], [x1, y0 + dobra, e / 2])
  const faces = [
    { idx: [0, 1, 2, 3, 4], tipo: 'frente' },
    { idx: [9, 8, 7, 6, 5], tipo: 'costas' },
    ...perfil.map((_, k) => ({ idx: [k, k + 5, ((k + 1) % 5) + 5, (k + 1) % 5], tipo: 'lado' })),
    { idx: [10, 11, 12], tipo: 'aba' },
  ]
  // cantos da frente para o mapa do ícone (o de cima à direita é o da folha inteira)
  const cantos = { tl: [x0, y0, e / 2 + 0.001], tr: [x1, y0, e / 2 + 0.001], bl: [x0, y1, e / 2 + 0.001] }
  return { v, faces, cantos }
})()

/** Ícones das categorias (os mesmos desenhos do site, em 24×24). */
const GLIFOS = {
  video: [{ d: 'M8.2 5.2c0-1.1 1.2-1.8 2.2-1.2l9 6.3c.9.6.9 2 0 2.6l-9 6.3c-1 .6-2.2-.1-2.2-1.2z' }],
  audio: [{ d: 'M19.5 3.6v11.7a3.3 3.3 0 1 1-2.2-3.1V7.7l-7.6 1.7v7.9a3.3 3.3 0 1 1-2.2-3.1V6.3c0-.8.5-1.4 1.3-1.6l9.4-2.1a1.1 1.1 0 0 1 1.3 1z' }],
  imagem: [
    { d: 'M5 3.5h14a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 18V6A2.5 2.5 0 0 1 5 3.5zm.4 2.6v11.8h13.2V6.1z', regra: 'evenodd' },
    { d: 'M5.4 17.9l4-5a1 1 0 0 1 1.6 0l2.3 2.9 1.3-1.5a1 1 0 0 1 1.5 0l2.5 3z' },
    { d: 'M16.9 9.3a1.7 1.7 0 1 1-3.4 0a1.7 1.7 0 1 1 3.4 0z' },
  ],
  pdf: [{ texto: 'PDF' }],
  documentos: [{ d: 'M6.6 6.8h10.8a1 1 0 0 1 0 2H6.6a1 1 0 0 1 0-2zM6.6 11h10.8a1 1 0 0 1 0 2H6.6a1 1 0 0 1 0-2zM6.6 15.2h6.6a1 1 0 0 1 0 2H6.6a1 1 0 0 1 0-2z' }],
  compactados: [
    { d: 'M12 2.6l8.4 4.3L12 11.3 3.6 6.9z', a: 0.78 },
    { d: 'M3.2 8.2l7.9 4.2v9.2l-7.4-3.9a1 1 0 0 1-.5-.9z' },
    { d: 'M20.8 8.2l-7.9 4.2v9.2l7.4-3.9a1 1 0 0 0 .5-.9z', a: 0.9 },
  ],
}

/* ─── Cores ───────────────────────────────────────────────────────────────── */

const rgb = (hex) => {
  const m = hex.replace('#', '')
  const n = m.length === 3 ? m.replace(/./g, '$&$&') : m
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0)
}
function lerCores(el) {
  const cs = getComputedStyle(el)
  const t = rgb(cs.getPropertyValue('--color-tinta').trim() || '#f4f5f6')
  const f = rgb(cs.getPropertyValue('--color-fundo').trim() || '#0b0b0d')
  return { t, f, escuro: t[0] + t[1] + t[2] > f[0] + f[1] + f[2] }
}
const mistura = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k))
const css = (c, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`
const GRAFITE = [24, 26, 31]
const PRATA = [236, 238, 242]

/** Sprite do brilho de uma estrela (um drawImage por estrela). */
function criarSprite(cor, escuro) {
  const s = 64
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  r.addColorStop(0, css(cor, 1))
  r.addColorStop(0.12, css(cor, 0.95))
  r.addColorStop(0.3, css(cor, escuro ? 0.28 : 0.18))
  r.addColorStop(1, css(cor, 0))
  g.fillStyle = r
  g.fillRect(0, 0, s, s)
  return c
}

/* ─── Movimento das mãos ──────────────────────────────────────────────────── */

/**
 * As mãos vivas, como um corpo só: cada uma gira um pouco em torno do pulso,
 * chega mais perto e mais longe do arquivo e sobe e desce de leve; por cima,
 * um dobrar pequeno das pontas e uma onda leve pelos dedos.
 */
function moverMao(x, y, z, t, out) {
  const lado = x < 0 ? -1 : 1
  const w = clamp01((1.02 - Math.abs(x)) / 0.85) // 0 no pulso, 1 perto da ponta
  const fase = lado < 0 ? 0 : 1.9
  const ang = (0.022 * Math.sin(t * 0.5 + fase) + 0.008 * w * Math.sin(t * 0.8 + fase)) * lado
  const px = lado * 1.02
  const py = 0.02
  const dx = x - px
  const dy = y - py
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  out[0] = px + dx * c - dy * s - lado * 0.012 * (1 + Math.sin(t * 0.62 + fase))
  out[1] = py + dx * s + dy * c + 0.012 * Math.sin(t * 0.9 + fase)
  out[2] = z + 0.018 * Math.sin(t * 1.3 - Math.abs(x) * 4 + fase) * w
}

/* ─── Desenho ─────────────────────────────────────────────────────────────── */

function criarCena(canvas) {
  const ctx = canvas.getContext('2d')
  let cores = lerCores(canvas)
  let sprite = criarSprite(cores.t, cores.escuro)
  const spritesTipo = {}
  const spriteDoTipo = (tipo) => (spritesTipo[tipo] ??= criarSprite(rgb(CORES_3D[tipo][0]), true))
  const caminhosGlifo = {}
  const glifo = (tipo) => (caminhosGlifo[tipo] ??= GLIFOS[tipo].map((g) => ({ ...g, caminho: g.d ? new Path2D(g.d) : null })))
  let W = 1
  let H = 1
  let dpr = 1
  const P = new Float32Array(N * 3) // projeção: x, y, escala
  const A = new Float32Array(N) // opacidade da entrada
  const base = new Float32Array(3)
  const tmp = new Float32Array(3)

  // estado das interações
  const mouse = { x: 0, y: 0, dentro: false, ativo: 0, nx: 0, ny: 0 }
  let tipo = 0
  let clique = null // { t0, de, para }
  let ajuste = 1 // encolhimento do arquivo para não encostar nos dedos
  let caixaArq = null // onde o arquivo ficou na tela (x mínimo e máximo)
  const faiscas = [] // partículas do clique

  function medir() {
    const r = canvas.getBoundingClientRect()
    W = Math.max(1, r.width)
    H = Math.max(1, r.height)
    dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (W * H)))
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
  }
  function tema() {
    cores = lerCores(canvas)
    sprite = criarSprite(cores.t, cores.escuro)
  }

  /** Gira (yaw em y, pitch em x) e projeta em out[o..o+2] = x, y, escala; devolve o z final. */
  function projetar(x, y, z, yaw, pitch, out, o = 0) {
    const cy = Math.cos(yaw)
    const sy = Math.sin(yaw)
    const cp = Math.cos(pitch)
    const sp = Math.sin(pitch)
    const x1 = x * cy + z * sy
    const z1 = -x * sy + z * cy
    const y2 = y * cp - z1 * sp
    const z2 = y * sp + z1 * cp
    const k = CAMERA / (CAMERA - z2)
    const s = W * OCUPA
    out[o] = W / 2 + x1 * s * k
    out[o + 1] = H * 0.5 + y2 * s * k
    out[o + 2] = k
    return z2
  }

  function desenhar(t, { arrastando = false, dt = 1 / 60 } = {}) {
    const { t: tinta, escuro } = cores
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const kE = clamp01(t / ENTRADA_S)
    const kLinhas = clamp01((kE - 0.45) / 0.5)
    const kArq = saida(clamp01((kE - 0.7) / 0.3))
    const clarao = pico(kE, 0.9, 0.12) * 0.6
    const tamanho = Math.min(1.15, Math.max(0.55, Math.sqrt(W / 640)))
    const somar = escuro ? 'lighter' : 'source-over'
    const brilhoGeral = arrastando ? 1.35 : 1

    // hover: a cena inclina seguindo o mouse (entra e sai suave)
    const ease = 1 - Math.exp(-dt * 6)
    mouse.ativo += ((mouse.dentro ? 1 : 0) - mouse.ativo) * ease
    mouse.nx += ((mouse.dentro ? (mouse.x / W) * 2 - 1 : 0) - mouse.nx) * ease
    mouse.ny += ((mouse.dentro ? (mouse.y / H) * 2 - 1 : 0) - mouse.ny) * ease
    const yaw = Math.sin(t * 0.21) * BALANCO.yaw * (1 - mouse.ativo * 0.6) + mouse.nx * INCLINA.yaw * mouse.ativo
    const pitch = Math.sin(t * 0.17 + 1.2) * BALANCO.pitch * (1 - mouse.ativo * 0.6) - mouse.ny * INCLINA.pitch * mouse.ativo

    // poeira
    ctx.globalCompositeOperation = somar
    for (const p of PO) {
      const a = p.a + t * 0.03
      projetar(Math.cos(a) * p.r * 1.25, p.y, Math.sin(a) * p.r * 0.6 + p.z, yaw * 0.5, pitch * 0.5, tmp)
      const pis = 0.6 + 0.4 * Math.sin(t * p.ritmo + p.fase)
      ctx.globalAlpha = p.b * pis * clamp01(t / 1.2) * (escuro ? 0.6 : 0.45)
      const r = 1.6 * tmp[2] * tamanho
      ctx.drawImage(sprite, tmp[0] - r * 3, tmp[1] - r * 3, r * 6, r * 6)
    }

    // estrelas: entrada (chegam espalhadas e se juntam), mãos vivas, projeção
    for (let i = 0; i < N; i++) {
      const v = VIDA[i]
      const e = saida(clamp01((kE - v.atraso * 0.6) / 0.55))
      A[i] = clamp01((kE - v.atraso * 0.6) / 0.35)
      moverMao(ESTRELAS[i * 4] + v.dx * (1 - e), ESTRELAS[i * 4 + 1] + v.dy * (1 - e), ESTRELAS[i * 4 + 2] + v.dz * (1 - e), t, base)
      projetar(base[0], base[1], base[2], yaw, pitch, P, i * 3)
    }
    // as pontas de fora (pulsos) somem no escuro, como se a mão nascesse das estrelas
    const borda = (i) => 1 - suave(clamp01((Math.abs(ESTRELAS[i * 4]) - 0.74) / 0.28))

    // linhas, em faixas de opacidade (um stroke por faixa)
    if (kLinhas > 0) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineWidth = Math.max(1, tamanho)
      ctx.strokeStyle = css(tinta, 1)
      const FAIXAS = 14
      const caminhos = Array.from({ length: FAIXAS }, () => new Path2D())
      for (let l = 0; l < NL; l++) {
        const a = LIGACOES[l * 2]
        const b = LIGACOES[l * 2 + 1]
        const prof = (P[a * 3 + 2] + P[b * 3 + 2]) / 2 // mais perto = mais forte
        const al = (clamp01((prof - 0.94) / 0.12) * 0.4 + 0.6) * Math.min(borda(a), borda(b)) * Math.min(A[a], A[b])
        const f = Math.min(FAIXAS - 1, Math.round(al * (FAIXAS - 1)))
        if (f <= 0) continue
        caminhos[f].moveTo(P[a * 3], P[a * 3 + 1])
        caminhos[f].lineTo(P[b * 3], P[b * 3 + 1])
      }
      caminhos.forEach((c, f) => {
        ctx.globalAlpha = (f / (FAIXAS - 1)) * (escuro ? 0.34 : 0.26) * kLinhas * brilhoGeral
        ctx.stroke(c)
      })
    }

    // estrelas
    ctx.globalCompositeOperation = somar
    for (let i = 0; i < N; i++) {
      const v = VIDA[i]
      const brilho = ESTRELAS[i * 4 + 3]
      const pis = 0.72 + 0.28 * Math.sin(t * v.ritmo + v.fase)
      const al = Math.min(1, brilho * pis * A[i] * borda(i) * brilhoGeral)
      if (al < 0.02) continue
      const r = (0.6 + 1.6 * brilho * brilho) * P[i * 3 + 2] * tamanho
      ctx.globalAlpha = al
      ctx.drawImage(sprite, P[i * 3] - r * 4, P[i * 3 + 1] - r * 4, r * 8, r * 8)
    }

    // pulsos de luz correndo pelas linhas (depois da entrada)
    if (kLinhas >= 1) {
      for (let k = 0; k < PULSOS; k++) {
        const fase = t * 0.55 + k / PULSOS
        const l = hash(k * 7919 + Math.floor(fase)) % NL
        const p = fase % 1
        const a = LIGACOES[l * 2]
        const b = LIGACOES[l * 2 + 1]
        const al = Math.sin(p * Math.PI) * Math.min(borda(a), borda(b)) * 0.95
        if (al < 0.03) continue
        const r = 1.5 * tamanho
        ctx.globalAlpha = al
        ctx.drawImage(sprite, P[a * 3] + (P[b * 3] - P[a * 3]) * p - r * 4, P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * p - r * 4, r * 8, r * 8)
      }
    }

    // o arquivo: posição na tela (para a faísca, o halo e as partículas)
    const sobe = Math.sin(t * 1.1) * 0.012
    projetar(MEIO_X, sobe, 0, yaw, pitch, tmp)
    const cx = tmp[0]
    const cy = tmp[1]

    // faísca: de cada ponta de dedo até o arquivo
    if (kArq > 0) {
      for (const [n, i] of [PONTAS.esq, PONTAS.dir].entries()) {
        const fase = (t * 0.55 + n * 0.5) % 1
        const px = P[i * 3] + (cx - P[i * 3]) * fase
        const py = P[i * 3 + 1] + (cy - P[i * 3 + 1]) * fase
        const al = Math.sin(fase * Math.PI) * 0.9 * kArq
        const r = 1.8 * tamanho
        ctx.globalCompositeOperation = somar
        ctx.globalAlpha = al
        ctx.drawImage(sprite, px - r * 4, py - r * 4, r * 8, r * 8)
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = al * 0.35
        ctx.strokeStyle = css(tinta, 1)
        ctx.lineWidth = 1
        ctx.beginPath()
        const f0 = Math.max(0, fase - 0.25)
        ctx.moveTo(P[i * 3] + (cx - P[i * 3]) * f0, P[i * 3 + 1] + (cy - P[i * 3 + 1]) * f0)
        ctx.lineTo(px, py)
        ctx.stroke()
      }
    }

    // clarão quando o arquivo aparece
    if (clarao > 0.01) {
      const rr = W * 0.2 * (0.6 + clarao)
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr)
      g.addColorStop(0, css(tinta, 0.5 * clarao))
      g.addColorStop(1, css(tinta, 0))
      ctx.globalCompositeOperation = somar
      ctx.globalAlpha = 1
      ctx.fillStyle = g
      ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2)
    }

    if (kArq > 0) desenharArquivo(t, kArq, yaw, pitch, sobe, cx, cy, tamanho, dt, arrastando)

    // partículas do clique
    ctx.globalCompositeOperation = somar
    for (let k = faiscas.length - 1; k >= 0; k--) {
      const f = faiscas[k]
      f.vida -= dt
      if (f.vida <= 0) {
        faiscas.splice(k, 1)
        continue
      }
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vx *= 1 - dt * 2.2
      f.vy = f.vy * (1 - dt * 2.2) + 30 * dt
      const al = clamp01(f.vida / f.dura)
      const r = f.r * tamanho * (0.5 + al * 0.5)
      ctx.globalAlpha = al
      ctx.drawImage(f.sprite, cx + f.x - r * 4, cy + f.y - r * 4, r * 8, r * 8)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  function desenharArquivo(t, k, yaw, pitch, sobe, cx, cy, tamanho, dt, arrastando) {
    const { t: tinta, escuro } = cores
    // clique: uma volta inteira; o tipo troca quando a folha está de costas
    let volta = 0
    let atual = TIPOS[tipo]
    let pulo = 0
    if (clique) {
      const p = clamp01((t - clique.t0) / GIRO_CLIQUE)
      volta = vaiVolta(p) * Math.PI * 2
      atual = TIPOS[p < 0.5 ? clique.de : clique.para]
      pulo = Math.sin(p * Math.PI) * 0.12
      if (p >= 1) clique = null
    }
    const giro = Math.sin(t * 0.5) * 0.6 - 0.2 + volta
    const incl = Math.sin(t * 0.8) * 0.12
    const cor = atual ? CORES_3D[atual].map(rgb) : null
    const cg = Math.cos(giro)
    const sg = Math.sin(giro)
    const ci = Math.cos(incl)
    const si = Math.sin(incl)
    const montar = (esc) => {
      const local = (p) => {
        let x = p[0] * esc
        let y = p[1] * esc
        let z = p[2] * esc
        ;[x, y] = [x * ci - y * si, x * si + y * ci]
        ;[x, z] = [x * cg + z * sg, -x * sg + z * cg]
        return [x + MEIO_X, y + sobe, z]
      }
      const V = ARQ.v.map(local)
      const Q = V.map(([x, y, z]) => {
        const o = new Float32Array(3)
        const zf = projetar(x, y, z, yaw, pitch, o)
        return { x: o[0], y: o[1], z: zf }
      })
      return { local, V, Q }
    }
    // o tamanho que ele quer ter…
    const esc = (0.55 + 0.45 * k) * (arrastando ? 1.1 : 1) * (1 + pulo)
    let m = montar(esc)
    // …e o que cabe no vão entre as pontas dos dedos, com folga (medido na tela)
    let minX = Infinity
    let maxX = -Infinity
    for (const q of m.Q) {
      minX = Math.min(minX, q.x)
      maxX = Math.max(maxX, q.x)
    }
    const folga = FOLGA_PX * tamanho
    const cabe = Math.min(1, (cx - P[PONTAS.esq * 3] - folga) / Math.max(1, cx - minX), (P[PONTAS.dir * 3] - folga - cx) / Math.max(1, maxX - cx))
    ajuste = cabe < ajuste ? cabe : ajuste + (cabe - ajuste) * (1 - Math.exp(-dt * 2))
    if (ajuste < 0.999) m = montar(esc * Math.max(0.2, ajuste))
    const { local, V, Q } = m
    caixaArq = { min: Infinity, max: -Infinity }
    for (const q of Q) {
      caixaArq.min = Math.min(caixaArq.min, q.x)
      caixaArq.max = Math.max(caixaArq.max, q.x)
    }

    // halo atrás (com a cor do tipo, se tiver)
    const rr = W * OCUPA * 0.3
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr)
    const corHalo = cor ? cor[0] : tinta
    halo.addColorStop(0, css(corHalo, (escuro ? 0.16 : 0.1) * k * (arrastando ? 1.8 : 1)))
    halo.addColorStop(1, css(corHalo, 0))
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = halo
    ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2)

    const L = [-0.45, -0.7, 0.55]
    const nl = Math.hypot(...L)
    const faces = []
    for (const f of ARQ.faces) {
      const pts = f.idx.map((i) => Q[i])
      let area = 0
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]
        const b = pts[(i + 1) % pts.length]
        area += a.x * b.y - b.x * a.y
      }
      if (area <= 0) continue
      const [a, b, c] = f.idx.map((i) => V[i])
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      const nn = Math.hypot(...n) || 1
      const luz = Math.abs((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / (nn * nl))
      const base = f.tipo === 'lado' ? 0.22 : f.tipo === 'aba' ? 0.5 : f.tipo === 'frente' ? 0.62 : 0.4
      const v = clamp01(base + luz * 0.55)
      let fill
      if (cor) {
        // com tipo: a cor da categoria (a frente ganha o degradê dos selos do site)
        fill = f.tipo === 'frente' ? null : css(mistura(mistura(cor[1], [0, 0, 0], 0.35), cor[0], v * 0.8))
      } else fill = css(mistura(GRAFITE, PRATA, v))
      faces.push({ pts, fill, v, z: pts.reduce((s2, p) => s2 + p.z, 0) / pts.length + (f.tipo === 'aba' ? 0.01 : 0), tipo: f.tipo })
    }
    faces.sort((a, b) => a.z - b.z)
    const aresta = escuro ? [255, 255, 255] : tinta
    for (const f of faces) {
      ctx.beginPath()
      f.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      ctx.closePath()
      ctx.globalAlpha = k * 0.97
      if (f.fill) ctx.fillStyle = f.fill
      else {
        const a0 = f.pts[0]
        const a1 = f.pts[3]
        const g = ctx.createLinearGradient(a0.x, a0.y, a1.x, a1.y)
        g.addColorStop(0, css(mistura(cor[0], [255, 255, 255], 0.08 + f.v * 0.1)))
        g.addColorStop(0.85, css(cor[1]))
        ctx.fillStyle = g
      }
      ctx.fill()
      ctx.globalAlpha = k * (cor ? 0.45 : escuro ? 0.7 : 0.55)
      ctx.strokeStyle = css(cor ? [255, 255, 255] : aresta, 1)
      ctx.lineWidth = 1
      ctx.lineJoin = 'round'
      ctx.stroke()
      if (f.tipo === 'frente') desenharIcone(atual, local, yaw, pitch, k)
    }
  }

  /** O que vai na frente da folha: linhas de texto (genérico) ou o ícone do tipo. */
  function desenharIcone(atual, local, yaw, pitch, k) {
    const { w, h } = FL
    const pt = (p) => {
      const q = local(p)
      projetar(q[0], q[1], q[2], yaw, pitch, tmp)
      return [tmp[0], tmp[1]]
    }
    // a frente vira um plano: um mapa afim leva o quadrado 24×24 do ícone até ela
    const O = pt(ARQ.cantos.tl)
    const TR = pt(ARQ.cantos.tr)
    const BL = pt(ARQ.cantos.bl)
    const U = [TR[0] - O[0], TR[1] - O[1]]
    const V = [BL[0] - O[0], BL[1] - O[1]]
    const lado = w * (atual ? 0.66 : 0.72)
    const s = lado / 24
    const cu = 0.5
    const cv = atual ? 0.58 : 0.6
    const a = (U[0] * s) / w
    const b = (U[1] * s) / w
    const c = (V[0] * s) / h
    const d = (V[1] * s) / h
    const e = O[0] + U[0] * (cu - (12 * s) / w) + V[0] * (cv - (12 * s) / h)
    const f = O[1] + U[1] * (cu - (12 * s) / w) + V[1] * (cv - (12 * s) / h)
    ctx.save()
    ctx.setTransform(dpr * a, dpr * b, dpr * c, dpr * d, dpr * e, dpr * f)
    ctx.globalCompositeOperation = 'source-over'
    if (!atual) {
      // genérico: linhas de texto
      ctx.globalAlpha = k * 0.45
      ctx.strokeStyle = css(GRAFITE)
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (const [y, x1] of [
        [5, 19],
        [9.5, 19],
        [14, 19],
        [18.5, 13],
      ]) {
        ctx.moveTo(4.5, y)
        ctx.lineTo(x1, y)
      }
      ctx.stroke()
    } else {
      ctx.fillStyle = '#fff'
      ctx.shadowColor = 'rgb(0 0 0 / 0.25)'
      ctx.shadowBlur = 2 * dpr
      ctx.shadowOffsetY = 0.8 * dpr
      for (const g of glifo(atual)) {
        ctx.globalAlpha = k * (g.a ?? 1)
        if (g.texto) {
          ctx.font = "800 8.4px 'Plus Jakarta Sans Variable', system-ui, sans-serif"
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(g.texto, 12, 12.5)
        } else ctx.fill(g.caminho, g.regra ?? 'nonzero')
      }
    }
    ctx.restore()
  }

  /* interações */
  function mover(x, y) {
    mouse.x = x
    mouse.y = y
    mouse.dentro = true
  }
  function sair() {
    mouse.dentro = false
  }
  function clicar(t, parado) {
    const para = (tipo + 1) % TIPOS.length
    if (parado) {
      tipo = para
      return
    }
    if (clique) return
    clique = { t0: t, de: tipo, para }
    tipo = para
    // faíscas na cor do novo tipo
    const sp = TIPOS[para] ? spriteDoTipo(TIPOS[para]) : sprite
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + Math.random() * 0.3
      const v = (90 + Math.random() * 160) * Math.min(1.3, W / 640)
      faiscas.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.7 + Math.random() * 0.5, dura: 1.2, r: 1.2 + Math.random() * 1.4, sprite: sp })
    }
  }
  /** Para a sonda de testes: o vão, na tela, entre o arquivo e cada ponta de dedo. */
  function folgas() {
    if (!caixaArq) return null
    return { esq: caixaArq.min - P[PONTAS.esq * 3], dir: P[PONTAS.dir * 3] - caixaArq.max, ajuste }
  }

  return { medir, tema, desenhar, mover, sair, clicar, folgas }
}

/* ─── Componente ──────────────────────────────────────────────────────────── */

export function PalcoConstelacao({ className = '' }) {
  const caixa = useRef(null)
  const tela = useRef(null)
  const arrastando = useRef(false)
  const cenaRef = useRef(null)
  const [sobre, setSobre] = useState(false)
  const { navegar } = useRota()

  useEffect(() => {
    const canvas = tela.current
    if (!canvas?.getContext) return undefined
    const cena = criarCena(canvas)
    cena.medir()
    const parado = semMovimento()
    let quadro = 0
    let visivel = true
    let inicio = performance.now()
    let tPausa = 0
    let ultimo = performance.now()
    const tempo = (agora) => (parado ? ENTRADA_S + 4 : (agora - inicio) / 1000)

    const pintar = (agora) => {
      const dt = Math.min(0.1, (agora - ultimo) / 1000)
      ultimo = agora
      cena.desenhar(tempo(agora), { arrastando: arrastando.current, dt: parado ? 1 : dt })
      if (!parado && visivel) quadro = requestAnimationFrame(pintar)
    }
    const redesenhar = () => {
      if (parado || !visivel) pintar(performance.now())
    }
    cenaRef.current = {
      mover: (x, y) => cena.mover(x, y),
      sair: () => cena.sair(),
      clicar: () => {
        cena.clicar(tempo(performance.now()), parado)
        redesenhar()
      },
    }
    canvas.folgas = cena.folgas

    const ro = new ResizeObserver(() => {
      cena.medir()
      redesenhar()
    })
    ro.observe(canvas)
    const mo = new MutationObserver(() => {
      cena.tema()
      redesenhar()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    const io = new IntersectionObserver(([e]) => {
      if (parado) return
      if (e.isIntersecting && !visivel) {
        inicio += performance.now() - tPausa // continua de onde parou
        visivel = true
        ultimo = performance.now()
        quadro = requestAnimationFrame(pintar)
      } else if (!e.isIntersecting && visivel) {
        visivel = false
        tPausa = performance.now()
        cancelAnimationFrame(quadro)
      }
    })
    io.observe(caixa.current)
    quadro = requestAnimationFrame(pintar)
    return () => {
      cancelAnimationFrame(quadro)
      ro.disconnect()
      mo.disconnect()
      io.disconnect()
      cenaRef.current = null
    }
  }, [])

  const marcar = (v) => {
    arrastando.current = v
    setSobre(v)
  }
  const ponto = (e) => {
    const r = tela.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  return (
    <div
      ref={caixa}
      className={`relative cursor-pointer select-none ${className}`}
      onPointerMove={(e) => e.pointerType === 'mouse' && cenaRef.current?.mover(...ponto(e))}
      onPointerLeave={() => cenaRef.current?.sair()}
      onClick={() => cenaRef.current?.clicar()}
      onDragOver={(e) => {
        if (![...(e.dataTransfer?.types ?? [])].includes('Files')) return
        e.preventDefault()
        if (!arrastando.current) marcar(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && marcar(false)}
      onDrop={(e) => {
        e.preventDefault()
        marcar(false)
        const lista = e.dataTransfer?.files
        if (!lista?.length) return
        entregar('converter', [...lista])
        navegar(CAMINHO_CONVERSOR)
      }}
    >
      <canvas ref={tela} aria-hidden="true" className={`absolute inset-0 size-full transition-transform duration-500 ease-[var(--ease-suave)] ${sobre ? 'scale-[1.02]' : ''}`} />
    </div>
  )
}
