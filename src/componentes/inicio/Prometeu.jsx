import { useEffect, useId, useRef } from 'react'
import { Bloco3D, Faisca, useInclinacao } from './Objetos3D'
import estatua from './prometeu.webp'

/*
 * Seção das ferramentas: Prometeu entrega o fogo, e dele saem as ferramentas.
 * O titã tirou o fogo dos deuses (o poder antes inacessível) e o pôs nas mãos
 * das pessoas; aqui o fogo vira os ícones das ferramentas.
 *
 * Camadas, de trás para a frente: luz de estúdio, trilhas de luz, pedestal,
 * estátua (imagem recortada), fogo (SVG com brilho) e os ícones 3D (os mesmos
 * blocos do resto da página), que saem do fogo num arco quando a cena aparece
 * e depois flutuam. Tudo em % e cqw de um palco quadrado: no celular a cena
 * só encolhe, nada sai dela.
 */

/** Onde fica o fogo (o meio dele), em % do palco: nas mãos da estátua. */
const FOGO = { x: 63, y: 36 }

/** Os ícones, em % do palco (o meio de cada um); t = largura em % do palco. */
const ICONES = [
  { cor: 'audio', x: 31, y: 40, t: 8.5, rot: [8, 22, 10], atraso: 0.4 },
  { cor: 'video', x: 40, y: 23, t: 10.5, rot: [8, 18, -8], atraso: 1.6 },
  { cor: 'documentos', x: 54, y: 17.5, t: 11, rot: [6, -8, 4], atraso: 2.6 },
  { cor: 'pasta', glifo: 'pasta', x: 50, y: 30, t: 14, rot: [10, -10, -2], atraso: 0, amp: 9, duracao: 7 },
  { cor: 'pdf', x: 72, y: 15.5, t: 9, rot: [8, -20, 8], atraso: 3.4 },
  { cor: 'imagem', x: 76, y: 33, t: 8, rot: [8, -22, -6], atraso: 1 },
]

/** Lascas de arquivo (vidro), soltas no ar em volta dos ícones. */
const LASCAS = [
  { x: 30, y: 29, t: 3.4, r: -14, atraso: 0.8, c: '#a78bfa' },
  { x: 40, y: 39.5, t: 4, r: 12, atraso: 2.2, c: '#c4b5fd' },
  { x: 37, y: 50, t: 2.8, r: -8, atraso: 3.1, c: '#7dd3fc' },
  { x: 28, y: 52.5, t: 1.6, r: 20, atraso: 1.4, c: '#93c5fd' },
  { x: 80, y: 21, t: 3.4, r: -18, atraso: 0.2, c: '#c4b5fd' },
  { x: 69.5, y: 25, t: 2, r: 10, atraso: 2.8, c: '#fcd34d' },
]

/** Liga `data-aceso` no elemento quando ele aparece na tela (uma vez). */
function useAcender() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const obs = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        el.setAttribute('data-aceso', '')
        obs.disconnect()
      },
      { threshold: 0.3 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return ref
}

/** O fogo nas mãos: chama azul por fora, dourada no meio, núcleo branco. */
function Fogo() {
  const id = useId().replace(/:/g, '')
  return (
    <span aria-hidden="true" className="prometeu-fogo" style={{ left: `${FOGO.x}%`, top: `${FOGO.y}%` }}>
      <span className="prometeu-fogo-halo" />
      <svg viewBox="0 0 100 140" className="prometeu-fogo-chamas">
        <defs>
          <linearGradient id={`${id}a`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#bfe3ff" />
            <stop offset="0.45" stopColor="#4aa8ff" />
            <stop offset="1" stopColor="#2f6bff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#fff6dc" />
            <stop offset="0.5" stopColor="#ffc163" />
            <stop offset="1" stopColor="#ff8a1f" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="chama chama-azul">
          <path
            d="M50 136C22 132 10 108 20 84c7-17 3-31 12-48 2 17 12 22 15 10 3-15 9-29 6-44 17 18 30 44 28 70 9-9 10-19 8-27 9 14 11 33 3 50-6 21-20 30-42 31z"
            fill={`url(#${id}a)`}
          />
        </g>
        <g className="chama chama-ouro">
          <path d="M50 134c-17-3-25-17-20-34 4-12 2-22 9-33 1 12 8 15 10 6 2-10 7-18 5-28 12 13 20 31 18 49 6-6 6-13 5-18 6 10 7 23 2 34-5 15-14 23-29 24z" fill={`url(#${id}b)`} />
        </g>
        <ellipse className="chama chama-nucleo" cx="50" cy="110" rx="17" ry="22" fill="#fffaf0" />
      </svg>
    </span>
  )
}

/** Trilhas de luz em espiral, saindo do fogo e girando em volta da estátua. */
function Trilhas() {
  const id = useId().replace(/:/g, '')
  const azul = `url(#${id}azul)`
  const ouro = `url(#${id}ouro)`
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="prometeu-trilhas">
      <defs>
        <linearGradient id={`${id}azul`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe0ff" />
          <stop offset="0.6" stopColor="#4c8dff" />
          <stop offset="1" stopColor="#4c8dff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}ouro`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0" />
          <stop offset="0.4" stopColor="#ffcf7a" />
          <stop offset="1" stopColor="#fff2d6" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      {/* a volta grande, por trás da estátua */}
      <path className="trilha" d="M62 38C48 31 30 33 27 43s14 18 33 20 22 6 14 11" stroke={azul} strokeWidth="0.4" />
      <path className="trilha trilha-fina" d="M61 41C47 39 34 44 35 51s16 9 28 9 17 3 14 7" stroke={azul} strokeWidth="0.22" />
      {/* subindo do fogo para o alto, por onde os ícones saem */}
      <path className="trilha" d="M64 33c-3-9 3-17 11-21s9-6 8-9" stroke={ouro} strokeWidth="0.32" />
      <path className="trilha trilha-fina" d="M60 34C52 26 41 26 35 33" stroke={ouro} strokeWidth="0.22" />
      {/* pontos de luz correndo pelas trilhas */}
      <path className="trilha-pontos" d="M62 38C48 31 30 33 27 43s14 18 33 20 22 6 14 11" />
      <path className="trilha-pontos" d="M64 33c-3-9 3-17 11-21s9-6 8-9" />
    </svg>
  )
}

/** Pedestal redondo de dois andares, com um anel de luz no de cima. */
function Pedestal() {
  return (
    <span aria-hidden="true" className="prometeu-pedestal">
      <span className="cilindro" style={{ '--x': '15%', '--w': '70%', '--y': '84%', '--h': '10cqw', '--lado': '3.4cqw' }} />
      <span className="cilindro" style={{ '--x': '25%', '--w': '50%', '--y': '80.8%', '--h': '7.1cqw', '--lado': '2.6cqw' }} />
      <span className="prometeu-pedestal-anel" />
    </span>
  )
}

/** A cena inteira (lado esquerdo da seção das ferramentas). */
export function CenaPrometeu() {
  const inclinar = useInclinacao()
  const acender = useAcender()
  return (
    <div
      ref={(el) => {
        inclinar.current = el
        acender.current = el
      }}
      className="palco-prometeu relative mx-auto aspect-square w-full max-w-[36rem]"
    >
      <span aria-hidden="true" className="prometeu-luz" />
      <Trilhas />
      <Pedestal />
      <img src={estatua} alt="" aria-hidden="true" draggable={false} className="prometeu-estatua" />
      <Fogo />
      {LASCAS.map((l, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="prometeu-lasca"
          style={{ left: `${l.x}%`, top: `${l.y}%`, '--t': `${l.t}cqw`, '--r': `${l.r}deg`, '--c': l.c, '--atraso': `${-l.atraso}s` }}
        />
      ))}
      {ICONES.map((c, i) => (
        <span
          key={c.cor}
          className="prometeu-sai"
          style={{
            left: `${c.x}%`,
            top: `${c.y}%`,
            '--dx': `${FOGO.x - c.x}cqw`,
            '--dy': `${FOGO.y - c.y}cqw`,
            '--atraso-sai': `${0.15 + i * 0.12}s`,
          }}
        >
          <Bloco3D cor={c.cor} glifo={c.glifo ?? c.cor} tamanho={`${c.t}cqw`} rot={c.rot} atraso={c.atraso} amp={c.amp ?? 6} duracao={c.duracao ?? 6} sombra={false} />
        </span>
      ))}
      <Faisca className="top-[9%] left-[63%] !text-white/70" atraso={0.6} tamanho={10} />
      <Faisca className="top-[56%] left-[60%] !text-white/60" atraso={1.9} tamanho={8} />
      <Faisca className="top-[44%] left-[24%] !text-white/50" atraso={2.7} tamanho={7} />
    </div>
  )
}
