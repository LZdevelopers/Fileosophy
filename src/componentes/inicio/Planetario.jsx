import { useEffect, useRef, useState } from 'react'
import { PAGINAS, caminhoDa, caminhoDaCategoria, categoriasComFerramentas, ferramentas, ferramentasDaCategoria } from '../../ferramentas/catalogo'
import { Link } from '../../nucleo/roteador'
import { inicio } from '../../textos'
import { Simbolo } from '../layout/Marca'
import { SeloCategoria } from '../ui'
import { CORES_3D } from './Glifo'
import { Bloco3D, useInclinacao } from './Objetos3D'

/*
 * Categorias como um planetário (página inicial, computador): "do caos ao
 * cosmos". Os cards entram espalhados e girados; conforme a página rola, a seção
 * fica presa na tela, as órbitas se desenham, o sol (o Atlas) acende e cada card
 * voa para a sua órbita. Formado, o sistema gira devagar em perspectiva, cada
 * planeta na sua velocidade (os de dentro mais rápidos). Mouse ou foco num
 * planeta: tudo para, a órbita dele acende na cor dele e as "luas" (as
 * ferramentas principais da categoria) aparecem num painel.
 *
 * As posições são calculadas a cada quadro e escritas direto no estilo (--x,
 * --y, --s, --prof, --rz), sem re-renderizar o React. Medidas em "unidades" de
 * um palco de 1200 × 540, escaladas pela largura real (k). Estilos em
 * estilos/planetario.css. Com "reduzir movimento": já formado e parado.
 */

const PALCO_L = 1200
const INCLINACAO = 0.33 // ry = rx × isto (o plano das órbitas visto de lado)
const ORBITAS_RX = [178, 248, 318, 388, 456, 524, 590]

/** Posições do caos: [x, y, giro] em unidades, a partir do centro do palco. */
const CAOS = [
  [-470, -150, -28],
  [-120, 170, 24],
  [360, -190, 36],
  [540, 120, -20],
  [-300, 200, 32],
  [140, -110, -42],
  [-580, 20, 16],
]

const ANGULO_DOURADO = Math.PI * (3 - Math.sqrt(5))
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Estrelinhas do fundo (fixas, iguais no servidor e no navegador). */
const ESTRELAS = Array.from({ length: 60 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453
  const b = Math.sin(i * 78.233) * 12345.6789
  return { x: (a - Math.floor(a)) * 100, y: (b - Math.floor(b)) * 100, r: 0.8 + ((i * 7) % 5) * 0.35, o: 0.25 + ((i * 3) % 4) * 0.15 }
})

/** As ferramentas que aparecem como luas: as populares primeiro, até 4. */
function luasDa(id) {
  const todas = ferramentasDaCategoria(id)
  return [...todas.filter((f) => f.popular), ...todas.filter((f) => !f.popular)].slice(0, 4)
}

/** Prévia: só com ?cosmos na URL (lido depois de montar, para não divergir do HTML pré-renderizado). */
export function usePreviaPlanetario() {
  const [ligada, setLigada] = useState(false)
  useEffect(() => {
    setLigada(new URLSearchParams(location.search).has('cosmos'))
  }, [])
  return ligada
}

export function Planetario() {
  const lista = categoriasComFerramentas()
  const total = ferramentas.length
  const rolagem = useRef(null)
  const palco = useRef(null)
  const planetas = useRef([])
  const orbitas = useRef([])
  const sol = useRef(null)
  const inclinar = useInclinacao()

  useEffect(() => {
    const el = palco.current
    const fora = rolagem.current
    if (!el || !fora) return undefined
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
    const n = lista.length
    const periodos = lista.map((_, i) => 46 + i * 11)
    const angulos = lista.map((_, i) => i * ANGULO_DOURADO + 0.6)
    let k = 1
    let velocidade = parado ? 0 : 1
    let progresso = parado ? 1 : 0
    let tempo = 0
    let anterior = performance.now()
    let quadro = 0
    let visivel = false
    let foco = -1

    const medir = () => {
      k = el.clientWidth / PALCO_L || 1
      el.style.setProperty('--k', k.toFixed(4))
    }
    medir()
    const observarTamanho = new ResizeObserver(medir)
    observarTamanho.observe(el)

    // Progresso da rolagem: 0 quando o topo da seção chega a 35% da tela; 1 perto do fim do trecho preso.
    const alvoDaRolagem = () => {
      if (parado) return 1
      const r = fora.getBoundingClientRect()
      const percurso = Math.max(1, fora.offsetHeight - innerHeight * 0.9)
      return limitar((innerHeight * 0.35 - r.top) / percurso)
    }

    const desenhar = (agora) => {
      const dt = Math.min(0.05, Math.max(0, (agora - anterior) / 1000))
      anterior = agora
      const alvoVel = parado || foco >= 0 ? 0 : 1
      velocidade += (alvoVel - velocidade) * Math.min(1, dt * 5)
      tempo += dt * velocidade
      progresso += (alvoDaRolagem() - progresso) * Math.min(1, dt * 7)

      // As órbitas e o sol aparecem um pouco antes dos planetas chegarem.
      const anel = suave(limitar(progresso / 0.55))
      for (let i = 0; i < n; i++) {
        const o = orbitas.current[i]
        if (!o) continue
        const d = limitar(anel * 1.15 - i * 0.025)
        o.style.strokeDashoffset = String(1 - d)
        o.style.opacity = Math.min(1, d * 3).toFixed(3)
      }
      if (sol.current) sol.current.style.setProperty('--aceso', anel.toFixed(3))

      for (let i = 0; i < n; i++) {
        const p = planetas.current[i]
        if (!p) continue
        const rx = ORBITAS_RX[i]
        const th = angulos[i] + (tempo * 2 * Math.PI) / periodos[i]
        const ox = rx * Math.cos(th)
        const oy = rx * INCLINACAO * Math.sin(th)
        const prof = (Math.sin(th) + 1) / 2 // 0 atrás, 1 na frente
        // cada planeta tem a sua janela, um pouco depois do anterior
        const e = suave(limitar((progresso - 0.08 - i * 0.045) / 0.5))
        const [cx, cy, cr] = CAOS[i % CAOS.length]
        const deriva = (1 - e) * 14
        const x = cx + (ox - cx) * e + Math.sin(agora / 1300 + i) * deriva
        const y = cy + (oy - cy) * e + Math.cos(agora / 1700 + i * 2) * deriva
        const s = 0.78 + (0.82 + 0.18 * prof - 0.78) * e
        const pf = 0.55 + (prof - 0.55) * e
        p.style.setProperty('--x', (x * k).toFixed(1))
        p.style.setProperty('--y', (y * k).toFixed(1))
        p.style.setProperty('--s', s.toFixed(3))
        p.style.setProperty('--rz', (cr * (1 - e)).toFixed(1))
        p.style.setProperty('--prof', pf.toFixed(3))
        p.style.zIndex = String(Math.round(pf * 200) + (oy >= 0 || e < 0.5 ? 10 : 0))
        p.dataset.h = x < -380 ? 'esq' : x > 380 ? 'dir' : 'meio'
        p.dataset.v = y > 20 ? 'cima' : 'baixo'
      }
      quadro = visivel ? requestAnimationFrame(desenhar) : 0
    }

    const observarTela = new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting
      if (visivel && !quadro) {
        anterior = performance.now()
        quadro = requestAnimationFrame(desenhar)
      }
    })
    observarTela.observe(fora)
    desenhar(performance.now())

    // Pausa: mouse ou foco do teclado num planeta (ou no painel dele).
    const acender = (i) => {
      foco = i
      orbitas.current.forEach((o, j) => o?.classList.toggle('acesa', j === i))
      el.dataset.foco = i >= 0 ? '1' : ''
    }
    const tirar = []
    planetas.current.forEach((p, i) => {
      if (!p) return
      const entrar = () => acender(i)
      const sair = (e) => {
        if (e.type === 'focusout' && p.contains(e.relatedTarget)) return
        if (e.type === 'pointerleave' && p.contains(document.activeElement)) return
        acender(-1)
      }
      p.addEventListener('pointerenter', entrar)
      p.addEventListener('focusin', entrar)
      p.addEventListener('pointerleave', sair)
      p.addEventListener('focusout', sair)
      tirar.push(() => {
        p.removeEventListener('pointerenter', entrar)
        p.removeEventListener('focusin', entrar)
        p.removeEventListener('pointerleave', sair)
        p.removeEventListener('focusout', sair)
      })
    })

    return () => {
      cancelAnimationFrame(quadro)
      quadro = 0
      visivel = false
      observarTamanho.disconnect()
      observarTela.disconnect()
      tirar.forEach((f) => f())
    }
  }, [lista.length])

  return (
    <section aria-labelledby="titulo-planetario" className="planetario relative isolate hidden lg:block">
      <div ref={rolagem} className="planetario-rolagem">
        <div ref={inclinar} className="planetario-preso mx-auto flex w-full max-w-[84rem] flex-col items-center px-8 text-center">
          <h2 id="titulo-planetario" className="max-w-3xl text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
            {inicio.categorias.titulo}
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-suave lg:text-[1.0625rem]">{inicio.categorias.texto}</p>

          <div ref={palco} className="planetario-palco">
            {/* Estrelas e órbitas (atrás de tudo), no mesmo sistema de unidades do palco. */}
            <svg aria-hidden="true" className="planetario-ceu" viewBox="-600 -270 1200 540" preserveAspectRatio="xMidYMid meet">
              {ESTRELAS.map((e, i) => (
                <circle key={i} cx={(e.x * 14 - 700).toFixed(1)} cy={(e.y * 6.4 - 320).toFixed(1)} r={e.r.toFixed(2)} opacity={e.o.toFixed(2)} className="planetario-estrela" />
              ))}
              {ORBITAS_RX.slice(0, lista.length).map((rx, i) => (
                <ellipse
                  key={i}
                  ref={(o) => (orbitas.current[i] = o)}
                  cx="0"
                  cy="0"
                  rx={rx}
                  ry={rx * INCLINACAO}
                  pathLength="1"
                  className="planetario-orbita"
                  style={{ '--cor': (CORES_3D[lista[i].id] ?? CORES_3D.documentos)[0] }}
                />
              ))}
            </svg>

            {/* O sol: o Atlas, que carrega o mundo (e leva a todas as ferramentas). */}
            <div ref={sol} className="planetario-sol">
              <Link para={PAGINAS.ferramentas} className="planetario-sol-link" aria-label={inicio.categorias.quantas(total)}>
                <span aria-hidden="true" className="planetario-sol-coroa" />
                <span aria-hidden="true" className="planetario-sol-corpo">
                  <Simbolo altura={46} className="!text-[#2a1703]" />
                </span>
                <span aria-hidden="true" className="planetario-sol-rotulo">
                  {inicio.categorias.quantas(total)}
                </span>
              </Link>
            </div>

            <ul className="planetario-sistema">
              {lista.map((c, i) => {
                const quantas = inicio.categorias.quantas(ferramentasDaCategoria(c.id).length)
                return (
                  <li key={c.id} ref={(p) => (planetas.current[i] = p)} className="planeta" style={{ '--cor': (CORES_3D[c.id] ?? CORES_3D.documentos)[1] }}>
                    <Link para={caminhoDaCategoria(c)} aria-label={`${c.nome}: ${quantas}`} className="bloco3d-link cosmos-card planeta-link">
                      <span aria-hidden="true" className="planeta-luasinhas">
                        <span />
                        <span />
                        <span />
                      </span>
                      <Bloco3D cor={c.id} rotulo={c.nome} tamanho="var(--planeta)" rot={[12, 0, 0]} atraso={i * 0.8} amp={6} />
                      <span aria-hidden="true" className="planeta-conta">
                        {quantas}
                      </span>
                    </Link>
                    <div className="planeta-painel">
                      <ul className="planeta-luas" aria-label={c.nome}>
                        {luasDa(c.id).map((f) => (
                          <li key={f.slug}>
                            <Link para={caminhoDa(f)} title={f.resumo} className="planeta-lua">
                              <SeloCategoria categoria={c.id} icone={f.icone} tamanho="pp" className="!rounded-full" />
                              {f.nome}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
