// Dicionários da interface (src/i18n/<língua>/<parte>.js) em dia com o código.
//
//   node dev/i18n.mjs            atualiza: chave nova entra com null (falta
//                                traduzir), chave que saiu do código é removida
//   node dev/i18n.mjs --conferir só confere (o npm test usa): lista o que falta
//
// Também gera src/i18n/partes.js: as partes que cada pasta de ferramenta usa,
// seguindo os imports (o vídeo usa painéis do editor de imagem, por exemplo).
//
// Acha os textos marcados no código: t('…'), m('…'), tn(n, '…', '…') e
// <Trad texto="…" />. A parte do dicionário vem da pasta do arquivo (ver
// src/i18n/carregar.js). Só textos literais: t(variavel) não é traduzível.

import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { CODIGOS, IDIOMA_PADRAO } from '../src/i18n/idiomas.js'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(RAIZ, 'src')
const PASTA_DIC = join(SRC, 'i18n')
const LINGUAS = CODIGOS.filter((c) => c !== IDIOMA_PADRAO)

// Textos que não passam por t(): conteúdo das páginas, guias e documentação (arquivos por língua), dicionários.
const FORA = [join(SRC, 'i18n'), join(SRC, 'ferramentas', 'conteudo'), join(SRC, 'guias', 'artigos'), join(SRC, 'textos'), join(SRC, 'paginas', 'documentacao')]

function arquivos(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    if (FORA.some((f) => caminho === f || caminho.startsWith(f + sep))) return []
    if (statSync(caminho).isDirectory()) return arquivos(caminho)
    return /\.(jsx?|mjs)$/.test(nome) ? [caminho] : []
  })
}

/** Parte do dicionário de um arquivo: a pasta em src/ferramentas, "motores" ou "base". */
export function parteDoArquivo(caminho) {
  const r = relative(SRC, caminho).split(sep)
  if (r[0] === 'ferramentas' && r.length > 2) return r[1]
  if (r[0] === 'motores') return 'motores'
  return 'base'
}

const LITERAL = String.raw`('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\`(?:[^\`\\$]|\\.)*\`)`
const PADROES = [
  new RegExp(String.raw`(?<![\w.$])[tm]\(\s*${LITERAL}`, 'g'),
  new RegExp(String.raw`(?<![\w.$])tn\(\s*[^,()]+(?:\([^()]*\))?\s*,\s*${LITERAL}\s*,\s*${LITERAL}`, 'g'),
  new RegExp(String.raw`<Trad\b[^>]*?\btexto=\{?${LITERAL}`, 'g'),
]
// tc('contexto', 'Texto') e mc(…): a chave é "contexto::Texto"; tnc('contexto', n, '…', '…') também.
const PADRAO_CONTEXTO = new RegExp(String.raw`(?<![\w.$])[tm]c\(\s*${LITERAL}\s*,\s*${LITERAL}`, 'g')
const PADRAO_PLURAL_CONTEXTO = new RegExp(String.raw`(?<![\w.$])tnc\(\s*${LITERAL}\s*,\s*[^,()]+(?:\([^()]*\))?\s*,\s*${LITERAL}\s*,\s*${LITERAL}`, 'g')
const lerLiteral = (lit) => new Function(`return ${lit}`)()

/** { parte: [chaves na ordem em que aparecem] } */
export function chavesDoCodigo() {
  const partes = {}
  for (const arquivo of arquivos(SRC)) {
    const codigo = readFileSync(arquivo, 'utf8')
    const parte = parteDoArquivo(arquivo)
    for (const m of codigo.matchAll(PADRAO_CONTEXTO)) (partes[parte] ??= new Set()).add(`${lerLiteral(m[1])}::${lerLiteral(m[2])}`)
    for (const m of codigo.matchAll(PADRAO_PLURAL_CONTEXTO)) for (const lit of [m[2], m[3]]) (partes[parte] ??= new Set()).add(`${lerLiteral(m[1])}::${lerLiteral(lit)}`)
    for (const padrao of PADROES) {
      for (const m of codigo.matchAll(padrao)) {
        for (const lit of m.slice(1).filter(Boolean)) {
          const chave = lerLiteral(lit)
          if (!chave.trim()) continue
          ;(partes[parte] ??= new Set()).add(chave)
        }
      }
    }
  }
  return Object.fromEntries(Object.entries(partes).map(([p, s]) => [p, [...s]]))
}

// ─── Partes por ferramenta ───────────────────────────────────────────────────

const ARQUIVO_PARTES = join(PASTA_DIC, 'partes.js')

function todosOsArquivos(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    if (statSync(caminho).isDirectory()) return todosOsArquivos(caminho)
    return /\.(jsx?|mjs)$/.test(nome) ? [caminho] : []
  })
}

/** Arquivo de um import relativo ('./painel' → painel.jsx), ou null. */
function resolverImport(de, especificador) {
  const base = resolve(dirname(de), especificador.split('?')[0])
  for (const c of [base, `${base}.js`, `${base}.jsx`, `${base}.mjs`, join(base, 'index.js'), join(base, 'index.jsx')]) {
    if (existsSync(c) && statSync(c).isFile()) return c
  }
  return null
}

/** { pasta: [partes] }: as partes com textos que o código da pasta alcança pelos imports (estáticos e import()). */
export function partesDasFerramentas(partes = chavesDoCodigo()) {
  const grafo = new Map()
  const imports = (arquivo) => {
    if (!grafo.has(arquivo)) {
      const codigo = readFileSync(arquivo, 'utf8')
      const esp = [...codigo.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)['"](\.{1,2}\/[^'"]+)['"]/gm)].map((m) => m[1])
      grafo.set(arquivo, esp.map((e) => resolverImport(arquivo, e)).filter(Boolean))
    }
    return grafo.get(arquivo)
  }
  const pastaFerramentas = join(SRC, 'ferramentas')
  const pastas = readdirSync(pastaFerramentas).filter((n) => !['conteudo', 'traducoes'].includes(n) && statSync(join(pastaFerramentas, n)).isDirectory())
  const resultado = {}
  for (const pasta of pastas.sort()) {
    const vistos = new Set()
    const fila = todosOsArquivos(join(pastaFerramentas, pasta))
    while (fila.length) {
      const a = fila.pop()
      if (vistos.has(a)) continue
      vistos.add(a)
      fila.push(...imports(a))
    }
    const usadas = new Set([pasta])
    for (const a of vistos) {
      const p = parteDoArquivo(a)
      if (p !== 'base' && partes[p]) usadas.add(p)
    }
    resultado[pasta] = [...usadas].sort((a, b) => (a === pasta ? -1 : b === pasta ? 1 : a.localeCompare(b)))
  }
  return resultado
}

const textoDasPartes = (mapa) =>
  `// Gerado por dev/i18n.mjs: partes do dicionário que cada pasta de
// src/ferramentas usa (a dela e as que o código dela importa). Não edite.
export default {
${Object.entries(mapa).map(([p, l]) => `  ${p}: [${l.map((x) => `'${x}'`).join(', ')}],`).join('\n')}
}
`

const arquivoDic = (lingua, parte) => join(PASTA_DIC, lingua, `${parte}.js`)

/** Partes que têm arquivo de dicionário na língua. */
const partesComArquivo = (lingua) =>
  existsSync(join(PASTA_DIC, lingua)) ? readdirSync(join(PASTA_DIC, lingua)).filter((n) => n.endsWith('.js')).map((n) => n.slice(0, -3)) : []

async function lerDic(lingua, parte) {
  const arquivo = arquivoDic(lingua, parte)
  if (!existsSync(arquivo)) return {}
  return (await import(`${pathToFileURL(arquivo).href}?v=${Date.now()}`)).default
}

const aspas = (texto) => `'${texto.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`

function escreverDic(lingua, parte, entradas) {
  const linhas = Object.entries(entradas).map(([pt, tr]) => `  ${aspas(pt)}: ${tr == null ? 'null' : aspas(tr)},`)
  mkdirSync(join(PASTA_DIC, lingua), { recursive: true })
  writeFileSync(
    arquivoDic(lingua, parte),
    `// Dicionário "${parte}" (${lingua}). Chaves: o texto em português do código.\n// Mantido por dev/i18n.mjs; traduções à mão (null = falta traduzir).\nexport default {\n${linhas.join('\n')}\n}\n`,
  )
}

/** Confere os dicionários com o código. Devolve a lista de problemas. */
export async function conferirDicionarios() {
  const problemas = []
  const partes = chavesDoCodigo()
  for (const lingua of LINGUAS) {
    for (const [parte, chaves] of Object.entries(partes)) {
      const dic = await lerDic(lingua, parte)
      const faltam = chaves.filter((c) => dic[c] == null)
      const sobram = Object.keys(dic).filter((c) => !chaves.includes(c))
      if (faltam.length) problemas.push(`${lingua}/${parte}: ${faltam.length} sem tradução (ex.: "${faltam[0]}")`)
      if (sobram.length) problemas.push(`${lingua}/${parte}: ${sobram.length} chaves que o código não usa mais (rode node dev/i18n.mjs)`)
      for (const c of chaves) {
        const tr = dic[c]
        if (tr == null) continue
        const marcas = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')
        if (marcas(c) !== marcas(tr)) problemas.push(`${lingua}/${parte}: marcas {…} diferentes em "${c}"`)
      }
    }
    for (const parte of partesComArquivo(lingua)) {
      if (!partes[parte]) problemas.push(`${lingua}/${parte}.js: nenhum texto do código usa esta parte (rode node dev/i18n.mjs)`)
    }
  }
  const atual = existsSync(ARQUIVO_PARTES) ? readFileSync(ARQUIVO_PARTES, 'utf8') : ''
  if (atual !== textoDasPartes(partesDasFerramentas(partes))) problemas.push('src/i18n/partes.js desatualizado (rode node dev/i18n.mjs)')
  return problemas
}

/** Avisa das traduções que saem junto com a chave (texto mudou no código): dá para reaproveitar. */
function perdidas(lingua, parte, dic, chaves) {
  for (const [c, tr] of Object.entries(dic)) {
    if (tr != null && !chaves.includes(c)) console.log(`removida ${lingua}/${parte}: "${c}" -> "${tr}"`)
  }
}

async function atualizar() {
  const partes = chavesDoCodigo()
  let novas = 0
  for (const lingua of LINGUAS) {
    for (const [parte, chaves] of Object.entries(partes)) {
      const dic = await lerDic(lingua, parte)
      const novo = {}
      for (const c of chaves) {
        novo[c] = dic[c] ?? null
        if (dic[c] == null) novas += 1
      }
      perdidas(lingua, parte, dic, chaves)
      escreverDic(lingua, parte, novo)
    }
    for (const parte of partesComArquivo(lingua)) {
      if (partes[parte]) continue
      perdidas(lingua, parte, await lerDic(lingua, parte), [])
      rmSync(arquivoDic(lingua, parte))
    }
  }
  writeFileSync(ARQUIVO_PARTES, textoDasPartes(partesDasFerramentas(partes)))
  const total = Object.values(partes).reduce((n, c) => n + c.length, 0)
  console.log(`${total} textos em ${Object.keys(partes).length} partes; ${novas} traduções faltando (somando ${LINGUAS.join(' e ')}).`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--conferir')) {
    const problemas = await conferirDicionarios()
    console.log(problemas.length ? problemas.join('\n') : 'Dicionários em dia.')
    process.exitCode = problemas.length ? 1 : 0
  } else {
    await atualizar()
  }
}
