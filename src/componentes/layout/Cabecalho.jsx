import { useCallback, useEffect, useRef, useState } from 'react'
import { CAMINHO_CONVERSOR, CONVERSOR, PAGINAS, categoriasComFerramentas, caminhoDa, ferramentasDaCategoria, gruposDaCategoria } from '../../ferramentas/catalogo'
import { definirTema, useTema } from '../../nucleo/preferencias'
import { Link, useRota } from '../../nucleo/roteador'
import { rodape, textos } from '../../textos'
import { t } from '../../i18n/index.js'
import { Icone } from '../Icone'
import { Glifo } from '../inicio/Glifo'
import { SeloCategoria } from '../ui'
import { ehEditor } from '../ferramenta/Atalhos'
import { PaletaBusca, useAtalhoBusca } from './Busca'
import { Marca } from './Marca'
import { SeletorIdioma } from './SeletorIdioma'

function BotaoTema() {
  const tema = useTema()
  const escuro = tema === 'dark'
  return (
    <button
      type="button"
      onClick={() => definirTema(escuro ? 'light' : 'dark')}
      aria-label={escuro ? textos.temaClaro : textos.temaEscuro}
      title={escuro ? textos.temaClaro : textos.temaEscuro}
      className="grid size-9 shrink-0 place-items-center rounded-lg text-suave transition-colors hover:bg-superficie-2 hover:text-tinta"
    >
      <Icone nome={escuro ? 'claro' : 'escuro'} tamanho={18} />
    </button>
  )
}

/**
 * Menu do celular e do tablet (abaixo de xl): no celular ocupa a tela toda; a
 * partir de 640px é um painel à direita. No alto, a marca e o fechar (no lugar
 * do cabeçalho); depois a busca, os dois atalhos (conversor e todas as
 * ferramentas) e as categorias numa sanfona, uma aberta por vez (a da página
 * atual já vem aberta), com o editor primeiro. Embaixo, guias, documentação,
 * sobre e contato.
 */
function MenuCelular({ aberto, aoFechar, aoBuscar, categoriaAtual }) {
  const dialogo = useRef(null)
  const { caminho } = useRota()

  useEffect(() => {
    const d = dialogo.current
    if (aberto && !d.open) d.showModal()
    else if (!aberto && d.open) d.close()
  }, [aberto])

  // Navegou: fecha.
  useEffect(() => aoFechar(), [caminho, aoFechar])

  const atalho = 'flex flex-col gap-3 rounded-2xl border border-borda bg-superficie p-3.5 transition-colors hover:border-borda-forte active:bg-superficie-2'
  return (
    <dialog
      ref={dialogo}
      onClose={aoFechar}
      onClick={(e) => e.target === dialogo.current && aoFechar()}
      aria-label={textos.menu}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-none bg-fundo p-0 text-texto opacity-100 transition-[opacity,translate] duration-200 ease-out backdrop:bg-sobreposicao sm:w-[26rem] sm:border-l sm:border-borda starting:open:translate-y-2 starting:open:opacity-0 sm:starting:open:translate-x-4 sm:starting:open:translate-y-0"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-15 shrink-0 items-center justify-between gap-3 border-b border-borda px-4 sm:px-6">
          <Marca />
          <button type="button" onClick={aoFechar} aria-label={textos.fechar} className="grid size-10 place-items-center rounded-lg text-suave hover:bg-superficie-2 hover:text-tinta">
            <Icone nome="fechar" tamanho={20} />
          </button>
        </div>
        <nav aria-label={textos.menu} className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-10 sm:px-6">
          <button
            type="button"
            onClick={aoBuscar}
            className="flex h-12 w-full items-center gap-3 rounded-[var(--radius-controle)] border border-borda bg-superficie px-4 text-left text-[0.9375rem] text-fraca transition-colors hover:border-borda-forte"
          >
            <Icone nome="buscar" tamanho={18} className="shrink-0" />
            {textos.buscarFerramenta}
          </button>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <Link para={CAMINHO_CONVERSOR} className={atalho}>
              <SeloCategoria categoria="conversor" icone="conversor" tamanho="m" />
              <span className="text-sm leading-snug font-semibold text-tinta">{CONVERSOR.nome}</span>
            </Link>
            <Link para={PAGINAS.ferramentas} className={atalho}>
              <SeloCategoria categoria="utilitarios" icone="lista" tamanho="m" />
              <span className="text-sm leading-snug font-semibold text-tinta">{t('Todas as ferramentas')}</span>
            </Link>
          </div>

          <p className="mt-7 mb-2.5 px-1 text-[0.6875rem] font-semibold tracking-[0.08em] text-fraca uppercase">{t('Categorias')}</p>
          <ul className="flex flex-col gap-2">
            {categoriasComFerramentas().map((c) => {
              const lista = [...ferramentasDaCategoria(c.id)].sort((x, y) => Number(ehEditor(y)) - Number(ehEditor(x)))
              return (
                <li key={c.id}>
                  <details name="menu-categorias" open={categoriaAtual === c.rota || categoriaAtual === c.id} className="group rounded-2xl border border-borda bg-superficie transition-colors open:border-borda-forte">
                    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl p-2.5 pr-4 select-none [&::-webkit-details-marker]:hidden">
                      <SeloCategoria categoria={c.id} icone={c.id} tamanho="m" />
                      <span className="min-w-0 flex-1 text-[0.9375rem] font-semibold text-tinta">{c.nome}</span>
                      <span className="text-xs font-medium text-fraca tabular-nums">{lista.length}</span>
                      <Icone nome="setaBaixo" tamanho={17} className="shrink-0 text-fraca transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <ul className="flex flex-col border-t border-borda p-1.5">
                      {lista.map((f) => (
                        <li key={f.slug}>
                          <Link
                            para={caminhoDa(f)}
                            aria-current={caminho === caminhoDa(f) ? 'page' : undefined}
                            className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-texto transition-colors hover:bg-superficie-2 hover:text-tinta aria-[current=page]:bg-superficie-2 aria-[current=page]:text-tinta"
                          >
                            <SeloCategoria categoria={c.id} icone={f.icone} tamanho="pp" />
                            <span className="min-w-0">{f.nome}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              )
            })}
          </ul>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-borda px-1 pt-5 text-sm font-medium">
            {[...rodape.links, ...rodape.institucionais.slice(0, 2)].map((l) =>
              PAGINAS[l.pagina] ? (
                <Link key={l.pagina} para={PAGINAS[l.pagina]} className="text-suave transition-colors hover:text-tinta">
                  {l.rotulo}
                </Link>
              ) : null,
            )}
          </div>
        </nav>
      </div>
    </dialog>
  )
}

/**
 * Item de categoria do cabeçalho com menu suspenso: passar o mouse (ou focar
 * com o teclado) mostra as ferramentas da categoria. Atraso curto para não
 * "piscar" ao atravessar o menu; Esc ou escolher uma ferramenta fecha.
 */
// Reparte os grupos em duas colunas da altura mais parecida possível (cada título
// conta como um item), mantendo a ordem do catálogo dentro de cada coluna.
function colunasEquilibradas(grupos) {
  const peso = (g) => g.itens.length + 1
  let melhor = null
  for (let mascara = 1; mascara < 1 << grupos.length; mascara += 2) {
    const esquerda = grupos.filter((_, i) => mascara & (1 << i))
    const direita = grupos.filter((_, i) => !(mascara & (1 << i)))
    const soma = (lista) => lista.reduce((s, g) => s + peso(g), 0)
    const diferenca = Math.abs(soma(esquerda) - soma(direita))
    if (!melhor || diferenca < melhor.diferenca) melhor = { diferenca, colunas: [esquerda, direita] }
  }
  return melhor ? melhor.colunas.filter((c) => c.length) : []
}

function MenuCategoria({ categoria, ativo }) {
  const [aberto, setAberto] = useState(false)
  const timer = useRef(null)
  // O editor da categoria fica fixo no topo, em destaque; as outras ferramentas vêm abaixo.
  const todas = ferramentasDaCategoria(categoria.id)
  const editor = todas.find(ehEditor)
  const outras = todas.filter((f) => f !== editor)
  // Categoria com grupos (PDF): menu mais largo, um bloco por grupo.
  const grupos = gruposDaCategoria(categoria.id)
  const abrir = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAberto(true), 90)
  }
  const fechar = (atraso = 140) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setAberto(false), atraso)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  const caixa = useRef(null)
  useEffect(() => {
    if (!aberto) return undefined
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false)
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  return (
    <div
      ref={caixa}
      className="relative"
      onMouseEnter={abrir}
      onMouseLeave={() => fechar()}
      onFocus={abrir}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && fechar(0)}
      onKeyDown={(e) => e.key === 'Escape' && fechar(0)}
    >
      <button
        type="button"
        aria-expanded={aberto}
        aria-haspopup="true"
        onClick={() => {
          clearTimeout(timer.current)
          setAberto((a) => !a)
        }}
        className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors 2xl:px-2.5 ${ativo || aberto ? 'bg-superficie-2 text-tinta' : 'text-suave hover:text-tinta'}`}
      >
        <Glifo nome={categoria.id} className="mr-0.5 size-[1.05rem]" style={{ color: `var(--color-cat-${categoria.id})`, '--b': 'var(--color-fundo)' }} />
        {categoria.nome}
        <Icone nome="setaBaixo" tamanho={14} className={`hidden text-fraca transition-transform duration-200 2xl:block ${aberto ? 'rotate-180' : ''}`} />
      </button>
      <div
        className={`absolute top-full left-1/2 z-50 ${grupos ? 'w-[38rem]' : 'w-[22rem]'} -translate-x-1/2 pt-2 transition-[opacity,translate] duration-200 ${aberto ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}
      >
        <div className="overflow-hidden rounded-2xl border border-borda bg-superficie shadow-[var(--shadow-flutuante)]">
          <Link
            para={CAMINHO_CONVERSOR}
            onClick={() => fechar(0)}
            tabIndex={aberto ? 0 : -1}
            className="flex items-start gap-3 border-b border-borda bg-fundo-suave px-4 py-3 transition-colors hover:bg-superficie-2"
          >
            <SeloCategoria categoria="conversor" icone="conversor" tamanho="p" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-tinta">{CONVERSOR.nome}</span>
              <span className="block text-xs leading-snug text-fraca">{t('Qualquer formato para outro: vídeo, áudio, imagem, PDF…')}</span>
            </span>
          </Link>
          {editor ? (
            <Link
              para={caminhoDa(editor)}
              onClick={() => fechar(0)}
              tabIndex={aberto ? 0 : -1}
              data-editor-menu=""
              className="mx-1.5 mt-1.5 flex items-start gap-3 rounded-xl border border-borda bg-superficie-2 px-2.5 py-2.5 transition-colors hover:border-borda-forte"
            >
              <SeloCategoria categoria={categoria.id} icone={editor.icone} tamanho="m" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-tinta">{editor.nome}</span>
                <span className="block text-xs leading-snug text-fraca">{editor.resumo}</span>
              </span>
            </Link>
          ) : null}
          {grupos ? (
            <div className="grid grid-cols-2 gap-x-1 p-1.5 pt-2.5" data-menu-grupos="">
              {colunasEquilibradas(grupos).map((coluna) => (
                <div key={coluna[0].id} className="flex flex-col gap-y-2" data-menu-coluna="">
                  {coluna.map((g) => (
                    <div key={g.id}>
                      <p className="px-2.5 pb-1 text-[0.6875rem] font-semibold tracking-wide text-fraca uppercase">{g.nome}</p>
                      <ul className="flex flex-col">
                        {g.itens.map((f) => (
                          <li key={f.slug}>
                            <Link para={caminhoDa(f)} onClick={() => fechar(0)} tabIndex={aberto ? 0 : -1} title={f.resumo} className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition-colors hover:bg-superficie-2">
                              <SeloCategoria categoria={categoria.id} icone={f.icone} tamanho="pp" />
                              <span className="min-w-0 truncate text-sm font-semibold text-tinta">{f.nome}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
          <ul className="flex flex-col p-1.5">
            {outras.map((f) => (
              <li key={f.slug}>
                <Link para={caminhoDa(f)} onClick={() => fechar(0)} tabIndex={aberto ? 0 : -1} className="flex items-start gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-superficie-2">
                  <SeloCategoria categoria={categoria.id} icone={f.icone} tamanho="p" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-tinta">{f.nome}</span>
                    <span className="block text-xs leading-snug text-fraca">{f.resumo}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          )}
          <Link para={PAGINAS.ferramentas} onClick={() => fechar(0)} tabIndex={aberto ? 0 : -1} className="flex items-center justify-between border-t border-borda bg-fundo-suave px-4 py-2.5 text-xs font-semibold text-suave hover:text-tinta">
            {t('Todas as ferramentas')}
            <Icone nome="seta" tamanho={14} />
          </Link>
        </div>
      </div>
    </div>
  )
}

export function Cabecalho() {
  const { caminho } = useRota()
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const abrirBusca = useCallback(() => setBuscaAberta(true), [])
  const fecharBusca = useCallback(() => setBuscaAberta(false), [])
  const fecharMenu = useCallback(() => setMenuAberto(false), [])
  const buscarDoMenu = useCallback(() => {
    setMenuAberto(false)
    setBuscaAberta(true)
  }, [])
  useAtalhoBusca(abrirBusca)

  const categoriaAtual = caminho.split('/')[1]
  const [mac, setMac] = useState(false)
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)), [])

  return (
    <header className="sticky top-0 z-40 border-b border-borda bg-fundo/85 backdrop-blur-md supports-[not(backdrop-filter:blur(0))]:bg-fundo">
      {/* Logo à esquerda, categorias no centro, busca, língua e tema à direita, numa
          coluna central (como no LZdev e no GlobalTime). */}
      <div className="mx-auto flex h-15 w-full max-w-[88rem] items-center 2xl:max-w-[96rem] gap-4 px-4 sm:px-6 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:gap-6">
        <Marca className="shrink-0 xl:justify-self-start" />

        <nav aria-label={t('Categorias')} className="hidden items-center gap-0.5 xl:flex">
          {categoriasComFerramentas().map((c) => (
            <MenuCategoria key={c.id} categoria={c} ativo={categoriaAtual === c.id} />
          ))}
        </nav>

        {/* No desktop a coluna da direita tem a largura que sobra das categorias (que
            muda com a língua): a busca encolhe até caber, solta primeiro o atalho,
            depois encurta o texto, e no aperto vira só a lupa. Nunca passa por cima do menu. */}
        <div className="ml-auto flex items-center justify-end gap-1.5 xl:ml-0 xl:w-full xl:min-w-0">
          <button
            type="button"
            onClick={abrirBusca}
            aria-label={textos.buscarFerramenta}
            title={textos.buscarFerramenta}
            className="@container hidden h-9 w-[15rem] min-w-9 shrink items-center rounded-[var(--radius-controle)] border border-borda bg-superficie text-sm text-fraca transition-colors hover:border-borda-forte hover:text-suave sm:flex"
          >
            <span className="flex w-full min-w-0 items-center justify-center gap-2 @min-[6rem]:justify-start @min-[6rem]:pr-1.5 @min-[6rem]:pl-2.5">
              <Icone nome="buscar" tamanho={16} className="shrink-0" />
              {/* Texto nunca cortado: inteiro se couber, senão só "Buscar". */}
              <span className="hidden min-w-0 flex-1 truncate text-left @min-[11.5rem]:block">{textos.buscarFerramenta}</span>
              <span className="hidden min-w-0 flex-1 truncate text-left @min-[6rem]:block @min-[11.5rem]:hidden">{t('Buscar')}</span>
              <kbd className="hidden shrink-0 rounded-md border border-borda bg-fundo-suave px-1.5 py-px font-sans text-[0.6875rem] text-fraca @min-[14.5rem]:inline">{mac ? '⌘K' : 'Ctrl K'}</kbd>
            </span>
          </button>
          <button
            type="button"
            onClick={abrirBusca}
            aria-label={textos.buscarFerramenta}
            className="grid size-9 place-items-center rounded-lg text-suave hover:bg-superficie-2 hover:text-tinta sm:hidden"
          >
            <Icone nome="buscar" tamanho={18} />
          </button>
          <SeletorIdioma className="shrink-0" />
          <BotaoTema />
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            aria-label={textos.menu}
            className="grid size-9 place-items-center rounded-lg text-suave hover:bg-superficie-2 hover:text-tinta xl:hidden"
          >
            <Icone nome="menu" tamanho={19} />
          </button>
        </div>
      </div>
      <PaletaBusca aberta={buscaAberta} aoFechar={fecharBusca} />
      <MenuCelular aberto={menuAberto} aoFechar={fecharMenu} aoBuscar={buscarDoMenu} categoriaAtual={categoriaAtual} />
    </header>
  )
}
