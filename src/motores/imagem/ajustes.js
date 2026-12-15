/**
 * Ajustes do editor de imagem — a MESMA função gera a prévia (reduzida) e o
 * arquivo final (tamanho real), então o que se vê é o que se baixa.
 *
 * Os de cor (brilho, contraste, saturação, matiz, P&B, sépia, inverter) e o
 * desfoque vêm do núcleo (matriz de cor + desfoque gaussiano). Aqui entram:
 *   exposicao    -100…100  (multiplica a luz: ±1 ponto de exposição)
 *   temperatura  -100…100  (mais frio ↔ mais quente)
 *   tonalidade   -100…100  (verde ↔ magenta)
 *   sombras      -100…100  (escurece ↔ clareia só as partes escuras)
 *   realces      -100…100  (escurece ↔ clareia só as partes claras)
 *   vibracao     -100…100  (saturação que poupa o que já é forte e a pele)
 *   clareza      -100…100  (contraste local, nos tons médios)
 *   desbotar     0…100     (preto lavado, aspecto de filme)
 *   nitidez      0…100     (máscara de nitidez, raio 1)
 *   vinheta      0…100     (escurece as bordas)
 *   tons divididos: sombrasMatiz/sombrasForca e realcesMatiz/realcesForca
 *                (cor nas sombras e nos realces, como no cinema)
 * Tudo que tem raio é proporcional ao tamanho da imagem.
 */
import { aplicarAjustes } from './nucleo'
import { m } from '../../i18n/index.js'

export const NEUTRO = {
  brilho: 100,
  contraste: 100,
  saturacao: 100,
  matiz: 0,
  cinza: 0,
  sepia: 0,
  inverter: false,
  desfoque: 0,
  exposicao: 0,
  temperatura: 0,
  tonalidade: 0,
  sombras: 0,
  realces: 0,
  vibracao: 0,
  clareza: 0,
  desbotar: 0,
  nitidez: 0,
  vinheta: 0,
  sombrasMatiz: 200,
  sombrasForca: 0,
  realcesMatiz: 35,
  realcesForca: 0,
}

const N = NEUTRO
/** Grupos dos filtros prontos (chips no painel). */
export const GRUPOS_FILTRO = [
  { id: 'classicos', nome: m('Clássicos') },
  { id: 'cinema', nome: m('Cinema') },
  { id: 'vintage', nome: m('Vintage') },
  { id: 'pb', nome: m('P&B') },
  { id: 'frios', nome: m('Frios') },
  { id: 'quentes', nome: m('Quentes') },
  { id: 'dramaticos', nome: m('Dramáticos') },
  { id: 'suaves', nome: m('Suaves') },
]

export const FILTROS = [
  { id: 'original', nome: m('Original'), grupo: 'classicos', ajustes: NEUTRO },
  // Clássicos
  { id: 'vivido', nome: m('Vívido'), grupo: 'classicos', ajustes: { ...N, saturacao: 125, vibracao: 25, contraste: 112, nitidez: 20 } },
  { id: 'nitido', nome: m('Nítido'), grupo: 'classicos', ajustes: { ...N, nitidez: 60, clareza: 20, contraste: 106 } },
  { id: 'luminoso', nome: m('Luminoso'), grupo: 'classicos', ajustes: { ...N, exposicao: 15, sombras: 25, vibracao: 20, realces: -10 } },
  { id: 'hdr', nome: m('HDR'), grupo: 'classicos', ajustes: { ...N, sombras: 45, realces: -45, clareza: 55, vibracao: 30, contraste: 108 } },
  { id: 'negativo', nome: m('Negativo'), grupo: 'classicos', ajustes: { ...N, inverter: true } },
  // Cinema
  { id: 'cinema', nome: m('Cinema'), grupo: 'cinema', ajustes: { ...N, temperatura: -18, contraste: 118, saturacao: 88, vinheta: 28 } },
  { id: 'teal-laranja', nome: m('Teal & Laranja'), grupo: 'cinema', ajustes: { ...N, contraste: 115, saturacao: 105, sombrasMatiz: 190, sombrasForca: 45, realcesMatiz: 30, realcesForca: 35, vinheta: 15 } },
  { id: 'blockbuster', nome: m('Blockbuster'), grupo: 'cinema', ajustes: { ...N, contraste: 128, sombras: -15, clareza: 25, saturacao: 92, sombrasMatiz: 195, sombrasForca: 35, realcesMatiz: 38, realcesForca: 25, vinheta: 30 } },
  { id: 'noite', nome: m('Noite azul'), grupo: 'cinema', ajustes: { ...N, temperatura: -45, exposicao: -15, saturacao: 85, sombrasMatiz: 215, sombrasForca: 35, contraste: 110 } },
  { id: 'matte', nome: m('Matte'), grupo: 'cinema', ajustes: { ...N, desbotar: 40, contraste: 92, saturacao: 90, sombrasMatiz: 200, sombrasForca: 15 } },
  { id: 'bleach', nome: m('Bleach bypass'), grupo: 'cinema', ajustes: { ...N, saturacao: 52, contraste: 138, clareza: 30, realces: -10 } },
  // Vintage e retrô
  { id: 'vintage', nome: m('Vintage'), grupo: 'vintage', ajustes: { ...N, sepia: 35, saturacao: 80, contraste: 90, brilho: 105, vinheta: 35 } },
  { id: 'sepia', nome: m('Sépia'), grupo: 'vintage', ajustes: { ...N, sepia: 80, contraste: 95 } },
  { id: 'filme70', nome: m('Filme anos 70'), grupo: 'vintage', ajustes: { ...N, desbotar: 30, temperatura: 25, saturacao: 85, realcesMatiz: 42, realcesForca: 40, vinheta: 20 } },
  { id: 'polaroid', nome: m('Polaroid'), grupo: 'vintage', ajustes: { ...N, desbotar: 25, temperatura: 15, tonalidade: 8, realcesMatiz: 50, realcesForca: 25, contraste: 94, vinheta: 18 } },
  { id: 'cross', nome: m('Cross process'), grupo: 'vintage', ajustes: { ...N, contraste: 120, saturacao: 118, sombrasMatiz: 225, sombrasForca: 45, realcesMatiz: 58, realcesForca: 40 } },
  { id: 'anos80', nome: m('Anos 80'), grupo: 'vintage', ajustes: { ...N, saturacao: 125, tonalidade: 15, desbotar: 15, contraste: 108, realcesMatiz: 320, realcesForca: 20 } },
  { id: 'desbotado', nome: m('Desbotado'), grupo: 'vintage', ajustes: { ...N, contraste: 80, brilho: 108, saturacao: 70, desbotar: 20 } },
  { id: 'lomo', nome: m('Lomo'), grupo: 'vintage', ajustes: { ...N, saturacao: 130, contraste: 125, vinheta: 60 } },
  // Preto e branco
  { id: 'pb', nome: m('P&B'), grupo: 'pb', ajustes: { ...N, cinza: 100, contraste: 110 } },
  { id: 'noir', nome: m('Noir'), grupo: 'pb', ajustes: { ...N, cinza: 100, contraste: 145, brilho: 96, vinheta: 40 } },
  { id: 'pb-suave', nome: m('P&B suave'), grupo: 'pb', ajustes: { ...N, cinza: 100, contraste: 88, desbotar: 22, sombras: 15 } },
  { id: 'pb-forte', nome: m('Alto contraste'), grupo: 'pb', ajustes: { ...N, cinza: 100, contraste: 160, clareza: 40 } },
  { id: 'selenio', nome: m('Selênio'), grupo: 'pb', ajustes: { ...N, cinza: 100, contraste: 115, sombrasMatiz: 265, sombrasForca: 30, realcesMatiz: 40, realcesForca: 12 } },
  { id: 'prata', nome: m('Prata'), grupo: 'pb', ajustes: { ...N, cinza: 100, realces: 20, clareza: 25, temperatura: -10 } },
  // Frios
  { id: 'frio', nome: m('Frio'), grupo: 'frios', ajustes: { ...N, temperatura: -40, saturacao: 92 } },
  { id: 'gelo', nome: m('Gelo'), grupo: 'frios', ajustes: { ...N, temperatura: -55, saturacao: 78, realces: 12, exposicao: 5 } },
  { id: 'oceano', nome: m('Oceano'), grupo: 'frios', ajustes: { ...N, temperatura: -22, sombrasMatiz: 195, sombrasForca: 35, vibracao: 20 } },
  { id: 'menta', nome: m('Menta'), grupo: 'frios', ajustes: { ...N, tonalidade: -18, temperatura: -10, desbotar: 12, saturacao: 92 } },
  // Quentes
  { id: 'quente', nome: m('Quente'), grupo: 'quentes', ajustes: { ...N, temperatura: 40, saturacao: 110 } },
  { id: 'dourado', nome: m('Dourado'), grupo: 'quentes', ajustes: { ...N, temperatura: 55, brilho: 104, saturacao: 115, vinheta: 15 } },
  { id: 'por-do-sol', nome: m('Pôr do sol'), grupo: 'quentes', ajustes: { ...N, temperatura: 45, tonalidade: 10, realcesMatiz: 25, realcesForca: 35, vibracao: 15 } },
  { id: 'outono', nome: m('Outono'), grupo: 'quentes', ajustes: { ...N, temperatura: 30, saturacao: 115, matiz: -6, contraste: 108 } },
  // Dramáticos
  { id: 'dramatico', nome: m('Dramático'), grupo: 'dramaticos', ajustes: { ...N, contraste: 140, saturacao: 85, brilho: 95, vinheta: 45 } },
  { id: 'tempestade', nome: m('Tempestade'), grupo: 'dramaticos', ajustes: { ...N, sombras: -30, clareza: 50, saturacao: 78, temperatura: -15, vinheta: 40, contraste: 112 } },
  { id: 'sombrio', nome: m('Sombrio'), grupo: 'dramaticos', ajustes: { ...N, exposicao: -20, contraste: 125, saturacao: 70, vinheta: 50, sombrasMatiz: 220, sombrasForca: 20 } },
  { id: 'epico', nome: m('Épico'), grupo: 'dramaticos', ajustes: { ...N, clareza: 45, vibracao: 30, contraste: 118, realces: -20, vinheta: 25 } },
  // Suaves
  { id: 'suave', nome: m('Suave'), grupo: 'suaves', ajustes: { ...N, saturacao: 75, contraste: 88, brilho: 106 } },
  { id: 'pastel', nome: m('Pastel'), grupo: 'suaves', ajustes: { ...N, saturacao: 62, brilho: 112, contraste: 86 } },
  { id: 'pele', nome: m('Pele suave'), grupo: 'suaves', ajustes: { ...N, clareza: -30, realces: 10, temperatura: 8, vibracao: 10 } },
  { id: 'sonho', nome: m('Sonho'), grupo: 'suaves', ajustes: { ...N, clareza: -40, exposicao: 10, desbotar: 18, saturacao: 90, realcesMatiz: 330, realcesForca: 12 } },
]

/** Filtro com intensidade 0–1 (mistura entre o neutro e o filtro). */
export function misturarFiltro(ajustes, k) {
  const r = {}
  for (const chave of Object.keys(NEUTRO)) {
    const a = NEUTRO[chave]
    const b = ajustes[chave] ?? a
    // A cor (matiz) dos tons não se mistura: só a força deles.
    if (chave === 'sombrasMatiz' || chave === 'realcesMatiz') r[chave] = b
    else r[chave] = typeof a === 'boolean' ? (k >= 0.5 ? b : a) : Math.round((a + (b - a) * k) * 10) / 10
  }
  return r
}

/** Neutro = não muda nada (a cor dos tons sem força não conta). */
export const ehNeutro = (a) =>
  Object.keys(NEUTRO).every((k) => k === 'sombrasMatiz' || k === 'realcesMatiz' || (a?.[k] ?? NEUTRO[k]) === NEUTRO[k])

/** Cor (r, g, b em −1…1 em volta do cinza) de um matiz, para os tons divididos. */
function corDoMatiz(h) {
  const f = (n) => {
    const k = (n + h / 30) % 12
    return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [f(0) * 2 - 1, f(8) * 2 - 1, f(4) * 2 - 1]
}

/** Luz desfocada (para a clareza), raio proporcional ao tamanho. */
function luzDesfocada(fonte, W, H) {
  const raio = Math.max(2, Math.round(Math.max(W, H) * 0.012))
  const c = new OffscreenCanvas(W, H)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.filter = `blur(${raio}px)`
  ctx.drawImage(fonte, -raio, -raio, W + raio * 2, H + raio * 2)
  ctx.drawImage(fonte, 0, 0)
  ctx.filter = 'none'
  const d = ctx.getImageData(0, 0, W, H).data
  const L = new Float32Array(W * H)
  for (let j = 0, i = 0; j < L.length; j += 1, i += 4) L[j] = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255
  return L
}

/** Aplica tudo e devolve um OffscreenCanvas (a fonte não é alterada). */
export function renderizarAjustes(fonte, a = NEUTRO) {
  const aj = { ...NEUTRO, ...a }
  // Exposição entra no brilho (multiplica a luz).
  const brilho = aj.brilho * 2 ** (aj.exposicao / 100)
  let atual = aplicarAjustes(fonte, { ...aj, brilho })
  const porPixel = aj.temperatura || aj.nitidez || aj.vinheta || aj.tonalidade || aj.sombras || aj.realces || aj.vibracao || aj.clareza || aj.desbotar || aj.sombrasForca || aj.realcesForca
  if (!porPixel) {
    if (atual !== fonte) return atual
    const c = new OffscreenCanvas(fonte.width, fonte.height)
    c.getContext('2d').drawImage(fonte, 0, 0)
    return c
  }
  if (!(atual instanceof OffscreenCanvas)) {
    const c = new OffscreenCanvas(fonte.width, fonte.height)
    c.getContext('2d').drawImage(atual, 0, 0)
    atual = c
  }
  const ctx = atual.getContext('2d', { willReadFrequently: true })
  const W = atual.width
  const H = atual.height
  const img = ctx.getImageData(0, 0, W, H)
  const d = img.data

  // Nitidez: original + k × (original − desfoque 3×3).
  if (aj.nitidez) {
    const k = (aj.nitidez / 100) * 1.6
    const orig = new Uint8ClampedArray(d)
    for (let y = 1; y < H - 1; y += 1) {
      for (let x = 1; x < W - 1; x += 1) {
        const i = (y * W + x) * 4
        for (let c = 0; c < 3; c += 1) {
          const media =
            (orig[i - 4 * W - 4 + c] + orig[i - 4 * W + c] + orig[i - 4 * W + 4 + c] + orig[i - 4 + c] + orig[i + c] + orig[i + 4 + c] + orig[i + 4 * W - 4 + c] + orig[i + 4 * W + c] + orig[i + 4 * W + 4 + c]) / 9
          d[i + c] = orig[i + c] + k * (orig[i + c] - media)
        }
      }
    }
  }

  const Lborrada = aj.clareza ? luzDesfocada(atual, W, H) : null
  const t = aj.temperatura * 0.3
  const tint = aj.tonalidade * 0.3
  const v = aj.vinheta / 100
  const sh = aj.sombras / 100
  const hi = aj.realces / 100
  const vib = aj.vibracao / 100
  const cla = aj.clareza / 100
  const fade = (aj.desbotar / 100) * 0.5
  const corS = corDoMatiz(aj.sombrasMatiz)
  const corR = corDoMatiz(aj.realcesMatiz)
  const fS = (aj.sombrasForca / 100) * 70
  const fR = (aj.realcesForca / 100) * 70
  const cx = W / 2
  const cy = H / 2
  const raio2 = cx * cx + cy * cy
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const j = y * W + x
      const i = j * 4
      let r = d[i]
      let g = d[i + 1]
      let b = d[i + 2]
      const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      // Sombras e realces: só nas partes escuras / claras
      if (sh || hi) {
        const s = (1 - L) * (1 - L)
        const h = L * L
        const delta = sh * s * 90 + hi * h * 90
        r += delta
        g += delta
        b += delta
      }
      // Clareza: contraste local, mais forte nos tons médios
      if (cla) {
        const meio = 1 - Math.abs(2 * L - 1)
        const delta = (L - Lborrada[j]) * cla * 255 * 1.4 * meio
        r += delta
        g += delta
        b += delta
      }
      // Vibração: satura mais o que está pouco saturado
      if (vib) {
        const mx = Math.max(r, g, b)
        const mn = Math.min(r, g, b)
        const sat = Math.min(1, Math.max(0, (mx - mn) / 255))
        const k = 1 + vib * (1 - sat) * 1.2
        const cinzaV = 0.299 * r + 0.587 * g + 0.114 * b
        r = cinzaV + (r - cinzaV) * k
        g = cinzaV + (g - cinzaV) * k
        b = cinzaV + (b - cinzaV) * k
      }
      // Tons divididos: uma cor nas sombras, outra nos realces
      if (fS || fR) {
        const ws = (1 - L) * (1 - L) * fS
        const wr = L * L * fR
        r += corS[0] * ws + corR[0] * wr
        g += corS[1] * ws + corR[1] * wr
        b += corS[2] * ws + corR[2] * wr
      }
      if (t) {
        r += t
        b -= t
      }
      if (tint) {
        r += tint * 0.5
        g -= tint
        b += tint * 0.5
      }
      // Desbotar: preto lavado e branco um pouco mais baixo
      if (fade) {
        r = r * (1 - fade * 0.8) + 255 * fade * 0.6
        g = g * (1 - fade * 0.8) + 255 * fade * 0.6
        b = b * (1 - fade * 0.8) + 255 * fade * 0.6
      }
      if (v) {
        const dx = x - cx
        const dy = y - cy
        const f = 1 - v * Math.min(1, ((dx * dx + dy * dy) / raio2) ** 1.4) * 0.85
        r *= f
        g *= f
        b *= f
      }
      d[i] = r
      d[i + 1] = g
      d[i + 2] = b
    }
  }
  ctx.putImageData(img, 0, 0)
  return atual
}
