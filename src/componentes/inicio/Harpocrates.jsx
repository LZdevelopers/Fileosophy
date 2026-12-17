import { useId } from 'react'
import { Bloco3D, Faisca, useInclinacao } from './Objetos3D'
import estatua from './harpocrates.webp'

/*
 * Seção da privacidade: Harpócrates, o deus do silêncio, com o dedo nos lábios
 * e a mão sobre uma redoma de vidro que guarda o escudo (o mesmo ícone de
 * segurança do resto do site). O segredo dos seus arquivos fica com você.
 *
 * Camadas, de trás para a frente (como a cena de Prometeu): luz radial,
 * pedestal redondo de dois andares com um anel de luz, a estátua (imagem
 * recortada, feita por dev/gerar-harpocrates.mjs), a redoma (brilho, anéis
 * geométricos, o escudo e o vidro) e as faíscas. A redoma fica na frente do
 * manto, como na arte, com a mão da estátua pousada no topo dela. Tudo em %
 * e cqw de um palco quadrado: no celular a cena só encolhe. Sem painel de
 * fundo: no tema claro a cena fica direto na página branca.
 */

/** A redoma, em % do palco: o centro e o diâmetro (casam com a mão da estátua). */
const REDOMA = { x: 61, y: 49.4, d: 23 }

/** A metade da frente do anel inclinado (elipse 92×22 girada -16°), de ponta a ponta. */
const FRENTE = 'M-88.4 25.4A92 22 -16 0 0 88.4-25.4'

/** Emblemas geométricos em volta da redoma: posição em raios a partir do centro dela. */
const EMBLEMAS = [
  { x: 0.92, y: -0.98, t: 3.4, atraso: 0 },
  { x: 1.12, y: 0.52, t: 2.8, atraso: 1.7 },
  { x: -0.62, y: 1.12, t: 2.4, atraso: 3.1 },
  // em cima do emblema que a arte tinha no manto (o recorte não o apaga)
  { x: -0.9, y: -0.63, t: 3.8, atraso: 4.2 },
]

/** Pontos de luz que sobem da redoma (em % do palco). */
const PONTOS = [
  { x: 52, y: 41, r: 0.35, atraso: 0 },
  { x: 67, y: 36, r: 0.28, atraso: 1.1 },
  { x: 71, y: 49, r: 0.42, atraso: 2.3 },
  { x: 64, y: 60, r: 0.3, atraso: 3.2 },
  { x: 55, y: 58, r: 0.25, atraso: 0.6 },
  { x: 73, y: 42, r: 0.22, atraso: 2.8 },
  { x: 49, y: 50, r: 0.3, atraso: 1.8 },
]

/** Pedestal redondo de dois andares; o anel de luz contorna a base do andar de cima. */
function Pedestal() {
  return (
    <span aria-hidden="true" className="harpo-pedestal">
      <span className="cilindro" style={{ '--x': '13%', '--w': '60%', '--y': '86.8%', '--h': '10.5cqw', '--lado': '3.6cqw' }} />
      <span className="harpo-anel" />
      <span className="cilindro" style={{ '--x': '20%', '--w': '46%', '--y': '81.5%', '--h': '7.8cqw', '--lado': '3cqw' }} />
    </span>
  )
}

/** Um emblema: círculo com um triângulo e um hexágono dentro, girando devagar. */
function Emblema({ x, y, t, atraso }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-10 -10 20 20"
      className="harpo-emblema"
      style={{ '--ex': x, '--ey': y, '--t': `${t}cqw`, '--atraso': `${-atraso}s` }}
    >
      <circle r="9" className="disco" />
      <circle r="6.2" className="fino" />
      <path d="M0-6.2 5.37 3.1h-10.74z" />
      <path d="M0 6.2-5.37-3.1h10.74z" className="fino" />
      <circle r="1.4" className="cheio" />
    </svg>
  )
}

/** A redoma de vidro com o escudo dentro e os anéis em volta. */
function Redoma() {
  const id = useId().replace(/:/g, '')
  return (
    <span
      aria-hidden="true"
      className="harpo-redoma"
      style={{ left: `${REDOMA.x}%`, top: `${REDOMA.y}%`, width: `${REDOMA.d}%` }}
    >
      <span className="redoma-brilho" />
      {/* anéis de trás (a metade de cima de cada elipse fica atrás da redoma) */}
      <svg viewBox="-100 -100 200 200" className="redoma-aneis">
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopOpacity="0" style={{ stopColor: 'var(--anel)' }} />
            <stop offset="0.5" style={{ stopColor: 'var(--anel)' }} />
            <stop offset="1" stopOpacity="0" style={{ stopColor: 'var(--anel)' }} />
          </linearGradient>
        </defs>
        <ellipse rx="92" ry="22" transform="rotate(-16)" stroke={`url(#${id}a)`} className="anel-fino" />
        <g className="anel-gira">
          <circle r="74" className="anel-tracejado" />
          <polygon points="0,-66 57.2,33 -57.2,33" className="anel-geo" />
          <polygon points="0,66 57.2,-33 -57.2,-33" className="anel-geo" />
        </g>
      </svg>
      <span className="redoma-miolo">
        <Bloco3D cor="escudo" glifo="escudo" tamanho="8.2cqw" rot={[10, -16, 0]} amp={5} duracao={6} sombra={false} />
      </span>
      <span className="redoma-vidro" />
      {/* anel da frente: a metade de baixo da elipse passa na frente do vidro, com um ponto de luz correndo */}
      <svg viewBox="-100 -100 200 200" className="redoma-aneis">
        <path d={FRENTE} stroke={`url(#${id}a)`} className="anel-frente" />
        <circle r="2.4" className="anel-ponto">
          <animateMotion dur="5s" repeatCount="indefinite" path={FRENTE} />
        </circle>
      </svg>
      {EMBLEMAS.map((e, i) => (
        <Emblema key={i} {...e} />
      ))}
    </span>
  )
}

/** A cena inteira (lado esquerdo da seção da privacidade). */
export function CenaHarpocrates() {
  const ref = useInclinacao()
  return (
    <div ref={ref} className="palco-harpo relative mx-auto aspect-square w-full max-w-[36rem]">
      <span aria-hidden="true" className="harpo-luz" />
      <Pedestal />
      <img src={estatua} alt="" aria-hidden="true" draggable={false} width="301" height="599" className="harpo-estatua" />
      <Redoma />
      <svg aria-hidden="true" viewBox="0 0 100 100" className="harpo-pontos">
        {PONTOS.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} style={{ '--atraso': `${-p.atraso}s` }} />
        ))}
      </svg>
      <Faisca className="top-[30%] left-[72%]" atraso={0.4} tamanho={11} />
      <Faisca className="top-[62%] left-[74%]" atraso={1.9} tamanho={8} />
      <Faisca className="top-[14%] left-[22%]" atraso={2.8} tamanho={9} />
    </div>
  )
}
