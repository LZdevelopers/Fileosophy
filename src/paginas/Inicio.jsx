import { Icone } from '../componentes/Icone'
import { Pilulas } from '../componentes/ListaFerramentas'
import { Anel, Bloco3D, Faisca, useInclinacao } from '../componentes/inicio/Objetos3D'
import { CenariosCosmos } from '../componentes/inicio/Cosmos'
import { PalcoCriacao } from '../componentes/inicio/Criacao'
import { Planetario, usePreviaPlanetario } from '../componentes/inicio/Planetario'
import { CORES_3D } from '../componentes/inicio/Glifo'
import { CenaPrometeu } from '../componentes/inicio/Prometeu'
import { PAGINAS, caminhoDa, caminhoDaCategoria, categoriasComFerramentas, ferramentaPorSlug, ferramentas, ferramentasDaCategoria } from '../ferramentas/catalogo'
import { useRecentes } from '../nucleo/preferencias'
import { Link } from '../nucleo/roteador'
import { inicio, textos } from '../textos'

/*
 * Página inicial: apresenta o site. Identidade LZdev: preto e branco; cor viva
 * só nos ícones (blocos 3D em CSS puro, componentes/inicio/Objetos3D.jsx) e no
 * fogo de Prometeu (seção das ferramentas). Cada seção conta um mito:
 *   - abertura → "A criação de Adão": o toque que dá vida aos arquivos, só em
 *     preto, branco e prata (componentes/inicio/Criacao.jsx);
 *   - ferramentas → Prometeu: o poder antes só dos profissionais, nas suas mãos.
 *   - categorias  → o cosmos, as esferas celestes: cada tipo de arquivo na sua
 *     órbita, no lugar certo e sem caos (componentes/inicio/Cosmos.jsx).
 * Cada ação aparece uma vez só:
 *   - converter  → a janela do conversor no palco da abertura;
 *   - ver tudo   → o botão da abertura (as categorias levam a cada aba).
 */

const LARGURA = 'mx-auto w-full max-w-[84rem] px-4 sm:px-6 lg:px-8'
const TITULO_SECAO = 'text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] font-extrabold tracking-[-0.03em]'

/** Linha fina entre as seções. */
function Divisor() {
  return <div aria-hidden="true" className="mx-auto h-px max-w-[84rem] bg-[linear-gradient(90deg,transparent,var(--color-borda-forte),transparent)]" />
}

/** Mancha de luz neutra (sem cor) atrás de uma cena 3D. */
function Halo({ className = '' }) {
  return <span aria-hidden="true" className={`pointer-events-none absolute rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-tinta)_9%,transparent),transparent)] ${className}`} />
}

// ─── 1. Abertura ──────────────────────────────────────────────────────────────

/** Formatos de exemplo, em pílulas abaixo do botão. */
const FORMATOS = ['jpg', 'png', 'webp', 'gif', 'pdf', 'docx', 'mp4', 'mp3']

function PilulasFormatos() {
  return (
    <ul aria-hidden="true" className="mt-8 flex max-w-xl flex-wrap gap-2">
      {FORMATOS.map((f) => (
        <li key={f} className="rounded-full border border-borda-forte bg-superficie px-3 py-1 font-mono text-xs text-suave">
          .{f}
        </li>
      ))}
    </ul>
  )
}

/** Abertura: título, texto e o único botão à esquerda; o palco 3D à direita. */
function Abertura() {
  return (
    <section className="relative isolate overflow-x-clip">
      <div className={`${LARGURA} flex min-h-[calc(100svh-3.75rem)] flex-col justify-center gap-8 py-10 lg:py-12`}>
        <div className="grid items-center gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 animate-surgir">
          <h1 className="text-[clamp(2.4rem,5.4vw,4.3rem)] leading-[1.02] font-extrabold tracking-[-0.04em]">
            {inicio.titulo[0]} <span className="texto-prata">{inicio.titulo[1]}</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-suave sm:text-lg">{inicio.subtitulo}</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              para={PAGINAS.ferramentas}
              className="group inline-flex h-12 items-center gap-2.5 rounded-[var(--radius-controle)] bg-marca px-5 text-[0.9375rem] font-semibold text-sobre-marca transition-colors hover:bg-marca-hover"
            >
              {inicio.explorar(ferramentas.length)}
              <Icone nome="seta" tamanho={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <span className="inline-flex h-9 items-center gap-2 rounded-full border border-borda bg-superficie px-3.5 text-xs font-medium text-suave">
              <Icone nome="bloquear" tamanho={14} className="shrink-0" />
              {inicio.seloPrivacidade}
            </span>
          </div>
          <PilulasFormatos />
        </div>
        {/* A criação do arquivo: no celular, de borda a borda; no computador, no escuro até a borda direita da tela e no claro num quadro na coluna (tamanhos em criacao.css). */}
        <PalcoCriacao />
        </div>
        {/* O que a pessoa usou por último: embaixo, ainda na abertura, centralizado. */}
        <Recentes />
      </div>
    </section>
  )
}

// ─── 2. Tudo em um só lugar ───────────────────────────────────────────────────

function TudoNumLugar() {
  return (
    <section aria-labelledby="titulo-tudo" className="relative isolate">
      <div className={`${LARGURA} grid min-h-[88svh] items-center gap-x-14 gap-y-16 py-28 sm:py-36 lg:grid-cols-[1fr_1.1fr]`}>
        <CenaPrometeu />
        <div>
          <h2 id="titulo-tudo" className={TITULO_SECAO}>
            {inicio.tudo.titulo(ferramentas.length)}
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-suave sm:text-lg">{inicio.tudo.texto}</p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {inicio.tudo.destaques.map((d, i) => {
              const f = ferramentaPorSlug(d.slug)
              if (!f) return null
              return (
                <li key={d.slug}>
                  <Link
                    para={caminhoDa(f)}
                    className="bloco3d-link group flex h-full items-start gap-4 rounded-2xl border border-borda bg-superficie p-4 transition-colors hover:border-borda-forte hover:bg-superficie-2"
                  >
                    <Bloco3D cor={d.cor} glifo={d.glifo} tamanho="3.25rem" rot={[10, -16, 0]} atraso={i * 1.3} amp={4} sombra={false} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-display text-base font-bold text-tinta">
                        {d.titulo}
                        <Icone nome="seta" tamanho={14} className="text-fraca opacity-0 transition-[opacity,translate] group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </span>
                      <span className="mt-1 block text-sm leading-snug text-suave">{d.texto}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}

// ─── 3. Categorias ────────────────────────────────────────────────────────────

function Recentes() {
  const [slugs, limpar] = useRecentes()
  const lista = slugs.map(ferramentaPorSlug).filter(Boolean)
  if (!lista.length) return null
  return (
    <section aria-labelledby="titulo-recentes" className="flex animate-surgir flex-wrap items-center justify-center gap-x-3 gap-y-2.5 text-center">
      <h2 id="titulo-recentes" className="text-sm font-semibold text-suave">
        {textos.recentes}
      </h2>
      <div className="[&>ul]:justify-center">
        <Pilulas lista={lista.slice(0, 5)} />
      </div>
      <button type="button" onClick={limpar} className="text-xs font-semibold text-fraca hover:text-tinta">
        {textos.limparRecentes}
      </button>
    </section>
  )
}

/** Tamanho dos cards das categorias (o cosmos atrás deles se alinha por ele). */
const CARTAO_CATEGORIA = 'clamp(5.75rem, 10.5vw, 8.5rem)'

function Categorias() {
  const ref = useInclinacao()
  const lista = categoriasComFerramentas()
  const meio = (lista.length - 1) / 2
  // Prévia do planetário (?cosmos na URL): no computador ele substitui esta seção.
  const planetario = usePreviaPlanetario()
  return (
    <>
      {planetario ? <Planetario /> : null}
      <section aria-labelledby="titulo-categorias" className={`relative isolate ${planetario ? 'lg:hidden' : ''}`}>
        <div ref={ref} className={`${LARGURA} flex min-h-[88svh] flex-col items-center justify-center py-28 text-center sm:py-36`}>
          <h2 id="titulo-categorias" className={`max-w-3xl ${TITULO_SECAO}`}>
            {inicio.categorias.titulo}
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-suave sm:text-lg">{inicio.categorias.texto}</p>

          {/* As esferas celestes (componentes/inicio/Cosmos.jsx, estilos/cosmos.css): no computador os cards
              fazem um arco sobre a órbita principal (pontas mais altas); em telas menores, linhas centradas. */}
          <div className="cosmos relative isolate mt-20 w-full lg:mt-28" style={{ '--cartao': CARTAO_CATEGORIA }}>
            <CenariosCosmos />
            <ul className="relative mx-auto flex max-w-[38rem] flex-wrap justify-center gap-x-5 gap-y-12 sm:gap-x-8 lg:max-w-none lg:flex-nowrap">
              {lista.map((c, i) => {
                const quantas = inicio.categorias.quantas(ferramentasDaCategoria(c.id).length)
                const d = meio ? (i - meio) / meio : 0
                return (
                  <li key={c.id} className="lg:translate-y-(--arco)" style={{ '--arco': `${Math.round(24 * (1 - d * d))}px` }}>
                    <Link para={caminhoDaCategoria(c)} aria-label={`${c.nome}: ${quantas}`} className="bloco3d-link cosmos-card group relative flex flex-col items-center gap-7 rounded-3xl">
                      <span aria-hidden="true" className="cosmos-luz" style={{ '--cor': (CORES_3D[c.id] ?? CORES_3D.documentos)[1] }} />
                      <Bloco3D cor={c.id} rotulo={c.nome} tamanho={CARTAO_CATEGORIA} rot={[12, (meio - i) * 7, 0]} atraso={i * 0.8} />
                      <span className="cosmos-conta text-sm font-medium text-suave transition-colors group-hover:text-tinta">{quantas}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}

// ─── 4. Privacidade ───────────────────────────────────────────────────────────

function CenaEscudo() {
  const ref = useInclinacao()
  return (
    <div ref={ref} className="relative mx-auto grid aspect-square w-full max-w-[30rem] place-items-center">
      <Halo className="inset-x-[4%] bottom-[8%] h-[32%]" />
      <Anel className="inset-x-[2%] bottom-[12%] h-[26%]" />
      <Anel className="inset-x-[14%] bottom-[16%] h-[17%] opacity-70" />
      <Anel className="inset-x-[26%] bottom-[19%] h-[10%] opacity-50" />
      <Faisca className="top-[10%] left-[14%]" atraso={0.2} />
      <Faisca className="top-[22%] right-[10%]" atraso={1.5} tamanho={12} />
      <Faisca className="bottom-[40%] left-[6%]" atraso={2.5} tamanho={10} />
      <Bloco3D cor="escudo" glifo="escudo" tamanho="clamp(8.5rem, 22vw, 13rem)" rot={[12, -14, 0]} amp={12} duracao={7} className="-mt-[12%]" />
    </div>
  )
}

function Privacidade() {
  return (
    <section aria-labelledby="titulo-privacidade" className="relative isolate">
      <div className={`${LARGURA} grid min-h-[88svh] items-center gap-x-14 gap-y-12 py-28 sm:py-36 lg:grid-cols-[0.9fr_1.1fr]`}>
        <CenaEscudo />
        <div>
          <h2 id="titulo-privacidade" className={TITULO_SECAO}>
            {inicio.privacidade.titulo}
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-suave sm:text-lg">{inicio.privacidade.texto}</p>
          <ul className="mt-10 flex flex-col gap-6">
            {inicio.principios.map((p, i) => (
              <li key={p.titulo} className="flex items-start gap-5">
                <Bloco3D cor={p.glifo} glifo={p.glifo} tamanho="3.5rem" rot={[10, -16, 0]} atraso={i * 1.5} amp={4} sombra={false} />
                <div>
                  <h3 className="text-lg">{p.titulo}</h3>
                  <p className="mt-1 max-w-lg text-[0.9375rem] leading-relaxed text-suave">{p.texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function Inicio() {
  return (
    <div data-pagina-inicio="" className="overflow-x-clip">
      <Abertura />
      <Divisor />
      <TudoNumLugar />
      <Divisor />
      <Categorias />
      <Divisor />
      <Privacidade />
    </div>
  )
}
