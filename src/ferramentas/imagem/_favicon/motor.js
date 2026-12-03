/*
 * Favicon: o documento é um quadrado de LADO_DOC px (as mesmas camadas do
 * editor de imagem). Tudo o que se vê na prévia e tudo o que é exportado sai
 * da MESMA imagem-mestre, reduzida com média de verdade (metade por metade):
 * o 16 px da aba simulada é o mesmo 16 px do arquivo.
 */
import { reduzir } from '../../../motores/imagem/efeitos'
import { caminhoForma, linhaDoGradiente, pinturaDa } from '../_editor/formas'

export const LADO_DOC = 512
export const TAMANHOS_FAVICON = [16, 32, 48, 64, 128, 180, 192, 512]
/** Para que serve cada tamanho (dica no painel). */
export const USO_TAMANHO = {
  16: 'aba do navegador',
  32: 'aba em telas nítidas',
  48: 'atalho do Windows',
  64: 'atalhos, ICO grande',
  128: 'atalhos grandes',
  180: 'iPhone e iPad',
  192: 'Android',
  512: 'Android e PWA',
}

const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))

/** A mestre no tamanho `lado` (reduz com média; aumenta suavizado). */
export function tamanhoDe(mestre, lado) {
  if (!mestre) return null
  if (mestre.width === lado && mestre.height === lado) return mestre
  if (lado < mestre.width) return reduzir(mestre, lado, lado)
  const c = novo(lado, lado)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(mestre, 0, 0, lado, lado)
  return c
}

/** Ícone da Apple (180 px): sem transparência (o iOS pinta de preto o que é transparente) e sem cantos (o iOS arredonda). */
export function iconeApple(mestre, fundo, lado = 180) {
  const c = novo(lado, lado)
  const ctx = c.getContext('2d')
  ctx.fillStyle = fundo
  ctx.fillRect(0, 0, lado, lado)
  ctx.drawImage(tamanhoDe(mestre, lado), 0, 0)
  return c
}

/** Ícone "maskable" do Android: o desenho dentro da área segura (80%), com fundo de cor (o sistema recorta em círculo, gota etc.). */
export function iconeMascaravel(mestre, fundo, lado = 512) {
  const c = novo(lado, lado)
  const ctx = c.getContext('2d')
  ctx.fillStyle = fundo
  ctx.fillRect(0, 0, lado, lado)
  const d = Math.round(lado * 0.8)
  ctx.drawImage(tamanhoDe(mestre, d), Math.round((lado - d) / 2), Math.round((lado - d) / 2))
  return c
}

const paraPng = (c) => c.convertToBlob({ type: 'image/png' })

/** .ico com imagens PNG embutidas (formato aceito desde o Windows Vista e por todos os navegadores). */
export async function montarIco(pngs) {
  const dados = await Promise.all(pngs.map(async ({ lado, blob }) => ({ lado, bytes: new Uint8Array(await blob.arrayBuffer()) })))
  const cabecalho = 6 + 16 * dados.length
  const total = cabecalho + dados.reduce((s, d) => s + d.bytes.length, 0)
  const saida = new Uint8Array(total)
  const v = new DataView(saida.buffer)
  v.setUint16(2, 1, true) // tipo: ícone
  v.setUint16(4, dados.length, true)
  let deslocamento = cabecalho
  dados.forEach((d, i) => {
    const e = 6 + i * 16
    saida[e] = d.lado >= 256 ? 0 : d.lado
    saida[e + 1] = d.lado >= 256 ? 0 : d.lado
    v.setUint16(e + 4, 1, true) // planos
    v.setUint16(e + 6, 32, true) // bits por pixel
    v.setUint32(e + 8, d.bytes.length, true)
    v.setUint32(e + 12, deslocamento, true)
    saida.set(d.bytes, deslocamento)
    deslocamento += d.bytes.length
  })
  return new Blob([saida], { type: 'image/x-icon' })
}

/** As tags para o <head> (só as dos arquivos gerados). */
export function codigoHtml({ svg, pngs, apple, android, tema }) {
  return [
    svg ? '<link rel="icon" href="/favicon.svg" type="image/svg+xml">' : null,
    '<link rel="icon" href="/favicon.ico" sizes="any">',
    ...pngs.filter((l) => l <= 128).map((l) => `<link rel="icon" type="image/png" sizes="${l}x${l}" href="/favicon-${l}x${l}.png">`),
    apple ? '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">' : null,
    android ? '<link rel="manifest" href="/site.webmanifest">' : null,
    tema ? `<meta name="theme-color" content="${tema}">` : null,
  ]
    .filter(Boolean)
    .join('\n')
}

/* ─── SVG (só quando o desenho é todo vetorial: formas e ícones) ───────── */

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const num = (v) => Math.round(v * 100) / 100

/** O SVG de um ícone da biblioteca (desenho do lucide, 24×24). */
export function svgDoIcone(dados, { cor = '#ffffff', espessura = 2, preenchido = false } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${preenchido ? esc(cor) : 'none'}" stroke="${esc(cor)}" stroke-width="${num(espessura)}" stroke-linecap="round" stroke-linejoin="round">${corpoDoIcone(dados)}</svg>`
}
function corpoDoIcone(dados) {
  return dados.node.map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`).join('')
}

/** SVG (texto) → PNG quadrado de `lado` px. */
export async function rasterizarSvgTexto(svg, lado = 1024) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const c = novo(lado, lado)
    c.getContext('2d').drawImage(img, 0, 0, lado, lado)
    return await paraPng(c)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Por que o SVG não dá (ou null, se dá). */
export function motivoSemSvg(camadas, { baseVisivel }) {
  if (baseVisivel) return 'a imagem de fundo é uma foto'
  const vis = camadas.filter((c) => c.visivel !== false)
  if (!vis.length) return 'não há nada desenhado'
  for (const c of vis) {
    if (c.mistura && c.mistura !== 'normal') return 'há camada com mesclagem'
    if (c.cantos) return 'há camada distorcida'
    if (c.sombraCamada) return 'há camada com sombra'
    if (c.tipo === 'forma') continue
    if (c.tipo === 'imagem' && c.icone && !c.recorte && !c.semFundo && !c.ajustes && !(c.efeitos ?? []).length) continue
    return c.tipo === 'texto' ? 'há texto (a fonte pode não existir em outros aparelhos)' : 'há imagem, desenho ou efeito'
  }
  return null
}

/** O documento como SVG (formas e ícones), ou null se não for todo vetorial. */
export function svgDoDocumento(camadas, { baseVisivel, icones }) {
  if (motivoSemSvg(camadas, { baseVisivel })) return null
  const L0 = LADO_DOC
  const partes = []
  const defs = []
  for (const c of camadas) {
    if (c.visivel === false) continue
    const L = c.w * L0
    const A = c.h * L0
    const giro = c.girar ? ` rotate(${num(c.girar)} ${num(L / 2)} ${num(A / 2)})` : ''
    const espelho = c.espelharH || c.espelharV ? ` translate(${c.espelharH ? num(L) : 0} ${c.espelharV ? num(A) : 0}) scale(${c.espelharH ? -1 : 1} ${c.espelharV ? -1 : 1})` : ''
    const abre = `<g transform="translate(${num(c.x * L0)} ${num(c.y * L0)})${giro}${espelho}"${(c.opacidade ?? 1) < 1 ? ` opacity="${num(c.opacidade)}"` : ''}>`
    if (c.tipo === 'forma') {
      const esp = Math.max(0.5, c.espessura ?? 8)
      const { d, pontas } = caminhoForma(c, L, A, esp)
      const t = pinturaDa(c)
      let fill = t.preencher ?? 'none'
      if (t.preencher && c.gradiente) {
        const id = `g${defs.length}`
        const [x1, y1, x2, y2] = linhaDoGradiente(c.anguloGradiente ?? 135, L, A)
        defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}"><stop offset="0" stop-color="${esc(t.preencher)}"/><stop offset="1" stop-color="${esc(c.corGradiente ?? '#ffffff')}"/></linearGradient>`)
        fill = `url(#${id})`
      }
      const traco = t.contornar ? ` stroke="${esc(t.contornar)}" stroke-width="${num(esp)}" stroke-linejoin="${t.juncao}" stroke-linecap="${t.ponta}" stroke-miterlimit="10"${c.tracejado ? ` stroke-dasharray="${num(esp * 2.5)} ${num(esp * 2)}"` : ''}` : ''
      partes.push(`${abre}<path d="${d}" fill="${esc(fill)}"${traco}/>${pontas.map((p) => `<path d="${p}" fill="${esc(t.corPonta)}"/>`).join('')}</g>`)
    } else {
      const ic = icones?.[c.icone.id]
      if (!ic) return null
      const k = L / 24
      const ky = A / 24
      partes.push(
        `${abre}<g transform="scale(${num(k)} ${num(ky)})" fill="${c.icone.preenchido ? esc(c.icone.cor) : 'none'}" stroke="${esc(c.icone.cor)}" stroke-width="${num(c.icone.espessura ?? 2)}" stroke-linecap="round" stroke-linejoin="round">${corpoDoIcone(ic)}</g></g>`,
      )
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L0} ${L0}" width="${L0}" height="${L0}">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${partes.join('')}</svg>`
}

/**
 * Todos os arquivos, a partir da mestre:
 * { lados: [px escolhidos], fundoApple, nome, curto, tema, fundoApp, svg, extra: [{ lado }] }
 */
export async function gerarPacote(mestre, o, progresso) {
  const itens = []
  const pngs = {}
  const lados = [...new Set([16, 32, 48, ...o.lados])].sort((a, b) => a - b)
  let feitos = 0
  const passo = () => progresso?.((feitos += 1) / (lados.length + 4), 'Gerando os ícones')
  for (const lado of lados) {
    pngs[lado] = await paraPng(tamanhoDe(mestre, lado))
    passo()
  }
  const ico = await montarIco([16, 32, 48].map((lado) => ({ lado, blob: pngs[lado] })))
  if (o.svg) itens.push({ nome: 'favicon.svg', blob: new Blob([o.svg], { type: 'image/svg+xml' }), detalhe: 'vetorial (navegadores modernos)' })
  itens.push({ nome: 'favicon.ico', blob: ico, detalhe: '16, 32 e 48 px' })
  for (const lado of lados) {
    if (lado === 180 || lado === 192 || lado === 512) continue
    if (!o.lados.includes(lado) && lado !== 16 && lado !== 32) continue
    itens.push({ nome: `favicon-${lado}x${lado}.png`, blob: pngs[lado], detalhe: USO_TAMANHO[lado] })
  }
  const apple = o.lados.includes(180)
  if (apple) itens.push({ nome: 'apple-touch-icon.png', blob: await paraPng(iconeApple(mestre, o.fundoApple)), detalhe: '180 px, com fundo (iPhone e iPad)' })
  passo()
  const android = o.lados.includes(192) || o.lados.includes(512)
  if (o.lados.includes(192)) itens.push({ nome: 'android-chrome-192x192.png', blob: pngs[192] ?? (await paraPng(tamanhoDe(mestre, 192))) })
  if (o.lados.includes(512)) itens.push({ nome: 'android-chrome-512x512.png', blob: pngs[512] ?? (await paraPng(tamanhoDe(mestre, 512))) })
  if (android) itens.push({ nome: 'android-chrome-maskable-512x512.png', blob: await paraPng(iconeMascaravel(mestre, o.fundoApp)), detalhe: 'ícone adaptável (o Android recorta em círculo, gota…)' })
  passo()
  for (const lado of o.extras ?? []) {
    if (pngs[lado] || lado < 8 || lado > 2048) continue
    itens.push({ nome: `favicon-${lado}x${lado}.png`, blob: await paraPng(tamanhoDe(mestre, lado)), detalhe: 'tamanho personalizado' })
  }
  if (android) {
    const nome = o.nome?.trim() || 'Meu site'
    const manifesto = {
      name: nome,
      short_name: (o.curto?.trim() || nome).slice(0, 12),
      icons: [
        ...(o.lados.includes(192) ? [{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }] : []),
        ...(o.lados.includes(512) ? [{ src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }] : []),
        { src: '/android-chrome-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      theme_color: o.tema,
      background_color: o.fundoApp,
      display: 'standalone',
    }
    itens.push({ nome: 'site.webmanifest', blob: new Blob([JSON.stringify(manifesto, null, 2)], { type: 'application/manifest+json' }) })
  }
  const html = codigoHtml({ svg: Boolean(o.svg), pngs: lados.filter((l) => l === 16 || l === 32 || (o.lados.includes(l) && l <= 128)), apple, android, tema: o.tema })
  const instrucoes = `<!-- Favicon gerado no hipotetic. Coloque os arquivos na raiz do site (a mesma pasta do index.html)\n     e cole estas linhas dentro do <head> de cada página: -->\n${html}\n`
  itens.push({ nome: 'favicon-head.html', blob: new Blob([instrucoes], { type: 'text/html' }), detalhe: 'as tags para colar no <head>' })
  passo()
  return { itens, html }
}

/* ─── Legibilidade (ferramenta Revisar) ─────────────────────────────────── */

const luminancia = ([r, g, b]) => {
  const c = (v) => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
}
const razao = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

/**
 * Como o favicon se sai pequeno: quanto do quadrado de 16 px ele ocupa e o
 * contraste (WCAG) da cor média do desenho com a aba clara e a escura.
 */
export function analisarFavicon(mestre) {
  if (!mestre) return null
  const ler = (lado) => tamanhoDe(mestre, lado).getContext('2d', { willReadFrequently: true }).getImageData(0, 0, lado, lado).data
  const d16 = ler(16)
  let cheios = 0
  for (let i = 3; i < d16.length; i += 4) if (d16[i] > 128) cheios += 1
  const d32 = ler(32)
  const contraste = (fundo) => {
    const soma = [0, 0, 0]
    let n = 0
    for (let i = 0; i < d32.length; i += 4) {
      const a = d32[i + 3] / 255
      if (a < 0.3) continue
      for (let k = 0; k < 3; k += 1) soma[k] += d32[i + k] * a + fundo[k] * (1 - a)
      n += 1
    }
    if (!n) return 1
    return Math.round(razao(luminancia(soma.map((v) => v / n)), luminancia(fundo)) * 10) / 10
  }
  return { cobertura: cheios / 256, claro: contraste([255, 255, 255]), escuro: contraste([53, 54, 58]) }
}
