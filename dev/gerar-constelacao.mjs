// Gera as mãos em constelação da abertura (src/componentes/inicio/constelacaoDados.js)
// a partir do desenho vetorial em dev/arte/maos.mjs (feito na pose de dev/arte/maos.png).
//
//   node dev/gerar-constelacao.mjs
//
// Como funciona:
//   1. desenha cada parte da mão (palma, dedos, polegar) numa grade fina
//      (RES pixels por pixel da arte), da camada de trás para a da frente;
//   2. a silhueta de cada mão (a união das partes) vira o contorno: uma
//      estrela a cada PASSO_BORDA, ligadas em sequência. Nada fica fora dela;
//   3. por dentro, só aparece a borda de uma parte que passa NA FRENTE de outra
//      (o polegar sobre os dedos, o dedo sobre a palma), como num desenho a
//      traço; onde o dedo nasce da mão (`semLinha`) não há linha nenhuma;
//   4. espalha estrelas no miolo (disco de Poisson, semente fixa: o resultado
//      é sempre o mesmo) e liga cada uma às vizinhas, sem sair da mão e sem
//      cruzar as linhas de dentro (cada dedo continua lendo como um dedo);
//   5. dá profundidade: quanto mais longe da borda, mais a estrela "sai" da
//      tela. Só na frente: com o hover a cena inclina, e estrelas nas costas
//      desmanchavam o desenho.
//
// Para conferir: PIXELS=a.json MASCARA=m.pgm node dev/gerar-constelacao.mjs
// escreve as estrelas (em pixels da arte) e a máscara das partes (na grade fina).

import { readFileSync, writeFileSync } from 'node:fs'
import { ARQUIVO, MAOS } from './arte/maos.mjs'

const SAIDA = new URL('../src/componentes/inicio/constelacaoDados.js', import.meta.url)

const W0 = 800 // tamanho da arte de referência
const H0 = 450
const RES = 4 // pixels da grade fina por pixel da arte
const W = W0 * RES
const H = H0 * RES

const PASSO_BORDA = 7.5 // px da arte entre estrelas das linhas (medido ao longo delas)
const PASSO_MIOLO = 12 // px da arte entre estrelas do miolo
const VIZINHAS = 3 // ligações de cada estrela do miolo (no máximo)
const ALCANCE = 2.2 // distância máxima da ligação, em passos do miolo
const VOLUME = 0.1 // quanto o miolo sai da tela (unidades da cena); mais que isso, inclinada a mão vaza do contorno
const LINHA_MIN = PASSO_BORDA * 1.6 // linhas de dentro mais curtas que isso saem (seriam um risquinho solto)

// ─── Desenho das partes ───────────────────────────────────────────────────────
/** Curva fechada que passa por todos os pontos (Catmull-Rom), como polígono. */
function curva(pontos, sub = 10) {
  const n = pontos.length
  const out = []
  for (let i = 0; i < n; i++) {
    const p0 = pontos[(i - 1 + n) % n]
    const p1 = pontos[i]
    const p2 = pontos[(i + 1) % n]
    const p3 = pontos[(i + 2) % n]
    for (let k = 0; k < sub; k++) {
      const t = k / sub
      const t2 = t * t
      const t3 = t2 * t
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  return out
}

function pintarPoligono(alvo, poli) {
  const P = poli.map(([x, y]) => [x * RES, y * RES])
  let y0 = H
  let y1 = 0
  for (const [, y] of P) {
    y0 = Math.min(y0, y)
    y1 = Math.max(y1, y)
  }
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) {
    const yc = y + 0.5
    const xs = []
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i]
      const [bx, by] = P[(i + 1) % P.length]
      if (ay <= yc !== by <= yc) xs.push(ax + ((yc - ay) / (by - ay)) * (bx - ax))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(W - 1, Math.floor(xs[k + 1] - 0.5)); x++) alvo[y * W + x] = 1
  }
}

function pintarDedo(alvo, juntas) {
  const J = juntas.map(([x, y, r]) => [x * RES, y * RES, r * RES])
  for (let s = 0; s + 1 < J.length; s++) {
    const [ax, ay, ar] = J[s]
    const [bx, by, br] = J[s + 1]
    const rm = Math.max(ar, br)
    const comp2 = (bx - ax) ** 2 + (by - ay) ** 2
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - rm)); y <= Math.min(H - 1, Math.ceil(Math.max(ay, by) + rm)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - rm)); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx) + rm)); x++) {
        const px = x + 0.5
        const py = y + 0.5
        const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / comp2))
        if (Math.hypot(px - (ax + (bx - ax) * t), py - (ay + (by - ay) * t)) <= ar + (br - ar) * t) alvo[y * W + x] = 1
      }
  }
}

const partes = [] // { h, nome, m }
for (const [h, mao] of MAOS.entries())
  for (const p of mao.partes) {
    const m = new Uint8Array(W * H)
    if (p.contorno) pintarPoligono(m, curva(p.contorno))
    else pintarDedo(m, p.dedo)
    partes.push({ h, nome: p.nome, m })
  }
const maoDe = new Int8Array(W * H).fill(-1) // de qual mão é o pixel
const dono = new Int16Array(W * H).fill(-1) // a parte da frente no pixel
partes.forEach((p, k) => {
  for (let i = 0; i < W * H; i++)
    if (p.m[i]) {
      maoDe[i] = p.h
      dono[i] = k
    }
})
const naMao = (i) => maoDe[i] >= 0

/** Distância (chanfro 3-4), em px da arte, de cada pixel até o pixel mais perto com `alvo(i)`. */
function distancia(alvo) {
  const d = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) d[i] = alvo(i) ? 0 : 1e9
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      if (!d[i]) continue
      if (x > 0) d[i] = Math.min(d[i], d[i - 1] + 3)
      if (y > 0) d[i] = Math.min(d[i], d[i - W] + 3)
      if (x > 0 && y > 0) d[i] = Math.min(d[i], d[i - W - 1] + 4)
      if (x < W - 1 && y > 0) d[i] = Math.min(d[i], d[i - W + 1] + 4)
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x
      if (!d[i]) continue
      if (x < W - 1) d[i] = Math.min(d[i], d[i + 1] + 3)
      if (y < H - 1) d[i] = Math.min(d[i], d[i + W] + 3)
      if (x < W - 1 && y < H - 1) d[i] = Math.min(d[i], d[i + W + 1] + 4)
      if (x > 0 && y < H - 1) d[i] = Math.min(d[i], d[i + W - 1] + 4)
    }
  for (let i = 0; i < W * H; i++) d[i] = Math.min(d[i], 3e6) / 3 / RES
  return d
}
const dist = distancia((i) => !naMao(i)) // até fora da mão (0 fora)

// Furos: fundo cercado de mão (não chega à borda da imagem). Um furo pequeno é
// um defeito do desenho (vira um nó de estrelas): avisa onde está.
{
  const visto = new Uint8Array(W * H)
  for (let i0 = 0; i0 < W * H; i0++) {
    if (naMao(i0) || visto[i0]) continue
    const pilha = [i0]
    visto[i0] = 1
    let area = 0
    let sx = 0
    let sy = 0
    let toca = false
    while (pilha.length) {
      const j = pilha.pop()
      const x = j % W
      const y = (j / W) | 0
      area++
      sx += x
      sy += y
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) toca = true
      for (const k of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W])
        if (k >= 0 && k < W * H && !naMao(k) && !visto[k]) {
          visto[k] = 1
          pilha.push(k)
        }
    }
    const a = area / RES / RES
    if (!toca) console.warn(`furo de ${a.toFixed(1)} px² em (${(sx / area / RES).toFixed(0)}, ${(sy / area / RES).toFixed(0)})${a < 150 ? ' ← pequeno: corrija o desenho' : ''}`)
  }
  // frestas: vãos de fundo mais estreitos que FRESTA px entre duas partes (fechamento morfológico)
  const FRESTA = 4
  const ateMao = distancia(naMao)
  const ateLonge = distancia((i) => ateMao[i] > FRESTA / 2)
  const marca = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) marca[i] = !naMao(i) && ateLonge[i] > FRESTA / 2 + 0.3 ? 1 : 0
  for (let i0 = 0; i0 < W * H; i0++) {
    if (!marca[i0]) continue
    const pilha = [i0]
    marca[i0] = 0
    let area = 0
    let sx = 0
    let sy = 0
    while (pilha.length) {
      const j = pilha.pop()
      area++
      sx += j % W
      sy += (j / W) | 0
      for (const k of [j - 1, j + 1, j - W, j + W]) if (k >= 0 && k < W * H && marca[k]) {
        marca[k] = 0
        pilha.push(k)
      }
    }
    if (area / RES / RES >= 1) console.warn(`fresta de ${(area / RES / RES).toFixed(1)} px² em (${(sx / area / RES).toFixed(0)}, ${(sy / area / RES).toFixed(0)})`)
  }
}
let distMax = 0
for (let i = 0; i < W * H; i++) distMax = Math.max(distMax, dist[i])

if (process.env.MASCARA) {
  const img = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) img[i] = dono[i] < 0 ? 0 : 70 + ((dono[i] * 37) % 180)
  writeFileSync(process.env.MASCARA, Buffer.concat([Buffer.from(`P5 ${W} ${H} 255\n`), img]))
}

// ─── Contornos (marching squares) ─────────────────────────────────────────────
/** Laços da borda de `dentro(i)`, em px da arte, com a parte de dentro à direita de quem anda. */
function lacos(dentro) {
  const m = (x, y) => (x >= 0 && y >= 0 && x < W && y < H && dentro(y * W + x) ? 1 : 0)
  const seguinte = new Map()
  for (let y = -1; y < H; y++)
    for (let x = -1; x < W; x++) {
      const a = m(x, y)
      const b = m(x + 1, y)
      const c = m(x + 1, y + 1)
      const d = m(x, y + 1)
      const caso = a * 8 + b * 4 + c * 2 + d
      if (caso === 0 || caso === 15) continue
      const T = [2 * x + 1, 2 * y]
      const R = [2 * x + 2, 2 * y + 1]
      const B = [2 * x + 1, 2 * y + 2]
      const L = [2 * x, 2 * y + 1]
      const seg = {
        1: [[B, L]], 2: [[R, B]], 3: [[R, L]], 4: [[T, R]], 5: [[T, L], [B, R]], 6: [[T, B]], 7: [[T, L]],
        8: [[L, T]], 9: [[B, T]], 10: [[L, B], [R, T]], 11: [[R, T]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]],
      }[caso]
      for (const [p, q] of seg) seguinte.set(`${p[0]},${p[1]}`, q)
    }
  const usado = new Set()
  const out = []
  for (const k of seguinte.keys()) {
    if (usado.has(k)) continue
    const laco = []
    let atual = k
    while (!usado.has(atual) && seguinte.has(atual)) {
      usado.add(atual)
      const [x, y] = atual.split(',').map(Number)
      laco.push([(x / 2 + 0.5) / RES, (y / 2 + 0.5) / RES])
      const [nx, ny] = seguinte.get(atual)
      atual = `${nx},${ny}`
    }
    if (laco.length >= 16 * RES) out.push(laco)
  }
  return out
}

/** Pontos a cada `passo` ao longo de uma linha (fechada ou aberta), com a normal para dentro. */
function reamostrar(linha, passo, fechada) {
  const n = linha.length
  const segs = fechada ? n : n - 1
  let total = 0
  for (let i = 0; i < segs; i++) total += Math.hypot(linha[(i + 1) % n][0] - linha[i][0], linha[(i + 1) % n][1] - linha[i][1])
  const k = Math.max(fechada ? 4 : 2, Math.round(total / passo))
  const p = total / k
  const quantos = fechada ? k : k + 1
  const out = []
  let andado = 0
  let alvo = 0
  for (let i = 0; i < segs && out.length < quantos; i++) {
    const [x0, y0] = linha[i]
    const [x1, y1] = linha[(i + 1) % n]
    const s = Math.hypot(x1 - x0, y1 - y0)
    while (alvo <= andado + s + 1e-9 && out.length < quantos) {
      const t = s ? (alvo - andado) / s : 0
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (y1 - y0) / (s || 1), -(x1 - x0) / (s || 1)])
      alvo += p
    }
    andado += s
  }
  if (!fechada && out.length < quantos) out.push([...linha[n - 1], 0, 0])
  return out
}

// ─── Estrelas ─────────────────────────────────────────────────────────────────
let semente = 20261215
const sorte = () => ((semente = (semente * 1664525 + 1013904223) >>> 0) / 2 ** 32)

const pontos = [] // { x, y, lado, borda, d }
const idx = (x, y) => Math.min(H - 1, Math.max(0, Math.floor(y * RES))) * W + Math.min(W - 1, Math.max(0, Math.floor(x * RES)))
function por(x, y, borda) {
  const i = idx(x, y)
  pontos.push({ x, y, lado: maoDe[i] >= 0 ? MAOS[maoDe[i]].lado : x < W0 / 2 ? 0 : 1, borda, d: dist[i] })
  return pontos.length - 1
}
const caminhos = [] // { ids, fechado }

// 2. silhueta de cada mão: estrelas meio pixel para dentro
for (const laco of lacos(naMao)) {
  const ids = reamostrar(laco, PASSO_BORDA, true).map(([x, y, nx, ny]) => por(x + nx * 0.8, y + ny * 0.8, true))
  caminhos.push({ ids, fechado: true })
}

/** A estrela de linha mais perto de (x, y) na mão `h`, a menos de `r`; -1 se nenhuma. */
function maisPerto(x, y, r, h) {
  let melhor = -1
  let md = r
  pontos.forEach((b, ib) => {
    if (!b.borda || b.lado !== MAOS[h].lado) return
    const d = Math.hypot(b.x - x, b.y - y)
    if (d < md) {
      md = d
      melhor = ib
    }
  })
  return melhor
}

// 3. linhas de dentro: a borda de cada parte, onde ela está na frente de outra
const linhas = [] // em px da arte, para não ligar o miolo por cima delas
const grudadas = new Set() // pontas de linha que grudaram numa estrela que já existia
partes.forEach((p, k) => {
  const frente = new Uint8Array(W * H)
  for (let j = k + 1; j < partes.length; j++) if (partes[j].h === p.h) for (let i = 0; i < W * H; i++) if (partes[j].m[i]) frente[i] = 1
  const ateFrente = distancia((i) => frente[i] === 1)
  const apagar = MAOS[p.h].semLinha
  for (const laco of lacos((i) => p.m[i] === 1)) {
    const fica = laco.map(([x, y]) => {
      const i = idx(x, y)
      return dist[i] >= 1.6 && ateFrente[i] >= 0.9 && apagar.every(([cx, cy, r]) => Math.hypot(x - cx, y - cy) > r)
    })
    // corta o laço nos trechos que ficam, começando num ponto que sai (para não partir um trecho ao meio)
    const ini = fica.indexOf(false)
    if (ini < 0) continue
    let trecho = []
    for (let s = 1; s <= laco.length; s++) {
      const j = (ini + s) % laco.length
      if (fica[j]) trecho.push(laco[j])
      if ((!fica[j] || s === laco.length) && trecho.length) {
        let comp = 0
        for (let q = 1; q < trecho.length; q++) comp += Math.hypot(trecho[q][0] - trecho[q - 1][0], trecho[q][1] - trecho[q - 1][1])
        if (comp >= LINHA_MIN) {
          // as pontas grudam na estrela de linha que já estiver ali (senão viram duas coladas, um nó brilhante)
          const ids = reamostrar(trecho, PASSO_BORDA, false).map(([x, y], q, todos) => {
            if (q === 0 || q === todos.length - 1) {
              const perto = maisPerto(x, y, PASSO_BORDA * 0.6, p.h)
              if (perto >= 0) {
                grudadas.add(perto)
                return perto
              }
            }
            return por(x, y, true)
          })
          caminhos.push({ ids, fechado: false })
          linhas.push(trecho)
        }
        trecho = []
      }
    }
  }
})
const naLinha = new Uint8Array(W * H)
for (const t of linhas)
  for (const [x, y] of t)
    for (let dy = -RES; dy <= RES; dy++)
      for (let dx = -RES; dx <= RES; dx++) {
        const X = Math.floor(x * RES) + dx
        const Y = Math.floor(y * RES) + dy
        if (X >= 0 && Y >= 0 && X < W && Y < H) naLinha[Y * W + X] = 1
      }

// 4. miolo: candidatos sorteados dentro da mão, longe da silhueta e das linhas
const grade = new Map()
const chave = (x, y) => `${Math.floor(x / 8)},${Math.floor(y / 8)}`
const guardar = (p) => {
  const k = chave(p.x, p.y)
  if (!grade.has(k)) grade.set(k, [])
  grade.get(k).push(p)
}
pontos.forEach(guardar)
function longeDosOutros(x, y, r, soLinhas) {
  const c = Math.ceil(r / 8)
  const gx = Math.floor(x / 8)
  const gy = Math.floor(y / 8)
  for (let a = gx - c; a <= gx + c; a++)
    for (let b = gy - c; b <= gy + c; b++)
      for (const p of grade.get(`${a},${b}`) ?? []) if ((!soLinhas || p.borda) && (p.x - x) ** 2 + (p.y - y) ** 2 < r * r) return false
  return true
}
for (let t = 0; t < 60000; t++) {
  const x = 1 + sorte() * (W0 - 2)
  const y = 1 + sorte() * (H0 - 2)
  const i = idx(x, y)
  if (!naMao(i) || dist[i] < PASSO_MIOLO * 0.45) continue
  if (!longeDosOutros(x, y, PASSO_MIOLO * 0.6, true) || !longeDosOutros(x, y, PASSO_MIOLO * (0.85 + sorte() * 0.3), false)) continue
  guardar(pontos[por(x, y, false)])
}

// ─── Ligações ─────────────────────────────────────────────────────────────────
const ligacoes = new Set()
const ligar = (ia, ib) => ia !== ib && ligacoes.add(ia < ib ? `${ia}-${ib}` : `${ib}-${ia}`)
// as linhas, em sequência
for (const { ids, fechado } of caminhos) ids.forEach((ia, k) => (fechado || k + 1 < ids.length) && ligar(ia, ids[(k + 1) % ids.length]))
// cada ponta de linha de dentro encosta na linha mais perto (a borda do dedo chega até a parte da frente)
const linhaDe = new Map()
caminhos.forEach((c, n) => c.ids.forEach((i) => linhaDe.set(i, n)))
for (const { ids, fechado } of caminhos) {
  if (fechado) continue
  for (const ia of [ids[0], ids.at(-1)]) {
    if (grudadas.has(ia)) continue
    const a = pontos[ia]
    let melhor = -1
    let md = PASSO_BORDA * 1.4
    pontos.forEach((b, ib) => {
      if (!b.borda || linhaDe.get(ib) === linhaDe.get(ia) || b.lado !== a.lado) return
      const d = Math.hypot(b.x - a.x, b.y - a.y)
      if (d < md) {
        md = d
        melhor = ib
      }
    })
    if (melhor >= 0) ligar(ia, melhor)
  }
}
// o miolo: cada estrela às vizinhas mais perto, sem sair da mão nem cruzar uma linha de dentro
const quaseNaMao = (x, y) => {
  const i = idx(x, y)
  return naMao(i) || naMao(i - RES) || naMao(i + RES) || naMao(i - W * RES) || naMao(i + W * RES)
}
const livre = (a, b) => {
  const comp = Math.hypot(b.x - a.x, b.y - a.y)
  const n = Math.ceil(comp / 0.5)
  for (let k = 1; k < n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n
    const y = a.y + ((b.y - a.y) * k) / n
    if (!quaseNaMao(x, y)) return false
    if (Math.min(k, n - k) * (comp / n) > 2.2 && naLinha[idx(x, y)]) return false
  }
  return true
}
pontos.forEach((a, ia) => {
  if (a.borda) return
  const perto = pontos
    .map((b, ib) => ({ ib, d: Math.hypot(b.x - a.x, b.y - a.y) }))
    .filter(({ ib, d }) => ib !== ia && pontos[ib].lado === a.lado && d < PASSO_MIOLO * ALCANCE)
    .sort((p, q) => p.d - q.d)
  let feitas = 0
  const ja = [] // direções já ligadas a partir de `a`
  for (const { ib } of perto) {
    if (feitas >= VIZINHAS) break
    const b = pontos[ib]
    if (!livre(a, b)) continue
    // duas ligações quase na mesma direção fazem um triângulo fino (um espinho): fica só a mais curta
    const ang = Math.atan2(b.y - a.y, b.x - a.x)
    if (ja.some((v) => Math.abs(Math.atan2(Math.sin(ang - v), Math.cos(ang - v))) < (35 * Math.PI) / 180)) continue
    ja.push(ang)
    ligar(ia, ib)
    feitas++
  }
})

// ─── Profundidade, brilho e saída ─────────────────────────────────────────────
// Centro da cena: o meio do arquivo; escala: metade da largura das mãos = 1.
let minX = W0
let maxX = 0
for (const p of pontos) {
  minX = Math.min(minX, p.x)
  maxX = Math.max(maxX, p.x)
}
const cx = (minX + maxX) / 2
const cy = ARQUIVO.y
const escala = 2 / (maxX - minX)

const r3 = (v) => Math.round(v * 1000) / 1000
const P = []
for (const p of pontos) {
  const volume = Math.sqrt(Math.min(1, p.d / distMax)) * VOLUME
  const z = volume + (sorte() - 0.5) * 0.02
  // brilho: linhas mais fortes, algumas estrelas "principais" maiores
  const brilho = (p.borda ? 0.75 : 0.5) + sorte() * 0.25 + (sorte() < 0.07 ? 0.5 : 0)
  P.push(r3((p.x - cx) * escala), r3((p.y - cy) * escala), r3(z), Math.round(Math.min(1, brilho) * 100) / 100)
}
let L = [...ligacoes].flatMap((k) => k.split('-').map(Number))

// MAO=0 ou MAO=1: regera só essa mão (0 = esquerda, 1 = direita). A outra é
// copiada exatamente como está no arquivo gerado; o sorteio é um só para as
// duas, e mexer numa mudaria as estrelas do miolo da outra.
if (process.env.MAO !== undefined) {
  const so = Number(process.env.MAO)
  const texto = readFileSync(SAIDA, 'utf8')
  const lista = (nome) => texto.match(new RegExp(`${nome} = new \\w+\\(\\[([^\\]]*)\\]\\)`))[1].split(',')
  const velhas = lista('ESTRELAS')
  const velhasL = lista('LIGACOES').map(Number)
  const novoP = []
  const novoL = []
  const deVelha = new Map()
  for (let i = 0; i < velhas.length / 4; i++)
    if ((Number(velhas[i * 4]) < 0 ? 0 : 1) !== so) {
      deVelha.set(i, novoP.length / 4)
      novoP.push(...velhas.slice(i * 4, i * 4 + 4))
    }
  for (let k = 0; k < velhasL.length; k += 2)
    if (deVelha.has(velhasL[k]) && deVelha.has(velhasL[k + 1])) novoL.push(deVelha.get(velhasL[k]), deVelha.get(velhasL[k + 1]))
  const deNova = new Map()
  pontos.forEach((p, i) => {
    if (p.lado !== so) return
    deNova.set(i, novoP.length / 4)
    novoP.push(...P.slice(i * 4, i * 4 + 4))
  })
  for (let k = 0; k < L.length; k += 2) if (deNova.has(L[k]) && deNova.has(L[k + 1])) novoL.push(deNova.get(L[k]), deNova.get(L[k + 1]))
  P.splice(0, P.length, ...novoP)
  L = novoL
  console.log(`só a mão ${so === 0 ? 'esquerda' : 'direita'} regerada; a outra ficou como estava`)
}

const cabecalho = `// GERADO por dev/gerar-constelacao.mjs a partir de dev/arte/maos.mjs. Não edite à mão.
// ESTRELAS: [x, y, z, brilho] em sequência; LIGACOES: pares de índices.
// Unidades da cena: as mãos vão de x = -1 a 1, e (0, 0) é o meio do arquivo.
`
writeFileSync(
  SAIDA,
  `${cabecalho}export const ESTRELAS = new Float32Array([${P.join(',')}])\nexport const LIGACOES = new Uint16Array([${L.join(',')}])\n`,
)
if (process.env.PIXELS) writeFileSync(process.env.PIXELS, JSON.stringify({ res: RES, pontos: pontos.map((p) => [p.x, p.y, 0, p.borda ? 0 : 1]), ligacoes: L }))
if (process.env.MAO === undefined) console.log(`${pontos.length} estrelas (${pontos.filter((p) => p.borda).length} nas linhas), ${ligacoes.size} ligações, ${linhas.length} linhas de dentro`)
