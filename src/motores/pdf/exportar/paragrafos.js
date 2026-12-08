/**
 * Parágrafos do PDF para recriar em outros formatos (funções puras, sem
 * navegador): estilo de cada trecho com o nome da fonte para o Office e a
 * ordem de leitura de uma página (colunas).
 */
import { estiloDaFonte } from '../conteudo.js'

/* ─── Fontes nos programas de escritório ──────────────────────────────── */

const NOMES_OFFICE = { arimo: 'Arial', carlito: 'Calibri', tinos: 'Times New Roman', caladea: 'Cambria', cousine: 'Courier New' }

/**
 * Nome da fonte para o Word/PowerPoint: o da família original quando dá
 * para reconhecer ("OpenSans-Bold" → "Open Sans"); senão a equivalente comum.
 */
export function fonteOffice(bloco) {
  if (bloco.fonteExata) return NOMES_OFFICE[bloco.fonte] ?? 'Arial'
  const familia = bloco.fonteOriginal ? estiloDaFonte(bloco.fonteOriginal).familia : ''
  const limpa = familia.replace(/[^A-Za-z0-9 ]/g, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim()
  if (limpa.length >= 3 && !/^(F|T|TT|C)\d/i.test(limpa)) return limpa
  return NOMES_OFFICE[bloco.fonte] ?? 'Arial'
}

/* ─── Parágrafos ──────────────────────────────────────────────────────── */

const estiloDe = (b, tamanho = b.tamanho) => ({
  tamanho: Math.round(tamanho * 2) / 2,
  negrito: b.negrito,
  italico: b.italico,
  cor: /^#[0-9a-f]{6}$/i.test(b.cor) ? b.cor.toUpperCase() : '#000000',
  fonte: fonteOffice(b),
  sublinhado: Boolean(b.sublinhado),
  tachado: Boolean(b.tachado),
})

/**
 * Junta os pedaços de uma mesma linha com estilos diferentes (o
 * blocosDaPagina separa "Nome: **João**" em dois) num parágrafo com vários
 * trechos. Cada parágrafo:
 *   { x0, x1, topo, fundo, tamanho, alinhamento, passo, editavel,
 *     trechos: [{ texto, ...estilo }]            (texto corrido, "\n" = quebra do autor)
 *     linhas:  [[{ texto, ...estilo }]]          (cada linha como está no PDF)
 *     posLinhas: [{ base, x0, x1 }]             (onde cada linha está)
 *     ids: { textos, tracos } }                   (o que sai do fundo quando vira texto)
 */
export function paragrafosDe(blocos) {
  const grupos = new Map()
  for (const b of blocos) {
    if (!b.texto?.trim()) continue
    const chave = /^(b\d+)s\d+$/.exec(b.id)?.[1] ?? b.id
    if (!grupos.has(chave)) grupos.set(chave, [])
    grupos.get(chave).push(b)
  }
  const saida = []
  for (const partes of grupos.values()) {
    partes.sort((a, b) => a.x0 - b.x0)
    const b0 = partes[0]
    const tamanho = Math.max(...partes.map((p) => p.tamanho))
    const comuns = {
      x0: Math.min(...partes.map((p) => p.x0)),
      x1: Math.max(...partes.map((p) => p.x1)),
      topo: Math.min(...partes.map((p) => p.topo)),
      fundo: Math.max(...partes.map((p) => p.fundo)),
      base: b0.linhas[0]?.base ?? b0.topo + tamanho * 0.9,
      tamanho,
      editavel: partes.every((p) => p.editavel),
      ids: { textos: partes.flatMap((p) => p.trechos ?? []), tracos: partes.flatMap((p) => p.tracos ?? []) },
    }
    if (partes.length === 1) {
      const est = estiloDe(b0)
      saida.push({
        ...comuns,
        alinhamento: b0.alinhamento,
        passo: b0.passo,
        trechos: [{ texto: b0.texto, ...est }],
        linhas: b0.linhas.map((l) => [{ texto: l.texto, ...est }]),
        posLinhas: b0.linhas.map((l) => ({ base: l.base, x0: l.x0, x1: l.x1 })),
      })
      continue
    }
    // Uma linha com pedaços de estilos diferentes, lado a lado.
    const trechos = []
    partes.forEach((p, i) => {
      const texto = p.texto.replace(/\n/g, ' ')
      if (i > 0) {
        const ant = partes[i - 1]
        const vao = p.x0 - ant.x1
        // O espaço entre os pedaços vai sozinho, sem sublinhado nem tachado.
        if (vao > p.tamanho * 0.12 && !/\s$/.test(trechos[trechos.length - 1].texto) && !/^\s/.test(texto)) trechos.push({ texto: ' ', ...estiloDe(ant), sublinhado: false, tachado: false })
      }
      trechos.push({ texto, ...estiloDe(p) })
    })
    saida.push({ ...comuns, alinhamento: 'esquerda', passo: null, trechos, linhas: [trechos], posLinhas: [{ base: comuns.base, x0: comuns.x0, x1: comuns.x1 }] })
  }
  return saida
}

/* ─── Ordem de leitura (colunas) ──────────────────────────────────────── */

/**
 * Ordem de leitura de caixas { x0, x1, topo, fundo } (corte em X e Y):
 * separa por faixas horizontais vazias; dentro de uma faixa sem corte
 * horizontal, separa colunas pelos vãos verticais. Devolve uma cópia ordenada.
 */
export function ordemDeLeitura(itens) {
  if (itens.length < 2) return [...itens]
  const tam = mediana(itens.map((i) => i.tamanho ?? 12))

  const cortar = (lista, eixo) => {
    const [ini, fim] = eixo === 'y' ? ['topo', 'fundo'] : ['x0', 'x1']
    const ord = [...lista].sort((a, b) => a[ini] - b[ini])
    const vaoMin = eixo === 'y' ? tam * 1.0 : tam * 1.2
    const grupos = [[ord[0]]]
    let alcance = ord[0][fim]
    for (const it of ord.slice(1)) {
      if (it[ini] - alcance >= vaoMin) grupos.push([])
      grupos[grupos.length - 1].push(it)
      alcance = Math.max(alcance, it[fim])
    }
    return grupos
  }

  const ordenar = (lista, profundidade = 0) => {
    if (lista.length < 2 || profundidade > 40) return [...lista].sort((a, b) => a.topo - b.topo || a.x0 - b.x0)
    const faixas = cortar(lista, 'y')
    if (faixas.length > 1) return faixas.flatMap((f) => ordenar(f, profundidade + 1))
    const colunas = cortar(lista, 'x')
    if (colunas.length > 1) return colunas.flatMap((c) => ordenar(c, profundidade + 1))
    // Sem corte: de cima para baixo (linhas na mesma altura, da esquerda para a direita).
    return [...lista].sort((a, b) => (Math.abs(a.topo - b.topo) < tam * 0.4 ? a.x0 - b.x0 : a.topo - b.topo))
  }
  return ordenar(itens)
}

function mediana(v) {
  if (!v.length) return 12
  const s = [...v].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}
