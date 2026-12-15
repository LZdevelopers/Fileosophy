/**
 * Formas geométricas do editor de imagem: cada forma é uma CAMADA (tipo
 * 'forma'), como o texto — nasce selecionada, dá para mover, redimensionar,
 * girar e trocar cor/estilo depois. O desenho sai de um caminho SVG só
 * (`caminhoForma`): o mesmo vai para a tela (<svg>) e para o arquivo (Path2D).
 *
 * Medidas: posição e tamanho em frações do quadro (como as outras camadas);
 * espessura em px da imagem. Linhas e setas guardam as pontas (p0, p1) em
 * frações da caixa — esticar a caixa estica a linha junto.
 */
import { novaId } from './documento'
import { m, t } from '../../../i18n/index.js'

export const FORMAS = [
  { id: 'retangulo', rotulo: m('Retângulo'), icone: 'retangulo' },
  { id: 'arredondado', rotulo: m('Arredondado'), icone: 'retanguloArredondado' },
  { id: 'elipse', rotulo: m('Elipse'), icone: 'circulo' },
  { id: 'triangulo', rotulo: m('Triângulo'), icone: 'triangulo' },
  { id: 'losango', rotulo: m('Losango'), icone: 'losango' },
  { id: 'poligono', rotulo: m('Polígono'), icone: 'hexagono' },
  { id: 'estrela', rotulo: m('Estrela'), icone: 'estrela' },
  { id: 'coracao', rotulo: m('Coração'), icone: 'coracao' },
  { id: 'balao', rotulo: m('Balão'), icone: 'balao' },
  { id: 'linha', rotulo: m('Linha'), icone: 'linha' },
  { id: 'seta', rotulo: m('Seta'), icone: 'setaReta' },
  { id: 'setaDupla', rotulo: m('Seta dupla'), icone: 'setaDupla' },
]
export const LINHAS = ['linha', 'seta', 'setaDupla']
export const ehLinha = (forma) => LINHAS.includes(forma)

/** Estilo das próximas formas (e o que o painel muda na forma selecionada). */
export const PADRAO_FORMA = {
  forma: 'retangulo',
  estilo: 'preenchido', // 'contorno' | 'preenchido' | 'ambos'
  cor: '#e11d48',
  corPreenchimento: '#facc15',
  espessura: 8,
  raio: 25,
  lados: 6,
  pontas: 5,
  tracejado: false,
  gradiente: false, // preenchimento em degradê: da cor do preenchimento até corGradiente
  corGradiente: '#7c3aed',
  anguloGradiente: 135,
}
const CAMPOS_ESTILO = Object.keys(PADRAO_FORMA)
export const estiloDa = (c) => Object.fromEntries(CAMPOS_ESTILO.map((k) => [k, c[k] ?? PADRAO_FORMA[k]]))

const travar45 = ([x0, y0], [x, y]) => {
  const ang = Math.round(Math.atan2(y - y0, x - x0) / (Math.PI / 4)) * (Math.PI / 4)
  const dist = Math.hypot(x - x0, y - y0)
  return [x0 + Math.cos(ang) * dist, y0 + Math.sin(ang) * dist]
}

/** Tamanho da ponta da seta (px) para a espessura e o comprimento da linha. */
const pontaDe = (esp, comp) => {
  const L = Math.min(Math.max(esp * 3.6, 12), comp * 0.5)
  return { L, meia: Math.max(L * 0.5, esp * 1.1) }
}

/**
 * Camada nova a partir de um arraste de `a` até `b` (px da imagem W×H).
 * Shift: forma regular (mesma largura e altura) ou linha travada em 45°.
 * Devolve null se o arraste foi pequeno demais.
 */
export function formaDoArraste(estilo, a, b0, W, H, shift = false) {
  const e = { ...PADRAO_FORMA, ...estilo }
  const base = { id: novaId(), tipo: 'forma', nome: t(FORMAS.find((f) => f.id === e.forma)?.rotulo ?? m('Forma')), ...e, girar: 0, opacidade: 1, mistura: 'normal', visivel: true }
  if (ehLinha(e.forma)) {
    const b = shift ? travar45(a, b0) : b0
    const comp = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (comp < 4) return null
    const folga = e.espessura / 2 + (e.forma === 'linha' ? 0 : pontaDe(e.espessura, comp).meia) + 2
    const x0 = Math.min(a[0], b[0]) - folga
    const y0 = Math.min(a[1], b[1]) - folga
    const w = Math.abs(b[0] - a[0]) + folga * 2
    const h = Math.abs(b[1] - a[1]) + folga * 2
    return { ...base, x: x0 / W, y: y0 / H, w: w / W, h: h / H, p0: [(a[0] - x0) / w, (a[1] - y0) / h], p1: [(b[0] - x0) / w, (b[1] - y0) / h] }
  }
  let b = b0
  if (shift) {
    const lado = Math.max(Math.abs(b0[0] - a[0]), Math.abs(b0[1] - a[1]))
    b = [a[0] + Math.sign(b0[0] - a[0] || 1) * lado, a[1] + Math.sign(b0[1] - a[1] || 1) * lado]
  }
  const w = Math.abs(b[0] - a[0])
  const h = Math.abs(b[1] - a[1])
  if (w < 4 && h < 4) return null
  return { ...base, x: Math.min(a[0], b[0]) / W, y: Math.min(a[1], b[1]) / H, w: Math.max(w, 1) / W, h: Math.max(h, 1) / H }
}

const n = (v) => Math.round(v * 100) / 100

/**
 * Caminho da forma numa caixa L×A (mesma unidade da espessura `esp`).
 * Devolve { d, pontas: [d…] } — `pontas` são as cabeças das setas (preenchidas).
 */
export function caminhoForma(c, L, A, esp) {
  const f = c.forma ?? 'retangulo'
  if (ehLinha(f)) {
    const p0 = [(c.p0?.[0] ?? 0) * L, (c.p0?.[1] ?? 0.5) * A]
    const p1 = [(c.p1?.[0] ?? 1) * L, (c.p1?.[1] ?? 0.5) * A]
    const comp = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1
    const [cos, sen] = [(p1[0] - p0[0]) / comp, (p1[1] - p0[1]) / comp]
    const pontas = []
    const cabeca = (p, dir) => {
      const { L: Lp, meia } = pontaDe(esp, comp)
      const base = [p[0] - dir * cos * Lp, p[1] - dir * sen * Lp]
      pontas.push(`M${n(p[0])} ${n(p[1])}L${n(base[0] - sen * meia)} ${n(base[1] + cos * meia)}L${n(base[0] + sen * meia)} ${n(base[1] - cos * meia)}Z`)
      // A haste para um pouco dentro da ponta (não vaza na frente nem dos lados).
      return [p[0] - dir * cos * Lp * 0.85, p[1] - dir * sen * Lp * 0.85]
    }
    const fim = f === 'linha' ? p1 : cabeca(p1, 1)
    const ini = f === 'setaDupla' ? cabeca(p0, -1) : p0
    return { d: `M${n(ini[0])} ${n(ini[1])}L${n(fim[0])} ${n(fim[1])}`, pontas }
  }
  const [x, y, w, h] = [0, 0, L, A]
  const cx = w / 2
  const cy = h / 2
  const poli = (pts) => `${pts.map(([px, py], i) => `${i ? 'L' : 'M'}${n(px)} ${n(py)}`).join('')}Z`
  if (f === 'retangulo') return { d: poli([[x, y], [w, y], [w, h], [x, h]]), pontas: [] }
  if (f === 'arredondado') {
    const r = Math.min(w, h) / 2 * ((c.raio ?? 25) / 100)
    return { d: `M${n(r)} 0H${n(w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(w)} ${n(r)}V${n(h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(w - r)} ${n(h)}H${n(r)}A${n(r)} ${n(r)} 0 0 1 0 ${n(h - r)}V${n(r)}A${n(r)} ${n(r)} 0 0 1 ${n(r)} 0Z`, pontas: [] }
  }
  if (f === 'elipse') return { d: `M0 ${n(cy)}A${n(cx)} ${n(cy)} 0 1 0 ${n(w)} ${n(cy)}A${n(cx)} ${n(cy)} 0 1 0 0 ${n(cy)}Z`, pontas: [] }
  if (f === 'triangulo') return { d: poli([[cx, 0], [w, h], [0, h]]), pontas: [] }
  if (f === 'losango') return { d: poli([[cx, 0], [w, cy], [cx, h], [0, cy]]), pontas: [] }
  if (f === 'poligono' || f === 'estrela') {
    const k = Math.max(3, Math.min(12, (f === 'poligono' ? c.lados : c.pontas) ?? 5))
    const passos = f === 'estrela' ? k * 2 : k
    const pts = []
    for (let i = 0; i < passos; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / passos
      const r = f === 'estrela' && i % 2 ? 0.45 : 1
      pts.push([cx + cx * r * Math.cos(a), cy + cy * r * Math.sin(a)])
    }
    return { d: poli(pts), pontas: [] }
  }
  if (f === 'coracao') {
    return { d: `M${n(cx)} ${n(h * 0.3)}C${n(cx)} 0 0 0 0 ${n(h * 0.3)}C0 ${n(h * 0.6)} ${n(cx)} ${n(h * 0.8)} ${n(cx)} ${n(h)}C${n(cx)} ${n(h * 0.8)} ${n(w)} ${n(h * 0.6)} ${n(w)} ${n(h * 0.3)}C${n(w)} 0 ${n(cx)} 0 ${n(cx)} ${n(h * 0.3)}Z`, pontas: [] }
  }
  // Balão de fala: corpo arredondado com o rabinho embaixo, à esquerda.
  const bh = h * 0.78
  const r = Math.min(w * 0.22, bh * 0.4)
  return {
    d: `M${n(r)} 0H${n(w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(w)} ${n(r)}V${n(bh - r)}A${n(r)} ${n(r)} 0 0 1 ${n(w - r)} ${n(bh)}H${n(w * 0.42)}L${n(w * 0.2)} ${n(h)}L${n(w * 0.28)} ${n(bh)}H${n(r)}A${n(r)} ${n(r)} 0 0 1 0 ${n(bh - r)}V${n(r)}A${n(r)} ${n(r)} 0 0 1 ${n(r)} 0Z`,
    pontas: [],
  }
}

/** Como pintar: { preencher, contornar, juncao, ponta, traco } (cores ou null). */
export function pinturaDa(c) {
  const e = { ...PADRAO_FORMA, ...c }
  if (ehLinha(e.forma)) return { preencher: null, contornar: e.cor, juncao: 'round', ponta: e.forma === 'linha' ? 'round' : 'butt', corPonta: e.cor }
  const redonda = ['elipse', 'coracao', 'arredondado', 'balao'].includes(e.forma)
  return {
    preencher: e.estilo === 'contorno' ? null : e.estilo === 'ambos' ? e.corPreenchimento : e.cor,
    contornar: e.estilo === 'preenchido' ? null : e.cor,
    juncao: redonda ? 'round' : 'miter',
    ponta: 'butt',
    corPonta: e.cor,
  }
}

/** Pontas da linha do degradê (ângulo em graus, 0 = da esquerda para a direita), cobrindo a caixa L×A. */
export function linhaDoGradiente(angulo, L, A) {
  const a = (angulo * Math.PI) / 180
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const meia = (Math.abs(L * dx) + Math.abs(A * dy)) / 2
  return [L / 2 - dx * meia, A / 2 - dy * meia, L / 2 + dx * meia, A / 2 + dy * meia]
}

/** Desenha a forma no canvas, na caixa L×A a partir de (0, 0) do contexto atual. */
export function desenharForma(ctx, c, L, A) {
  const esp = Math.max(0.5, c.espessura ?? PADRAO_FORMA.espessura)
  const { d, pontas } = caminhoForma(c, L, A, esp)
  const t = pinturaDa(c)
  const caminho = new Path2D(d)
  ctx.save()
  if (t.preencher) {
    if (c.gradiente) {
      // Degradê: da cor do preenchimento até a segunda cor, no ângulo escolhido
      const [x1, y1, x2, y2] = linhaDoGradiente(c.anguloGradiente ?? 135, L, A)
      const g = ctx.createLinearGradient(x1, y1, x2, y2)
      g.addColorStop(0, t.preencher)
      g.addColorStop(1, c.corGradiente ?? '#ffffff')
      ctx.fillStyle = g
    } else ctx.fillStyle = t.preencher
    ctx.fill(caminho)
  }
  if (t.contornar) {
    ctx.strokeStyle = t.contornar
    ctx.lineWidth = esp
    ctx.lineJoin = t.juncao
    ctx.lineCap = t.ponta
    ctx.miterLimit = 10
    if (c.tracejado) ctx.setLineDash([esp * 2.5, esp * 2])
    ctx.stroke(caminho)
  }
  ctx.setLineDash([])
  ctx.fillStyle = t.corPonta
  for (const p of pontas) ctx.fill(new Path2D(p))
  ctx.restore()
}
