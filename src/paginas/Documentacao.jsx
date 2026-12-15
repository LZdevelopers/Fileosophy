import { useEffect, useMemo, useRef, useState } from 'react'
import { Icone } from '../componentes/Icone'
import { SeloCategoria } from '../componentes/ui'
import { caminhoDa, categoriasComFerramentas, corDa, ferramentaPorSlug, ferramentasDaCategoria, normalizar } from '../ferramentas/catalogo'
import { t, tn } from '../i18n/index.js'
import { Link } from '../nucleo/roteador'
import { produto } from '../textos'
import { ancoraDaFerramenta } from './documentacao/comum'
import { precarregarDocumentacao, secoesDaDocumentacao } from './documentacao/index.js'

/*
 * Documentação: como o site funciona e o que cada ferramenta faz. No jeito da
 * documentação do Global-Time: índice com busca à esquerda, o texto no meio e
 * "Nesta página" à direita (com a seção atual marcada).
 *
 * O texto fica em documentacao/<língua>.jsx (baixado só aqui); as seções das
 * ferramentas vêm do catálogo. Âncoras das ferramentas: /docs#ferramenta-pdf-editor
 * (as páginas das ferramentas apontam para elas).
 */

export { ancoraDaFerramenta }

/** Uma seção por categoria, com cada ferramenta (o que faz e as dúvidas dela). */
function secoesDasFerramentas() {
  const conversor = ferramentaPorSlug('converter')
  const lista = [
    ...(conversor ? [{ id: 'categoria-conversor', titulo: t('Conversor'), itens: [conversor] }] : []),
    ...categoriasComFerramentas().map((c) => ({ id: `categoria-${c.id}`, titulo: c.nome, itens: ferramentasDaCategoria(c.id) })),
  ]
  return lista.map((s) => ({
    grupo: t('Ferramentas'),
    id: s.id,
    titulo: s.titulo,
    palavras: s.itens.map((f) => `${f.nome} ${f.termos?.join(' ') ?? ''}`).join(' '),
    subtitulos: s.itens.map((f) => ({ id: ancoraDaFerramenta(f), titulo: f.nome })),
    conteudo: (
      <div className="flex flex-col gap-6">
        {s.itens.map((f) => (
          <div key={f.slug} id={ancoraDaFerramenta(f)}>
            <h3 className="flex items-center gap-2.5 text-base">
              <SeloCategoria categoria={corDa(f)} icone={f.icone} tamanho="pp" />
              {f.nome}
            </h3>
            <p className="mt-2">
              {f.descricao}{' '}
              <Link para={caminhoDa(f)} className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta">
                {t('Abrir')}
                <Icone nome="seta" tamanho={13} />
              </Link>
            </p>
          </div>
        ))}
      </div>
    ),
  }))
}

/* ─── Página ───────────────────────────────────────────────────────────── */

/** Espera o texto da língua chegar (suspende) e desenha a página. */
export function Documentacao() {
  const montar = secoesDaDocumentacao()
  if (!montar) throw precarregarDocumentacao()
  return <Pagina montar={montar} />
}

function Pagina({ montar }) {
  const secoes = useMemo(() => {
    const texto = montar()
    // As ferramentas entram antes do último grupo (Ajuda).
    const ultimo = texto.findIndex((s) => s.grupo === texto.at(-1).grupo)
    return [...texto.slice(0, ultimo), ...secoesDasFerramentas(), ...texto.slice(ultimo)]
  }, [montar])
  const grupos = useMemo(() => [...new Set(secoes.map((s) => s.grupo))], [secoes])
  const [busca, setBusca] = useState('')
  const [atual, setAtual] = useState(secoes[0].id)
  const [indiceAberto, setIndiceAberto] = useState(false)
  const textos = useRef({})

  // O texto de cada seção (para a busca), lido do que foi desenhado.
  useEffect(() => {
    for (const s of secoes) textos.current[s.id] = normalizar(`${s.titulo} ${s.palavras ?? ''} ${document.getElementById(s.id)?.textContent ?? ''}`)
  }, [secoes])

  // Seção atual: a última cujo topo já chegou à linha onde um link do índice
  // a deixa (o scroll-padding-top do <html>, abaixo do cabeçalho), com folga.
  // No fim da página as últimas seções não sobem até essa linha: aí vale a do
  // link clicado (#hash), se ela estiver na tela.
  useEffect(() => {
    let quadro = 0
    const medir = () => {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(() => {
        const linha = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 24
        let id = secoes[0].id
        for (const s of secoes) {
          const el = document.getElementById(s.id)
          if (el && !el.hidden && el.getBoundingClientRect().top <= linha) id = s.id
        }
        const noFim = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
        const alvo = noFim && location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1)))?.closest('section[id]') : null
        if (alvo && !alvo.hidden && secoes.some((s) => s.id === alvo.id)) {
          const r = alvo.getBoundingClientRect()
          if (r.top < innerHeight && r.bottom > 0) id = alvo.id
        }
        setAtual(id)
      })
    }
    medir()
    addEventListener('scroll', medir, { passive: true })
    addEventListener('hashchange', medir)
    return () => {
      cancelAnimationFrame(quadro)
      removeEventListener('scroll', medir)
      removeEventListener('hashchange', medir)
    }
  }, [secoes])

  const termos = normalizar(busca).split(/\s+/).filter(Boolean)
  const achadas = termos.length ? secoes.filter((s) => termos.every((t) => (textos.current[s.id] ?? normalizar(`${s.titulo} ${s.palavras ?? ''}`)).includes(t))) : secoes
  const secaoAtual = secoes.find((s) => s.id === atual) ?? secoes[0]
  const naPagina = secoes.filter((s) => s.grupo === secaoAtual.grupo)

  const indice = (
    <nav aria-label={t('Documentação')} className="flex flex-col gap-5">
      {grupos.map((g) => {
        const itens = achadas.filter((s) => s.grupo === g)
        if (!itens.length) return null
        return (
          <div key={g}>
            <p className="mb-1.5 text-[0.6875rem] font-bold tracking-wider text-fraca uppercase">{g}</p>
            <ul className="flex flex-col">
              {itens.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={() => setIndiceAberto(false)}
                    aria-current={s.id === atual ? 'location' : undefined}
                    className={`block rounded-md px-2 py-1 text-sm transition-colors ${s.id === atual ? 'bg-superficie-2 font-semibold text-tinta' : 'text-suave hover:text-tinta'}`}
                  >
                    {s.titulo}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )

  return (
    <div className="mx-auto grid w-full max-w-[84rem] gap-8 px-4 pt-10 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:px-8 xl:grid-cols-[15rem_minmax(0,1fr)_13rem]">
      {/* Índice + busca */}
      <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:pr-2">
        <label className="relative block">
          <span className="sr-only">{t('Buscar na documentação')}</span>
          <Icone nome="buscar" tamanho={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fraca" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={t('Buscar na documentação')}
            className="h-10 w-full rounded-[var(--radius-controle)] border border-borda bg-superficie pr-3 pl-9 text-sm text-tinta placeholder:text-fraca focus:border-acento focus:outline-none"
          />
        </label>
        <p className="mt-2 min-h-5 text-xs text-fraca" aria-live="polite">
          {termos.length ? (achadas.length ? tn(achadas.length, '{n} seção', '{n} seções') : t('Nada encontrado')) : ''}
        </p>
        <button type="button" onClick={() => setIndiceAberto((a) => !a)} aria-expanded={indiceAberto} className="mt-1 flex w-full items-center justify-between rounded-lg border border-borda px-3 py-2 text-sm font-semibold text-tinta lg:hidden">
          {t('Índice')}
          <Icone nome="setaBaixo" tamanho={15} className={`transition-transform ${indiceAberto ? 'rotate-180' : ''}`} />
        </button>
        <div className={`mt-3 ${indiceAberto ? '' : 'max-lg:hidden'}`}>{indice}</div>
      </aside>

      {/* Texto */}
      <article className="min-w-0 pb-10">
        <header className="mb-10">
          <p className="text-sm font-semibold text-fraca">{t('Documentação')}</p>
          <h1 className="mt-1 text-[clamp(1.9rem,3.4vw,2.6rem)] leading-tight font-extrabold tracking-[-0.03em]">{t('Como usar o {nome}', { nome: produto.nome })}</h1>
          <p className="mt-3 max-w-2xl text-suave">{t('Tudo sobre como o site funciona, o que cada ferramenta faz e as dúvidas mais comuns.')}</p>
        </header>
        <div className="flex flex-col">
          {secoes.map((s, i) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-titulo`}
              hidden={termos.length > 0 && !achadas.includes(s)}
              className={`py-8 ${i ? 'border-t border-borda' : 'pt-0'} [&_li]:mt-1.5 [&_p]:leading-relaxed [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5`}
            >
              {i === 0 || secoes[i - 1].grupo !== s.grupo ? <p className="mb-1 text-xs font-bold tracking-wider text-fraca uppercase">{s.grupo}</p> : null}
              <h2 id={`${s.id}-titulo`} className="mb-4 text-2xl">
                {s.titulo}
              </h2>
              <div className="text-[0.9375rem] text-texto">{s.conteudo}</div>
            </section>
          ))}
        </div>
      </article>

      {/* Nesta página */}
      <aside aria-labelledby="titulo-nesta-pagina" className="hidden xl:sticky xl:top-20 xl:block xl:self-start">
        <p id="titulo-nesta-pagina" className="mb-2 text-[0.6875rem] font-bold tracking-wider text-fraca uppercase">
          {t('Nesta página')}
        </p>
        <ul className="flex flex-col border-l border-borda">
          {naPagina.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className={`-ml-px block border-l-2 py-1 pl-3 text-sm transition-colors ${s.id === atual ? 'border-tinta font-semibold text-tinta' : 'border-transparent text-suave hover:text-tinta'}`}>
                {s.titulo}
              </a>
              {s.id === atual && s.subtitulos ? (
                <ul className="mb-1">
                  {s.subtitulos.map((x) => (
                    <li key={x.id}>
                      <a href={`#${x.id}`} className="block py-0.5 pl-6 text-xs text-fraca hover:text-tinta">
                        {x.titulo}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
