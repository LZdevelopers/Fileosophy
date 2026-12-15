import { useEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { useUrlObjeto } from '../../../nucleo/url'
import { FONTES } from './documento'
import { FORMAS } from './formas'
import { Miniatura, ROTULO_TIPO, nomeDaCamada } from './paineis'
import { t } from '../../../i18n/index.js'

/*
 * Lista de camadas (ferramenta Camadas do editor de imagem). Cada linha:
 * miniatura, nome (duplo clique renomeia) e tipo; olho e cadeado sempre à
 * vista; arrastar a linha muda a ordem. A de cima fica na frente; a imagem
 * de fundo é a última linha. As opções da camada escolhida aparecem abaixo
 * da lista (editor.jsx).
 */

const ICONE_CAMADA = { texto: 'tipo', imagem: 'imagem', desenho: 'caneta', forma: 'formas', censura: 'censura' }
const ICONE_FORMA = Object.fromEntries(FORMAS.map((f) => [f.id, f.icone]))

function BotaoLinha({ rotulo, icone, ativo, onClick, ...props }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      aria-pressed={ativo}
      onClick={(e) => {
        e.stopPropagation()
        onClick(e)
      }}
      className={`grid size-8 shrink-0 place-items-center rounded-md transition-colors hover:bg-superficie-3 ${ativo ? 'text-tinta' : 'text-fraca hover:text-tinta'}`}
      {...props}
    >
      <Icone nome={icone} tamanho={15} />
    </button>
  )
}

/** Miniatura de cada tipo de camada. */
function MiniCamada({ c }) {
  const url = useUrlObjeto(c.tipo === 'imagem' ? c.arquivo : null)
  const caixa = 'grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border border-borda'
  if (c.tipo === 'imagem') {
    return <span className={`xadrez ${caixa}`}>{url ? <img src={url} alt="" className="size-full object-contain" draggable={false} /> : <Icone nome="imagem" tamanho={16} className="text-fraca" />}</span>
  }
  if (c.tipo === 'texto') {
    const fonte = (FONTES.find((x) => x.id === c.fonte) ?? FONTES[0]).css
    return (
      <span className={`${caixa} bg-superficie-2 text-base font-bold`} style={{ color: c.cor ?? '#ffffff', fontFamily: fonte }}>
        Aa
      </span>
    )
  }
  if (c.tipo === 'forma') {
    return (
      <span className={`${caixa} bg-superficie-2`} style={{ color: c.cor ?? '#ffffff' }}>
        <Icone nome={ICONE_FORMA[c.forma] ?? 'formas'} tamanho={20} />
      </span>
    )
  }
  return (
    <span className={`${caixa} bg-superficie-2 text-suave`}>
      <Icone nome={ICONE_CAMADA[c.tipo] ?? 'camadas'} tamanho={18} />
    </span>
  )
}

/** Nome que vira campo com duplo clique (Enter salva, Esc cancela). */
function NomeCamada({ nome, riscado, aoRenomear }) {
  const [editando, setEditando] = useState(false)
  const entrada = useRef(null)
  useEffect(() => {
    if (editando) entrada.current?.select()
  }, [editando])
  if (editando) {
    const salvar = () => {
      setEditando(false)
      const v = entrada.current?.value.trim()
      if (v && v !== nome) aoRenomear(v)
    }
    return (
      <input
        ref={entrada}
        defaultValue={nome}
        aria-label={t('Nome da camada')}
        maxLength={60}
        onClick={(e) => e.stopPropagation()}
        onBlur={salvar}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') salvar()
          if (e.key === 'Escape') setEditando(false)
        }}
        className="h-6 w-full rounded border border-acento bg-superficie px-1 text-sm font-semibold text-tinta outline-none"
        data-nome-camada-entrada=""
      />
    )
  }
  return (
    <span
      className={`block truncate text-sm font-semibold ${riscado ? 'text-fraca line-through' : 'text-tinta'}`}
      title={aoRenomear ? t('{nome} (duplo clique para renomear)', { nome }) : nome}
      onDoubleClick={
        aoRenomear
          ? (e) => {
              e.stopPropagation()
              setEditando(true)
            }
          : undefined
      }
    >
      {nome}
    </span>
  )
}

/** "+ Adicionar": imagem, texto, desenho ou forma. */
export function MenuAdicionar({ aoAdicionar }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  useEffect(() => {
    if (!aberto) return undefined
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false)
    const esc = (e) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aberto])
  const itens = [
    ['imagem', t('Imagem'), 'imagemMais', { 'data-add-imagem': '' }],
    ['texto', t('Texto'), 'tipo', { 'data-add-texto-camada': '' }],
    ['desenho', t('Desenho'), 'pincel', { 'data-add-desenho': '' }],
    ['forma', t('Forma'), 'formas', { 'data-add-forma': '' }],
  ]
  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={aberto}
        className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${aberto ? 'bg-marca text-sobre-marca' : 'bg-superficie-2 text-tinta hover:bg-superficie-3'}`}
        data-adicionar-camada=""
      >
        <Icone nome="mais" tamanho={15} />
        {t('Adicionar')}
      </button>
      {aberto ? (
        <div role="menu" className="absolute top-full right-0 z-40 mt-1 flex min-w-40 flex-col rounded-xl border border-borda bg-superficie p-1 shadow-[var(--shadow-flutuante)]">
          {itens.map(([tipo, rotulo, icone, dados]) => (
            <button
              key={tipo}
              type="button"
              role="menuitem"
              onClick={() => {
                setAberto(false)
                aoAdicionar(tipo)
              }}
              className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-tinta hover:bg-superficie-2"
              {...dados}
            >
              <Icone nome={icone} tamanho={15} className="text-suave" />
              {rotulo}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function ListaCamadas({ camadas, selecionada, aoSelecionar, aoMudar, aoReordenar, base, aoMudarBase, aoEditarBase, className = '' }) {
  const [arrastando, setArrastando] = useState(null) // id da linha sendo arrastada
  const [alvo, setAlvo] = useState(null) // id da linha onde vai cair
  const linhaArrastavel = (c) => ({
    draggable: true,
    onDragStart: (e) => {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/x-camada', c.id)
      setArrastando(c.id)
    },
    onDragOver: (e) => {
      if (!arrastando) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'
      if (alvo !== c.id) setAlvo(c.id)
    },
    onDrop: (e) => {
      if (!arrastando) return
      e.preventDefault()
      if (arrastando !== c.id) aoReordenar(arrastando, c.id)
      setArrastando(null)
      setAlvo(null)
    },
    onDragEnd: () => {
      setArrastando(null)
      setAlvo(null)
    },
  })

  return (
    <ul className={`rolagem-fina flex flex-col gap-1 overflow-y-auto ${className}`} aria-label={t('Lista de camadas (a de cima fica na frente)')} data-painel-camadas="">
      {[...camadas].reverse().map((c) => {
        const oculta = c.visivel === false
        const sel = selecionada === c.id
        return (
          <li key={c.id} {...linhaArrastavel(c)} className={`shrink-0 rounded-lg ${alvo === c.id && arrastando !== c.id ? 'outline-2 outline-acento' : ''} ${arrastando === c.id ? 'opacity-50' : ''}`}>
            <div
              role="button"
              tabIndex={0}
              aria-pressed={sel}
              onClick={() => aoSelecionar(c.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), aoSelecionar(c.id))}
              className={`group flex cursor-pointer items-center gap-2 rounded-lg border p-1 pr-1 transition-colors ${sel ? 'border-acento bg-acento/10' : 'border-transparent hover:bg-superficie-2'}`}
              data-camada-item={c.tipo}
              data-camada-id={c.id}
            >
              <Icone nome="arrastar" tamanho={13} className="-mr-1 shrink-0 cursor-grab text-fraca/60" />
              <MiniCamada c={c} />
              <span className={`min-w-0 flex-1 ${oculta ? 'opacity-60' : ''}`}>
                <NomeCamada nome={nomeDaCamada(c)} riscado={oculta} aoRenomear={(v) => aoMudar(c.id, { rotulo: v })} />
                <span className="block text-[0.6875rem] text-fraca">
                  {c.bloqueada ? t('{tipo} · bloqueada', { tipo: t(ROTULO_TIPO[c.tipo]) }) : t(ROTULO_TIPO[c.tipo])}
                </span>
              </span>
              <BotaoLinha rotulo={c.bloqueada ? t('Desbloquear') : t('Bloquear (não seleciona nem arrasta na imagem)')} icone={c.bloqueada ? 'bloquear' : 'desbloquear'} ativo={c.bloqueada} onClick={() => aoMudar(c.id, { bloqueada: !c.bloqueada })} data-bloquear-camada="" />
              <BotaoLinha rotulo={oculta ? t('Mostrar') : t('Ocultar')} icone={oculta ? 'verNao' : 'ver'} ativo={!oculta} onClick={() => aoMudar(c.id, { visivel: oculta })} data-ver-camada="" />
            </div>
          </li>
        )
      })}
      {base ? (
        <li className="shrink-0">
          <div
            role="button"
            tabIndex={0}
            onClick={aoEditarBase}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), aoEditarBase())}
            className="group flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-borda p-1 pr-1 hover:bg-superficie-2"
            title={t('Imagem de fundo: filtros, recorte, tamanho, remover fundo…')}
            data-camada-base=""
          >
            <span className="w-[13px] shrink-0" />
            <span className="xadrez grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border border-borda">
              {base.mini ? <Miniatura fonte={base.mini} className="size-full object-cover" /> : <Icone nome="imagem" tamanho={16} className="text-fraca" />}
            </span>
            <span className={`min-w-0 flex-1 ${base.oculta ? 'opacity-60' : ''}`}>
              <span className={`block truncate text-sm font-semibold ${base.oculta ? 'text-fraca line-through' : 'text-tinta'}`}>{t('Imagem de fundo')}</span>
              <span className="block text-[0.6875rem] text-fraca">{base.bloqueada ? t('Foto · bloqueada') : t('Foto')}</span>
            </span>
            <BotaoLinha
              rotulo={base.bloqueada ? t('Desbloquear a imagem de fundo') : t('Bloquear a imagem de fundo (ninguém mexe nela sem querer)')}
              icone={base.bloqueada ? 'bloquear' : 'desbloquear'}
              ativo={base.bloqueada}
              onClick={() => aoMudarBase({ baseBloqueada: !base.bloqueada })}
              data-bloquear-base=""
            />
            <BotaoLinha rotulo={base.oculta ? t('Mostrar a imagem de fundo') : t('Ocultar a imagem de fundo')} icone={base.oculta ? 'verNao' : 'ver'} ativo={!base.oculta} onClick={() => aoMudarBase({ baseOculta: !base.oculta })} data-ver-base="" />
          </div>
        </li>
      ) : camadas.length ? null : (
        <li className="px-2 py-3 text-center text-xs text-fraca" data-sem-camadas="">{t('Nenhuma camada ainda: use a Biblioteca, Texto, Formas ou Desenhar.')}</li>
      )}
    </ul>
  )
}
