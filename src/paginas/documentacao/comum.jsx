/** Peças da documentação usadas pelo texto de cada língua (pt.jsx, en.jsx, es.jsx) e pela página. */
import { caminhoDa, ferramentaPorSlug } from '../../ferramentas/catalogo'
import { Link } from '../../nucleo/roteador'

/** Âncora de uma ferramenta na documentação: /docs#ferramenta-pdf-editor. */
export const ancoraDaFerramenta = (f) => `ferramenta-${f.slug.replace(/\//g, '-')}`

export const Tecla = ({ children }) => <kbd className="rounded-md border border-borda-forte bg-superficie-2 px-1.5 py-px font-mono text-[0.75rem] text-tinta">{children}</kbd>

export function Tabela({ cabecalho, linhas }) {
  return (
    <div className="rolagem-fina my-4 overflow-x-auto rounded-xl border border-borda">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-superficie-2 text-xs font-semibold tracking-wide text-fraca uppercase">
          <tr>
            {cabecalho.map((c) => (
              <th key={c} className="px-3 py-2">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">
          {linhas.map((l, i) => (
            <tr key={i}>
              {l.map((c, j) => (
                <td key={j} className="px-3 py-2 align-top text-texto">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const LinkFerramenta = ({ slug, children }) => {
  const f = ferramentaPorSlug(slug)
  if (!f) return children ?? null
  return (
    <Link para={caminhoDa(f)} className="font-semibold text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta">
      {children ?? f.nome}
    </Link>
  )
}
