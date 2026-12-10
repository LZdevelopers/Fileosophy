/**
 * Desenha no PDF final os elementos do editor (texto, imagem, formas,
 * caneta, marcações, carimbos, comentários) exatamente onde aparecem na
 * tela. As posições do editor são da página COMO APARECE (já girada),
 * em pontos, origem no topo esquerdo; aqui viram coordenadas do PDF.
 *
 * O texto usa as fontes de ./fontes.js com a mesma quebra de linhas da
 * prévia (diagramar), então o que se vê é o que sai.
 */
const obterPdfLib = () => import('pdf-lib')
import { carregarVariante, embutir } from './fontes.js'
import { chaveVariante, diagramarTexto, variantesDoTexto } from './rico.js'


const rad = (g) => (g * Math.PI) / 180

/** Tamanho da página como ela APARECE (já girada) — o mesmo de escrita.js. */
function tamanhoVisual(pagina) {
  const caixa = pagina.getCropBox()
  const r = ((pagina.getRotation().angle % 360) + 360) % 360
  return r === 90 || r === 270 ? { largura: caixa.height, altura: caixa.width, r, caixa } : { largura: caixa.width, altura: caixa.height, r, caixa }
}

/** "#1d5bd8" → [r, g, b] de 0 a 1. */
export function rgbDe(hex) {
  const n = parseInt(String(hex ?? '#000000').replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/**
 * Matriz da página: (x, y) visuais com y para CIMA → espaço do PDF.
 * Devolve também a largura e a altura visuais.
 */
export function matrizDaPagina(pagina) {
  const { largura: W, altura: H, r, caixa } = tamanhoVisual(pagina)
  const { x: cx, y: cy, width: cw, height: ch } = caixa
  const m = r === 90 ? [0, 1, -1, 0, cw + cx, cy] : r === 180 ? [-1, 0, 0, -1, cw + cx, ch + cy] : r === 270 ? [0, -1, 1, 0, cx, ch + cy] : [1, 0, 0, 1, cx, cy]
  return { m, W, H }
}

/** Matriz local do elemento: origem no centro da caixa, girada e espelhada. */
function matrizLocal(el, H) {
  const cx = el.x + el.w / 2
  const cy = H - (el.y + el.h / 2)
  const a = rad(-(el.rot || 0))
  const sx = el.espelhoH ? -1 : 1
  const sy = el.espelhoV ? -1 : 1
  return [Math.cos(a) * sx, Math.sin(a) * sx, -Math.sin(a) * sy, Math.cos(a) * sy, cx, cy]
}

/** Variantes de fonte que o texto usa (uma por estilo de trecho): Map chave → variante. */
export async function carregarTexto(el) {
  const vs = new Map()
  for (const x of variantesDoTexto(el)) vs.set(x.chave, await carregarVariante(x.fonte, x.negrito, x.italico, x.texto))
  return vs
}

/** Altura de um texto (para a caixa): a mesma conta da prévia. */
export async function medirTexto(el) {
  const vs = await carregarTexto(el)
  const pad = Number(el.margem) || 0
  const d = diagramarTexto(vs, el, el.autoLargura ? null : Math.max(1, el.w - pad * 2))
  return { vs, d, w: el.autoLargura ? d.largura + pad * 2 : el.w, h: d.altura + pad * 2 }
}

/**
 * Desenha os elementos de uma página do pdf-lib.
 *   elementos  na ordem de baixo para cima
 *   imagens    cache (Map url → PDFImage) compartilhado entre páginas
 */
export async function desenharElementos(doc, pagina, elementos, imagens = new Map()) {
  if (!elementos.length) return
  const P = await obterPdfLib()
  const { pushGraphicsState: q, popGraphicsState: Q, concatTransformationMatrix: cm, setGraphicsState, setFillingRgbColor, setStrokingRgbColor, setLineWidth, rectangle, fill, stroke, moveTo, lineTo, closePath, appendBezierCurve, clip, endPath, drawObject, beginText, endText, setFontAndSize, setTextMatrix, showText, setCharacterSpacing, setLineCap, setLineJoin, setDashPattern, LineCapStyle, LineJoinStyle, BlendMode, PDFHexString, PDFString } = P
  const { m: M, H } = matrizDaPagina(pagina)
  const ops = []
  const emitir = (...x) => ops.push(...x.flat())
  const opacidade = (valor, misturar) => {
    const o = Math.max(0, Math.min(1, (valor ?? 100) / 100))
    if (o >= 0.999 && !misturar) return
    const nome = pagina.maybeEmbedGraphicsState({ opacity: o, borderOpacity: o, ...(misturar ? { blendMode: BlendMode.Multiply } : {}) })
    if (nome) emitir(setGraphicsState(nome))
  }
  const cor = (hex, contorno = false) => (contorno ? setStrokingRgbColor(...rgbDe(hex)) : setFillingRgbColor(...rgbDe(hex)))
  const retArred = (x, y, w, h, r) => {
    if (!r) return [rectangle(x, y, w, h)]
    r = Math.min(r, w / 2, h / 2)
    const k = 0.5523 * r
    return [
      moveTo(x + r, y),
      lineTo(x + w - r, y),
      appendBezierCurve(x + w - r + k, y, x + w, y + r - k, x + w, y + r),
      lineTo(x + w, y + h - r),
      appendBezierCurve(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h),
      lineTo(x + r, y + h),
      appendBezierCurve(x + r - k, y + h, x, y + h - r + k, x, y + h - r),
      lineTo(x, y + r),
      appendBezierCurve(x, y + r - k, x + r - k, y, x + r, y),
      closePath(),
    ]
  }
  const elipse = (cx, cy, rx, ry) => {
    const kx = 0.5523 * rx
    const ky = 0.5523 * ry
    return [
      moveTo(cx + rx, cy),
      appendBezierCurve(cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry),
      appendBezierCurve(cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy),
      appendBezierCurve(cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry),
      appendBezierCurve(cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy),
      closePath(),
    ]
  }
  const fonteNaPagina = async (v, sub) => {
    const f = await embutir(doc, v, sub)
    return { f, nome: pagina.node.newFontDictionary(f.name, f.ref) }
  }
  /** Texto diagramado (cada trecho com o seu estilo), com o topo esquerdo em (x0, yTopo) no espaço local (y para cima). */
  const escrever = async (el, vs, d, x0, yTopo) => {
    for (const linha of d.linhas) {
      for (const p of linha.pedacos) {
        if (!p.texto) continue
        const e = d.estilos[p.e]
        const v = vs.get(chaveVariante(e)) ?? vs.values().next().value
        const { f, nome } = await fonteNaPagina(v, p.sub)
        emitir(beginText(), setFontAndSize(nome, e.tamanho), setFillingRgbColor(...rgbDe(e.cor)), setCharacterSpacing(Number(el.espacamento) || 0), setTextMatrix(1, 0, 0, 1, x0 + p.x, yTopo - linha.base), showText(f.encodeText(p.texto)), endText())
      }
      for (const t of linha.tracos) {
        const e = d.estilos[t.e]
        const traco = Math.max(0.5, e.tamanho * 0.06)
        const y = t.tipo === 'sublinhado' ? yTopo - linha.base - e.tamanho * 0.13 - traco / 2 : yTopo - linha.base + e.tamanho * 0.28 - traco / 2
        emitir(setFillingRgbColor(...rgbDe(e.cor)), rectangle(x0 + t.x, y, t.w, traco), fill())
      }
    }
  }

  for (const el of elementos) {
    emitir(q(), cm(...M))
    if (el.tipo === 'texto' || el.tipo === 'carimbo') {
      const txt = el.tipo === 'carimbo' ? { ...el, fonte: el.fonte ?? 'arimo', negrito: true, alinhamento: 'centro', autoLargura: false, margem: el.margem ?? 6, entrelinha: 1.15 } : el
      const { vs, d, w, h } = await medirTexto(txt)
      const caixa = { ...el, w, h: el.tipo === 'carimbo' ? el.h : h }
      emitir(cm(...matrizLocal(caixa, H)))
      opacidade(el.opacidade)
      const pad = Number(txt.margem) || 0
      if (el.tipo === 'carimbo') {
        const esp = el.espessura ?? 3
        emitir(cor(el.cor, true), setLineWidth(esp), ...retArred(-caixa.w / 2 + esp / 2, -caixa.h / 2 + esp / 2, caixa.w - esp, caixa.h - esp, Math.min(caixa.h * 0.18, 10)), stroke())
        await escrever(txt, vs, d, -caixa.w / 2 + pad, d.altura / 2)
      } else {
        if (el.fundo) emitir(cor(el.fundo), ...retArred(-w / 2, -h / 2, w, h, el.raio ?? 0), fill())
        if (el.borda) emitir(cor(el.borda, true), setLineWidth(el.larguraBorda ?? 1), ...retArred(-w / 2, -h / 2, w, h, el.raio ?? 0), stroke())
        await escrever(el, vs, d, -w / 2 + pad, h / 2 - pad)
      }
    } else if (el.tipo === 'imagem') {
      emitir(cm(...matrizLocal(el, H)))
      opacidade(el.opacidade)
      const c = { e: 0, d: 0, t: 0, b: 0, ...(el.corte ?? {}) }
      const fw = el.w / Math.max(0.05, 1 - c.e - c.d)
      const fh = el.h / Math.max(0.05, 1 - c.t - c.b)
      let nome
      if (el.origem?.nome) nome = el.origem.nome
      else {
        if (!imagens.has(el.url)) imagens.set(el.url, /^data:image\/jpe?g/.test(el.url) ? doc.embedJpg(el.url) : doc.embedPng(el.url))
        const img = await imagens.get(el.url)
        nome = pagina.node.newXObject('Im', img.ref)
      }
      emitir(rectangle(-el.w / 2, -el.h / 2, el.w, el.h), clip(), endPath(), cm(fw, 0, 0, fh, -el.w / 2 - c.e * fw, -el.h / 2 - c.b * fh), drawObject(nome))
    } else if (el.tipo === 'retangulo' || el.tipo === 'elipse') {
      emitir(cm(...matrizLocal(el, H)))
      opacidade(el.opacidade)
      const esp = el.espessura ?? 2
      const caminho = () => (el.tipo === 'elipse' ? elipse(0, 0, el.w / 2 - esp / 2, el.h / 2 - esp / 2) : retArred(-el.w / 2 + esp / 2, -el.h / 2 + esp / 2, el.w - esp, el.h - esp, el.raio ?? 0))
      if (el.preenchimento) emitir(cor(el.preenchimento), ...caminho(), fill())
      if (esp > 0 && el.cor) emitir(cor(el.cor, true), setLineWidth(esp), ...(el.tracejado ? [setDashPattern([esp * 3, esp * 2], 0)] : []), ...caminho(), stroke())
    } else if (el.tipo === 'linha' || el.tipo === 'seta') {
      opacidade(el.opacidade)
      const esp = el.espessura ?? 2
      const [x1, y1, x2, y2] = [el.x1, H - el.y1, el.x2, H - el.y2]
      const ang = Math.atan2(y2 - y1, x2 - x1)
      const ponta = Math.max(6, esp * 3.2)
      const recuo = el.tipo === 'seta' ? ponta * 0.8 : 0
      emitir(cor(el.cor, true), setLineWidth(esp), setLineCap(LineCapStyle.Round), ...(el.tracejado ? [setDashPattern([esp * 3, esp * 2], 0)] : []), moveTo(x1, y1), lineTo(x2 - Math.cos(ang) * recuo, y2 - Math.sin(ang) * recuo), stroke())
      if (el.tipo === 'seta') {
        const cabeca = (x, y, a) => [moveTo(x, y), lineTo(x - Math.cos(a - 0.45) * ponta, y - Math.sin(a - 0.45) * ponta), lineTo(x - Math.cos(a + 0.45) * ponta, y - Math.sin(a + 0.45) * ponta), closePath()]
        emitir(cor(el.cor), ...cabeca(x2, y2, ang), fill())
        if (el.duasPontas) {
          emitir(...cabeca(x1, y1, ang + Math.PI), fill())
        }
      }
    } else if (el.tipo === 'caneta') {
      const marca = el.modo === 'marca'
      opacidade(el.opacidade ?? (marca ? 45 : 100), marca)
      const pts = el.pontos ?? []
      if (pts.length) {
        emitir(cor(el.cor, true), setLineWidth(el.espessura ?? 2), setLineCap(marca ? LineCapStyle.Projecting : LineCapStyle.Round), setLineJoin(LineJoinStyle.Round), moveTo(pts[0][0], H - pts[0][1]))
        if (pts.length === 1) emitir(lineTo(pts[0][0] + 0.01, H - pts[0][1]))
        for (let i = 1; i < pts.length; i += 1) emitir(lineTo(pts[i][0], H - pts[i][1]))
        emitir(stroke())
      }
    } else if (el.tipo === 'marcacao') {
      const estilo = el.estilo ?? 'destaque'
      opacidade(estilo === 'destaque' ? (el.opacidade ?? 40) : el.opacidade, estilo === 'destaque')
      emitir(cor(el.cor ?? '#ffe600'))
      for (const [x, y, w, h] of el.retangulos ?? []) {
        const t = Math.max(0.8, h * 0.08)
        if (estilo === 'destaque') emitir(rectangle(x, H - y - h, w, h))
        else if (estilo === 'sublinhado') emitir(rectangle(x, H - y - h + t * 0.2, w, t))
        else emitir(rectangle(x, H - y - h / 2 - t / 2, w, t))
      }
      emitir(fill())
    }
    emitir(Q())
  }
  pagina.pushOperators(...ops)

  // Comentários: anotações de verdade (o leitor de PDF mostra o ícone e o texto ao clicar).
  for (const el of elementos.filter((e) => e.tipo === 'comentario')) {
    const pts = [
      [el.x, H - el.y],
      [el.x + 20, H - el.y - 20],
    ].map(([x, y]) => [x * M[0] + y * M[2] + M[4], x * M[1] + y * M[3] + M[5]])
    const [rr, gg, bb] = rgbDe(el.cor ?? '#f5c400')
    const anot = doc.context.obj({
      Type: 'Annot',
      Subtype: 'Text',
      Rect: [Math.min(pts[0][0], pts[1][0]), Math.min(pts[0][1], pts[1][1]), Math.max(pts[0][0], pts[1][0]), Math.max(pts[0][1], pts[1][1])],
      Contents: PDFHexString.fromText(el.texto ?? ''),
      ...(el.autor ? { T: PDFHexString.fromText(el.autor) } : {}),
      Name: 'Comment',
      C: [rr, gg, bb],
      F: 4,
      M: PDFString.fromDate(new Date()),
    })
    pagina.node.addAnnot(doc.context.register(anot))
  }
}
