// Gera os ícones e a imagem de compartilhamento a partir do símbolo do favicon
// (o arquivo sobre a coluna, abaixo), renderizando no Chrome headless:
//   public/favicon.svg, favicon.ico (16/32/48), apple-touch-icon.png (180),
//   icone-192.png, icone-512.png e og.png (1200×630).
// Uso: node dev/gerar-icones.mjs  (rodar de novo quando a marca mudar)

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrirNavegador, esperar } from './navegador.mjs'

const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url))
const NOME = 'Fileosophy' // o mesmo de src/textos.js

// Favicon: um arquivo apoiado no capitel de uma coluna grega. Tudo em
// coordenadas pares na grade de 32, para cada borda cair num pixel inteiro
// em 16 px (a aba do navegador) e o desenho não borrar.
const simbolo = (fundo = '#0b0b0d', frente = '#ffffff') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="${fundo}"/>
  <path d="M8 2h10l6 6v8H8z" fill="${frente}"/>
  <path d="M18 2v6h6z" fill="${fundo}" opacity=".5"/>
  <path d="M12 8h4v2h-4zM12 12h8v2h-8z" fill="${fundo}"/>
  <path d="M4 18h24v2H4zM6 20h20v2H6zM8 22h4v4H8zM14 22h4v4h-4zM20 22h4v4h-4zM4 26h24v2H4zM2 28h28v2H2z" fill="${frente}"/>
</svg>`

const s = await abrirNavegador()
await s.enviar('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })

async function capturar(html, largura, altura) {
  await s.enviar('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: false })
  await s.avaliar(`document.open(); document.write(${JSON.stringify(html)}); document.close()`)
  await s.avaliar('document.fonts.ready.then(() => true)')
  await esperar(150)
  const { data } = await s.enviar('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: largura, height: altura, scale: 1 } })
  return Buffer.from(data, 'base64')
}

const icone = (lado, margem = 0, fundoPagina = 'transparent') =>
  capturar(`<html><body style="margin:0;background:${fundoPagina}"><div style="width:${lado}px;height:${lado}px;padding:${margem}px;box-sizing:border-box">${simbolo().replace('<svg ', `<svg width="${lado - 2 * margem}" height="${lado - 2 * margem}" `)}</div></body></html>`, lado, lado)

writeFileSync(join(PUBLICO, 'favicon.svg'), simbolo())
const png = {}
for (const lado of [16, 32, 48, 192, 512]) png[lado] = await icone(lado)
writeFileSync(join(PUBLICO, 'icone-192.png'), png[192])
writeFileSync(join(PUBLICO, 'icone-512.png'), png[512])
// Apple: sem transparência (o iOS pinta de preto) — fundo branco com margem.
writeFileSync(join(PUBLICO, 'apple-touch-icon.png'), await icone(180, 18, '#ffffff'))

// favicon.ico com PNGs embutidos (16, 32, 48).
const tamanhos = [16, 32, 48]
const cabecalho = 6 + 16 * tamanhos.length
const ico = Buffer.alloc(cabecalho + tamanhos.reduce((t, l) => t + png[l].length, 0))
ico.writeUInt16LE(1, 2)
ico.writeUInt16LE(tamanhos.length, 4)
let pos = cabecalho
tamanhos.forEach((l, i) => {
  const e = 6 + i * 16
  ico[e] = l
  ico[e + 1] = l
  ico.writeUInt16LE(1, e + 4)
  ico.writeUInt16LE(32, e + 6)
  ico.writeUInt32LE(png[l].length, e + 8)
  ico.writeUInt32LE(pos, e + 12)
  png[l].copy(ico, pos)
  pos += png[l].length
})
writeFileSync(join(PUBLICO, 'favicon.ico'), ico)

// Imagem de compartilhamento (WhatsApp, X, LinkedIn…): 1200×630, com a logo
// Atlas (a mesma do cabeçalho) pintada em claro por máscara.
const ATLAS = 'data:image/svg+xml;base64,' + readFileSync(join(PUBLICO, 'logos/logo-atlas.svg')).toString('base64')
const og = await capturar(
  `<html><head><style>
    body{margin:0;width:1200px;height:630px;background:#0b0b0d;color:#f4f5f6;font-family:"Segoe UI",system-ui,sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;box-sizing:border-box}
    .marca{display:flex;align-items:center;gap:22px;font-size:46px;font-weight:800;letter-spacing:-1px}
    .atlas{width:${Math.round(104 * 375 / 663)}px;height:104px;background:#f4f5f6;-webkit-mask:url(${ATLAS}) center/contain no-repeat;mask:url(${ATLAS}) center/contain no-repeat}
    h1{font-size:76px;line-height:1.04;letter-spacing:-2.5px;margin:0;font-weight:800;max-width:980px}
    h1 span{color:#8b909b}
    .cats{display:flex;gap:14px;flex-wrap:wrap}
    .cats span{border:1px solid #33363e;border-radius:999px;padding:10px 22px;font-size:26px;color:#dfe1e5}
  </style></head><body>
    <div class="marca"><span class="atlas"></span>${NOME}</div>
    <h1>Tudo o que você faz com arquivos, <span>num só lugar</span></h1>
    <div class="cats"><span>Vídeo</span><span>Áudio</span><span>Imagens</span><span>PDF</span><span>Documentos</span><span>Compactados</span></div>
  </body></html>`,
  1200,
  630,
)
writeFileSync(join(PUBLICO, 'og.png'), og)

await s.fechar()
console.log('Ícones e og.png gerados em public/.')
