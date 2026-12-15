/**
 * Extrair as imagens de um PDF no tamanho em que estão guardadas (não é uma
 * foto da página):
 *   - foto JPEG em RGB ou cinza sai com os bytes originais, sem recomprimir;
 *   - o resto (PNG/Flate, JPEG 2000, JBIG2, CMYK, com transparência…) vai
 *     para um PDF de uma página do tamanho exato da imagem e o pdf.js o
 *     desenha pixel a pixel, com a transparência; sai em PNG, sem perdas.
 * A mesma imagem usada em várias páginas sai uma vez só.
 */
import { cancelado, ErroAmigavel } from '../../nucleo/tarefa'
import { abrirEdicao, abrirLeitura, obterPdfLib } from './index'
import { t } from '../../i18n/index.js'

const nomeDe = (v) => v?.asString?.() ?? ''

/** Imagens do PDF na ordem das páginas, cada uma uma vez: [{ obj, pagina }]. */
async function listarImagens(doc) {
  const { PDFName, PDFDict, PDFRawStream, PDFStream, PDFRef, PDFBool } = await obterPdfLib()
  const ctx = doc.context
  const vistas = new Set()
  const lista = []
  const visitar = (recursos, pagina, pilha) => {
    if (!(recursos instanceof PDFDict)) return
    const xobjs = ctx.lookup(recursos.get(PDFName.of('XObject')))
    if (!(xobjs instanceof PDFDict)) return
    for (const [, ref] of xobjs.entries()) {
      const obj = ctx.lookup(ref)
      if (!(obj instanceof PDFRawStream || obj instanceof PDFStream)) continue
      const chave = ref instanceof PDFRef ? String(ref) : null
      const tipo = nomeDe(obj.dict.get(PDFName.of('Subtype')))
      if (tipo === '/Image') {
        if (chave && vistas.has(chave)) continue
        if (chave) vistas.add(chave)
        // Máscara de recorte (só forma, sem cor): não é uma imagem para guardar.
        if (ctx.lookup(obj.dict.get(PDFName.of('ImageMask'))) === PDFBool.True) continue
        lista.push({ obj, pagina })
      } else if (tipo === '/Form' && chave && !pilha.has(chave)) {
        pilha.add(chave)
        visitar(ctx.lookup(obj.dict.get(PDFName.of('Resources'))), pagina, pilha)
        pilha.delete(chave)
      }
    }
  }
  doc.getPages().forEach((pg, i) => visitar(pg.node.Resources(), i + 1, new Set()))
  return lista
}

/** JPEG que pode sair como está (RGB ou cinza, sem máscara nem /Decode). */
async function jpegDireto(obj, ctx) {
  const { PDFName, PDFArray } = await obterPdfLib()
  const d = obj.dict
  let filtro = d.get(PDFName.of('Filter'))
  if (filtro instanceof PDFArray) filtro = filtro.size() === 1 ? filtro.get(0) : null
  if (nomeDe(ctx.lookup(filtro)) !== '/DCTDecode') return false
  if (d.has(PDFName.of('SMask')) || d.has(PDFName.of('Mask')) || d.has(PDFName.of('Decode'))) return false
  const cs = ctx.lookup(d.get(PDFName.of('ColorSpace')))
  if (['/DeviceRGB', '/DeviceGray'].includes(nomeDe(cs))) return true
  if (cs instanceof PDFArray && nomeDe(cs.get(0)) === '/ICCBased') {
    const n = ctx.lookup(cs.get(1))?.dict?.get(PDFName.of('N'))?.asNumber?.()
    return n === 1 || n === 3
  }
  return false
}

const numero = (v) => v?.asNumber?.() ?? 0

async function resumo(bytes) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-1', bytes))
  return [...h].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const pngDe = (canvas) => new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error('PNG'))), 'image/png'))

/**
 * Extrai as imagens de um PDF. `minimo`: pula as que têm os dois lados abaixo
 * disso (ícones e enfeites). Devolve [{ blob, pagina, largura, altura, original }]
 * (original = JPEG com os bytes do arquivo).
 */
export async function extrairImagens(arquivo, { minimo = 0 } = {}, { progresso = () => {}, sinal } = {}) {
  const { PDFDocument, PDFName, PDFObjectCopier } = await obterPdfLib()
  const doc = await abrirEdicao(arquivo)
  const ctx = doc.context
  const todas = await listarImagens(doc)
  const lista = todas.filter(({ obj }) => Math.max(numero(ctx.lookup(obj.dict.get(PDFName.of('Width')))), numero(ctx.lookup(obj.dict.get(PDFName.of('Height'))))) >= minimo)
  if (!todas.length) throw new ErroAmigavel(t('Este PDF não tem imagens guardadas nele. Se as páginas são digitalizadas, cada página inteira é uma imagem: use “PDF para JPG” no conversor.'))
  if (!lista.length) throw new ErroAmigavel(t('Este PDF só tem imagens pequenas (abaixo de {minimo} px). Desmarque “Ignorar imagens pequenas” para extraí-las.', { minimo }))

  const saida = []
  const iguais = new Set()
  const paraDesenhar = []
  for (const item of lista) {
    cancelado(sinal)
    const w = numero(ctx.lookup(item.obj.dict.get(PDFName.of('Width'))))
    const h = numero(ctx.lookup(item.obj.dict.get(PDFName.of('Height'))))
    if (!w || !h) continue
    const bruto = item.obj.getContents()
    const chave = `${await resumo(bruto)}:${w}x${h}`
    if (iguais.has(chave)) continue
    iguais.add(chave)
    const registro = { pagina: item.pagina, largura: w, altura: h, ordem: saida.length }
    saida.push(registro)
    if (await jpegDireto(item.obj, ctx)) {
      registro.blob = new Blob([bruto], { type: 'image/jpeg' })
      registro.original = true
    } else paraDesenhar.push({ ...item, registro })
  }

  if (paraDesenhar.length) {
    // Um PDF com uma página do tamanho de cada imagem (1 ponto = 1 pixel).
    const novo = await PDFDocument.create()
    const copiador = PDFObjectCopier.for(ctx, novo.context)
    for (const { obj, registro } of paraDesenhar) {
      const ref = novo.context.register(copiador.copy(obj))
      const pg = novo.addPage([registro.largura, registro.altura])
      pg.node.setXObject(PDFName.of('Im'), ref)
      pg.node.addContentStream(novo.context.register(novo.context.flateStream(`q ${registro.largura} 0 0 ${registro.altura} 0 0 cm /Im Do Q`)))
    }
    const leitura = await abrirLeitura(await novo.save())
    try {
      for (const [i, { registro }] of paraDesenhar.entries()) {
        cancelado(sinal)
        progresso((i + 1) / paraDesenhar.length, t('Imagem {n} de {total}', { n: i + 1, total: paraDesenhar.length }))
        const pagina = await leitura.getPage(i + 1)
        const viewport = pagina.getViewport({ scale: 1 })
        const canvas = document.createElement('canvas')
        canvas.width = registro.largura
        canvas.height = registro.altura
        // Fundo transparente: a imagem com máscara sai com a transparência.
        await pagina.render({ canvasContext: canvas.getContext('2d'), canvas, viewport, background: 'rgba(0,0,0,0)' }).promise
        pagina.cleanup()
        registro.blob = await pngDe(canvas)
        canvas.width = 0
      }
    } finally {
      leitura.destroy()
    }
  }
  return saida.filter((r) => r.blob)
}
