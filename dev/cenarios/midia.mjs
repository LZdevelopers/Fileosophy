import assert from 'node:assert/strict'
import { ajustes, enviar, formato } from './comum.mjs'

// Arquivos produzidos por um cenário e usados nos seguintes (ex.: o MP4 da
// conversão vira entrada da compressão). Os cenários rodam em ordem.
const guardados = {}
const guardar = async (t, chave, i = 0) => (guardados[chave] = await t.js(`return await __t.guardar('${chave}', ${i})`))
const usar = (chave) => {
  const g = guardados[chave]
  if (!g) throw new Error(`o cenário que gera “${chave}” falhou antes`)
  return `new File([Uint8Array.from(atob('${g.base64}'), (c) => c.charCodeAt(0))], '${g.nome}', { type: '${g.tipo}' })`
}
const perto = (valor, esperado, folga, rotulo) => assert.ok(Math.abs(valor - esperado) <= folga, `${rotulo}: ${valor} (esperado ~${esperado})`)
const bytes = (t, i = 0) => t.js(`return await __t.bytes(${i})`)
const temTrilhaDeAudio = (b) => Buffer.from(b).includes('soun')
/* ─── Editor de áudio ──────────────────────────────────────────────────────
 * Os cenários conferem o ARQUIVO exportado (duração, frequência por
 * cruzamentos de zero, níveis por meio segundo, pico), não só a tela.
 */
/** Espera o motor do editor, envia os arquivos e espera `clipes` clipes no projeto. */
async function abrirEditorAudio(t, codigoArquivos, clipes = 1) {
  await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 30000)
  await t.js(`__t.enviar([${codigoArquivos}], '#entrada-audio-editor')`)
  await t.aguardar(`document.querySelector('[data-editor-audio][data-pronto]') && ${TOPO_AUDIO}.includes(' ${clipes} clipe')`, 30000)
}
const TOPO_AUDIO = "(document.querySelector('main section[aria-label=Áudio] p.truncate')?.textContent ?? '')"
/** Duração do projeto (s), lida do topo ("0:04.0 · 1 faixa · 1 clipe"). */
const duracaoAudio = async (t) => {
  const [m, s] = (await t.js(`return ${TOPO_AUDIO}`)).split(' ')[0].split(':')
  return Number(m) * 60 + Number(s)
}
const ferramentaAudio = (t, id) => t.js(`document.querySelector('main [data-ferramenta="${id}"]').click()`)
/** Tópico do painel (abas do topo do painel direito). */
const topicoAudio = (t, rotulo) => t.js(`[...document.querySelectorAll('main aside [role=tab]')].find((b) => b.textContent.trim().startsWith(${JSON.stringify(rotulo)})).click()`)
/** Botão do painel direito pelo texto exato (o tópico pode ter o mesmo nome). */
const acaoAudio = (t, texto) => t.js(`const b = [...document.querySelectorAll('main aside button')].filter((x) => x.textContent.trim() === ${JSON.stringify(texto)} && !x.disabled).pop(); if (!b) throw new Error('sem botão ${texto}'); b.click()`)
const teclaAudio = (t, key, { ctrl = false, shift = false } = {}) => t.js(`document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, ctrlKey: ${ctrl}, shiftKey: ${shift}, bubbles: true }))`)
/** Campo de texto/numérico (aplica ao sair do campo). `seletor` acha o <input>. */
const preencher = (t, seletor, valor) =>
  t.js(`const el = ${seletor}; if (!el) throw new Error('campo não encontrado'); el.focus()
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(String(valor))})
    el.dispatchEvent(new Event('input', { bubbles: true }))
    // Sem foco de janela (navegador de teste), blur() não dispara o evento: dispara à mão.
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); el.blur()`)
/** Campo de tempo (m:ss.s) pelo rótulo, dentro de `onde`. */
const campoTempoAudio = (t, rotulo, valor, onde = 'main') => preencher(t, `[...document.querySelectorAll('${onde} label')].find((l) => l.firstChild?.textContent?.trim() === ${JSON.stringify(rotulo)})?.querySelector('input')`, valor)
/** Abre o modal de baixar, escolhe o formato, aplica `extra` (código na página) e espera o arquivo. */
async function baixarAudio(t, formatoRotulo = 'WAV', extra = '') {
  await t.clicar('Baixar')
  await t.aguardar("document.querySelector('dialog[open] [data-confirmar-baixar]')", 5000)
  await t.js(`[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith(${JSON.stringify(formatoRotulo)})).click()`)
  if (extra) await t.js(extra)
  await t.esperar(100)
  await t.confirmarBaixar()
  await t.aguardarResultado(120000)
}
/** Mede o resultado: duração, taxa do WAV, canais, frequência (meio do arquivo), pico e nível por 0,5 s (canal E e D). */
const medirAudio = (t) =>
  t.js(`const a = document.querySelectorAll('section[aria-label=Resultado] a[download]')[0]
    const blob = await (await fetch(a.href)).blob()
    const cab = new DataView(await blob.slice(0, 44).arrayBuffer())
    const taxaWav = cab.getUint32(0) === 0x52494646 ? cab.getUint32(24, true) : null
    const buf = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await blob.arrayBuffer())
    const L = buf.getChannelData(0); const R = buf.getChannelData(buf.numberOfChannels - 1); const n = L.length
    const meio = L.subarray(Math.floor(n * 0.3), Math.floor(n * 0.7))
    let cruz = 0; for (let k = 1; k < meio.length; k += 1) if ((meio[k - 1] < 0) !== (meio[k] < 0)) cruz += 1
    let pico = 0; for (let k = 0; k < n; k += 1) pico = Math.max(pico, Math.abs(L[k]), Math.abs(R[k]))
    const nivel = (d, a0, a1) => { const i0 = Math.floor(a0 * 44100); const i1 = Math.min(n, Math.floor(a1 * 44100)); let s = 0; for (let k = i0; k < i1; k += 1) s += d[k] * d[k]; return Math.round(100 * 10 * Math.log10(s / Math.max(1, i1 - i0) + 1e-12)) / 100 }
    const segs = (d) => Array.from({ length: Math.ceil(buf.duration * 2) }, (_, k) => nivel(d, k / 2, k / 2 + 0.5))
    return { nome: a.getAttribute('download'), duracao: buf.duration, taxaWav, canais: buf.numberOfChannels, hz: cruz / 2 / (meio.length / 44100), picoDb: 20 * Math.log10(pico + 1e-12), seg: segs(L), segR: segs(R) }`)
/** Bateria sintética (bumbo, caixa e chimbal em colcheias) num WAV: window.__bateria(bpm, segundos, soRuido). */
const BATERIA = String.raw`window.__bateria = (bpm, seg, soRuido = false) => {
  const taxa = 44100, n = Math.round(seg * taxa), x = new Float32Array(n)
  let s = 9; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1 }
  const add = (t0, f, d) => { const i0 = Math.round(t0 * taxa); for (let i = 0; i < d * taxa && i0 + i < n; i += 1) x[i0 + i] += f(i / taxa) }
  if (soRuido) for (let i = 0; i < n; i += 1) x[i] = rnd() * 0.3
  else for (let t = 0, k = 0; t < seg; t += 60 / bpm, k += 1) {
    if (k % 2 === 0) add(t, (u) => Math.sin(2 * Math.PI * (50 + 100 * Math.exp(-u * 30)) * u) * Math.exp(-u * 12) * 0.8, 0.5)
    else add(t, (u) => (rnd() * 0.5 + Math.sin(2 * Math.PI * 200 * u) * 0.3) * Math.exp(-u * 20), 0.3)
    add(t, (u) => rnd() * 0.25 * Math.exp(-u * 60), 0.1); add(t + 30 / bpm, (u) => rnd() * 0.25 * Math.exp(-u * 60), 0.1)
  }
  const buf = new ArrayBuffer(44 + n * 2); const v = new DataView(buf)
  const txt = (o, z) => [...z].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  txt(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, taxa, true)
  v.setUint32(28, taxa * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i += 1) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(x[i] * 20000))), true)
  return new File([new Blob([buf], { type: 'audio/wav' })], soRuido ? 'ruido.wav' : 'batida ' + bpm + '.wav', { type: 'audio/wav' })
}`
/** BPM Finder: envia a bateria (ou ruído) e espera a primeira análise. */
async function abrirBpm(t, bpm, segundos, soRuido = false) {
  await t.js(BATERIA)
  await t.js(`__t.enviar([__bateria(${bpm}, ${segundos}, ${soRuido})], 'main input[type=file]')`)
  await t.aguardar("document.querySelector('[data-bpm-finder][data-pronto]') && document.querySelector('[data-resultado-bpm], [data-bpm-finder] [role=status]')", 60000)
}

/** Escolhe a opção `valor` no <select> da página que tem essa opção. */
const escolher = (t, valor) =>
  t.js(`const s = [...document.querySelectorAll('main select')].find((x) => [...x.options].some((o) => o.value === ${JSON.stringify(valor)}))
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, ${JSON.stringify(valor)})
    s.dispatchEvent(new Event('change', { bubbles: true }))`)

/* ─── Editor de vídeo ──────────────────────────────────────────────────────
 * Os cenários conferem a PRÉVIA (pixels do canvas do player) e o ARQUIVO
 * exportado (duração, tamanho, pixels de um quadro decodificado).
 */
/** Envia arquivos (código JS que gera File) e espera `n` clipes na trilha principal. */
async function abrirNoEditor(t, extra = '', n = 1, base = null) {
  await t.js(`__t.enviar([${base ?? usar('mp4')}${extra}], 'main input[data-entrada-arquivos]')`)
  await t.aguardar(`document.querySelectorAll('main [data-linha-do-tempo] [aria-label^="Clipe "]').length === ${n}`, 30000)
}
const clipes = (t) => t.js(`return document.querySelectorAll('main [data-linha-do-tempo] [aria-label^="Clipe "]').length`)
const seg = (txt) => {
  const [m, s] = String(txt).trim().split(':')
  return Number(m) * 60 + Number(s)
}
const duracaoVideo = async (t) => seg(await t.js("return document.querySelector('main [data-duracao]').textContent"))
const relogio = async (t) => seg(await t.js("return document.querySelector('main [data-relogio]').textContent"))
const tecla = (t, key, extra = '') => t.js(`dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, code: ${JSON.stringify(key === ' ' ? 'Space' : '')}, bubbles: true${extra} }))`)
/** Leva o cursor ao segundo `s` (Home + setas de 1 s). */
async function irPara(t, s) {
  await tecla(t, 'Home')
  for (let i = 0; i < s; i += 1) await tecla(t, 'ArrowRight')
  await t.esperar(250)
}
async function ferramenta(t, id) {
  await t.js(`document.querySelector('main [data-ferramenta="${id}"]').click()`)
  await t.aguardar(`document.querySelector('main [data-ferramenta="${id}"]').getAttribute('aria-pressed') === 'true'`, 3000)
}
const topico = async (t, id) => {
  await t.js(`document.querySelector('main aside [data-topico="${id}"]').click()`)
  await t.aguardar(`document.querySelector('main aside [data-topico="${id}"]')?.getAttribute('aria-selected') === 'true'`, 3000)
}
/** Botão de opção (role=radio) do painel, pelo começo do texto. */
const opcao = (t, texto, onde = 'main aside') =>
  t.js(`const b = [...document.querySelectorAll('${onde} [role=radio]')].find((x) => x.textContent.trim().startsWith(${JSON.stringify(texto)}))
    if (!b) throw new Error('opção não encontrada: ' + ${JSON.stringify(texto)}); b.click()`)
/** Caixa de marcar do painel, pelo rótulo. */
const marcar = (t, rotulo) =>
  t.js(`const l = [...document.querySelectorAll('main aside label')].find((x) => x.firstChild?.textContent?.trim() === ${JSON.stringify(rotulo)})
    if (!l) throw new Error('caixa não encontrada: ' + ${JSON.stringify(rotulo)}); document.getElementById(l.htmlFor).click()`)
/** Exporta pelo botão do topo: abre a janela, muda o que precisar e confirma. */
async function exportarVideo(t, antes) {
  await t.js("document.querySelector('main [data-abrir-exportar]').click()")
  await t.aguardar("document.querySelector('dialog[open] [data-exportar]') && !document.querySelector('dialog[open] [data-exportar]').disabled", 20000)
  if (antes) await antes()
  await t.aguardar("!document.querySelector('dialog[open] [data-exportar]').disabled", 20000)
  await t.js("document.querySelector('dialog[open] [data-exportar]').click()")
}
/** Pixel [r, g, b] da prévia (o quadro inteiro do player: vídeo + camadas), em frações da imagem. */
const pixelPrevia = (t, fx, fy) =>
  t.js(`const c = document.querySelector('main canvas[data-previa]').quadroCompleto(); const x = c.getContext('2d')
    return [...x.getImageData(Math.floor(c.width * ${fx}), Math.floor(c.height * ${fy}), 1, 1).data].slice(0, 3)`)
/** Pixel [r, g, b] do arquivo exportado no segundo `s`, em frações da imagem. */
/**
 * Código (na página) que deixa no canvas c (contexto x) o quadro do segundo s do arquivo exportado.
 * Logo depois do "seeked" o navegador às vezes ainda não pintou o quadro inteiro:
 * desenha de novo até duas leituras seguidas darem iguais.
 */
const QUADRO_DO_ARQUIVO = (s) => `const a = document.querySelector('section[aria-label=Resultado] a[download]')
    const v = document.createElement('video'); v.muted = true; v.src = a.href
    await new Promise((ok, falha) => { v.onloadeddata = ok; v.onerror = falha }); v.currentTime = ${s}; await new Promise((ok) => (v.onseeked = ok))
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d', { willReadFrequently: true })
    let antes = ''
    for (let i = 0; i < 10; i += 1) {
      await new Promise((ok) => setTimeout(ok, 60)); x.drawImage(v, 0, 0)
      const agora = String(x.getImageData(0, 0, c.width, c.height).data.filter((_, k) => k % 4099 === 0))
      if (agora === antes) break
      antes = agora
    }`
const pixelArquivo = (t, s, fx, fy) =>
  t.js(`${QUADRO_DO_ARQUIVO(s)}
    return [...x.getImageData(Math.floor(c.width * ${fx}), Math.floor(c.height * ${fy}), 1, 1).data].slice(0, 3)`)
/** Posição horizontal (0–1) do trecho mais branco da linha fy no quadro do segundo `s` do arquivo. */
const brancoNaLinha = (t, s, fy) =>
  t.js(`${QUADRO_DO_ARQUIVO(s)}
    const d = x.getImageData(0, Math.floor(c.height * ${fy}), c.width, 1).data; let melhor = -1; let soma = 0; let n = 0
    for (let i = 0; i < c.width; i += 1) { const m = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); if (m > 200) { soma += i; n += 1 } if (m > melhor) melhor = m }
    return n ? soma / n / c.width : -1`)
const parecido = (a, b, folga, rotulo) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= folga), `${rotulo}: ${a} × ${b}`)
const cinza = (px, rotulo) => assert.ok(Math.max(...px) - Math.min(...px) <= 8, `${rotulo} deveria ser cinza: ${px}`)
/** PNG 640×360 verde (chroma) com um quadrado vermelho no meio. */
const PNG_VERDE = `await (async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d')
  x.fillStyle = '#00ff00'; x.fillRect(0, 0, 640, 360); x.fillStyle = '#ff0000'; x.fillRect(220, 100, 200, 160)
  return __t.arquivo(await new Promise((ok) => c.toBlob(ok, 'image/png')), 'verde.png') })()`
/** Rótulos cortados (texto maior que o botão) dentro de `onde`. */
/** O instante exato que a prévia mostra (o relógio da tela é arredondado). */
const tempoNaPrevia = (t) => t.js("return Number(document.querySelector('main canvas[data-previa]').dataset.tempo)")
/** Posição horizontal (0–1) do trecho mais branco da linha fy no quadro do segundo `s` do vídeo aberto no editor (lido por outro <video>). */
const brancoNaFonte = (t, s, fy) =>
  t.js(`const v = document.createElement('video'); v.muted = true; v.src = document.querySelector('main [data-midias] video').src
    await new Promise((ok, falha) => { v.onloadeddata = ok; v.onerror = falha }); v.currentTime = ${s}; await new Promise((ok) => (v.onseeked = ok))
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d', { willReadFrequently: true })
    let antes = ''
    for (let i = 0; i < 10; i += 1) {
      await new Promise((ok) => setTimeout(ok, 60)); x.drawImage(v, 0, 0)
      const agora = String(x.getImageData(0, 0, c.width, c.height).data.filter((_, k) => k % 4099 === 0))
      if (agora === antes) break
      antes = agora
    }
    v.removeAttribute('src'); v.load()
    const d = x.getImageData(0, Math.floor(c.height * ${fy}), c.width, 1).data; let soma = 0; let n = 0
    for (let i = 0; i < c.width; i += 1) { if (Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 200) { soma += i; n += 1 } }
    return n ? soma / n / c.width : -1`)
/** Posição horizontal (0–1) do trecho mais branco da linha fy na PRÉVIA (o quadro inteiro do player). */
const brancoNaPrevia = (t, fy) =>
  t.js(`const c = document.querySelector('main canvas[data-previa]').quadroCompleto(); const x = c.getContext('2d')
    const d = x.getImageData(0, Math.floor(c.height * ${fy}), c.width, 1).data; let soma = 0; let n = 0
    for (let i = 0; i < c.width; i += 1) { if (Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 200) { soma += i; n += 1 } }
    return n ? soma / n / c.width : -1`)
/** Evento de ponteiro sintético no elemento `sel`, em x = fração da largura dele (ou clientX absoluto). */
const ponteiro = (t, sel, tipo, { fx = null, x = null } = {}) =>
  t.js(`const el = document.querySelector(${JSON.stringify(sel)}); const r = el.getBoundingClientRect()
    const cx = ${x == null ? `r.left + r.width * ${fx ?? 0.5}` : x}
    el.dispatchEvent(new PointerEvent('${tipo}', { bubbles: true, button: 0, buttons: 1, clientX: cx, clientY: r.top + r.height / 2, pointerId: 7 }))
    return cx`)
/**
 * Espera o player mostrar o ponto: o <video> termina de buscar e o navegador apresenta o
 * quadro (numa máquina carregada isso leva mais que um quadro; o teste é o quadro, não a pressa).
 */
const esperarQuadro = async (t) => {
  await t.js(`for (const v of document.querySelectorAll('main [data-midias] video')) {
    if (v.__apresentando || !v.requestVideoFrameCallback) continue
    v.__apresentando = true
    const f = (_, m) => { v.__apresentado = m.mediaTime; v.requestVideoFrameCallback(f) }
    v.requestVideoFrameCallback(f)
  }`)
  await t.esperar(350)
  await t
    .aguardar("[...document.querySelectorAll('main [data-midias] video')].every((v) => !v.seeking && (v.style.opacity === '0' || v.__apresentado == null || Math.abs(v.__apresentado - v.currentTime) < 0.05))", 3000)
    .catch(() => {})
}
const rotulosCortados = (t, onde) =>
  t.js(`return [...document.querySelectorAll('${onde} button, ${onde} [role=tab], ${onde} [role=radio], ${onde} label')]
    .filter((e) => e.offsetParent && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).whiteSpace === 'nowrap' && !e.querySelector('.truncate') && !e.classList.contains('truncate'))
    .map((e) => e.textContent.trim().slice(0, 40))`)

export default [
  // ─── Vídeo ────────────────────────────────────────────────────────────────
  {
    nome: 'converter: gravação WebM vira MP4 (H.264)',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[__t.arquivo(await __t.gravarVideo(3), 'gravacao.webm')]`)
      await formato(t, 'MP4')
      await t.clicar('Converter')
      await t.aguardarResultado(180000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp4')
      const m = await t.js('return await __t.midia()')
      assert.deepEqual([m.largura, m.altura], [640, 360])
      perto(m.duracao, 3, 0.6, 'duração')
      assert.ok(temTrilhaDeAudio(await bytes(t)), 'o MP4 deveria ter áudio')
      await guardar(t, 'mp4')
    },
  },
  {
    nome: 'converter: MP4 → WebM em 360p',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${usar('mp4')}]`)
      await formato(t, 'WEBM')
      await ajustes(t)
      await t.js(`__t.digitar('Resolução', '360')`)
      await t.clicar('Converter')
      await t.aguardarResultado(240000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'webm')
      const m = await t.js('return await __t.midia()')
      assert.equal(Math.min(m.largura, m.altura), 360)
    },
  },
  {
    nome: 'video/comprimir: para caber em 1 MB',
    pagina: '/video/comprimir',
    async executar(t) {
      await enviar(t, `[${usar('mp4')}]`)
      await t.clicar('Tamanho final')
      await t.js(`__t.digitar('Tamanho máximo', '1')`)
      await t.clicar('Comprimir vídeo')
      await t.aguardarResultado(240000)
      const [r] = await t.js('return await __t.resultados()')
      assert.ok(r.tamanho <= 1.1 * 1024 * 1024, `ficou com ${r.tamanho} bytes`)
    },
  },
  {
    nome: 'video/editor: aparece vazio, junta 2 vídeos, divide, desfaz, duplica, corta (Q) e exporta MP4',
    pagina: '/video/editor',
    async executar(t) {
      assert.ok(await t.js("return Boolean(document.querySelector('main [data-vazio]'))"), 'deveria abrir vazio, pedindo arquivos')
      await abrirNoEditor(t, `, new File([${usar('mp4')}], 'segundo.mp4', { type: 'video/mp4' })`, 2)
      perto(await duracaoVideo(t), 6, 0.3, 'dois vídeos de 3 s')
      // S divide no cursor; Ctrl+Z desfaz; Ctrl+Y refaz.
      await irPara(t, 1)
      await tecla(t, 's')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 3", 3000)
      perto(await duracaoVideo(t), 6, 0.3, 'dividir não muda a duração')
      await tecla(t, 'z', ', ctrlKey: true')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 2", 3000)
      await tecla(t, 'y', ', ctrlKey: true')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 3", 3000)
      // Seleciona o clipe da direita da divisão e duplica (Ctrl+D).
      await t.js("const c = document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]')[1]; c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 4 })); c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 4 }))")
      await tecla(t, 'd', ', ctrlKey: true')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 4", 3000)
      perto(await duracaoVideo(t), 8, 0.3, 'o clipe duplicado (2 s) soma')
      await tecla(t, 'z', ', ctrlKey: true')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 3", 3000)
      // Q: do começo do clipe (em 1 s) até o cursor (2 s) sai.
      await irPara(t, 2)
      await tecla(t, 'q')
      await t.esperar(250)
      perto(await duracaoVideo(t), 5, 0.15, 'Q corta 1 s')
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp4')
      const m = await t.js('return await __t.midia()')
      assert.deepEqual([m.largura, m.altura], [640, 360])
      perto(m.duracao, 5, 0.25, 'duração do arquivo')
      assert.ok(temTrilhaDeAudio(await bytes(t)), 'o MP4 deveria ter áudio')
    },
  },
  {
    nome: 'video/editor: todas as ferramentas e tópicos abrem, e nenhum rótulo fica cortado',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      const ids = await t.js("return [...document.querySelectorAll('main [data-ferramenta]')].map((b) => b.dataset.ferramenta)")
      assert.deepEqual(ids, ['midia', 'cortar', 'transformar', 'velocidade', 'transicoes', 'filtros', 'efeitos', 'fundo', 'texto', 'elementos', 'audio', 'camadas'])
      assert.ok(!(await t.js("return [...document.querySelectorAll('main [data-ferramenta]')].some((b) => b.textContent.trim() === 'Exportar')")), 'Exportar é botão do topo, não ferramenta')
      const cortados = []
      for (const id of ids) {
        await ferramenta(t, id)
        await t.esperar(120)
        const tops = await t.js("return [...document.querySelectorAll('main aside [data-topico]')].map((b) => b.dataset.topico)")
        for (const tp of tops.length ? tops : [null]) {
          if (tp) await topico(t, tp)
          await t.esperar(80)
          for (const r of await rotulosCortados(t, 'main aside')) cortados.push(`${id}/${tp}: ${r}`)
        }
      }
      for (const r of await rotulosCortados(t, 'main nav')) cortados.push(`trilho: ${r}`)
      for (const r of await rotulosCortados(t, 'main [data-controles-player]')) cortados.push(`player: ${r}`)
      // Janela de exportar: formatos sem suporte aparecem travados com o motivo.
      await t.js("document.querySelector('main [data-abrir-exportar]').click()")
      await t.aguardar("document.querySelector('dialog[open] [data-exportar]')", 5000)
      for (const r of await rotulosCortados(t, 'dialog[open]')) cortados.push(`exportar: ${r}`)
      const travados = await t.js("return [...document.querySelectorAll('dialog[open] [data-formato]')].filter((b) => b.disabled && !b.title).map((b) => b.dataset.formato)")
      assert.deepEqual(travados, [], 'formato travado sem explicar o motivo')
      assert.deepEqual(cortados, [], `rótulos cortados: ${cortados.join(' · ')}`)
    },
  },
  {
    nome: 'video/editor: arrastando a régua ou uma borda, o player mostra aquele quadro na hora',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      const total = await duracaoVideo(t)
      const regua = 'main [data-linha-do-tempo] [data-regua]'
      // Régua: aperta e vai arrastando sem soltar; o quadradinho branco do vídeo de teste anda junto.
      await ponteiro(t, regua, 'pointerdown', { fx: 0.05 })
      const vistos = []
      for (const fx of [0.2, 0.45, 0.7]) {
        await ponteiro(t, regua, 'pointermove', { fx })
        await esperarQuadro(t)
        vistos.push({ t: await relogio(t), x: await brancoNaPrevia(t, 0.96), arquivo: await brancoNaFonte(t, await tempoNaPrevia(t), 0.96) })
      }
      await ponteiro(t, regua, 'pointerup', { fx: 0.7 })
      // Tocando: o arrasto pausa para mostrar o quadro e, ao soltar, o vídeo volta a tocar.
      await irPara(t, 0)
      await t.js("document.querySelector('main [data-tocar]').click()")
      await t.aguardar("document.querySelector('main [data-tocar]').getAttribute('aria-label') === 'Pausar'", 3000)
      await ponteiro(t, regua, 'pointerdown', { fx: 0.3 })
      await ponteiro(t, regua, 'pointermove', { fx: 0.6 })
      await esperarQuadro(t)
      const tocando = { t: await relogio(t), x: await brancoNaPrevia(t, 0.96), arquivo: await brancoNaFonte(t, await tempoNaPrevia(t), 0.96) }
      await t.esperar(300)
      assert.equal(await relogio(t), tocando.t, 'segurando o mouse, o vídeo fica parado no ponto')
      // O quadro do player é o do arquivo naquele ponto (lido à parte, por outro <video>).
      assert.ok(Math.abs(tocando.x - tocando.arquivo) < 0.03, `tocando, o player deveria mostrar o quadro do ponto: x ${tocando.x} × arquivo ${tocando.arquivo} em ${tocando.t} s`)
      await ponteiro(t, regua, 'pointerup', { fx: 0.6 })
      await t.aguardar("document.querySelector('main [data-tocar]').getAttribute('aria-label') === 'Pausar'", 3000)
      await t.esperar(400)
      assert.ok((await relogio(t)) > tocando.t, 'ao soltar, o vídeo volta a tocar')
      await t.js("document.querySelector('main [data-tocar]').click()")
      assert.ok(vistos[0].t < vistos[1].t && vistos[1].t < vistos[2].t, `o relógio deveria acompanhar a régua: ${JSON.stringify(vistos)}`)
      // Cada quadro visto é o do arquivo naquele ponto (a gravação de teste pode ter buracos,
      // então não basta o quadradinho andar sempre), e de ponta a ponta ele andou.
      assert.ok(vistos.every((v) => v.x >= 0 && Math.abs(v.x - v.arquivo) < 0.03) && vistos[0].x < vistos[2].x, `o quadro do player deveria acompanhar a régua: ${JSON.stringify(vistos)}`)
      // Borda do fim do clipe: arrastando para a esquerda, o player mostra o último quadro do trecho que fica.
      await irPara(t, 0)
      const antes = await relogio(t)
      const xInicial = await brancoNaPrevia(t, 0.96)
      const borda = 'main [data-linha-do-tempo] [aria-label^="Clipe 1"] [aria-label="Aparar o fim"]'
      const x0 = await ponteiro(t, borda, 'pointerdown')
      const largura = await t.js(`return document.querySelector('main [data-linha-do-tempo] [aria-label^="Clipe 1"]').getBoundingClientRect().width`)
      await ponteiro(t, borda, 'pointermove', { x: x0 - largura * 0.25 })
      await esperarQuadro(t)
      const meio = { t: await relogio(t), d: await duracaoVideo(t), x: await brancoNaPrevia(t, 0.96) }
      assert.ok(meio.d < total - 0.2, `a borda deveria ter encurtado o clipe (${meio.d} de ${total})`)
      assert.ok(Math.abs(meio.t - meio.d) <= 0.1, `o player deveria estar no fim do trecho (${meio.d}), está em ${meio.t}`)
      assert.ok(meio.x > xInicial + 0.1, `o quadro deveria ser o do fim do trecho: x ${meio.x} × início ${xInicial}`)
      await ponteiro(t, borda, 'pointermove', { x: x0 - largura * 0.55 })
      await esperarQuadro(t)
      const mais = { t: await relogio(t), d: await duracaoVideo(t), x: await brancoNaPrevia(t, 0.96) }
      assert.ok(Math.abs(mais.t - mais.d) <= 0.1 && mais.x < meio.x - 0.03, `arrastando mais, o quadro deveria voltar junto: ${JSON.stringify([meio, mais])}`)
      await ponteiro(t, borda, 'pointerup', { x: x0 - largura * 0.55 })
      await esperarQuadro(t)
      assert.equal(await relogio(t), antes, 'ao soltar, o player volta para onde estava')
      perto(await brancoNaPrevia(t, 0.96), xInicial, 0.03, 'e mostra de novo aquele quadro')
    },
  },
  {
    nome: 'video/editor: velocidade 2× ao contrário e curva (prévia e exportação)',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      await ferramenta(t, 'velocidade')
      await opcao(t, '2×')
      await t.esperar(200)
      perto(await duracaoVideo(t), 1.5, 0.1, '2× deixa a metade')
      await marcar(t, 'Ao contrário (reverso)')
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      const m = await t.js('return await __t.midia()')
      perto(m.duracao, 1.5, 0.2, 'duração do arquivo')
      // O quadradinho branco do vídeo de teste anda da esquerda para a direita: ao contrário, começa à direita.
      const x = await brancoNaLinha(t, 0.4, 0.96)
      assert.ok(x > 0.6, `ao contrário, o começo deveria mostrar o fim do vídeo (quadradinho à direita): x = ${x}`)
      // Curva: a duração mostrada é a do arquivo.
      await t.js("[...document.querySelectorAll('section[aria-label=Resultado] button')].find((b) => /Voltar|Ajustar|editar/i.test(b.textContent))?.click()")
      await t.aguardar("document.querySelector('main [data-ferramenta]')", 10000)
      await ferramenta(t, 'velocidade')
      await topico(t, 'curva')
      await t.js("[...document.querySelectorAll('main aside button[aria-pressed]')][0].click()")
      await t.esperar(300)
      const mostrada = await duracaoVideo(t)
      assert.ok(Math.abs(mostrada - 3) > 0.2, `a curva deveria mudar a duração (${mostrada})`)
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      perto((await t.js('return await __t.midia()')).duracao, mostrada, 0.2, 'arquivo com curva')
    },
  },
  {
    nome: 'video/editor: ajuste P&B no clipe — a prévia e o arquivo saem cinza',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      await ferramenta(t, 'filtros')
      await topico(t, 'personalizado')
      await t.js("document.querySelector('main aside [data-secao-ajustes=\"cor\"]').click()")
      await t.js("__t.digitar('Saturação', '0')")
      await irPara(t, 1)
      await t.esperar(400)
      cinza(await pixelPrevia(t, 0.5, 0.2), 'a prévia')
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      cinza(await pixelArquivo(t, 1, 0.5, 0.2), 'o arquivo')
    },
  },
  {
    nome: 'video/editor: texto e forma nas trilhas — o quadro exportado é igual à prévia; trilha escondida some',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      await ferramenta(t, 'texto')
      await t.js("document.querySelector('main aside [data-estilo-texto]').click()")
      await t.aguardar("document.querySelector('main [data-linha-do-tempo] [aria-label^=\"Texto:\"]')", 3000)
      await ferramenta(t, 'elementos')
      // Elementos abre em "Imagem": o botão de pôr uma imagem por cima aparece logo, e não há mais figurinhas.
      assert.ok(await t.js("return Boolean(document.querySelector('main aside [data-imagem-por-cima]')) && !document.querySelector('[data-topico=figurinhas]')"), 'Elementos deveria abrir com o botão de imagem por cima')
      await topico(t, 'formas')
      await t.js("document.querySelector('main aside [data-forma]').click()")
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [data-item]').length >= 2", 3000)
      assert.equal(await t.js("return document.querySelectorAll('main [data-cabecalho-trilha]').length"), 2, 'texto e forma, cada um na sua trilha')
      await irPara(t, 1)
      await t.esperar(500)
      const previa = await pixelPrevia(t, 0.5, 0.5)
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      parecido(await pixelArquivo(t, 1, 0.5, 0.5), previa, 30, 'o centro do arquivo (forma) igual ao da prévia')
      // Esconder a trilha da forma: a prévia volta a mostrar o vídeo no centro.
      await t.js("[...document.querySelectorAll('section[aria-label=Resultado] button')].find((b) => /Voltar|Ajustar|editar/i.test(b.textContent))?.click()")
      await t.aguardar("document.querySelector('main [data-ferramenta]')", 10000)
      await t.js("const cab = [...document.querySelectorAll('main [data-cabecalho-trilha]')].find((c) => /Gráfico|Forma|Elemento/i.test(c.textContent)); cab.querySelector('button[aria-label^=\"Esconder\"], button[title^=\"Esconder\"]').click()")
      await irPara(t, 1)
      await t.esperar(500)
      const escondida = await pixelPrevia(t, 0.5, 0.5)
      assert.ok(escondida.some((v, i) => Math.abs(v - previa[i]) > 40), `com a trilha escondida a forma some: ${escondida} × ${previa}`)
    },
  },
  {
    nome: 'video/editor: trilhas nascem com os itens e somem vazias; a linha do tempo cresce junto',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      const trilhas = () => t.js("return [...document.querySelectorAll('main [data-cabecalho-trilha]')].map((c) => c.textContent.trim())")
      const alturaLinha = () => t.js("return document.querySelector('main section[aria-label=\"Linha do tempo\"]').getBoundingClientRect().height")
      assert.deepEqual(await trilhas(), [], 'um projeto novo só tem a trilha principal')
      const h0 = await alturaLinha()
      await ferramenta(t, 'texto')
      await t.js("document.querySelector('main aside [data-estilo-texto]').click()")
      await t.aguardar("document.querySelectorAll('main [data-cabecalho-trilha]').length === 1", 3000)
      // Outro texto no mesmo trecho: não cabe na mesma trilha, nasce outra.
      await tecla(t, 'Home')
      await t.js("document.querySelector('main aside [data-novo-texto]').click()")
      await t.aguardar("document.querySelectorAll('main [data-cabecalho-trilha]').length === 2", 3000)
      assert.ok((await alturaLinha()) > h0 + 50, 'a linha do tempo cresce com as trilhas')
      // Apagar o texto selecionado: a trilha dele some.
      await tecla(t, 'Delete')
      await t.aguardar("document.querySelectorAll('main [data-cabecalho-trilha]').length === 1", 3000)
      // Som: nasce uma trilha de música embaixo da principal.
      await t.js(`__t.enviar([__t.arquivo(__t.wav([{ s: 2, hz: 330 }]), 'som.wav')], 'main input[data-entrada-arquivos]')`)
      await t.aguardar("document.querySelectorAll('main [data-cabecalho-trilha]').length === 2", 10000)
      assert.deepEqual((await trilhas()).map((n) => n.replace(/\s.*/, '')), ['Texto', 'Música'])
      // Arrastar o texto (sozinho na trilha de cima) para cima: não cria trilha à toa.
      await t.js(`const el = document.querySelector('main [data-linha-do-tempo] [aria-label^="Texto:"]'); const r = el.getBoundingClientRect(); const topo = document.querySelector('main [data-linha-do-tempo]').getBoundingClientRect().top + 4
        const ev = (tipo, y) => el.dispatchEvent(new PointerEvent(tipo, { bubbles: true, button: 0, clientX: r.left + 20, clientY: y, pointerId: 7 }))
        ev('pointerdown', r.top + 5); for (let i = 1; i <= 6; i += 1) ev('pointermove', r.top + 5 + ((topo - r.top - 5) * i) / 6); ev('pointerup', topo)`)
      await t.esperar(300)
      assert.equal((await trilhas()).length, 2, 'sozinho no topo, subir não cria trilha')
    },
  },
  {
    nome: 'video/editor: chroma key tira o verde e põe uma cor (prévia e exportação)',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t, '', 1, PNG_VERDE)
      await ferramenta(t, 'fundo')
      await t.js("[...document.querySelectorAll('main aside button')].find((b) => b.textContent.trim() === 'Verde').click()")
      await topico(t, 'novo')
      await t.js("document.querySelector('main aside [data-fundo-novo=\"cor\"]').click()")
      await t.aguardar("document.querySelector('main aside [data-chave-ativa=\"sim\"]')", 3000)
      await irPara(t, 1)
      await t.esperar(500)
      const canto = await pixelPrevia(t, 0.05, 0.05)
      const meio = await pixelPrevia(t, 0.5, 0.5)
      assert.ok(!(canto[1] > 200 && canto[0] < 80), `o verde deveria sumir na prévia: ${canto}`)
      assert.ok(meio[0] > 200 && meio[1] < 60, `o vermelho fica: ${meio}`)
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      parecido(await pixelArquivo(t, 1, 0.05, 0.05), canto, 30, 'o fundo novo no arquivo')
      const meioArq = await pixelArquivo(t, 1, 0.5, 0.5)
      assert.ok(meioArq[0] > 200 && meioArq[1] < 60, `o vermelho fica no arquivo: ${meioArq}`)
    },
  },
  {
    nome: 'video/editor: recorte só vale com Aplicar (1:1 vira 360 × 360)',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      const tamanho = () => t.js("return document.querySelector('main section[aria-label=Arquivo]').innerText.match(/(\\d+) × (\\d+) px/).slice(1).join('x')")
      assert.equal(await tamanho(), '640x360')
      await ferramenta(t, 'transformar')
      await topico(t, 'recortar')
      await t.aguardar("document.querySelector('main [data-recorte]')", 3000)
      await opcao(t, '1:1')
      await t.esperar(150)
      // Sair da ferramenta sem Aplicar: nada muda.
      await ferramenta(t, 'cortar')
      await t.esperar(200)
      assert.equal(await tamanho(), '640x360', 'o recorte não aplicado não pode valer')
      await ferramenta(t, 'transformar')
      await topico(t, 'recortar')
      await opcao(t, '1:1')
      await t.js("document.querySelector('main aside [data-aplicar-recorte]').click()")
      await t.aguardar("document.querySelector('main section[aria-label=Arquivo]').innerText.includes('360 × 360')", 3000)
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      const m = await t.js('return await __t.midia()')
      assert.deepEqual([m.largura, m.altura], [360, 360])
    },
  },
  {
    nome: 'video/editor: transição entre clipes encurta o vídeo e o arquivo tem a mesma duração',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t, `, new File([${usar('mp4')}], 'segundo.mp4', { type: 'video/mp4' })`, 2)
      await ferramenta(t, 'transicoes')
      await t.js("document.querySelector('main aside [data-tipo-transicao=\"crossfade\"]').click()")
      await t.esperar(250)
      const mostrada = await duracaoVideo(t)
      assert.ok(mostrada < 5.95 && mostrada > 4, `a transição sobrepõe os clipes: ${mostrada}`)
      assert.ok(await t.js("return Boolean(document.querySelector('main [data-transicao]'))"), 'a junção mostra a transição na linha do tempo')
      await exportarVideo(t)
      await t.aguardarResultado(300000)
      perto((await t.js('return await __t.midia()')).duracao, mostrada, 0.2, 'duração do arquivo')
    },
  },
  {
    nome: 'video/editor: música entra numa trilha de som e "só o som" sai em MP3',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t, `, __t.arquivo(__t.wav([{ s: 3, hz: 330 }]), 'musica.wav')`)
      await t.aguardar("document.querySelector('main [data-linha-do-tempo] [aria-label^=\"Áudio:\"], main [data-linha-do-tempo] [aria-label^=\"Música:\"], main [data-linha-do-tempo] [aria-label^=\"Som:\"]')", 5000)
      await ferramenta(t, 'audio')
      await topico(t, 'geral')
      await t.clicar('Baixar só o som')
      await t.aguardarResultado(300000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp3')
      perto((await t.js('return await __t.midia()')).duracao, 3, 0.3, 'duração do MP3')
    },
  },
  {
    nome: 'video/editor: exportar WebM em tamanho personalizado a 24 fps e GIF',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      await exportarVideo(t, async () => {
        await t.js("document.querySelector('dialog[open] [data-formato=\"webm\"]').click()")
        await opcao(t, 'Personalizada', 'dialog[open]')
        await t.js(`for (const [r, v] of [['Largura', '320'], ['Altura', '180']]) { const i = document.querySelector('dialog[open] input[aria-label^="' + r + '"]')
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })) }`)
        await opcao(t, '24', 'dialog[open]')
        await t.esperar(800)
      })
      await t.aguardarResultado(300000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'webm')
      const m = await t.js('return await __t.midia()')
      assert.deepEqual([m.largura, m.altura], [320, 180])
      perto(m.duracao, 3, 0.3, 'duração do WebM')
      assert.ok(Buffer.from(await bytes(t)).includes('A_OPUS'), 'o WebM deveria ter som em Opus')
      await t.js("[...document.querySelectorAll('section[aria-label=Resultado] button')].find((b) => /Voltar|Ajustar|editar/i.test(b.textContent))?.click()")
      await t.aguardar("document.querySelector('main [data-abrir-exportar]')", 10000)
      await exportarVideo(t, () => t.js("document.querySelector('dialog[open] [data-formato=\"gif\"]').click()"))
      await t.aguardarResultado(300000)
      const [g] = await t.js('return await __t.resultados()')
      assert.equal(g.tipo, 'gif')
      // MKV com Vorbis (codec de áudio escolhido na janela).
      await t.js("[...document.querySelectorAll('section[aria-label=Resultado] button')].find((b) => /Ajustar/.test(b.textContent)).click()")
      await t.aguardar("document.querySelector('main [data-abrir-exportar]')", 10000)
      await exportarVideo(t, async () => {
        await t.js("document.querySelector('dialog[open] [data-formato=\"mkv\"]').click()")
        await t.esperar(300)
        await t.js(`const s = document.querySelector('dialog[open] select[data-codec-audio]')
          Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, 'vorbis'); s.dispatchEvent(new Event('change', { bubbles: true }))`)
      })
      await t.aguardarResultado(300000)
      assert.ok(Buffer.from(await bytes(t)).includes('A_VORBIS'), 'o MKV deveria ter som em Vorbis')
    },
  },
  {
    nome: 'video/editor: congelar quadro (+2 s) e salvar o quadro em PNG',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      await irPara(t, 1)
      await ferramenta(t, 'cortar')
      await t.clicar('Congelar')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 3", 20000)
      perto(await duracaoVideo(t), 5, 0.15, 'congelar soma 2 s')
      await t.js(`window.__baixado = null; const orig = HTMLAnchorElement.prototype.click
        HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__baixado = { nome: this.download, href: this.href }; return } return orig.call(this) }`)
      await t.js("document.querySelector('main button[aria-label=\"Salvar este quadro (PNG)\"]').click()")
      await t.aguardar('window.__baixado', 60000)
      const png = await t.js(`const b = await (await fetch(window.__baixado.href)).blob(); const bmp = await createImageBitmap(b); return { nome: window.__baixado.nome, tipo: b.type, w: bmp.width, h: bmp.height }`)
      assert.ok(png.nome.endsWith('.png'), png.nome)
      assert.deepEqual([png.tipo, png.w, png.h], ['image/png', 640, 360])
    },
  },
  {
    nome: 'video/editor: recupera a edição ao voltar para a página',
    pagina: '/video/editor',
    async executar(t) {
      await abrirNoEditor(t)
      await ferramenta(t, 'texto')
      await t.js("document.querySelector('main aside [data-estilo-texto]').click()")
      // Espera o rascunho (com o texto) chegar ao IndexedDB antes de sair.
      const salvou = await t.js(`for (let i = 0; i < 50; i += 1) {
          const p = await new Promise((ok) => { const r = indexedDB.open('hipotetic', 1); r.onsuccess = () => { try { const c = r.result.transaction('rascunhos').objectStore('rascunhos').openCursor(); let achado = null; c.onsuccess = () => { const x = c.result; if (!x) { ok(achado); r.result.close(); return } if (String(x.key).startsWith('projeto:video/editor:') && String(x.key).endsWith(':projeto')) achado = x.value?.p; x.continue() }; c.onerror = () => ok(null) } catch { ok(null) } }; r.onerror = () => ok(null) })
          if (p?.camadas?.some((c) => c.tipo === 'texto')) return true
          await new Promise((ok) => setTimeout(ok, 200))
        }
        return false`)
      assert.ok(salvou, 'o rascunho não foi salvo')
      await t.navegar('/video/editor')
      await t.aguardar("document.querySelectorAll('main [data-linha-do-tempo] [aria-label^=\"Clipe \"]').length === 1", 30000)
      assert.ok(await t.js("return Boolean(document.querySelector('main [data-linha-do-tempo] [aria-label^=\"Texto:\"]'))"), 'o texto deveria ter voltado')
      await t.esperar(1500)
      await t.js("document.querySelector('[data-voltar-projetos]').click()")
      await t.aguardar("document.querySelectorAll('[data-projeto]').length === 1 && document.querySelector('[data-projeto] img')", 15000)
    },
  },
  {
    nome: 'converter: trecho de vídeo vira GIF animado',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${usar('mp4')}]`)
      await formato(t, 'GIF')
      await ajustes(t)
      await t.js(`__t.digitar('Fim', '0:02')`)
      await t.clicar('Converter')
      await t.aguardarResultado(240000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'gif')
      assert.equal(r.largura, 480)
      await guardar(t, 'gif')
    },
  },
  {
    nome: 'converter: GIF vira MP4',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${usar('gif')}]`)
      await formato(t, 'MP4')
      await t.clicar('Converter')
      await t.aguardarResultado(240000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp4')
      perto((await t.js('return await __t.midia()')).duracao, 2, 0.4, 'duração')
    },
  },
  {
    nome: 'video/juntar-dividir: juntar soma as durações',
    pagina: '/video/juntar-dividir',
    async executar(t) {
      await enviar(t, `[${usar('mp4')}, __t.arquivo(await __t.gravarVideo(2, 320, 240), 'b.webm')]`)
      await t.clicar('Juntar vídeos')
      await t.aguardarResultado(420000)
      const m = await t.js('return await __t.midia()')
      perto(m.duracao, 5, 0.8, 'duração total')
      assert.deepEqual([m.largura, m.altura], [640, 360], 'tamanho do primeiro')
    },
  },
  {
    nome: 'video/juntar-dividir: dividir em 2 partes sem recodificar',
    pagina: '/video/juntar-dividir',
    async executar(t) {
      await t.clicar('Dividir')
      await enviar(t, `[${usar('mp4')}]`)
      await t.clicar('Dividir vídeo')
      await t.aguardarResultado(240000)
      const rs = await t.js('return await __t.resultados()')
      assert.ok(rs.length >= 2, `${rs.length} parte(s)`)
      assert.ok(rs.every((r) => r.tipo === 'mp4'))
    },
  },

  // ─── Áudio ────────────────────────────────────────────────────────────────
  {
    nome: 'converter: WAV para MP3',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[__t.arquivo(__t.wav([{ s: 2, hz: 440 }]), 'tom.wav')]`)
      await formato(t, 'MP3')
      await t.clicar('Converter')
      await t.aguardarResultado(120000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp3')
      perto((await t.js('return await __t.midia()')).duracao, 2, 0.15, 'duração')
      await guardar(t, 'mp3')
    },
  },
  {
    nome: 'converter: vídeo para MP3 (extrai o som)',
    pagina: '/converter',
    async executar(t) {
      await enviar(t, `[${usar('mp4')}]`)
      await formato(t, 'MP3')
      await t.clicar('Converter')
      await t.aguardarResultado(120000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp3')
      perto((await t.js('return await __t.midia()')).duracao, 3, 0.6, 'duração')
    },
  },
  {
    nome: 'audio/juntar: 2 + 1 s com 1 s de pausa = 4 s',
    pagina: '/audio/juntar-dividir',
    async executar(t) {
      await enviar(t, `[__t.arquivo(__t.wav([{ s: 2, hz: 440 }]), 'a.wav'), __t.arquivo(__t.wav([{ s: 1, hz: 660 }]), 'b.wav')]`)
      await t.js(`__t.digitar('Entre as faixas', 'pausa1')`)
      await t.clicar('Juntar áudios')
      await t.aguardarResultado(120000)
      perto((await t.js('return await __t.midia()')).duracao, 4, 0.2, 'duração total')
    },
  },
  {
    nome: 'audio/editor: remover silêncio deixa 1 s de som',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 1.5, hz: 0 }, { s: 1, hz: 440 }, { s: 1.5, hz: 0 }]), 'fala.wav')`)
      perto(await duracaoAudio(t), 4, 0.05, 'duração aberta')
      await topicoAudio(t, 'Silêncio')
      await acaoAudio(t, 'Remover silêncio')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:01.0')`, 5000)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      perto(m.duracao, 1, 0.1, 'duração sem silêncio')
      perto(m.hz, 440, 10, 'frequência')
    },
  },
  {
    nome: 'audio/editor: velocidade 2× mantendo o tom',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 4, hz: 440 }]), 'aula.wav')`)
      await ferramentaAudio(t, 'tempo')
      await acaoAudio(t, '2×')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:02.0')`, 5000)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      perto(m.duracao, 2, 0.1, 'duração a 2×')
      perto(m.hz, 440, 12, 'o tom deveria continuar o mesmo')
    },
  },
  {
    nome: 'audio/editor: velocidade 2× com o tom junto (arquivo 48 kHz, WAV a 48 kHz)',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 4, hz: 440 }], 48000), 'tom48.wav')`)
      await ferramentaAudio(t, 'tempo')
      await t.js("[...document.querySelectorAll('main aside label')].find((l) => l.textContent.trim().startsWith('Tom acompanha a velocidade')).click()")
      await acaoAudio(t, '2×')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:02.0')`, 5000)
      await baixarAudio(t, 'WAV', `const s = document.querySelector('dialog[open] [data-taxa]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '48000'); s.dispatchEvent(new Event('change', { bubbles: true }))`)
      const m = await medirAudio(t)
      assert.equal(m.taxaWav, 48000, 'taxa do WAV')
      perto(m.duracao, 2, 0.1, 'duração a 2×')
      perto(m.hz, 880, 20, 'efeito fita: o tom sobe uma oitava')
    },
  },
  {
    nome: 'audio/editor: tom +12 semitons sem mudar a duração',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 3, hz: 440 }]), 'voz.wav')`)
      await ferramentaAudio(t, 'tempo')
      await preencher(t, "document.querySelector('main aside input[aria-label=Semitons]')", '12')
      await t.esperar(400)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      perto(m.duracao, 3, 0.1, 'duração')
      perto(m.hz, 880, 20, 'uma oitava acima')
    },
  },
  {
    nome: 'audio/editor: normalizar o pico em −1 dB',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 2, hz: 440 }]), 'baixo.wav')`)
      await ferramentaAudio(t, 'volume')
      await topicoAudio(t, 'Normalizar')
      await acaoAudio(t, 'Normalizar')
      // A medição é assíncrona (worker): espera o ganho chegar ao projeto.
      await t.esperar(1500)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      perto(m.picoDb, -1, 0.3, 'pico')
      perto(m.duracao, 2, 0.1, 'duração')
    },
  },
  {
    nome: 'audio/editor: tocar, repetir, desfazer e refazer',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 1, hz: 0 }, { s: 2, hz: 440 }, { s: 1, hz: 0 }]), 'voz.wav')`)
      // Tocar: o relógio anda; pausar para.
      await t.js("document.querySelector('main [data-tocar]').click()")
      await t.esperar(800)
      const relogio = () => t.js("const [m, s] = document.querySelector('main [data-relogio]').textContent.split('/')[0].trim().split(':'); return Number(m) * 60 + Number(s)")
      assert.ok((await relogio()) > 0.3, 'o relógio deveria andar tocando')
      assert.equal(await t.js("return document.querySelector('main [data-tocar]').getAttribute('aria-label')"), 'Pausar')
      await t.js("document.querySelector('main [data-tocar]').click()")
      // Repetir: depois do fim (4 s) continua tocando, de novo do começo.
      await t.js("document.querySelector('main [data-repetir]').click()")
      await t.js("document.querySelector('main [data-tocar]').click()")
      await t.esperar(4800)
      assert.equal(await t.js("return document.querySelector('main [data-tocar]').getAttribute('aria-label')"), 'Pausar', 'com repetir deveria continuar tocando')
      assert.ok((await relogio()) < 3, 'deveria ter voltado ao começo')
      await t.js("document.querySelector('main [data-tocar]').click()")
      // Tirar o silêncio (4 → 2 s); Ctrl+Z desfaz, Ctrl+Y refaz.
      await topicoAudio(t, 'Silêncio')
      await acaoAudio(t, 'Remover silêncio')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:02.0')`, 5000)
      await t.esperar(450)
      await teclaAudio(t, 'z', { ctrl: true })
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:04.0')`, 3000)
      await teclaAudio(t, 'y', { ctrl: true })
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:02.0')`, 3000)
    },
  },
  {
    nome: 'audio/editor: aparece antes do arquivo e junta vários áudios (ordem natural)',
    pagina: '/audio/editor',
    async executar(t) {
      await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 30000)
      assert.ok(await t.js("return Boolean(document.querySelector('main [data-soltar-audio]') && document.querySelector('main [data-ferramenta=editar]'))"), 'o editor deveria aparecer vazio')
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 3, hz: 440 }]), 'parte 2.wav'), __t.arquivo(__t.wav([{ s: 1, hz: 660 }]), 'parte 1.wav')`, 2)
      perto(await duracaoAudio(t), 4, 0.05, 'duração em sequência')
      await topicoAudio(t, 'Juntar')
      const ordem = await t.js("return [...document.querySelectorAll('main ol[aria-label=\"Ordem dos clipes\"] li')].map((li) => li.textContent)")
      assert.ok(ordem.length === 2 && ordem[0].includes('parte 1') && ordem[1].includes('parte 2'), `“parte 1” deveria vir primeiro: ${ordem.join(' | ')}`)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      perto(m.duracao, 4, 0.1, 'duração dos dois juntos')
      // 1 s de 660 Hz e depois 3 s de 440 Hz: o meio do arquivo (1,2–2,8 s) é 440.
      perto(m.hz, 440, 15, 'a parte 2 depois da parte 1')
    },
  },
  {
    nome: 'audio/editor: manter só um trecho e fade de entrada',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 5, hz: 440 }]), 'musica.wav')`)
      // Seleção de 1 a 3 s pelos campos Início/Fim da barra do player.
      await campoTempoAudio(t, 'Fim', '0:03.0')
      await campoTempoAudio(t, 'Início', '0:01.0')
      await t.aguardar("document.querySelector('main').innerText.includes('selecionados')", 3000)
      await acaoAudio(t, 'Manter só')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:02.0')`, 5000)
      await ferramentaAudio(t, 'volume')
      await topicoAudio(t, 'Clipe')
      await preencher(t, "document.querySelector('main aside input[aria-label=\"Fade in\"]')", '0.5')
      await t.esperar(450)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      perto(m.duracao, 2, 0.1, 'duração do trecho')
      assert.ok(m.seg[0] < m.seg[2] - 2, `o começo deveria estar mais baixo (fade): ${m.seg.join(', ')}`)
    },
  },
  {
    nome: 'audio/editor: nome e formato só no modal de baixar',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 2, hz: 440 }]), 'aula.wav')`)
      // Na tela não há seletor de formato; o nome é clicável.
      await t.js("document.querySelector('main button[title^=\"Renomear o áudio final\"]').click()")
      await t.js(`const i = document.querySelector('main input[aria-label="Nome do arquivo"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'minha aula'); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))`)
      await t.aguardar("document.querySelector('main button[title^=\"Renomear o áudio final\"]')?.textContent.trim().startsWith('minha aula')", 3000)
      await t.clicar('Baixar')
      await t.aguardar("document.querySelector('dialog[open] input[aria-label=\"Nome do arquivo\"]')?.value === 'minha aula'", 5000)
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('MP3')).click()")
      const estimativa = () => t.js("return document.querySelector('dialog[open] [data-estimativa]')?.textContent ?? ''")
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('320 kbps')).click()")
      await t.esperar(100)
      const com320 = await estimativa()
      await t.js("[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.startsWith('128 kbps')).click()")
      await t.esperar(100)
      const com128 = await estimativa()
      assert.match(com128, /~\d/, 'deveria mostrar o tamanho estimado')
      assert.notEqual(com128, com320, 'a estimativa deveria mudar com a qualidade')
      await t.confirmarBaixar()
      await t.aguardarResultado(120000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.nome, 'minha aula.mp3')
      assert.equal(r.tipo, 'mp3')
    },
  },
  {
    nome: 'audio/editor: exporta OGG e FLAC mono, com o volume final em −16 LUFS',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 2, hz: 440 }]), 'aula.wav')`)
      const mono = `[...document.querySelectorAll('dialog[open] [role=radio]')].find((b) => b.textContent.trim() === 'Mono').click()
        const n = document.querySelector('dialog[open] [data-normalizar]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(n, '-16'); n.dispatchEvent(new Event('change', { bubbles: true }))`
      for (const [rotulo, ext] of [
        ['OGG', 'ogg'],
        ['FLAC', 'flac'],
      ]) {
        await baixarAudio(t, rotulo, mono)
        const m = await medirAudio(t)
        assert.ok(m.nome.endsWith(`.${ext}`), m.nome)
        perto(m.duracao, 2, 0.15, `duração do ${rotulo}`)
        perto(m.hz, 440, 12, `frequência do ${rotulo}`)
        // Tom puro a −16 LUFS: RMS por volta de −16 dB (a curva K quase não mexe em 440 Hz).
        perto(m.seg[1], -16, 1.5, `volume final do ${rotulo}`)
        await t.clicar('Ajustar e refazer')
        await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 10000)
      }
    },
  },
  {
    nome: 'audio/editor: preset de voz, cadeia de efeitos no mestre e EQ de graves',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 1, hz: 220 }, { s: 1, hz: 880 }]), 'tons.wav')`)
      // EQ "Graves fortes" na faixa: 220 Hz sobe, 880 Hz quase não muda.
      await ferramentaAudio(t, 'eq')
      await t.js("[...document.querySelectorAll('main aside [role=radio]')].find((b) => b.textContent.trim() === 'Faixa').click()")
      await t.js("document.querySelector('main [data-preset-eq=graves]').click()")
      await t.esperar(450)
      await baixarAudio(t, 'WAV')
      let m = await medirAudio(t)
      assert.ok(m.seg[1] > -11.7 + 1.5, `220 Hz deveria subir: ${m.seg.join(', ')}`)
      perto(m.seg[3], -11.7, 1, '880 Hz')
      await t.clicar('Ajustar e refazer')
      await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 10000)
      // Mestre: reverb + compressor; o compressor sobe na cadeia.
      await ferramentaAudio(t, 'efeitos')
      await t.js("[...document.querySelectorAll('main aside [role=radio]')].find((b) => b.textContent.trim() === 'Tudo').click()")
      await t.js("document.querySelector('main [data-adicionar-efeito=reverb]').click()")
      await t.esperar(300)
      await topicoAudio(t, 'EQ e dinâmica')
      await t.js("document.querySelector('main [data-adicionar-efeito=compressor]').click()")
      await t.esperar(300)
      await topicoAudio(t, 'Cadeia')
      const ordem = () => t.js("return [...document.querySelectorAll('main [data-cadeia] [data-efeito]')].map((e) => e.dataset.efeito).join(' → ')")
      assert.equal(await ordem(), 'reverb → compressor')
      await t.js("[...document.querySelectorAll('main [data-cadeia] [data-efeito=compressor] button')].find((b) => b.getAttribute('aria-label')?.startsWith('Subir')).click()")
      await t.aguardar("[...document.querySelectorAll('main [data-cadeia] [data-efeito]')].map((e) => e.dataset.efeito).join() === 'compressor,reverb'", 3000)
      // Preset de voz Robô no clipe (troca a cadeia do clipe).
      await ferramentaAudio(t, 'voz')
      await t.js("[...document.querySelectorAll('main aside [role=radio]')].find((b) => b.textContent.trim() === 'Clipe').click()")
      await t.js("document.querySelector('main [data-preset-voz=robo]').click()")
      await t.esperar(600)
      await t.js("const b = document.querySelector('main [data-tocar]'); if (b.getAttribute('aria-label') === 'Pausar') b.click()")
      await baixarAudio(t, 'WAV')
      m = await medirAudio(t)
      // A cauda do reverb passa do fim (2 s) e o som não some.
      assert.ok(m.duracao > 2.2, `a cauda do reverb deveria entrar: ${m.duracao}`)
      assert.ok(Math.max(...m.seg) > -40, 'deveria ter som')
    },
  },
  {
    nome: 'audio/editor: duas faixas, mudo, solo e balanço no arquivo final',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 3, hz: 440 }]), 'musica.wav')`)
      // Soltar um arquivo abaixo da última faixa cria uma faixa nova.
      await t.js(`const dt = new DataTransfer(); dt.items.add(__t.arquivo(__t.wav([{ s: 2, hz: 660 }]), 'voz.wav'))
        const alvo = document.querySelector('main [data-faixas]'); const r = alvo.getBoundingClientRect()
        alvo.closest('.overflow-y-auto').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX: r.left + 2, clientY: r.top + 140, bubbles: true }))`)
      await t.aguardar(`${TOPO_AUDIO}.includes('2 faixas') && ${TOPO_AUDIO}.includes('2 clipes')`, 30000)
      // O clipe novo começa em 0 s (campo "Começa em" do tópico Clipe).
      await topicoAudio(t, 'Clipe')
      await campoTempoAudio(t, 'Começa em', '0:00.0', 'main aside')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:03.0')`, 5000)
      await baixarAudio(t, 'WAV')
      let m = await medirAudio(t)
      assert.ok(m.seg[1] > -11.7 + 1.5, `as duas faixas somadas: ${m.seg.join(', ')}`)
      await t.clicar('Ajustar e refazer')
      await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 10000)
      // Faixa 1 muda: só a voz (2 s) e depois silêncio.
      await t.js("document.querySelector('main [data-mudo]').click()")
      await t.esperar(400)
      await baixarAudio(t, 'WAV')
      m = await medirAudio(t)
      assert.ok(m.seg[1] > -14 && m.seg[5] < -60, `só a faixa 2: ${m.seg.join(', ')}`)
      await t.clicar('Ajustar e refazer')
      await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 10000)
      await t.js("document.querySelector('main [data-mudo]').click()")
      // Solo na faixa 2 com o balanço todo à esquerda (Mixer).
      await ferramentaAudio(t, 'faixas')
      await preencher(t, "[...document.querySelectorAll('main aside input[aria-label=\"Balanço (E ↔ D)\"]')][1]", '-100')
      await t.js("[...document.querySelectorAll('main [data-solo]')][1].click()")
      await t.esperar(400)
      await baixarAudio(t, 'WAV')
      m = await medirAudio(t)
      assert.ok(m.seg[1] > -14 && m.segR[1] < -60, `solo à esquerda: E ${m.seg[1]} / D ${m.segR[1]}`)
    },
  },
  {
    nome: 'audio/editor: grava do microfone numa faixa nova',
    pagina: '/audio/editor',
    async executar(t) {
      await t.aguardar("document.querySelector('[data-editor-audio][data-pronto]')", 30000)
      await ferramentaAudio(t, 'gravar')
      await t.clicar('Ativar o microfone')
      await t.aguardar("document.querySelector('main [data-gravar]') && !document.querySelector('main [data-gravar]').disabled", 15000)
      await t.js("document.querySelector('main [data-gravar]').click()")
      // O microfone falso do navegador de teste às vezes demora a mandar som: espera o contador.
      await t.aguardar("/0:01\\.[5-9]/.test(document.querySelector('main aside').innerText)", 15000)
      await t.js("document.querySelector('main [data-parar-gravacao]').click()")
      await t.aguardar(`${TOPO_AUDIO}.includes('1 clipe')`, 15000)
      perto(await duracaoAudio(t), 1.7, 0.5, 'duração gravada')
      await t.esperar(400)
      await baixarAudio(t, 'WAV')
      const m = await medirAudio(t)
      assert.ok(Math.max(...m.seg) > -50, `a gravação deveria ter som (bipe do microfone falso): ${m.seg.join(', ')}`)
    },
  },
  {
    nome: 'audio/editor: recupera a edição ao voltar para a página',
    pagina: '/audio/editor',
    async executar(t) {
      await abrirEditorAudio(t, `__t.arquivo(__t.wav([{ s: 4, hz: 440 }]), 'aula.wav')`)
      await ferramentaAudio(t, 'tempo')
      await acaoAudio(t, '2×')
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:02.0')`, 5000)
      await t.esperar(1200)
      await t.navegar('/audio/editor')
      await t.aguardar(`document.querySelector('[data-editor-audio][data-pronto]') && ${TOPO_AUDIO}.startsWith('0:02.0')`, 30000)
      // O histórico também volta: Ctrl+Z desfaz a velocidade.
      await teclaAudio(t, 'z', { ctrl: true })
      await t.aguardar(`${TOPO_AUDIO}.startsWith('0:04.0')`, 3000)
    },
  },
  {
    nome: 'audio/bpm: acha 128 BPM numa bateria, com confiança alta, metade e dobro',
    pagina: '/audio/bpm',
    async executar(t) {
      await abrirBpm(t, 128, 30)
      assert.equal(await t.js("return document.querySelector('main [data-bpm]').textContent.trim()"), '128')
      assert.ok(Number(await t.js("return document.querySelector('main [data-confianca]').dataset.confianca")) >= 70, 'confiança deveria ser alta')
      assert.match(await t.js("return document.querySelector('main [data-alternativa=metade]').textContent"), /^64 BPM/)
      // Escolher a metade muda o andamento mostrado; voltar desfaz.
      await t.js("document.querySelector('main [data-alternativa=metade]').click()")
      await t.aguardar("document.querySelector('main [data-bpm]').textContent.trim() === '64'", 2000)
      await t.clicar('Voltar para 128')
      await t.aguardar("document.querySelector('main [data-bpm]').textContent.trim() === '128'", 2000)
    },
  },
  {
    nome: 'audio/bpm: analisa só o trecho escolhido',
    pagina: '/audio/bpm',
    async executar(t) {
      await abrirBpm(t, 100, 40)
      await campoTempoAudio(t, 'Fim', '0:25.0', 'main [data-bpm-finder]')
      await campoTempoAudio(t, 'Início', '0:10.0', 'main [data-bpm-finder]')
      await t.aguardar("document.querySelector('main [data-analisar]').textContent.includes('Analisar o trecho')", 3000)
      await t.js("document.querySelector('main [data-analisar]').click()")
      await t.aguardar("document.querySelector('[data-bpm-finder][data-pronto]') && document.querySelector('main [data-resultado-bpm]').innerText.includes('Medido em 0:15')", 20000)
      assert.equal(await t.js("return document.querySelector('main [data-bpm]').textContent.trim()"), '100')
    },
  },
  {
    nome: 'audio/bpm: ruído sem batida sai como “sem andamento claro”',
    pagina: '/audio/bpm',
    async executar(t) {
      await abrirBpm(t, 0, 20, true)
      assert.ok(await t.js("return Boolean(document.querySelector('main [data-sem-andamento]'))"), 'deveria dizer que não há andamento claro')
      assert.ok(Number(await t.js("return document.querySelector('main [data-confianca]').dataset.confianca")) < 45, 'confiança deveria ser baixa')
    },
  },
  {
    nome: 'audio/bpm: toque no ritmo (tecla T) mede o andamento',
    pagina: '/audio/bpm',
    async executar(t) {
      await abrirBpm(t, 120, 20)
      for (let k = 0; k < 8; k += 1) {
        await t.js("dispatchEvent(new KeyboardEvent('keydown', { key: 't', bubbles: true }))")
        await t.esperar(500)
      }
      const bpm = Number((await t.js("return document.querySelector('main [data-bpm-toque]').textContent")).replace(',', '.').replace(/[^\d.]/g, ''))
      perto(bpm, 120, 8, 'BPM do toque')
    },
  },
  // ─── Áudio: ferramentas novas ─────────────────────────────────────────────
  {
    nome: 'audio/gravador: grava do microfone, pausa e salva em MP3',
    pagina: '/audio/gravador',
    async executar(t) {
      await t.js("window.__baixados = []; const __orig = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { if (b instanceof Blob) window.__baixados.push(b); return __orig(b) }")
      await t.js("document.querySelector('main button[aria-label=Gravar]').click()")
      await t.aguardar("document.querySelector('main button[aria-label=Parar]')", 10000)
      await t.esperar(1000)
      await t.js("document.querySelector('main button[aria-label=Pausar]').click()")
      await t.esperar(700)
      await t.js("document.querySelector('main button[aria-label=Continuar]').click()")
      await t.esperar(800)
      await t.js("document.querySelector('main button[aria-label=Parar]').click()")
      await t.aguardar("document.querySelector('main section[aria-label=Gravações]')", 10000)
      await t.js("document.querySelector('main [data-baixar-gravacao]').click()")
      await t.confirmarBaixar()
      await t.aguardar("window.__baixados.some((b) => b.type === 'audio/mpeg')", 60000)
      const r = await t.js(`const b = window.__baixados.find((x) => x.type === 'audio/mpeg'); const u = new Uint8Array(await b.slice(0, 3).arrayBuffer())
        const a = new Audio(URL.createObjectURL(b)); await new Promise((ok) => (a.onloadedmetadata = ok)); return [String.fromCharCode(...u), a.duration]`)
      assert.ok(r[0] === 'ID3' || r[0].charCodeAt(0) === 0xff, 'deveria ser MP3')
      perto(r[1], 1.8, 0.5, 'duração sem a pausa')
      // "Editar" leva a gravação para o editor de áudio.
      await t.clicar('Editar')
      await t.aguardar(`location.pathname === '/audio/editor' && document.querySelector('[data-editor-audio][data-pronto]') && ${TOPO_AUDIO}.includes('1 clipe')`, 30000)
    },
  },
  {
    nome: 'audio/melhorar-voz: prévia antes/depois e áudio limpo em MP3',
    pagina: '/audio/melhorar-voz',
    async executar(t) {
      await t.js(`__t.enviar(${`[__t.arquivo(__t.wav([{ s: 3, hz: 330 }]), 'fala.wav')]`})`)
      await t.clicar('Gerar prévia')
      await t.aguardar("[...document.querySelectorAll('main [role=radio]')].some((b) => b.textContent.trim() === 'Antes')", 60000)
      await escolher(t, 'mp3')
      await t.clicar('Limpar e baixar')
      await t.aguardarResultado(120000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp3')
      assert.equal(r.nome, 'fala-voz-limpa.mp3')
      perto((await t.js('return await __t.midia()')).duracao, 3, 0.2, 'duração')
    },
  },
  {
    nome: 'audio/melhorar-voz: vídeo mantém a imagem e limpa o som',
    pagina: '/audio/melhorar-voz',
    async executar(t) {
      await t.js(`__t.enviar(${`[${usar('mp4')}]`})`)
      await t.clicar('Limpar e baixar')
      await t.aguardarResultado(180000)
      const [r] = await t.js('return await __t.resultados()')
      assert.equal(r.tipo, 'mp4')
      assert.ok(r.nome.endsWith('-voz-limpa.mp4'), r.nome)
      const m = await t.js('return await __t.midia()')
      assert.deepEqual([m.largura, m.altura], [640, 360])
      assert.ok(temTrilhaDeAudio(await bytes(t)), 'deveria ter áudio')
    },
  },
  {
    nome: 'audio/tags: grava título, artista e capa no MP3 e lê de volta',
    pagina: '/audio/tags',
    async executar(t) {
      await t.js(`__t.enviar(${`[${usar('mp3')}]`})`)
      await t.aguardar("[...document.querySelectorAll('main label')].some((l) => l.textContent.trim() === 'Título')", 60000)
      await t.js("__t.digitar('Título', 'Faixa de teste')")
      await t.js("__t.digitar('Artista', 'Banda X')")
      await t.js("__t.digitar('Ano', '2024')")
      await t.js(`__t.enviar([__t.arquivo(await __t.imagem(300, 300), 'capa.png')], 'main input[aria-label="Imagem da capa"]')`)
      await t.aguardar("document.querySelector('main img[alt=Capa]')?.naturalWidth > 0", 10000)
      await t.clicar('Salvar e baixar')
      await t.aguardarResultado(60000)
      const b = Buffer.from(await bytes(t))
      assert.equal(b.subarray(0, 3).toString(), 'ID3')
      assert.ok(b.includes('Faixa de teste') && b.includes('Banda X') && b.includes('APIC'), 'tags ou capa ausentes')
      // Abre o resultado de novo: os campos e a capa voltam preenchidos.
      const b64 = b.toString('base64')
      await t.clicar('Outro arquivo')
      await t.js(`__t.enviar(${`[new File([Uint8Array.from(atob('${b64}'), (c) => c.charCodeAt(0))], 'com-tags.mp3', { type: 'audio/mpeg' })]`})`)
      await t.aguardar("[...document.querySelectorAll('main input')].some((i) => i.value === 'Faixa de teste')", 60000)
      await t.aguardar("document.querySelector('main img[alt=Capa]')?.naturalWidth === 300", 10000)
    },
  },
  {
    nome: 'audio/juntar-dividir: dividir nas pausas gera 3 partes',
    pagina: '/audio/juntar-dividir',
    async executar(t) {
      await t.clicar('Dividir')
      await enviar(t, `[__t.arquivo(__t.wav([{ s: 1, hz: 440 }, { s: 2, hz: 0 }, { s: 1, hz: 550 }, { s: 2, hz: 0 }, { s: 1, hz: 660 }]), 'tres-faixas.wav')]`)
      await t.clicar('Dividir áudio')
      await t.aguardarResultado(60000)
      const rs = await t.js('return await __t.resultados()')
      assert.deepEqual(rs.map((r) => r.nome), ['tres-faixas-parte-01.wav', 'tres-faixas-parte-02.wav', 'tres-faixas-parte-03.wav'])
    },
  },
]
