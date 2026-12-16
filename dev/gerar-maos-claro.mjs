// Abertura no tema claro: as mãos e o arquivo de dev/arte/maos-claro.png (a
// arte que o usuário escolheu), limpos e separados em três camadas para a
// cena animar cada uma (componentes/inicio/Criacao.jsx).
//
//   node dev/gerar-maos-claro.mjs
//
// 1. LIMPEZA: os dedos da arte têm um "fantasma" (linhas fracas, quase
//    transparentes, correndo ao lado dos contornos, e um leque na ponta do
//    indicador direito). Apagar pixel a pixel quebra as linhas boas (viram
//    tracejado); por isso o que é fraco CLAREIA aos poucos (curva), e o que é
//    forte fica igual. O arquivo, que é cinza por ser semitransparente, fica
//    de fora.
// 2. CAMADAS: mão esquerda, arquivo e mão direita, recortadas nas colunas do
//    vão entre os dedos e o arquivo, em WebP com transparência.
// 3. DADOS: onde cada camada fica, em % do recorte total (criacaoClaroDados.js).

import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
// pngjs vem junto com o qrcode (dependência do site); só este script o usa.
const { PNG } = require('pngjs')

const ENTRADA = join(RAIZ, 'dev/arte/maos-claro.png')
const PASTA = join(RAIZ, 'src/componentes/inicio')

/** Caixa do arquivo na arte (px): fica fora da limpeza. */
const ARQ = { x0: 627, y0: 300, x1: 755, y1: 495 }
/** Colunas do vão: até CORTE_ESQ é a mão esquerda, a partir de CORTE_DIR a direita. */
const CORTE_ESQ = 618
const CORTE_DIR = 756
/** Limpeza: abaixo de BAIXO some, acima de ALTO fica igual, no meio clareia (CURVA). */
const BAIXO = 55
const ALTO = 165
const CURVA = 1.8

const png = PNG.sync.read(readFileSync(ENTRADA))
const { width: w, height: h, data } = png

// 1. limpeza
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    if (x >= ARQ.x0 && x <= ARQ.x1 && y >= ARQ.y0 && y <= ARQ.y1) continue
    const i = (y * w + x) * 4
    const a = data[i + 3]
    if (!a || a >= ALTO) continue
    const k = Math.max(0, (a - BAIXO) / (ALTO - BAIXO))
    data[i + 3] = Math.round(a * k ** CURVA)
  }

// 2. caixas de cada camada (só o que aparece)
function caixa(x0, x1, y0 = 0, y1 = h - 1) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -1
  let maxY = -1
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      if (data[(y * w + x) * 4 + 3] > 8) {
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}
// nada das mãos pode cair dentro do vão (senão o corte as mutilaria)
for (const [x0, x1] of [
  [CORTE_ESQ + 1, ARQ.x0 - 1],
  [ARQ.x1 + 1, CORTE_DIR - 1],
]) {
  if (x1 < x0) continue
  for (let y = 0; y < h; y++)
    for (let x = x0; x <= x1; x++) if ((y < ARQ.y0 || y > ARQ.y1) && data[(y * w + x) * 4 + 3] > 40) throw new Error(`há traço da mão no vão (${x}, ${y})`)
}
const camadas = {
  maoEsq: caixa(0, CORTE_ESQ),
  arquivo: caixa(CORTE_ESQ + 1, CORTE_DIR - 1, ARQ.y0 - 10, ARQ.y1 + 10),
  maoDir: caixa(CORTE_DIR, w - 1),
}
const tudo = (() => {
  const c = Object.values(camadas)
  const x0 = Math.min(...c.map((k) => k.x))
  const y0 = Math.min(...c.map((k) => k.y))
  return { x: x0, y: y0, w: Math.max(...c.map((k) => k.x + k.w)) - x0, h: Math.max(...c.map((k) => k.y + k.h)) - y0 }
})()

// 3. WebP com transparência
const { default: encode, init } = await import('@jsquash/webp/encode.js')
const wasm = await WebAssembly.compile(readFileSync(require.resolve('@jsquash/webp/codec/enc/webp_enc_simd.wasm')))
await init(wasm)

const nomes = { maoEsq: 'claro-mao-esq.webp', arquivo: 'claro-arquivo.webp', maoDir: 'claro-mao-dir.webp' }
const pct = (v, total) => +((v / total) * 100).toFixed(3)
const dados = {}
for (const [nome, c] of Object.entries(camadas)) {
  const px = new Uint8ClampedArray(c.w * c.h * 4)
  for (let y = 0; y < c.h; y++) px.set(data.subarray(((c.y + y) * w + c.x) * 4, ((c.y + y) * w + c.x + c.w) * 4), y * c.w * 4)
  const webp = await encode({ data: px, width: c.w, height: c.h }, { quality: 92, alpha_quality: 100 })
  writeFileSync(join(PASTA, nomes[nome]), Buffer.from(webp))
  dados[nome] = { x: pct(c.x - tudo.x, tudo.w), y: pct(c.y - tudo.y, tudo.h), w: pct(c.w, tudo.w), h: pct(c.h, tudo.h) }
  console.log(nome, `${c.w}×${c.h}`, `${(webp.byteLength / 1024).toFixed(1)} kB`)
}

writeFileSync(
  join(PASTA, 'criacaoClaroDados.js'),
  `// GERADO por dev/gerar-maos-claro.mjs a partir de dev/arte/maos-claro.png. Não edite à mão.
// Cada camada em % do recorte total (proporção ${tudo.w}:${tudo.h}).
export const PROPORCAO = ${+(tudo.w / tudo.h).toFixed(4)}
export const CAMADAS = ${JSON.stringify(dados)}
`,
)
console.log('recorte total', `${tudo.w}×${tudo.h}`)
