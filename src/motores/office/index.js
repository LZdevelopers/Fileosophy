/**
 * LibreOffice no navegador: o ZetaOffice (LibreOffice compilado para
 * WebAssembly) com o zetajs, que deixa o JavaScript falar UNO, a API do
 * LibreOffice. Abre, edita e converte DOCX, ODT, RTF, DOC, XLSX, ODS, PPTX e
 * ODP com a mesma fidelidade do LibreOffice instalado, e o arquivo não sai do
 * aparelho: da internet vem só o programa (~52 MB na primeira vez; depois o
 * navegador guarda em cache).
 *
 * Exige isolamento entre origens (COOP + COEP): o LibreOffice usa threads,
 * que precisam de SharedArrayBuffer. As páginas que usam este motor estão em
 * ISOLADAS (nucleo/roteador.jsx), no vite.config.js e no vercel.json.
 *
 * Um LibreOffice por página, carregado na primeira vez que alguém precisa
 * (nada é criado ao importar este módulo). Os comandos rodam em fio.js,
 * dentro do worker do LibreOffice; aqui fica o lado da página.
 */
import urlZeta from 'zetajs/zeta.js?url'
import { ErroAmigavel } from '../../nucleo/tarefa'
import { t } from '../../i18n/index.js'
import urlFio from './fio.js?url'
import { FILTROS, MIMES, entradaCsv, filtroDe, officePossivel } from './formatos.js'

/** De onde vêm os arquivos do LibreOffice (soffice.js, .wasm, .data). */
export const BASE_OFFICE = import.meta.env?.VITE_OFFICE_URL || 'https://cdn.zetaoffice.net/zetaoffice_latest/'
/** Quanto o navegador baixa na primeira vez (comprimido), para avisar antes. */
export const TAMANHO_OFFICE_MB = 52
// Tamanho de cada arquivo depois de descomprimido (o que o fetch entrega), para a barra de progresso.
const ARQUIVOS = [
  ['soffice.wasm', 161_700_000],
  ['soffice.data', 99_500_000],
]

let carregando = null
let quebrado = null
const progressos = new Set()
const avisarProgresso = (fracao, rotulo) => progressos.forEach((f) => f(fracao, rotulo))

// ─── Canvas ─────────────────────────────────────────────────────────────────
// O LibreOffice desenha num canvas com id "qtcanvas" escolhido ao carregar e
// usado até o fim. O editor o põe na tela; fora dele, fica guardado escondido.
let canvas = null
let guarda = null

export function canvasDoOffice() {
  if (canvas) return canvas
  canvas = document.createElement('canvas')
  canvas.id = 'qtcanvas'
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', t('Documento'))
  // Sem borda nem padding: o LibreOffice calcula o clique pelo canto do canvas.
  canvas.style.cssText = 'display:block;border:0;padding:0;margin:0;width:100%;height:100%;outline:none'
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  // As teclas são do LibreOffice (Backspace, Tab, Ctrl+B…), não do navegador.
  canvas.addEventListener('keydown', (e) => e.preventDefault())
  // A roda rola o documento, não a página.
  canvas.addEventListener('wheel', (e) => e.preventDefault(), { passive: false })
  guardarCanvas()
  return canvas
}

/** Tira o canvas da tela (ele continua vivo, escondido). */
export function guardarCanvas() {
  if (!canvas) return
  if (!guarda) {
    guarda = document.createElement('div')
    guarda.setAttribute('aria-hidden', 'true')
    guarda.style.cssText = 'position:fixed;left:-20000px;top:0;width:1000px;height:700px;visibility:hidden;pointer-events:none'
    document.body.append(guarda)
  }
  guarda.append(canvas)
  redimensionado()
}

/** Avisa o LibreOffice de que o canvas mudou de tamanho. */
export function redimensionado() {
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')))
}

// ─── Carregar ───────────────────────────────────────────────────────────────
// Os dois arquivos grandes são baixados aqui (para mostrar o progresso) e
// entregues prontos ao LibreOffice: o .wasm já compilado enquanto chega
// (instantiateWasm) e o .data em memória (getPreloadedPackage). Assim nada é
// baixado duas vezes, mesmo que o cache do navegador não guarde arquivos tão grandes.
async function baixar(base) {
  const total = ARQUIVOS.reduce((s, [, tam]) => s + tam, 0)
  const recebidos = ARQUIVOS.map(() => 0)
  let ultimo = 0
  const contador = (i) =>
    new TransformStream({
      transform(pedaco, saida) {
        recebidos[i] += pedaco.byteLength
        const agora = performance.now()
        if (agora - ultimo > 150) {
          ultimo = agora
          avisarProgresso(Math.min(0.97, recebidos.reduce((s, n) => s + n, 0) / total), t('Baixando o LibreOffice ({mb} MB, só na primeira vez)', { mb: TAMANHO_OFFICE_MB }))
        }
        saida.enqueue(pedaco)
      },
    })
  const corpo = async (nome, i) => {
    const r = await fetch(base + nome, { credentials: 'same-origin' })
    if (!r.ok || !r.body) throw new Error(`HTTP ${r.status} em ${nome}`)
    return r.body.pipeThrough(contador(i))
  }
  const [modulo, dados] = await Promise.all([
    corpo(ARQUIVOS[0][0], 0).then((c) => WebAssembly.compileStreaming(new Response(c, { headers: { 'Content-Type': 'application/wasm' } }))),
    corpo(ARQUIVOS[1][0], 1).then((c) => new Response(c).arrayBuffer()),
  ])
  return { modulo, dados }
}

function iniciar() {
  const base = new URL(BASE_OFFICE, location.href).href
  return (async () => {
    if (!officePossivel()) throw new ErroAmigavel(t('Este navegador não consegue rodar o LibreOffice nesta página. Use uma versão recente do Chrome, Edge, Firefox ou Safari.'))
    avisarProgresso(0, t('Baixando o LibreOffice ({mb} MB, só na primeira vez)', { mb: TAMANHO_OFFICE_MB }))
    let baixados
    try {
      baixados = await baixar(base)
    } catch (e) {
      console.warn('office: download', e)
      throw new ErroAmigavel(t('Não foi possível baixar o LibreOffice. Confira a internet e tente de novo.'))
    }
    avisarProgresso(0.98, t('Abrindo o LibreOffice'))

    const pendentes = new Map()
    const eventos = new Map()
    let proximoId = 0
    let porta = null
    const falhar = (motivo) => {
      quebrado = motivo
      for (const { falha } of pendentes.values()) falha(new ErroAmigavel(motivo))
      pendentes.clear()
      for (const f of eventos.get('quebrou') ?? []) f(motivo)
    }

    const pronto = new Promise((ok, falha) => {
      const log = []
      window.Module = {
        canvas: canvasDoOffice(),
        uno_scripts: [new URL(urlZeta, location.href).href, new URL(urlFio, location.href).href],
        locateFile: (caminho, prefixo) => (prefixo || base) + caminho,
        mainScriptUrlOrBlob: new Blob([`importScripts(${JSON.stringify(base + 'soffice.js')});`], { type: 'text/javascript' }),
        print: (linha) => log.push(linha) > 40 && log.shift(),
        printErr: (linha) => {
          if (log.push(linha) > 40) log.shift()
          if (/error|exception|abort/i.test(linha)) console.warn('office:', linha)
        },
        // O .wasm já compilado e o .data já baixado (ver baixar()).
        instantiateWasm: (imports, receber) => {
          WebAssembly.instantiate(baixados.modulo, imports).then((instancia) => receber(instancia, baixados.modulo), falha)
          return {}
        },
        getPreloadedPackage: (nome) => {
          if (!String(nome).endsWith('soffice.data') || !baixados.dados) return null
          const dados = baixados.dados
          baixados.dados = null // a memória fica com o LibreOffice
          return dados
        },
        onAbort: (motivo) => {
          console.warn('office: abortou', motivo, log.slice(-10))
          const msg = t('O LibreOffice do navegador parou (pode ter faltado memória). Recarregue a página para usar de novo.')
          falha(new ErroAmigavel(msg))
          falhar(msg)
        },
      }
      const script = document.createElement('script')
      script.src = base + 'soffice.js'
      script.onerror = () => falha(new ErroAmigavel(t('Não foi possível baixar o LibreOffice. Confira a internet e tente de novo.')))
      script.onload = () => {
        window.Module.uno_main.then((p) => {
          porta = p
          porta.onmessage = (e) => {
            const msg = e.data
            if (msg.evento) {
              if (msg.evento === 'pronto') return ok()
              for (const f of eventos.get(msg.evento) ?? []) f(msg)
              return
            }
            const p2 = pendentes.get(msg.id)
            if (!p2) return
            pendentes.delete(msg.id)
            if (msg.ok) p2.ok(msg)
            else p2.falha(Object.assign(new Error(msg.erro), { codigo: msg.codigo }))
          }
        }, falha)
      }
      document.body.append(script)
    })
    await pronto
    redimensionado()
    avisarProgresso(1, t('LibreOffice pronto'))

    const FS = () => window.FS
    return {
      /** Manda um comando ao fio.js e espera a resposta. */
      pedir(cmd, dados = {}) {
        if (quebrado) return Promise.reject(new ErroAmigavel(quebrado))
        const id = (proximoId += 1)
        return new Promise((ok, falha) => {
          pendentes.set(id, { ok, falha })
          porta.postMessage({ id, cmd, ...dados })
        })
      },
      /** Ouve um evento ('estado', 'mudou', 'quebrou'); devolve a função que para de ouvir. */
      ouvir(evento, f) {
        if (!eventos.has(evento)) eventos.set(evento, new Set())
        eventos.get(evento).add(f)
        return () => eventos.get(evento).delete(f)
      },
      escrever(caminho, bytes) {
        FS().writeFile(caminho, bytes)
      },
      ler(caminho) {
        return FS().readFile(caminho)
      },
      apagar(...caminhos) {
        for (const c of caminhos) {
          try {
            FS().unlink(c)
          } catch {
            /* não existia */
          }
        }
      },
      get quebrado() {
        return quebrado
      },
    }
  })()
}

/**
 * O LibreOffice da página (carrega na primeira chamada). `aoProgresso(fracao,
 * rotulo)` acompanha o download e a abertura.
 */
export function obterOffice(aoProgresso) {
  if (aoProgresso) progressos.add(aoProgresso)
  // Falhou antes de injetar o soffice.js (sem internet, por exemplo)? Dá para tentar de novo.
  carregando ??= iniciar().catch((e) => {
    if (!window.Module?.uno_main) carregando = null
    throw e
  })
  return carregando.finally(() => aoProgresso && progressos.delete(aoProgresso))
}

let sequencia = 0
const caminhoTemp = (ext) => `/tmp/hipotetic-${Date.now().toString(36)}-${(sequencia += 1)}.${ext}`

/** Escreve o arquivo no sistema de arquivos do LibreOffice e devolve o caminho. */
export async function colocarArquivo(office, arquivo, ext) {
  const caminho = caminhoTemp(ext)
  office.escrever(caminho, new Uint8Array(await arquivo.arrayBuffer()))
  return caminho
}

function erroDeConversao(e, destino) {
  if (e instanceof ErroAmigavel) return e
  if (e?.codigo === 'abrir') return new ErroAmigavel(t('O LibreOffice não conseguiu abrir este arquivo. Ele pode estar corrompido ou protegido por senha.'), e.message)
  if (e?.codigo === 'formato') return new ErroAmigavel(t('Este tipo de documento não pode ser salvo como {formato}.', { formato: destino.toUpperCase() }))
  return new ErroAmigavel(t('O LibreOffice não conseguiu converter este arquivo.'), e?.message)
}

/**
 * Converte um arquivo com o LibreOffice do navegador. `ext` = extensão real
 * da entrada (o LibreOffice reconhece o formato por ela e pelo conteúdo).
 * Devolve { blob, tipo } (tipo: texto | planilha | apresentacao).
 */
export async function converterNoOffice(arquivo, ext, destino, { progresso, sinal } = {}) {
  const office = await obterOffice(progresso)
  if (sinal?.aborted) throw new DOMException('Cancelado', 'AbortError')
  progresso?.(null, t('Convertendo com o LibreOffice'))
  const de = await colocarArquivo(office, arquivo, ext)
  const para = caminhoTemp(destino)
  try {
    const entrada = ext === 'csv' ? entradaCsv(await arquivo.slice(0, 65536).text()) : null
    const r = await office.pedir('converter', { de, para, ext: destino, filtros: FILTROS, entrada })
    const bytes = office.ler(para)
    if (!bytes?.length) throw new ErroAmigavel(t('O LibreOffice não gerou o arquivo.'))
    return { blob: new Blob([bytes], { type: MIMES[destino] ?? 'application/octet-stream' }), tipo: r.tipo }
  } catch (e) {
    throw erroDeConversao(e, destino)
  } finally {
    office.apagar(de, para)
  }
}

export { FILTROS, MIMES, filtroDe, officePossivel }
