/**
 * PDF → SVG, no navegador. Cada página vira um SVG com a página desenhada
 * (imagem PNG embutida, na resolução escolhida) e, por cima, o texto do
 * PDF transparente, no mesmo lugar: dá para selecionar, copiar e buscar.
 * Não é um SVG "vetorial puro": as formas da página estão na imagem.
 */
import { semExtensao } from '../../../nucleo/arquivos'
import { ErroAmigavel, cancelado } from '../../../nucleo/tarefa'
import { abrirLeitura, lerIntervalos, obterPdfjs } from '../index'
import { xml } from './pacote'
import { t } from '../../../i18n/index.js'

const n = (v) => String(Math.round(v * 100) / 100)

async function emBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Devolve [{ nome, blob, detalhe }], um SVG por página. */
export async function pdfParaSvg(arquivo, { dpi = 150, paginas = '' } = {}, { progresso, sinal } = {}) {
  const { Util } = await obterPdfjs()
  const doc = await abrirLeitura(arquivo)
  try {
    const lista = String(paginas).trim() ? lerIntervalos(paginas, doc.numPages) : Array.from({ length: doc.numPages }, (_, i) => i + 1)
    if (lista.length > 300) throw new ErroAmigavel(t('Muitas páginas de uma vez (máximo de {maximo}). Escolha um intervalo.', { maximo: 300 }))
    const base = semExtensao(arquivo.name)
    const digitos = String(doc.numPages).length
    const saida = []
    for (let i = 0; i < lista.length; i += 1) {
      cancelado(sinal)
      const pg = await doc.getPage(lista[i])
      const vp = pg.getViewport({ scale: 1 })
      const escala = dpi / 72
      const vr = pg.getViewport({ scale: escala })
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(vr.width))
      c.height = Math.max(1, Math.round(vr.height))
      const ctx = c.getContext('2d', { alpha: false })
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, c.width, c.height)
      await pg.render({ canvasContext: ctx, canvas: c, viewport: vr }).promise
      const png = await new Promise((ok) => c.toBlob(ok, 'image/png'))
      c.width = 0

      const conteudo = await pg.getTextContent()
      const textos = []
      for (const it of conteudo.items) {
        if (!it.str?.trim()) continue
        const tx = Util.transform(vp.transform, it.transform)
        const tamanho = Math.hypot(tx[2], tx[3])
        if (!(tamanho > 0)) continue
        const angulo = (Math.atan2(tx[1], tx[0]) * 180) / Math.PI
        const largura = it.width > 0 ? it.width : 0
        const giro = Math.abs(angulo) > 0.01 ? ` rotate(${n(angulo)})` : ''
        textos.push(`<text transform="translate(${n(tx[4])} ${n(tx[5])})${giro}" font-size="${n(tamanho)}"${largura > 0 ? ` textLength="${n(largura)}" lengthAdjust="spacingAndGlyphs"` : ''}>${xml(it.str)}</text>`)
      }
      pg.cleanup()

      const w = vp.width
      const h = vp.height
      const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n(w)}pt" height="${n(h)}pt" viewBox="0 0 ${n(w)} ${n(h)}"><image x="0" y="0" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none" xlink:href="data:image/png;base64,${await emBase64(png)}"/>${
        textos.length ? `<g fill="#000000" fill-opacity="0" font-family="sans-serif" xml:space="preserve">${textos.join('')}</g>` : ''
      }</svg>`
      saida.push({
        nome: `${base}${lista.length > 1 || doc.numPages > 1 ? `-${t('pagina')}-${String(lista[i]).padStart(digitos, '0')}` : ''}.svg`,
        blob: new Blob([svg], { type: 'image/svg+xml' }),
        detalhe: textos.length ? t('Página + texto selecionável') : t('Página (sem texto)'),
      })
      progresso?.((i + 1) / lista.length, t('Convertendo página {n} de {total}', { n: i + 1, total: lista.length }))
    }
    return saida
  } finally {
    doc.destroy()
  }
}
