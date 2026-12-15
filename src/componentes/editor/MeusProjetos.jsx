import { useEffect, useRef, useState } from 'react'
import { corDa, ferramentaPorSlug } from '../../ferramentas/catalogo'
import { baixarBlob, formatarBytes } from '../../nucleo/arquivos'
import {
  EXTENSOES_PROJETO,
  ErroProjeto,
  criarProjeto,
  duplicarProjeto,
  excluirProjeto,
  exportarProjeto,
  importarProjeto,
  lerPrevia,
  limparNuncaUsados,
  listarProjetos,
  nomeVisivel,
  ouvirProjetos,
  renomearProjeto,
} from '../../nucleo/projetos'
import { haQuanto } from '../../nucleo/rascunho'
import { Link } from '../../nucleo/roteador'
import { Icone } from '../Icone'
import { Aviso, Botao, SeloCategoria } from '../ui'
import { t } from '../../i18n/index.js'
import { Trad } from '../../i18n/Trad.jsx'

const ACEITA = [...EXTENSOES_PROJETO, 'zip'].map((e) => `.${e}`).join(',')
const ehArquivoDeProjeto = (a) => new RegExp(`\\.(${[...EXTENSOES_PROJETO, 'zip'].join('|')})$`, 'i').test(a?.name ?? '')

/**
 * "Meus projetos": a primeira tela dos editores. Cada edição fica salva como
 * um projeto (o último mexido primeiro), com prévia; dá para abrir, criar
 * outro, renomear, compartilhar (arquivo do projeto), duplicar e excluir.
 */
export function MeusProjetos({ ferramenta, aoAbrir }) {
  const slug = ferramenta.slug
  const [lista, setLista] = useState(null)
  const [criando, setCriando] = useState(false)
  const [importando, setImportando] = useState(false)
  const [erro, setErro] = useState(null) // { mensagem, editor? }
  const [soltando, setSoltando] = useState(false)
  const entrada = useRef(null)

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

  /** Projeto recebido (arquivo .fileosophy, ou .hipotetic dos antigos): vira um projeto novo e já abre. */
  const importar = async (arquivo) => {
    if (!arquivo) return
    setErro(null)
    setImportando(true)
    try {
      const p = await importarProjeto(slug, arquivo)
      aoAbrir(p.id)
    } catch (e) {
      if (!(e instanceof ErroProjeto)) console.warn(e)
      setErro({ mensagem: e?.message ?? t('Não foi possível abrir este projeto.'), editor: e?.editor })
    } finally {
      setImportando(false)
    }
  }

  const botaoImportar = (
    <button
      type="button"
      onClick={() => entrada.current?.click()}
      disabled={importando}
      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-suave hover:bg-superficie-2 hover:text-tinta disabled:cursor-wait"
      data-importar-projeto=""
    >
      <Icone nome={importando ? 'carregando' : 'pasta'} tamanho={16} className={importando ? 'animate-girar' : ''} />
      {importando ? t('Abrindo o projeto…') : t('Abrir projeto recebido')}
    </button>
  )
  const outro = erro?.editor ? ferramentaPorSlug(erro.editor) : null

  return (
    <section
      aria-labelledby="titulo-projetos"
      className={`container-pagina relative pt-2 pb-16 ${soltando ? 'after:pointer-events-none after:absolute after:inset-0 after:rounded-[var(--radius-cartao)] after:border-2 after:border-dashed after:border-acento after:bg-acento/5' : ''}`}
      data-meus-projetos=""
      onDragOver={(e) => {
        if (![...e.dataTransfer.items].some((i) => i.kind === 'file')) return
        e.preventDefault()
        setSoltando(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSoltando(false)}
      onDrop={(e) => {
        e.preventDefault()
        setSoltando(false)
        const arquivo = [...e.dataTransfer.files].find(ehArquivoDeProjeto) ?? e.dataTransfer.files[0]
        importar(arquivo)
      }}
    >
      <input ref={entrada} type="file" accept={ACEITA} hidden onChange={(e) => (importar(e.target.files?.[0]), (e.target.value = ''))} data-entrada-projeto="" />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id="titulo-projetos" className="text-xl sm:text-2xl">
            {t('Meus projetos')}
          </h2>
          <p className="mt-1 text-sm text-suave">{t('Cada edição fica salva aqui, neste navegador. Nada sai do seu aparelho.')}</p>
        </div>
        {lista?.length ? botaoImportar : null}
      </div>

      {erro ? (
        <Aviso tom="erro" className="mb-5" aoFechar={() => setErro(null)} acao={outro ? <Link para={`/${outro.slug}`} className="font-semibold text-tinta underline underline-offset-4">{t('Abrir no {editor}', { editor: outro.nome })}</Link> : null}>
          {erro.mensagem}
          {outro ? ` ${t('Ele abre no {editor}.', { editor: outro.nome })}` : null}
        </Aviso>
      ) : null}

      {!lista ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4" aria-busy="true" aria-label={t('Carregando os projetos')}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="esqueleto aspect-[4/4.1] rounded-[var(--radius-cartao)]" />
          ))}
        </div>
      ) : !lista.length ? (
        // Nenhum projeto ainda: um botão grande, no meio.
        <div className="flex flex-col items-center gap-4 py-6 sm:py-10">
          <button
            type="button"
            onClick={novo}
            disabled={criando}
            className="group flex aspect-[4/3] w-full max-w-md flex-col items-center justify-center gap-4 rounded-[var(--radius-cartao)] border-2 border-dashed border-borda-forte bg-superficie-2 px-6 text-center transition-colors hover:border-acento hover:bg-acento/5 disabled:cursor-wait"
            data-novo-projeto=""
            data-novo-projeto-cartao=""
          >
            <span className="grid size-20 place-items-center rounded-full bg-marca text-sobre-marca shadow-[var(--shadow-cartao)] transition-transform group-hover:scale-105">
              <Icone nome={criando ? 'carregando' : 'mais'} tamanho={36} className={criando ? 'animate-girar' : ''} />
            </span>
            <span className="text-xl font-semibold text-tinta">{t('Novo projeto')}</span>
            <span className="max-w-xs text-sm text-suave">{t('Comece sua primeira edição. Ela fica salva aqui para você voltar quando quiser.')}</span>
          </button>
          {botaoImportar}
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
          <li className="flex">
            <button
              type="button"
              onClick={novo}
              disabled={criando}
              className="group flex w-full flex-col overflow-hidden rounded-[var(--radius-cartao)] border border-dashed border-borda-forte bg-superficie-2 text-left transition-colors hover:border-acento disabled:cursor-wait"
              data-novo-projeto=""
              data-novo-projeto-cartao=""
            >
              <span className="grid aspect-[4/3] w-full place-items-center border-b border-dashed border-borda-forte">
                <span className="grid size-14 place-items-center rounded-full bg-superficie text-tinta shadow-[var(--shadow-cartao)] transition-transform group-hover:scale-105">
                  <Icone nome={criando ? 'carregando' : 'mais'} tamanho={26} className={criando ? 'animate-girar' : ''} />
                </span>
              </span>
              <span className={RODAPE}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-tinta">{t('Novo projeto')}</span>
                  <span className="mt-0.5 block text-xs text-fraca">{t('Comece do zero')}</span>
                </span>
              </span>
            </button>
          </li>
          {lista.map((x) => (
            <CartaoProjeto key={x.id} slug={slug} projeto={x} ferramenta={ferramenta} aoAbrir={() => aoAbrir(x.id)} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Rodapé dos cartões (o mesmo no "Novo projeto" e nos projetos: ficam do mesmo tamanho). */
const RODAPE = 'flex h-16 w-full items-center gap-1 px-3 pr-2'

function CartaoProjeto({ slug, projeto, ferramenta, aoAbrir }) {
  const { id, nome: nomeGuardado, mexido, vazio, previa } = projeto
  const nome = nomeVisivel(nomeGuardado)
  const [url, setUrl] = useState(null)
  const [renomeando, setRenomeando] = useState(false)
  const [menu, setMenu] = useState(false)
  const [painel, setPainel] = useState(null) // null | 'excluir' | 'compartilhar'
  const [ocupado, setOcupado] = useState(false)
  const entrada = useRef(null)
  const caixaMenu = useRef(null)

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

  // Menu: fecha clicando fora ou com Esc.
  useEffect(() => {
    if (!menu) return undefined
    const fora = (e) => !caixaMenu.current?.contains(e.target) && setMenu(false)
    const esc = (e) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [menu])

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
  const acao = (fn) => () => {
    setMenu(false)
    fn()
  }

  return (
    <li className="cartao relative flex flex-col overflow-hidden" data-projeto={id}>
      <button type="button" onClick={aoAbrir} className="group relative aspect-[4/3] w-full overflow-hidden border-b border-borda bg-superficie-2" aria-label={t('Abrir {nome}', { nome })} data-abrir-projeto="">
        {url ? (
          <img src={url} alt="" className="xadrez absolute inset-2 m-auto max-h-[calc(100%-1rem)] max-w-[calc(100%-1rem)] rounded-sm object-contain shadow-[var(--shadow-cartao)] transition-transform duration-200 group-hover:scale-[1.03]" draggable={false} />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-fraca">
            <SeloCategoria categoria={corDa(ferramenta)} icone={ferramenta.icone} tamanho="g" className="opacity-60" />
            <span className="text-xs">{vazio ? t('Sem arquivo ainda') : t('Abra para gerar a prévia')}</span>
          </span>
        )}
      </button>
      <div className={RODAPE}>
        <div className="min-w-0 flex-1">
          {renomeando ? (
            <input
              ref={entrada}
              defaultValue={nome}
              aria-label={t('Nome do projeto')}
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
          <p className="mt-0.5 truncate text-xs text-fraca">{t('Editado {quando}', { quando: haQuanto(mexido) })}</p>
        </div>
        <div ref={caixaMenu} className="contents">
          <button
            type="button"
            title={t('Opções do projeto')}
            aria-label={t('Opções do projeto')}
            aria-haspopup="menu"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
            disabled={ocupado}
            className={`grid size-8 shrink-0 place-items-center rounded-lg hover:bg-superficie-2 hover:text-tinta disabled:opacity-40 ${menu ? 'bg-superficie-2 text-tinta' : 'text-fraca'}`}
            data-opcoes-projeto=""
          >
            <Icone nome="opcoes" tamanho={17} />
          </button>
          {menu ? (
            <div role="menu" className="absolute right-2 bottom-[4.25rem] z-20 flex min-w-44 flex-col rounded-xl border border-borda bg-superficie p-1 shadow-[var(--shadow-flutuante)]">
              <ItemMenu icone="lapis" onClick={acao(() => setRenomeando(true))} data-renomear-projeto="">
                {t('Renomear')}
              </ItemMenu>
              <ItemMenu icone="compartilhar" onClick={acao(() => setPainel('compartilhar'))} disabled={vazio} data-compartilhar-projeto="">
                {t('Compartilhar')}
              </ItemMenu>
              <ItemMenu icone="copiar" onClick={acao(() => fazer(() => duplicarProjeto(slug, id)))} data-duplicar-projeto="">
                {t('Duplicar')}
              </ItemMenu>
              <ItemMenu icone="apagar" perigo onClick={acao(() => setPainel('excluir'))} data-excluir-projeto="">
                {t('Excluir')}
              </ItemMenu>
            </div>
          ) : null}
        </div>
      </div>

      {painel === 'excluir' ? (
        <Painel rotulo={t('Excluir projeto')} data-confirmar-exclusao="">
          <p className="text-sm font-semibold text-tinta">
            <Trad texto="Excluir “{nome}”?" nome={<span className="break-all">{nome}</span>} />
          </p>
          <p className="text-xs text-suave">{t('O projeto e os arquivos dele somem deste navegador. Não dá para desfazer.')}</p>
          <div className="flex gap-2">
            <Botao variante="secundario" tamanho="p" onClick={() => setPainel(null)} autoFocus>
              {t('Cancelar')}
            </Botao>
            <Botao variante="perigo" tamanho="p" icone="apagar" carregando={ocupado} onClick={() => fazer(() => excluirProjeto(slug, id))} data-confirmar-excluir="">
              {t('Excluir')}
            </Botao>
          </div>
        </Painel>
      ) : null}
      {painel === 'compartilhar' ? <PainelCompartilhar slug={slug} id={id} nome={nome} ferramenta={ferramenta} aoFechar={() => setPainel(null)} /> : null}
    </li>
  )
}

function ItemMenu({ icone, perigo = false, children, ...props }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium disabled:opacity-40 ${perigo ? 'text-perigo hover:bg-perigo-suave' : 'text-tinta hover:bg-superficie-2'}`}
      {...props}
    >
      <Icone nome={icone} tamanho={15} className={perigo ? '' : 'text-suave'} />
      {children}
    </button>
  )
}

/** Camada por cima do cartão (confirmar exclusão, compartilhar). */
function Painel({ rotulo, children, ...props }) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-superficie/95 p-4 text-center backdrop-blur-sm" role="alertdialog" aria-label={rotulo} {...props}>
      {children}
    </div>
  )
}

/**
 * Compartilhar: gera o arquivo do projeto (tudo: arquivos e edições). No
 * celular, "Enviar" abre o menu do aparelho (WhatsApp, e-mail…); senão, baixa.
 */
function PainelCompartilhar({ slug, id, nome, ferramenta, aoFechar }) {
  const [estado, setEstado] = useState({ fase: 'gerando' }) // gerando | pronto { arquivo, enviar } | erro
  useEffect(() => {
    let vivo = true
    exportarProjeto(slug, id)
      .then((arquivo) => {
        if (!vivo) return
        let enviar = false
        try {
          enviar = Boolean(navigator.canShare?.({ files: [arquivo] }))
        } catch {
          enviar = false
        }
        setEstado({ fase: 'pronto', arquivo, enviar })
      })
      .catch((e) => vivo && setEstado({ fase: 'erro', mensagem: e?.message ?? t('Não foi possível gerar o arquivo do projeto.') }))
    return () => {
      vivo = false
    }
  }, [slug, id])
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [aoFechar])

  const enviar = async () => {
    try {
      await navigator.share({ files: [estado.arquivo], title: nome })
      aoFechar()
    } catch (e) {
      if (e?.name !== 'AbortError') baixarBlob(estado.arquivo, estado.arquivo.name)
    }
  }

  return (
    <Painel rotulo={t('Compartilhar projeto')} data-painel-compartilhar="">
      <p className="text-sm font-semibold text-tinta">
        <Trad texto="Compartilhar “{nome}”" nome={<span className="break-all">{nome}</span>} />
      </p>
      {estado.fase === 'gerando' ? (
        <p className="flex items-center gap-2 text-xs text-suave" role="status">
          <Icone nome="carregando" tamanho={14} className="animate-girar" />
          {t('Preparando o arquivo do projeto…')}
        </p>
      ) : estado.fase === 'erro' ? (
        <p className="text-xs text-perigo">{estado.mensagem}</p>
      ) : (
        <p className="text-xs text-suave">
          <Trad
            texto="Um arquivo com tudo ({tamanho}). Quem receber abre em {meus} do {editor}, em {abrir}."
            vars={{ tamanho: formatarBytes(estado.arquivo.size), editor: ferramenta.nome }}
            meus={<em>{t('Meus projetos')}</em>}
            abrir={<em>{t('Abrir projeto recebido')}</em>}
          />
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {estado.fase === 'pronto' && estado.enviar ? (
          <Botao tamanho="p" icone="compartilhar" onClick={enviar} data-enviar-projeto="">
            {t('Enviar')}
          </Botao>
        ) : null}
        {estado.fase !== 'erro' ? (
          <Botao
            variante={estado.enviar ? 'secundario' : 'primario'}
            tamanho="p"
            icone="baixar"
            carregando={estado.fase === 'gerando'}
            onClick={() => {
              baixarBlob(estado.arquivo, estado.arquivo.name)
              aoFechar()
            }}
            data-baixar-projeto=""
          >
            {t('Baixar')}
          </Botao>
        ) : null}
      </div>
      <button type="button" onClick={aoFechar} className="rounded-md px-2 py-1 text-xs font-semibold text-suave hover:bg-superficie-2 hover:text-tinta">
        {estado.fase === 'erro' ? t('Fechar') : t('Cancelar')}
      </button>
    </Painel>
  )
}
