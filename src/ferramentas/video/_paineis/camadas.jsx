import { Icone } from '../../../componentes/Icone'
import { tempo } from '../../../componentes/editor/Comum'
import { Painel } from '../../imagem/_editor/painel'
import { PAPEIS, cabeNaTrilha, itensDaTrilha } from '../_projeto'
import { Vazio, nomeDoItem } from './comum'
import { t, tn } from '../../../i18n/index.js'

const ICONES = { texto: 'tipo', imagem: 'imagem', video: 'arquivoVideo', desfoque: 'censura', forma: 'formas', audio: 'musica', ajuste: 'ajustar' }

function BotaoIcone({ icone, rotulo, ativo, ...props }) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} aria-pressed={ativo} className={`grid size-7 shrink-0 place-items-center rounded-md transition-colors disabled:opacity-30 ${ativo ? 'bg-acento-suave text-acento' : 'text-suave hover:bg-superficie-3 hover:text-tinta'}`} {...props}>
      <Icone nome={icone} tamanho={14} />
    </button>
  )
}

/**
 * Camadas: as trilhas na ordem em que se empilham (as de cima aparecem na
 * frente), com esconder/silenciar, travar, renomear e mudar a ordem. As
 * trilhas nascem com os itens e somem vazias; um item que sobe acima da
 * primeira (ou desce abaixo da última) ganha uma trilha só dele.
 */
export function PainelCamadas({ cab, ed }) {
  const { p } = ed
  const vizinha = (trilha, passo) => {
    const tr = p.trilhas.find((x) => x.id === trilha)
    const mesmas = p.trilhas.filter((x) => x.tipo === tr.tipo)
    return mesmas[mesmas.indexOf(tr) + passo] ?? null
  }
  const moverItem = (c, passo) => {
    const alvo = vizinha(c.trilha, passo)
    if (!alvo) ed.moverNaLinha(c.id, { inicio: c.inicio, fim: c.fim, trilha: passo < 0 ? 'nova:acima' : 'nova:abaixo' })
    else if (cabeNaTrilha(p, alvo.id, c.inicio, c.fim, c.id)) ed.mudarCamada(c.id, { trilha: alvo.id })
    else ed.aviso(t('Não cabe na trilha vizinha: já tem algo nesse trecho.'))
  }
  /** Sozinho na primeira (ou última) trilha: subir (ou descer) não muda nada. */
  const naPonta = (c, passo) => !vizinha(c.trilha, passo) && !p.camadas.some((k) => k.trilha === c.trilha && k.id !== c.id)
  const moverTrilha = (tr, passo) =>
    ed.mudar((x) => {
      const ts = [...x.trilhas]
      const mesmas = ts.filter((y) => y.tipo === tr.tipo)
      const outra = mesmas[mesmas.findIndex((y) => y.id === tr.id) + passo]
      if (!outra) return {}
      const i = ts.findIndex((y) => y.id === tr.id)
      const j = ts.findIndex((y) => y.id === outra.id)
      ;[ts[i], ts[j]] = [ts[j], ts[i]]
      return { trilhas: ts }
    })
  const linha = (tr) => {
    const itens = itensDaTrilha(p, tr.id)
    const mesmas = p.trilhas.filter((x) => x.tipo === tr.tipo)
    const pos = mesmas.indexOf(tr)
    return (
      <li key={tr.id} className="flex flex-col gap-1 rounded-lg border border-borda p-1.5" data-trilha-painel={tr.id}>
        <div className="flex items-center gap-1">
          <Icone nome={PAPEIS[tr.papel]?.icone ?? 'camadas'} tamanho={14} className="ml-1 shrink-0 text-fraca" />
          <input value={tr.nome} onChange={(e) => ed.mudarTrilha(tr.id, { nome: e.target.value })} aria-label={t('Nome da trilha')} className="h-7 min-w-0 flex-1 rounded-md bg-transparent px-1.5 text-xs font-semibold text-tinta hover:bg-superficie-2 focus:bg-superficie-2 focus:outline-none" />
          {tr.tipo === 'visual' ? <BotaoIcone icone={tr.oculta ? 'verNao' : 'ver'} rotulo={tr.oculta ? t('Mostrar') : t('Esconder')} ativo={tr.oculta} onClick={() => ed.mudarTrilha(tr.id, { oculta: !tr.oculta })} /> : <BotaoIcone icone={tr.muda ? 'semAudio' : 'volume'} rotulo={tr.muda ? t('Ativar o som') : t('Silenciar')} ativo={tr.muda} onClick={() => ed.mudarTrilha(tr.id, { muda: !tr.muda })} />}
          <BotaoIcone icone={tr.bloqueada ? 'bloquear' : 'desbloquear'} rotulo={tr.bloqueada ? t('Destravar') : t('Travar')} ativo={tr.bloqueada} onClick={() => ed.mudarTrilha(tr.id, { bloqueada: !tr.bloqueada })} />
          <BotaoIcone icone="frente" rotulo={tr.tipo === 'visual' ? t('Para a frente (sobe)') : t('Subir')} disabled={pos <= 0} onClick={() => moverTrilha(tr, -1)} />
          <BotaoIcone icone="tras" rotulo={tr.tipo === 'visual' ? t('Para trás (desce)') : t('Descer')} disabled={pos >= mesmas.length - 1} onClick={() => moverTrilha(tr, 1)} />
          <BotaoIcone icone="apagar" rotulo={t('Apagar a trilha e o que tem nela')} onClick={() => ed.mudar((x) => ({ camadas: x.camadas.filter((c) => c.trilha !== tr.id) }))} />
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
                  <BotaoIcone icone={c.oculta ? 'verNao' : 'ver'} rotulo={c.oculta ? t('Mostrar este item') : t('Esconder este item')} ativo={c.oculta} onClick={() => ed.mudarCamada(c.id, { oculta: !c.oculta })} disabled={c.tipo === 'audio'} />
                  <BotaoIcone icone="setaBaixo" rotulo={t('Para a trilha de cima')} className="grid size-7 shrink-0 rotate-180 place-items-center rounded-md text-suave hover:bg-superficie-3 hover:text-tinta disabled:opacity-30" disabled={naPonta(c, -1)} onClick={() => moverItem(c, -1)} />
                  <BotaoIcone icone="setaBaixo" rotulo={t('Para a trilha de baixo')} disabled={naPonta(c, 1)} onClick={() => moverItem(c, 1)} />
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-2 pb-1 text-[0.6875rem] text-fraca">{t('Vazia')}</p>
        )}
      </li>
    )
  }
  const visuais = p.trilhas.filter((tr) => tr.tipo === 'visual')
  const sons = p.trilhas.filter((tr) => tr.tipo === 'audio')
  return (
    <Painel {...cab}>
      {p.trilhas.length ? (
        <>
          <p className="text-xs text-fraca">{t('As trilhas de cima aparecem na frente. Elas nascem quando você coloca algo e somem quando ficam vazias.')}</p>
          <ul className="flex flex-col gap-1.5">{visuais.map(linha)}</ul>
          <div className="flex items-center gap-1.5 rounded-lg border border-acento/40 bg-acento/5 px-2.5 py-2 text-xs font-semibold text-tinta">
            <Icone nome="filme" tamanho={14} className="shrink-0" />
            {tn(p.clipes.length, 'Principal · {n} clipe', 'Principal · {n} clipes')}
          </div>
          <ul className="flex flex-col gap-1.5">{sons.map(linha)}</ul>
        </>
      ) : (
        <Vazio>{t('Só a trilha principal por enquanto. Textos, elementos, vídeos por cima e sons ganham trilhas próprias quando você os coloca.')}</Vazio>
      )}
    </Painel>
  )
}
