/**
 * Projeto do editor de vídeo (versão 2): o modelo, as contas de tempo e os
 * padrões. Quem desenha cada quadro (na prévia e na exportação, com as MESMAS
 * funções) é o motor em ./_motor.
 *
 * Projeto (p):
 *   versao: 2
 *   clipes:  trilha principal, em sequência:
 *            { id, fonte, inicio, fim (no arquivo), velocidade, curva (null | 5 velocidades em
 *              0, ¼, ½, ¾ e 1 do trecho), reverso, manterTom, volume, mudo, fadeIn, fadeOut,
 *              transicao: { tipo, dur, intensidade, direcao } (para o PRÓXIMO clipe; os dois se sobrepõem),
 *              enquadro: { modo, zoom, x, y, fundo, cor }, geo: { girar, angulo, espelharH, espelharV, recorte },
 *              ajustes / filtro / personalizado / filtroBase / efeitos (os mesmos do editor de imagem),
 *              chave (chroma key), som (tratamento do áudio), envelope ([{ t, v }] volume por trecho) }
 *   camadas: os itens das outras trilhas ({ id, trilha, tipo: video | imagem | texto | forma | desfoque | audio,
 *            inicio, fim (na linha do tempo), … }); posição e tamanho em frações do quadro final
 *   trilhas: [{ id, tipo: 'visual' | 'audio', papel, nome, oculta, bloqueada, muda }]; as visuais
 *            em ordem de cima (na frente) para baixo; a principal fica entre elas e as de áudio
 *   principal: { oculta, bloqueada, muda }
 *   proporcao, corFundo, fadeIn, fadeOut, audio (som geral)
 *   saída: formato, resolucao, largura/altura (personalizada), fps, qualidade, bitrate, alvoMB,
 *          codecVideo, codecAudio, kbpsAudio, gif
 *
 * Fontes (fora do histórico): { [id]: { arquivo, tipo, largura, altura, duracao, temAudio, url, … } }
 */

import { m, mc, t, tagIdioma } from '../../i18n/index.js'

export const VERSAO = 2
const limitar = (v, a, b) => Math.min(b, Math.max(a, v))
const limitar01 = (x) => limitar(x, 0, 1)

/* ─── Velocidade: constante ou em curva (rampa) ─────────────────────────── */

export const VEL_MIN = 0.1
export const VEL_MAX = 10
const PASSOS_CURVA = 256
const tabelas = new Map() // curva (texto) → tempo acumulado

/** Velocidade da curva no ponto u (0–1 do trecho do arquivo): pontos ligados em linha reta. */
export function velocidadeNaCurva(curva, u) {
  const n = curva.length - 1
  const x = limitar01(u) * n
  const i = Math.min(n - 1, Math.floor(x))
  const f = x - i
  return limitar(curva[i] + (curva[i + 1] - curva[i]) * f, VEL_MIN, VEL_MAX)
}

/** acum[k] = tempo (na linha, por segundo de trecho) até u = k / PASSOS. */
function tabelaDaCurva(curva) {
  const chave = curva.join(',')
  let t = tabelas.get(chave)
  if (t) return t
  t = new Float64Array(PASSOS_CURVA + 1)
  for (let k = 1; k <= PASSOS_CURVA; k += 1) {
    const u0 = (k - 1) / PASSOS_CURVA
    const u1 = k / PASSOS_CURVA
    // Simpson no passo: ∫ du / v(u)
    const f = (u) => 1 / velocidadeNaCurva(curva, u)
    t[k] = t[k - 1] + ((u1 - u0) / 6) * (f(u0) + 4 * f((u0 + u1) / 2) + f(u1))
  }
  if (tabelas.size > 200) tabelas.clear()
  tabelas.set(chave, t)
  return t
}

const temCurva = (c) => Array.isArray(c?.curva) && c.curva.length >= 2

/** Duração do clipe na linha do tempo (velocidade e curva). */
export function duracaoClipe(c) {
  const L = Math.max(0, c.fim - c.inicio)
  if (temCurva(c)) return Math.max(0.05, L * tabelaDaCurva(c.curva)[PASSOS_CURVA])
  return Math.max(0.05, L / (c.velocidade || 1))
}

/** Fração do trecho (0–1, na ordem do arquivo antes do reverso) depois de `s` segundos de clipe. */
function fracaoNoClipe(c, s) {
  const L = Math.max(1e-6, c.fim - c.inicio)
  if (!temCurva(c)) return limitar01((s * (c.velocidade || 1)) / L)
  const t = tabelaDaCurva(c.curva)
  const alvo = s / L
  if (alvo <= 0) return 0
  if (alvo >= t[PASSOS_CURVA]) return 1
  let a = 0
  let b = PASSOS_CURVA
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (t[m] <= alvo) a = m
    else b = m
  }
  const f = (alvo - t[a]) / Math.max(1e-12, t[b] - t[a])
  return (a + f) / PASSOS_CURVA
}

/** Tempo no arquivo do clipe depois de `s` segundos de clipe (com velocidade, curva e reverso). */
export function tempoNoArquivo(c, s) {
  const u = fracaoNoClipe(c, s)
  const L = c.fim - c.inicio
  return c.reverso ? c.fim - u * L : c.inicio + u * L
}

/** Velocidade no instante `s` do clipe (1 = normal). */
export function velocidadeNoClipe(c, s) {
  if (!temCurva(c)) return c.velocidade || 1
  return velocidadeNaCurva(c.curva, fracaoNoClipe(c, s))
}

/** Segundos de clipe em que o arquivo passa por `local` (o inverso de tempoNoArquivo). */
export function tempoNoClipe(c, local) {
  const L = Math.max(1e-6, c.fim - c.inicio)
  let u = limitar01((local - c.inicio) / L)
  if (c.reverso) u = 1 - u
  if (!temCurva(c)) return (u * L) / (c.velocidade || 1)
  const t = tabelaDaCurva(c.curva)
  const x = u * PASSOS_CURVA
  const i = Math.min(PASSOS_CURVA - 1, Math.floor(x))
  return L * (t[i] + (t[i + 1] - t[i]) * (x - i))
}

/** Rampas prontas (as 5 velocidades: começo, ¼, meio, ¾ e fim). */
export const CURVAS = [
  { id: 'montagem', rotulo: m('Montagem'), curva: [2, 2, 0.5, 2, 2], dica: m('Rápido, câmera lenta no meio, rápido') },
  { id: 'heroi', rotulo: m('Herói'), curva: [1, 1, 0.25, 1, 1], dica: m('Câmera lenta dramática no meio') },
  { id: 'bala', rotulo: m('Bala'), curva: [1, 0.2, 0.2, 0.2, 1], dica: m('Quase parado por quase todo o trecho') },
  { id: 'salto', rotulo: m('Salto'), curva: [0.5, 0.5, 3, 0.5, 0.5], dica: m('Lento, um salto rápido, lento') },
  { id: 'entrada', rotulo: m('Entrada rápida'), curva: [4, 2, 1, 1, 1], dica: m('Começa acelerado e assenta') },
  { id: 'saida', rotulo: m('Saída rápida'), curva: [1, 1, 1, 2, 4], dica: m('Normal e acelera no fim') },
  { id: 'acelerar', rotulo: m('Acelerar'), curva: [0.5, 0.75, 1, 2, 3], dica: m('Vai ganhando velocidade') },
  { id: 'desacelerar', rotulo: m('Desacelerar'), curva: [3, 2, 1, 0.75, 0.5], dica: m('Vai perdendo velocidade') },
]
/** Velocidades constantes prontas. */
export const VELOCIDADES = [0.25, 0.5, 0.75, 1, 1.5, 2, 4, 8]

/* ─── Enquadramento e geometria do clipe ─────────────────────────────────── */

export const PADRAO_ENQUADRO = { modo: 'encaixar', zoom: 1, x: 0, y: 0, fundo: 'preto', cor: '#000000' }
export const enquadroDoClipe = (c) => ({ ...PADRAO_ENQUADRO, ...c?.enquadro })
/** O clipe saiu do jeito padrão (inteiro, centralizado, com barras pretas)? */
export const temEnquadro = (c) => {
  const e = enquadroDoClipe(c)
  return e.modo !== 'encaixar' || Math.abs(e.zoom - 1) > 1e-3 || Math.abs(e.x) > 1e-4 || Math.abs(e.y) > 1e-4 || e.fundo !== 'preto'
}
export const PADRAO_GEO = { girar: 0, angulo: 0, espelharH: false, espelharV: false, recorte: null }
export const geoDoClipe = (c) => ({ ...PADRAO_GEO, ...c?.geo })

/**
 * Onde a imagem do clipe (rw × rh, já girada e recortada) fica num quadro W × H:
 * escala s e o retângulo { x, y, w, h } (pode passar das bordas).
 * encaixar = inteira (com barras); preencher = cobre a tela (corta as sobras).
 */
export function caixaDoClipe(e, rw, rh, W, H) {
  const s0 = e.modo === 'preencher' ? Math.max(W / rw, H / rh) : e.modo === 'esticar' ? 1 : Math.min(W / rw, H / rh)
  if (e.modo === 'esticar') return { s: W / rw, w: W * e.zoom, h: H * e.zoom, x: (W - W * e.zoom) / 2 + e.x * W, y: (H - H * e.zoom) / 2 + e.y * H }
  const s = s0 * e.zoom
  const w = rw * s
  const h = rh * s
  return { s, w, h, x: (W - w) / 2 + e.x * W, y: (H - h) / 2 + e.y * H }
}

/** Quadro "girado" de uma fonte (largura × altura depois de girar em quartos de volta). */
export function quadroGirado(f, girar) {
  return girar === 90 || girar === 270 ? { w: f.altura, h: f.largura } : { w: f.largura, h: f.altura }
}

/** Tamanho da imagem do clipe depois de girar e recortar (px). */
export function tamanhoDoClipe(c, f) {
  const g = geoDoClipe(c)
  const q = quadroGirado({ largura: f?.largura || 1280, altura: f?.altura || 720 }, g.girar)
  const r = g.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
  return { w: Math.max(2, q.w * r.w), h: Math.max(2, q.h * r.h) }
}

/* ─── Transições entre clipes ───────────────────────────────────────────── */

/** Duração real da transição do clipe i para o i+1 (no máximo metade de cada clipe). */
export function duracaoTransicao(p, i) {
  const c = p.clipes[i]
  const n = p.clipes[i + 1]
  if (!c?.transicao?.tipo || !n) return 0
  return Math.max(0, Math.min(c.transicao.dur ?? 0.8, duracaoClipe(c) / 2, duracaoClipe(n) / 2))
}

/** Onde cada clipe começa na linha do tempo (com transição, o próximo começa antes do fim do anterior). */
export function iniciosNaLinha(p) {
  const r = []
  let t = 0
  p.clipes.forEach((c, i) => {
    r.push(t)
    t += duracaoClipe(c) - duracaoTransicao(p, i)
  })
  return r
}

/** Fim da trilha principal. */
export const duracaoPrincipal = (p) => {
  if (!p.clipes.length) return 0
  const inicios = iniciosNaLinha(p)
  return inicios[inicios.length - 1] + duracaoClipe(p.clipes[p.clipes.length - 1])
}

/** Duração do vídeo: a trilha principal, ou mais, se alguma camada passar do fim dela. */
export const duracaoTotal = (p) => {
  let T = duracaoPrincipal(p)
  for (const c of p.camadas ?? []) {
    if (c.tipo === 'audio' && c.repetir) continue // trilha em loop acompanha o vídeo, não o estica
    if (c.fim > T) T = c.fim
  }
  return T
}

/**
 * Estado das transições no instante t: o clipe principal (o que sai, durante
 * uma transição), o que entra (ou -1) e o progresso (0 → 1).
 */
export function transicaoNoTempo(p, t) {
  const inicios = iniciosNaLinha(p)
  const loc = localizar(p, t)
  const i = loc.indice
  if (i > 0) {
    const d = duracaoTransicao(p, i - 1)
    if (d > 0 && t < inicios[i] + d) return { principal: i - 1, entrando: i, q: limitar01((t - inicios[i]) / d), transicao: p.clipes[i - 1].transicao, dur: d }
  }
  return { principal: i, entrando: -1, q: 0, transicao: null, dur: 0 }
}

/** Tempo da linha → { indice do clipe, tempo dentro do arquivo do clipe, início do clipe, s (segundos de clipe) }. */
export function localizar(p, t) {
  const inicios = iniciosNaLinha(p)
  for (let i = p.clipes.length - 1; i >= 0; i -= 1) {
    if (t >= inicios[i] - 1e-6) {
      const c = p.clipes[i]
      const s = limitar(t - inicios[i], 0, duracaoClipe(c))
      return { indice: i, local: tempoNoArquivo(c, s), inicio: inicios[i], s, fora: t > inicios[i] + duracaoClipe(c) + 1e-6 }
    }
  }
  return { indice: 0, local: p.clipes[0]?.inicio ?? 0, inicio: 0, s: 0, fora: !p.clipes.length }
}

/* ─── Formato de tela e tamanho final ───────────────────────────────────── */

/** Formatos de tela (proporção do vídeo final). */
export const PROPORCOES = [
  { id: null, rotulo: m('Original'), dica: m('A do 1º clipe') },
  { id: '16:9', rotulo: '16:9', dica: m('YouTube') },
  { id: '9:16', rotulo: '9:16', dica: m('Reels, TikTok, Shorts') },
  { id: '1:1', rotulo: '1:1', dica: m('Quadrado') },
  { id: '4:5', rotulo: '4:5', dica: m('Feed do Instagram') },
  { id: '4:3', rotulo: '4:3', dica: m('Clássico') },
  { id: '21:9', rotulo: '21:9', dica: m('Cinema') },
]
/** Fundo desfocado: largura do quadro minúsculo e o desfoque nele (prévia e exportação usam os mesmos). */
export const LARGURA_FUNDO = 48
export const SIGMA_FUNDO = 1.4
export const razao = (id) => {
  const [a, b] = String(id).split(':').map(Number)
  return a > 0 && b > 0 ? a / b : null
}

/** Resoluções de saída: o lado menor (ou "manter" / personalizada). */
export const RESOLUCOES = [
  { id: 0, rotulo: m('Original') },
  { id: 480, rotulo: '480p' },
  { id: 720, rotulo: '720p' },
  { id: 1080, rotulo: '1080p' },
  { id: 1440, rotulo: '1440p' },
  { id: 2160, rotulo: '4K' },
  { id: 'personalizada', rotulo: m('Personalizada') },
]
export const LADO_MAX = 4096

const par = (n) => Math.max(2, Math.round(n / 2) * 2)

/** Tamanho "natural" do projeto: a imagem do 1º clipe (ou o formato de tela escolhido, com o mesmo lado menor). */
export function quadroBase(p, fontes) {
  const c0 = p.clipes[0]
  const base = c0 ? fontes[c0.fonte] : null
  let w = 1280
  let h = 720
  if (base?.largura) ({ w, h } = tamanhoDoClipe(c0, base))
  const k = p.proporcao ? razao(p.proporcao) : null
  if (k) {
    const menor = Math.min(w, h)
    ;[w, h] = k >= 1 ? [menor * k, menor] : [menor, menor / k]
  }
  return { w, h }
}

/** Tamanho final (pares) com a resolução escolhida. `extra`: escolhas da janela de exportação. */
export function tamanhoFinal(p, fontes, extra = {}) {
  const q = { ...p, ...extra }
  let { w, h } = quadroBase(q, fontes)
  if (q.resolucao === 'personalizada' && q.largura > 0 && q.altura > 0) return { w: par(Math.min(LADO_MAX, q.largura)), h: par(Math.min(LADO_MAX, q.altura)) }
  const alvo = Number(q.resolucao) || 0
  if (alvo) {
    const k = alvo / Math.min(w, h)
    w *= k
    h *= k
  }
  // Nunca passa do maior lado que os codificadores aceitam
  const kMax = Math.min(1, LADO_MAX / Math.max(w, h))
  return { w: par(w * kMax), h: par(h * kMax) }
}

/* ─── Trilhas ───────────────────────────────────────────────────────────── */

/**
 * Papéis das trilhas, na ordem em que se empilham (de cima para baixo). Um
 * projeto novo não tem trilha nenhuma além da principal: cada uma nasce
 * quando algo é colocado nela e some quando fica vazia.
 */
export const PAPEIS = {
  texto: { tipo: 'visual', nome: m('Texto'), icone: 'tipo' },
  grafico: { tipo: 'visual', nome: m('Elementos'), icone: 'imagem' },
  sobreposicao: { tipo: 'visual', nome: m('Vídeo por cima'), icone: 'filme' },
  musica: { tipo: 'audio', nome: m('Música'), icone: 'musica' },
  efeitos: { tipo: 'audio', nome: m('Efeitos sonoros'), icone: 'onda' },
  narracao: { tipo: 'audio', nome: m('Narração'), icone: 'microfone' },
}
const ORDEM_PAPEIS = Object.keys(PAPEIS)

/** Tira as trilhas que ficaram sem nenhum item (devolve o mesmo projeto se nada mudou). */
export function limparTrilhas(p) {
  if (!p?.trilhas?.length) return p
  const usadas = new Set(p.camadas.map((c) => c.trilha))
  const trilhas = p.trilhas.filter((t) => usadas.has(t.id))
  return trilhas.length === p.trilhas.length ? p : { ...p, trilhas }
}

/** Nome de uma trilha nova do papel: "Texto", "Texto 2"… (o primeiro número livre). */
function nomeDaTrilha(trilhas, papel) {
  const base = PAPEIS[papel] ? t(PAPEIS[papel].nome) : t('Trilha')
  const nomes = new Set(trilhas.map((tr) => tr.nome))
  if (!nomes.has(base)) return base
  let n = 2
  while (nomes.has(`${base} ${n}`)) n += 1
  return `${base} ${n}`
}

/**
 * Trilha nova do papel numa lista (sem itens ainda). `onde`: 'acima' (em cima
 * de todas as do tipo), 'abaixo' (embaixo de todas) ou, sem `onde`, junto das
 * do mesmo papel (as visuais novas por cima: cobrem as antigas).
 */
export function inserirTrilha(trilhas, papel, novoId, onde = null) {
  const tipo = PAPEIS[papel]?.tipo ?? 'visual'
  const nova = { id: novoId('t'), tipo, papel, nome: nomeDaTrilha(trilhas, papel) }
  const lista = [...trilhas]
  const doTipo = lista.filter((t) => t.tipo === tipo)
  let pos
  if (onde === 'acima') pos = doTipo.length ? lista.indexOf(doTipo[0]) : tipo === 'visual' ? 0 : lista.length
  else if (onde === 'abaixo') pos = doTipo.length ? lista.indexOf(doTipo[doTipo.length - 1]) + 1 : tipo === 'visual' ? lista.filter((t) => t.tipo === 'visual').length : lista.length
  else {
    const doPapel = lista.filter((t) => t.papel === papel)
    if (doPapel.length) pos = tipo === 'visual' ? lista.indexOf(doPapel[0]) : lista.indexOf(doPapel[doPapel.length - 1]) + 1
    else {
      // Sem nenhuma do papel: antes da primeira trilha de um papel que vem depois na ordem.
      const rank = ORDEM_PAPEIS.indexOf(papel)
      const depois = lista.find((t) => ORDEM_PAPEIS.indexOf(t.papel) > rank && t.tipo === tipo)
      pos = depois ? lista.indexOf(depois) : tipo === 'visual' ? lista.filter((t) => t.tipo === 'visual').length : lista.length
    }
  }
  lista.splice(pos, 0, nova)
  return { trilha: nova.id, trilhas: lista }
}

/** Trilhas da versão anterior (projetos antigos são convertidos com elas e as vazias somem). */
const trilhasPadrao = () => [
  { id: 't-texto', tipo: 'visual', papel: 'texto', nome: t(PAPEIS.texto.nome) },
  { id: 't-grafico', tipo: 'visual', papel: 'grafico', nome: t(PAPEIS.grafico.nome) },
  { id: 't-sobreposicao', tipo: 'visual', papel: 'sobreposicao', nome: t(PAPEIS.sobreposicao.nome) },
  { id: 't-musica', tipo: 'audio', papel: 'musica', nome: t(PAPEIS.musica.nome) },
  { id: 't-efeitos', tipo: 'audio', papel: 'efeitos', nome: t(PAPEIS.efeitos.nome) },
  { id: 't-narracao', tipo: 'audio', papel: 'narracao', nome: t(PAPEIS.narracao.nome) },
]
/** O papel natural de cada tipo de item. */
export const papelDoTipo = (tipo) => ({ video: 'sobreposicao', imagem: 'grafico', forma: 'grafico', texto: 'texto', desfoque: 'texto', audio: 'musica' })[tipo] ?? 'grafico'

/** Os itens de uma trilha (na ordem do tempo). */
export const itensDaTrilha = (p, id) => p.camadas.filter((c) => c.trilha === id).sort((a, b) => a.inicio - b.inicio)

/** O trecho [inicio, fim] cabe na trilha sem cobrir outro item (fora `ignorar`)? */
export function cabeNaTrilha(p, trilha, inicio, fim, ignorar = null) {
  return !p.camadas.some((c) => c.trilha === trilha && c.id !== ignorar && c.inicio < fim - 1e-3 && c.fim > inicio + 1e-3)
}

/**
 * Trilha para um item novo: a primeira do papel onde ele cabe; se nenhuma
 * couber, uma nova (logo acima/abaixo das do mesmo papel). Devolve
 * { trilha, trilhas } — `trilhas` é a lista nova, se precisou criar.
 */
export function trilhaPara(p, papel, inicio, fim, novoId) {
  const doPapel = p.trilhas.filter((t) => t.papel === papel)
  // Só serve trilha que já tem item (uma vazia some sozinha) e não está travada.
  const livre = doPapel.find((t) => !t.bloqueada && p.camadas.some((c) => c.trilha === t.id) && cabeNaTrilha(p, t.id, inicio, fim))
  if (livre) return { trilha: livre.id, trilhas: p.trilhas }
  return inserirTrilha(p.trilhas, papel, novoId)
}

/* ─── Animações de entrada e saída das camadas ──────────────────────────── */

export const ANIMACOES = [
  { id: 'fade', rotulo: m('Aparecer (fade)') },
  { id: 'baixo', rotulo: m('Deslizar de baixo') },
  { id: 'cima', rotulo: m('Deslizar de cima') },
  { id: 'esquerda', rotulo: m('Deslizar da esquerda') },
  { id: 'direita', rotulo: m('Deslizar da direita') },
  { id: 'zoom', rotulo: m('Zoom') },
  { id: 'pulo', rotulo: m('Pulo (pop)') },
  { id: 'girar', rotulo: m('Girar') },
  { id: 'desfocar', rotulo: m('Foco (desfoque)') },
  { id: 'digitar', rotulo: m('Máquina de escrever'), soTexto: true },
  { id: 'letras', rotulo: m('Letra por letra (fade)'), soTexto: true },
]
const DESLIZE = 0.18 // fração do quadro que a camada percorre
const VETOR = { baixo: [0, 1], cima: [0, -1], esquerda: [-1, 0], direita: [1, 0] }
/** "Pulo": passa um pouco do tamanho e volta (curva com sobra). */
const comSobra = (p) => {
  const c1 = 1.70158 * 1.4
  const c3 = c1 + 1
  return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2
}

/**
 * Animação da camada no instante t: deslocamento (px num quadro W×H), escala,
 * giro (graus), desfoque (fração do lado maior), opacidade e quanto do texto
 * já apareceu (0–1, para a máquina de escrever). A entrada desacelera e a saída acelera.
 */
export function animacaoNoTempo(cam, t, W, H) {
  let dx = 0
  let dy = 0
  let s = 1
  let a = 1
  let giro = 0
  let blur = 0
  let texto = 1
  let letras = 1
  const aplicar = (an, p) => {
    const r = (1 - p) ** 3
    const [vx, vy] = VETOR[an.tipo] ?? [0, 0]
    dx += vx * DESLIZE * W * r
    dy += vy * DESLIZE * H * r
    if (an.tipo === 'zoom') s *= 1 - 0.5 * r
    if (an.tipo === 'pulo') s *= Math.max(0.01, comSobra(p))
    if (an.tipo === 'girar') {
      giro += -90 * r
      s *= 1 - 0.4 * r
    }
    if (an.tipo === 'desfocar') blur += 0.02 * r
    if (an.tipo === 'digitar') texto = Math.min(texto, p)
    if (an.tipo === 'letras') letras = Math.min(letras, p)
    else if (an.tipo !== 'digitar') a *= an.tipo === 'pulo' ? limitar01(p * 3) : p
  }
  const e = cam.animEntrada
  if (e?.tipo && e.dur > 0) aplicar(e, limitar01((t - cam.inicio) / e.dur))
  const o = cam.animSaida
  if (o?.tipo && o.dur > 0) aplicar(o, limitar01((cam.fim - t) / o.dur))
  // Fades simples da camada
  const fi = cam.fadeIn ? limitar01((t - cam.inicio) / cam.fadeIn) : 1
  const fo = cam.fadeOut ? limitar01((cam.fim - t) / cam.fadeOut) : 1
  a *= Math.min(fi, fo)
  return { dx, dy, s, a, giro, blur, texto, letras }
}

/* ─── Camadas ───────────────────────────────────────────────────────────── */

/** Opções de uma camada que nem toda camada tem (as antigas, por exemplo). */
export const PADRAO_CAMADA = { girar: 0, espelharH: false, espelharV: false, ajuste: { brilho: 0, contraste: 1, saturacao: 1 }, opacidade: 1, fadeIn: 0, fadeOut: 0, recorte: null, semFundo: null, tolerancia: 0.15 }

/** Quebra o texto em linhas que cabem em `largura` (respeitando as quebras do usuário). */
function quebrar(ctx, texto, largura) {
  const linhas = []
  for (const paragrafo of String(texto).split('\n')) {
    let atual = ''
    for (const palavra of paragrafo.split(/\s+/)) {
      const teste = atual ? `${atual} ${palavra}` : palavra
      if (ctx.measureText(teste).width <= largura || !atual) atual = teste
      else {
        linhas.push(atual)
        atual = palavra
      }
    }
    linhas.push(atual)
  }
  return linhas
}

/** Fontes do texto (as duas primeiras vêm com o site; as outras são do sistema). */
export const FONTES = [
  { id: 'inter', rotulo: 'Inter', css: "'Inter Variable', Inter, sans-serif" },
  { id: 'jakarta', rotulo: 'Plus Jakarta Sans', css: "'Plus Jakarta Sans Variable', sans-serif" },
  { id: 'arial', rotulo: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  { id: 'verdana', rotulo: 'Verdana', css: 'Verdana, Geneva, sans-serif' },
  { id: 'trebuchet', rotulo: 'Trebuchet MS', css: "'Trebuchet MS', sans-serif" },
  { id: 'georgia', rotulo: 'Georgia', css: 'Georgia, serif' },
  { id: 'times', rotulo: 'Times New Roman', css: "'Times New Roman', Times, serif" },
  { id: 'courier', rotulo: 'Courier New', css: "'Courier New', Courier, monospace" },
  { id: 'impact', rotulo: 'Impact', css: "Impact, 'Arial Black', sans-serif" },
  { id: 'comic', rotulo: 'Comic Sans MS', css: "'Comic Sans MS', 'Comic Neue', cursive" },
]
export const PADRAO_TEXTO = { fonte: 'inter', italico: false, maiusculas: false, espacamento: 0, contorno: null, corContorno: '#000000', espessuraContorno: 0.12, sombra: false }
export const PADRAO_BLUR = { intensidade: 0.5, forma: 'retangulo', estilo: 'desfoque' }
export const PADRAO_AUDIO = { volume: 1, mudo: false, ruido: 'nao', voz: false, normalizar: 'nao', fadeIn: 0, fadeOut: 0, graves: 0, medios: 0, agudos: 0 }
/** Tratamento do som de um clipe ou item de áudio. */
export const PADRAO_SOM = { ruido: 'nao', voz: false, graves: 0, medios: 0, agudos: 0, eco: 0, normalizar: false }

/** Estilo de texto compartilhado pela prévia (CSS) e pela exportação (canvas). */
export const estiloTexto = (bruto, alturaQuadro) => {
  const c = { ...PADRAO_TEXTO, ...bruto }
  const tamanho = c.tamanho * alturaQuadro
  const contorno = c.contorno ?? !c.fundo
  return {
    tamanho,
    padding: tamanho * (c.respiro ?? 0.3), // folga em volta (fração do tamanho da letra)
    linha: tamanho * (c.entrelinha ?? 1.2),
    peso: c.peso ?? (c.negrito ? 700 : 500),
    estilo: c.italico ? 'italic' : 'normal',
    familia: (FONTES.find((x) => x.id === c.fonte) ?? FONTES[0]).css,
    espacamento: c.espacamento * tamanho,
    contorno: contorno ? Math.max(1, c.espessuraContorno * tamanho) : 0,
    corContorno: c.corContorno,
    sombra: c.sombra,
    texto: c.maiusculas ? String(c.texto ?? '').toUpperCase() : String(c.texto ?? ''),
  }
}

/** Medidas da camada de texto no quadro (sem esperar fontes): linhas quebradas, largura e altura em px. */
export function medirTexto(c, quadro) {
  const e = estiloTexto(c, quadro.h)
  const fonte = `${e.estilo} ${e.peso} ${e.tamanho}px ${e.familia}`
  const largura = Math.max(8, Math.round(c.w * quadro.w))
  const medidor = new OffscreenCanvas(1, 1).getContext('2d')
  medidor.font = fonte
  if ('letterSpacing' in medidor) medidor.letterSpacing = `${e.espacamento}px`
  const linhas = quebrar(medidor, e.texto || ' ', largura - e.padding * 2)
  const altura = Math.max(8, Math.round(linhas.length * e.linha + e.padding * 2))
  return { e, fonte, largura, altura, linhas }
}

/** Desenha a camada de texto num PNG do tamanho que ela ocupa no quadro final. */
export async function textoParaPng(c, quadro) {
  const { cv, largura, altura } = await textoParaCanvas(c, quadro)
  return { blob: await cv.convertToBlob({ type: 'image/png' }), largura, altura }
}

/**
 * Desenha a camada de texto num canvas do tamanho que ela ocupa no quadro final.
 * `parte` (0–1, opcional): quanto do texto aparece (máquina de escrever) — a caixa
 * continua do tamanho do texto inteiro, para nada pular de lugar.
 * `letras` (0–1, opcional): as letras vão aparecendo em fade, uma depois da outra.
 */
export async function textoParaCanvas(c, quadro, parte = 1, letras = 1) {
  const e0 = estiloTexto(c, quadro.h)
  await document.fonts?.load(`${e0.estilo} ${e0.peso} ${e0.tamanho}px ${e0.familia}`).catch(() => {})
  return textoParaCanvasPronto(c, quadro, parte, letras)
}

/** O mesmo, sem esperar a fonte carregar (para desenhar quadro a quadro). */
export function textoParaCanvasPronto(c, quadro, parte = 1, letras = 1) {
  const { e, fonte, largura, altura, linhas } = medirTexto(c, quadro)
  const cv = new OffscreenCanvas(largura, altura)
  const ctx = cv.getContext('2d')
  if (c.fundo) {
    ctx.fillStyle = c.corFundo
    ctx.globalAlpha = c.opacidadeFundo
    const raio = Math.min(e.tamanho * 0.35, altura / 2)
    ctx.beginPath()
    ctx.roundRect(0, 0, largura, altura, raio)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.font = fonte
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${e.espacamento}px`
  ctx.fillStyle = c.cor
  ctx.textBaseline = 'middle'
  ctx.textAlign = c.alinhar === 'esquerda' ? 'left' : c.alinhar === 'direita' ? 'right' : 'center'
  const xTexto = c.alinhar === 'esquerda' ? e.padding : c.alinhar === 'direita' ? largura - e.padding : largura / 2
  if (e.sombra) {
    const s = typeof c.sombra === 'object' && c.sombra ? c.sombra : null
    ctx.shadowColor = s ? hexRgba(s.cor ?? '#000000', s.opacidade ?? 0.6) : 'rgba(0,0,0,0.6)'
    ctx.shadowBlur = e.tamanho * (s?.desfoque ?? 0.18)
    ctx.shadowOffsetX = e.tamanho * (s?.x ?? 0)
    ctx.shadowOffsetY = e.tamanho * (s?.y ?? 0.06)
  }
  // Máquina de escrever / letra por letra: quantos caracteres (de todas as linhas) já aparecem.
  const totalLetras = linhas.reduce((n, l) => n + [...l].length, 0)
  const visiveis = parte >= 1 ? Infinity : Math.floor(totalLetras * parte)
  const escrever = (fn) => {
    let usados = 0
    linhas.forEach((l, i) => {
      const y = e.padding + e.linha * (i + 0.5)
      const ch = [...l]
      if (letras < 1) {
        // Letra por letra: cada uma entra em fade, com sobreposição (a posição vem da linha inteira).
        const largL = ctx.measureText(l).width
        let x = ctx.textAlign === 'left' ? xTexto : ctx.textAlign === 'right' ? xTexto - largL : xTexto - largL / 2
        const alinhar = ctx.textAlign
        ctx.textAlign = 'left'
        for (const letra of ch) {
          const k = usados / Math.max(1, totalLetras)
          const alfa = limitar01((letras * 1.6 - k) / 0.25)
          ctx.globalAlpha = alfa
          if (alfa > 0) fn(letra, x, y)
          x += ctx.measureText(letra).width + e.espacamento
          usados += 1
        }
        ctx.textAlign = alinhar
        ctx.globalAlpha = 1
        return
      }
      if (usados >= visiveis) return
      const mostrar = usados + ch.length <= visiveis ? l : ch.slice(0, visiveis - usados).join('')
      usados += ch.length
      if (mostrar === l || ctx.textAlign === 'left') fn(mostrar, xTexto, y)
      else {
        // Alinhado ao centro/direita: o pedaço começa onde a linha inteira começaria.
        const largL = ctx.measureText(l).width
        const x0 = ctx.textAlign === 'right' ? xTexto - largL : xTexto - largL / 2
        const alinhar = ctx.textAlign
        ctx.textAlign = 'left'
        fn(mostrar, x0, y)
        ctx.textAlign = alinhar
      }
    })
  }
  if (e.contorno) {
    ctx.lineJoin = 'round'
    ctx.lineWidth = e.contorno
    ctx.strokeStyle = e.corContorno
    escrever((txt, x, y) => ctx.strokeText(txt, x, y))
    ctx.shadowColor = 'transparent'
  }
  escrever((txt, x, y) => ctx.fillText(txt, x, y))
  return { cv, largura, altura }
}

const hexRgba = (hex, a) => {
  const n = parseInt(String(hex).slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/** Estilos prontos de texto (aplicados por cima do texto selecionado ou num novo). */
export const ESTILOS_TEXTO = [
  { id: 'titulo', rotulo: m('Título'), d: { tamanho: 0.11, peso: 800, cor: '#ffffff', fundo: false, contorno: false, sombra: true, fonte: 'jakarta' } },
  { id: 'subtitulo', rotulo: mc('estilo de texto', 'Subtítulo'), d: { tamanho: 0.06, peso: 600, cor: '#ffffff', fundo: false, contorno: false, sombra: true, fonte: 'inter' } },
  { id: 'legenda', rotulo: m('Legenda'), d: { tamanho: 0.055, peso: 600, cor: '#ffffff', fundo: true, corFundo: '#000000', opacidadeFundo: 0.6, contorno: false, sombra: false, fonte: 'inter' } },
  { id: 'contorno', rotulo: m('Contorno'), d: { tamanho: 0.08, peso: 900, cor: '#ffffff', fundo: false, contorno: true, corContorno: '#000000', espessuraContorno: 0.14, sombra: false, fonte: 'impact', maiusculas: true } },
  { id: 'destaque', rotulo: m('Destaque'), d: { tamanho: 0.07, peso: 800, cor: '#111111', fundo: true, corFundo: '#facc15', opacidadeFundo: 1, contorno: false, sombra: false, fonte: 'jakarta' } },
  { id: 'neon', rotulo: m('Neon'), d: { tamanho: 0.08, peso: 700, cor: '#f0abfc', fundo: false, contorno: false, sombra: { cor: '#d946ef', opacidade: 1, desfoque: 0.5, x: 0, y: 0 }, fonte: 'jakarta' } },
  { id: 'cinema', rotulo: m('Cinema'), d: { tamanho: 0.05, peso: 400, cor: '#f5f5f4', fundo: false, contorno: false, sombra: true, fonte: 'georgia', espacamento: 0.25, maiusculas: true } },
  { id: 'maquina', rotulo: m('Máquina'), d: { tamanho: 0.055, peso: 500, cor: '#ffffff', fundo: true, corFundo: '#000000', opacidadeFundo: 0.4, contorno: false, sombra: false, fonte: 'courier' } },
]

/** Uma camada de texto nova. */
export function novoTexto(id, trilha, inicio, fim, d = {}) {
  return { id, trilha, tipo: 'texto', inicio, fim, x: 0.1, y: 0.72, w: 0.8, h: 0.15, texto: t('Seu texto aqui'), tamanho: 0.07, cor: '#ffffff', negrito: true, alinhar: 'centro', fundo: true, corFundo: '#000000', opacidadeFundo: 0.55, opacidade: 1, ...d }
}

/* ─── Saída: qualidade, tamanho estimado, GIF ─────────────────────────────── */

/** Níveis de qualidade: bits por pixel por quadro (dá um tamanho previsível). */
export const QUALIDADES_VIDEO = [
  { id: 'maxima', rotulo: m('Máxima'), bpp: 0.16, dica: m('Quase sem perda. Arquivo grande.') },
  { id: 'alta', rotulo: m('Alta'), bpp: 0.1, dica: m('Recomendada para YouTube e redes sociais.') },
  { id: 'media', rotulo: m('Média'), bpp: 0.065, dica: m('Boa imagem com bem menos espaço.') },
  { id: 'baixa', rotulo: m('Baixa'), bpp: 0.04, dica: m('Para mandar por mensagem.') },
  { id: 'minima', rotulo: m('Mínima'), bpp: 0.025, dica: m('O menor arquivo possível.') },
]
export const PADRAO_GIF = { largura: 480, fps: 15, loop: true }
/** GIF só faz sentido em trechos curtos (fica enorme). */
export const MAX_SEGUNDOS_GIF = 30
const MB = 1024 * 1024

/** Bitrate do áudio (bits/s). */
export const bitrateAudio = (p) => (p.kbpsAudio || (p.formato === 'webm' ? 128 : 160)) * 1000
/** Bitrate do vídeo (bits/s) para a qualidade escolhida (ou para caber no tamanho pedido, ou o valor exato). */
export function bitrateVideo(p, quadro, T) {
  if (p.qualidade === 'alvo') return Math.max(120_000, Math.round(((p.alvoMB || 10) * MB * 8 * 0.96) / Math.max(0.1, T) - bitrateAudio(p)))
  if (p.qualidade === 'bitrate') return Math.max(100_000, Math.round((p.bitrate || 8000) * 1000))
  const q = QUALIDADES_VIDEO.find((x) => x.id === p.qualidade) ?? QUALIDADES_VIDEO[1]
  return Math.round(Math.max(150_000, quadro.w * quadro.h * (p.fps || 30) * q.bpp))
}
/** Tamanho do GIF final (largura limitada à do vídeo). */
export function quadroGif(p, quadro) {
  const g = { ...PADRAO_GIF, ...p.gif }
  const w = Math.min(g.largura, quadro.w)
  return { w: par(w), h: par((w * quadro.h) / quadro.w), fps: g.fps, loop: g.loop }
}
/** Tamanho estimado do arquivo final, em bytes. */
export function estimarBytes(p, fontes, extra = {}) {
  const q = { ...p, ...extra }
  const T = duracaoTotal(q)
  const quadro = tamanhoFinal(q, fontes)
  if (q.formato === 'mp3') return ((q.kbpsAudio || 192) * 1000 * T) / 8
  if (q.formato === 'gif') {
    const g = quadroGif(q, quadro)
    return g.w * g.h * g.fps * T * 0.17
  }
  return ((bitrateVideo(q, quadro, T) + bitrateAudio(q)) * T * 1.02) / 8
}
export const emMB = (bytes) => {
  const v = bytes / MB
  return v >= 100 ? `${Math.round(v)} MB` : v >= 1 ? `${v.toLocaleString(tagIdioma(), { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/* ─── Projeto novo e migração dos antigos ───────────────────────────────── */

export const PADRAO_PROJETO = {
  versao: VERSAO,
  clipes: [],
  camadas: [],
  trilhas: [],
  principal: { oculta: false, bloqueada: false, muda: false },
  proporcao: null,
  corFundo: '#000000',
  fadeIn: 0,
  fadeOut: 0,
  audio: PADRAO_AUDIO,
  nome: '',
  formato: 'mp4',
  resolucao: 0,
  largura: 1920,
  altura: 1080,
  qualidade: 'alta',
  bitrate: 8000,
  alvoMB: 10,
  fps: 30,
  codecVideo: 'auto',
  codecAudio: 'auto',
  kbpsAudio: 0,
  gif: PADRAO_GIF,
}

/** Os filtros prontos antigos do vídeo → ajustes do editor de imagem (mesma escala: 100 = neutro). */
function corAntigaParaAjustes(cor) {
  if (!cor) return null
  const c = { brilho: 0, contraste: 1, saturacao: 1, temperatura: 0, matiz: 0, sepia: 0, vinheta: 0, ...cor }
  const a = {
    brilho: Math.round(100 + c.brilho * 100),
    contraste: Math.round(c.contraste * 100),
    saturacao: Math.round(c.saturacao * 100),
    temperatura: Math.round(c.temperatura * 60),
    matiz: Math.round(c.matiz),
    sepia: Math.round(c.sepia * 100),
    vinheta: Math.round(c.vinheta * 60),
  }
  const neutro = a.brilho === 100 && a.contraste === 100 && a.saturacao === 100 && !a.temperatura && !a.matiz && !a.sepia && !a.vinheta
  return neutro ? null : a
}
const somar = (a, b) => (a && b ? { ...b, ...a, brilho: Math.round((a.brilho * b.brilho) / 100), contraste: Math.round((a.contraste * b.contraste) / 100), saturacao: Math.round((a.saturacao * b.saturacao) / 100) } : a || b)

const MAPA_TRANSICOES = {
  dissolver: { tipo: 'crossfade' },
  preto: { tipo: 'preto' },
  branco: { tipo: 'branco' },
  'deslizar-esq': { tipo: 'deslizar', direcao: 'esquerda' },
  'deslizar-dir': { tipo: 'deslizar', direcao: 'direita' },
  'limpar-esq': { tipo: 'wipe', direcao: 'esquerda' },
  'limpar-dir': { tipo: 'wipe', direcao: 'direita' },
  circulo: { tipo: 'circulo' },
}

/**
 * Projeto da versão 1 (ou incompleto) → versão 2. As fontes que não abriram
 * mais (`existe(id)` falso) ficam de fora. Nada se perde do que funcionava:
 * cor/filtro, giro/espelho/recorte (que eram do vídeo todo) vão para cada clipe;
 * a trilha de música vira um item na trilha Música; o "sem fundo" das camadas
 * vira chroma key.
 */
export function migrar(bruto, fontes = null) {
  const existe = (id) => !fontes || Boolean(fontes[id])
  const v1 = !bruto?.versao || bruto.versao < 2
  const p = { ...PADRAO_PROJETO, ...bruto, versao: VERSAO }
  p.trilhas = Array.isArray(bruto?.trilhas) ? bruto.trilhas : []
  p.principal = { ...PADRAO_PROJETO.principal, ...bruto?.principal }
  p.audio = { ...PADRAO_AUDIO, ...bruto?.audio }
  if (!v1) {
    p.clipes = (bruto.clipes ?? []).filter((c) => existe(c.fonte))
    p.camadas = (bruto.camadas ?? []).filter((c) => c.tipo === 'texto' || c.tipo === 'desfoque' || c.tipo === 'forma' || c.tipo === 'ajuste' || existe(c.fonte))
    // Trilhas sem item (as que vinham prontas nas primeiras versões) somem.
    return limparTrilhas(p)
  }
  p.trilhas = trilhasPadrao()
  const corGeral = corAntigaParaAjustes(bruto?.cor)
  const geoGeral = { girar: bruto?.girar ?? 0, angulo: 0, espelharH: Boolean(bruto?.espelhar), espelharV: false, recorte: bruto?.recorte ?? null }
  p.clipes = (bruto?.clipes ?? [])
    .filter((c) => existe(c.fonte))
    .map((c) => {
      const { cor, transicao, ...resto } = c
      const ajustes = somar(corAntigaParaAjustes(cor), corGeral)
      const t = transicao?.tipo ? { ...(MAPA_TRANSICOES[transicao.tipo] ?? { tipo: 'crossfade' }), dur: transicao.dur ?? 0.8, intensidade: 1 } : null
      return { manterTom: true, ...resto, transicao: t, geo: { ...geoGeral, ...c.geo }, ...(ajustes ? { ajustes, filtro: { id: 'personalizado', k: 1 }, personalizado: ajustes } : {}) }
    })
  p.camadas = (bruto?.camadas ?? [])
    .filter((c) => c.tipo === 'texto' || c.tipo === 'desfoque' || existe(c.fonte))
    .map((c) => {
      const trilha = { video: 't-sobreposicao', imagem: 't-grafico', texto: 't-texto', desfoque: 't-texto' }[c.tipo] ?? 't-grafico'
      const n = { ...c, trilha }
      if (c.semFundo) n.chave = { ativa: true, cor: c.semFundo === 'preto' ? '#000000' : c.semFundo === 'cor' ? (c.corChave ?? '#00ff00') : '#ffffff', tolerancia: c.tolerancia ?? 0.15, suavidade: c.suavidade ?? 0.08, derramamento: 0 }
      if (c.ajuste && (c.ajuste.brilho || c.ajuste.contraste !== 1 || c.ajuste.saturacao !== 1)) {
        const a = corAntigaParaAjustes(c.ajuste)
        if (a) Object.assign(n, { ajustes: a, filtro: { id: 'personalizado', k: 1 }, personalizado: a })
      }
      if (c.tipo === 'desfoque') n.estilo = c.estilo === 'mosaico' ? 'pixel' : 'desfoque'
      delete n.semFundo
      delete n.ajuste
      return n
    })
  // Camadas que se sobrepõem na mesma trilha: cada uma vai para a sua.
  const trilhas = [...p.trilhas]
  let extra = 0
  const ocupadas = new Map()
  for (const c of p.camadas) {
    const lista = ocupadas.get(c.trilha) ?? []
    if (lista.some((o) => o.inicio < c.fim - 1e-3 && o.fim > c.inicio + 1e-3)) {
      const base = trilhas.find((t) => t.id === c.trilha)
      const livre = trilhas.find((t) => t.papel === base.papel && t.id !== c.trilha && !(ocupadas.get(t.id) ?? []).some((o) => o.inicio < c.fim - 1e-3 && o.fim > c.inicio + 1e-3))
      if (livre) c.trilha = livre.id
      else {
        extra += 1
        const nova = { id: `t-m${extra}`, tipo: 'visual', papel: base.papel, nome: `${t(PAPEIS[base.papel].nome)} ${extra + 1}` }
        // As camadas antigas de cima ficam nas trilhas de cima
        trilhas.splice(0, 0, nova)
        c.trilha = nova.id
      }
    }
    ocupadas.set(c.trilha, [...(ocupadas.get(c.trilha) ?? []), c])
  }
  p.trilhas = trilhas
  // Música antiga → item na trilha Música; o "volume do original" vai para o som geral.
  const mu = bruto?.musica
  if (mu && existe(mu.fonte)) {
    // Mesmo trecho que a versão 1 tocava: até o fim do vídeo (loop) ou do arquivo.
    const T = duracaoPrincipal(p)
    const inicio = Math.min(Math.max(0, mu.inicio ?? 0), Math.max(0, T - 0.1))
    const corte = Math.max(0, mu.corte ?? 0)
    const dm = fontes?.[mu.fonte]?.duracao ?? Infinity
    const max = mu.repetir ? T - inicio : Math.min(dm - corte, T - inicio)
    const len = Math.max(0.1, Math.min(mu.duracao ?? Infinity, Number.isFinite(max) ? max : 60))
    p.camadas.push({ id: 'k-musica', trilha: 't-musica', tipo: 'audio', fonte: mu.fonte, inicio, fim: inicio + len, corte, repetir: Boolean(mu.repetir), volume: mu.volume ?? 0.5, fadeIn: mu.fadeIn ?? 0, fadeOut: mu.fadeOut ?? 0, ducking: Boolean(mu.ducking), velocidade: 1, manterTom: true })
    if (mu.volumeOriginal != null && mu.volumeOriginal !== 1) p.audio = { ...p.audio, volume: (p.audio.volume ?? 1) * mu.volumeOriginal }
  }
  delete p.musica
  delete p.cor
  delete p.girar
  delete p.espelhar
  delete p.recorte
  return limparTrilhas(p)
}
