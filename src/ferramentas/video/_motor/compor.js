/**
 * Compositor: desenha UM quadro do projeto num canvas. A prévia (na tela, em
 * tamanho reduzido) e a exportação (no tamanho final, quadro a quadro) chamam
 * esta mesma função — o que se vê é o que sai.
 *
 * Os quadros de vídeo vêm de quem chama (`obter(chave)`), já prontos: na
 * prévia, os <video> sincronizados; na exportação, os quadros decodificados
 * pelo WebCodecs. Tudo aqui é síncrono.
 *
 * Ordem de cada clipe: fonte → girar/espelhar → recortar → chroma key (e o
 * fundo novo) → ajustes/filtro → efeitos → enquadramento na tela → fades.
 * Depois as transições, as camadas (de baixo para cima) e os fades do vídeo.
 */
import { NEUTRO, ehNeutro, renderizarAjustes } from '../../../motores/imagem/ajustes'
import { rgbDaChave, tirarCor } from '../../../motores/imagem/fundo'
import { desenharCensura } from '../../imagem/_editor/censura'
import { desenharForma } from '../../imagem/_editor/formas'
import { LARGURA_FUNDO, PADRAO_ENQUADRO, SIGMA_FUNDO, animacaoNoTempo, caixaDoClipe, duracaoClipe, duracaoPrincipal, enquadroDoClipe, geoDoClipe, iniciosNaLinha, tamanhoDoClipe, tempoNoArquivo, textoParaCanvasPronto, transicaoNoTempo } from '../_projeto'
import { animaComTempo, aplicarEfeitosVideo, desfocar, efeitosDe } from './efeitos'
import { desenharTransicao } from './transicoes'

const limitar01 = (x) => Math.min(1, Math.max(0, x))
const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))

/* ─── Telas reaproveitadas (sem criar canvas a cada quadro) ─────────────── */

const telas = new Map()
function tela(nome, w, h) {
  const W = Math.max(1, Math.round(w))
  const H = Math.max(1, Math.round(h))
  let c = telas.get(nome)
  if (!c) {
    if (telas.size > 64) telas.clear()
    c = new OffscreenCanvas(W, H)
    telas.set(nome, c)
  }
  if (c.width !== W || c.height !== H) {
    c.width = W
    c.height = H
  }
  const ctx = c.getContext('2d', { willReadFrequently: false })
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.filter = 'none'
  ctx.clearRect(0, 0, W, H)
  return c
}

/** Conteúdos que não mudam a cada quadro (texto, imagem tratada): guardados pela "chave" do que os define. */
const guardados = new Map()
function guardado(chave, fazer) {
  let v = guardados.get(chave)
  if (v) {
    guardados.delete(chave)
    guardados.set(chave, v)
    return v
  }
  v = fazer()
  guardados.set(chave, v)
  if (guardados.size > 90) guardados.delete(guardados.keys().next().value)
  return v
}
/** Esquece o que foi guardado (ex.: as fontes de texto acabaram de carregar). */
export const esquecerGuardados = () => guardados.clear()

/** Largura × altura de uma imagem qualquer (vídeo, quadro, canvas, bitmap). */
export function medidas(img) {
  if (!img) return [0, 0]
  if (img.videoWidth) return [img.videoWidth, img.videoHeight]
  if (img.displayWidth) return [img.displayWidth, img.displayHeight]
  return [img.width || 0, img.height || 0]
}

/* ─── O que precisa de quadro de vídeo em cada instante ────────────────── */

/** Tempo no arquivo de uma camada de vídeo (ou áudio) no instante t da linha. */
export function tempoDaCamada(cam, t, duracaoFonte = Infinity) {
  const vel = cam.velocidade || 1
  const s = Math.max(0, t - cam.inicio)
  const dur = Math.max(0, cam.fim - cam.inicio)
  const corte = cam.corte ?? 0
  const disponivel = Math.max(0.05, (duracaoFonte || Infinity) - corte)
  let a = (cam.reverso ? dur - s : s) * vel
  if (cam.repetir && Number.isFinite(disponivel)) a %= disponivel
  return Math.min(corte + a, (duracaoFonte || Infinity) - 0.001)
}

/** Itens de uma trilha visual ativos no instante t (com a trilha à vista). */
function trilhasVisuais(p) {
  // De baixo (a última da lista) para cima (a primeira).
  return p.trilhas.filter((t) => t.tipo === 'visual' && !t.oculta).reverse()
}
export const ativa = (c, t) => t >= c.inicio - 1e-6 && t < c.fim - 1e-6

/**
 * Quadros de vídeo necessários no instante t: [{ chave, fonte, local }].
 * Chaves: c:<clipe> (trilha principal), f:<clipe> (vídeo de fundo do chroma key),
 * k:<camada>.
 */
export function usosNoTempo(p, fontes, t) {
  const usos = []
  if (!p.principal?.oculta && p.clipes.length && t <= duracaoPrincipal(p) + 1e-6) {
    const tr = transicaoNoTempo(p, t)
    const inicios = iniciosNaLinha(p)
    for (const i of tr.entrando >= 0 ? [tr.principal, tr.entrando] : [tr.principal]) {
      const c = p.clipes[i]
      if (!c) continue
      const s = Math.min(Math.max(0, t - inicios[i]), duracaoClipe(c))
      if (fontes[c.fonte]?.tipo === 'video') usos.push({ chave: `c:${c.id}`, fonte: c.fonte, local: tempoNoArquivo(c, s), item: c })
      const fundo = c.chave?.ativa && c.chave.fundo === 'video' ? fontes[c.chave.fonteFundo] : null
      if (fundo?.tipo === 'video') usos.push({ chave: `f:${c.id}`, fonte: c.chave.fonteFundo, local: s % Math.max(0.1, fundo.duracao || 1), item: c })
    }
  }
  for (const tr of trilhasVisuais(p)) {
    for (const k of p.camadas) {
      if (k.trilha !== tr.id || k.tipo !== 'video' || !ativa(k, t)) continue
      const f = fontes[k.fonte]
      if (f) usos.push({ chave: `k:${k.id}`, fonte: k.fonte, local: tempoDaCamada(k, t, f.duracao), item: k })
    }
  }
  return usos
}

/* ─── Chroma key ────────────────────────────────────────────────────────── */

export const PADRAO_CHAVE = { ativa: false, cor: '#00ff00', tolerancia: 0.3, suavidade: 0.1, derramamento: 0.5, fundo: 'transparente', corFundo: '#101828', fonteFundo: null, desfoque: 0.5 }

/** Tira a cor da chave (alfa) e o "vazamento" dela nas bordas (verde em volta da pessoa). */
function aplicarChave(work, chave) {
  const ctx = work.getContext('2d', { willReadFrequently: true })
  const img = ctx.getImageData(0, 0, work.width, work.height)
  const d = img.data
  const rgb = rgbDaChave('cor', chave.cor)
  tirarCor(d, rgb, chave.tolerancia ?? 0.3, chave.suavidade ?? 0.1)
  const ds = chave.derramamento ?? 0
  if (ds > 0) {
    const ch = rgb.indexOf(Math.max(...rgb))
    const o1 = (ch + 1) % 3
    const o2 = (ch + 2) % 3
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue
      const lim = Math.max(d[i + o1], d[i + o2])
      if (d[i + ch] > lim) d[i + ch] = lim + (d[i + ch] - lim) * (1 - ds)
    }
  }
  ctx.putImageData(img, 0, 0)
}

/** Desenha `img` cobrindo w×h (corta as sobras). */
function cobrir(ctx, img, w, h) {
  const [iw, ih] = medidas(img)
  if (!iw || !ih) return
  const s = Math.max(w / iw, h / ih)
  ctx.drawImage(img, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s)
}

/* ─── Um clipe da trilha principal ──────────────────────────────────────── */

/**
 * A imagem do clipe pronta (girada, recortada, sem fundo, com ajustes e
 * efeitos) numa resolução de trabalho: a do tamanho em que ela vai aparecer
 * (nunca maior que a fonte).
 */
function imagemDoClipe(c, img, fonte, W, H, info) {
  const g = geoDoClipe(c)
  const [iw, ih] = medidas(img)
  if (!iw || !ih) return null
  const deitado = g.girar === 90 || g.girar === 270
  const ow = deitado ? ih : iw
  const oh = deitado ? iw : ih
  const r = info.semRecorte ? { x: 0, y: 0, w: 1, h: 1 } : (g.recorte ?? { x: 0, y: 0, w: 1, h: 1 })
  const cw = ow * r.w
  const chh = oh * r.h
  const { w: rw, h: rh } = tamanhoDoClipe(info.semRecorte ? { ...c, geo: { ...g, recorte: null } } : c, fonte)
  // Editando o recorte: o quadro inteiro, encaixado e reto (as alças ficam todas à vista).
  const e = info.semRecorte ? { ...PADRAO_ENQUADRO, fundo: enquadroDoClipe(c).fundo } : enquadroDoClipe(c)
  const b = caixaDoClipe(e, rw, rh, W, H)
  // Resolução de trabalho: o tamanho na tela (sem passar da fonte nem de 2× o quadro).
  const escala = Math.min(1, b.w / cw, b.h / chh, (2 * Math.max(W, H)) / Math.max(cw, chh))
  const ww = Math.max(1, Math.round(cw * escala))
  const wh = Math.max(1, Math.round(chh * escala))
  const work = tela(`${info.chave}:w`, ww, wh)
  const wctx = work.getContext('2d')
  wctx.imageSmoothingQuality = 'high'
  wctx.save()
  wctx.translate(-r.x * ow * escala, -r.y * oh * escala)
  wctx.translate((ow * escala) / 2, (oh * escala) / 2)
  wctx.scale(g.espelharH ? -1 : 1, g.espelharV ? -1 : 1)
  if (g.girar) wctx.rotate((g.girar * Math.PI) / 180)
  wctx.drawImage(img, (-iw * escala) / 2, (-ih * escala) / 2, iw * escala, ih * escala)
  wctx.restore()
  let pronto = work
  // Chroma key e o fundo novo.
  const ch = c.chave?.ativa ? { ...PADRAO_CHAVE, ...c.chave } : null
  if (ch) {
    const original = ch.fundo === 'desfoque' ? desfocar(work, Math.max(ww, wh) * 0.03 * (ch.desfoque ?? 0.5)) : null
    aplicarChave(work, ch)
    if (ch.fundo !== 'transparente') {
      const comp = tela(`${info.chave}:k`, ww, wh)
      const kctx = comp.getContext('2d')
      if (ch.fundo === 'cor') {
        kctx.fillStyle = ch.corFundo
        kctx.fillRect(0, 0, ww, wh)
      } else if (ch.fundo === 'desfoque') kctx.drawImage(original, 0, 0)
      else if (ch.fundo === 'imagem' || ch.fundo === 'video') {
        const f = ch.fundo === 'video' ? info.obter(`f:${c.id}`) : info.fontes[ch.fonteFundo]?.bitmap
        if (f) cobrir(kctx, f, ww, wh)
      }
      kctx.drawImage(work, 0, 0)
      pronto = comp
    }
  }
  if (c.ajustes && !ehNeutro(c.ajustes)) pronto = renderizarAjustes(pronto, c.ajustes ?? NEUTRO)
  const efeitos = efeitosDe(c)
  if (efeitos.length) pronto = aplicarEfeitosVideo(pronto, efeitos, { t: info.s, quadro: info.quadro, estado: info.estado, chave: info.chave })
  return { img: pronto, b, e, g: info.semRecorte ? { ...g, angulo: 0 } : g }
}

/** Fundo desfocado (a própria imagem, minúscula e borrada, cobrindo a tela). */
function fundoDesfocado(ctx, img, W, H) {
  const bw = LARGURA_FUNDO
  const bh = Math.max(2, Math.round((bw * H) / W))
  const p = tela('fundo:p', bw, bh)
  const pctx = p.getContext('2d')
  cobrir(pctx, img, bw, bh)
  const q = tela('fundo:q', bw, bh)
  const qctx = q.getContext('2d')
  qctx.filter = `blur(${SIGMA_FUNDO}px)`
  qctx.drawImage(p, -2, -2, bw + 4, bh + 4)
  qctx.filter = 'none'
  ctx.save()
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(q, 0, 0, W, H)
  ctx.restore()
}

const hexRgba = (hex, a) => {
  const n = parseInt(String(hex || '#000000').slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/** Sombra, borda e cantos arredondados de uma caixa (clipe em "picture-in-picture" ou camada). */
function comMoldura(ctx, desenhar, { L, A, raio = 0, borda = null, sombra = null }, W, H) {
  const r = raio ? (raio * Math.min(L, A)) / 2 : 0
  if (sombra) {
    ctx.save()
    ctx.shadowColor = hexRgba(sombra.cor ?? '#000000', sombra.opacidade ?? 0.45)
    ctx.shadowBlur = (sombra.desfoque ?? 0.03) * Math.max(W, H)
    ctx.shadowOffsetX = (sombra.x ?? 0) * W
    ctx.shadowOffsetY = (sombra.y ?? 0.02) * H
    if (!r) {
      // Sem cantos: a sombra sai da própria imagem (respeita a transparência).
      desenhar()
      ctx.restore()
      bordaDe(ctx, L, A, r, borda, W, H)
      return
    }
    ctx.beginPath()
    ctx.roundRect(-L / 2, -A / 2, L, A, r)
    ctx.fillStyle = '#000'
    ctx.fill()
    ctx.restore()
  }
  if (r) {
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(-L / 2, -A / 2, L, A, r)
    ctx.clip()
    desenhar()
    ctx.restore()
  } else desenhar()
  bordaDe(ctx, L, A, r, borda, W, H)
}
function bordaDe(ctx, L, A, r, borda, W, H) {
  if (!borda?.espessura) return
  const esp = borda.espessura * Math.max(W, H)
  ctx.save()
  ctx.lineWidth = esp
  ctx.strokeStyle = borda.cor ?? '#ffffff'
  ctx.beginPath()
  ctx.roundRect(-L / 2 + esp / 2, -A / 2 + esp / 2, L - esp, A - esp, Math.max(0, r - esp / 2))
  ctx.stroke()
  ctx.restore()
}

/** Desenha o clipe i inteiro (fundo do enquadramento, imagem, fades) em ctx (W×H). */
function desenharClipe(ctx, p, i, t, W, H, info) {
  const c = p.clipes[i]
  const fonte = info.fontes[c.fonte]
  if (!fonte) return
  const inicio = iniciosNaLinha(p)[i]
  const s = Math.min(Math.max(0, t - inicio), duracaoClipe(c))
  const img = fonte.tipo === 'imagem' ? fonte.bitmap : info.obter(`c:${c.id}`)
  if (!img) return
  const chave = `c:${c.id}`
  const r = imagemDoClipe(c, img, fonte, W, H, { ...info, s, chave })
  if (!r) return
  const { b, e, g } = r
  ctx.save()
  if (e.fundo === 'desfocado') fundoDesfocado(ctx, r.img, W, H)
  else {
    ctx.fillStyle = e.fundo === 'cor' ? e.cor : p.corFundo || '#000000'
    ctx.fillRect(0, 0, W, H)
  }
  ctx.globalAlpha = c.opacidade ?? 1
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2)
  if (g.angulo) ctx.rotate((g.angulo * Math.PI) / 180)
  ctx.imageSmoothingQuality = 'high'
  comMoldura(ctx, () => ctx.drawImage(r.img, -b.w / 2, -b.h / 2, b.w, b.h), { L: b.w, A: b.h, raio: c.raio, borda: c.borda, sombra: c.sombra }, W, H)
  ctx.restore()
  // Fade do clipe (pelo preto)
  const d = duracaoClipe(c)
  const fi = c.fadeIn ? limitar01(s / c.fadeIn) : 1
  const fo = c.fadeOut ? limitar01((d - s) / c.fadeOut) : 1
  const f = Math.min(fi, fo)
  if (f < 1) {
    ctx.fillStyle = `rgba(0,0,0,${1 - f})`
    ctx.fillRect(0, 0, W, H)
  }
}

/* ─── Camadas ───────────────────────────────────────────────────────────── */

const CAMPOS_TEXTO = ['texto', 'tamanho', 'cor', 'negrito', 'peso', 'italico', 'fonte', 'alinhar', 'espacamento', 'entrelinha', 'contorno', 'corContorno', 'espessuraContorno', 'sombra', 'fundo', 'corFundo', 'opacidadeFundo', 'respiro', 'maiusculas', 'w']

function conteudoTexto(c, W, H, parte, letras) {
  const chave = `t|${W}x${H}|${Math.round(parte * 400)}|${Math.round(letras * 100)}|${JSON.stringify(CAMPOS_TEXTO.map((k) => c[k]))}`
  return guardado(chave, () => {
    const { cv, largura, altura } = textoParaCanvasPronto(c, { w: W, h: H }, parte, letras)
    return { cv, L: largura, A: altura }
  })
}

/** Imagem/vídeo da camada no tamanho dela: recorte, chroma key, ajustes e efeitos. */
function conteudoMidia(c, img, W, H, info, guardar) {
  const L = Math.max(1, c.w * W)
  const A = Math.max(1, c.h * H)
  const fazer = () => {
    const [iw, ih] = medidas(img)
    if (!iw || !ih) return null
    const r = c.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
    const cv = novo(L, A)
    const ctx = cv.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, r.x * iw, r.y * ih, r.w * iw, r.h * ih, 0, 0, cv.width, cv.height)
    let pronto = cv
    if (c.chave?.ativa) {
      aplicarChave(cv, { ...PADRAO_CHAVE, ...c.chave })
    }
    if (c.ajustes && !ehNeutro(c.ajustes)) pronto = renderizarAjustes(pronto, c.ajustes)
    const efeitos = efeitosDe(c)
    if (efeitos.length) pronto = aplicarEfeitosVideo(pronto, efeitos, { t: info.t - c.inicio, quadro: info.quadro, estado: info.estado, chave: `k:${c.id}` })
    return { cv: pronto, L, A }
  }
  if (!guardar) return fazer()
  const chave = `m|${c.fonte}|${Math.round(L)}x${Math.round(A)}|${JSON.stringify([c.recorte, c.chave, c.ajustes, c.efeitos])}`
  return guardado(chave, fazer)
}

function desenharCamada(ctx, c, t, W, H, info) {
  const anim = animacaoNoTempo(c, t, W, H)
  const alfa = (c.opacidade ?? 1) * anim.a
  if (alfa <= 0.002) return
  if (c.tipo === 'ajuste') {
    // Camada de ajuste: filtro/ajustes e efeitos no que já está na tela, só neste trecho.
    let img = ctx.canvas
    const copia = tela('ajuste:base', W, H)
    copia.getContext('2d').drawImage(img, 0, 0)
    img = copia
    if (c.ajustes && !ehNeutro(c.ajustes)) img = renderizarAjustes(img, c.ajustes)
    const ef = efeitosDe(c)
    if (ef.length) img = aplicarEfeitosVideo(img, ef, { t: t - c.inicio, quadro: info.quadro, estado: info.estado, chave: `k:${c.id}` })
    ctx.save()
    ctx.globalAlpha = alfa
    ctx.drawImage(img, 0, 0, W, H)
    ctx.restore()
    return
  }
  if (c.tipo === 'desfoque') {
    const base = tela('censura:base', W, H)
    base.getContext('2d').drawImage(ctx.canvas, 0, 0)
    ctx.save()
    ctx.globalAlpha = alfa
    desenharCensura(ctx, { estilo: 'desfoque', forma: 'retangulo', intensidade: 0.5, ...c }, base, W, H)
    ctx.restore()
    return
  }
  let conteudo = null
  if (c.tipo === 'texto') conteudo = conteudoTexto(c, W, H, anim.texto, anim.letras)
  else if (c.tipo === 'imagem') {
    const bmp = info.fontes[c.fonte]?.bitmap
    if (bmp) conteudo = conteudoMidia(c, bmp, W, H, info, !animaComTempo(efeitosDe(c)))
  } else if (c.tipo === 'video') {
    const img = info.obter(`k:${c.id}`)
    if (img) conteudo = conteudoMidia(c, img, W, H, info, false)
  }
  const L = conteudo ? conteudo.L : c.w * W
  const A = conteudo ? conteudo.A : c.h * H
  if (c.tipo !== 'forma' && !conteudo) return
  ctx.save()
  ctx.globalAlpha = alfa
  if (c.mistura && c.mistura !== 'normal') ctx.globalCompositeOperation = c.mistura
  ctx.translate(c.x * W + L / 2 + anim.dx, c.y * H + A / 2 + anim.dy)
  const giro = (c.girar ?? 0) + anim.giro
  if (giro) ctx.rotate((giro * Math.PI) / 180)
  ctx.scale(anim.s * (c.espelharH ? -1 : 1), anim.s * (c.espelharV ? -1 : 1))
  if (anim.blur > 0) ctx.filter = `blur(${anim.blur * Math.max(W, H)}px)`
  ctx.imageSmoothingQuality = 'high'
  const sombra = c.sombraCamada ?? null
  if (c.tipo === 'forma') {
    if (sombra) {
      ctx.shadowColor = hexRgba(sombra.cor ?? '#000000', sombra.opacidade ?? 0.45)
      ctx.shadowBlur = (sombra.desfoque ?? 0.03) * Math.max(W, H)
      ctx.shadowOffsetX = (sombra.x ?? 0) * W
      ctx.shadowOffsetY = (sombra.y ?? 0.02) * H
    }
    ctx.translate(-L / 2, -A / 2)
    desenharForma(ctx, { ...c, espessura: (c.espessura ?? 8) * (info.escalaForma ?? 1) }, L, A)
  } else if (c.tipo === 'texto') {
    if (sombra) {
      ctx.shadowColor = hexRgba(sombra.cor ?? '#000000', sombra.opacidade ?? 0.45)
      ctx.shadowBlur = (sombra.desfoque ?? 0.03) * Math.max(W, H)
      ctx.shadowOffsetX = (sombra.x ?? 0) * W
      ctx.shadowOffsetY = (sombra.y ?? 0.02) * H
    }
    ctx.drawImage(conteudo.cv, -L / 2, -A / 2, L, A)
  } else {
    comMoldura(ctx, () => ctx.drawImage(conteudo.cv, -L / 2, -A / 2, L, A), { L, A, raio: c.raio, borda: c.borda, sombra }, W, H)
  }
  ctx.restore()
}

/* ─── Prévia com o player do navegador ─────────────────────────────────── */

/**
 * O quadro do instante t pode ser mostrado pelo próprio <video> (posicionado em
 * CSS), com só as camadas desenhadas por cima? É o caso comum — vídeo sem
 * efeito de pixel — e o navegador mostra o vídeo nítido e leve (no Firefox,
 * desenhar cada quadro num canvas pesa muito). Devolve null se precisa do
 * canvas (transição, chroma key, filtros/efeitos, reverso, fundo desfocado,
 * moldura, camada de ajuste/censura ou mistura); senão { clipe } com o que
 * posicionar (clipe: null = nenhum clipe na trilha principal agora).
 */
export function clipeNativo(p, fontes, t, op = {}) {
  for (const trilha of trilhasVisuais(p)) {
    for (const c of p.camadas) {
      if (c.trilha !== trilha.id || c.oculta || !ativa(c, t)) continue
      if (c.tipo === 'ajuste' || c.tipo === 'desfoque' || (c.mistura && c.mistura !== 'normal')) return null
    }
  }
  if (p.principal?.oculta || !p.clipes.length || t > duracaoPrincipal(p) + 1e-6) return { clipe: null }
  const tr = transicaoNoTempo(p, t)
  if (tr.entrando >= 0) return null
  const i = tr.principal
  const c = p.clipes[i]
  const fonte = c && fontes[c.fonte]
  if (!fonte || fonte.tipo !== 'video' || c.reverso || c.chave?.ativa) return null
  if ((c.ajustes && !ehNeutro(c.ajustes)) || efeitosDe(c).length) return null
  if (c.raio || c.borda?.espessura || c.sombra) return null
  const semRecorte = op.semRecorte === c.id
  const e = semRecorte ? { ...PADRAO_ENQUADRO, fundo: enquadroDoClipe(c).fundo } : enquadroDoClipe(c)
  if (e.fundo === 'desfocado') return null
  const g = geoDoClipe(c)
  return { clipe: c, indice: i, fonte, e, g: semRecorte ? { ...g, angulo: 0, recorte: null } : g, semRecorte }
}

/**
 * Posição do <video> do clipe nativo num palco de W × H px (CSS): transform
 * (origem no canto), recorte (clip-path, em px do vídeo) e o tamanho natural
 * — as mesmas contas de imagemDoClipe + desenharClipe.
 */
export function cssDoClipe(nat, iw, ih, W, H, final) {
  const { clipe: c, fonte, e, g } = nat
  const deitado = g.girar === 90 || g.girar === 270
  const ow = deitado ? ih : iw
  const oh = deitado ? iw : ih
  const r = g.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
  const cw = ow * r.w
  const ch = oh * r.h
  const { w: rw, h: rh } = tamanhoDoClipe(nat.semRecorte ? { ...c, geo: { ...g, recorte: null } } : c, fonte)
  const b = caixaDoClipe(e, rw, rh, final.w, final.h)
  const k = W / final.w
  const fx = g.espelharH ? -1 : 1
  const fy = g.espelharV ? -1 : 1
  const transform = [
    `scale(${k}, ${H / final.h})`,
    `translate(${b.x + b.w / 2}px, ${b.y + b.h / 2}px)`,
    g.angulo ? `rotate(${g.angulo}deg)` : '',
    `translate(${-b.w / 2}px, ${-b.h / 2}px)`,
    `scale(${b.w / cw}, ${b.h / ch})`,
    `translate(${-r.x * ow + ow / 2}px, ${-r.y * oh + oh / 2}px)`,
    `scale(${fx}, ${fy})`,
    g.girar ? `rotate(${g.girar}deg)` : '',
    `translate(${-iw / 2}px, ${-ih / 2}px)`,
  ]
    .filter(Boolean)
    .join(' ')
  // O recorte em px do vídeo: os cantos do trecho visível levados de volta ao quadro original.
  const volta = (x, y) => {
    let u = x - (ow / 2 - r.x * ow)
    let v = y - (oh / 2 - r.y * oh)
    u *= fx
    v *= fy
    const a = (-(g.girar || 0) * Math.PI) / 180
    const cos = Math.round(Math.cos(a))
    const sin = Math.round(Math.sin(a))
    return [u * cos - v * sin + iw / 2, u * sin + v * cos + ih / 2]
  }
  const [x0, y0] = volta(0, 0)
  const [x1, y1] = volta(cw, ch)
  const esq = Math.max(0, Math.min(x0, x1))
  const cima = Math.max(0, Math.min(y0, y1))
  const dir = Math.max(0, iw - Math.max(x0, x1))
  const baixo = Math.max(0, ih - Math.max(y0, y1))
  const recortado = esq > 0.5 || cima > 0.5 || dir > 0.5 || baixo > 0.5
  return { transform, clipPath: recortado ? `inset(${cima}px ${dir}px ${baixo}px ${esq}px)` : 'none', fundo: e.fundo === 'cor' ? e.cor : null }
}

/* ─── O quadro ──────────────────────────────────────────────────────────── */

const estadoPadrao = new Map()

/**
 * Desenha o projeto no instante t em ctx (W×H).
 * obter(chave) → imagem do quadro de vídeo daquela chave (ver usosNoTempo), ou null.
 * op: { fps, estado (Map dos efeitos com memória), semRecorte (mostrar o quadro
 *       inteiro enquanto o recorte é editado), escalaForma (px do contorno das formas) }.
 */
export function desenharQuadro(ctx, p, fontes, t, W, H, obter, op = {}) {
  const info = { fontes, obter, quadro: Math.round(t * (op.fps || 30)), estado: op.estado ?? estadoPadrao, t, escalaForma: op.escalaForma ?? 1 }
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.filter = 'none'
  const nat = op.nativo
  if (nat) {
    // O <video> aparece embaixo (em CSS): aqui só o que vai por cima dele.
    ctx.clearRect(0, 0, W, H)
    const c = nat.clipe
    if (c) {
      const s = Math.min(Math.max(0, t - iniciosNaLinha(p)[nat.indice]), duracaoClipe(c))
      const d = duracaoClipe(c)
      const f = Math.min(c.fadeIn ? limitar01(s / c.fadeIn) : 1, c.fadeOut ? limitar01((d - s) / c.fadeOut) : 1)
      if (f < 1) {
        ctx.fillStyle = `rgba(0,0,0,${1 - f})`
        ctx.fillRect(0, 0, W, H)
      }
    }
  } else {
    ctx.fillStyle = p.corFundo || '#000000'
    ctx.fillRect(0, 0, W, H)
  }

  // Trilha principal (com a transição, se houver).
  if (!nat && !p.principal?.oculta && p.clipes.length && t <= duracaoPrincipal(p) + 1e-6) {
    const tr = transicaoNoTempo(p, t)
    const semRecorte = (id) => op.semRecorte === id
    if (tr.entrando >= 0) {
      const A = tela('trans:A', W, H)
      const B = tela('trans:B', W, H)
      desenharClipe(A.getContext('2d'), p, tr.principal, t, W, H, { ...info, semRecorte: semRecorte(p.clipes[tr.principal].id) })
      desenharClipe(B.getContext('2d'), p, tr.entrando, t, W, H, { ...info, semRecorte: semRecorte(p.clipes[tr.entrando].id) })
      ctx.save()
      desenharTransicao(ctx, A, B, tr.q, tr.transicao, W, H)
      ctx.restore()
    } else {
      desenharClipe(ctx, p, tr.principal, t, W, H, { ...info, semRecorte: semRecorte(p.clipes[tr.principal]?.id) })
    }
  }

  // Camadas, de baixo para cima.
  for (const trilha of trilhasVisuais(p)) {
    for (const c of p.camadas) {
      if (c.trilha !== trilha.id || c.tipo === 'audio' || !ativa(c, t) || c.oculta || op.ocultar?.has(c.id)) continue
      desenharCamada(ctx, c, t, W, H, info)
    }
  }

  // Fades do vídeo todo (pelo preto).
  const T = op.duracao ?? null
  const fi = p.fadeIn ? limitar01(t / p.fadeIn) : 1
  const fo = p.fadeOut && T ? limitar01((T - t) / p.fadeOut) : 1
  if (Math.min(fi, fo) < 1) {
    ctx.globalAlpha = 1
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.min(fi, fo)})`
    ctx.fillRect(0, 0, W, H)
  }
  ctx.restore()
}
