/**
 * Blocos de texto editáveis de uma página: junta o texto que o pdf.js lê
 * (já em Unicode, na ordem visual) em linhas e parágrafos, e liga cada
 * bloco aos trechos do conteúdo (analisarPagina) que o desenham.
 *
 * Um bloco só é editável quando TODO o texto dele vem de trechos que dá para
 * tirar sem mexer no resto. Os outros continuam aparecendo e selecionáveis,
 * com o motivo (texto girado, dentro de um grupo, fonte sem medidas…).
 */
import { fonteParecida } from './fontes.js'
import { m } from '../../i18n/index.js'

const MOTIVOS = {
  girado: m('Texto inclinado: não dá para editar aqui.'),
  grupo: m('Este texto está dentro de um grupo do PDF (usado como um carimbo ou modelo). Editar mudaria todos os lugares que o usam.'),
  fonte: m('A fonte deste texto não informa as medidas das letras: tirar o texto deslocaria o resto da linha.'),
  misturado: m('Este texto está gravado junto com outro trecho da página e não dá para separá-los.'),
}
/** Aviso ao editar um bloco com pedaços de outro estilo (vai no editor). */
export const AVISO_MISTO = m('Este texto tinha partes com outro estilo (negrito, cor, sublinhado…). Ao editar, ele fica todo no estilo principal. Ctrl+Z desfaz.')

const quaseIgual = (a, b, tol) => Math.abs(a - b) <= tol

/** Itens do pdf.js em pé (sem giro), com posição e tamanho. */
function itensRetos(itens) {
  const saida = []
  for (const it of itens) {
    if (!('str' in it) || !it.transform) continue
    const [a, b, c, d, x, y] = it.transform
    const tamanho = Math.hypot(c, d) || Math.hypot(a, b)
    if (!tamanho) continue
    const reto = Math.abs(b) < tamanho * 0.02 && Math.abs(c) < tamanho * 0.02 && a > 0 && d > 0
    saida.push({ str: it.str, x, y, w: it.width || 0, tamanho, fonte: it.fontName, reto })
  }
  return saida
}

/** Junta itens na mesma linha de base em segmentos (cortando em espaços grandes, como colunas e células). */
function segmentos(itens) {
  const ordenados = [...itens].sort((p, q) => q.y - p.y || p.x - q.x)
  const linhas = []
  for (const it of ordenados) {
    const l = linhas.find((x) => quaseIgual(x.y, it.y, Math.min(x.tamanho, it.tamanho) * 0.3))
    if (l) {
      l.itens.push(it)
      l.tamanho = Math.max(l.tamanho, it.tamanho)
    } else linhas.push({ y: it.y, tamanho: it.tamanho, itens: [it] })
  }
  const segs = []
  for (const l of linhas) {
    l.itens.sort((p, q) => p.x - q.x)
    let s = null
    // Itens só de espaço não contam: o pdf.js cria alguns que esticam por cima do vão entre colunas/células.
    for (const it of l.itens.filter((x) => x.str.trim())) {
      if (s && it.x - s.x1 > Math.max(s.tamanho, it.tamanho) * 1.8) {
        segs.push(s)
        s = null
      }
      if (!s) s = { y: it.y, x0: it.x, x1: it.x + it.w, tamanho: it.tamanho, texto: '', itens: [], fontes: new Map() }
      else if (it.x - s.x1 > it.tamanho * 0.15 && !/\s$/.test(s.texto) && !/^\s/.test(it.str)) s.texto += ' '
      s.texto += it.str
      s.itens.push(it)
      s.x1 = Math.max(s.x1, it.x + it.w)
      s.tamanho = Math.max(s.tamanho, it.tamanho)
      s.fontes.set(it.fonte, (s.fontes.get(it.fonte) ?? 0) + it.str.length)
    }
    if (s) segs.push(s)
  }
  for (const s of segs) {
    s.texto = s.texto.replace(/\s+$/, '')
    s.fonte = [...s.fontes.entries()].sort((p, q) => q[1] - p[1])[0]?.[0]
  }
  return segs.filter((s) => s.texto.trim())
}

/** Junta segmentos em parágrafos: mesmo tamanho, mesma fonte, espaço regular entre as linhas e alinhados. */
function paragrafos(segs) {
  const ordem = [...segs].sort((p, q) => q.y - p.y || p.x0 - q.x0)
  const blocos = []
  for (const s of ordem) {
    const alvo = blocos.find((b) => {
      const u = b.linhas[b.linhas.length - 1]
      if (u.fonte !== s.fonte || !quaseIgual(u.tamanho, s.tamanho, s.tamanho * 0.12)) return false
      const passo = u.y - s.y
      if (passo < s.tamanho * 0.95 || passo > s.tamanho * 2.1) return false
      if (b.linhas.length > 1 && !quaseIgual(passo, b.passo, s.tamanho * 0.2)) return false
      const sobre = Math.min(u.x1, s.x1) - Math.max(u.x0, s.x0)
      if (sobre <= 0) return false
      const tol = s.tamanho * 1.5
      return quaseIgual(u.x0, s.x0, tol) || quaseIgual(u.x1, s.x1, tol) || quaseIgual((u.x0 + u.x1) / 2, (s.x0 + s.x1) / 2, tol)
    })
    if (alvo) {
      alvo.passo = alvo.linhas[alvo.linhas.length - 1].y - s.y
      alvo.linhas.push(s)
    } else blocos.push({ linhas: [s], passo: null })
  }
  return blocos
}

function alinhamentoDe(linhas) {
  if (linhas.length < 2) return 'esquerda'
  const t = linhas[0].tamanho * 0.6
  const esq = linhas.every((l) => quaseIgual(l.x0, linhas[0].x0, t))
  const corpo = linhas.slice(0, -1)
  const dirCorpo = corpo.every((l) => quaseIgual(l.x1, corpo[0].x1, t))
  const dir = linhas.every((l) => quaseIgual(l.x1, linhas[0].x1, t))
  const centro = linhas.every((l) => quaseIgual((l.x0 + l.x1) / 2, (linhas[0].x0 + linhas[0].x1) / 2, t))
  if (esq && dirCorpo && linhas.length > 2) return 'justificado'
  if (esq) return 'esquerda'
  if (dir) return 'direita'
  if (centro) return 'centro'
  return 'esquerda'
}

/**
 * Texto do bloco para editar: linhas cheias de um parágrafo viram uma linha
 * só (a quebra é refeita ao editar); uma linha curta que deixou sobrar
 * espaço para a próxima palavra mantém a quebra (endereços, listas…).
 */
function textoDoBloco(linhas, alinhamento, largura) {
  let t = linhas[0].texto
  for (let i = 1; i < linhas.length; i += 1) {
    const ant = linhas[i - 1]
    const l = linhas[i]
    const primeira = l.texto.split(/\s/)[0]
    const cabia = ant.x1 - ant.x0 + (primeira.length + 1) * l.tamanho * 0.5 < largura * 0.98
    // Fim de frase seguido de linha curta, ou item de lista: a quebra é do autor.
    const lista = /^([•●▪◦‣\-–*]|\d{1,3}[.)]|[a-zA-Z][.)])\s/.test(l.texto)
    const dura = lista || (alinhamento !== 'justificado' && (cabia || /[.:;!?]$/.test(ant.texto)))
    if (dura) t += '\n'
    else if (!/-$/.test(t)) t += ' '
    t += l.texto
  }
  return t
}

/** Estilo de um trecho: a fonte de verdade (o mesmo arquivo pode vir com chaves diferentes) + cor. */
let fontesDaAnalise = {}
const estiloDoTrecho = (t) => {
  const e = fontesDaAnalise[t.fonte]?.estilo
  return `${e ? `${e.nome}|${e.negrito}|${e.italico}` : t.fonte}|${t.cor}`
}
const xMin = (t) => Math.min(t.x0, t.x1)
const xMax = (t) => Math.max(t.x0, t.x1)

/**
 * Uma linha com estilos diferentes (negrito, itálico, cor…) vira um bloco
 * por estilo, para cada pedaço manter o seu. Só quando os pedaços que o
 * pdf.js leu caem inteiros num estilo (senão não dá para saber onde cada
 * letra termina): devolve null.
 */
function dividirLinha(linha, meus) {
  const ordem = [...meus].sort((p, q) => xMin(p) - xMin(q))
  const grupos = []
  for (const t of ordem) {
    const g = grupos[grupos.length - 1]
    // Trecho minúsculo (um espaço em outra cor, por exemplo) fica com o vizinho.
    const pequeno = xMax(t) - xMin(t) < linha.tamanho * 0.35
    if (g && (g.estilo === estiloDoTrecho(t) || pequeno)) {
      g.trechos.push(t)
      g.x1 = Math.max(g.x1, xMax(t))
    } else grupos.push({ estilo: estiloDoTrecho(t), trechos: [t], x0: xMin(t), x1: xMax(t) })
  }
  if (grupos.length < 2) return null
  const grupoDe = new Map()
  grupos.forEach((g, k) => g.trechos.forEach((t) => grupoDe.set(t.id, k)))
  const textos = grupos.map(() => [])
  for (const it of linha.itens) {
    const a = it.x
    const b = it.x + it.w
    // Trechos do conteúdo dentro deste item do pdf.js, da esquerda para a direita.
    const dentro = ordem.filter((t) => Math.min(b, xMax(t)) - Math.max(a, xMin(t)) > (xMax(t) - xMin(t)) * 0.5)
    const ks = [...new Set(dentro.map((t) => grupoDe.get(t.id)))]
    if (ks.length <= 1) {
      const sobre = grupos.map((g) => Math.max(0, Math.min(b, g.x1) - Math.max(a, g.x0)))
      textos[ks[0] ?? sobre.indexOf(Math.max(...sobre))].push(it)
      continue
    }
    // O pdf.js juntou trechos de estilos diferentes (mesma fonte, outra cor):
    // corta o texto pela quantidade de letras de cada trecho.
    // Nas pontas, o trecho pode começar antes ou acabar depois do item (o pdf.js
    // separa espaços em itens próprios): conta só as letras que caem dentro.
    const letras = [...it.str]
    const conta = dentro.map((t) => {
      const w = Math.max(0.01, xMax(t) - xMin(t))
      const fora = Math.max(0, a - xMin(t)) + Math.max(0, xMax(t) - b)
      return fora > 0.5 ? Math.max(0, Math.round(t.glifos * (1 - fora / w))) : t.glifos
    })
    if (conta.reduce((n, c) => n + c, 0) !== letras.length) return null
    let pos = 0
    let atual = null
    for (const [j, t] of dentro.entries()) {
      const k = grupoDe.get(t.id)
      const pedaco = letras.slice(pos, pos + conta[j]).join('')
      pos += conta[j]
      if (atual && atual.k === k) {
        atual.str += pedaco
        atual.w = xMax(t) - atual.x
      } else {
        atual = { k, str: pedaco, x: xMin(t), w: xMax(t) - xMin(t), tamanho: it.tamanho }
        textos[k].push(atual)
      }
    }
  }
  if (textos.some((l) => !l.some((i) => i.str.trim()))) return null
  return grupos.map((g, k) => {
    let texto = ''
    let x1 = null
    for (const it of textos[k].filter((i) => i.str.trim())) {
      if (x1 != null && it.x - x1 > it.tamanho * 0.15 && !/\s$/.test(texto) && !/^\s/.test(it.str)) texto += ' '
      texto += it.str
      x1 = it.x + it.w
    }
    const comLetras = textos[k].filter((i) => i.str.trim())
    return { linha: { ...linha, texto: texto.trim(), x0: Math.min(...comLetras.map((i) => i.x)), x1: Math.max(...comLetras.map((i) => i.x + i.w)), itens: comLetras }, trechos: g.trechos }
  })
}

/**
 * Blocos da página.
 *   itens    textContent.items do pdf.js
 *   vista    page.view do pdf.js ([x0, y0, x1, y1], a área visível)
 *   analise  resultado de analisarPagina (ou null: nada é editável)
 * Posições devolvidas na página como aparece SEM giro (pontos, origem no
 * topo esquerdo): linhas[].base é a linha de base.
 *   sublinhado/tachado  o bloco inteiro tem um traço desenhado (vira estilo do texto)
 *   tracos              ids dos traços que saem junto com o texto
 *   misto               tinha pedaços com outro estilo: ao editar, fica tudo no principal
 */
export function blocosDaPagina(itens, vista, analise) {
  fontesDaAnalise = analise?.fontes ?? {}
  const todos = itensRetos(itens)
  const segs = segmentos(todos.filter((i) => i.reto))
  const brutos = paragrafos(segs)
  const runs = (analise?.textos ?? []).filter((t) => t.glifos > 0)
  const dono = new Map() // id do trecho → índice do bloco
  const conflitos = new Set()

  // Cada trecho do conteúdo vai para o bloco cuja linha ele cobre.
  brutos.forEach((b, bi) => {
    for (const l of b.linhas) {
      for (const t of runs) {
        if (Math.abs(t.angulo) > 0.5) continue
        if (!quaseIgual(t.y0, l.y, l.tamanho * 0.35)) continue
        const x0 = xMin(t)
        const x1 = xMax(t)
        const sobre = Math.min(x1, l.x1 + 1) - Math.max(x0, l.x0 - 1)
        const w = Math.max(0.01, x1 - x0)
        if (sobre >= w * 0.6 || (w < 1 && x0 >= l.x0 - 1 && x0 <= l.x1 + 1)) {
          if (dono.has(t.id) && dono.get(t.id) !== bi) {
            conflitos.add(dono.get(t.id))
            conflitos.add(bi)
          }
          dono.set(t.id, bi)
        } else if (sobre > 0) {
          conflitos.add(bi)
        }
      }
    }
  })

  const vx = (x) => x - vista[0]
  const vy = (y) => vista[3] - y
  const tracos = analise?.tracos ?? []
  const usados = new Set()

  /** Traços (sublinhado/tachado) sob as linhas do bloco. */
  const tracosDe = (linhas) => {
    const achados = []
    for (const d of tracos) {
      if (usados.has(d.id)) continue
      const [x0, y0, x1, y1] = d.caixa
      const meio = (y0 + y1) / 2
      for (const l of linhas) {
        const t = l.tamanho
        if (y1 - y0 > t * 0.2 || x0 < l.x0 - t * 0.4 || x1 > l.x1 + t * 0.4 || x1 - x0 < t * 0.4) continue
        const rel = (meio - l.y) / t // em tamanhos de letra, a partir da linha de base
        const tipo = rel >= -0.4 && rel <= 0.02 ? 'sublinhado' : rel >= 0.15 && rel <= 0.45 ? 'tachado' : null
        if (!tipo) continue
        achados.push({ d, tipo, linha: l, cobre: (x1 - x0) / Math.max(1, l.x1 - l.x0) })
        break
      }
    }
    return achados
  }

  const montar = (id, linhas, meus, passo) => {
    const x0 = Math.min(...linhas.map((l) => l.x0))
    const x1 = Math.max(...linhas.map((l) => l.x1))
    const tamanho = linhas[0].tamanho
    const alinhamento = alinhamentoDe(linhas)

    // Cobertura: cada linha precisa ter trechos que somem quase toda a largura dela.
    let motivo = null
    if (!analise) motivo = 'grupo'
    else if (meus.some((t) => !t.editavel)) motivo = 'fonte'
    else {
      for (const l of linhas) {
        const daLinha = meus.filter((t) => quaseIgual(t.y0, l.y, l.tamanho * 0.35))
        const coberto = daLinha.reduce((s, t) => s + Math.abs(t.x1 - t.x0), 0)
        if (!daLinha.length || coberto < (l.x1 - l.x0) * 0.75) {
          motivo = 'grupo'
          break
        }
      }
    }

    // Fonte e cor: as do maior número de letras.
    const votos = new Map()
    const cores = new Map()
    const estilos = new Map()
    for (const t of meus) {
      votos.set(t.fonte, (votos.get(t.fonte) ?? 0) + t.glifos)
      cores.set(t.cor, (cores.get(t.cor) ?? 0) + t.glifos)
      estilos.set(estiloDoTrecho(t), (estilos.get(estiloDoTrecho(t)) ?? 0) + t.glifos)
    }
    const recurso = [...votos.entries()].sort((p, q) => q[1] - p[1])[0]?.[0]
    const estilo = recurso ? analise?.fontes?.[recurso]?.estilo : null
    const cor = [...cores.entries()].sort((p, q) => q[1] - p[1])[0]?.[0] ?? '#000000'
    const parecida = fonteParecida(estilo)
    const totalGlifos = [...estilos.values()].reduce((a, b) => a + b, 0)
    const principal = Math.max(0, ...estilos.values())
    let misto = totalGlifos - principal >= 2

    // Sublinhado/tachado desenhados: se cobrem o bloco todo, viram estilo do texto.
    const decor = motivo ? [] : tracosDe(linhas)
    const inteiro = (tipo) => linhas.length === 1 && decor.some((x) => x.tipo === tipo && x.cobre > 0.8)
    if (decor.some((x) => x.cobre <= 0.8 || linhas.length > 1)) misto = true
    for (const x of decor) usados.add(x.d.id)

    return {
      id,
      texto: textoDoBloco(linhas, alinhamento, x1 - x0),
      linhas: linhas.map((l) => ({ texto: l.texto, x0: vx(l.x0), x1: vx(l.x1), base: vy(l.y), tamanho: l.tamanho })),
      x0: vx(x0),
      x1: vx(x1),
      topo: vy(linhas[0].y) - tamanho * 0.9,
      fundo: vy(linhas[linhas.length - 1].y) + tamanho * 0.25,
      tamanho,
      passo,
      alinhamento,
      cor,
      fonteOriginal: estilo?.nome ?? null,
      negrito: Boolean(estilo?.negrito),
      italico: Boolean(estilo?.italico),
      fonte: parecida.id,
      fonteExata: parecida.exata,
      trechos: meus.map((t) => t.id),
      tracos: decor.map((x) => x.d.id),
      sublinhado: inteiro('sublinhado'),
      tachado: inteiro('tachado'),
      misto,
      editavel: !motivo,
      motivo: motivo ? MOTIVOS[motivo] : null,
    }
  }

  const saida = []
  brutos.forEach((b, bi) => {
    const meus = runs.filter((t) => dono.get(t.id) === bi)
    if (conflitos.has(bi)) {
      const bloco = montar(`b${bi}`, b.linhas, meus, b.passo)
      saida.push({ ...bloco, editavel: false, motivo: MOTIVOS.misturado, tracos: [] })
      return
    }
    // Uma linha só, com estilos diferentes: um bloco por estilo.
    const partes = b.linhas.length === 1 && new Set(meus.map(estiloDoTrecho)).size > 1 ? dividirLinha(b.linhas[0], meus) : null
    if (partes) partes.forEach((p, k) => saida.push(montar(`b${bi}s${k}`, [p.linha], p.trechos, null)))
    else saida.push(montar(`b${bi}`, b.linhas, meus, b.passo))
  })
  return saida
}

/** Texto inclinado da página (não editável), só para avisar ao clicar. */
export function itensInclinados(itens, vista) {
  return itensRetos(itens)
    .filter((i) => !i.reto && i.str.trim())
    .map((i) => ({ x: i.x - vista[0], y: vista[3] - i.y, tamanho: i.tamanho, texto: i.str, motivo: MOTIVOS.girado }))
}
