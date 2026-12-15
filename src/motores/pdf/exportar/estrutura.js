/**
 * O que há em cada página de um PDF, para recriar em outro formato
 * (PowerPoint, Word, ODT, planilha):
 *   - parágrafos de texto, com fonte, tamanho, cor, negrito, itálico e
 *     posição (os mesmos blocos que o editor de PDF edita);
 *   - as imagens do PDF, extraídas com os pixels de verdade;
 *   - o "fundo": a página desenhada pelo pdf.js, inteira ou já sem o texto
 *     (e sem as imagens) que viraram objetos editáveis.
 * Posições em pontos, na página como aparece, origem no topo esquerdo.
 */
import { ErroAmigavel, cancelado } from '../../../nucleo/tarefa'
import { t } from '../../../i18n/index.js'
import { abrirEdicao, abrirLeitura, lerIntervalos, obterPdfLib } from '../index'
import { analisarPagina, isolarImagem, limparPagina } from '../conteudo'
import { blocosDaPagina } from '../blocos'
import { paragrafosDe } from './paragrafos.js'
import { tabelasDaPagina } from './tabelas.js'

export { ordemDeLeitura } from './paragrafos.js'

export const MAXIMO_PAGINAS = 300
const MAXIMO_IMAGENS = 80 // por página; além disso, as imagens ficam no fundo
const LADO_IMAGEM = 2400 // px, no lado maior

/* ─── Desenho ─────────────────────────────────────────────────────────── */

function novaTela(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h)
  return Object.assign(document.createElement('canvas'), { width: w, height: h })
}

async function paraBlob(tela, tipo, qualidade) {
  if (tela.convertToBlob) return tela.convertToBlob({ type: tipo, quality: qualidade })
  return new Promise((ok) => tela.toBlob(ok, tipo, qualidade))
}

/** A tela está toda branca (nada desenhado)? */
function emBranco(ctx, w, h) {
  const dados = ctx.getImageData(0, 0, w, h).data
  for (let i = 0; i < dados.length; i += 4) {
    if (dados[i] < 250 || dados[i + 1] < 250 || dados[i + 2] < 250) return false
  }
  return true
}

const luminancia = (hex) => {
  const n = parseInt(String(hex).slice(1), 16)
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
}

/**
 * Cor de fundo dominante de uma região do desenho (null se for branco ou
 * se não houver uma cor dominante, como numa foto).
 */
function corDominante(ctx, escala, x0, y0, x1, y1, largura, altura) {
  const a = Math.max(0, Math.floor(x0 * escala))
  const b = Math.max(0, Math.floor(y0 * escala))
  const w = Math.min(largura, Math.ceil(x1 * escala)) - a
  const h = Math.min(altura, Math.ceil(y1 * escala)) - b
  if (w < 2 || h < 2) return null
  const dados = ctx.getImageData(a, b, w, h).data
  const contagem = new Map()
  for (let i = 0; i < dados.length; i += 4) {
    const chave = ((dados[i] >> 4) << 8) | ((dados[i + 1] >> 4) << 4) | (dados[i + 2] >> 4)
    const c = contagem.get(chave)
    if (c) {
      c.n += 1
      c.r += dados[i]
      c.g += dados[i + 1]
      c.b += dados[i + 2]
    } else contagem.set(chave, { n: 1, r: dados[i], g: dados[i + 1], b: dados[i + 2] })
  }
  let melhor = null
  let brancos = 0
  for (const [chave, c] of contagem) {
    if (!melhor || c.n > melhor.n) melhor = c
    if (chave === 0xfff) brancos += c.n
  }
  const total = dados.length / 4
  if (!melhor) return null
  if (melhor.n < total * 0.55) {
    // Sem uma cor dominante: num degradê (quase nada branco), a média; numa foto ou desenho, nada.
    if (brancos > total * 0.1 || contagem.size > 400) return null
    let r = 0
    let g = 0
    let b2 = 0
    for (const c of contagem.values()) {
      r += c.r
      g += c.g
      b2 += c.b
    }
    melhor = { n: total, r, g, b: b2 }
  }
  const [r, g, bl] = [melhor.r / melhor.n, melhor.g / melhor.n, melhor.b / melhor.n].map(Math.round)
  if (r >= 245 && g >= 245 && bl >= 245) return null
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

/** Cor de fundo de cada parágrafo e célula (faixas coloridas, cabeçalhos de tabela…). */
function amostrarCores(p, ctx, escala, largura, altura) {
  const cor = (x0, y0, x1, y1) => corDominante(ctx, escala, x0, y0, x1, y1, largura, altura)
  for (const par of p.paragrafos) par.corFundo = cor(par.x0, par.topo, par.x1, par.fundo)
  for (const t of p.tabelas ?? []) {
    const cortes = [t.x0]
    for (const w of t.larguras) cortes.push(cortes[cortes.length - 1] + w)
    for (const l of t.linhas) {
      l.celulas.forEach((c, k) => {
        const corCelula = cor(cortes[k] + 2, l.base - l.tamanho * 0.95, cortes[k + 1] - 2, l.base + l.tamanho * 0.3)
        if (c) c.corFundo = corCelula
        else if (corCelula) l.celulas[k] = { trechos: [], alinhamento: 'esquerda', corFundo: corCelula }
      })
    }
  }
}

/** Texto claro sem fundo colorido por trás (sumiria no papel branco): fica escuro. */
function legivel(trechos, corFundo) {
  if (corFundo) return trechos
  return trechos.map((t) => (luminancia(t.cor) > 0.85 ? { ...t, cor: '#000000' } : t))
}

/** Página inteira do pdf.js (com o /Rotate dela) → { blob, largura, altura, branco }. */
async function desenharFundo(doc, numero, escala, { tipo = 'image/jpeg', qualidade = 0.88, sinal, amostrar = null, guardar = true } = {}) {
  const pg = await doc.getPage(numero)
  const v = pg.getViewport({ scale: escala })
  const w = Math.max(1, Math.round(v.width))
  const h = Math.max(1, Math.round(v.height))
  const tela = novaTela(w, h)
  const ctx = tela.getContext('2d', { alpha: false, willReadFrequently: true })
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  const r = pg.render({ canvasContext: ctx, canvas: tela, viewport: v })
  sinal?.addEventListener('abort', () => r.cancel(), { once: true })
  await r.promise
  pg.cleanup()
  amostrar?.(ctx, escala, w, h)
  if (!guardar) return null
  const branco = emBranco(ctx, w, h)
  const blob = branco ? null : await paraBlob(tela, tipo, qualidade)
  return { blob, largura: w, altura: h, branco }
}

/** Uma imagem isolada (a página recortada nela, sem mais nada) → PNG com transparência. */
async function desenharImagem(doc, numero, natural) {
  const pg = await doc.getPage(numero)
  const v1 = pg.getViewport({ scale: 1 })
  const lado = Math.max(v1.width, v1.height) || 1
  const escala = Math.min(LADO_IMAGEM, Math.max(64, natural || 1200)) / lado
  const v = pg.getViewport({ scale: escala })
  const w = Math.max(1, Math.round(v.width))
  const h = Math.max(1, Math.round(v.height))
  const tela = novaTela(w, h)
  await pg.render({ canvasContext: tela.getContext('2d'), canvas: tela, viewport: v, background: 'rgba(0,0,0,0)' }).promise
  pg.cleanup()
  return { blob: await paraBlob(tela, 'image/png'), largura: w, altura: h }
}

/* ─── Leitura ─────────────────────────────────────────────────────────── */

/**
 * Lê as páginas do PDF.
 *   paginas  "1-3, 5" (vazio = todas)
 *   texto    true: parágrafos (todos os que o pdf.js lê em pé)
 *   imagens  true: extrai as imagens do PDF (com a posição)
 *   fundo    null | 'pagina' (a página inteira) | 'semTexto' (sem o texto
 *            que virou parágrafo editável) | 'semTextoNemImagens'
 *   escalaFundo  1 = 72 dpi
 *   tabelas  true: acha as tabelas (p.tabelas) e tira o texto delas dos parágrafos
 *   cores    true: cor de fundo de cada parágrafo/célula (corFundo), para
 *            documentos corridos; texto claro sem fundo vira escuro
 * Devolve { total, paginas: [{ numero, largura, altura, girada, paragrafos,
 *   imagens, fundo, textoSolto, grupos }] }.
 * `paragrafos[].noFundo`: o texto continua desenhado no fundo (não deu para
 * tirá-lo de lá), então não deve ser recriado por cima.
 */
export async function lerEstrutura(arquivo, { paginas = '', texto = true, imagens = false, fundo = null, escalaFundo = 2.5, tabelas = false, cores = false } = {}, { progresso, sinal } = {}) {
  const bytes = new Uint8Array(await arquivo.arrayBuffer())
  const leitura = await abrirLeitura(bytes)
  try {
    const lista = String(paginas ?? '').trim() ? lerIntervalos(paginas, leitura.numPages) : Array.from({ length: leitura.numPages }, (_, i) => i + 1)
    if (lista.length > MAXIMO_PAGINAS) {
      throw new ErroAmigavel(t('São {n} páginas: o máximo é {maximo} por vez. Escolha um intervalo nos ajustes.', { n: lista.length, maximo: MAXIMO_PAGINAS }))
    }
    // Para as cores, a página é desenhada (pequena) sem o texto, só para amostrar o fundo.
    const modoFundo = fundo ?? (cores ? 'semTexto' : null)
    const precisaConteudo = texto || imagens || (modoFundo && modoFundo !== 'pagina')
    const edicao = precisaConteudo ? await abrirEdicao(bytes) : null
    const { PDFDocument, degrees } = await obterPdfLib()
    const passos = lista.length * (modoFundo ? 2 : 1) + (imagens ? lista.length : 0)
    let feitos = 0
    const avancar = (rotulo) => progresso?.(Math.min(0.99, (feitos += 1) / passos), rotulo)

    // 1. Texto e imagens de cada página.
    const saida = []
    const recortes = imagens ? await PDFDocument.create() : null
    const pedidos = [] // imagens a desenhar: { pagina, imagem, indiceNoRecorte }
    for (const numero of lista) {
      cancelado(sinal)
      const pg = await leitura.getPage(numero)
      const { width: largura, height: altura } = pg.getViewport({ scale: 1 })
      const girada = pg.rotate % 360 !== 0
      const conteudo = await pg.getTextContent()
      const vista = pg.view
      const analise = edicao ? await analisarPagina(edicao.getPage(numero - 1)).catch(() => null) : null
      const blocos = texto ? blocosDaPagina(conteudo.items, vista, analise) : []
      // Página girada: as posições do texto estão na página sem o giro; o texto entra como corrido, sem posição.
      const paragrafos = girada ? [] : paragrafosDe(blocos)
      const textoSolto = girada || (!paragrafos.length && conteudo.items.some((i) => i.str?.trim()))
        ? conteudo.items.map((i) => i.str + (i.hasEOL ? '\n' : '')).join('').trim()
        : ''
      const vx = (x) => x - vista[0]
      const vy = (y) => vista[3] - y
      // Linhas finas desenhadas (bordas de tabela, sublinhados…), na página como aparece.
      const tracos = girada ? [] : (analise?.tracos ?? []).map((d) => ({ x0: vx(d.caixa[0]), x1: vx(d.caixa[2]), y: vy((d.caixa[1] + d.caixa[3]) / 2) }))
      const pagina = { numero, largura, altura, girada, paragrafos, tabelas: [], imagens: [], fundo: null, textoSolto, grupos: analise?.grupos ?? 0, analise }
      if (tabelas && paragrafos.length) {
        const r = tabelasDaPagina(paragrafos, tracos)
        pagina.tabelas = r.tabelas
        pagina.restantes = r.paragrafos
      }

      if (imagens && analise && !girada) {
        const candidatas = analise.imagens
          .map((im) => {
            const [x0, y0, x1, y1] = im.caixa
            return { im, x: vx(x0), y: vy(y1), w: x1 - x0, h: y1 - y0 }
          })
          .filter((c) => c.w >= 4 && c.h >= 4 && c.x < largura && c.y < altura && c.x + c.w > 0 && c.y + c.h > 0)
        if (candidatas.length <= MAXIMO_IMAGENS && candidatas.length) {
          const copias = await recortes.copyPages(edicao, candidatas.map(() => numero - 1))
          for (let k = 0; k < copias.length; k += 1) {
            const c = candidatas[k]
            const copia = copias[k]
            await isolarImagem(copia, c.im)
            const [x0, y0, x1, y1] = c.im.caixa
            copia.setRotation(degrees(0))
            copia.setMediaBox(x0, y0, x1 - x0, y1 - y0)
            copia.setCropBox(x0, y0, x1 - x0, y1 - y0)
            recortes.addPage(copia)
            const item = { id: c.im.id, x: c.x, y: c.y, w: c.w, h: c.h, natural: Math.max(c.im.largura || 0, c.im.altura || 0) }
            pagina.imagens.push(item)
            pedidos.push({ item, indice: recortes.getPageCount() })
          }
        } else if (candidatas.length) pagina.muitasImagens = candidatas.length
      }
      saida.push(pagina)
      avancar(t('Lendo as páginas'))
    }

    // 2. Pixels das imagens (todas de uma vez, num PDF só de recortes).
    if (pedidos.length) {
      const doc = await abrirLeitura(await recortes.save())
      try {
        for (const p of pedidos) {
          cancelado(sinal)
          Object.assign(p.item, await desenharImagem(doc, p.indice, p.item.natural))
        }
      } finally {
        doc.destroy()
      }
    }
    if (imagens) for (let i = 0; i < lista.length; i += 1) avancar(t('Extraindo as imagens'))

    // 3. Fundo: a página sem o que virou objeto editável.
    if (modoFundo) {
      let docFundo = leitura
      let proprio = false
      if (modoFundo !== 'pagina') {
        let mudou = false
        for (const p of saida) {
          if (p.girada || !p.analise) continue
          const textos = []
          const tracos = []
          for (const par of p.paragrafos) {
            if (!par.editavel) continue
            textos.push(...par.ids.textos)
            tracos.push(...par.ids.tracos)
          }
          const imgs = modoFundo === 'semTextoNemImagens' ? p.imagens.map((i) => i.id) : []
          if (textos.length || tracos.length || imgs.length) {
            await limparPagina(edicao.getPage(p.numero - 1), { textos, tracos, imagens: imgs }, p.analise)
            mudou = true
          }
        }
        if (mudou) {
          docFundo = await abrirLeitura(await edicao.save({ useObjectStreams: false }))
          proprio = true
        }
      }
      try {
        for (const p of saida) {
          cancelado(sinal)
          // As tabelas entram na amostra com os parágrafos que sobraram fora delas.
          const amostra = cores && !p.girada ? { ...p, paragrafos: p.restantes ?? p.paragrafos } : null
          const r = await desenharFundo(docFundo, p.numero, fundo ? escalaFundo : 0.75, {
            sinal,
            guardar: Boolean(fundo),
            amostrar: amostra ? (ctx, esc, w, h) => amostrarCores(amostra, ctx, esc, w, h) : null,
          })
          if (fundo) p.fundo = r
          avancar(fundo ? t('Desenhando as páginas') : t('Lendo as cores'))
        }
      } finally {
        if (proprio) docFundo.destroy()
      }
    }

    // O texto que não saiu do fundo (dentro de grupos, fonte sem medidas…) fica só no fundo.
    for (const p of saida) {
      if (p.restantes) {
        p.paragrafos = p.restantes
        delete p.restantes
      }
      for (const par of p.paragrafos) par.noFundo = fundo === 'pagina' || p.girada || !par.editavel
      if (cores) {
        for (const par of p.paragrafos) par.trechos = legivel(par.trechos, par.corFundo)
        for (const tb of p.tabelas) for (const l of tb.linhas) for (const c of l.celulas) if (c) c.trechos = legivel(c.trechos, c.corFundo)
      }
      delete p.analise
    }
    return { total: leitura.numPages, paginas: saida }
  } finally {
    leitura.destroy()
  }
}
