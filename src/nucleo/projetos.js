import { produto } from '../textos'
import { m, t } from '../i18n/index.js'
import { createContext, useContext, useEffect, useRef } from 'react'
import { apagar, apagarTudo, copiarTudo, guardar, guardarVarios, ler, lerTudo } from './rascunho'

/*
 * "Meus projetos" dos editores: cada edição é um projeto com nome, data e
 * prévia, guardado no próprio navegador (IndexedDB). O editor aberto salva
 * tudo no espaço do projeto (prefixo "projeto:<editor>:<id>:"), então dá
 * para ter várias edições ao mesmo tempo e voltar a qualquer uma.
 *
 *   projetos:<editor>                 lista [{ id, nome, nomeManual, criado, mexido, vazio, previa }]
 *   projetos:<editor>:previa:<id>     a imagem da prévia (Blob)
 *   projeto:<editor>:<id>:...         o que o editor salvou
 */

export const ContextoProjeto = createContext(null)
/** O projeto aberto ({ slug, id, atualizar }) ou null fora de "Meus projetos". */
export const useProjeto = () => useContext(ContextoProjeto)

const chaveLista = (slug) => `projetos:${slug}`
const chavePrevia = (slug, id) => `projetos:${slug}:previa:${id}`
export const prefixoDoProjeto = (slug, id) => `projeto:${slug}:${id}:`
const novoIdProjeto = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
// Guardado assim (em português) na lista; quem mostra usa nomeVisivel().
export const NOME_PADRAO = m('Projeto sem nome')
/** Nome para mostrar: o nome padrão aparece na língua da página. */
export const nomeVisivel = (nome) => (!nome || nome === NOME_PADRAO ? t(NOME_PADRAO) : nome)

/* Quem mostra a lista é avisado quando ela muda (prévia nova, nome…). */
const ouvintes = new Set()
export const ouvirProjetos = (fn) => {
  ouvintes.add(fn)
  return () => ouvintes.delete(fn)
}
const avisar = (slug) => ouvintes.forEach((fn) => fn(slug))

/* Uma mudança na lista por vez (ler → mudar → gravar). */
let fila = Promise.resolve()
const emFila = (fn) => {
  const r = fila.then(fn)
  fila = r.catch(() => {})
  return r
}

/*
 * Antes de existir "Meus projetos", cada editor guardava uma edição só.
 * Na primeira vez, ela vira um projeto (nada se perde).
 */
const LEGADO = {
  'imagem/editor': {
    prefixo: 'ferramenta:imagem/editor:',
    ler: async () => {
      const p = (await ler('ferramenta:imagem/editor:projeto'))?.v
      return p?.base ? { nome: p.nome } : null
    },
  },
  'pdf/editor': {
    prefixo: 'ferramenta:pdf/editor:',
    ler: async () => {
      const p = (await ler('ferramenta:pdf/editor:projeto'))?.v
      return p?.fontes?.length || p?.paginas?.length ? { nome: p.nome?.replace(/-editado$/, '') } : null
    },
  },
  'video/editor': {
    prefixo: 'video:',
    ler: async () => {
      const s = await ler('video:projeto')
      return s?.p?.clipes?.length ? { nome: Object.values(s.fontes ?? {})[0]?.nome?.replace(/\.[^.]+$/, '') } : null
    },
  },
  'audio/editor': {
    prefixo: 'audio:',
    ler: async () => ((await ler('audio:projeto'))?.arquivos?.length ? {} : null),
  },
}

async function lerLista(slug) {
  const lista = await ler(chaveLista(slug))
  if (Array.isArray(lista)) return lista
  // Primeira vez: traz a edição antiga, se houver.
  const novos = []
  const legado = LEGADO[slug]
  const antigo = legado ? await legado.ler().catch(() => null) : null
  if (antigo) {
    const id = novoIdProjeto()
    await copiarTudo(legado.prefixo, prefixoDoProjeto(slug, id), { mover: true })
    const agora = Date.now()
    novos.push({ id, nome: antigo.nome || NOME_PADRAO, nomeManual: false, criado: agora, mexido: agora, vazio: false, previa: 0 })
  }
  await guardar(chaveLista(slug), novos)
  return novos
}

const ordenar = (lista) => [...lista].sort((a, b) => b.mexido - a.mexido)

/** Os projetos do editor, o último mexido primeiro. */
export const listarProjetos = (slug) => emFila(async () => ordenar(await lerLista(slug)))

/** Muda a lista (dentro da fila) e avisa quem estiver mostrando. */
const mudarLista = (slug, fn) =>
  emFila(async () => {
    const lista = await lerLista(slug)
    const r = await fn(lista)
    await guardar(chaveLista(slug), r.lista)
    avisar(slug)
    return r.valor
  })

export const criarProjeto = (slug) =>
  mudarLista(slug, (lista) => {
    const agora = Date.now()
    const projeto = { id: novoIdProjeto(), nome: NOME_PADRAO, nomeManual: false, criado: agora, mexido: agora, vazio: true, previa: 0 }
    return { lista: [...lista, projeto], valor: projeto }
  })

export const renomearProjeto = (slug, id, nome) =>
  mudarLista(slug, (lista) => ({ lista: lista.map((x) => (x.id === id ? { ...x, nome: nome.trim() || NOME_PADRAO, nomeManual: Boolean(nome.trim()) } : x)) }))

export const excluirProjeto = (slug, id) =>
  mudarLista(slug, async (lista) => {
    await apagarTudo(prefixoDoProjeto(slug, id))
    await apagar(chavePrevia(slug, id))
    return { lista: lista.filter((x) => x.id !== id) }
  })

export const duplicarProjeto = (slug, id) =>
  mudarLista(slug, async (lista) => {
    const original = lista.find((x) => x.id === id)
    if (!original) return { lista }
    const copia = { ...original, id: novoIdProjeto(), nome: t('{nome} (cópia)', { nome: nomeVisivel(original.nome) }), nomeManual: true, criado: Date.now(), mexido: Date.now() }
    await copiarTudo(prefixoDoProjeto(slug, id), prefixoDoProjeto(slug, copia.id))
    const previa = await ler(chavePrevia(slug, id))
    if (previa) await guardar(chavePrevia(slug, copia.id), previa)
    return { lista: [...lista, copia], valor: copia }
  })

/**
 * O editor conta como está o projeto: { vazio, nome, previa (Blob | null), mexido }.
 * `previa` undefined mantém a anterior; o nome só vale enquanto a pessoa não renomeou.
 */
export const atualizarProjeto = (slug, id, { previa, nome, ...resto }) =>
  mudarLista(slug, async (lista) => {
    if (previa !== undefined) {
      if (previa) await guardar(chavePrevia(slug, id), previa)
      else await apagar(chavePrevia(slug, id))
    }
    return {
      lista: lista.map((x) => {
        if (x.id !== id) return x
        const n = { ...x, ...resto }
        if (x.vazio && resto.vazio === false && !resto.mexido) n.mexido = Date.now() // recebeu o primeiro arquivo
        if (nome && !x.nomeManual) n.nome = nome
        if (previa !== undefined) n.previa = previa ? (x.previa ?? 0) + 1 : 0
        return n
      }),
    }
  })

/** Um projeto que nunca recebeu nada (criou e saiu) não fica na lista. */
const nuncaUsado = (x) => x.vazio && !x.previa && x.mexido === x.criado
export const descartarSeVazio = (slug, id) =>
  mudarLista(slug, async (lista) => {
    const x = lista.find((q) => q.id === id)
    if (!x || !nuncaUsado(x)) return { lista }
    await apagarTudo(prefixoDoProjeto(slug, id))
    return { lista: lista.filter((q) => q.id !== id) }
  })

/** Ao mostrar a lista: tira os que foram criados e largados (ex.: recarregou a página sem abrir arquivo). */
export const limparNuncaUsados = (slug) =>
  mudarLista(slug, async (lista) => {
    const largados = lista.filter(nuncaUsado)
    if (!largados.length) return { lista }
    for (const x of largados) await apagarTudo(prefixoDoProjeto(slug, x.id))
    return { lista: lista.filter((x) => !nuncaUsado(x)) }
  })

export const lerPrevia = (slug, id) => ler(chavePrevia(slug, id))

/* ─── Compartilhar: o projeto inteiro num arquivo ─────────────────────────
 * Um ZIP com "projeto.json" (o que o editor salvou, com os arquivos trocados
 * por referências) e os arquivos em "arquivos/N". Quem recebe abre em
 * "Meus projetos" e ganha uma cópia para editar. Nada passa por servidor.
 */
export const EXTENSAO_PROJETO = 'fileosophy'
// Projetos compartilhados antes da troca de nome (.hipotetic) continuam abrindo.
export const EXTENSOES_PROJETO = [EXTENSAO_PROJETO, 'hipotetic']
const APP = 'fileosophy'
const APPS_ACEITOS = new Set([APP, 'hipotetic'])
const FORMATO = 1
// O resultado já processado (Baixar) não vai junto: refaz-se em segundos.
const FICA_DE_FORA = new Set(['resultado'])

/** Mensagem que a tela mostra quando o arquivo não serve. */
export class ErroProjeto extends Error {
  constructor(mensagem, extra = {}) {
    super(mensagem)
    Object.assign(this, extra)
  }
}

function empacotar(valor, arquivos) {
  if (valor instanceof Blob) {
    arquivos.push(valor)
    return { __blob: arquivos.length - 1, tipo: valor.type, nome: valor instanceof File ? valor.name : undefined, modificado: valor instanceof File ? valor.lastModified : undefined }
  }
  if (valor instanceof ArrayBuffer) {
    arquivos.push(new Blob([valor]))
    return { __bytes: arquivos.length - 1 }
  }
  if (ArrayBuffer.isView(valor)) {
    arquivos.push(new Blob([valor]))
    return { __vista: arquivos.length - 1, classe: valor.constructor.name }
  }
  if (valor instanceof Date) return { __data: valor.getTime() }
  if (Array.isArray(valor)) return valor.map((v) => empacotar(v, arquivos))
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, empacotar(v, arquivos)]))
  return valor
}

function desempacotar(valor, pasta) {
  if (Array.isArray(valor)) return valor.map((v) => desempacotar(v, pasta))
  if (!valor || typeof valor !== 'object') return valor
  const dados = (n) => {
    const d = pasta[`arquivos/${n}`]
    if (!d) throw new ErroProjeto(t('O arquivo do projeto está incompleto.'))
    return d
  }
  if (typeof valor.__blob === 'number') {
    const d = dados(valor.__blob)
    return valor.nome != null ? new File([d], valor.nome, { type: valor.tipo, lastModified: valor.modificado }) : new Blob([d], { type: valor.tipo })
  }
  if (typeof valor.__bytes === 'number') return dados(valor.__bytes).slice().buffer
  if (typeof valor.__vista === 'number') {
    const Classe = globalThis[valor.classe] ?? Uint8Array
    const b = dados(valor.__vista).slice().buffer
    return new Classe(b, 0, b.byteLength / (Classe.BYTES_PER_ELEMENT || 1))
  }
  if (typeof valor.__data === 'number') return new Date(valor.__data)
  return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, desempacotar(v, pasta)]))
}

/** Nome de arquivo seguro a partir do nome do projeto. */
const nomeDeArquivo = (nome) => nomeVisivel(nome).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || t('projeto')

/** Gera o arquivo do projeto (File .fileosophy). */
export async function exportarProjeto(slug, id) {
  const lista = await listarProjetos(slug)
  const projeto = lista.find((x) => x.id === id)
  if (!projeto) throw new ErroProjeto(t('Este projeto não existe mais.'))
  const prefixo = prefixoDoProjeto(slug, id)
  const arquivos = []
  const chaves = (await lerTudo(prefixo))
    .map(([chave, valor]) => [chave.slice(prefixo.length), valor])
    .filter(([chave]) => !FICA_DE_FORA.has(chave))
    .map(([chave, valor]) => [chave, empacotar(valor, arquivos)])
  const previa = await lerPrevia(slug, id)
  const meta = { app: APP, formato: FORMATO, editor: slug, nome: projeto.nome, criado: projeto.criado, chaves, previa: previa ? empacotar(previa, arquivos) : null }
  const { zipSync, strToU8 } = await import('fflate')
  const pasta = { 'projeto.json': strToU8(JSON.stringify(meta)) }
  for (let i = 0; i < arquivos.length; i += 1) pasta[`arquivos/${i}`] = [new Uint8Array(await arquivos[i].arrayBuffer()), { level: 0 }] // fotos e vídeos já vêm comprimidos
  return new File([zipSync(pasta)], `${nomeDeArquivo(projeto.nome)}.${EXTENSAO_PROJETO}`, { type: 'application/zip' })
}

/** Abre um arquivo de projeto como um projeto novo deste editor. Devolve o projeto criado. */
export async function importarProjeto(slug, arquivo) {
  const { unzipSync, strFromU8 } = await import('fflate')
  let meta
  let pasta
  try {
    pasta = unzipSync(new Uint8Array(await arquivo.arrayBuffer()))
    meta = JSON.parse(strFromU8(pasta['projeto.json']))
  } catch {
    throw new ErroProjeto(t('“{arquivo}” não é um arquivo de projeto do {site}.', { arquivo: arquivo.name, site: produto.nome }))
  }
  if (!APPS_ACEITOS.has(meta?.app) || !Array.isArray(meta.chaves)) throw new ErroProjeto(t('“{arquivo}” não é um arquivo de projeto do {site}.', { arquivo: arquivo.name, site: produto.nome }))
  if (meta.formato > FORMATO) throw new ErroProjeto(t('Este projeto foi feito numa versão mais nova do site. Recarregue a página e tente de novo.'))
  if (meta.editor !== slug) throw new ErroProjeto(t('Este projeto é de outro editor.'), { editor: meta.editor })
  const id = novoIdProjeto()
  const prefixo = prefixoDoProjeto(slug, id)
  const pares = meta.chaves.map(([chave, valor]) => [prefixo + chave, desempacotar(valor, pasta)])
  const previa = meta.previa ? desempacotar(meta.previa, pasta) : null
  if (previa) pares.push([chavePrevia(slug, id), previa])
  await guardarVarios(pares)
  return mudarLista(slug, (lista) => {
    const agora = Date.now()
    const projeto = { id, nome: meta.nome || NOME_PADRAO, nomeManual: true, criado: agora, mexido: agora, vazio: false, previa: previa ? 1 : 0 }
    return { lista: [...lista, projeto], valor: projeto }
  })
}

/** Reduz o que o editor mostrou (canvas, imagem, bitmap…) para uma prévia pequena. */
async function paraPrevia(fonte) {
  if (!fonte) return null
  if (fonte instanceof Blob) fonte = await createImageBitmap(fonte)
  const w0 = fonte.width ?? fonte.videoWidth
  const h0 = fonte.height ?? fonte.videoHeight
  if (!w0 || !h0) return null
  const k = Math.min(1, 640 / w0, 480 / h0)
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w0 * k))
  c.height = Math.max(1, Math.round(h0 * k))
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(fonte, 0, 0, c.width, c.height)
  return new Promise((ok) => c.toBlob(ok, 'image/webp', 0.85))
}

/**
 * Dentro de um editor: mantém o projeto da lista em dia (nome, prévia e
 * "editado há…"). `pronto` = o editor já leu o que estava salvo; `versao`
 * muda a cada mudança (o próprio estado serve); `gerar` devolve o que
 * desenhar na prévia (canvas, bitmap, imagem…).
 */
export function useProjetoSalvo({ pronto = true, vazio, versao, nome, gerar }) {
  const projeto = useProjeto()
  const gerarRef = useRef(gerar)
  gerarRef.current = gerar
  const inicial = useRef(null) // { versao } vista ao abrir: abrir não conta como mexer
  const pendente = useRef(null)
  const ultima = useRef(0) // a prévia mais nova pedida: uma mais antiga que termine depois não vale
  const teveConteudo = useRef(false) // só esvazia a prévia se a pessoa tirou o conteúdo (não se o editor abriu vazio)
  // Recebeu o primeiro arquivo: marca na hora (a prévia vem depois), para o projeto nunca ser tido como vazio.
  const informado = useRef(null)
  useEffect(() => {
    if (!projeto || !pronto || informado.current === vazio) return
    informado.current = vazio
    if (!vazio) projeto.atualizar({ vazio: false })
  }, [projeto, pronto, vazio])
  useEffect(() => {
    if (!projeto || !pronto) return undefined
    if (!inicial.current) inicial.current = { versao }
    const mexeu = !Object.is(versao, inicial.current.versao)
    if (!vazio) teveConteudo.current = true
    const rodar = async () => {
      if (pendente.current === rodar) pendente.current = null
      // Abriu vazio (projeto novo, ou não deu para ler o salvo): não mexe na lista.
      if (vazio && !teveConteudo.current) return
      const vez = (ultima.current += 1)
      let previa = vazio ? null : undefined
      if (!vazio) {
        try {
          previa = (await paraPrevia(await gerarRef.current?.())) ?? undefined
        } catch (e) {
          console.warn('Prévia do projeto falhou:', e)
        }
      }
      if (vez !== ultima.current) return // já tem uma prévia mais nova a caminho
      projeto.atualizar({ vazio, nome: nome || undefined, previa, ...(mexeu ? { mexido: Date.now() } : {}) })
    }
    pendente.current = rodar
    const espera = setTimeout(rodar, 1200)
    return () => clearTimeout(espera)
  }, [projeto, pronto, vazio, versao, nome])
  // Saiu antes da hora: grava já.
  useEffect(() => () => pendente.current?.(), [])
}
