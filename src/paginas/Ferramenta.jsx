import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AvisoRecuperado } from '../componentes/editor/AvisoRecuperado'
import { MeusProjetos } from '../componentes/editor/MeusProjetos'
import { Pilulas } from '../componentes/ListaFerramentas'
import { Icone } from '../componentes/Icone'
import { Aviso, Botao, SeloCategoria } from '../componentes/ui'
import { PAGINAS, caminhoDaCategoria, categoriaDa, corDa, editorDa, ferramentasDaCategoria, populares } from '../ferramentas/catalogo'
import { ComponenteFerramenta } from '../ferramentas/carregador'
import { ContextoEdicao } from '../nucleo/edicao'
import { temEntrega } from '../nucleo/entrega'
import { ContextoProjeto, NOME_PADRAO, atualizarProjeto, criarProjeto, descartarSeVazio, listarProjetos, ouvirProjetos, prefixoDoProjeto, renomearProjeto } from '../nucleo/projetos'
import { apagarTudo, esperarGravacoes } from '../nucleo/rascunho'
import { limparArquivosSoltos } from '../nucleo/arquivosSalvos'
import { ContextoSalvo } from '../nucleo/salvo'
import { registrarUso } from '../nucleo/preferencias'
import { Link } from '../nucleo/roteador'
import { textos } from '../textos'
import { ancoraDaFerramenta } from './Documentacao'

/** Erro inesperado dentro de uma ferramenta: não derruba a página inteira. */
class LimiteErro extends Component {
  state = { erro: null }
  static getDerivedStateFromError(erro) {
    return { erro }
  }
  componentDidCatch(erro) {
    console.error(erro)
  }
  render() {
    if (!this.state.erro) return this.props.children
    const falhaDeRede = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(String(this.state.erro?.message))
    return (
      <Aviso
        tom="erro"
        titulo={falhaDeRede ? 'Não foi possível carregar a ferramenta' : 'A ferramenta encontrou um erro'}
        acao={
          <Botao variante="secundario" tamanho="p" icone="recomecar" onClick={() => location.reload()}>
            Recarregar a página
          </Botao>
        }
      >
        {falhaDeRede
          ? 'Confira sua conexão. Se o site acabou de ser atualizado, recarregar resolve.'
          : 'Recarregue a página e tente de novo. Se continuar, tente com outro arquivo.'}
      </Aviso>
    )
  }
}

/** Nome do projeto aberto, no topo do editor (clique para renomear). */
function NomeDoProjeto({ slug, id }) {
  const [nome, setNome] = useState('')
  const [editando, setEditando] = useState(false)
  useEffect(() => {
    let vivo = true
    const ler = () => listarProjetos(slug).then((l) => vivo && setNome(l.find((x) => x.id === id)?.nome ?? NOME_PADRAO))
    ler()
    const parar = ouvirProjetos((s) => s === slug && ler())
    return () => {
      vivo = false
      parar()
    }
  }, [slug, id])
  const salvar = (v) => {
    setEditando(false)
    if (v.trim() && v.trim() !== nome) renomearProjeto(slug, id, v)
  }
  return editando ? (
    <input
      defaultValue={nome}
      aria-label="Nome do projeto"
      maxLength={80}
      autoFocus
      onFocus={(e) => e.target.select()}
      onBlur={(e) => salvar(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.target.blur()
        if (e.key === 'Escape') setEditando(false)
      }}
      className="h-7 w-56 max-w-full rounded-md border border-acento bg-superficie px-2 text-sm font-semibold text-tinta outline-none"
    />
  ) : (
    <button type="button" onClick={() => setEditando(true)} title="Renomear o projeto" className="inline-flex max-w-[16rem] items-center gap-1.5 truncate rounded-md px-1.5 py-0.5 text-sm text-suave hover:bg-superficie-2 hover:text-tinta" data-nome-projeto-aberto="">
      <span className="text-fraca">/</span>
      <span className="truncate">{nome}</span>
      <Icone nome="lapis" tamanho={12} className="shrink-0 text-fraca" />
    </button>
  )
}

function Carregando() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy="true" aria-label={textos.carregandoFerramenta}>
      <div className="esqueleto h-56 rounded-[var(--radius-cartao)]" />
      <div className="esqueleto h-56 rounded-[var(--radius-cartao)]" />
    </div>
  )
}

export function Ferramenta({ ferramenta, novoProjeto = false }) {
  const categoria = categoriaDa(ferramenta)
  // Mesma categoria; o conversor (sem categoria) mostra as mais usadas.
  const relacionadas = (categoria ? ferramentasDaCategoria(categoria.id) : populares())
    .filter((f) => f.slug !== ferramenta.slug)
    .slice(0, 8)
  const [emEdicao, setEmEdicao] = useState(false)
  // Página de editor (/pdf/merge): os projetos, o código e o que fica salvo são os do editor.
  const editor = editorDa(ferramenta)
  const slug = editor.slug

  // Editores: primeiro "Meus projetos"; cada edição salva no espaço do seu projeto.
  const comProjetos = Boolean(ferramenta.telaCheia)
  const [abertoEm, setAbertoEm] = useState(null) // { slug, id }
  const aberto = comProjetos && abertoEm?.slug === slug ? abertoEm.id : null
  const abrirProjeto = async (id) => {
    // Saiu de um projeto agora há pouco? Espera a gravação terminar antes de ler (senão leria o antigo).
    await esperarGravacoes()
    await limparArquivosSoltos(prefixoDoProjeto(slug, id)).catch(() => {})
    // Entra no histórico: o Voltar do navegador leva de volta à lista.
    history.pushState({ ...history.state, projeto: id }, '', location.href)
    setAbertoEm({ slug, id })
  }
  const fecharProjeto = () => {
    if (history.state?.projeto === aberto) history.back()
    else setAbertoEm(null)
  }
  const criandoPelaEntrega = useRef(false)
  // Veio por um atalho (/pdf/unir…): em vez de "Meus projetos", espera o projeto novo abrir.
  const [abrindoNovo, setAbrindoNovo] = useState(comProjetos && novoProjeto)
  useEffect(() => {
    if (!comProjetos) return undefined
    // Recarregou a página: volta para a lista (a entrada antiga no histórico deixa de valer).
    if (history.state?.projeto) history.replaceState({ ...history.state, projeto: null }, '', location.href)
    // Veio um arquivo de outra ferramenta (ex.: gravador → editor): já abre num projeto novo.
    // Ou veio por um atalho do editor: também abre direto num projeto novo.
    if ((temEntrega(slug) || novoProjeto) && !criandoPelaEntrega.current) {
      criandoPelaEntrega.current = true
      criarProjeto(slug)
        .then((p) => abrirProjeto(p.id))
        .finally(() => {
          criandoPelaEntrega.current = false
          setAbrindoNovo(false)
        })
    }
    const aoVoltar = () => setAbertoEm(history.state?.projeto ? { slug, id: history.state.projeto } : null)
    addEventListener('popstate', aoVoltar)
    return () => removeEventListener('popstate', aoVoltar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, comProjetos])
  // Projeto que foi criado e nunca recebeu nada não fica na lista.
  const anterior = useRef(null)
  useEffect(() => {
    const antes = anterior.current
    anterior.current = aberto ? { slug, id: aberto } : null
    if (antes && antes.id !== aberto) descartarSeVazio(antes.slug, antes.id)
  }, [slug, aberto])
  const fecharRef = useRef(fecharProjeto)
  fecharRef.current = fecharProjeto
  const projeto = useMemo(() => (aberto ? { slug, id: aberto, atualizar: (m) => atualizarProjeto(slug, aberto, m), sair: () => fecharRef.current() } : null), [slug, aberto])

  // O que a pessoa estava fazendo nesta ferramenta fica salvo (nucleo/salvo.js).
  // Ao voltar, avisa e oferece começar do zero.
  const prefixo = aberto ? prefixoDoProjeto(slug, aberto) : `ferramenta:${slug}:`
  const [recuperadoEm, setRecuperadoEm] = useState(null)
  const [geracao, setGeracao] = useState(0)
  const descartando = useRef(false)
  const salvo = useMemo(() => ({ prefixo, descartando, aoRecuperar: (quando) => setRecuperadoEm((q) => q ?? quando ?? Date.now()) }), [prefixo])
  // Começar do zero: apaga o salvo antes de remontar a ferramenta (senão ela leria o antigo).
  const comecarDoZero = async () => {
    descartando.current = true
    setRecuperadoEm(null)
    await apagarTudo(prefixo)
    setGeracao((g) => g + 1)
  }
  // Só depois de remontar (a ferramenta antiga grava ao sair; durante o descarte, não).
  useEffect(() => {
    descartando.current = false
  }, [geracao])

  useEffect(() => registrarUso(ferramenta.slug), [ferramenta.slug])

  // O navegador recusou gravar (sem espaço): avisa em vez de perder em silêncio.
  const [semEspaco, setSemEspaco] = useState(false)
  useEffect(() => {
    const f = () => setSemEspaco(true)
    addEventListener('hipotetic:sem-espaco', f)
    return () => removeEventListener('hipotetic:sem-espaco', f)
  }, [])

  // Editores: ocupam a largura toda, com um título compacto.
  const cheia = Boolean(ferramenta.telaCheia)

  return (
    <div className={cheia ? 'w-full px-3 sm:px-4' : 'container-pagina'}>
      {cheia ? (
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
          <SeloCategoria categoria={corDa(ferramenta)} icone={ferramenta.icone} tamanho="p" />
          <h1 className="text-base sm:text-lg">{ferramenta.titulo}</h1>
          {aberto ? <NomeDoProjeto slug={slug} id={aberto} /> : null}
          <p className={`inline-flex items-center gap-1.5 text-xs font-medium ${ferramenta.servidor ? 'text-alerta' : 'text-sucesso'}`} title={textos.noNavegadorDetalhe}>
            <Icone nome={ferramenta.servidor ? 'servidor' : 'seguro'} tamanho={13} />
            {ferramenta.servidor ? textos.noServidor : textos.noNavegador}
          </p>
        </header>
      ) : null}
      {/* Editores de tela cheia: só o título compacto acima (um <h1> por página). */}
      {cheia ? null : (
      <>
      <nav aria-label="Você está em" className="pt-6 text-[0.8125rem] text-fraca">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link para="/" className="hover:text-tinta">
              {textos.inicio}
            </Link>
          </li>
          {categoria ? (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link para={caminhoDaCategoria(categoria)} className="hover:text-tinta">
                  {categoria.nome}
                </Link>
              </li>
            </>
          ) : null}
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-suave">
            {ferramenta.nome}
          </li>
        </ol>
      </nav>

      <header className="mt-6 mb-8 flex flex-col gap-4 sm:flex-row sm:items-start">
        <SeloCategoria categoria={corDa(ferramenta)} icone={ferramenta.icone} tamanho="g" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[clamp(1.6rem,3.4vw,2.25rem)]">{ferramenta.titulo}</h1>
          <p className="mt-2 max-w-3xl text-[0.9375rem] text-suave">{ferramenta.descricao}</p>
          <p
            className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium ${ferramenta.servidor ? 'text-alerta' : 'text-sucesso'}`}
            title={ferramenta.servidor ? (ferramenta.servidorDetalhe ?? textos.noServidorDetalhe) : textos.noNavegadorDetalhe}
          >
            <Icone nome={ferramenta.servidor ? 'servidor' : 'seguro'} tamanho={14} />
            {ferramenta.servidor ? textos.noServidor : textos.noNavegador}
            <span className="font-normal text-fraca">
              · {ferramenta.servidor ? (ferramenta.servidorDetalhe ?? textos.noServidorDetalhe) : textos.noNavegadorDetalhe}
            </span>
          </p>
        </div>
      </header>
      </>
      )}

      {semEspaco ? (
        <Aviso tom="erro" className="mb-3" aoFechar={() => setSemEspaco(false)} titulo="O navegador ficou sem espaço para salvar">
          As últimas alterações podem não ter sido salvas. Exclua projetos que não usa mais (em Meus projetos) ou libere espaço no aparelho.
        </Aviso>
      ) : null}
      {recuperadoEm && !comProjetos ? <AvisoRecuperado quando={recuperadoEm} aoFechar={() => setRecuperadoEm(null)} aoRecomecar={comecarDoZero} /> : null}

      {comProjetos && !aberto && abrindoNovo ? (
        <div data-abrindo-projeto="">
          <Carregando />
        </div>
      ) : comProjetos && !aberto ? (
        <MeusProjetos ferramenta={editor} aoAbrir={abrirProjeto} />
      ) : (
        <LimiteErro key={`${slug}:${aberto ?? ''}`}>
          <ContextoEdicao.Provider value={setEmEdicao}>
            <ContextoProjeto.Provider value={projeto}>
              <ContextoSalvo.Provider value={salvo}>
                <Suspense fallback={<Carregando />}>
                  <ComponenteFerramenta key={`${geracao}:${aberto ?? ''}`} ferramenta={editor} />
                </Suspense>
              </ContextoSalvo.Provider>
            </ContextoProjeto.Provider>
          </ContextoEdicao.Provider>
        </LimiteErro>
      )}

      {/* Antes de começar (ou fora dos editores): perguntas, documentação e ferramentas relacionadas. Editando: só a ferramenta. */}
      {!emEdicao && !cheia && ferramenta.perguntas?.length ? (
        <section aria-labelledby="titulo-perguntas" className="mt-16 max-w-3xl">
          <h2 id="titulo-perguntas" className="mb-4 text-xl">
            {textos.perguntas}
          </h2>
          <div className="flex flex-col divide-y divide-borda rounded-[var(--radius-cartao)] border border-borda bg-superficie">
            {ferramenta.perguntas.map((q) => (
              <details key={q.p} className="group px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[0.9375rem] font-semibold text-tinta">
                  {q.p}
                  <Icone nome="setaBaixo" tamanho={16} className="shrink-0 text-fraca transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-sm text-suave">{q.r}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      {!emEdicao && !cheia ? (
        <p className={`mt-16 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-suave ${cheia ? 'container-pagina' : ''}`}>
          <Icone nome="ajuda" tamanho={16} className="text-fraca" />
          {textos.duvidas}
          <Link para={`${PAGINAS.documentacao}#${ancoraDaFerramenta(ferramenta)}`} className="inline-flex items-center gap-1 font-semibold text-tinta underline decoration-borda-forte underline-offset-4 hover:decoration-tinta">
            Veja na documentação
            <Icone nome="seta" tamanho={14} />
          </Link>
        </p>
      ) : null}

      {!emEdicao && !cheia && relacionadas.length ? (
        <section aria-labelledby="titulo-relacionadas" className={`mt-16 ${cheia ? 'container-pagina' : ''}`}>
          <h2 id="titulo-relacionadas" className="mb-4 text-xl">
            {textos.relacionadas}
          </h2>
          <Pilulas lista={relacionadas} />
        </section>
      ) : null}
    </div>
  )
}
