/**
 * Gera os PDFs finais do editor. A ordem em cada página:
 *   1. a página original (com os campos preenchidos, se houver);
 *   2. tira os textos/imagens editados (conteudo.limparPagina);
 *   3. o texto reconhecido pelo OCR, invisível (PDF pesquisável);
 *   4. os elementos (texto, imagens, formas, anotações…);
 *   5. marca d'água, cabeçalho e rodapé.
 * Usa as MESMAS funções da prévia (diagramar, montarMargens).
 */
import { abrirEdicao, lerIntervalos, obterPdfLib, salvarPdf } from '../../../motores/pdf'
import { limparPagina } from '../../../motores/pdf/conteudo'
import { desenharElementos, matrizDaPagina } from '../../../motores/pdf/desenho'
import { carregarVariante, embutir, medir } from '../../../motores/pdf/fontes'
import { otimizarPdf, protegerPdf } from '../../../motores/pdf/otimizar'
import { ErroAmigavel } from '../../../nucleo/tarefa'
import { produto } from '../../../textos'
import { aplicarFormulario } from './leitura'
import { montarMargens } from './modelo'
import { t, tagIdioma, tn } from '../../../i18n/index.js'

/** Retângulo na página sem giro → página como aparece (girada `giro` graus). */
export function girarRetangulo([x, y, w, h], giro, base) {
  if (giro === 90) return [base.h - y - h, x, h, w]
  if (giro === 180) return [base.w - x - w, base.h - y - h, w, h]
  if (giro === 270) return [y, base.w - x - w, h, w]
  return [x, y, w, h]
}

/** Palavras do OCR por trás da página: invisíveis, mas dá para buscar, selecionar e copiar. */
async function escreverOcr(doc, pagina, palavras, giro, base) {
  const P = await obterPdfLib()
  const { m: M, H } = matrizDaPagina(pagina)
  const texto = palavras.map((w) => w.t).join(' ')
  const v = await carregarVariante('arimo', false, false, texto)
  const ops = [P.pushGraphicsState(), P.concatTransformationMatrix(...M), P.beginText(), P.setTextRenderingMode(P.TextRenderingMode.Invisible)]
  for (const w of palavras) {
    if (!w.t?.trim()) continue
    const [x, y, ww, hh] = girarRetangulo([w.x, w.y, w.w, w.h], giro, base)
    const vertical = giro === 90 || giro === 270
    const tamanho = Math.max(1, (vertical ? ww : hh) * 0.95)
    const larguraTexto = medir(v, w.t, tamanho) || 1
    const comprimento = vertical ? hh : ww
    const f = await embutir(doc, v, 'latin')
    const nome = pagina.node.newFontDictionary(f.name, f.ref)
    // Posição da linha de base e direção de acordo com o giro.
    const a = (-giro * Math.PI) / 180
    const [bx, by] = giro === 90 ? [x + ww * 0.2, H - y] : giro === 180 ? [x + ww, H - y - hh * 0.2] : giro === 270 ? [x + ww * 0.8, H - y - hh] : [x, H - y - hh * 0.8]
    ops.push(P.setFontAndSize(nome, tamanho), P.setCharacterSqueeze(Math.max(10, Math.min(400, (comprimento / larguraTexto) * 100))), P.setTextMatrix(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), bx, by), P.showText(f.encodeText(w.t)))
  }
  ops.push(P.endText(), P.popGraphicsState())
  pagina.pushOperators(...ops)
}

/**
 * O copyPages leva os campos (widgets) mas não o /AcroForm do documento:
 * sem ele os leitores não tratam os campos como formulário. Remonta o
 * /AcroForm com os campos das páginas copiadas (e a fonte padrão do original).
 */
async function manterFormulario(final, origens) {
  const P = await obterPdfLib()
  const { PDFName, PDFDict, PDFArray, PDFRef, PDFObjectCopier } = P
  const ctx = final.context
  const raizes = []
  const vistos = new Set()
  for (const pagina of final.getPages()) {
    const annots = pagina.node.Annots()
    if (!annots) continue
    for (let i = 0; i < annots.size(); i += 1) {
      let ref = annots.get(i)
      let d = ctx.lookup(ref)
      if (!(d instanceof PDFDict) || d.get(PDFName.of('Subtype'))?.toString() !== '/Widget') continue
      // Sobe até o campo de cima (o que tem o nome completo).
      while (d.get(PDFName.of('Parent')) instanceof PDFRef) {
        ref = d.get(PDFName.of('Parent'))
        d = ctx.lookup(ref)
      }
      if (!(ref instanceof PDFRef) || vistos.has(ref.toString())) continue
      vistos.add(ref.toString())
      raizes.push(ref)
    }
  }
  if (!raizes.length) return
  const form = ctx.obj({ Fields: raizes })
  for (const origem of origens) {
    const af = origem.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict)
    if (!af) continue
    const copiar = PDFObjectCopier.for(origem.context, ctx)
    for (const k of ['DA', 'DR', 'Q']) {
      const v = af.get(PDFName.of(k))
      if (v && !form.get(PDFName.of(k))) form.set(PDFName.of(k), copiar.copy(v))
    }
  }
  if (!(form.get(PDFName.of('Fields')) instanceof PDFArray)) return
  final.catalog.set(PDFName.of('AcroForm'), ctx.register(form))
}

/**
 * gerarPdfs({ p, selecao, arquivoDa, leituraDa, opcoes, nome }, { progresso, sinal })
 *   opcoes = { paginas: 'todas'|'selecionadas'|'intervalo', intervalo, separar: 'um'|'paginas'|'cada',
 *              cada, compressao, senha, pesquisavel }
 */
export async function gerarPdfs({ p, selecao, arquivoDa, leituraDa, opcoes, nome }, { progresso, sinal }) {
  const lista =
    opcoes.paginas === 'selecionadas'
      ? p.paginas.filter((pg) => selecao.has(pg.id))
      : opcoes.paginas === 'intervalo'
        ? lerIntervalos(opcoes.intervalo, p.paginas.length).map((n) => p.paginas[n - 1])
        : p.paginas
  if (!lista.length) throw new ErroAmigavel(t('Nenhuma página para baixar.'))
  const { PDFDocument, degrees } = await obterPdfLib()
  const final = await PDFDocument.create()
  const fontesAbertas = new Map()
  const abrirFonte = async (id) => {
    if (!fontesAbertas.has(id)) {
      const valores = p.formulario?.[id]
      let origem = arquivoDa(id)
      // Campos preenchidos: o pdf.js grava os valores (e desenha os campos) num PDF novo.
      if (valores && Object.keys(valores).length) {
        const doc = leituraDa(id)?.doc
        if (doc) {
          aplicarFormulario(doc, valores)
          origem = await doc.saveDocument()
        }
      }
      fontesAbertas.set(id, await abrirEdicao(origem))
    }
    return fontesAbertas.get(id)
  }

  for (let i = 0; i < lista.length; i += 1) {
    if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
    const pg = lista[i]
    let pagina
    if (pg.branca) pagina = final.addPage(pg.tamanho)
    else {
      const [copia] = await final.copyPages(await abrirFonte(pg.fonte), [pg.indice])
      pagina = final.addPage(copia)
      if (pg.removidos) await limparPagina(pagina, pg.removidos)
    }
    pagina.setRotation(degrees(((pagina.getRotation().angle + pg.giro) % 360 + 360) % 360))
    progresso(((i + 1) / lista.length) * 0.25, t('Montando as páginas'))
  }

  await manterFormulario(final, [...fontesAbertas.values()])

  const paginas = final.getPages()
  const total = lista.length
  const imagens = new Map()
  const vm = p.margens?.ativo ? await carregarVariante(p.margens.fonte ?? 'arimo', false, false, `${Object.values(p.margens.itens ?? {}).join(' ')} 0123456789/${p.meta?.titulo ?? ''}${new Date().toLocaleDateString(tagIdioma())}`) : null
  const vw = p.marca?.ativo ? await carregarVariante(p.marca.fonte ?? 'arimo', true, false, p.marca.texto) : null
  for (let i = 0; i < paginas.length; i += 1) {
    if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
    const pg = lista[i]
    const pagina = paginas[i]
    const { W, H } = matrizDaPagina(pagina)
    const ocr = !pg.branca ? p.ocr?.[`${pg.fonte}:${pg.indice}`] : null
    if (opcoes.pesquisavel !== false && ocr?.palavras?.length) {
      const base = pg.giro % 180 ? { w: H, h: W } : { w: W, h: H }
      await escreverOcr(final, pagina, ocr.palavras, pg.giro, base)
    }
    const elementos = p.elementos.filter((e) => e.pagina === pg.id)
    const extras = montarMargens({ vm, vw, margens: p.margens, marca: p.marca, numero: i + 1, total, meta: p.meta, W, H })
    await desenharElementos(final, pagina, [...elementos, ...extras], imagens)
    progresso(0.25 + ((i + 1) / paginas.length) * 0.35, t('Escrevendo nas páginas'))
  }

  const m = p.meta ?? {}
  final.setTitle(m.titulo || '')
  final.setAuthor(m.autor || '')
  final.setSubject(m.assunto || '')
  final.setKeywords(m.palavras ? m.palavras.split(',').map((s) => s.trim()).filter(Boolean) : [])
  final.setProducer(produto.nome)

  const partes = []
  const tamanhoGrupo = opcoes.separar === 'paginas' ? 1 : opcoes.separar === 'cada' ? Math.max(1, Math.floor(Number(opcoes.cada) || 1)) : 0
  if (tamanhoGrupo && paginas.length > tamanhoGrupo) {
    const grupos = Math.ceil(paginas.length / tamanhoGrupo)
    for (let g = 0; g < grupos; g += 1) {
      const indices = Array.from({ length: Math.min(tamanhoGrupo, paginas.length - g * tamanhoGrupo) }, (_, k) => g * tamanhoGrupo + k)
      const um = await PDFDocument.create()
      for (const c of await um.copyPages(final, indices)) um.addPage(c)
      await manterFormulario(um, [final])
      um.setTitle(m.titulo || '')
      um.setAuthor(m.autor || '')
      const sufixo = tamanhoGrupo === 1 ? String(g + 1).padStart(String(grupos).length, '0') : t('parte-{n}', { n: g + 1 })
      partes.push({ nome: `${nome}-${sufixo}.pdf`, bytes: await um.save({ useObjectStreams: true }), paginas: indices.length })
    }
  } else {
    partes.push({ nome: `${nome}.pdf`, bytes: new Uint8Array(await (await salvarPdf(final)).arrayBuffer()), paginas: paginas.length })
  }

  const saida = []
  for (let i = 0; i < partes.length; i += 1) {
    let { bytes } = partes[i]
    const detalhes = [tn(partes[i].paginas, '1 página', '{n} páginas')]
    if (opcoes.compressao && opcoes.compressao !== 'nao') {
      const r = await otimizarPdf(bytes, opcoes.compressao, { progresso: (v, rot) => progresso(0.6 + ((i + (v ?? 0)) / partes.length) * 0.3, rot ?? t('Reduzindo o tamanho')), sinal })
      if (r.menor) bytes = r.bytes
    }
    if (opcoes.senha) {
      progresso(0.92, t('Protegendo com senha'))
      const r = await protegerPdf(bytes, opcoes.senha, { imprimir: true, copiar: true })
      if (!r.bytes) throw new ErroAmigavel(t('Não foi possível proteger o PDF com senha.'), r.texto)
      bytes = r.bytes
      detalhes.push(t('com senha'))
    }
    saida.push({ nome: partes[i].nome, blob: new Blob([bytes], { type: 'application/pdf' }), detalhe: detalhes.join(' · ') })
  }
  return saida
}
