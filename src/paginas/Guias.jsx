import { Fragment } from 'react'
import { EspacoAnuncio } from '../anuncios/EspacoAnuncio'
import { Pilulas } from '../componentes/ListaFerramentas'
import { Icone } from '../componentes/Icone'
import { SeloCategoria } from '../componentes/ui'
import { PAGINAS, caminhoDa, corDa, ferramentaPorSlug } from '../ferramentas/catalogo'
import { CATEGORIAS_DE_GUIAS, artigoDo, caminhoDoGuia, guias, guiaPorSlug, precarregarGuia } from '../guias'
import { Link } from '../nucleo/roteador'
import { textos } from '../textos'
import { t, tagIdioma } from '../i18n/index.js'
import { Trad } from '../i18n/Trad.jsx'

const dataLegivel = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(tagIdioma(), { day: 'numeric', month: 'long', year: 'numeric' })

const classeLink = 'font-semibold text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta'

/** Texto com links no formato [rótulo](/caminho) ou [rótulo](https://…). */
function TextoComLinks({ texto }) {
  const partes = []
  const padrao = /\[([^\]]+)\]\(([^)\s]+)\)/g
  let ultimo = 0
  for (const m of texto.matchAll(padrao)) {
    partes.push(texto.slice(ultimo, m.index))
    const [, rotulo, para] = m
    partes.push(
      para.startsWith('/') ? (
        <Link key={m.index} para={para} className={classeLink}>
          {rotulo}
        </Link>
      ) : (
        <a key={m.index} href={para} target="_blank" rel="noopener noreferrer" className={classeLink}>
          {rotulo}
        </a>
      ),
    )
    ultimo = m.index + m[0].length
  }
  partes.push(texto.slice(ultimo))
  return partes.map((p, i) => (typeof p === 'string' ? <Fragment key={i}>{p}</Fragment> : p))
}

function Bloco({ bloco }) {
  if (bloco.p) return <p><TextoComLinks texto={bloco.p} /></p>
  if (bloco.h3) return <h3 className="mt-2 text-lg">{bloco.h3}</h3>
  if (bloco.lista)
    return (
      <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-fraca">
        {bloco.lista.map((item) => (
          <li key={item}><TextoComLinks texto={item} /></li>
        ))}
      </ul>
    )
  if (bloco.passos)
    return (
      <ol className="flex list-decimal flex-col gap-2 pl-5 marker:font-semibold marker:text-fraca">
        {bloco.passos.map((item) => (
          <li key={item}><TextoComLinks texto={item} /></li>
        ))}
      </ol>
    )
  if (bloco.tabela)
    return (
      <div className="overflow-x-auto rounded-[var(--radius-cartao)] border border-borda">
        <table className="w-full text-left text-sm">
          <thead className="bg-superficie-2 text-tinta">
            <tr>{bloco.tabela.colunas.map((c) => <th key={c} scope="col" className="px-3 py-2 font-semibold">{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {bloco.tabela.linhas.map((linha) => (
              <tr key={linha.join('|')}>{linha.map((c, i) => (i === 0 ? <th key={i} scope="row" className="px-3 py-2 font-semibold text-tinta">{c}</th> : <td key={i} className="px-3 py-2">{c}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  if (bloco.dica)
    return (
      <p className="flex gap-2.5 rounded-[var(--radius-cartao)] border border-borda bg-superficie px-4 py-3 text-[0.9375rem]">
        <Icone nome="ajuda" tamanho={18} className="mt-0.5 shrink-0 text-fraca" />
        <span><TextoComLinks texto={bloco.dica} /></span>
      </p>
    )
  if (bloco.ferramenta) {
    const f = ferramentaPorSlug(bloco.ferramenta)
    if (!f) return null
    return (
      <Link para={caminhoDa(f)} className="group flex items-center gap-3 rounded-[var(--radius-cartao)] border border-borda bg-superficie px-4 py-3 no-underline transition-colors hover:border-borda-forte">
        <SeloCategoria categoria={corDa(f)} icone={f.icone} tamanho="p" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-tinta">{f.nome}</span>
          <span className="block text-sm text-suave">{bloco.texto ?? f.resumo}</span>
        </span>
        <Icone nome="seta" tamanho={16} className="shrink-0 text-fraca transition-transform group-hover:translate-x-0.5" />
      </Link>
    )
  }
  return null
}

/** Um guia: /guides/<slug>. */
export function Guia({ slug }) {
  const guia = guiaPorSlug(slug)
  const artigo = artigoDo(slug)
  // Navegação interna: o texto ainda não chegou (o <Suspense> de fora espera).
  if (!artigo) throw precarregarGuia(slug)
  const ferramentasDoGuia = guia.ferramentas.map(ferramentaPorSlug).filter(Boolean)
  const outros = guias.filter((g) => g.slug !== slug && g.categoria === guia.categoria).concat(guias.filter((g) => g.slug !== slug && g.categoria !== guia.categoria)).slice(0, 3)
  const meio = Math.ceil(artigo.secoes.length / 2)

  return (
    <article className="container-pagina max-w-3xl pt-6">
      <nav aria-label={t('Você está em')} className="text-[0.8125rem] text-fraca">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link para="/" className="hover:text-tinta">{textos.inicio}</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link para={PAGINAS.guias} className="hover:text-tinta">{t('Guias')}</Link></li>
        </ol>
      </nav>
      <header className="mt-6">
        <h1 className="text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight">{guia.titulo}</h1>
        <p className="mt-3 text-lg text-suave">{guia.descricao}</p>
        <p className="mt-3 text-xs text-fraca">
          <Trad texto="Atualizado em {data}" data={<time dateTime={guia.atualizado}>{dataLegivel(guia.atualizado)}</time>} />
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-4 text-[1rem] leading-relaxed text-texto">
        {artigo.intro.map((p) => (
          <p key={p}><TextoComLinks texto={p} /></p>
        ))}
      </div>

      {artigo.secoes.map((s, i) => (
        <Fragment key={s.titulo}>
          {i === meio ? <EspacoAnuncio id="guia-meio" className="mt-12" /> : null}
          <section className="mt-12">
            <h2 className="text-2xl">{s.titulo}</h2>
            <div className="mt-4 flex flex-col gap-4 text-[1rem] leading-relaxed text-texto">
              {s.blocos.map((b, j) => (
                <Bloco key={j} bloco={b} />
              ))}
            </div>
          </section>
        </Fragment>
      ))}

      <section className="mt-14">
        <h2 className="mb-4 text-xl">{t('Ferramentas usadas neste guia')}</h2>
        <Pilulas lista={ferramentasDoGuia} />
      </section>

      {outros.length ? (
        <section className="mt-14">
          <h2 className="mb-4 text-xl">{t('Outros guias')}</h2>
          <ul className="flex flex-col gap-3">
            {outros.map((g) => (
              <li key={g.slug}>
                <Link para={caminhoDoGuia(g)} className={classeLink}>{g.titulo}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  )
}

/** Lista de guias: /guides. */
export function Guias() {
  return (
    <div className="container-pagina pt-12">
      <header className="max-w-3xl">
        <h1 className="text-[clamp(1.75rem,3.6vw,2.5rem)]">{t('Guias')}</h1>
        <p className="mt-3 text-lg text-suave">{t('Respostas para as dúvidas mais comuns sobre arquivos: formatos, tamanho, qualidade e como resolver cada caso.')}</p>
      </header>
      {CATEGORIAS_DE_GUIAS.map((c) => {
        const daCategoria = guias.filter((g) => g.categoria === c.id)
        if (!daCategoria.length) return null
        return (
          <section key={c.id} className="mt-12">
            <h2 className="text-xl">{c.nome}</h2>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {daCategoria.map((g) => (
                <li key={g.slug}>
                  <Link para={caminhoDoGuia(g)} className="flex h-full flex-col rounded-[var(--radius-cartao)] border border-borda bg-superficie p-5 transition-colors hover:border-borda-forte">
                    <span className="font-display text-lg font-bold text-tinta">{g.titulo}</span>
                    <span className="mt-2 text-sm text-suave">{g.descricao}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <EspacoAnuncio id="guias-lista" className="mt-14" />
    </div>
  )
}
