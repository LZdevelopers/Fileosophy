import { useEffect, useRef, useState } from 'react'
import { criarProjeto, duplicarProjeto, excluirProjeto, lerPrevia, limparNuncaUsados, listarProjetos, ouvirProjetos, renomearProjeto } from '../../nucleo/projetos'
import { haQuanto } from '../../nucleo/rascunho'
import { Icone } from '../Icone'
import { Botao } from '../ui'

/**
 * "Meus projetos": a primeira tela dos editores. Cada edição fica salva como
 * um projeto (o último mexido primeiro), com prévia; dá para abrir, criar
 * outro, renomear, duplicar e excluir.
 */
export function MeusProjetos({ ferramenta, aoAbrir }) {
  const slug = ferramenta.slug
  const [lista, setLista] = useState(null)
  const [criando, setCriando] = useState(false)

  useEffect(() => {
    let vivo = true
    const carregar = () => listarProjetos(slug).then((l) => vivo && setLista(l))
    limparNuncaUsados(slug).finally(carregar)
    const parar = ouvirProjetos((s) => s === slug && carregar())
    return () => {
      vivo = false
      parar()
    }
  }, [slug])

  const novo = async () => {
    setCriando(true)
    try {
      const p = await criarProjeto(slug)
      aoAbrir(p.id)
    } finally {
      setCriando(false)
    }
  }

  return (
    <section aria-labelledby="titulo-projetos" className="container-pagina pt-2 pb-16" data-meus-projetos="">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id="titulo-projetos" className="text-xl sm:text-2xl">
            Meus projetos
          </h2>
          <p className="mt-1 text-sm text-suave">Cada edição fica salva aqui, neste navegador. Nada sai do seu aparelho.</p>
        </div>
        <Botao icone="mais" onClick={novo} carregando={criando} data-novo-projeto="">
          Novo projeto
        </Botao>
      </div>

      {!lista ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4" aria-busy="true" aria-label="Carregando os projetos">
          {[0, 1, 2].map((i) => (
            <div key={i} className="esqueleto aspect-[4/3.6] rounded-[var(--radius-cartao)]" />
          ))}
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
          <li>
            <button
              type="button"
              onClick={novo}
              disabled={criando}
              className="flex h-20 w-full flex-row items-center justify-center gap-3 rounded-[var(--radius-cartao)] sm:aspect-[4/3.6] sm:h-auto sm:flex-col border-2 border-dashed border-borda-forte bg-superficie-2 px-4 text-center text-suave transition-colors hover:border-fraca hover:text-tinta disabled:cursor-wait"
              data-novo-projeto-cartao=""
            >
              <span className="grid size-10 place-items-center rounded-full bg-superficie text-tinta shadow-[var(--shadow-cartao)] sm:size-12">
                <Icone nome="mais" tamanho={22} />
              </span>
              <span className="text-sm font-semibold text-tinta">Novo projeto</span>
              <span className="hidden text-xs text-fraca sm:block">{lista.length ? 'Comece outra edição do zero' : 'Seu primeiro projeto aparece aqui'}</span>
            </button>
          </li>
          {lista.map((x) => (
            <CartaoProjeto key={x.id} slug={slug} projeto={x} icone={ferramenta.icone} aoAbrir={() => aoAbrir(x.id)} />
          ))}
        </ul>
      )}
    </section>
  )
}

function CartaoProjeto({ slug, projeto, icone, aoAbrir }) {
  const { id, nome, mexido, vazio, previa } = projeto
  const [url, setUrl] = useState(null)
  const [renomeando, setRenomeando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const entrada = useRef(null)

  // A prévia é lida de novo quando muda (o número sobe a cada prévia nova).
  useEffect(() => {
    if (!previa) return setUrl(null)
    let vivo = true
    let u = null
    lerPrevia(slug, id).then((blob) => {
      if (!vivo || !blob) return
      u = URL.createObjectURL(blob)
      setUrl(u)
    })
    return () => {
      vivo = false
      if (u) URL.revokeObjectURL(u)
    }
  }, [slug, id, previa])

  useEffect(() => {
    if (renomeando) entrada.current?.select()
  }, [renomeando])

  const salvarNome = () => {
    const v = entrada.current?.value ?? ''
    setRenomeando(false)
    if (v.trim() && v.trim() !== nome) renomearProjeto(slug, id, v)
  }
  const fazer = async (fn) => {
    setOcupado(true)
    try {
      await fn()
    } finally {
      setOcupado(false)
    }
  }

  return (
    <li className="cartao relative flex flex-col overflow-hidden" data-projeto={id}>
      <button type="button" onClick={aoAbrir} className="group relative grid aspect-[4/3] w-full place-items-center overflow-hidden border-b border-borda bg-superficie-2 p-2" aria-label={`Abrir ${nome}`} data-abrir-projeto="">
        {url ? (
          <img src={url} alt="" className="xadrez absolute inset-2 m-auto max-h-[calc(100%-1rem)] max-w-[calc(100%-1rem)] rounded-sm object-contain shadow-[var(--shadow-cartao)] transition-transform duration-200 group-hover:scale-[1.03]" draggable={false} />
        ) : (
          <span className="flex flex-col items-center gap-2 text-fraca">
            <Icone nome={icone} tamanho={30} />
            <span className="text-xs">{vazio ? 'Sem arquivo ainda' : 'Abra para gerar a prévia'}</span>
          </span>
        )}
      </button>
      <div className="flex items-start gap-1 p-3 pr-2">
        <div className="min-w-0 flex-1">
          {renomeando ? (
            <input
              ref={entrada}
              defaultValue={nome}
              aria-label="Nome do projeto"
              maxLength={80}
              onBlur={salvarNome}
              onKeyDown={(e) => {
                if (e.key === 'Enter') salvarNome()
                if (e.key === 'Escape') setRenomeando(false)
              }}
              className="h-7 w-full rounded-md border border-acento bg-superficie px-1.5 text-sm font-semibold text-tinta outline-none"
              data-nome-projeto-entrada=""
            />
          ) : (
            <button type="button" onClick={aoAbrir} className="block w-full truncate text-left text-sm font-semibold text-tinta hover:underline" title={nome} data-nome-projeto="">
              {nome}
            </button>
          )}
          <p className="mt-0.5 text-xs text-fraca">Editado {haQuanto(mexido)}</p>
        </div>
        <BotaoIcone icone="lapis" rotulo="Renomear" onClick={() => setRenomeando(true)} disabled={ocupado} data-renomear-projeto="" />
        <BotaoIcone icone="copiar" rotulo="Duplicar" onClick={() => fazer(() => duplicarProjeto(slug, id))} disabled={ocupado} data-duplicar-projeto="" />
        <BotaoIcone icone="apagar" rotulo="Excluir" onClick={() => setConfirmando(true)} disabled={ocupado} data-excluir-projeto="" />
      </div>
      {confirmando ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-superficie/95 p-4 text-center backdrop-blur-sm" role="alertdialog" aria-label="Excluir projeto" data-confirmar-exclusao="">
          <p className="text-sm font-semibold text-tinta">
            Excluir <span className="break-all">“{nome}”</span>?
          </p>
          <p className="text-xs text-suave">O projeto e os arquivos dele somem deste navegador. Não dá para desfazer.</p>
          <div className="flex gap-2">
            <Botao variante="secundario" tamanho="p" onClick={() => setConfirmando(false)} autoFocus>
              Cancelar
            </Botao>
            <Botao variante="perigo" tamanho="p" icone="apagar" carregando={ocupado} onClick={() => fazer(() => excluirProjeto(slug, id))} data-confirmar-excluir="">
              Excluir
            </Botao>
          </div>
        </div>
      ) : null}
    </li>
  )
}

function BotaoIcone({ icone, rotulo, ...props }) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} className="grid size-8 shrink-0 place-items-center rounded-lg text-fraca hover:bg-superficie-2 hover:text-tinta disabled:opacity-40" {...props}>
      <Icone nome={icone} tamanho={15} />
    </button>
  )
}
