import { createContext, useContext } from 'react'
import { Icone } from '../../../componentes/Icone'
import { t } from '../../../i18n/index.js'

/*
 * O modelo de painel de todas as ferramentas do editor de imagem:
 *
 *   cabeçalho   ícone, título, dica e ações rápidas (e "voltar", se houver)
 *   tópicos     botões (ícone + nome): um tópico aberto por vez
 *   conteúdo    só o tópico escolhido, com rolagem própria
 *   rodapé      a ação principal (Aplicar, Apagar…), sempre à vista
 *
 * Assim nada se acumula na tela: cada ferramenta mostra só o que importa agora.
 */

/** Último tópico aberto de cada ferramenta (salvo com o projeto). */
export const ContextoTopicos = createContext(null)

/** [tópico, mudar] da `chave`, sempre um dos `itens` (o primeiro, se o salvo não existe mais). */
export function useTopico(chave, itens) {
  const ctx = useContext(ContextoTopicos)
  const salvo = ctx?.ler(chave)
  const ids = itens.map((item) => item.id)
  const valor = ids.includes(salvo) ? salvo : ids[0]
  return [valor, (v) => ctx?.definir(chave, v)]
}

/** Tópicos de uma lista do escopo do módulo (rotulo/titulo marcados com m()), traduzidos para mostrar. */
export const traduzirItens = (itens) => itens.map((item) => ({ ...item, rotulo: t(item.rotulo), titulo: item.titulo ? t(item.titulo) : item.titulo }))

/** Botões de tópico (rótulos já traduzidos). Com um tópico só, nem aparece. */
export function Topicos({ itens, valor, aoMudar, rotulo = t('Tópicos'), chave }) {
  if (itens.length < 2) return null
  return (
    <div role="tablist" aria-label={rotulo} className="grid gap-1 rounded-xl bg-superficie-2 p-1" style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }} data-topicos={chave}>
      {itens.map((item) => {
        const ativo = valor === item.id
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={ativo}
            title={item.titulo ?? item.rotulo}
            onClick={() => aoMudar(item.id)}
            className={`flex min-w-0 flex-col items-center gap-1 rounded-lg px-0.5 py-1.5 text-[0.6875rem] leading-tight font-semibold transition-colors ${ativo ? 'bg-superficie text-tinta shadow-[var(--shadow-cartao)]' : 'text-suave hover:text-tinta'}`}
            data-topico={item.id}
          >
            <Icone nome={item.icone} tamanho={16} className={ativo ? 'text-acento' : ''} />
            <span className="line-clamp-2 w-full text-center break-words">{item.rotulo}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Botão de ícone das ações rápidas do cabeçalho. */
export function AcaoRapida({ icone, rotulo, perigo = false, ...props }) {
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      className={`grid size-8 shrink-0 place-items-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-40 ${perigo ? 'text-fraca hover:bg-perigo-suave hover:text-perigo' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
      {...props}
    >
      <Icone nome={icone} tamanho={16} />
    </button>
  )
}

/**
 * Painel de uma ferramenta (ou de uma camada). `topicos`: { itens, valor,
 * aoMudar, chave }. `rodape`: a ação principal. `voltar`: { rotulo, aoClicar }.
 */
export function Painel({ icone, titulo, dica, acoes, voltar, topicos, rodape, children, className = '', ...props }) {
  return (
    <div className={`flex min-h-0 flex-col lg:flex-1 ${className}`} {...props}>
      <header className="flex shrink-0 flex-col gap-3 px-4 pt-4 pb-3" data-cabecalho-painel="">
        {voltar ? (
          <button type="button" onClick={voltar.aoClicar} className="-mb-1 flex items-center gap-1.5 self-start text-xs font-semibold text-suave hover:text-tinta" data-voltar-ferramenta="">
            <Icone nome="voltar" tamanho={14} />
            {voltar.rotulo}
          </button>
        ) : null}
        <div className="flex items-start gap-2.5">
          {icone ? (
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-superficie-2 text-tinta">
              <Icone nome={icone} tamanho={16} />
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-bold text-tinta" title={typeof titulo === 'string' ? titulo : undefined}>
              {titulo}
            </h2>
            {dica ? <p className="text-xs text-fraca">{dica}</p> : null}
          </div>
          {acoes ? <div className="-mt-0.5 -mr-1.5 flex shrink-0 items-center">{acoes}</div> : null}
        </div>
        {topicos ? <Topicos {...topicos} /> : null}
      </header>
      <div className="rolagem-fina flex min-h-0 flex-col gap-5 border-t border-borda px-4 py-4 lg:flex-1 lg:overflow-y-auto" data-conteudo-painel="">
        {children}
      </div>
      {rodape ? (
        <footer className="flex shrink-0 flex-col gap-2 border-t border-borda bg-superficie px-4 py-3" data-rodape-painel="">
          {rodape}
        </footer>
      ) : null}
    </div>
  )
}
