/**
 * Otimização sob medida do PDF:
 *   - o tamanho com que cada imagem aparece nas páginas (para reduzir as
 *     fotos até um DPI escolhido, sem deixar nenhuma abaixo dele);
 *   - a limpeza do que não aparece na página: metadados, anexos, scripts,
 *     miniaturas embutidas e dados privados de programas.
 */
import { IDENTIDADE, Nome, lerOperacoes, multiplicar } from './conteudo.js'
import { m, tn } from '../../i18n/index.js'

const obterPdfLib = () => import('pdf-lib')

/** O que dá para remover, com o texto da interface. */
export const ITENS_LIMPEZA = [
  { id: 'privados', rotulo: m('Dados privados de programas'), dica: m('Cópias de edição que Illustrator, Photoshop e outros guardam no PDF. Não aparecem na página.') },
  { id: 'miniaturas', rotulo: m('Miniaturas embutidas'), dica: m('Os leitores de PDF geram as próprias miniaturas.') },
  { id: 'metadados', rotulo: m('Metadados'), dica: m('Título, autor, programa, datas e XMP.') },
  { id: 'scripts', rotulo: m('JavaScript e ações automáticas'), dica: m('Formulários perdem cálculos e validações automáticas.') },
  { id: 'anexos', rotulo: m('Anexos'), dica: m('Arquivos guardados dentro do PDF (aparecem no clipe de papel do leitor).') },
]

/**
 * Tamanho (em pontos) com que cada imagem aparece: Map(ref → { w, h }), o
 * maior de cada eixo entre todos os usos. Também olha dentro dos grupos
 * (Form XObjects). `pagina` é o maior lado de página do documento, para as
 * imagens que não aparecem no conteúdo (padrões, aparências de anotações).
 */
export async function tamanhosExibidos(doc) {
  const { PDFName, PDFDict, PDFArray, PDFNumber, PDFRawStream, PDFStream, decodePDFRawStream } = await obterPdfLib()
  const ctx = doc.context
  const maiores = new Map()
  const operacoes = new Map() // cache: stream → operações
  const nomeDe = (v) => v?.asString?.() ?? ''
  const bytesDe = (s) => (s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getUnencodedContents?.() ?? s.getContents())
  const opsDe = (chave, streams) => {
    if (!operacoes.has(chave)) {
      try {
        const partes = streams.map(bytesDe)
        const b = new Uint8Array(partes.reduce((a, p) => a + p.length + 1, 0))
        let o = 0
        for (const p of partes) {
          b.set(p, o)
          o += p.length
          b[o] = 10
          o += 1
        }
        operacoes.set(chave, lerOperacoes(b))
      } catch {
        operacoes.set(chave, [])
      }
    }
    return operacoes.get(chave)
  }
  const matrizDe = (arr) => {
    const a = arr instanceof PDFArray ? arr.asArray().map((x) => ctx.lookup(x)) : null
    return a?.length === 6 && a.every((x) => x instanceof PDFNumber) ? a.map((x) => x.asNumber()) : IDENTIDADE
  }

  const andar = (chave, streams, recursos, ctm0, pilha) => {
    if (pilha.size > 16) return
    const xobjs = recursos instanceof PDFDict ? ctx.lookup(recursos.get(PDFName.of('XObject'))) : null
    let ctm = ctm0
    const salvos = []
    for (const o of opsDe(chave, streams)) {
      if (o.op === 'q') salvos.push(ctm)
      else if (o.op === 'Q') ctm = salvos.pop() ?? ctm0
      else if (o.op === 'cm' && o.args.length === 6 && o.args.every((x) => typeof x === 'number')) ctm = multiplicar(o.args, ctm)
      else if (o.op === 'Do' && o.args[0] instanceof Nome && xobjs instanceof PDFDict) {
        const ref = xobjs.get(PDFName.of(o.args[0].n))
        const x = ctx.lookup(ref)
        if (!(x instanceof PDFRawStream || x instanceof PDFStream)) continue
        const tipo = nomeDe(x.dict.get(PDFName.of('Subtype')))
        if (tipo === '/Image') {
          const k = String(ref)
          const w = Math.hypot(ctm[0], ctm[1])
          const h = Math.hypot(ctm[2], ctm[3])
          const antes = maiores.get(k)
          maiores.set(k, { w: Math.max(w, antes?.w ?? 0), h: Math.max(h, antes?.h ?? 0) })
        } else if (tipo === '/Form' && !pilha.has(String(ref))) {
          const proprios = ctx.lookup(x.dict.get(PDFName.of('Resources')))
          pilha.add(String(ref))
          andar(String(ref), [x], proprios instanceof PDFDict ? proprios : recursos, multiplicar(matrizDe(x.dict.get(PDFName.of('Matrix'))), ctm), pilha)
          pilha.delete(String(ref))
        }
      }
    }
  }

  let pagina = 0
  for (const [i, pg] of doc.getPages().entries()) {
    const { width, height } = pg.getSize()
    pagina = Math.max(pagina, width, height)
    const c = ctx.lookup(pg.node.Contents())
    const streams = (c instanceof PDFArray ? c.asArray().map((r) => ctx.lookup(r)) : c ? [c] : []).filter((s) => s instanceof PDFRawStream || s instanceof PDFStream)
    andar(`p${i}`, streams, pg.node.Resources(), IDENTIDADE, new Set())
  }
  return { imagens: maiores, pagina }
}

/**
 * Tira do documento o que foi marcado em `remover` ({ privados, miniaturas,
 * metadados, scripts, anexos }). Devolve quantos itens de cada saíram.
 */
export async function limparPdf(doc, remover = {}) {
  const { PDFName, PDFDict, PDFArray, PDFRawStream, PDFStream } = await obterPdfLib()
  const ctx = doc.context
  const n = Object.fromEntries(ITENS_LIMPEZA.map((x) => [x.id, 0]))
  const nomeDe = (v) => v?.asString?.() ?? ''
  const dicionarios = () => {
    const lista = []
    for (const [, obj] of ctx.enumerateIndirectObjects()) {
      if (obj instanceof PDFDict) lista.push(obj)
      else if (obj instanceof PDFRawStream || obj instanceof PDFStream) lista.push(obj.dict)
    }
    return lista
  }
  const ehJs = (acao) => acao instanceof PDFDict && nomeDe(acao.get(PDFName.of('S'))) === '/JavaScript'
  const nomes = ctx.lookup(doc.catalog.get(PDFName.of('Names')))

  if (remover.anexos) {
    for (const [, obj] of ctx.enumerateIndirectObjects()) {
      if ((obj instanceof PDFRawStream || obj instanceof PDFStream) && nomeDe(obj.dict.get(PDFName.of('Type'))) === '/EmbeddedFile') n.anexos += 1
    }
    if (nomes instanceof PDFDict) nomes.delete(PDFName.of('EmbeddedFiles'))
    doc.catalog.delete(PDFName.of('AF'))
    for (const pg of doc.getPages()) {
      const annots = ctx.lookup(pg.node.get(PDFName.of('Annots')))
      if (!(annots instanceof PDFArray)) continue
      const ficam = annots.asArray().filter((a) => nomeDe(ctx.lookup(a)?.get?.(PDFName.of('Subtype'))) !== '/FileAttachment')
      if (ficam.length !== annots.size()) pg.node.set(PDFName.of('Annots'), ctx.obj(ficam))
    }
  }

  if (remover.scripts) {
    if (nomes instanceof PDFDict && nomes.has(PDFName.of('JavaScript'))) {
      nomes.delete(PDFName.of('JavaScript'))
      n.scripts += 1
    }
    for (const d of [doc.catalog, ...dicionarios()]) {
      if (d.has(PDFName.of('AA'))) {
        d.delete(PDFName.of('AA'))
        n.scripts += 1
      }
      for (const chave of ['A', 'OpenAction']) {
        if (ehJs(ctx.lookup(d.get(PDFName.of(chave))))) {
          d.delete(PDFName.of(chave))
          n.scripts += 1
        }
      }
    }
  }

  if (remover.miniaturas) {
    for (const pg of doc.getPages()) {
      if (pg.node.has(PDFName.of('Thumb'))) {
        pg.node.delete(PDFName.of('Thumb'))
        n.miniaturas += 1
      }
    }
  }

  if (remover.privados) {
    for (const d of [doc.catalog, ...dicionarios()]) {
      if (d.has(PDFName.of('PieceInfo'))) {
        d.delete(PDFName.of('PieceInfo'))
        n.privados += 1
      }
    }
  }

  if (remover.metadados) {
    const info = ctx.lookup(ctx.trailerInfo.Info)
    if (info instanceof PDFDict && info.keys().length) {
      for (const k of info.keys()) info.delete(k)
      n.metadados += 1
    }
    for (const d of [doc.catalog, ...dicionarios()]) {
      if (d.has(PDFName.of('Metadata'))) {
        d.delete(PDFName.of('Metadata'))
        n.metadados += 1
      }
    }
  }
  return n
}

/** "2 anexos · 3 scripts" — o resumo do que a limpeza tirou. */
export function resumoLimpeza(n) {
  const nomes = {
    privados: (v) => tn(v, '1 bloco de dados privados', '{n} blocos de dados privados'),
    miniaturas: (v) => tn(v, '1 miniatura', '{n} miniaturas'),
    metadados: (v) => tn(v, '1 bloco de metadados', '{n} blocos de metadados'),
    scripts: (v) => tn(v, '1 script ou ação automática', '{n} scripts ou ações automáticas'),
    anexos: (v) => tn(v, '1 anexo', '{n} anexos'),
  }
  return Object.entries(n ?? {})
    .filter(([, v]) => v > 0)
    .map(([k, v]) => nomes[k](v))
}
