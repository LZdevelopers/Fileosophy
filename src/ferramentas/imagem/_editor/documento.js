/**
 * Documento do editor de imagem: a imagem-base (com ajustes/filtros) e, por
 * cima, camadas — as mesmas do editor de vídeo (texto e imagem, ver
 * video/_camada.jsx) mais a camada de desenho (pincel). Posições e tamanhos
 * em frações do quadro (como no vídeo); o tamanho do texto, fração da altura.
 *
 * Aqui ficam: padrões, migração dos projetos antigos, a renderização final
 * (o que vai para o arquivo) e as operações de geometria (recortar, tamanho,
 * girar, espelhar, endireitar), que levam as camadas junto.
 */
import { NEUTRO, ehNeutro, renderizarAjustes } from '../../../motores/imagem/ajustes'
import { aplicarEfeitos, efeitosDe } from '../../../motores/imagem/efeitos'
import { desenharCensura } from './censura'
import { rgbDaChave, tirarCor } from '../../../motores/imagem/fundo'
import { FONTES, PADRAO_CAMADA, PADRAO_TEXTO, estiloTexto, medirTexto, textoParaCanvas } from '../../video/_projeto'
import { desenharForma } from './formas'
import { cantosPx, desenharDistorcido, expandirCantos } from './perspectiva'
import { m, t } from '../../../i18n/index.js'

let seq = 0
export const novaId = () => `c${Date.now().toString(36)}${(seq += 1)}`

/** Lado maior das camadas de desenho (px): acima disso a camada é guardada reduzida. */
export const LADO_DESENHO = 3000

export const MISTURAS = [
  { valor: 'normal', rotulo: m('Normal') },
  { valor: 'multiply', rotulo: m('Multiplicação') },
  { valor: 'screen', rotulo: m('Divisão (screen)') },
  { valor: 'overlay', rotulo: m('Sobreposição') },
  { valor: 'soft-light', rotulo: m('Luz suave') },
  { valor: 'hard-light', rotulo: m('Luz direta') },
  { valor: 'darken', rotulo: m('Escurecer') },
  { valor: 'lighten', rotulo: m('Clarear') },
  { valor: 'color-dodge', rotulo: m('Subexposição de cor') },
  { valor: 'color-burn', rotulo: m('Superexposição de cor') },
  { valor: 'difference', rotulo: m('Diferença') },
  { valor: 'exclusion', rotulo: m('Exclusão') },
  { valor: 'hue', rotulo: m('Matiz') },
  { valor: 'saturation', rotulo: m('Saturação') },
  { valor: 'color', rotulo: m('Cor') },
  { valor: 'luminosity', rotulo: m('Luminosidade') },
]
const gco = (mistura) => (!mistura || mistura === 'normal' ? 'source-over' : mistura)

/** Sombra da camada: cor, opacidade, desfoque e deslocamento (frações do quadro). */
export const PADRAO_SOMBRA = { cor: '#000000', opacidade: 0.45, desfoque: 0.03, x: 0, y: 0.02 }

export const PADRAO_CAMADA_IMAGEM = { ...PADRAO_CAMADA, opacidade: 1, mistura: 'normal', visivel: true, raio: 0 }

export function novaCamadaTexto(x = 0.25, y = 0.42) {
  return {
    id: novaId(),
    tipo: 'texto',
    nome: t('Texto'),
    texto: t('Seu texto'),
    x,
    y,
    w: 0.5,
    tamanho: 0.08,
    cor: '#ffffff',
    negrito: true,
    alinhar: 'centro',
    fundo: false,
    corFundo: '#000000',
    opacidadeFundo: 0.6,
    ...PADRAO_CAMADA,
    ...PADRAO_TEXTO,
    opacidade: 1,
    mistura: 'normal',
    visivel: true,
  }
}

export function novaCamadaImagem(arquivo, iw, ih, W, H, nome = t('Imagem')) {
  // Até metade do quadro, sem passar do tamanho original, centralizada.
  const k = Math.min(1, (W * 0.5) / iw, (H * 0.5) / ih)
  const w = (iw * k) / W
  const h = (ih * k) / H
  return { id: novaId(), tipo: 'imagem', nome, arquivo, x: (1 - w) / 2, y: (1 - h) / 2, w, h, ...PADRAO_CAMADA_IMAGEM }
}

export function novaCamadaDesenho(n = 1) {
  return { id: novaId(), tipo: 'desenho', nome: t('Desenho {n}', { n }), arquivo: null, opacidade: 1, mistura: 'normal', visivel: true }
}

/** Projeto salvo pela versão antiga (textos soltos em px) → camadas de texto. */
export function migrar(p) {
  if (!p || p.camadas) return p
  const fonteDe = (css = '') => (/jakarta/i.test(css) ? 'jakarta' : /georgia/i.test(css) ? 'georgia' : /mono|consolas/i.test(css) ? 'courier' : /impact/i.test(css) ? 'impact' : 'inter')
  const camadas = (p.textos ?? []).map((t) => ({
    ...novaCamadaTexto(t.x / p.w, t.y / p.h),
    texto: t.texto,
    tamanho: t.tamanho / p.h,
    w: Math.min(0.9, Math.max(0.15, (String(t.texto).length * t.tamanho * 0.6) / p.w)),
    cor: t.cor,
    negrito: t.negrito,
    fonte: fonteDe(t.fonte),
    contorno: t.contorno,
    corContorno: t.corContorno,
    alinhar: 'esquerda',
  }))
  const { textos, ...resto } = p
  return { ...resto, camadas }
}

/**
 * Quanto de largura (fração do quadro) o texto precisa: `linha`, a da linha mais
 * longa (caixa justa, sem quebrar); `palavra`, a da palavra mais longa (menos
 * que isso a palavra vazaria da caixa e a seleção ficaria menor que o texto).
 */
export function larguraDoTexto(c, W, H) {
  const e = estiloTexto(c, H)
  const ctx = new OffscreenCanvas(1, 1).getContext('2d')
  ctx.font = `${e.estilo} ${e.peso} ${e.tamanho}px ${e.familia}`
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${e.espacamento}px`
  const medir = (t) => ctx.measureText(t).width
  const linhas = (e.texto || ' ').split('\n')
  // Folga: o respiro dos lados, o contorno e um tanto para a tela (CSS) não quebrar onde o canvas não quebra
  const folga = e.padding * 2 + e.contorno * 2 + e.tamanho * 0.12
  return {
    linha: (Math.max(1, ...linhas.map(medir)) + folga) / W,
    palavra: (Math.max(1, ...linhas.flatMap((l) => l.split(/\s+/)).map(medir)) + folga) / W,
  }
}

const CAMPOS_DO_TEXTO = ['texto', 'tamanho', 'fonte', 'negrito', 'italico', 'maiusculas', 'espacamento', 'contorno', 'espessuraContorno', 'fundo']

/**
 * Depois de mudar uma camada de texto (`d` = o que mudou): a caixa acompanha o
 * texto. Nunca fica mais estreita que a maior palavra; com `autoLargura`, fica
 * do tamanho exato da linha mais longa e o centro não sai do lugar (letra
 * centrada numa forma continua centrada ao escrever mais). Puxar a lateral à
 * mão desliga a largura automática.
 */
export function ajustarCaixaTexto(antes, depois, d, W, H) {
  if (depois.tipo !== 'texto' || depois.cantos) return depois
  const conteudo = CAMPOS_DO_TEXTO.some((k) => k in d && d[k] !== antes[k])
  const larguraNaMao = 'w' in d && !('tamanho' in d) && !conteudo
  let c = larguraNaMao && depois.autoLargura ? { ...depois, autoLargura: false } : depois
  if (!conteudo && !larguraNaMao) return c
  if (c.encaixarNoQuadro && conteudo) {
    // O tamanho que a pessoa escolheu (base) vale enquanto couber em 90% do ícone; passando disso, a letra diminui
    const base = 'tamanho' in d ? c.tamanho : (c.tamanhoBase ?? antes.tamanho)
    const linha = larguraDoTexto({ ...c, tamanho: base }, W, H).linha
    c = { ...c, tamanhoBase: base, tamanho: linha > 0.9 && !('tamanho' in d) ? Math.max(0.05, (base * 0.9) / linha) : base }
  }
  const m = larguraDoTexto(c, W, H)
  const w = c.autoLargura ? m.linha : Math.max(c.w, m.palavra)
  const arrastando = 'x' in d || 'y' in d
  if (Math.abs(w - c.w) > 1e-4) c = { ...c, w, x: arrastando ? c.x : c.x + (c.w - w) / 2 }
  if (conteudo && !arrastando && c.autoLargura) c = { ...c, y: c.y + (alturaCamada(antes, W, H) - alturaCamada(c, W, H)) / 2 / H }
  return c
}

/** Altura (px) que a camada ocupa no quadro W×H. */
export function alturaCamada(c, W, H) {
  if (c.tipo === 'texto') return medirTexto(c, { w: W, h: H }).altura
  return c.h * H
}

/* ─── Renderização final ───────────────────────────────────────────────── */

const bitmaps = new WeakMap() // Blob → Promise<ImageBitmap>
export function bitmapDe(blob) {
  if (!bitmaps.has(blob)) bitmaps.set(blob, createImageBitmap(blob))
  return bitmaps.get(blob)
}

/** A camada de imagem tem filtro/ajustes ou efeitos próprios? */
export const temTratamento = (c) => c?.tipo === 'imagem' && ((c.ajustes && !ehNeutro(c.ajustes)) || efeitosDe(c).length > 0)

/** Filtro/ajustes e efeitos da camada aplicados na imagem dela (a prévia e o arquivo usam a mesma conta). */
export function tratarCamada(fonte, c) {
  if (!temTratamento(c)) return fonte
  return aplicarEfeitos(renderizarAjustes(fonte, c.ajustes ?? NEUTRO), efeitosDe(c))
}

/** Chroma key da camada: tira a cor (branco, preto ou a escolhida) — mesma conta da prévia. */
function semFundo(bmp, c) {
  const cv = new OffscreenCanvas(bmp.width, bmp.height)
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(bmp, 0, 0)
  const img = ctx.getImageData(0, 0, cv.width, cv.height)
  tirarCor(img.data, rgbDaChave(c.semFundo, c.corChave), c.tolerancia, c.suavidade ?? 0.08)
  ctx.putImageData(img, 0, 0)
  return cv
}

/**
 * O conteúdo "reto" de uma camada de texto ou imagem (sem posição nem giro,
 * com espelho, recorte, cantos, cores e chroma key): { cv, L, A } em px do quadro.
 */
async function conteudoDaCamada(c, W, H) {
  if (c.tipo === 'texto') {
    const { cv, largura, altura } = await textoParaCanvas(c, { w: W, h: H })
    if (!c.espelharH && !c.espelharV) return { cv, L: largura, A: altura }
    const e = new OffscreenCanvas(Math.max(1, cv.width), Math.max(1, cv.height))
    const ectx = e.getContext('2d')
    ectx.translate(c.espelharH ? e.width : 0, c.espelharV ? e.height : 0)
    ectx.scale(c.espelharH ? -1 : 1, c.espelharV ? -1 : 1)
    ectx.drawImage(cv, 0, 0)
    return { cv: e, L: largura, A: altura }
  }
  let fonte = await bitmapDe(c.arquivo)
  if (c.semFundo) fonte = semFundo(fonte, c)
  fonte = tratarCamada(fonte, c)
  const L = c.w * W
  const A = c.h * H
  const cv = new OffscreenCanvas(Math.max(1, Math.round(L)), Math.max(1, Math.round(A)))
  const ctx = cv.getContext('2d')
  const kx = cv.width / L
  const ky = cv.height / A
  ctx.setTransform(kx, 0, 0, ky, 0, 0)
  ctx.translate(L / 2, A / 2)
  ctx.scale(c.espelharH ? -1 : 1, c.espelharV ? -1 : 1)
  ctx.beginPath()
  ctx.roundRect(-L / 2, -A / 2, L, A, c.raio ? (c.raio * Math.min(L, A)) / 2 : 0)
  ctx.clip()
  const aj = { brilho: 0, contraste: 1, saturacao: 1, ...c.ajuste }
  ctx.filter = `brightness(${1 + aj.brilho}) contrast(${aj.contraste}) saturate(${aj.saturacao})`
  const r = c.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(fonte, -L / 2 - (r.x * L) / r.w, -A / 2 - (r.y * A) / r.h, L / r.w, A / r.h)
  return { cv, L, A }
}

/** Desenha uma camada (imagem, texto, desenho, forma ou censura) no contexto do quadro W×H. `foto`: a foto pronta (para a censura). */
export async function desenharCamada(ctx, bruta, W, H, desenhos, foto = null) {
  const c = { ...PADRAO_CAMADA_IMAGEM, ...bruta }
  if (c.visivel === false) return
  if (c.tipo === 'imagem' && !c.arquivo) return
  ctx.save()
  ctx.globalAlpha = c.opacidade ?? 1
  ctx.globalCompositeOperation = gco(c.mistura)
  if (c.sombraCamada) {
    // Sombra projetada da camada inteira (frações do quadro: igual na prévia e em qualquer tamanho)
    const s = { ...PADRAO_SOMBRA, ...c.sombraCamada }
    const n = parseInt(String(s.cor).slice(1), 16)
    ctx.shadowColor = `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${s.opacidade})`
    ctx.shadowBlur = s.desfoque * Math.max(W, H)
    ctx.shadowOffsetX = s.x * W
    ctx.shadowOffsetY = s.y * H
  }
  if (c.tipo === 'censura') {
    desenharCensura(ctx, c, foto, W, H, desenhos?.get(c.id)?.canvas)
  } else if (c.tipo === 'desenho') {
    const cv = desenhos?.get(c.id)?.canvas
    if (cv) ctx.drawImage(cv, 0, 0, W, H)
  } else if (c.tipo === 'texto' || c.tipo === 'imagem') {
    const { cv, L, A } = await conteudoDaCamada(c, W, H)
    if (c.cantos) {
      // Distorcida: o conteúdo reto vai para os 4 cantos (malha), e só então entra com opacidade e mesclagem.
      ctx.drawImage(desenharDistorcido(cv, cantosPx(c.cantos, W, H), W, H), 0, 0)
    } else {
      ctx.translate(c.x * W + L / 2, c.y * H + A / 2)
      ctx.rotate(((c.girar ?? 0) * Math.PI) / 180)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(cv, -L / 2, -A / 2, L, A)
    }
  } else if (c.tipo === 'forma' && c.cantos) {
    // Forma distorcida: desenhada reta numa folha (com folga para o contorno), que vai para os 4 cantos.
    const L = c.w * W
    const A = c.h * H
    const m = Math.ceil((c.espessura ?? 8) * 2 + 4)
    const folha = new OffscreenCanvas(Math.max(1, Math.round(L + m * 2)), Math.max(1, Math.round(A + m * 2)))
    const fctx = folha.getContext('2d')
    fctx.translate(m + L / 2, m + A / 2)
    fctx.scale(c.espelharH ? -1 : 1, c.espelharV ? -1 : 1)
    fctx.translate(-L / 2, -A / 2)
    desenharForma(fctx, c, L, A)
    ctx.drawImage(desenharDistorcido(folha, expandirCantos(cantosPx(c.cantos, W, H), L, A, m), W, H), 0, 0)
  } else if (c.tipo === 'forma') {
    // Forma: vetor desenhado direto no tamanho final. Com opacidade, passa por uma
    // folha à parte (senão contorno e preenchimento se somam onde se cruzam).
    const L = c.w * W
    const A = c.h * H
    const alvo = (c.opacidade ?? 1) < 1 ? new OffscreenCanvas(W, H).getContext('2d') : ctx
    alvo.save()
    alvo.translate(c.x * W + L / 2, c.y * H + A / 2)
    alvo.rotate(((c.girar ?? 0) * Math.PI) / 180)
    alvo.scale(c.espelharH ? -1 : 1, c.espelharV ? -1 : 1)
    alvo.translate(-L / 2, -A / 2)
    desenharForma(alvo, c, L, A)
    alvo.restore()
    if (alvo !== ctx) ctx.drawImage(alvo.canvas, 0, 0)
  }
  ctx.restore()
}

/** A imagem final no tamanho real: base com ajustes e as camadas por cima, na ordem. */
/** A foto pronta: base com ajustes (filtro) e os efeitos, na ordem. */
export const fotoPronta = (base, ajustes, efeitos) => aplicarEfeitos(renderizarAjustes(base, ajustes ?? NEUTRO), efeitos)

export async function renderizarDocumento({ base, ajustes, efeitos, camadas = [], W, H, desenhos, baseOculta = false }) {
  const cv = new OffscreenCanvas(W, H)
  const ctx = cv.getContext('2d')
  const foto = fotoPronta(base, ajustes, efeitos)
  if (!baseOculta) ctx.drawImage(foto, 0, 0, W, H)
  for (const c of camadas) await desenharCamada(ctx, c, W, H, desenhos, baseOculta ? null : foto)
  return cv
}

/* ─── Geometria ────────────────────────────────────────────────────────── */

/*
 * Cada operação é uma transformação afim do quadro antigo (W×H) para o novo
 * (W2×H2): m = [a, b, c, d, e, f], como no setTransform do canvas
 * (x' = a·x + c·y + e; y' = b·x + d·y + f).
 */
export const GEOMETRIA = {
  recorte: (r) => ({ m: [1, 0, 0, 1, -r.x, -r.y], W2: Math.round(r.w), H2: Math.round(r.h) }),
  esticar: (W, H, nw, nh) => ({ m: [nw / W, 0, 0, nh / H, 0, 0], W2: Math.round(nw), H2: Math.round(nh) }),
  // Cobre o novo formato sem esticar (corta as sobras, centralizado).
  cobrir: (W, H, nw, nh) => {
    const k = Math.max(nw / W, nh / H)
    return { m: [k, 0, 0, k, (nw - W * k) / 2, (nh - H * k) / 2], W2: Math.round(nw), H2: Math.round(nh) }
  },
  girar90: (W, H, sentido) => (sentido > 0 ? { m: [0, 1, -1, 0, H, 0], W2: H, H2: W } : { m: [0, -1, 1, 0, 0, W], W2: H, H2: W }),
  espelhar: (W, H, horizontal) => (horizontal ? { m: [-1, 0, 0, 1, W, 0], W2: W, H2: H } : { m: [1, 0, 0, -1, 0, H], W2: W, H2: H }),
  /** Endireitar: gira `ang` graus em torno do centro; o novo quadro (W2×H2) fica centrado. */
  endireitar: (W, H, ang, W2, H2) => {
    const a = (ang * Math.PI) / 180
    const cos = Math.cos(a)
    const sen = Math.sin(a)
    return { m: [cos, sen, -sen, cos, W2 / 2 - (cos * W) / 2 + (sen * H) / 2, H2 / 2 - (sen * W) / 2 - (cos * H) / 2], W2: Math.round(W2), H2: Math.round(H2) }
  },
}

/** Maior retângulo (largura × altura) que cabe dentro da imagem girada em `ang` graus. */
export function maiorDentroGirado(w, h, ang) {
  const a = Math.abs((ang * Math.PI) / 180)
  const sen = Math.sin(a)
  const cos = Math.cos(a)
  if (!sen) return { w, h }
  const ladoLongo = Math.max(w, h)
  const ladoCurto = Math.min(w, h)
  if (ladoCurto <= 2 * sen * cos * ladoLongo || Math.abs(sen - cos) < 1e-10) {
    const x = 0.5 * ladoCurto
    return w >= h ? { w: x / sen, h: x / cos } : { w: x / cos, h: x / sen }
  }
  const cos2 = cos * cos - sen * sen
  return { w: (w * cos - h * sen) / cos2, h: (h * cos - w * sen) / cos2 }
}

/** Caixa que contém a imagem inteira girada (para "expandir" em vez de cortar). */
export function caixaGirada(w, h, ang) {
  const a = Math.abs((ang * Math.PI) / 180)
  return { w: w * Math.cos(a) + h * Math.sin(a), h: w * Math.sin(a) + h * Math.cos(a) }
}

const normalizar = (g) => {
  let x = ((g % 360) + 360) % 360
  if (x > 180) x -= 360
  return Math.round(x * 10) / 10
}

/** Leva uma camada de texto/imagem do quadro antigo para o novo. */
export function transformarCamada(c, { m, W2, H2 }, W, H) {
  const [a, b, cc, d, e, f] = m
  const L = c.w * W
  const A = alturaCamada(c, W, H)
  const cx = c.x * W + L / 2
  const cy = c.y * H + A / 2
  const ncx = a * cx + cc * cy + e
  const ncy = b * cx + d * cy + f
  const sx = Math.hypot(a, b)
  const sy = Math.hypot(cc, d)
  const det = a * d - b * cc
  const theta = (Math.atan2(b, a) * 180) / Math.PI
  const g = c.girar ?? 0
  let { espelharH, espelharV } = c
  let girar
  if (det < 0) {
    // Espelhou: escolhe a forma (flip horizontal ou vertical) que deixa o giro menor.
    const comH = normalizar(theta - g - 180)
    const comV = normalizar(theta - g)
    if (Math.abs(comH) <= Math.abs(comV)) {
      espelharH = !espelharH
      girar = comH
    } else {
      espelharV = !espelharV
      girar = comV
    }
  } else girar = normalizar(theta + g)
  const L2 = L * sx
  const A2 = A * sy
  const patch = { girar, espelharH, espelharV, x: (ncx - L2 / 2) / W2, y: (ncy - A2 / 2) / H2, w: L2 / W2 }
  if (c.tipo === 'texto') patch.tamanho = (c.tamanho * H * Math.sqrt(sx * sy)) / H2
  else patch.h = A2 / H2
  if (c.tipo === 'forma') patch.espessura = (c.espessura ?? 8) * Math.sqrt(sx * sy)
  // Distorcida: os cantos vão junto, ponto a ponto (o espelho já está nos cantos: não troca o do conteúdo).
  if (c.cantos) {
    patch.espelharH = c.espelharH
    patch.espelharV = c.espelharV
    patch.cantos = c.cantos.map(([px, py]) => [(a * px * W + cc * py * H + e) / W2, (b * px * W + d * py * H + f) / H2])
  }
  return { ...c, ...patch }
}

/** Canvas de desenho no tamanho guardado para um quadro W×H. */
export function canvasDesenho(W, H) {
  const k = Math.min(1, LADO_DESENHO / Math.max(W, H))
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(W * k))
  cv.height = Math.max(1, Math.round(H * k))
  return cv
}

/** Aplica a transformação num canvas de desenho (devolve um novo). */
export function transformarDesenho(antigo, { m, W2, H2 }, W, H) {
  const novo = canvasDesenho(W2, H2)
  const kn = novo.width / W2
  const ctx = novo.getContext('2d')
  ctx.setTransform(kn * m[0], kn * m[1], kn * m[2], kn * m[3], kn * m[4], kn * m[5])
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(antigo, 0, 0, W, H)
  return novo
}

/** Aplica a transformação na imagem-base (devolve o canvas novo). */
export function transformarBase(fonte, { m, W2, H2 }) {
  const cv = new OffscreenCanvas(W2, H2)
  const ctx = cv.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.setTransform(...m)
  ctx.drawImage(fonte, 0, 0)
  return cv
}

export { FONTES }
