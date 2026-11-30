/**
 * Rascunhos dos editores, guardados no próprio navegador (IndexedDB): o
 * projeto e os arquivos usados. Sair da página (ou fechar a aba) e voltar
 * recupera a edição. Nada sai do aparelho.
 *
 * Os arquivos ficam em chaves próprias ("video:arquivo:f3") e o projeto em
 * outra ("video:projeto"): o projeto muda o tempo todo; os arquivos, não.
 * Tudo falha em silêncio (janela anônima, armazenamento cheio…).
 */
const BANCO = 'hipotetic'
const LOJA = 'rascunhos'

function abrir() {
  return new Promise((ok, falha) => {
    if (typeof indexedDB === 'undefined') return falha(new Error('sem IndexedDB'))
    const pedido = indexedDB.open(BANCO, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA)
    pedido.onsuccess = () => ok(pedido.result)
    pedido.onerror = () => falha(pedido.error)
    pedido.onblocked = () => falha(new Error('IndexedDB bloqueado'))
  })
}

/** Nunca deixa o editor esperando para sempre (banco travado, aba antiga segurando…). */
const comPrazo = (promessa, ms = 4000) => Promise.race([promessa, new Promise((_, falha) => setTimeout(() => falha(new Error('IndexedDB demorou demais')), ms))])

const acompanharOperar = (...args) => acompanhar(operar(...args))

async function operar(modo, fn, ms = 4000) {
  const db = await comPrazo(abrir())
  try {
    return await comPrazo(new Promise((ok, falha) => {
      const tx = db.transaction(LOJA, modo)
      const resultado = fn(tx.objectStore(LOJA))
      tx.oncomplete = () => ok(resultado?.result)
      tx.onerror = () => falha(tx.error)
      tx.onabort = () => falha(tx.error)
    }), ms)
  } finally {
    db.close()
  }
}

/*
 * Gravações em andamento: abrir um projeto espera elas terminarem (sair de um
 * projeto grava a foto inteira; ler logo em seguida não pode pegar o antigo).
 */
const emAndamento = new Set()
const acompanhar = (promessa) => {
  emAndamento.add(promessa)
  promessa.finally(() => emAndamento.delete(promessa)).catch(() => {})
  return promessa
}
/** Espera todas as gravações em andamento (até `ms`). */
export async function esperarGravacoes(ms = 20000) {
  const fim = Date.now() + ms
  while (emAndamento.size && Date.now() < fim) await Promise.race([Promise.allSettled([...emAndamento]), new Promise((ok) => setTimeout(ok, Math.max(0, fim - Date.now())))])
}

export const guardar = (chave, valor) => acompanhar(operar('readwrite', (loja) => loja.put(valor, chave), 30000).catch(() => {}))
export const apagar = (chave) => acompanhar(operar('readwrite', (loja) => loja.delete(chave), 30000).catch(() => {}))

/**
 * Lê uma chave. Com o banco ocupado (gravando uma foto grande), a leitura
 * espera na fila: prazo longo e novas tentativas. Se mesmo assim falhar,
 * REJEITA — quem lê não pode confundir "falhou" com "não tem nada salvo"
 * (senão gravaria o vazio por cima do projeto).
 */
export async function lerSeguro(chave, tentativas = 3) {
  let erro
  for (let i = 0; i < tentativas; i += 1) {
    try {
      return await operar('readonly', (loja) => loja.get(chave), 20000)
    } catch (e) {
      erro = e
      await new Promise((ok) => setTimeout(ok, 400 * (i + 1)))
    }
  }
  throw erro
}
/** Como lerSeguro, mas falhar vira undefined (para quem só quer "se tiver, usa"). */
export const ler = (chave) => lerSeguro(chave).catch(() => undefined)

/** Apaga todas as chaves que começam com `prefixo` ("video:"). */
export const apagarTudo = (prefixo) =>
  acompanharOperar('readwrite', (loja) => {
    const cursor = loja.openCursor()
    cursor.onsuccess = () => {
      const c = cursor.result
      if (!c) return
      if (String(c.key).startsWith(prefixo)) c.delete()
      c.continue()
    }
  }).catch(() => {})

/** Copia (ou move) todas as chaves de `de` para `para`, mantendo o resto do nome. */
export const copiarTudo = (de, para, { mover = false } = {}) =>
  acompanharOperar('readwrite', (loja) => {
    const achados = []
    const cursor = loja.openCursor(IDBKeyRange.bound(de, `${de}\uffff`))
    cursor.onsuccess = () => {
      const c = cursor.result
      if (c) {
        if (String(c.key).startsWith(de)) achados.push([String(c.key), c.value])
        return c.continue()
      }
      for (const [chave, valor] of achados) {
        loja.put(valor, para + chave.slice(de.length))
        if (mover) loja.delete(chave)
      }
    }
  }, 60000).catch(() => {})

/** Todas as chaves que começam com `prefixo`, como [[chave, valor], …]. */
export const lerTudo = (prefixo) =>
  operar(
    'readonly',
    (loja) => {
      const achados = []
      const cursor = loja.openCursor(IDBKeyRange.bound(prefixo, `${prefixo}\uffff`))
      cursor.onsuccess = () => {
        const c = cursor.result
        if (!c) return
        achados.push([String(c.key), c.value])
        c.continue()
      }
      return { get result() {
        return achados
      } }
    },
    60000,
  ).catch(() => [])

/** Grava vários [[chave, valor], …] de uma vez (tudo ou nada). */
export const guardarVarios = (pares) => acompanharOperar('readwrite', (loja) => pares.forEach(([chave, valor]) => loja.put(valor, chave)), 60000)

/** "há 5 min", "há 2 h", "ontem"… para avisar de quando é o rascunho. */
export function haQuanto(quando) {
  const s = (Date.now() - quando) / 1000
  if (s < 90) return 'agora há pouco'
  if (s < 3600) return `há ${Math.round(s / 60)} min`
  if (s < 86400) return `há ${Math.round(s / 3600)} h`
  return s < 172800 ? 'ontem' : `há ${Math.round(s / 86400)} dias`
}
