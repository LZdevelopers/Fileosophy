/**
 * Transições entre clipes, desenhadas quadro a quadro no canvas (a prévia e
 * a exportação usam esta mesma função: o que se vê é o que sai).
 *
 * desenharTransicao(ctx, A, B, q, tr, W, H): A = quadro do clipe que sai,
 * B = do que entra (os dois já prontos, W×H), q = progresso 0 → 1,
 * tr = { tipo, intensidade (0.2–1.5, padrão 1), direcao }.
 */
import { m, mc } from '../../../i18n/index.js'
import { canal, desfocar, ondular, separarRgb } from './efeitos'

export const GRUPOS_TRANSICAO = [
  { id: 'basicas', rotulo: m('Básicas'), icone: 'transicao' },
  { id: 'movimento', rotulo: m('Movimento'), icone: 'arrastar' },
  { id: 'criativas', rotulo: m('Criativas'), icone: 'magica' },
  { id: 'cinema', rotulo: m('Cinema'), icone: 'filme' },
]
export const DIRECOES = [
  ['esquerda', m('← Esquerda')],
  ['direita', m('→ Direita')],
  ['cima', m('↑ Cima')],
  ['baixo', m('↓ Baixo')],
]

/** direcional: tem direção (esquerda/direita/cima/baixo). */
export const TRANSICOES = [
  { id: 'crossfade', rotulo: m('Crossfade'), grupo: 'basicas', dica: m('Um clipe se mistura no outro') },
  { id: 'dissolver', rotulo: m('Dissolver'), grupo: 'basicas', dica: m('O próximo aparece em grãos') },
  { id: 'preto', rotulo: m('Fade pelo preto'), grupo: 'basicas', dica: m('Escurece e clareia (dip to black)') },
  { id: 'branco', rotulo: m('Fade pelo branco'), grupo: 'basicas', dica: m('Clareia e volta (dip to white)') },
  { id: 'deslizar', rotulo: m('Deslizar'), grupo: 'movimento', direcional: true, dica: m('O próximo entra por cima (slide)') },
  { id: 'empurrar', rotulo: m('Empurrar'), grupo: 'movimento', direcional: true, dica: m('O próximo empurra o anterior (push)') },
  { id: 'puxar', rotulo: m('Puxar'), grupo: 'movimento', direcional: true, dica: m('O anterior sai e revela o próximo (pull)') },
  { id: 'zoom-in', rotulo: m('Zoom in'), grupo: 'movimento', dica: m('Avança para dentro da imagem') },
  { id: 'zoom-out', rotulo: m('Zoom out'), grupo: 'movimento', dica: m('Afasta e revela o próximo') },
  { id: 'girar', rotulo: m('Girar'), grupo: 'movimento', dica: m('Gira para fora e o próximo gira para dentro') },
  { id: 'spin', rotulo: m('Spin'), grupo: 'movimento', dica: m('Giro rápido com desfoque') },
  { id: 'glitch', rotulo: m('Glitch'), grupo: 'criativas', dica: m('Falha digital na troca') },
  { id: 'desfoque', rotulo: m('Desfoque'), grupo: 'criativas', dica: m('Desfoca e foca no próximo') },
  { id: 'pixelar', rotulo: m('Pixelar'), grupo: 'criativas', dica: m('Vira blocos e volta') },
  { id: 'wipe', rotulo: m('Wipe'), grupo: 'criativas', direcional: true, dica: m('Uma cortina passa revelando o próximo') },
  { id: 'circulo', rotulo: m('Círculo'), grupo: 'criativas', dica: m('Abre um círculo do centro') },
  { id: 'iris', rotulo: m('Íris'), grupo: 'criativas', dica: m('Fecha num círculo e abre no próximo') },
  { id: 'flash', rotulo: mc('transição', 'Flash'), grupo: 'criativas', dica: m('Clarão branco na troca') },
  { id: 'luz', rotulo: m('Vazamento de luz'), grupo: 'criativas', dica: m('Luz quente atravessa a tela') },
  { id: 'queimar', rotulo: m('Filme queimando'), grupo: 'criativas', dica: m('Manchas de película queimada') },
  { id: 'rgb', rotulo: m('Separação RGB'), grupo: 'criativas', dica: m('As cores se separam na troca') },
  { id: 'distorcer', rotulo: m('Distorção'), grupo: 'criativas', dica: m('A imagem ondula na troca') },
  { id: 'mosaico', rotulo: m('Mosaico'), grupo: 'criativas', dica: m('Peças viram uma a uma') },
  { id: 'zoom-cinema', rotulo: m('Zoom cinematográfico'), grupo: 'cinema', dica: m('Zoom rápido com rastro radial') },
  { id: 'borrao', rotulo: m('Desfoque de movimento'), grupo: 'cinema', direcional: true, dica: m('Empurra com rastro de movimento') },
  { id: 'zoom-suave', rotulo: m('Zoom suave'), grupo: 'cinema', dica: m('Mistura com uma aproximação lenta') },
  { id: 'whip', rotulo: m('Whip pan'), grupo: 'cinema', direcional: true, dica: m('Chicote: câmera vira rápido para o lado') },
  { id: 'tremor', rotulo: m('Tremor de câmera'), grupo: 'cinema', dica: m('A câmera treme na troca') },
  { id: 'lente', rotulo: m('Desfoque de lente'), grupo: 'cinema', dica: m('Perde o foco com brilho e foca no próximo') },
]
export const transicaoInfo = (id) => TRANSICOES.find((t) => t.id === id)
export const PADRAO_TRANSICAO = { tipo: 'crossfade', dur: 0.8, intensidade: 1, direcao: 'esquerda' }

/* ─── Peças ─────────────────────────────────────────────────────────────── */

const VETOR = { esquerda: [-1, 0], direita: [1, 0], cima: [0, -1], baixo: [0, 1] }
const limitar01 = (x) => Math.min(1, Math.max(0, x))
const suavizar = (x) => x * x * (3 - 2 * x)
const cubica = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
/** Pico no meio da transição: 0 → 1 → 0. */
const pico = (q) => 1 - Math.abs(2 * q - 1)
const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))

function aleatorio(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Desenha `img` escalado em volta do centro, girado, com alfa. */
function desenharEm(ctx, img, W, H, { s = 1, dx = 0, dy = 0, giro = 0, alfa = 1 } = {}) {
  if (alfa <= 0.001) return
  ctx.save()
  ctx.globalAlpha = alfa
  ctx.translate(W / 2 + dx, H / 2 + dy)
  if (giro) ctx.rotate((giro * Math.PI) / 180)
  if (s !== 1) ctx.scale(s, s)
  ctx.drawImage(img, -W / 2, -H / 2, W, H)
  ctx.restore()
}

/** Mistura simples: A, e B por cima com alfa q. */
function mistura(W, H, A, B, q) {
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  ctx.drawImage(A, 0, 0, W, H)
  ctx.globalAlpha = q
  ctx.drawImage(B, 0, 0, W, H)
  return c
}

/** Rastro na direção (dx, dy) px: várias cópias com alfa baixo (desfoque de movimento barato). */
function rastroLinear(img, W, H, dx, dy, n = 8) {
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0, W, H)
  if (Math.hypot(dx, dy) < 1) return c
  for (let i = 1; i <= n; i += 1) {
    const f = i / n - 0.5
    ctx.globalAlpha = 1 / (i + 1)
    ctx.drawImage(img, dx * f, dy * f, W, H)
  }
  return c
}

/** Rastro radial (zoom blur): cópias cada vez maiores. */
function rastroRadial(img, W, H, forca, n = 7) {
  const c = novo(W, H)
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0, W, H)
  if (forca < 0.002) return c
  for (let i = 1; i <= n; i += 1) {
    const s = 1 + forca * (i / n)
    ctx.globalAlpha = 0.9 / (i + 1)
    ctx.drawImage(img, (W - W * s) / 2, (H - H * s) / 2, W * s, H * s)
  }
  return c
}

/** Máscara: B só onde o caminho (ou o gradiente) deixa, por cima de A. */
function revelar(ctx, A, B, W, H, mascarar) {
  ctx.drawImage(A, 0, 0, W, H)
  const c = novo(W, H)
  const cctx = c.getContext('2d')
  mascarar(cctx)
  cctx.globalCompositeOperation = 'source-in'
  cctx.drawImage(B, 0, 0, W, H)
  ctx.drawImage(c, 0, 0)
}

/** Ruído de baixa resolução (dissolver), guardado por tamanho. */
const ruidos = new Map()
function ruidoDe(w, h) {
  const chave = `${w}x${h}`
  let r = ruidos.get(chave)
  if (!r) {
    const rnd = aleatorio(17)
    r = new Float32Array(w * h)
    for (let i = 0; i < r.length; i += 1) r[i] = rnd()
    if (ruidos.size > 6) ruidos.clear()
    ruidos.set(chave, r)
  }
  return r
}

/* ─── A transição ───────────────────────────────────────────────────────── */

export function desenharTransicao(ctx, A, B, q0, tr, W, H) {
  const q = limitar01(q0)
  const k = Math.min(1.5, Math.max(0.2, tr?.intensidade ?? 1))
  const [vx, vy] = VETOR[tr?.direcao] ?? VETOR.esquerda
  const L = Math.max(W, H)
  const e = suavizar(q)
  switch (tr?.tipo) {
    case 'dissolver': {
      // Grãos: cada ponto troca de A para B num instante (com borda suave).
      ctx.drawImage(A, 0, 0, W, H)
      const w = Math.max(2, Math.round(W / 2))
      const h = Math.max(2, Math.round(H / 2))
      const r = ruidoDe(w, h)
      const m = novo(w, h)
      const mctx = m.getContext('2d')
      const img = mctx.createImageData(w, h)
      const d = img.data
      const borda = 0.12 / k
      const lim = q * (1 + borda)
      for (let i = 0; i < r.length; i += 1) d[i * 4 + 3] = limitar01((lim - r[i]) / borda) * 255
      mctx.putImageData(img, 0, 0)
      const c = novo(W, H)
      const cctx = c.getContext('2d')
      cctx.imageSmoothingEnabled = false
      cctx.drawImage(m, 0, 0, W, H)
      cctx.globalCompositeOperation = 'source-in'
      cctx.drawImage(B, 0, 0, W, H)
      ctx.drawImage(c, 0, 0)
      return
    }
    case 'preto':
    case 'branco': {
      const cor = tr.tipo === 'preto' ? '0,0,0' : '255,255,255'
      ctx.drawImage(q < 0.5 ? A : B, 0, 0, W, H)
      ctx.fillStyle = `rgba(${cor},${Math.min(1, pico(q) * Math.min(1, k))})`
      ctx.fillRect(0, 0, W, H)
      return
    }
    case 'deslizar': {
      const t = cubica(q)
      ctx.drawImage(A, 0, 0, W, H)
      desenharEm(ctx, B, W, H, { dx: -vx * (1 - t) * W, dy: -vy * (1 - t) * H })
      return
    }
    case 'empurrar': {
      const t = cubica(q)
      desenharEm(ctx, A, W, H, { dx: vx * t * W, dy: vy * t * H })
      desenharEm(ctx, B, W, H, { dx: -vx * (1 - t) * W, dy: -vy * (1 - t) * H })
      return
    }
    case 'puxar': {
      const t = cubica(q)
      ctx.drawImage(B, 0, 0, W, H)
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.45)'
      ctx.shadowBlur = L * 0.03
      desenharEm(ctx, A, W, H, { dx: vx * t * W, dy: vy * t * H })
      ctx.restore()
      return
    }
    case 'zoom-in': {
      desenharEm(ctx, B, W, H, { s: 1 + 0.25 * (1 - e) * k })
      desenharEm(ctx, A, W, H, { s: 1 + 1.6 * e * k, alfa: 1 - e })
      return
    }
    case 'zoom-out': {
      desenharEm(ctx, B, W, H, { s: 1 + 0.6 * (1 - e) * k })
      desenharEm(ctx, A, W, H, { s: Math.max(0.05, 1 - 0.6 * e * k), alfa: 1 - e })
      return
    }
    case 'girar': {
      if (q < 0.5) {
        const t = suavizar(q * 2)
        desenharEm(ctx, A, W, H, { giro: 90 * t * k, s: 1 - 0.45 * t, alfa: 1 - t * 0.6 })
      } else {
        const t = suavizar((1 - q) * 2)
        desenharEm(ctx, B, W, H, { giro: -90 * t * k, s: 1 - 0.45 * t, alfa: 1 - t * 0.6 })
      }
      return
    }
    case 'spin': {
      const t = cubica(q)
      const giro = 360 * t * k
      const velocidade = pico(q)
      const img = q < 0.5 ? A : B
      const s = 1 + 0.35 * velocidade
      // Desfoque proporcional à velocidade do giro.
      const borrado = desfocar(img, L * 0.012 * velocidade * k)
      desenharEm(ctx, borrado, W, H, { giro, s })
      return
    }
    case 'glitch': {
      const g = pico(q) * k
      const base = q < 0.5 ? A : B
      const c = novo(W, H)
      const cctx = c.getContext('2d')
      cctx.drawImage(base, 0, 0, W, H)
      if (g > 0.05) {
        const rnd = aleatorio(31 + Math.floor(q * 24))
        const outro = q < 0.5 ? B : A
        for (let i = 0; i < 14; i += 1) {
          const y = rnd() * H
          const h = (0.01 + rnd() * 0.07) * H
          const dx = (rnd() - 0.5) * W * 0.25 * g
          cctx.drawImage(rnd() < 0.3 * g ? outro : base, 0, y, W, h, dx, y, W, h)
        }
      }
      const o = L * 0.02 * g
      ctx.drawImage(g > 0.05 ? separarRgb(c, -o, 0, o, 0) : c, 0, 0)
      return
    }
    case 'desfoque': {
      const r = L * 0.03 * pico(q) * k
      const t = limitar01((q - 0.35) / 0.3)
      ctx.drawImage(desfocar(mistura(W, H, A, B, t), r), 0, 0)
      return
    }
    case 'pixelar': {
      const p = pico(q)
      const bloco = Math.max(1, (L / 18) * p * p * k)
      const t = limitar01((q - 0.4) / 0.2)
      const base = mistura(W, H, A, B, t)
      if (bloco < 1.5) {
        ctx.drawImage(base, 0, 0)
        return
      }
      const w = Math.max(1, Math.round(W / bloco))
      const h = Math.max(1, Math.round(H / bloco))
      const m = novo(w, h)
      m.getContext('2d').drawImage(base, 0, 0, w, h)
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(m, 0, 0, W, H)
      ctx.restore()
      return
    }
    case 'wipe': {
      const suave = 0.12 * k
      revelar(ctx, A, B, W, H, (m) => {
        // Gradiente na direção do movimento: a borda anda de um lado ao outro.
        const [x0, y0, x1, y1] = vx < 0 ? [W, 0, 0, 0] : vx > 0 ? [0, 0, W, 0] : vy < 0 ? [0, H, 0, 0] : [0, 0, 0, H]
        const g = m.createLinearGradient(x0, y0, x1, y1)
        const pos = q * (1 + suave)
        g.addColorStop(0, '#fff')
        g.addColorStop(limitar01(pos - suave), '#fff')
        g.addColorStop(Math.max(limitar01(pos - suave) + 1e-4, limitar01(pos)), 'rgba(255,255,255,0)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        m.fillStyle = g
        m.fillRect(0, 0, W, H)
      })
      return
    }
    case 'circulo': {
      const R = Math.hypot(W, H) / 2
      const r = R * cubica(q) * 1.02
      const borda = L * 0.03 * k
      revelar(ctx, A, B, W, H, (m) => {
        const g = m.createRadialGradient(W / 2, H / 2, Math.max(0, r - borda), W / 2, H / 2, Math.max(1, r))
        g.addColorStop(0, '#fff')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        m.fillStyle = g
        m.fillRect(0, 0, W, H)
      })
      return
    }
    case 'iris': {
      const R = Math.hypot(W, H) / 2
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, W, H)
      const img = q < 0.5 ? A : B
      const t = q < 0.5 ? 1 - cubica(q * 2) : cubica((q - 0.5) * 2)
      const r = Math.max(0, R * t)
      if (r < 0.5) return
      ctx.save()
      ctx.beginPath()
      ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(img, 0, 0, W, H)
      ctx.restore()
      return
    }
    case 'flash': {
      ctx.drawImage(mistura(W, H, A, B, limitar01((q - 0.45) / 0.1)), 0, 0)
      const a = pico(q) ** 2.2 * Math.min(1, k)
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.fillStyle = `rgba(255,255,255,${a})`
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
      return
    }
    case 'luz': {
      ctx.drawImage(mistura(W, H, A, B, e), 0, 0)
      const a = Math.sin(Math.PI * q) * Math.min(1, 0.85 * k)
      const x = (-0.3 + 1.6 * q) * W
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const g = ctx.createRadialGradient(x, H * 0.4, 0, x, H * 0.4, L * 0.8)
      g.addColorStop(0, `rgba(255,236,190,${a})`)
      g.addColorStop(0.35, `rgba(255,140,60,${a * 0.8})`)
      g.addColorStop(1, 'rgba(255,60,90,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
      return
    }
    case 'queimar': {
      ctx.drawImage(mistura(W, H, A, B, limitar01((q - 0.4) / 0.25)), 0, 0)
      const a = pico(q) * Math.min(1, k)
      const rnd = aleatorio(53)
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < 5; i += 1) {
        const x = rnd() * W
        const y = rnd() * H
        const r = L * (0.15 + rnd() * 0.35) * (0.4 + 1.2 * q)
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, `rgba(255,255,230,${a})`)
        g.addColorStop(0.3, `rgba(255,170,40,${a * 0.9})`)
        g.addColorStop(0.7, `rgba(200,40,0,${a * 0.5})`)
        g.addColorStop(1, 'rgba(120,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
      }
      ctx.restore()
      return
    }
    case 'rgb': {
      // Cada canal troca de A para B num tempo diferente, deslocado.
      const o = L * 0.03 * pico(q) * k
      const c = novo(W, H)
      const cctx = c.getContext('2d')
      cctx.fillStyle = '#000'
      cctx.fillRect(0, 0, W, H)
      cctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 3; i += 1) {
        const t = limitar01((q - i * 0.15) / 0.7)
        const dx = (i - 1) * o
        if (t < 1) {
          cctx.globalAlpha = 1 - t
          cctx.drawImage(canal(A, i), dx, 0)
        }
        if (t > 0) {
          cctx.globalAlpha = t
          cctx.drawImage(canal(B, i), dx, 0)
        }
      }
      ctx.drawImage(c, 0, 0)
      return
    }
    case 'distorcer': {
      const base = mistura(W, H, A, B, e)
      ctx.drawImage(ondular(base, W * 0.06 * pico(q) * k, 3, q * 2), 0, 0)
      return
    }
    case 'mosaico': {
      const cols = 8
      const lado = W / cols
      const rows = Math.max(1, Math.round(H / lado))
      const alto = H / rows
      const rnd = aleatorio(71)
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, W, H)
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const inicio = rnd() * 0.65
          const p = limitar01((q - inicio) / 0.35)
          const img = p < 0.5 ? A : B
          const sx = Math.abs(Math.cos(Math.PI * p))
          const w = lado * sx
          if (w < 0.5) continue
          const px = x * lado + (lado - w) / 2
          ctx.drawImage(img, x * lado, y * alto, lado, alto, px, y * alto, w, alto)
        }
      }
      return
    }
    case 'zoom-cinema': {
      const p = pico(q)
      const img = q < 0.5 ? A : B
      const s = q < 0.5 ? 1 + 0.5 * k * suavizar(q * 2) : 1 + 0.5 * k * suavizar((1 - q) * 2)
      const borrado = rastroRadial(img, W, H, 0.25 * p * k)
      const t = limitar01((q - 0.45) / 0.1)
      desenharEm(ctx, borrado, W, H, { s })
      if (t > 0 && t < 1) desenharEm(ctx, rastroRadial(B, W, H, 0.25 * p * k), W, H, { s, alfa: t })
      return
    }
    case 'borrao':
    case 'whip': {
      const forte = tr.tipo === 'whip'
      const t = forte ? (q < 0.5 ? 0.5 * (2 * q) ** 3 : 1 - 0.5 * (2 - 2 * q) ** 3) : cubica(q)
      const vel = pico(q) ** (forte ? 1.5 : 1)
      const rx = vx * W * (forte ? 0.5 : 0.25) * vel * k
      const ry = vy * H * (forte ? 0.5 : 0.25) * vel * k
      desenharEm(ctx, rastroLinear(A, W, H, rx, ry), W, H, { dx: vx * t * W, dy: vy * t * H })
      desenharEm(ctx, rastroLinear(B, W, H, rx, ry), W, H, { dx: -vx * (1 - t) * W, dy: -vy * (1 - t) * H })
      return
    }
    case 'zoom-suave': {
      desenharEm(ctx, A, W, H, { s: 1 + 0.12 * e * k })
      desenharEm(ctx, B, W, H, { s: 1 + 0.12 * (1 - e) * k, alfa: e })
      return
    }
    case 'tremor': {
      const p = pico(q)
      const rnd = aleatorio(91 + Math.floor(q * 40))
      const a = L * 0.04 * p * k
      const dx = (rnd() - 0.5) * 2 * a
      const dy = (rnd() - 0.5) * 2 * a
      const img = mistura(W, H, A, B, limitar01((q - 0.45) / 0.1))
      const s = 1 + (2.2 * a) / Math.min(W, H)
      desenharEm(ctx, desfocar(img, L * 0.004 * p * k), W, H, { s, dx, dy, giro: (rnd() - 0.5) * 3 * p * k })
      return
    }
    case 'lente': {
      const p = pico(q)
      const img = mistura(W, H, A, B, limitar01((q - 0.42) / 0.16))
      const borrado = desfocar(img, L * 0.035 * p * k)
      ctx.drawImage(borrado, 0, 0)
      if (p > 0.05) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = 0.35 * p * Math.min(1, k)
        ctx.drawImage(desfocar(borrado, L * 0.02), 0, 0)
        ctx.restore()
      }
      return
    }
    case 'crossfade':
    default: {
      ctx.drawImage(A, 0, 0, W, H)
      ctx.globalAlpha = q
      ctx.drawImage(B, 0, 0, W, H)
      ctx.globalAlpha = 1
    }
  }
}

/* ─── Miniatura animada (painel) ────────────────────────────────────────── */

/** Dois quadros de exemplo (A laranja, B azul, com formas para o movimento aparecer). */
export function quadrosDeExemplo(W, H) {
  const fazer = (c1, c2, forma) => {
    const c = novo(W, H)
    const ctx = c.getContext('2d')
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, c1)
    g.addColorStop(1, c2)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    if (forma === 'a') ctx.arc(W * 0.32, H * 0.55, H * 0.22, 0, Math.PI * 2)
    else ctx.rect(W * 0.56, H * 0.3, H * 0.4, H * 0.4)
    ctx.fill()
    return c
  }
  return [fazer('#f97316', '#facc15', 'a'), fazer('#2563eb', '#22d3ee', 'b')]
}
