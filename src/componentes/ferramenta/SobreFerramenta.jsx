import { Pilulas } from '../ListaFerramentas'
import { Icone } from '../Icone'
import { ferramentaPorSlug } from '../../ferramentas/catalogo'
import { conteudoDa, precarregarConteudo } from '../../ferramentas/conteudo'
import { caminhoDoGuia, guiasDaFerramenta } from '../../guias'
import { Link } from '../../nucleo/roteador'
import { textos } from '../../textos'

/**
 * Texto da página da ferramenta, abaixo dela: para que serve, como usar,
 * formatos, perguntas frequentes e ferramentas relacionadas
 * (src/ferramentas/conteudo/). É o que explica a página para quem chega pela
 * busca; some enquanto um arquivo está aberto (a página mostra só o editor).
 *
 * As perguntas daqui são as mesmas do FAQPage (nucleo/rotas.js): o que está
 * nos dados estruturados é exatamente o que aparece na página.
 */
export function SobreFerramenta({ ferramenta, relacionadasPadrao = [] }) {
  const conteudo = conteudoDa(ferramenta)
  // Navegação interna: o arquivo da categoria ainda não chegou (o <Suspense> de fora espera).
  if (conteudo === undefined) throw precarregarConteudo(ferramenta)

  // Guias que citam esta ferramenta (lista em src/guias/lista.js).
  const guias = guiasDaFerramenta(ferramenta.slug)
  const relacionadas = conteudo?.relacionadas?.map(ferramentaPorSlug).filter(Boolean) ?? relacionadasPadrao
  const perguntas = conteudo?.perguntas ?? []

  return (
    <div className="mt-16 flex flex-col gap-14">
      {conteudo ? (
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <section aria-labelledby="titulo-sobre">
            <h2 id="titulo-sobre" className="mb-4 text-xl">
              {textos.paraQueServe}
            </h2>
            <div className="flex max-w-prose flex-col gap-3 text-[0.9375rem] leading-relaxed text-suave">
              {conteudo.sobre.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {conteudo.formatos ? (
              <dl className="mt-6 grid max-w-prose gap-3 text-sm sm:grid-cols-2">
                {[
                  [textos.formatosEntrada, conteudo.formatos.entrada],
                  [textos.formatosSaida, conteudo.formatos.saida],
                ].map(([rotulo, lista]) =>
                  lista?.length ? (
                    <div key={rotulo} className="rounded-[var(--radius-cartao)] border border-borda bg-superficie px-4 py-3">
                      <dt className="text-xs font-semibold tracking-wide text-fraca uppercase">{rotulo}</dt>
                      <dd className="mt-1 text-texto">{lista.join(', ')}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
            ) : null}
          </section>

          <section aria-labelledby="titulo-como-usar">
            <h2 id="titulo-como-usar" className="mb-4 text-xl">
              {textos.comoUsar}
            </h2>
            <ol className="flex max-w-prose flex-col gap-3">
              {conteudo.passos.map((passo, i) => (
                <li key={passo} className="flex gap-3 text-[0.9375rem] leading-relaxed text-suave">
                  <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full border border-borda bg-superficie font-display text-sm font-bold text-tinta tabular-nums">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{passo}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : null}

      {perguntas.length ? (
        <section aria-labelledby="titulo-perguntas" className="max-w-3xl">
          <h2 id="titulo-perguntas" className="mb-4 text-xl">
            {textos.perguntas}
          </h2>
          <div className="flex flex-col divide-y divide-borda rounded-[var(--radius-cartao)] border border-borda bg-superficie">
            {perguntas.map((q) => (
              <details key={q.p} className="group px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[0.9375rem] font-semibold text-tinta">
                  <h3 className="text-[0.9375rem] font-semibold">{q.p}</h3>
                  <Icone nome="setaBaixo" tamanho={16} className="shrink-0 text-fraca transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-sm text-suave">{q.r}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      {relacionadas.length ? (
        <section aria-labelledby="titulo-relacionadas">
          <h2 id="titulo-relacionadas" className="mb-4 text-xl">
            {textos.relacionadas}
          </h2>
          <Pilulas lista={relacionadas} />
        </section>
      ) : null}

      {guias.length ? (
        <section aria-labelledby="titulo-guias" className="max-w-3xl">
          <h2 id="titulo-guias" className="mb-4 text-xl">
            {textos.guiasRelacionados}
          </h2>
          <ul className="space-y-3">
            {guias.map((g) => (
              <li key={g.slug}>
                <Link para={caminhoDoGuia(g)} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta">
                  {g.titulo}
                </Link>
                <p className="mt-1 text-sm text-suave">{g.descricao}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
