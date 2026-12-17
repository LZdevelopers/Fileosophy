import { useEffect, useRef, useState } from 'react'
import { PAGINAS, caminhoDa, caminhoDaCategoria, categoriasComFerramentas, ferramentas, ferramentasDaCategoria } from '../../ferramentas/catalogo'
import { Link } from '../../nucleo/roteador'
import { inicio, produto } from '../../textos'
import { Simbolo } from '../layout/Marca'
import { SeloCategoria } from '../ui'
import { CORES_3D } from './Glifo'
import { Bloco3D, useInclinacao } from './Objetos3D'

/*
 * Categorias como um planetário (página inicial, computador): no centro, o
 * Fileosophy (o Atlas num sol dourado); em volta, as 7 categorias numa mesma
 * órbita, igualmente espaçadas, girando devagar em perspectiva (as da frente
 * maiores, as de trás passam atrás do sol). Mouse ou foco numa categoria: tudo
 * para, a órbita acende na cor dela e aparecem as ferramentas principais.
 *
 * Desempenho: a cada quadro só se escreve `transform` e `opacity` de cada
 * planeta (a placa de vídeo move as camadas sem recalcular o estilo dos blocos
 * 3D) e o z-index só quando muda. Medidas em "unidades" de um palco de
 * 1200 × 540, escaladas pela largura real (k). Estilos em estilos/planetario.css.
 * Com "reduzir movimento": parado.
 */

const PALCO_L = 1200
const ORBITA_RX = 500
const ORBITA_RY = 158
const VOLTA_S = 96 // segundos por volta
/** Anéis de enfeite (o astrolábio em volta), só traço. */
const ANEIS = [
  { rx: 250, ry: 79, classe: 'planetario-anel' },
  { rx: 380, ry: 120, classe: 'planetario-anel planetario-anel-tracejado' },
  { rx: 610, ry: 193, classe: 'planetario-anel' },
]

/** Estrelinhas do fundo (fixas, iguais no servidor e no navegador). */
const ESTRELAS = Array.from({ length: 56 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453
  const b = Math.sin(i * 78.233) * 12345.6789
  return { x: (a - Math.floor(a)) * 1400 - 700, y: (b - Math.floor(b)) * 620 - 310, r: 0.8 + ((i * 7) % 5) * 0.35, o: 0.25 + ((i * 3) % 4) * 0.15 }
})

/** As ferramentas que aparecem no painel: as populares primeiro, até 4. */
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
  const palco = useRef(null)
  const planetas = useRef([])
  const orbita = useRef(null)
  const inclinar = useInclinacao()

  useEffect(() => {
    const el = palco.current
    if (!el) return undefined
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
    const n = lista.length
    const passo = (2 * Math.PI) / n
    const pos = lista.map(() => ({ x: 0, y: 0, s: 1, z: -1 }))
    let k = 1
    // começa com uma categoria bem na frente, no meio
    let angulo = Math.PI / 2
    let velocidade = parado ? 0 : 1
    let anterior = performance.now()
    let quadro = 0
    let visivel = false
    let foco = -1

    const medir = () => {
      k = el.clientWidth / PALCO_L || 1
      el.style.setProperty('--k', k.toFixed(4))
    }

    const posicionar = () => {
      for (let i = 0; i < n; i++) {
        const p = planetas.current[i]
        if (!p) continue
        const th = angulo + i * passo
        const sen = Math.sin(th)
        const prof = (sen + 1) / 2 // 0 atrás, 1 na frente
        const x = ORBITA_RX * Math.cos(th) * k
        const y = ORBITA_RY * sen * k
        const s = 0.74 + 0.32 * prof
        const z = sen >= 0 ? 20 + Math.round(prof * 9) : Math.round(prof * 9)
        const q = pos[i]
        q.x = x
        q.y = y
        q.s = s
        p.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`
        p.style.opacity = (0.55 + 0.45 * prof).toFixed(3)
        if (z !== q.z) {
          q.z = z
          p.style.zIndex = String(z)
        }
      }
    }

    const desenhar = (agora) => {
      const dt = Math.min(0.05, Math.max(0, (agora - anterior) / 1000))
      anterior = agora
      const alvo = parado || foco >= 0 ? 0 : 1
      velocidade += (alvo - velocidade) * Math.min(1, dt * 8)
      if (alvo === 0 && velocidade < 0.02) velocidade = 0
      if (velocidade > 0.001) {
        angulo += (dt * velocidade * 2 * Math.PI) / VOLTA_S
        posicionar()
      }
      quadro = visivel && !parado ? requestAnimationFrame(desenhar) : 0
    }

    medir()
    posicionar()
    const observarTamanho = new ResizeObserver(() => {
      medir()
      posicionar()
    })
    observarTamanho.observe(el)

    // Só anima com a seção na tela.
    const observarTela = new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting
      if (visivel && !quadro && !parado) {
        anterior = performance.now()
        quadro = requestAnimationFrame(desenhar)
      }
    })
    observarTela.observe(el)

    // Pausa: mouse ou foco do teclado numa categoria (ou no painel dela).
    const acender = (i) => {
      foco = i
      el.dataset.foco = i >= 0 ? '1' : ''
      if (i < 0) return
      const p = planetas.current[i]
      const q = pos[i]
      if (orbita.current) orbita.current.style.setProperty('--cor', p.style.getPropertyValue('--cor'))
      // o painel abre ao lado, virado para o centro (onde sempre há espaço), sem encolher com o planeta
      p.dataset.lado = q.x < 0 ? 'dir' : 'esq'
      p.style.setProperty('--desfaz', (1 / q.s).toFixed(3))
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
      <div ref={inclinar} className="mx-auto flex w-full max-w-[84rem] flex-col items-center px-8 py-28 text-center">
        <h2 id="titulo-planetario" className="max-w-3xl text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
          {inicio.categorias.titulo}
        </h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-suave sm:text-lg">{inicio.categorias.texto}</p>

        <div ref={palco} className="planetario-palco">
          {/* Estrelas, anéis e a órbita (atrás de tudo), no mesmo sistema de unidades do palco. */}
          <svg aria-hidden="true" className="planetario-ceu" viewBox="-600 -270 1200 540" preserveAspectRatio="xMidYMid meet">
            {ESTRELAS.map((e, i) => (
              <circle key={i} cx={e.x.toFixed(1)} cy={e.y.toFixed(1)} r={e.r.toFixed(2)} opacity={e.o.toFixed(2)} className="planetario-estrela" />
            ))}
            {ANEIS.map((a) => (
              <ellipse key={a.rx} cx="0" cy="0" rx={a.rx} ry={a.ry} className={a.classe} />
            ))}
            <ellipse ref={orbita} cx="0" cy="0" rx={ORBITA_RX} ry={ORBITA_RY} className="planetario-orbita" />
          </svg>

          {/* O centro: o Fileosophy (o Atlas, que carrega o mundo), que leva a todas as ferramentas. */}
          <div className="planetario-sol">
            <Link para={PAGINAS.ferramentas} className="planetario-sol-link" aria-label={`${produto.nome}: ${inicio.categorias.quantas(total)}`}>
              <span aria-hidden="true" className="planetario-sol-coroa" />
              <span aria-hidden="true" className="planetario-sol-corpo">
                <Simbolo altura={52} className="!text-[#2a1703]" />
              </span>
              <span aria-hidden="true" className="planetario-sol-nome">
                {produto.nome}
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
                    <Bloco3D cor={c.id} rotulo={c.nome} tamanho="var(--planeta)" rot={[12, 0, 0]} atraso={i * 0.8} amp={5} sombra={false} />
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
    </section>
  )
}
