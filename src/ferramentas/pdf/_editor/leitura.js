/**
 * Leitura dos PDFs abertos no editor, com cache:
 *   - pdf.js (desenhar as páginas, texto, campos de formulário);
 *   - pdf-lib (o conteúdo de cada página: o que dá para editar);
 *   - páginas "limpas": a página sem os textos/imagens que foram tirados,
 *     desenhada pelo pdf.js — a prévia é o próprio PDF que vai sair.
 * Nada é guardado para todas as páginas de uma vez: só as que se olham.
 */
import { abrirEdicao, abrirLeitura, obterPdfjs, obterPdfLib } from '../../../motores/pdf'
import { analisarPagina, isolarImagem, limparPagina } from '../../../motores/pdf/conteudo'
import { blocosDaPagina, itensInclinados } from '../../../motores/pdf/blocos'
import { m } from '../../../i18n/index.js'

/* pdf-lib, um por arquivo (carregado só quando se edita algo da página). */
const edicoes = new WeakMap()
export function edicaoDe(arquivo) {
  if (!edicoes.has(arquivo)) {
    edicoes.set(arquivo, abrirEdicao(arquivo))
    edicoes.get(arquivo).catch(() => edicoes.delete(arquivo))
  }
  return edicoes.get(arquivo)
}

const analises = new WeakMap()
/** Análise do conteúdo (motores/pdf/conteudo.js) da página `indice`. */
export async function analiseDe(arquivo, indice) {
  let mapa = analises.get(arquivo)
  if (!mapa) analises.set(arquivo, (mapa = new Map()))
  if (!mapa.has(indice)) {
    mapa.set(
      indice,
      edicaoDe(arquivo).then((doc) => analisarPagina(doc.getPage(indice))),
    )
    mapa.get(indice).catch(() => mapa.delete(indice))
  }
  return mapa.get(indice)
}

/** Retângulo do PDF [x0, y0, x1, y1] → na página como aparece (o pdf.js 6 só converte pontos). */
export function retanguloNaVista(vp, [x0, y0, x1, y1]) {
  const [a, b] = vp.convertToViewportPoint(x0, y0)
  const [c, d] = vp.convertToViewportPoint(x1, y1)
  return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]
}

const textos = new WeakMap()
/** Itens de texto do pdf.js (cache por documento). */
export async function textoDe(doc, indice) {
  let mapa = textos.get(doc)
  if (!mapa) textos.set(doc, (mapa = new Map()))
  if (!mapa.has(indice)) {
    mapa.set(
      indice,
      doc.getPage(indice + 1).then(async (p) => {
        const c = await p.getTextContent()
        const vp = p.getViewport({ scale: 1 })
        // paraVista: retângulo do PDF → página como aparece (com o /Rotate dela), em pontos.
        return { itens: c.items, vista: p.view, rotacao: p.rotate, paraVista: (r) => retanguloNaVista(vp, r) }
      }),
    )
  }
  return mapa.get(indice)
}

const estruturas = new WeakMap()
/**
 * Tudo o que a página tem para editar: blocos de texto, imagens e o texto
 * inclinado (só para explicar por que não dá). Posições na página como
 * aparece sem o giro do editor.
 */
export async function estruturaDe(arquivo, doc, indice) {
  let mapa = estruturas.get(arquivo)
  if (!mapa) estruturas.set(arquivo, (mapa = new Map()))
  if (!mapa.has(indice)) {
    mapa.set(
      indice,
      (async () => {
        const [{ itens, vista, rotacao }, analise] = await Promise.all([textoDe(doc, indice), analiseDe(arquivo, indice).catch(() => null)])
        const vx = (x) => x - vista[0]
        const vy = (y) => vista[3] - y
        const imagens = (analise?.imagens ?? []).map((im) => {
          const [x0, y0, x1, y1] = im.caixa
          const [a, b, c, d] = im.ctm
          const reta = Math.abs(b) < 1e-6 && Math.abs(c) < 1e-6 && Math.abs(a) > 0 && Math.abs(d) > 0
          return { ...im, x: vx(x0), y: vy(y1), w: x1 - x0, h: y1 - y0, espelhoH: a < 0, espelhoV: d < 0, editavel: reta, motivo: reta ? null : m('Esta imagem está inclinada no PDF: não dá para mexer nela aqui.') }
        })
        return { blocos: blocosDaPagina(itens, vista, analise), inclinados: itensInclinados(itens, vista), imagens, rotacao, temTexto: itens.some((i) => i.str?.trim()) }
      })(),
    )
    mapa.get(indice).catch(() => mapa.delete(indice))
  }
  return mapa.get(indice)
}

/* ─── Páginas limpas (sem o que foi tirado) ───────────────────────────── */

const limpas = new Map() // chave → Promise<pdf.js doc>
const ordemLimpas = []
const chaveLimpa = (id, indice, r) => `${id}:${indice}:${[...(r.textos ?? [])].sort().join(',')}:${[...(r.imagens ?? [])].sort().join(',')}:${[...(r.tracos ?? [])].sort().join(',')}`

/** PDF de uma página só, já sem os textos e imagens tirados (bytes). */
export async function bytesDaPaginaLimpa(arquivo, indice, removidos) {
  const { PDFDocument } = await obterPdfLib()
  const fonte = await edicaoDe(arquivo)
  const novo = await PDFDocument.create()
  const [copia] = await novo.copyPages(fonte, [indice])
  novo.addPage(copia)
  await limparPagina(copia, removidos)
  return novo.save()
}

/** O pdf.js da página limpa (guarda as últimas 12). */
export function paginaLimpa(idFonte, arquivo, indice, removidos) {
  const chave = chaveLimpa(idFonte, indice, removidos)
  if (!limpas.has(chave)) {
    limpas.set(
      chave,
      bytesDaPaginaLimpa(arquivo, indice, removidos).then((b) => abrirLeitura(b)),
    )
    limpas.get(chave).catch(() => limpas.delete(chave))
    ordemLimpas.push(chave)
    while (ordemLimpas.length > 12) {
      const velha = ordemLimpas.shift()
      limpas.get(velha)?.then((d) => d.destroy()).catch(() => {})
      limpas.delete(velha)
    }
  }
  return limpas.get(chave)
}

export const temRemocao = (pg) => Boolean(pg.removidos && (pg.removidos.textos?.length || pg.removidos.imagens?.length || pg.removidos.tracos?.length))

/* ─── Desenhar ─────────────────────────────────────────────────────────── */

/**
 * Desenha a página num canvas (com o giro do editor). `campos`:
 *   'normal'  como o PDF está;
 *   'valores' com os valores digitados (o pdf.js desenha os campos preenchidos);
 *   'ocultos' sem os campos (o editor põe as caixas de digitar por cima).
 */
export async function desenhar(doc, numero, giro, escala, canvas, { campos = 'normal', sinal } = {}) {
  const { AnnotationMode } = await obterPdfjs()
  const pg = await doc.getPage(numero)
  const v = pg.getViewport({ scale: escala, rotation: (pg.rotate + giro) % 360 })
  const w = Math.max(1, Math.floor(v.width))
  const h = Math.max(1, Math.floor(v.height))
  // Desenha fora e só depois copia: a página não pisca em branco ao trocar o zoom.
  const tela = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })
  const ctx = tela.getContext('2d', { alpha: false })
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  const tarefa = pg.render({ canvasContext: ctx, canvas: tela, viewport: v, annotationMode: campos === 'valores' ? AnnotationMode.ENABLE_STORAGE : campos === 'ocultos' ? AnnotationMode.ENABLE_FORMS : AnnotationMode.ENABLE })
  sinal?.addEventListener('abort', () => tarefa.cancel(), { once: true })
  await tarefa.promise
  if (sinal?.aborted) return
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d', { alpha: false }).drawImage(tela, 0, 0)
  pg.cleanup()
}

/**
 * Pixels de uma imagem da página (PNG, com transparência), no tamanho
 * original dela (até 2400 px no lado maior).
 */
export async function extrairImagem(arquivo, indice, imagem) {
  const { PDFDocument } = await obterPdfLib()
  const fonte = await edicaoDe(arquivo)
  const novo = await PDFDocument.create()
  const [copia] = await novo.copyPages(fonte, [indice])
  novo.addPage(copia)
  await isolarImagem(copia, imagem)
  const doc = await abrirLeitura(await novo.save())
  try {
    const pg = await doc.getPage(1)
    const [x0, y0, x1, y1] = imagem.caixa
    const natural = Math.max(imagem.largura || 0, imagem.altura || 0) || 1200
    const lado = Math.max(x1 - x0, y1 - y0) || 1
    const escala = Math.min(2400, Math.max(64, natural)) / lado
    const v = pg.getViewport({ scale: escala })
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round((x1 - x0) * escala))
    c.height = Math.max(1, Math.round((y1 - y0) * escala))
    const [ox, oy] = v.convertToViewportPoint(x0, y1)
    await pg.render({ canvasContext: c.getContext('2d'), canvas: c, viewport: v, transform: [1, 0, 0, 1, -ox, -oy], background: 'rgba(0,0,0,0)' }).promise
    return c.toDataURL('image/png')
  } finally {
    doc.destroy()
  }
}

/* ─── Formulários ──────────────────────────────────────────────────────── */

const campos = new WeakMap()
/** Campos de formulário da página: [{ id, tipo, nome, valor, rect visual, … }]. */
export async function camposDe(doc, indice) {
  let mapa = campos.get(doc)
  if (!mapa) campos.set(doc, (mapa = new Map()))
  if (!mapa.has(indice)) {
    mapa.set(
      indice,
      doc.getPage(indice + 1).then(async (p) => {
        const vp = p.getViewport({ scale: 1, rotation: p.rotate })
        const anotacoes = await p.getAnnotations({ intent: 'display' })
        return anotacoes
          .filter((a) => a.annotationType === 20 && ['Tx', 'Btn', 'Ch'].includes(a.fieldType) && !a.pushButton && !a.hidden)
          .map((a) => {
            const [x0, y0, x1, y1] = retanguloNaVista(vp, a.rect)
            return {
              id: a.id,
              nome: a.fieldName ?? a.id,
              tipo: a.fieldType === 'Tx' ? 'texto' : a.fieldType === 'Ch' ? 'lista' : a.radioButton ? 'opcao' : 'marcar',
              valor: a.fieldValue,
              exportar: a.exportValue ?? a.buttonValue,
              opcoes: (a.options ?? []).map((o) => ({ valor: o.exportValue, rotulo: o.displayValue })),
              multilinha: Boolean(a.multiLine),
              somenteLeitura: Boolean(a.readOnly),
              maximo: a.maxLen || null,
              x: Math.min(x0, x1),
              y: Math.min(y0, y1),
              w: Math.abs(x1 - x0),
              h: Math.abs(y1 - y0),
            }
          })
      }),
    )
  }
  return mapa.get(indice)
}

/** Passa os valores digitados para o pdf.js (desenho e salvamento usam o mesmo lugar). */
export function aplicarFormulario(doc, valores = {}) {
  for (const [id, valor] of Object.entries(valores)) doc.annotationStorage.setValue(id, { value: valor })
}

/* ─── OCR ──────────────────────────────────────────────────────────────── */

/**
 * Reconhece o texto da página (o desenho dela, a ~300 dpi). Palavras em
 * pontos, na página sem giro: [{ t, x, y, w, h, c }] (c = confiança 0–100).
 */
export async function reconhecerPagina(doc, indice, ocr, reconhecer, sinal) {
  const pg = await doc.getPage(indice + 1)
  const base = pg.getViewport({ scale: 1, rotation: pg.rotate })
  const escala = Math.min(300 / 72, 4200 / Math.max(base.width, base.height))
  const c = document.createElement('canvas')
  await desenhar(doc, indice + 1, 0, escala, c, { sinal })
  if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
  const r = await reconhecer(ocr, c)
  return {
    palavras: r.palavras.map((p) => ({ t: p.texto, x: p.x0 / escala, y: p.y0 / escala, w: (p.x1 - p.x0) / escala, h: (p.y1 - p.y0) / escala, c: Math.round(p.confianca ?? 0) })),
    confianca: Math.round(r.confianca ?? 0),
  }
}
