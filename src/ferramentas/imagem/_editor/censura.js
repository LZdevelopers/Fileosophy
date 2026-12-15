/*
 * Censura (editor de imagem): uma camada que esconde parte da foto, em caixa
 * (retângulo, arredondado ou elipse, que dá para mover, redimensionar e girar)
 * ou pintada à mão (pincel). Estilos: pixelado, desfoque, tarja de cor e
 * vidro fosco, com intensidade.
 *
 * Censura a FOTO (com ajustes, filtro e efeito): o que a caixa mostra é a
 * foto alterada naquele lugar, por cima das camadas de baixo. A tela e o
 * arquivo baixado usam as mesmas funções daqui (o mesmo resultado).
 */

import { reduzir } from '../../../motores/imagem/efeitos'
import { m } from '../../../i18n/index.js'

export const ESTILOS_CENSURA = [
  ['pixel', m('Pixelado'), 'censura'],
  ['desfoque', m('Desfoque'), 'gota'],
  ['tarja', m('Tarja'), 'retangulo'],
  ['vidro', m('Vidro fosco'), 'brilhoUm'],
]
export const FORMAS_CENSURA = [
  ['retangulo', m('Retângulo'), 'retangulo'],
  ['arredondado', m('Arredondado'), 'retanguloArredondado'],
  ['elipse', m('Elipse'), 'circulo'],
]
export const PADRAO_CENSURA = { estilo: 'pixel', intensidade: 0.5, forma: 'retangulo', cor: '#000000' }

/** Tamanho do bloco (pixelado) e raio (desfoque), em px da imagem W×H. */
const blocoDe = (k, W, H) => Math.max(2, Math.max(W, H) * (0.008 + 0.045 * k))
const raioDe = (k, W, H) => Math.max(1.5, Math.max(W, H) * (0.004 + 0.03 * k))

const novo = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))

/**
 * Aplica o estilo num canvas `c` (já com a foto do pedaço). `s`: px do canvas
 * por px da imagem (para o bloco e o raio saírem do mesmo tamanho em qualquer escala).
 */
function aplicarEstilo(c, cam, W, H, s) {
  const ctx = c.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, 0) // o estilo vale para o canvas inteiro, sem a posição da foto
  const k = cam.intensidade ?? PADRAO_CENSURA.intensidade
  if (cam.estilo === 'tarja') {
    ctx.fillStyle = cam.cor ?? '#000000'
    ctx.fillRect(0, 0, c.width, c.height)
    return c
  }
  if (cam.estilo === 'pixel') {
    const b = blocoDe(k, W, H) * s
    const peq = reduzir(c, c.width / b, c.height / b)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(peq, 0, 0, c.width, c.height)
    return c
  }
  // Desfoque e vidro fosco
  const r = raioDe(cam.estilo === 'vidro' ? Math.min(1, k * 0.7 + 0.2) : k, W, H) * s
  const tmp = novo(c.width, c.height)
  const t = tmp.getContext('2d')
  t.filter = `blur(${r}px)`
  t.drawImage(c, 0, 0)
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.drawImage(tmp, 0, 0)
  if (cam.estilo === 'vidro') {
    // Vidro fosco: mais claro e com uma textura fina
    ctx.fillStyle = `rgba(255,255,255,${0.16 + 0.2 * k})`
    ctx.fillRect(0, 0, c.width, c.height)
    const img = ctx.getImageData(0, 0, c.width, c.height)
    const d = img.data
    let a = 12345
    for (let i = 0; i < d.length; i += 4) {
      a = (a * 1103515245 + 12345) & 0x7fffffff
      const n = ((a / 0x7fffffff) - 0.5) * 22
      d[i] += n
      d[i + 1] += n
      d[i + 2] += n
    }
    ctx.putImageData(img, 0, 0)
  }
  return c
}

/**
 * Conteúdo de uma caixa de censura, no espaço da própria caixa (sem o giro),
 * na escala `s` (px de saída por px da imagem). `foto`: a foto inteira,
 * desenhada em W×H (pode estar em outra resolução).
 */
export function conteudoDaCaixa(cam, foto, W, H, s) {
  const L = cam.w * W
  const A = cam.h * H
  const k = cam.intensidade ?? PADRAO_CENSURA.intensidade
  // Folga em volta: o desfoque perto da borda não puxa "nada" de fora.
  const folga = cam.estilo === 'desfoque' || cam.estilo === 'vidro' ? raioDe(k, W, H) * 2 : 0
  const c = novo((L + folga * 2) * s, (A + folga * 2) * s)
  if (foto && cam.estilo !== 'tarja') {
    const ctx = c.getContext('2d')
    ctx.save()
    ctx.imageSmoothingQuality = 'high'
    ctx.scale(s, s)
    ctx.translate(folga + L / 2, folga + A / 2)
    ctx.rotate((-(cam.girar ?? 0) * Math.PI) / 180)
    ctx.translate(-(cam.x * W + L / 2), -(cam.y * H + A / 2))
    ctx.drawImage(foto, 0, 0, W, H)
    ctx.restore()
  }
  aplicarEstilo(c, cam, W, H, s)
  if (!folga) return c
  const sem = novo(L * s, A * s)
  sem.getContext('2d').drawImage(c, folga * s, folga * s, L * s, A * s, 0, 0, sem.width, sem.height)
  return sem
}

/** Contorno da forma da caixa (retângulo, arredondado, elipse) em L×A. */
export function caminhoDaForma(ctx, forma, L, A) {
  ctx.beginPath()
  if (forma === 'elipse') ctx.ellipse(L / 2, A / 2, L / 2, A / 2, 0, 0, Math.PI * 2)
  else if (forma === 'arredondado') ctx.roundRect(0, 0, L, A, Math.min(L, A) * 0.22)
  else ctx.rect(0, 0, L, A)
}

/* Pincel: o estilo aplicado na foto inteira fica guardado (pintar só recorta pela máscara). */
const cacheFoto = new WeakMap() // foto → { chave, canvas }
export function fotoComEstilo(cam, foto, W, H) {
  const chave = `${cam.estilo}|${cam.intensidade}|${cam.cor}|${W}x${H}`
  const salvo = cacheFoto.get(foto)
  if (salvo?.chave === chave) return salvo.canvas
  const c = novo(foto.width, foto.height)
  if (cam.estilo !== 'tarja') c.getContext('2d').drawImage(foto, 0, 0)
  aplicarEstilo(c, cam, W, H, foto.width / W)
  cacheFoto.set(foto, { chave, canvas: c })
  return c
}

/** Censura pintada: a foto no estilo, só onde a máscara foi pintada. Saída no tamanho da foto. */
export function censuraPintada(cam, foto, mascara, W, H, alvo) {
  const c = alvo ?? novo(foto.width, foto.height)
  if (c.width !== foto.width || c.height !== foto.height) {
    c.width = foto.width
    c.height = foto.height
  }
  const ctx = c.getContext('2d')
  ctx.save()
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'source-over'
  if (mascara) ctx.drawImage(mascara, 0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'source-in'
  ctx.drawImage(fotoComEstilo(cam, foto, W, H), 0, 0)
  ctx.restore()
  return c
}

/** Desenha a camada de censura no quadro W×H (exportação). */
export function desenharCensura(ctx, cam, foto, W, H, mascara) {
  if (cam.forma === 'pincel') {
    if (!mascara) return
    const fotoW = foto ?? novo(W, H)
    ctx.drawImage(censuraPintada(cam, fotoW, mascara, W, H), 0, 0, W, H)
    return
  }
  const L = cam.w * W
  const A = cam.h * H
  const conteudo = conteudoDaCaixa(cam, foto, W, H, 1)
  ctx.save()
  ctx.translate(cam.x * W + L / 2, cam.y * H + A / 2)
  ctx.rotate(((cam.girar ?? 0) * Math.PI) / 180)
  ctx.translate(-L / 2, -A / 2)
  caminhoDaForma(ctx, cam.forma, L, A)
  ctx.clip()
  ctx.drawImage(conteudo, 0, 0, L, A)
  ctx.restore()
}

/** Caixa nova a partir do arraste (de `a` até `b`, em px da imagem). */
export function caixaDoArraste(estilo, a, b, W, H) {
  const x0 = Math.max(0, Math.min(a[0], b[0]))
  const y0 = Math.max(0, Math.min(a[1], b[1]))
  const x1 = Math.min(W, Math.max(a[0], b[0]))
  const y1 = Math.min(H, Math.max(a[1], b[1]))
  if (x1 - x0 < 4 || y1 - y0 < 4) return null
  return { ...PADRAO_CENSURA, ...estilo, forma: estilo.forma === 'pincel' ? 'retangulo' : (estilo.forma ?? 'retangulo'), tipo: 'censura', x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H, girar: 0, opacidade: 1, visivel: true }
}
