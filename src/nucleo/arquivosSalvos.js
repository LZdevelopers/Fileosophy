import { apagarVarios, guardarVarios, lerSeguro, lerTudo } from './rascunho'

/*
 * Arquivos (fotos, PDFs…) dentro do que se salva: cada arquivo é gravado UMA
 * vez, na própria chave ("<prefixo>arq:<id>"), e o valor salvo guarda só a
 * referência { __arq: id }. Antes, cada alteração regravava a foto inteira
 * (vários MB) e o histórico do Ctrl+Z regravava todas as versões dela a
 * cada vez — lento, e o banco ficava ocupado.
 *
 * O mesmo arquivo (o mesmo objeto) usado no projeto e no histórico vira uma
 * referência só. Arquivos que nada mais usa são apagados ao abrir o projeto.
 */

const ids = new WeakMap() // Blob → id
const gravados = new Set() // "<prefixo>arq:<id>" já no banco
const lidos = new Map() // "<prefixo>arq:<id>" → Blob (o mesmo objeto sempre: o id não muda)
const MARCA = '__arq'
const chaveDo = (prefixo, id) => `${prefixo}arq:${id}`
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

const ehObjetoSimples = (v) => v && typeof v === 'object' && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null)

/** Troca os arquivos por referências; os que ainda não estão no banco vão para `novos`. */
function empacotar(valor, prefixo, novos) {
  if (valor instanceof Blob) {
    let id = ids.get(valor)
    if (!id) {
      id = novoId()
      ids.set(valor, id)
    }
    const chave = chaveDo(prefixo, id)
    if (!gravados.has(chave) && !novos.some(([c]) => c === chave)) novos.push([chave, valor])
    return { [MARCA]: id }
  }
  if (Array.isArray(valor)) return valor.map((v) => empacotar(v, prefixo, novos))
  if (ehObjetoSimples(valor)) {
    const saida = {}
    for (const [k, v] of Object.entries(valor)) saida[k] = empacotar(v, prefixo, novos)
    return saida
  }
  return valor
}

async function desempacotar(valor, prefixo) {
  if (Array.isArray(valor)) return Promise.all(valor.map((v) => desempacotar(v, prefixo)))
  if (!ehObjetoSimples(valor)) return valor
  if (typeof valor[MARCA] === 'string' && Object.keys(valor).length === 1) {
    const chave = chaveDo(prefixo, valor[MARCA])
    if (lidos.has(chave)) return lidos.get(chave)
    const blob = await lerSeguro(chave)
    if (!(blob instanceof Blob)) return null
    ids.set(blob, valor[MARCA])
    gravados.add(chave)
    lidos.set(chave, blob)
    return blob
  }
  const saida = {}
  for (const [k, v] of Object.entries(valor)) saida[k] = await desempacotar(v, prefixo)
  return saida
}

/** Grava `valor` em `chave`, com os arquivos à parte (só os novos), tudo numa transação. */
export async function guardarComArquivos(chave, valor, prefixo) {
  const novos = []
  const v = empacotar(valor, prefixo, novos)
  await guardarVarios([...novos, [chave, v]])
  for (const [c, blob] of novos) {
    gravados.add(c)
    lidos.set(c, blob)
  }
}

/** Lê `chave` e devolve os arquivos no lugar das referências (rejeita se a leitura falhar). */
export async function lerComArquivos(chave, prefixo) {
  return desempacotar(await lerSeguro(chave), prefixo)
}

/** Apaga os arquivos do projeto que nada mais usa (rodar com o projeto fechado). */
export async function limparArquivosSoltos(prefixo) {
  const tudo = await lerTudo(prefixo)
  if (!tudo.length) return 0
  const usados = new Set()
  const coletar = (v) => {
    if (Array.isArray(v)) v.forEach(coletar)
    else if (ehObjetoSimples(v)) {
      if (typeof v[MARCA] === 'string') usados.add(v[MARCA])
      else Object.values(v).forEach(coletar)
    }
  }
  const arquivos = []
  for (const [chave, valor] of tudo) {
    if (chave.startsWith(`${prefixo}arq:`)) arquivos.push(chave)
    else coletar(valor)
  }
  const soltos = arquivos.filter((c) => !usados.has(c.slice(`${prefixo}arq:`.length)))
  if (soltos.length) {
    await apagarVarios(soltos)
    for (const c of soltos) {
      gravados.delete(c)
      lidos.delete(c)
    }
  }
  return soltos.length
}
