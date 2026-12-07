import { Icone } from '../../../componentes/Icone'
import { tempo } from '../../../componentes/editor/Comum'
import { Botao } from '../../../componentes/ui'
import { Painel, useTopico } from '../../imagem/_editor/painel'
import { PAPEIS, cabeNaTrilha, itensDaTrilha } from '../_projeto'
import { Lista, nomeDoItem } from './comum'

const TOPICOS_CAMADAS = [
  { id: 'trilhas', rotulo: 'Trilhas', icone: 'camadas', titulo: 'As trilhas e o que tem em cada uma' },
  { id: 'nova', rotulo: 'Nova trilha', icone: 'mais', titulo: 'Criar uma trilha' },
]
const ICONES = { texto: 'texto', imagem: 'imagem', video: 'arquivoVideo', desfoque: 'censura', forma: 'formas', audio: 'musica', ajuste: 'ajustar' }

function BotaoIcone({ icone, rotulo, ativo, ...props }) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} aria-pressed={ativo} className={`grid size-7 shrink-0 place-items-center rounded-md transition-colors disabled:opacity-30 ${ativo ? 'bg-acento-suave text-acento' : 'text-suave hover:bg-superficie-3 hover:text-tinta'}`} {...props}>
      <Icone nome={icone} tamanho={14} />
    </button>
  )
}

/**
 * Camadas: as trilhas na ordem em que se empilham (as de cima aparecem na
 * frente), com esconder/silenciar, travar, renomear, mudar a ordem e apagar
 * (só vazias). Cada item pode subir/descer para a trilha vizinha do mesmo tipo.
 */
export function PainelCamadas({ cab, ed }) {
  const [topico, setTopico] = useTopico('camadas-video', TOPICOS_CAMADAS)
  const { p } = ed
  const vizinha = (trilha, passo) => {
    const t = p.trilhas.find((x) => x.id === trilha)
    const mesmas = p.trilhas.filter((x) => x.tipo === t.tipo)
    return mesmas[mesmas.indexOf(t) + passo] ?? null
  }
  const moverItem = (c, passo) => {
    const alvo = vizinha(c.trilha, passo)
    if (alvo && cabeNaTrilha(p, alvo.id, c.inicio, c.fim, c.id)) ed.mudarCamada(c.id, { trilha: alvo.id })
    else if (alvo) ed.aviso('Não cabe na trilha vizinha: já tem algo nesse trecho.')
  }
  const moverTrilha = (t, passo) =>
    ed.mudar((x) => {
      const ts = [...x.trilhas]
      const mesmas = ts.filter((y) => y.tipo === t.tipo)
      const outra = mesmas[mesmas.findIndex((y) => y.id === t.id) + passo]
      if (!outra) return {}
      const i = ts.findIndex((y) => y.id === t.id)
      const j = ts.findIndex((y) => y.id === outra.id)
      ;[ts[i], ts[j]] = [ts[j], ts[i]]
      return { trilhas: ts }
    })
  const linha = (t) => {
    const itens = itensDaTrilha(p, t.id)
    const mesmas = p.trilhas.filter((x) => x.tipo === t.tipo)
    const pos = mesmas.indexOf(t)
    return (
      <li key={t.id} className="flex flex-col gap-1 rounded-lg border border-borda p-1.5" data-trilha-painel={t.id}>
        <div className="flex items-center gap-1">
          <Icone nome={PAPEIS[t.papel]?.icone ?? 'camadas'} tamanho={14} className="ml-1 shrink-0 text-fraca" />
          <input value={t.nome} onChange={(e) => ed.mudarTrilha(t.id, { nome: e.target.value })} aria-label="Nome da trilha" className="h-7 min-w-0 flex-1 rounded-md bg-transparent px-1.5 text-xs font-semibold text-tinta hover:bg-superficie-2 focus:bg-superficie-2 focus:outline-none" />
          {t.tipo === 'visual' ? <BotaoIcone icone={t.oculta ? 'verNao' : 'ver'} rotulo={t.oculta ? 'Mostrar' : 'Esconder'} ativo={t.oculta} onClick={() => ed.mudarTrilha(t.id, { oculta: !t.oculta })} /> : <BotaoIcone icone={t.muda ? 'semAudio' : 'volume'} rotulo={t.muda ? 'Ativar o som' : 'Silenciar'} ativo={t.muda} onClick={() => ed.mudarTrilha(t.id, { muda: !t.muda })} />}
          <BotaoIcone icone={t.bloqueada ? 'bloquear' : 'desbloquear'} rotulo={t.bloqueada ? 'Destravar' : 'Travar'} ativo={t.bloqueada} onClick={() => ed.mudarTrilha(t.id, { bloqueada: !t.bloqueada })} />
          <BotaoIcone icone="frente" rotulo={t.tipo === 'visual' ? 'Para a frente (sobe)' : 'Subir'} disabled={pos <= 0} onClick={() => moverTrilha(t, -1)} />
          <BotaoIcone icone="tras" rotulo={t.tipo === 'visual' ? 'Para trás (desce)' : 'Descer'} disabled={pos >= mesmas.length - 1} onClick={() => moverTrilha(t, 1)} />
          <BotaoIcone icone="apagar" rotulo={itens.length ? 'Só dá para apagar trilha vazia' : 'Apagar a trilha'} disabled={itens.length > 0} onClick={() => ed.mudar((x) => ({ trilhas: x.trilhas.filter((y) => y.id !== t.id) }))} />
        </div>
        {itens.length ? (
          <ul className="flex flex-col">
            {itens.map((c) => {
              const sel = ed.selecao?.tipo === 'camada' && ed.selecao.id === c.id
              return (
                <li key={c.id} className={`flex items-center gap-1 rounded-md pl-2 ${sel ? 'bg-acento/10' : 'hover:bg-superficie-2'}`}>
                  <button type="button" onClick={() => ed.selecionar({ tipo: 'camada', id: c.id }, true)} className="flex h-7 min-w-0 flex-1 items-center gap-1.5 text-left text-xs text-suave" data-item-painel={c.id}>
                    <Icone nome={ICONES[c.tipo]} tamanho={12} className="shrink-0" />
                    <span className={`truncate ${sel ? 'font-semibold text-tinta' : ''}`}>{nomeDoItem(c, ed.fontes)}</span>
                    <span className="ml-auto shrink-0 pr-1 text-[0.6875rem] text-fraca tabular-nums">{tempo(c.inicio)}</span>
                  </button>
                  <BotaoIcone icone={c.oculta ? 'verNao' : 'ver'} rotulo={c.oculta ? 'Mostrar este item' : 'Esconder este item'} ativo={c.oculta} onClick={() => ed.mudarCamada(c.id, { oculta: !c.oculta })} disabled={c.tipo === 'audio'} />
                  <BotaoIcone icone="setaBaixo" rotulo="Para a trilha de cima" className="grid size-7 shrink-0 rotate-180 place-items-center rounded-md text-suave hover:bg-superficie-3 hover:text-tinta disabled:opacity-30" disabled={!vizinha(c.trilha, -1)} onClick={() => moverItem(c, -1)} />
                  <BotaoIcone icone="setaBaixo" rotulo="Para a trilha de baixo" disabled={!vizinha(c.trilha, 1)} onClick={() => moverItem(c, 1)} />
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-2 pb-1 text-[0.6875rem] text-fraca">Vazia</p>
        )}
      </li>
    )
  }
  const visuais = p.trilhas.filter((t) => t.tipo === 'visual')
  const sons = p.trilhas.filter((t) => t.tipo === 'audio')
  const [novoPapel, setNovoPapel] = useTopico('camadas-papel', Object.keys(PAPEIS).map((id) => ({ id })))
  return (
    <Painel {...cab} topicos={{ chave: 'camadas-video', itens: TOPICOS_CAMADAS, valor: topico, aoMudar: setTopico, rotulo: 'Camadas' }}>
      {topico === 'trilhas' ? (
        <>
          <p className="text-xs text-fraca">As trilhas de cima aparecem na frente. A trilha principal (os clipes em sequência) fica entre as visuais e as de som.</p>
          <ul className="flex flex-col gap-1.5">{visuais.map(linha)}</ul>
          <div className="flex items-center gap-1.5 rounded-lg border border-acento/40 bg-acento/5 px-2.5 py-2 text-xs font-semibold text-tinta">
            <Icone nome="filme" tamanho={14} className="shrink-0" />
            Principal · {p.clipes.length} {p.clipes.length === 1 ? 'clipe' : 'clipes'}
          </div>
          <ul className="flex flex-col gap-1.5">{sons.map(linha)}</ul>
        </>
      ) : (
        <>
          <Lista rotulo="Tipo da trilha" valor={novoPapel} aoMudar={setNovoPapel} opcoes={Object.entries(PAPEIS).map(([id, x]) => ({ valor: id, rotulo: `${x.nome} (${x.tipo === 'visual' ? 'imagem' : 'som'})` }))} />
          <Botao
            tamanho="p"
            icone="mais"
            className="self-start"
            onClick={() => {
              ed.novaTrilha(novoPapel)
              setTopico('trilhas')
            }}
            data-nova-trilha=""
          >
            Criar trilha
          </Botao>
          <p className="text-xs text-fraca">Itens que se sobrepõem no tempo ficam em trilhas diferentes: a de cima cobre a de baixo. Ao adicionar algo onde a trilha já está ocupada, uma trilha nova é criada sozinha.</p>
        </>
      )}
    </Painel>
  )
}
