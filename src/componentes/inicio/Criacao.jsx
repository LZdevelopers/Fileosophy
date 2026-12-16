import { useState } from 'react'
import { CAMINHO_CONVERSOR } from '../../ferramentas/catalogo'
import { entregar } from '../../nucleo/entrega'
import { useRota } from '../../nucleo/roteador'
import arquivoClaro from './claro-arquivo.webp'
import maoDirClaro from './claro-mao-dir.webp'
import maoEsqClaro from './claro-mao-esq.webp'
import { CAMADAS, PROPORCAO } from './criacaoClaroDados'
import { ESTRELAS, LIGACOES } from './constelacaoDados'
import { Glifo } from './Glifo'
import { useInclinacao } from './Objetos3D'

/*
 * Palco da abertura: "A criação do arquivo". Duas mãos quase se tocam e entre
 * os dedos flutua um arquivo. Só preto, branco e prata.
 *
 * DOIS DESENHOS, um por tema (o CSS mostra um e esconde o outro):
 *   · ESCURO: mãos de estrelas (a malha de dev/arte/maos.mjs, gerada por
 *     dev/gerar-constelacao.mjs), arquivo de vidro e a centelha da criação nas
 *     pontas dos dedos — tudo em SVG/CSS, descrito abaixo;
 *   · CLARO: a arte que o usuário escolheu (dev/arte/maos-claro.png), limpa do
 *     "fantasma" dos dedos e separada em mão esquerda, arquivo e mão direita
 *     por dev/gerar-maos-claro.mjs. As imagens são lazy: no tema escuro, ocultas,
 *     nem são baixadas.
 *
 * CAMADAS, de trás para a frente, todas no mesmo sistema de coordenadas (o da
 * cena: mil unidades = metade da largura das mãos) e em % do palco: no celular
 * tudo só encolhe junto, nada sai do lugar nem é cortado.
 *   1. luz: brilho radial atrás do arquivo (CSS);
 *   2. fundo: poeira de estrelas e os anéis em volta do arquivo (SVG);
 *   3. cada mão: a malha parada num SVG e, num SVG à parte, só o que pisca e a
 *      centelha (assim o navegador redesenha só a parte pequena que anima);
 *   4. o arquivo de vidro (HTML + SVG).
 *
 * LEVE: nada de canvas nem de laço em JavaScript. As animações são CSS
 * (pisca, centelha, ondas, mãos respirando, arquivo flutuando) e o mouse só
 * escreve --mx/--my (useInclinacao): a cena inclina seguindo o ponteiro.
 *
 * OS DEDOS NUNCA ENCOSTAM NO ARQUIVO (é o conceito: o quase toque). Sobram
 * ~50 unidades de cada lado; as mãos, ao respirar, só se AFASTAM, e o arquivo
 * só sobe e desce. A centelha preenche o vão.
 *
 * CLIQUE: o arquivo dá uma volta e troca de tipo (vídeo, áudio, imagem, PDF,
 * documento, compactado e de volta ao genérico), sempre em branco.
 * Soltar um arquivo em cima abre o conversor.
 */

const S = 1000
/** viewBox da cena: proporção 1,45 do palco, com as mãos ocupando 94% da largura. */
const VB = { x: -1064, y: -734, w: 2128, h: 1468 }
const VIEWBOX = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`
const pctX = (x) => `${(((x - VB.x) / VB.w) * 100).toFixed(2)}%`
const pctY = (y) => `${(((y - VB.y) / VB.h) * 100).toFixed(2)}%`
const TIPOS = [null, 'video', 'audio', 'imagem', 'pdf', 'documentos', 'compactados']

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const suave = (k) => k * k * (3 - 2 * k)
// Sorteio com semente: o mesmo céu a cada visita (e igual no servidor e no navegador).
function sorteador(semente) {
  let s = semente >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32
}
const r1 = (v) => Math.round(v * 10) / 10

/* ─── Geometria (calculada uma vez, no carregamento do módulo) ───────────── */

const N = ESTRELAS.length / 4
const X = (i) => ESTRELAS[i * 4] * S
const Y = (i) => ESTRELAS[i * 4 + 1] * S
const Z = (i) => ESTRELAS[i * 4 + 2]
const BRILHO = (i) => ESTRELAS[i * 4 + 3]
/** Os pulsos somem no escuro: a mão nasce das estrelas. */
const BORDA = (i) => 1 - suave(clamp01((Math.abs(ESTRELAS[i * 4]) - 0.74) / 0.28))

/** Ponta do dedo de cada mão: a estrela mais perto do meio. */
const PONTA = (() => {
  let esq = -1
  let dir = -1
  for (let i = 0; i < N; i++) {
    const x = ESTRELAS[i * 4]
    if (x < 0 && (esq < 0 || x > ESTRELAS[esq * 4])) esq = i
    if (x > 0 && (dir < 0 || x < ESTRELAS[dir * 4])) dir = i
  }
  return { esq: [X(esq), Y(esq)], dir: [X(dir), Y(dir)] }
})()
/** O arquivo fica no meio do vão entre as pontas (o vão não é centrado na cena). */
const ARQ = { x: (PONTA.esq[0] + PONTA.dir[0]) / 2, y: 0, w: 160, h: 210 }

function montarMao(lado) {
  const daMao = (i) => (lado < 0 ? ESTRELAS[i * 4] < 0 : ESTRELAS[i * 4] >= 0)
  // linhas em faixas de opacidade (um <path> por faixa): mais perto = mais forte
  const FAIXAS = 5
  const faixas = Array.from({ length: FAIXAS }, () => [])
  const todas = []
  for (let l = 0; l < LIGACOES.length / 2; l++) {
    const a = LIGACOES[l * 2]
    const b = LIGACOES[l * 2 + 1]
    if (!daMao(a)) continue
    const prof = clamp01(((Z(a) + Z(b)) / 2 - 0.02) / 0.08)
    const al = (0.6 + 0.4 * prof) * Math.min(BORDA(a), BORDA(b))
    const f = Math.min(FAIXAS - 1, Math.round(al * (FAIXAS - 1)))
    if (al < 0.06) continue
    const seg = `M${Math.round(X(a))} ${Math.round(Y(a))}L${Math.round(X(b))} ${Math.round(Y(b))}`
    faixas[f].push(seg)
    todas.push(seg)
  }
  const nos = []
  const piscam = []
  let pulsoX = 0
  let pulsoY = 0
  let nPulso = 0
  for (let i = 0; i < N; i++) {
    if (!daMao(i)) continue
    const b = BRILHO(i)
    const al = Math.min(1, (0.55 + 0.45 * b) * BORDA(i))
    if (al < 0.05) continue
    const r = r1(2.2 + 4.2 * b * b)
    const no = { x: Math.round(X(i)), y: Math.round(Y(i)), r, al: r1(al * 10) / 10, halo: b > 0.88 }
    nos.push(no)
    // uma estrela em cada ~5 pisca (as mais brilhantes)
    if (b > 0.75 && i % 5 === 0) piscam.push({ ...no, d: r1(2.4 + ((i * 37) % 23) / 10), atraso: r1(((i * 53) % 47) / 10) })
    if (Math.abs(ESTRELAS[i * 4]) > 0.85) {
      pulsoX += X(i)
      pulsoY += Y(i)
      nPulso += 1
    }
  }
  return {
    faixas: faixas.map((segs, f) => ({ d: segs.join(''), al: r1(((f + 1) / FAIXAS) * 10) / 10 })).filter((x) => x.d),
    brilho: todas.join(''),
    nos,
    piscam,
    // o giro de "respirar" é em volta do pulso
    pulso: nPulso ? [pulsoX / nPulso, pulsoY / nPulso] : [lado * 1000, 0],
  }
}
const MAOS = { esq: montarMao(-1), dir: montarMao(1) }

/** Filamentos de energia: raios tortos saindo da ponta do dedo. */
function filamentos(ponta, lado, semente) {
  const sorte = sorteador(semente)
  const [px, py] = ponta
  const lista = []
  // o que atravessa o vão até a borda do arquivo (sem os dedos encostarem)
  const borda = ARQ.x + (lado < 0 ? -ARQ.w / 2 : ARQ.w / 2) + lado * 6
  for (let k = 0; k < 2; k++) {
    let d = `M${px} ${py}`
    const passos = 3
    for (let p = 1; p <= passos; p++) {
      const t = p / passos
      const x = px + (borda - px) * t
      const y = py + (ARQ.y + (k ? 40 : -30) - py) * t + (p < passos ? (sorte() - 0.5) * 34 : 0)
      d += `L${r1(x)} ${r1(y)}`
    }
    lista.push(d)
  }
  // os que se abrem em volta, como faíscas
  for (let k = 0; k < 5; k++) {
    const ang = (lado < 0 ? Math.PI : 0) + (sorte() - 0.5) * 2.6 + (k % 2 ? Math.PI * 0.5 : -Math.PI * 0.5) * 0.6
    const comp = 50 + sorte() * 70
    let d = `M${px} ${py}`
    let x = px
    let y = py
    for (let p = 0; p < 3; p++) {
      const a = ang + (sorte() - 0.5) * 1.1
      x += Math.cos(a) * comp * 0.34
      y += Math.sin(a) * comp * 0.34
      d += `L${r1(x)} ${r1(y)}`
    }
    lista.push(d)
  }
  return lista
}
const RAIOS = { esq: filamentos(PONTA.esq, -1, 11), dir: filamentos(PONTA.dir, 1, 23) }

/** Poeira de estrelas no fundo. */
const POEIRA = (() => {
  const sorte = sorteador(7)
  return Array.from({ length: 70 }, (_, i) => {
    const x = Math.round(VB.x + sorte() * VB.w)
    const y = Math.round(VB.y + sorte() * VB.h)
    return { x, y, r: r1(1.6 + sorte() * 3), al: r1((0.15 + sorte() * 0.45) * 10) / 10, pisca: i % 4 === 0, atraso: r1(sorte() * 5), d: r1(3 + sorte() * 3) }
  })
})()
/** Estrelas de quatro pontas, maiores e raras. */
const CRUZES = [
  [-560, -560, 16],
  [420, -600, 12],
  [800, 420, 14],
  [-820, 520, 10],
  [160, 560, 9],
]

/* ─── Peças ───────────────────────────────────────────────────────────────── */

function Gradientes() {
  return (
    <defs>
      <radialGradient id="criacao-halo">
        <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="criacao-nucleo">
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.25" stopColor="#fff" stopOpacity="0.85" />
        <stop offset="0.6" stopColor="#e8ecf4" stopOpacity="0.25" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/** Fundo: poeira, estrelas de quatro pontas e os anéis em volta do arquivo. */
function Fundo() {
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} className="criacao-camada">
      <Gradientes />
      {POEIRA.filter((p) => !p.pisca).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#fff" opacity={p.al} />
      ))}
      {/* anéis parados (concêntricos, cada vez mais apagados) */}
      <g fill="none" stroke="#fff" className="criacao-aneis">
        <circle cx={ARQ.x} cy={ARQ.y} r="190" strokeWidth="1.6" opacity="0.13" />
        <circle cx={ARQ.x} cy={ARQ.y} r="285" strokeWidth="1.3" opacity="0.08" />
        <circle cx={ARQ.x} cy={ARQ.y} r="400" strokeWidth="1.1" opacity="0.05" />
      </g>
    </svg>
  )
}

/** O que anima no fundo (separado do que fica parado). */
function FundoVivo() {
  return (
    <svg aria-hidden="true" viewBox={VIEWBOX} className="criacao-camada">
      <Gradientes />
      {POEIRA.filter((p) => p.pisca).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#fff" opacity={p.al} className="criacao-pisca" style={{ '--d': `${p.d}s`, '--atraso': `${-p.atraso}s` }} />
      ))}
      {CRUZES.map(([x, y, t], i) => (
        <g key={i} className="criacao-pisca" style={{ '--d': `${3.4 + i * 0.7}s`, '--atraso': `${-i * 1.3}s` }}>
          <ellipse cx={x} cy={y} rx={t * 1.6} ry={t * 0.14} fill="url(#criacao-halo)" />
          <ellipse cx={x} cy={y} rx={t * 0.14} ry={t * 1.6} fill="url(#criacao-halo)" />
          <circle cx={x} cy={y} r={t * 0.22} fill="#fff" />
        </g>
      ))}
      {/* ondas que saem do arquivo, devagar */}
      <circle cx={ARQ.x} cy={ARQ.y} r="170" fill="none" stroke="#fff" strokeWidth="1.6" className="criacao-onda" />
      <circle cx={ARQ.x} cy={ARQ.y} r="170" fill="none" stroke="#fff" strokeWidth="1.6" className="criacao-onda" style={{ animationDelay: '-3s' }} />
    </svg>
  )
}

/** Uma mão: a malha parada e, por cima, o que pisca e a centelha da ponta. */
function Mao({ lado }) {
  const m = MAOS[lado]
  const ponta = PONTA[lado]
  return (
    <div className={`criacao-mao criacao-mao-${lado}`} style={{ transformOrigin: `${pctX(m.pulso[0])} ${pctY(m.pulso[1])}` }}>
      <div className="criacao-respira" style={{ transformOrigin: `${pctX(m.pulso[0])} ${pctY(m.pulso[1])}` }}>
        <svg aria-hidden="true" viewBox={VIEWBOX} className="criacao-camada">
          {/* brilho das linhas: a mesma malha, larga e quase transparente */}
          <path d={m.brilho} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.05" />
          {m.faixas.map((f) => (
            <path key={f.al} d={f.d} fill="none" stroke="#dfe3ea" strokeWidth="1.9" strokeLinecap="round" opacity={f.al * 0.62} />
          ))}
          {m.nos.map((n, i) =>
            n.halo ? <circle key={`h${i}`} cx={n.x} cy={n.y} r={n.r * 3.4} fill="url(#criacao-halo)" opacity={n.al * 0.8} /> : null,
          )}
          {m.nos.map((n, i) => (
            <circle key={i} cx={n.x} cy={n.y} r={n.r} fill="#fff" opacity={n.al} />
          ))}
        </svg>
        <svg aria-hidden="true" viewBox={VIEWBOX} className="criacao-camada">
          {m.piscam.map((n, i) => (
            <circle key={i} cx={n.x} cy={n.y} r={n.r * 3} fill="url(#criacao-halo)" className="criacao-pisca" style={{ '--d': `${n.d}s`, '--atraso': `${-n.atraso}s` }} />
          ))}
          {/* a centelha na ponta do dedo */}
          <g className="criacao-raios" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
            {RAIOS[lado].map((d, i) => (
              <path key={i} d={d} strokeWidth={i < 2 ? 2.2 : 1.3} className={i < 2 ? 'criacao-ponte' : 'criacao-raio'} style={{ '--atraso': `${-((i * 0.37) % 1.6)}s`, '--d': `${1.3 + (i % 3) * 0.45}s` }} />
            ))}
          </g>
          <g className="criacao-centelha">
            <circle cx={ponta[0]} cy={ponta[1]} r="62" fill="url(#criacao-nucleo)" />
            <ellipse cx={ponta[0]} cy={ponta[1]} rx="95" ry="3" fill="url(#criacao-halo)" />
            <ellipse cx={ponta[0]} cy={ponta[1]} rx="3" ry="38" fill="url(#criacao-halo)" />
            <circle cx={ponta[0]} cy={ponta[1]} r="7" fill="#fff" />
          </g>
        </svg>
      </div>
    </div>
  )
}

/** O arquivo de vidro fosco, com espessura e o canto dobrado. */
function Arquivo({ tipo, giro }) {
  return (
    <div className="criacao-arquivo" style={{ left: pctX(ARQ.x), top: pctY(ARQ.y), '--w': `${(ARQ.w / VB.w) * 100}cqw` }}>
      <div className="criacao-arquivo-flutua">
        <div key={giro} className={`criacao-arquivo-corpo ${giro ? 'criacao-girar' : ''}`}>
          <svg viewBox="-8 -6 124 146" aria-hidden="true" className="criacao-arquivo-svg">
            <defs>
              <linearGradient id="criacao-vidro" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
                <stop offset="0.5" stopColor="#eef1f6" stopOpacity="0.2" />
                <stop offset="1" stopColor="#fff" stopOpacity="0.32" />
              </linearGradient>
              <linearGradient id="criacao-lado" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
                <stop offset="1" stopColor="#c3c9d3" stopOpacity="0.22" />
              </linearGradient>
              <linearGradient id="criacao-reflexo" x1="0" y1="0" x2="0.6" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
                <stop offset="0.3" stopColor="#fff" stopOpacity="0.12" />
                <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.75" stopColor="#fff" stopOpacity="0.14" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* espessura: a mesma folha, um pouco para trás e mais escura */}
            <path d="M9 4h63l29 29v96a8 8 0 0 1-8 8H9a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z" fill="url(#criacao-lado)" />
            {/* a face da frente */}
            <path d="M4 0h66l30 30v95a8 8 0 0 1-8 8H4a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z" fill="url(#criacao-vidro)" stroke="#fff" strokeOpacity="0.95" strokeWidth="2.2" />
            <path d="M4 0h66l30 30v95a8 8 0 0 1-8 8H4a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z" fill="url(#criacao-reflexo)" />
            {/* o canto dobrado */}
            {/* borda de dentro, mais fraca: dá a espessura do vidro */}
            <path d="M6 4.5h61.5l28 28v91.5a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V9.5a5 5 0 0 1 5-5z" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.2" />
            <path d="M70 0v22a8 8 0 0 0 8 8h22z" fill="#fff" fillOpacity="0.85" />
            {tipo ? null : (
              <g fill="#fff" fillOpacity="0.95">
                <rect x="14" y="52" width="58" height="6" rx="3" />
                <rect x="14" y="67" width="70" height="6" rx="3" />
                <rect x="14" y="82" width="70" height="6" rx="3" />
                <rect x="14" y="97" width="46" height="6" rx="3" />
              </g>
            )}
          </svg>
          {tipo ? <Glifo nome={tipo} className="criacao-arquivo-glifo" style={{ '--b': 'rgb(40 44 52 / 0.65)' }} /> : null}
        </div>
      </div>
    </div>
  )
}

/** Tema claro: a arte escolhida, em três camadas que se mexem como as do escuro. */
function CenaClara({ giro }) {
  const pos = (c) => ({ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, height: `${c.h}%` })
  return (
    <div aria-hidden="true" className="criacao-claro" style={{ aspectRatio: PROPORCAO }}>
      <div className="criacao-mao criacao-mao-esq">
        <div className="criacao-respira" style={{ transformOrigin: '0% 60%' }}>
          <img src={maoEsqClaro} alt="" loading="lazy" draggable={false} className="criacao-claro-img" style={pos(CAMADAS.maoEsq)} />
        </div>
      </div>
      <div className="criacao-mao criacao-mao-dir">
        <div className="criacao-respira" style={{ transformOrigin: '100% 30%' }}>
          <img src={maoDirClaro} alt="" loading="lazy" draggable={false} className="criacao-claro-img" style={pos(CAMADAS.maoDir)} />
        </div>
      </div>
      <div className="criacao-claro-arquivo" style={pos(CAMADAS.arquivo)}>
        <div className="criacao-arquivo-flutua">
          <img key={giro} src={arquivoClaro} alt="" loading="lazy" draggable={false} className={`criacao-claro-img inset-0 size-full ${giro ? 'criacao-girar' : ''}`} />
        </div>
      </div>
    </div>
  )
}

/** O palco inteiro (lado direito da abertura). */
export function PalcoCriacao({ className = '' }) {
  const inclinar = useInclinacao()
  const { navegar } = useRota()
  const [{ tipo, giro }, setEstado] = useState({ tipo: 0, giro: 0 })
  const [sobre, setSobre] = useState(false)
  return (
    <div
      ref={inclinar}
      className={`palco-criacao ${sobre ? 'criacao-sobre' : ''} ${className}`}
      onClick={() => setEstado((e) => ({ tipo: (e.tipo + 1) % TIPOS.length, giro: e.giro + 1 }))}
      onDragOver={(e) => {
        if (![...(e.dataTransfer?.types ?? [])].includes('Files')) return
        e.preventDefault()
        setSobre(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSobre(false)}
      onDrop={(e) => {
        e.preventDefault()
        setSobre(false)
        const lista = e.dataTransfer?.files
        if (!lista?.length) return
        entregar('converter', [...lista])
        navegar(CAMINHO_CONVERSOR)
      }}
    >
      <span aria-hidden="true" className="criacao-luz" style={{ left: pctX(ARQ.x), top: pctY(ARQ.y) }} />
      <div className="criacao-cena">
        <Fundo />
        <FundoVivo />
        <Mao lado="esq" />
        <Mao lado="dir" />
        <Arquivo tipo={TIPOS[tipo]} giro={giro} />
      </div>
      <CenaClara giro={giro} />
    </div>
  )
}
