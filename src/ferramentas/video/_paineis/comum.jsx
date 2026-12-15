import { Icone } from '../../../componentes/Icone'
import { tempo } from '../../../componentes/editor/Comum'
import { m, t, tagIdioma } from '../../../i18n/index.js'
import { Trad } from '../../../i18n/Trad.jsx'

/*
 * Peças comuns aos painéis do editor de vídeo. O molde de cada painel (cabeçalho,
 * tópicos, conteúdo com rolagem, rodapé com a ação principal) é o MESMO do
 * editor de imagem (imagem/_editor/painel.jsx).
 */

export const segundos = (v) => (v ? `${v.toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })} s` : t('não'))
export const pct = (v) => `${v}%`
export const sinal = (v) => `${v > 0 ? '+' : ''}${v}`

/** Botão liga/desliga pequeno (negrito, itálico, espelhar…). */
export function Alternar({ ativo, aoMudar, rotulo, children, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={rotulo}
      title={rotulo}
      onClick={() => aoMudar(!ativo)}
      className={`grid h-9 min-w-9 place-items-center rounded-lg border px-2 text-sm transition-colors ${ativo ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

/** Menu de opções com rótulo em cima. */
export function Lista({ rotulo, valor, aoMudar, opcoes, atributo, estilo }) {
  return (
    <label className="relative flex min-w-0 flex-col gap-1.5 text-[0.8125rem] font-semibold text-tinta">
      {rotulo}
      <select value={valor ?? ''} onChange={(e) => aoMudar(e.target.value)} className="h-10 appearance-none rounded-lg border border-borda-forte bg-superficie pr-8 pl-3 text-sm font-medium text-tinta focus:border-acento focus:outline-none" style={estilo} {...(atributo ? { [atributo]: '' } : {})}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor} style={o.estilo}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <Icone nome="setaBaixo" tamanho={14} className="pointer-events-none absolute right-2.5 bottom-3 text-fraca" />
    </label>
  )
}

/** Aviso de em quem o painel está mexendo (o clipe no cursor, o selecionado ou uma camada). */
export function AlvoVideo({ ed, tipo }) {
  if (tipo === 'camada' && ed.camada) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-acento/40 bg-acento/10 p-2 text-xs text-tinta" data-alvo-video="camada">
        <Icone nome="camadas" tamanho={14} className="shrink-0 text-acento" />
        <span className="min-w-0 flex-1 truncate">
          <Trad texto="Na camada {nome} · {inicio}–{fim}" vars={{ inicio: tempo(ed.camada.inicio), fim: tempo(ed.camada.fim) }} nome={<strong>{nomeDoItem(ed.camada, ed.fontes)}</strong>} />
        </span>
        {ed.clipe ? (
          <button type="button" onClick={() => ed.selecionar({ tipo: 'clipe', id: ed.clipe.id })} className="shrink-0 rounded-md px-1.5 py-0.5 font-semibold text-acento hover:bg-acento/15">
            {t('Usar no clipe')}
          </button>
        ) : null}
      </div>
    )
  }
  if (!ed.clipe) return null
  const clipe = (
    <strong className="text-tinta">
      {ed.iClipe + 1} · {ed.fontes[ed.clipe.fonte]?.arquivo.name}
    </strong>
  )
  return (
    <div className="flex items-center gap-2 rounded-lg border border-borda bg-superficie-2 p-2 text-xs text-suave" data-alvo-video="clipe">
      <Icone nome="filme" tamanho={14} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        {ed.noCursor ? <Trad texto="No clipe do cursor: {clipe}" clipe={clipe} /> : <Trad texto="No clipe {clipe}" clipe={clipe} />}
      </span>
    </div>
  )
}

/** "Aplicar em todos os clipes" (só com mais de um). */
export function AplicarTodos({ ed, campos, rotulo = t('Aplicar em todos os clipes') }) {
  if (!ed.clipe || ed.p.clipes.length < 2) return null
  return (
    <button
      type="button"
      onClick={() => {
        const d = Object.fromEntries(campos.map((k) => [k, ed.clipe[k] ?? null]))
        ed.mudar((x) => ({ clipes: x.clipes.map((c) => ({ ...c, ...structuredClone(d) })) }))
      }}
      className="self-start text-xs font-semibold text-acento hover:underline"
      data-aplicar-todos=""
    >
      {rotulo}
    </button>
  )
}

export const NOMES_TIPO = { texto: m('Texto'), imagem: m('Imagem'), video: m('Vídeo'), desfoque: m('Censura'), forma: m('Forma'), audio: m('Áudio'), ajuste: m('Camada de ajuste') }
export const nomeDoItem = (c, fontes) => (c.tipo === 'texto' ? c.texto?.split('\n')[0] || t('Texto') : c.rotulo || fontes[c.fonte]?.arquivo.name || (NOMES_TIPO[c.tipo] ? t(NOMES_TIPO[c.tipo]) : undefined))

/** Campo de número pequeno com rótulo (posição, tamanho, recorte em %). */
export function Numero({ rotulo, valor, aoMudar, min, max, passo = 1, sufixo = '%', atributo }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-[0.6875rem] font-semibold tracking-wide text-fraca uppercase">
      {rotulo}
      <span className="flex items-center rounded-lg border border-borda-forte bg-superficie focus-within:border-acento">
        <input
          type="number"
          min={min}
          max={max}
          step={passo}
          value={valor}
          onChange={(e) => {
            const v = Number(e.target.value)
            if (e.target.value !== '' && Number.isFinite(v)) aoMudar(v)
          }}
          className="h-9 w-full min-w-0 bg-transparent px-2.5 text-sm font-semibold text-tinta normal-case tabular-nums focus:outline-none"
          aria-label={rotulo}
          {...(atributo ? { [atributo]: '' } : {})}
        />
        {sufixo ? <span className="pr-2 text-xs font-normal text-fraca normal-case">{sufixo}</span> : null}
      </span>
    </label>
  )
}

/** Mensagem de "nada para editar aqui". */
export function Vazio({ children }) {
  return <p className="rounded-lg border border-dashed border-borda p-3 text-sm text-fraca">{children}</p>
}
