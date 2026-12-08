/**
 * Tabelas de uma página do PDF, achadas pela posição do texto: linhas
 * seguidas com duas ou mais células curtas, alinhadas nas mesmas faixas
 * horizontais. Texto em duas colunas (linhas longas lado a lado) não é
 * tabela.
 *
 * tabelasDaPagina(paragrafos, tracos) → { tabelas, paragrafos } — os
 * parágrafos que estavam nas tabelas saem da lista (ou perdem só as linhas
 * que eram células).
 */

const MAX_CELULA = 60 // caracteres: mais que isso é texto corrido, não célula

/** Linhas de todos os parágrafos, com a posição de cada uma. */
function linhasDe(paragrafos) {
  const saida = []
  paragrafos.forEach((par, pi) => {
    par.linhas.forEach((runs, li) => {
      const texto = runs.map((r) => r.texto).join('').replace(/\n/g, ' ').trim()
      if (!texto) return
      const pos = par.posLinhas?.[li] ?? { base: par.base, x0: par.x0, x1: par.x1 }
      saida.push({ pi, li, texto, runs, tamanho: par.tamanho, ...pos })
    })
  })
  return saida.sort((a, b) => a.base - b.base || a.x0 - b.x0)
}

/** Agrupa linhas pela linha de base. */
function fileirasDe(linhas) {
  const fileiras = []
  for (const l of linhas) {
    const f = fileiras[fileiras.length - 1]
    if (f && Math.abs(f.base - l.base) < Math.max(f.tamanho, l.tamanho) * 0.45) {
      f.itens.push(l)
      f.tamanho = Math.max(f.tamanho, l.tamanho)
    } else fileiras.push({ base: l.base, tamanho: l.tamanho, itens: [l] })
  }
  for (const f of fileiras) f.itens.sort((a, b) => a.x0 - b.x0)
  return fileiras
}

/**
 * Colunas da tabela. Pelas fileiras completas (com o maior número de
 * células): a 1ª célula de cada uma é a coluna 1, e assim por diante — vale
 * mesmo com cabeçalho centralizado e corpo à esquerda. Se essas colunas se
 * cruzarem, junta os itens que se sobrepõem na horizontal.
 */
function colunasDe(grupo) {
  const k = Math.max(...grupo.map((f) => f.itens.length))
  const cheias = grupo.filter((f) => f.itens.length === k)
  const colunas = Array.from({ length: k }, (_, i) => ({
    x0: Math.min(...cheias.map((f) => f.itens[i].x0)),
    x1: Math.max(...cheias.map((f) => f.itens[i].x1)),
  }))
  const ordenadas = colunas.every((c, i) => i === 0 || c.x0 >= colunas[i - 1].x1 - 1)
  return ordenadas ? colunas : faixasDe(grupo.flatMap((f) => f.itens))
}

/** Faixas horizontais formadas pelos itens (os que se sobrepõem ficam juntos). */
function faixasDe(itens) {
  const faixas = []
  for (const it of [...itens].sort((a, b) => a.x0 - b.x0)) {
    const f = faixas[faixas.length - 1]
    if (f && it.x0 <= f.x1 + 2) f.x1 = Math.max(f.x1, it.x1)
    else faixas.push({ x0: it.x0, x1: it.x1 })
  }
  return faixas
}

const candidata = (f) => f.itens.length >= 2 && f.itens.every((i) => i.texto.length <= MAX_CELULA)

const mediana = (v) => {
  const s = [...v].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)] ?? 0
}

export function tabelasDaPagina(paragrafos, tracos = []) {
  const fileiras = fileirasDe(linhasDe(paragrafos))
  const tabelas = []
  const usadas = new Set() // `${pi}:${li}`

  let i = 0
  while (i < fileiras.length) {
    if (!candidata(fileiras[i])) {
      i += 1
      continue
    }
    // Fileiras seguidas, sem buraco grande entre elas.
    let j = i + 1
    while (j < fileiras.length && candidata(fileiras[j]) && fileiras[j].base - fileiras[j - 1].base <= fileiras[j - 1].tamanho * 3.5) j += 1
    const grupo = fileiras.slice(i, j)
    i = j
    if (grupo.length < 2) continue
    const itens = grupo.flatMap((f) => f.itens)
    const faixas = colunasDe(grupo)
    if (faixas.length < 2) continue
    // Duas colunas de texto não são tabela: células de tabela costumam ser curtas.
    if (faixas.length === 2 && mediana(itens.map((x) => x.texto.length)) > 40) continue

    // Coluna de cada item: a que mais se sobrepõe a ele (ou a de centro mais perto).
    const faixaDe = (it) => {
      let melhor = 0
      let nota = -Infinity
      faixas.forEach((f, k) => {
        const sobre = Math.min(f.x1, it.x1) - Math.max(f.x0, it.x0)
        const v = sobre > 0 ? sobre : -Math.abs((f.x0 + f.x1) / 2 - (it.x0 + it.x1) / 2)
        if (v > nota) {
          nota = v
          melhor = k
        }
      })
      return melhor
    }
    // Limites: a tabela vai das bordas desenhadas (se houver) ou do texto, com uma folga;
    // cada coluna começa logo antes do texto mais à esquerda dela.
    const folga = Math.min(6, mediana(itens.map((x) => x.tamanho)) * 0.5)
    const topo = grupo[0].base - grupo[0].tamanho * 1.1
    const fundo = grupo[grupo.length - 1].base + grupo[grupo.length - 1].tamanho * 0.5
    const xt0 = faixas[0].x0 - folga
    const xt1 = faixas[faixas.length - 1].x1 + folga
    const linhasDaTabela = tracos.filter((d) => d.x1 - d.x0 > 10 && d.y >= topo - 12 && d.y <= fundo + 12 && d.x0 <= xt1 && d.x1 >= xt0)
    const bordas = linhasDaTabela.length > 0
    const x0 = bordas ? Math.min(xt0, ...linhasDaTabela.map((d) => d.x0)) : xt0
    const x1 = bordas ? Math.max(xt1, ...linhasDaTabela.map((d) => d.x1)) : xt1
    const cortes = [x0, ...faixas.slice(1).map((f, k) => Math.max(faixas[k].x1 + 1, f.x0 - folga)), x1]
    const larguras = cortes.slice(1).map((c, k) => c - cortes[k])

    const linhas = grupo.map((f) => {
      const celulas = Array(faixas.length).fill(null)
      for (const it of f.itens) {
        const k = faixaDe(it)
        // Alinhamento dentro da célula: sobra igual dos dois lados = centro; só à esquerda = direita.
        const esq = it.x0 - cortes[k]
        const dir = cortes[k + 1] - it.x1
        const tolerancia = Math.max(3, (cortes[k + 1] - cortes[k]) * 0.08)
        const alinhamento = esq > folga + 3 && Math.abs(esq - dir) < tolerancia ? 'centro' : esq > folga + 3 && dir <= folga + 3 ? 'direita' : 'esquerda'
        if (celulas[k]) celulas[k].trechos.push({ ...it.runs[0], texto: ' ' }, ...it.runs)
        else celulas[k] = { trechos: [...it.runs], alinhamento, x0: it.x0, x1: it.x1, base: it.base, tamanho: it.tamanho }
        usadas.add(`${it.pi}:${it.li}`)
      }
      return { base: f.base, tamanho: f.tamanho, celulas }
    })
    tabelas.push({ tipo: 'tabela', x0, x1, topo, fundo, larguras, linhas, bordas, tamanho: mediana(itens.map((x) => x.tamanho)) })
  }

  if (!tabelas.length) return { tabelas, paragrafos }

  // Parágrafos: tira as linhas que viraram células.
  const restantes = []
  paragrafos.forEach((par, pi) => {
    const ficam = par.linhas.map((_, li) => li).filter((li) => !usadas.has(`${pi}:${li}`))
    if (ficam.length === par.linhas.length) restantes.push(par)
    else if (ficam.length) {
      const linhas = ficam.map((li) => par.linhas[li])
      const posLinhas = ficam.map((li) => par.posLinhas?.[li] ?? { base: par.base, x0: par.x0, x1: par.x1 })
      const trechos = linhas.flatMap((runs, k) => (k ? [{ ...runs[0], texto: '\n' }, ...runs] : runs))
      restantes.push({
        ...par,
        linhas,
        posLinhas,
        trechos,
        x0: Math.min(...posLinhas.map((p) => p.x0)),
        x1: Math.max(...posLinhas.map((p) => p.x1)),
        base: posLinhas[0].base,
        topo: posLinhas[0].base - par.tamanho * 0.9,
        fundo: posLinhas[posLinhas.length - 1].base + par.tamanho * 0.25,
      })
    }
  })
  return { tabelas, paragrafos: restantes }
}
