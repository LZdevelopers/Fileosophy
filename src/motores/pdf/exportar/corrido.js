/**
 * Do PDF (posições fixas) para um documento corrido (Word, ODT): os
 * parágrafos e as imagens de cada página na ordem de leitura, com recuo,
 * espaço antes e alinhamento tirados das posições. Cada página do PDF
 * começa numa página nova.
 */
import { lerEstrutura, ordemDeLeitura } from './estrutura'
import { t, tn } from '../../../i18n/index.js'

/**
 * { pagina: { largura, altura, margens: { topo, direita, fundo, esquerda } },
 *   itens: [ { tipo: 'p', titulo (0 | 1 | 2), trechos, alinhamento, recuo,
 *              recuoDireita, antes, linha, quebraAntes, corFundo }
 *          | { tipo: 'tabela', larguras, linhas: [{ celulas: [{ trechos, alinhamento, corFundo } | null] }],
 *              bordas, recuo, antes, quebraAntes }
 *          | { tipo: 'img', blob, largura, altura, alinhamento, recuo, antes, quebraAntes } ],
 *   resumo: { paginas, paragrafos, imagens, semTexto } }
 */
export async function documentoCorrido(arquivo, { paginas = '' } = {}, ctx = {}) {
  const { paginas: lista } = await lerEstrutura(arquivo, { paginas, texto: true, imagens: true, tabelas: true, cores: true }, ctx)
  const p0 = lista[0]

  // Margens: onde o conteúdo começa e termina (entre 0,5 e 1,2 polegada).
  const caixas = lista.flatMap((p) => [...p.paragrafos, ...p.tabelas, ...p.imagens.map((i) => ({ x0: i.x, x1: i.x + i.w, topo: i.y, fundo: i.y + i.h }))].map((c) => ({ ...c, p })))
  const limitar = (v) => Math.max(36, Math.min(86, v))
  const margens = caixas.length
    ? {
        esquerda: limitar(Math.min(...caixas.map((c) => c.x0))),
        direita: limitar(Math.min(...caixas.map((c) => c.p.largura - c.x1))),
        topo: limitar(Math.min(...caixas.map((c) => c.topo))),
        fundo: limitar(Math.min(...caixas.map((c) => c.p.altura - c.fundo))),
      }
    : { esquerda: 72, direita: 72, topo: 72, fundo: 72 }
  const larguraUtil = p0.largura - margens.esquerda - margens.direita

  // Tamanho do texto do corpo (o mais comum, por letra) e títulos (bem maiores e curtos).
  const contagem = new Map()
  for (const p of lista) for (const par of p.paragrafos) for (const t of par.trechos) contagem.set(t.tamanho, (contagem.get(t.tamanho) ?? 0) + t.texto.length)
  for (const p of lista) for (const tb of p.tabelas) for (const l of tb.linhas) for (const c of l.celulas) for (const t of c?.trechos ?? []) contagem.set(t.tamanho, (contagem.get(t.tamanho) ?? 0) + t.texto.length)
  const corpo = [...contagem.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 11
  const tituloDe = (par) => {
    const texto = par.trechos.map((t) => t.texto).join('')
    if (texto.length > 160 || par.linhas.length > 3) return 0
    if (par.tamanho >= corpo * 1.6) return 1
    if (par.tamanho >= corpo * 1.25) return 2
    return 0
  }

  const itens = []
  let semTexto = 0
  let nImagens = 0
  let nParagrafos = 0
  let nTabelas = 0
  lista.forEach((p, i) => {
    const conteudo = [
      ...p.paragrafos.map((par) => ({ tipo: 'p', par, x0: par.x0, x1: par.x1, topo: par.topo, fundo: par.fundo, tamanho: par.tamanho })),
      ...p.tabelas.map((tb) => ({ tipo: 'tabela', tb, x0: tb.x0, x1: tb.x1, topo: tb.topo, fundo: tb.fundo, tamanho: tb.tamanho })),
      ...p.imagens.filter((im) => im.blob).map((im) => ({ tipo: 'img', im, x0: im.x, x1: im.x + im.w, topo: im.y, fundo: im.y + im.h })),
    ]
    if (!p.paragrafos.length && !p.tabelas.length) semTexto += 1
    const ordem = ordemDeLeitura(conteudo)
    let anterior = null
    let primeiro = true
    const quebra = () => {
      const q = i > 0 && primeiro
      primeiro = false
      return q
    }
    // Página girada (ou só com texto que não deu para posicionar): o texto vai corrido.
    if (p.textoSolto) {
      for (const linha of p.textoSolto.split(/\n{2,}/)) {
        if (!linha.trim()) continue
        itens.push({ tipo: 'p', titulo: 0, trechos: [{ texto: linha.replace(/\n/g, ' '), tamanho: corpo, negrito: false, italico: false, cor: '#000000', fonte: 'Arial' }], alinhamento: 'esquerda', recuo: 0, recuoDireita: 0, antes: 6, linha: null, quebraAntes: quebra() })
        nParagrafos += 1
      }
    }
    for (const c of ordem) {
      const antes = Math.round(Math.max(0, Math.min(anterior ? 72 : 144, c.topo - (anterior ? anterior.fundo : margens.topo))))
      const centro = Math.abs((c.x0 + c.x1) / 2 - p.largura / 2) < 12
      if (c.tipo === 'tabela') {
        const total = c.tb.larguras.reduce((a, b) => a + b, 0)
        const escala = Math.min(1, larguraUtil / total)
        itens.push({
          tipo: 'tabela',
          larguras: c.tb.larguras.map((w) => w * escala),
          linhas: c.tb.linhas,
          bordas: c.tb.bordas,
          recuo: Math.max(0, Math.min(larguraUtil - total * escala, c.x0 - margens.esquerda)),
          antes,
          quebraAntes: quebra(),
        })
        nTabelas += 1
      } else if (c.tipo === 'img') {
        const escala = Math.min(1, larguraUtil / c.im.w)
        itens.push({
          tipo: 'img',
          blob: c.im.blob,
          largura: c.im.w * escala,
          altura: c.im.h * escala,
          alinhamento: centro && c.x0 > margens.esquerda + 6 ? 'centro' : 'esquerda',
          recuo: centro ? 0 : Math.max(0, Math.min(larguraUtil - c.im.w * escala, c.x0 - margens.esquerda)),
          antes,
          quebraAntes: quebra(),
        })
        nImagens += 1
      } else {
        const par = c.par
        const alinhamento = par.linhas.length === 1 && par.alinhamento === 'esquerda' && centro && par.x0 > margens.esquerda + 24 ? 'centro' : par.alinhamento
        const varias = par.linhas.length > 1
        let recuo = alinhamento === 'esquerda' || alinhamento === 'justificado' ? Math.max(0, Math.min(larguraUtil - 72, par.x0 - margens.esquerda)) : 0
        // Parágrafo de várias linhas: mantém a largura dele (colunas estreitas continuam estreitas).
        let recuoDireita = varias ? Math.max(0, Math.min(larguraUtil - 72, p.largura - margens.direita - par.x1 - par.tamanho * 0.5)) : 0
        // Coluna da direita (no texto corrido ela vem depois da da esquerda): começa na margem.
        if (varias && recuo > larguraUtil * 0.3) {
          recuoDireita += recuo
          recuo = 0
        }
        itens.push({
          tipo: 'p',
          titulo: tituloDe(par),
          trechos: par.trechos,
          alinhamento,
          recuo,
          recuoDireita,
          antes,
          linha: varias && par.passo ? par.passo : null,
          quebraAntes: quebra(),
          corFundo: par.corFundo ?? null,
        })
        nParagrafos += 1
      }
      anterior = c
    }
    if (primeiro && i > 0) itens.push({ tipo: 'p', titulo: 0, trechos: [], alinhamento: 'esquerda', recuo: 0, recuoDireita: 0, antes: 0, linha: null, quebraAntes: true })
  })

  return {
    pagina: { largura: p0.largura, altura: p0.altura, margens },
    corpo,
    itens,
    resumo: { paginas: lista.length, paragrafos: nParagrafos, imagens: nImagens, tabelas: nTabelas, semTexto },
  }
}

/** Texto do resumo da conversão ("3 páginas · 2 imagens · …"). */
export function detalheCorrido({ paginas, imagens, tabelas, semTexto }) {
  const partes = [tn(paginas, '1 página', '{n} páginas')]
  if (tabelas) partes.push(tn(tabelas, '1 tabela', '{n} tabelas'))
  if (imagens) partes.push(tn(imagens, '1 imagem', '{n} imagens'))
  if (semTexto) partes.push(semTexto === paginas ? t('sem texto: use o OCR antes') : t('{n} sem texto (use o OCR)', { n: semTexto }))
  return partes.join(' · ')
}
