/*
 * O cosmos atrás das categorias (página inicial): as esferas celestes de um
 * astrolábio. Órbitas inclinadas, os círculos do astrolábio, meridianos e nós
 * de luz, em traço fino dourado sobre uma névoa azul. No tema escuro é SVG
 * (cores em variáveis de estilos/cosmos.css); no claro, uma ilustração
 * (cosmos-claro.webp), porque o traço fino some sobre o branco. Fica atrás dos
 * cards, sem receber clique.
 *
 * O desenho é feito numa tela de 1600 × 640 com o centro em (800, 320), que o
 * CSS alinha com o meio da fileira de cards.
 */

import cosmosClaro from './cosmos-claro.webp'

const CX = 800
const CY = 320

/** Órbitas: semieixos e inclinação (graus). A primeira é a principal, onde os cards se apoiam. */
const ORBITAS = [
  { rx: 660, ry: 150, rot: -2 },
  { rx: 600, ry: 108, rot: 2.5 },
  { rx: 540, ry: 196, rot: -4 },
  { rx: 470, ry: 70, rot: 1 },
]

/** Ponto de uma órbita no ângulo dado (graus; 90 = embaixo). */
function pontoNa({ rx, ry, rot }, graus) {
  const t = (graus * Math.PI) / 180
  const r = (rot * Math.PI) / 180
  const x = rx * Math.cos(t)
  const y = ry * Math.sin(t)
  return [CX + x * Math.cos(r) - y * Math.sin(r), CY + x * Math.sin(r) + y * Math.cos(r)]
}

/** Nós de luz sobre as órbitas: [órbita, ângulo, tamanho]. Os de cima e de baixo aparecem entre os cards. */
const NOS = [
  [0, 206, 1.2], [0, 252, 1], [0, 300, 0.9], [0, 128, 1], [0, 64, 0.8], [0, 99, 0.7],
  [1, 232, 0.8], [1, 318, 1], [1, 112, 0.9],
  [2, 222, 0.9], [2, 276, 0.7], [2, 150, 1.1], [2, 36, 0.9], [2, 84, 0.8],
  [3, 248, 0.7], [3, 300, 0.8], [3, 96, 0.9],
].map(([o, g, t], i) => {
  const [x, y] = pontoNa(ORBITAS[o], g)
  return { x, y, t, atraso: (i * 0.73) % 5 }
})

/** Estrelinhas soltas no fundo (posições fixas, para o HTML pré-renderizado ser igual ao do navegador). */
const ESTRELAS = Array.from({ length: 46 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453
  const b = Math.sin(i * 78.233) * 12345.6789
  const fa = a - Math.floor(a)
  const fb = b - Math.floor(b)
  return { x: 120 + fa * 1360, y: 40 + fb * 560, r: 0.6 + ((i * 7) % 5) * 0.22, o: 0.25 + ((i * 3) % 4) * 0.12 }
})

/** Marcos de luz nas pontas do eixo, como no astrolábio. */
const MARCOS = [
  [CX - 690, CY],
  [CX + 690, CY],
]

const traco = { vectorEffect: 'non-scaling-stroke' }

export function CenarioCosmos() {
  return (
    <div aria-hidden="true" className="cosmos-cenario">
      <svg viewBox="0 0 1600 640" preserveAspectRatio="xMidYMid slice" className="block size-full overflow-visible">
        <defs>
          <radialGradient id="cosmos-nevoa" cx="50%" cy="50%" r="50%">
            <stop offset="0%" style={{ stopColor: 'var(--cosmos-azul)', stopOpacity: 'var(--cosmos-nevoa)' }} />
            <stop offset="55%" style={{ stopColor: 'var(--cosmos-azul)', stopOpacity: 'calc(var(--cosmos-nevoa) * 0.55)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--cosmos-azul)', stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id="cosmos-miolo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" style={{ stopColor: 'var(--cosmos-miolo)', stopOpacity: 'var(--cosmos-brilho)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--cosmos-miolo)', stopOpacity: 0 }} />
          </radialGradient>
          <linearGradient id="cosmos-traco" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0">
            <stop offset="0%" style={{ stopColor: 'var(--cosmos-ouro)', stopOpacity: 0 }} />
            <stop offset="18%" style={{ stopColor: 'var(--cosmos-ouro)' }} />
            <stop offset="42%" style={{ stopColor: 'var(--cosmos-azul-traco)' }} />
            <stop offset="58%" style={{ stopColor: 'var(--cosmos-azul-traco)' }} />
            <stop offset="82%" style={{ stopColor: 'var(--cosmos-ouro)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--cosmos-ouro)', stopOpacity: 0 }} />
          </linearGradient>
          <radialGradient id="cosmos-no" cx="50%" cy="50%" r="50%">
            <stop offset="0%" style={{ stopColor: 'var(--cosmos-ouro-vivo)', stopOpacity: 0.9 }} />
            <stop offset="40%" style={{ stopColor: 'var(--cosmos-ouro-vivo)', stopOpacity: 0.35 }} />
            <stop offset="100%" style={{ stopColor: 'var(--cosmos-ouro-vivo)', stopOpacity: 0 }} />
          </radialGradient>
          {/* Some nas bordas e, mais ainda, no alto, para não brigar com o título e o texto. */}
          <radialGradient id="cosmos-esmaecer" cx="50%" cy="54%" r="50%">
            <stop offset="55%" stopColor="#fff" />
            <stop offset="100%" stopColor="#000" />
          </radialGradient>
          <mask id="cosmos-mascara" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1800" height="840">
            <rect x="-100" y="-100" width="1800" height="840" fill="url(#cosmos-esmaecer)" />
          </mask>
          <linearGradient id="cosmos-alto" gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="640">
            <stop offset="0%" stopColor="#000" />
            <stop offset="18%" stopColor="#fff" />
            <stop offset="85%" stopColor="#fff" />
            <stop offset="100%" stopColor="#000" />
          </linearGradient>
          <mask id="cosmos-mascara-alto" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1800" height="840">
            <rect x="-100" y="-100" width="1800" height="840" fill="url(#cosmos-alto)" />
          </mask>
        </defs>

        {/* Névoa azul e o brilho do centro. */}
        <ellipse cx={CX} cy={CY + 6} rx="640" ry="230" fill="url(#cosmos-nevoa)" />
        <ellipse cx={CX - 330} cy={CY + 40} rx="300" ry="150" fill="url(#cosmos-nevoa)" opacity="0.7" />
        <ellipse cx={CX + 360} cy={CY - 30} rx="320" ry="150" fill="url(#cosmos-nevoa)" opacity="0.7" />
        <ellipse cx={CX} cy={CY} rx="300" ry="170" fill="url(#cosmos-miolo)" />

        <g className="cosmos-estrelas">
          {ESTRELAS.map((e, i) => (
            <circle key={i} cx={e.x.toFixed(1)} cy={e.y.toFixed(1)} r={e.r.toFixed(2)} opacity={e.o.toFixed(2)} />
          ))}
        </g>

        <g mask="url(#cosmos-mascara-alto)">
        <g mask="url(#cosmos-mascara)" fill="none" stroke="url(#cosmos-traco)" strokeWidth="1" className="cosmos-linhas">
          {/* Meridianos e eixos do astrolábio. */}
          <circle cx={CX - 170} cy={CY + 10} r="275" style={traco} opacity="0.55" />
          <circle cx={CX + 170} cy={CY + 10} r="275" style={traco} opacity="0.55" />
          <ellipse cx={CX} cy={CY} rx="215" ry="280" style={traco} opacity="0.4" />
          <line x1={CX - 760} y1={CY} x2={CX + 760} y2={CY} style={traco} opacity="0.7" />
          <line x1={CX} y1={CY - 290} x2={CX} y2={CY + 290} style={traco} opacity="0.5" />
          <line x1={CX - 250} y1={CY - 250} x2={CX + 250} y2={CY + 250} style={traco} opacity="0.4" />
          <line x1={CX + 250} y1={CY - 250} x2={CX - 250} y2={CY + 250} style={traco} opacity="0.4" />

          {/* O astrolábio: círculos concêntricos e a escala, girando devagar. */}
          <g className="cosmos-astrolabio">
            <circle cx={CX} cy={CY} r="82" style={traco} opacity="0.6" />
            <circle cx={CX} cy={CY} r="128" style={traco} opacity="0.55" />
            <circle cx={CX} cy={CY} r="184" style={traco} opacity="0.5" />
            <circle cx={CX} cy={CY} r="196" strokeWidth="5" strokeDasharray="1 11.3" opacity="0.4" />
            <circle cx={CX} cy={CY} r="236" style={traco} opacity="0.35" strokeDasharray="2 6" />
            <circle cx={CX + 184} cy={CY} r="3" fill="var(--cosmos-ouro-vivo)" stroke="none" />
            <circle cx={CX - 128} cy={CY} r="2.4" fill="var(--cosmos-ouro-vivo)" stroke="none" />
          </g>

          {/* As órbitas, e uma luz que corre na principal. */}
          {ORBITAS.map((o, i) => (
            <ellipse key={i} cx={CX} cy={CY} rx={o.rx} ry={o.ry} transform={`rotate(${o.rot} ${CX} ${CY})`} style={traco} opacity={i === 0 ? 0.85 : 0.6} />
          ))}
          <ellipse
            cx={CX}
            cy={CY}
            rx={ORBITAS[0].rx}
            ry={ORBITAS[0].ry}
            transform={`rotate(${ORBITAS[0].rot} ${CX} ${CY})`}
            pathLength="1000"
            strokeWidth="2"
            strokeDasharray="70 930"
            className="cosmos-cometa"
            stroke="var(--cosmos-ouro-vivo)"
          />
          <ellipse
            cx={CX}
            cy={CY}
            rx={ORBITAS[2].rx}
            ry={ORBITAS[2].ry}
            transform={`rotate(${ORBITAS[2].rot} ${CX} ${CY})`}
            pathLength="1000"
            strokeWidth="1.5"
            strokeDasharray="40 960"
            className="cosmos-cometa cosmos-cometa-2"
            stroke="var(--cosmos-azul-traco)"
          />
        </g>
        </g>

        {/* Nós de luz. */}
        <g>
          {NOS.map((n, i) => (
            <g key={i} className="cosmos-no" style={{ '--atraso': `${-n.atraso}s` }}>
              <circle cx={n.x.toFixed(1)} cy={n.y.toFixed(1)} r={(11 * n.t).toFixed(1)} fill="url(#cosmos-no)" />
              <circle cx={n.x.toFixed(1)} cy={n.y.toFixed(1)} r={(2.6 * n.t).toFixed(2)} fill="var(--cosmos-ouro-vivo)" />
            </g>
          ))}
          {MARCOS.map(([x, y], i) => (
            <g key={i} className="cosmos-marco">
              <circle cx={x} cy={y} r="26" fill="url(#cosmos-no)" />
              <circle cx={x} cy={y} r="13" fill="none" stroke="var(--cosmos-ouro)" strokeWidth="1" opacity="0.6" style={traco} />
              <path d={`M${x} ${y - 15}L${x + 2.2} ${y - 2.2}L${x + 15} ${y}L${x + 2.2} ${y + 2.2}L${x} ${y + 15}L${x - 2.2} ${y + 2.2}L${x - 15} ${y}L${x - 2.2} ${y - 2.2}Z`} fill="var(--cosmos-ouro-vivo)" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}

/**
 * Os dois cenários: no escuro, o desenho em SVG (com movimento); no claro, a
 * ilustração cosmos-claro.webp, que aparece bem sobre o branco. O CSS mostra um
 * ou outro pelo tema; a imagem é "lazy" e escondida no escuro, então só baixa
 * no tema claro.
 */
export function CenariosCosmos() {
  return (
    <>
      <CenarioCosmos />
      <div aria-hidden="true" className="cosmos-cenario cosmos-cenario-claro">
        <img src={cosmosClaro} alt="" width="1344" height="756" loading="lazy" decoding="async" className="block size-full" />
      </div>
    </>
  )
}
