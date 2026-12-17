import { useEffect, useRef } from 'react'
import { PAGINAS, caminhoDa, caminhoDaCategoria, categoriasComFerramentas, ferramentas, ferramentasDaCategoria } from '../../ferramentas/catalogo'
import { Link } from '../../nucleo/roteador'
import { inicio, produto } from '../../textos'
import { Simbolo } from '../layout/Marca'
import { SeloCategoria } from '../ui'
import { CORES_3D } from './Glifo'
import { Bloco3D, useInclinacao } from './Objetos3D'

/*
 * Categorias como um planetário (página inicial, o cosmos: cada tipo de arquivo
 * na sua órbita, sem caos). No centro, o Fileosophy (o Atlas num sol dourado);
 * em volta, as 7 categorias numa mesma órbita, igualmente espaçadas, girando
 * devagar.
 *   - Computador e tablet: a órbita em perspectiva (as da frente maiores, as de
 *     trás passam atrás do sol). Mouse ou foco numa categoria: tudo para, a
 *     órbita acende na cor dela e aparecem as ferramentas principais.
 *   - Celular (< 640px): a órbita vista de cima, um círculo, com o nome e a
 *     nome e a contagem embaixo de cada categoria; tocar abre a categoria.
 *
 * Antes do JS (HTML pré-renderizado) o CSS já põe cada planeta no lugar, com
 * cos()/sin() do ângulo inicial (--a). Depois, a cada quadro, só se escreve
 * `transform` e `opacity` de cada planeta (a placa de vídeo move as camadas sem
 * recalcular o estilo dos blocos 3D) e o z-index só quando muda. Medidas do
 * palco em cqw (1% da largura dele). Estilos em estilos/planetario.css.
 * Com "reduzir movimento": parado.
 */

const VOLTA_S = 96 // segundos por volta
/** Raios da órbita, em fração da largura do palco (iguais aos de planetario.css). */
const ORBITA = { rx: 500 / 1200, ry: 158 / 1200 }
const ORBITA_CELULAR = 0.36
const CELULAR = '(max-width: 639px)'

/** Céu do computador: palco de 1200 × 540 unidades. Anéis de enfeite (o astrolábio em volta), só traço. */
const ANEIS = [
  { rx: 250, ry: 79, classe: 'planetario-anel' },
  { rx: 380, ry: 120, classe: 'planetario-anel planetario-anel-tracejado' },
  { rx: 610, ry: 193, classe: 'planetario-anel' },
]
/** Céu do celular: palco quadrado de 1200 × 1200 (a órbita, r = 432, é a mesma de ORBITA_CELULAR). */
const ANEIS_CELULAR = [
  { r: 240, classe: 'planetario-anel planetario-anel-tracejado' },
  { r: 575, classe: 'planetario-anel' },
]

/** Estrelinhas do fundo (fixas, iguais no servidor e no navegador), em frações de -0,5 a 0,5. */
const ESTRELAS = Array.from({ length: 56 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453
  const b = Math.sin(i * 78.233) * 12345.6789
  return { x: a - Math.floor(a) - 0.5, y: b - Math.floor(b) - 0.5, r: 0.8 + ((i * 7) % 5) * 0.35, o: 0.25 + ((i * 3) % 4) * 0.15 }
})

/** As ferramentas que aparecem no painel: as populares primeiro, até 4. */
function luasDa(id) {
  const todas = ferramentasDaCategoria(id)
  return [...todas.filter((f) => f.popular), ...todas.filter((f) => !f.popular)].slice(0, 4)
}

function Estrelas({ largura, altura }) {
  return ESTRELAS.map((e, i) => (
    <circle key={i} cx={(e.x * largura).toFixed(1)} cy={(e.y * altura).toFixed(1)} r={e.r.toFixed(2)} opacity={e.o.toFixed(2)} className="planetario-estrela" />
  ))
}

export function Planetario() {
  const lista = categoriasComFerramentas()
  const total = ferramentas.length
  const palco = useRef(null)
  const planetas = useRef([])
  const orbitas = useRef([])
  const inclinar = useInclinacao()
  const n = lista.length
  const passo = 360 / n

  useEffect(() => {
    const el = palco.current
    if (!el) return undefined
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
    const celular = matchMedia(CELULAR)
    const passoRad = (2 * Math.PI) / n
    const pos = lista.map(() => ({ x: 0, y: 0, s: 1, z: -1 }))
    let rx = 0
    let ry = 0
    let plano = false // celular: órbita vista de cima, sem profundidade
    // começa com a primeira categoria na frente, no meio (no celular, em cima)
    let angulo = Math.PI / 2
    let velocidade = parado ? 0 : 1
    let anterior = performance.now()
    let quadro = 0
    let visivel = false
    let foco = -1

    const medir = () => {
      const l = el.clientWidth
      plano = celular.matches
      rx = l * (plano ? ORBITA_CELULAR : ORBITA.rx)
      ry = l * (plano ? ORBITA_CELULAR : ORBITA.ry)
    }

    const posicionar = () => {
      const desvio = plano ? Math.PI : 0
      for (let i = 0; i < n; i++) {
        const p = planetas.current[i]
        if (!p) continue
        const th = angulo + desvio + i * passoRad
        const sen = Math.sin(th)
        const prof = plano ? 1 : (sen + 1) / 2 // 0 atrás, 1 na frente
        const x = rx * Math.cos(th)
        const y = ry * sen
        const s = plano ? 1 : 0.74 + 0.32 * prof
        const z = plano ? 20 : sen >= 0 ? 20 + Math.round(prof * 9) : Math.round(prof * 9)
        const q = pos[i]
        q.x = x
        q.y = y
        q.s = s
        p.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`
        p.style.opacity = plano ? '' : (0.55 + 0.45 * prof).toFixed(3)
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

    const remedir = () => {
      medir()
      posicionar()
    }
    remedir()
    const observarTamanho = new ResizeObserver(remedir)
    observarTamanho.observe(el)
    celular.addEventListener('change', remedir)

    // Só anima com a seção na tela.
    const observarTela = new IntersectionObserver(([en]) => {
      visivel = en.isIntersecting
      if (visivel && !quadro && !parado) {
        anterior = performance.now()
        quadro = requestAnimationFrame(desenhar)
      }
    })
    observarTela.observe(el)

    // Pausa: mouse, dedo ou foco do teclado numa categoria (ou no painel dela).
    const acender = (i) => {
      foco = i
      el.dataset.foco = i >= 0 ? '1' : ''
      if (i < 0) return
      const p = planetas.current[i]
      const q = pos[i]
      const cor = p.style.getPropertyValue('--cor')
      orbitas.current.forEach((o) => o?.style.setProperty('--cor', cor))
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
      celular.removeEventListener('change', remedir)
      tirar.forEach((f) => f())
    }
  }, [n])

  return (
    <section aria-labelledby="titulo-planetario" className="planetario relative isolate">
      <div ref={inclinar} className="mx-auto flex w-full max-w-[84rem] flex-col items-center px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
        <h2 id="titulo-planetario" className="max-w-3xl text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
          {inicio.categorias.titulo}
        </h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-suave sm:text-lg">{inicio.categorias.texto}</p>

        <div ref={palco} className="planetario-palco">
          {/* Estrelas, anéis e a órbita (atrás de tudo): um céu para o computador (elipses) e outro para o celular (círculos). */}
          <svg aria-hidden="true" className="planetario-ceu planetario-ceu-largo" viewBox="-600 -270 1200 540" preserveAspectRatio="xMidYMid meet">
            <Estrelas largura={1400} altura={620} />
            {ANEIS.map((a) => (
              <ellipse key={a.rx} cx="0" cy="0" rx={a.rx} ry={a.ry} className={a.classe} />
            ))}
            <ellipse ref={(o) => (orbitas.current[0] = o)} cx="0" cy="0" rx={ORBITA.rx * 1200} ry={ORBITA.ry * 1200} className="planetario-orbita" />
          </svg>
          <svg aria-hidden="true" className="planetario-ceu planetario-ceu-celular" viewBox="-600 -600 1200 1200" preserveAspectRatio="xMidYMid meet">
            <Estrelas largura={1300} altura={1300} />
            {ANEIS_CELULAR.map((a) => (
              <circle key={a.r} cx="0" cy="0" r={a.r} className={a.classe} />
            ))}
            <circle ref={(o) => (orbitas.current[1] = o)} cx="0" cy="0" r={ORBITA_CELULAR * 1200} className="planetario-orbita" />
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
              // posição inicial (a mesma que o JS calcula no primeiro quadro), para o HTML já vir montado
              const a = 90 + i * passo
              const sen = Math.sin((a * Math.PI) / 180)
              const z = sen >= 0 ? 20 + Math.round(((sen + 1) / 2) * 9) : Math.round(((sen + 1) / 2) * 9)
              return (
                <li key={c.id} ref={(p) => (planetas.current[i] = p)} className="planeta" style={{ '--cor': (CORES_3D[c.id] ?? CORES_3D.documentos)[1], '--a': `${a.toFixed(3)}deg`, zIndex: z }}>
                  <Link para={caminhoDaCategoria(c)} aria-label={`${c.nome}: ${quantas}`} className="bloco3d-link planeta-link">
                    <Bloco3D cor={c.id} rotulo={c.nome} tamanho="var(--planeta)" rot={[12, 0, 0]} atraso={i * 0.8} amp={5} sombra={false} />
                    <span aria-hidden="true" className="planeta-conta">
                      <span className="planeta-nome">{c.nome}</span>
                      <span className="planeta-qtd">{quantas}</span>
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
