import { useState } from 'react'
import { Icone } from '../../../componentes/Icone'

/*
 * Lista de camadas (ferramenta Camadas do editor de imagem). Cada camada:
 * mostrar/ocultar, bloquear (não seleciona nem arrasta na imagem), lápis (abre
 * as opções dela) e arrastar a linha para mudar a ordem. A imagem de fundo
 * também é uma linha.
 */

const ICONE_CAMADA = { texto: 'tipo', imagem: 'imagem', desenho: 'caneta', forma: 'formas' }
const nomeDa = (c) => (c.tipo === 'texto' ? c.texto?.split('\n')[0] || 'Texto' : c.nome)

function BotaoLinha({ rotulo, icone, ativo, onClick, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      onClick={onClick}
      className={`grid size-7 shrink-0 place-items-center rounded-md transition-colors hover:bg-superficie-3 ${ativo ? 'text-tinta' : 'text-fraca hover:text-tinta'} ${className}`}
      {...props}
    >
      <Icone nome={icone} tamanho={14} />
    </button>
  )
}

export function PainelCamadas({
  camadas,
  selecionada,
  aoSelecionar,
  aoEditar,
  aoMudar,
  aoReordenar,
  aoAdicionarImagem,
  aoAdicionarTexto,
  aoAdicionarDesenho,
  base,
  aoMudarBase,
  aoEditarBase,
}) {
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
    <section aria-label="Camadas" className="flex min-h-0 flex-col gap-2" data-painel-camadas="">
      <div className="flex items-center gap-1">
        <h3 className="mr-auto text-xs font-semibold tracking-wide text-fraca uppercase">Camadas</h3>
        <BotaoLinha rotulo="Adicionar imagem" icone="imagemMais" onClick={aoAdicionarImagem} data-add-imagem="" />
        <BotaoLinha rotulo="Adicionar texto" icone="tipo" onClick={aoAdicionarTexto} />
        <BotaoLinha rotulo="Adicionar camada de desenho" icone="caneta" onClick={aoAdicionarDesenho} />
      </div>
      <ul className="flex flex-col gap-1" aria-label="Lista de camadas (a de cima fica na frente)">
        {[...camadas].reverse().map((c) => {
          const oculta = c.visivel === false
          return (
            <li key={c.id} {...linhaArrastavel(c)} className={`rounded-lg ${alvo === c.id && arrastando !== c.id ? 'outline-2 outline-acento' : ''} ${arrastando === c.id ? 'opacity-50' : ''}`}>
              <div className={`group flex items-center gap-0.5 rounded-lg border px-1 py-0.5 ${selecionada === c.id ? 'border-acento bg-acento/10' : 'border-transparent hover:bg-superficie-2'}`}>
                <Icone nome="arrastar" tamanho={13} className="shrink-0 cursor-grab text-fraca/60" />
                <button type="button" onClick={() => aoSelecionar(c.id)} onDoubleClick={() => aoEditar(c.id)} className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left text-sm" data-camada-item={c.tipo}>
                  <Icone nome={ICONE_CAMADA[c.tipo]} tamanho={14} className="shrink-0 text-fraca" />
                  <span className={`truncate ${oculta ? 'text-fraca line-through' : 'text-tinta'}`}>{nomeDa(c)}</span>
                </button>
                <BotaoLinha rotulo="Editar a camada" icone="lapis" onClick={() => aoEditar(c.id)} data-editar-camada={c.id} />
                <BotaoLinha rotulo={c.bloqueada ? 'Desbloquear' : 'Bloquear (não seleciona nem arrasta na imagem)'} icone={c.bloqueada ? 'bloquear' : 'desbloquear'} ativo={c.bloqueada} onClick={() => aoMudar(c.id, { bloqueada: !c.bloqueada })} className={c.bloqueada ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'} />
                <BotaoLinha rotulo={oculta ? 'Mostrar' : 'Ocultar'} icone={oculta ? 'verNao' : 'ver'} ativo={!oculta} onClick={() => aoMudar(c.id, { visivel: oculta })} />
              </div>
            </li>
          )
        })}
        <li>
          <div className="group flex items-center gap-0.5 rounded-lg border border-dashed border-borda px-1 py-0.5" data-camada-base="">
            <span className="size-[13px] shrink-0" />
            <button type="button" onClick={aoEditarBase} className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left text-sm" title="Imagem de fundo: filtros, recorte, tamanho, remover fundo…">
              <Icone nome="imagem" tamanho={14} className="shrink-0 text-fraca" />
              <span className={`truncate ${base.oculta ? 'text-fraca line-through' : 'text-tinta'}`}>Imagem de fundo</span>
            </button>
            <BotaoLinha rotulo="Editar a imagem de fundo" icone="lapis" onClick={aoEditarBase} />
            <BotaoLinha
              rotulo={base.bloqueada ? 'Desbloquear a imagem de fundo' : 'Bloquear a imagem de fundo (ninguém mexe nela sem querer)'}
              icone={base.bloqueada ? 'bloquear' : 'desbloquear'}
              ativo={base.bloqueada}
              onClick={() => aoMudarBase({ baseBloqueada: !base.bloqueada })}
              className={base.bloqueada ? '' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}
              data-bloquear-base=""
            />
            <BotaoLinha rotulo={base.oculta ? 'Mostrar a imagem de fundo' : 'Ocultar a imagem de fundo'} icone={base.oculta ? 'verNao' : 'ver'} ativo={!base.oculta} onClick={() => aoMudarBase({ baseOculta: !base.oculta })} />
          </div>
        </li>
      </ul>
    </section>
  )
}
