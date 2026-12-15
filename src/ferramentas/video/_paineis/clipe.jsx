import { useEffect, useRef } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { CampoTempo, Velocidade, tempo } from '../../../componentes/editor/Comum'
import { Botao, Caixa, Deslizante } from '../../../componentes/ui'
import { MISTURAS, PADRAO_SOMBRA } from '../../imagem/_editor/documento'
import { Bloqueavel, ControlesSombra, Escolhas } from '../../imagem/_editor/paineis'
import { Painel, useTopico } from '../../imagem/_editor/painel'
import { PADRAO_CHAVE } from '../_motor/compor'
import { TIPO_MIDIA } from '../_linha'
import { CURVAS, PADRAO_ENQUADRO, PROPORCOES, VELOCIDADES, VEL_MAX, VEL_MIN, duracaoClipe, enquadroDoClipe, geoDoClipe, razao, temEnquadro, velocidadeNaCurva } from '../_projeto'
import { AlvoVideo, AplicarTodos, Lista, Numero, Vazio, pct, segundos, sinal } from './comum'
import { m, t, tagIdioma } from '../../../i18n/index.js'

/* ─── Mídia: a biblioteca do projeto ───────────────────────────────────── */

const TOPICOS_MIDIA = [
  { id: 'biblioteca', rotulo: m('Arquivos'), icone: 'galeria', titulo: m('Os arquivos do projeto') },
  { id: 'projeto', rotulo: m('Projeto'), icone: 'monitor', titulo: m('Formato de tela, fundo e fades do vídeo') },
]

function MiniaturaFonte({ f }) {
  if (f.tipo === 'imagem') return <img src={f.url} alt="" className="size-full object-cover" draggable={false} />
  const q = f.quadros?.[Math.floor((f.quadros.length - 1) / 2)]
  if (f.tipo === 'video' && q) return <img src={q} alt="" className="size-full object-cover" draggable={false} />
  return (
    <span className="grid size-full place-items-center bg-superficie-3 text-fraca">
      <Icone nome={f.tipo === 'audio' ? 'musica' : 'filme'} tamanho={22} />
    </span>
  )
}

export function PainelMidia({ cab, ed }) {
  const [topico, setTopico] = useTopico('midia', TOPICOS_MIDIA)
  const lista = Object.entries(ed.fontes).filter(([, f]) => !f.interna)
  const usos = (id) => ed.p.clipes.filter((c) => c.fonte === id).length + ed.p.camadas.filter((c) => c.fonte === id).length
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'midia', itens: TOPICOS_MIDIA.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Mídia') }}
      rodape={
        topico === 'biblioteca' ? (
          <Botao icone="arquivoMais" tamanho="p" className="self-start" onClick={() => ed.importar('biblioteca')} data-importar="">
            {t('Importar arquivos')}
          </Botao>
        ) : null
      }
    >
      {topico === 'biblioteca' ? (
        <>
          {lista.length ? (
            <ul className="flex flex-col gap-2" data-biblioteca="">
              {lista.map(([id, f]) => {
                const n = usos(id)
                const visual = f.tipo === 'video' || f.tipo === 'imagem'
                const som = f.tipo === 'audio' || (f.tipo === 'video' && f.temAudio)
                return (
                  <li
                    key={id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(TIPO_MIDIA, id)
                      e.dataTransfer.effectAllowed = 'copy'
                    }}
                    className="flex flex-col gap-2 rounded-lg border border-borda p-2"
                    data-fonte={id}
                    title={t('Arraste para uma trilha da linha do tempo')}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="block h-10 w-16 shrink-0 overflow-hidden rounded-md bg-superficie-2">
                        <MiniaturaFonte f={f} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-tinta">{f.arquivo.name}</span>
                        <span className="block text-[0.6875rem] text-fraca tabular-nums">
                          {f.tipo === 'imagem' ? t('Imagem · {largura} × {altura}', { largura: f.largura, altura: f.altura }) : f.tipo === 'audio' ? t('Áudio · {duracao}', { duracao: tempo(f.duracao) }) : f.temAudio ? t('Vídeo · {duracao}', { duracao: tempo(f.duracao) }) : t('Vídeo · {duracao} · sem som', { duracao: tempo(f.duracao) })}
                          {n ? ` · ${t('em uso ({n})', { n })}` : ''}
                        </span>
                      </span>
                      <button type="button" onClick={() => ed.removerFonte(id)} disabled={n > 0} title={n ? t('Está em uso no projeto') : t('Tirar da lista')} aria-label={t('Tirar {nome}', { nome: f.arquivo.name })} className="grid size-7 shrink-0 place-items-center rounded-md text-fraca hover:bg-superficie-2 hover:text-tinta disabled:opacity-30">
                        <Icone nome="fechar" tamanho={14} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {visual ? (
                        <button type="button" className="rounded-md border border-borda px-2 py-1 text-[0.6875rem] font-semibold text-suave hover:border-borda-forte hover:text-tinta" onClick={() => ed.usarFonte(id, 'clipe')} data-usar="clipe">
                          {t('+ Na sequência')}
                        </button>
                      ) : null}
                      {visual ? (
                        <button type="button" className="rounded-md border border-borda px-2 py-1 text-[0.6875rem] font-semibold text-suave hover:border-borda-forte hover:text-tinta" onClick={() => ed.usarFonte(id, 'sobreposicao')} data-usar="sobreposicao" disabled={!ed.total}>
                          {t('+ Por cima')}
                        </button>
                      ) : null}
                      {som ? (
                        <button type="button" className="rounded-md border border-borda px-2 py-1 text-[0.6875rem] font-semibold text-suave hover:border-borda-forte hover:text-tinta" onClick={() => ed.usarFonte(id, 'musica')} data-usar="musica">
                          {t('+ Como áudio')}
                        </button>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <Vazio>{t('Nenhum arquivo ainda. Importe vídeos, imagens, GIFs ou áudios: eles ficam aqui para usar quantas vezes quiser.')}</Vazio>
          )}
          <p className="text-xs text-fraca">{t('Arraste um arquivo para a trilha que quiser na linha do tempo, ou use os botões. Tudo fica no seu aparelho: nada é enviado.')}</p>
        </>
      ) : (
        <PainelProjeto ed={ed} />
      )}
    </Painel>
  )
}

function FormatoTela({ ed }) {
  const original = ed.original
  return (
    <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={t('Formato de tela')}>
      {PROPORCOES.map((o) => {
        const ativo = (ed.p.proporcao ?? null) === o.id
        const k = o.id ? razao(o.id) : original.w / original.h
        return (
          <button
            key={o.id ?? 'original'}
            type="button"
            role="radio"
            aria-checked={ativo}
            title={t(o.dica)}
            onClick={() => ed.mudar({ proporcao: o.id })}
            data-proporcao={o.id ?? 'original'}
            className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border px-1 py-1.5 text-[0.6875rem] font-semibold transition-colors ${ativo ? 'border-acento bg-acento-suave text-acento' : 'border-borda text-suave hover:border-borda-forte hover:text-tinta'}`}
          >
            <span className="grid h-7 place-items-center">
              <span className="block rounded-[3px] border-2 border-current" style={{ width: k >= 1 ? 26 : 26 * k, height: k >= 1 ? 26 / k : 26 }} />
            </span>
            {o.id ? o.rotulo : t(o.rotulo)}
            <span className="w-full truncate text-center text-[0.625rem] font-normal text-fraca">{t(o.dica)}</span>
          </button>
        )
      })}
    </div>
  )
}

function PainelProjeto({ ed }) {
  const { p, mudar } = ed
  return (
    <>
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-fraca uppercase">{t('Formato de tela')}</h3>
        <FormatoTela ed={ed} />
        <p className="text-xs text-fraca tabular-nums">
          {t('Vídeo final: {largura} × {altura} px · {duracao}', { largura: ed.final.w, altura: ed.final.h, duracao: tempo(ed.total) })}
        </p>
      </div>
      <SeletorCor valor={p.corFundo || '#000000'} aoMudar={(v) => mudar({ corFundo: v })} rotulo={t('Cor de fundo do vídeo')} dica={t('Aparece onde nada cobre a tela.')} />
      <Deslizante rotulo={t('Fade in do vídeo (preto)')} valor={p.fadeIn} aoMudar={(v) => mudar({ fadeIn: v })} min={0} max={5} passo={0.25} formatar={segundos} padrao={0} />
      <Deslizante rotulo={t('Fade out do vídeo (preto)')} valor={p.fadeOut} aoMudar={(v) => mudar({ fadeOut: v })} min={0} max={5} passo={0.25} formatar={segundos} padrao={0} />
      <p className="text-xs text-fraca">{t('Os fades do vídeo valem para a imagem e o som. Cada clipe também tem os seus, em Cortar.')}</p>
    </>
  )
}

/* ─── Cortar: trecho, dividir, congelar ────────────────────────────────── */

export function PainelCortar({ cab, ed }) {
  const { p, fontes, clipe, camada, acoes } = ed
  if (camada) {
    const c = camada
    const m = (d) => ed.mudarCamada(c.id, d)
    const temCorte = c.tipo === 'video' || c.tipo === 'audio'
    const fonte = fontes[c.fonte]
    const cursor = ed.agora()
    return (
      <Painel
        {...cab}
        rodape={
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="secundario" tamanho="p" icone="copiar" onClick={() => acoes.duplicar({ tipo: 'camada', id: c.id })}>
              {t('Duplicar')}
            </Botao>
            <Botao variante="perigo" tamanho="p" icone="apagar" onClick={() => acoes.remover({ tipo: 'camada', id: c.id })}>
              {t('Excluir')}
            </Botao>
          </div>
        }
      >
        <AlvoVideo ed={ed} tipo="camada" />
        <div className="flex gap-2">
          <CampoTempo rotulo={t('Aparece em')} valor={c.inicio} aoMudar={(v) => m({ inicio: Math.min(Math.max(0, v), c.fim - 0.1) })} />
          <CampoTempo rotulo={t('Some em')} valor={c.fim} aoMudar={(v) => m({ fim: Math.max(v, c.inicio + 0.1) })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Botao variante="secundario" tamanho="p" onClick={() => m({ inicio: Math.min(cursor, c.fim - 0.1) })} disabled={cursor >= c.fim - 0.1}>
            {t('Começar no cursor')}
          </Botao>
          <Botao variante="secundario" tamanho="p" onClick={() => m({ fim: Math.max(cursor, c.inicio + 0.1) })} disabled={cursor <= c.inicio + 0.1}>
            {t('Terminar no cursor')}
          </Botao>
          <Botao variante="secundario" tamanho="p" icone="cortar" onClick={() => acoes.dividirCamada(c.id)} disabled={cursor <= c.inicio + 0.05 || cursor >= c.fim - 0.05}>
            {t('Dividir aqui')}
          </Botao>
          <Botao variante="secundario" tamanho="p" onClick={() => m({ inicio: 0, fim: Math.max(ed.total, 0.5) })}>
            {t('O vídeo todo')}
          </Botao>
        </div>
        {temCorte ? (
          <CampoTempo rotulo={t('Do arquivo, a partir de')} valor={c.corte ?? 0} aoMudar={(v) => m({ corte: Math.min(Math.max(0, v), Math.max(0, (fonte?.duracao ?? v + 1) - 0.2)) })} />
        ) : null}
        {c.tipo !== 'ajuste' && c.tipo !== 'audio' ? (
          <>
            <Deslizante rotulo={t('Fade in')} valor={c.fadeIn ?? 0} aoMudar={(v) => m({ fadeIn: v })} min={0} max={3} passo={0.1} formatar={segundos} padrao={0} />
            <Deslizante rotulo={t('Fade out')} valor={c.fadeOut ?? 0} aoMudar={(v) => m({ fadeOut: v })} min={0} max={3} passo={0.1} formatar={segundos} padrao={0} />
          </>
        ) : null}
        <p className="text-xs text-fraca">{t('Na linha do tempo: arraste o item para mudar de lugar (ou de trilha) e as pontas para encurtar ou alongar.')}</p>
      </Painel>
    )
  }
  if (!clipe) return <Painel {...cab}><Vazio>{t('Adicione um vídeo ou imagem para cortar.')}</Vazio></Painel>
  const fonte = fontes[clipe.fonte]
  const imagem = fonte?.tipo === 'imagem'
  const i = ed.iClipe
  const m = (d) => ed.mudarClipe(clipe.id, d)
  return (
    <Painel
      {...cab}
      rodape={
        <div className="grid grid-cols-2 gap-2">
          <Botao variante="secundario" tamanho="p" icone="copiar" onClick={() => acoes.duplicar({ tipo: 'clipe', id: clipe.id })}>
            {t('Duplicar')}
          </Botao>
          <Botao variante="perigo" tamanho="p" icone="apagar" onClick={() => acoes.remover({ tipo: 'clipe', id: clipe.id })}>
            {t('Excluir clipe')}
          </Botao>
        </div>
      }
    >
      <AlvoVideo ed={ed} />
      {imagem ? (
        <CampoTempo rotulo={t('Duração da imagem')} valor={clipe.fim} aoMudar={(v) => m({ inicio: 0, fim: Math.min(600, Math.max(0.2, v)) })} />
      ) : (
        <div className="flex gap-2">
          <CampoTempo rotulo={t('Do arquivo, de')} valor={clipe.inicio} aoMudar={(v) => m({ inicio: Math.min(Math.max(0, v), clipe.fim - 0.1) })} />
          <CampoTempo rotulo={t('Até')} valor={clipe.fim} aoMudar={(v) => m({ fim: Math.max(Math.min(fonte?.duracao ?? v, v), clipe.inicio + 0.1) })} />
        </div>
      )}
      <p className="-mt-3 text-xs text-fraca tabular-nums">{t('Na linha do tempo: {duracao}', { duracao: tempo(duracaoClipe(clipe)) })}</p>
      <div className="grid grid-cols-2 gap-2">
        <Botao variante="secundario" tamanho="p" icone="cortar" onClick={acoes.dividir} title={t('Divide o clipe no cursor (S)')} data-dividir="">
          {t('Dividir (S)')}
        </Botao>
        <Botao variante="secundario" tamanho="p" icone="congelar" onClick={acoes.congelar} title={t('O quadro do cursor vira uma imagem de 2 s')}>
          {t('Congelar')}
        </Botao>
        <Botao variante="secundario" tamanho="p" onClick={() => acoes.aparar('antes')} title={t('Corta do começo do clipe até o cursor (Q)')}>
          {t('Cortar antes (Q)')}
        </Botao>
        <Botao variante="secundario" tamanho="p" onClick={() => acoes.aparar('depois')} title={t('Corta do cursor até o fim do clipe (W)')}>
          {t('Cortar depois (W)')}
        </Botao>
        <Botao variante="secundario" tamanho="p" onClick={() => acoes.mover(clipe.id, -1)} disabled={i <= 0} icone="setaEsquerda">
          {t('Para antes')}
        </Botao>
        <Botao variante="secundario" tamanho="p" onClick={() => acoes.mover(clipe.id, 1)} disabled={i >= p.clipes.length - 1} iconeDireita="setaDireita">
          {t('Para depois')}
        </Botao>
      </div>
      <Botao variante="secundario" tamanho="p" icone="camera" className="self-start" onClick={acoes.salvarQuadro} title={t('Salva o quadro do cursor como imagem PNG, com tudo por cima')}>
        {t('Salvar o quadro (PNG)')}
      </Botao>
      <Deslizante rotulo={t('Fade in do clipe (preto)')} valor={clipe.fadeIn ?? 0} aoMudar={(v) => m({ fadeIn: v })} min={0} max={3} passo={0.1} formatar={segundos} padrao={0} />
      <Deslizante rotulo={t('Fade out do clipe (preto)')} valor={clipe.fadeOut ?? 0} aoMudar={(v) => m({ fadeOut: v })} min={0} max={3} passo={0.1} formatar={segundos} padrao={0} />
    </Painel>
  )
}

/* ─── Transformar: posição, girar, recortar, aparência ─────────────────── */

const TOPICOS_TRANSFORMAR = [
  { id: 'posicao', rotulo: m('Posição'), icone: 'posicao', titulo: m('Encaixar, preencher, zoom e posição') },
  { id: 'girar', rotulo: m('Girar'), icone: 'girar', titulo: m('Girar e espelhar') },
  { id: 'recortar', rotulo: m('Recortar'), icone: 'recortar', titulo: m('Recortar a imagem') },
  { id: 'aparencia', rotulo: m('Aparência'), icone: 'aparencia', titulo: m('Opacidade, cantos, borda e sombra') },
]
const RAZOES_RECORTE = [
  [null, m('Livre')],
  ['16:9', '16:9'],
  ['9:16', '9:16'],
  ['1:1', '1:1'],
  ['4:5', '4:5'],
  ['4:3', '4:3'],
]

function Moldura({ v, mudar, comSombra = true, sombraCampo = 'sombra' }) {
  const borda = v.borda ?? null
  return (
    <>
      <Deslizante rotulo={t('Cantos arredondados')} valor={Math.round((v.raio ?? 0) * 100)} aoMudar={(x) => mudar({ raio: x / 100 })} min={0} max={100} formatar={pct} padrao={0} />
      <Caixa rotulo={t('Borda')} marcado={Boolean(borda?.espessura)} aoMudar={(on) => mudar({ borda: on ? { espessura: 0.006, cor: '#ffffff' } : null })} />
      <Bloqueavel ativo={Boolean(borda?.espessura)}>
        <Deslizante rotulo={t('Espessura da borda')} valor={Math.round((borda?.espessura ?? 0.006) * 1000) / 10} aoMudar={(x) => mudar({ borda: { ...(borda ?? { cor: '#ffffff' }), espessura: x / 100 } })} min={0.1} max={5} passo={0.1} formatar={pct} />
        <SeletorCor valor={borda?.cor ?? '#ffffff'} aoMudar={(cor) => mudar({ borda: { ...(borda ?? { espessura: 0.006 }), cor } })} rotulo={t('Cor da borda')} />
      </Bloqueavel>
      {comSombra ? <ControlesSombra s={v[sombraCampo] ?? null} mudar={(s) => mudar({ [sombraCampo]: s })} /> : null}
    </>
  )
}

export function PainelTransformar({ cab, ed }) {
  const [topico, setTopico] = useTopico('transformar', TOPICOS_TRANSFORMAR)
  const { clipe, camada } = ed
  const topicos = { chave: 'transformar', itens: TOPICOS_TRANSFORMAR.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Transformar') }
  if (camada && camada.tipo !== 'audio' && camada.tipo !== 'ajuste') return <TransformarCamada cab={cab} ed={ed} topico={topico} topicos={topicos} />
  if (camada) return <Painel {...cab}><AlvoVideo ed={ed} tipo="camada" /><Vazio>{t('Esta camada não tem imagem para transformar.')}</Vazio></Painel>
  if (!clipe) return <Painel {...cab}><Vazio>{t('Adicione um vídeo ou imagem para transformar.')}</Vazio></Painel>
  return <TransformarClipe cab={cab} ed={ed} topico={topico} topicos={topicos} />
}

function TransformarClipe({ cab, ed, topico, topicos }) {
  const { clipe, recorte } = ed
  const e = enquadroDoClipe(clipe)
  const g = geoDoClipe(clipe)
  const me = (d) => ed.mudarClipe(clipe.id, { enquadro: { ...e, ...d } })
  const mg = (d) => ed.mudarClipe(clipe.id, { geo: { ...g, ...d } })
  // O recorte começa ao abrir o tópico e só vale com "Aplicar" (sair descarta).
  const abrir = useRef(recorte.abrir)
  abrir.current = recorte.abrir
  const cancelar = useRef(recorte.cancelar)
  cancelar.current = recorte.cancelar
  useEffect(() => {
    if (topico !== 'recortar') return undefined
    abrir.current()
    return () => cancelar.current()
  }, [topico, clipe.id])
  const r = recorte.rascunho
  let rodape = null
  if (topico === 'recortar') {
    rodape = (
      <div className="flex gap-2">
        <Botao tamanho="p" icone="check" className="flex-1" onClick={recorte.aplicar} disabled={!r} data-aplicar-recorte="">
          {t('Aplicar')}
        </Botao>
        <Botao variante="secundario" tamanho="p" onClick={recorte.redefinir} disabled={!r}>
          {t('Redefinir')}
        </Botao>
      </div>
    )
  } else if (topico === 'posicao' && temEnquadro(clipe)) {
    rodape = (
      <Botao variante="secundario" tamanho="p" icone="redefinir" className="self-start" onClick={() => ed.mudarClipe(clipe.id, { enquadro: { ...PADRAO_ENQUADRO } })}>
        {t('Redefinir posição')}
      </Botao>
    )
  }
  return (
    <Painel {...cab} topicos={topicos} rodape={rodape}>
      <AlvoVideo ed={ed} />
      {topico === 'posicao' ? (
        <>
          <Escolhas
            rotulo={t('Como o clipe ocupa a tela')}
            atributo="data-modo-enquadro"
            valor={e.modo}
            aoMudar={(v) => me({ modo: v, zoom: 1, x: 0, y: 0 })}
            colunas={3}
            opcoes={[
              ['encaixar', t('Encaixar'), 'encaixar'],
              ['preencher', t('Preencher'), 'ampliar'],
              ['esticar', t('Esticar'), 'arrastar'],
            ]}
          />
          <p className="-mt-3 text-xs text-fraca">{e.modo === 'encaixar' ? t('Aparece inteiro; sobra borda se a proporção for outra.') : e.modo === 'preencher' ? t('Cobre a tela toda e corta o que sobrar.') : t('Deforma para ocupar a tela exata.')}</p>
          <Deslizante rotulo={t('Zoom')} valor={Math.round(e.zoom * 100)} aoMudar={(v) => me({ zoom: v / 100 })} min={10} max={500} formatar={pct} padrao={100} />
          <Deslizante rotulo={t('Posição horizontal')} valor={Math.round(e.x * 100)} aoMudar={(v) => me({ x: v / 100 })} min={-100} max={100} formatar={(v) => `${sinal(v)}%`} padrao={0} />
          <Deslizante rotulo={t('Posição vertical')} valor={Math.round(e.y * 100)} aoMudar={(v) => me({ y: v / 100 })} min={-100} max={100} formatar={(v) => `${sinal(v)}%`} padrao={0} />
          <Escolhas
            rotulo={t('Fundo das bordas')}
            atributo="data-fundo-enquadro"
            valor={e.fundo}
            aoMudar={(v) => me({ fundo: v })}
            colunas={3}
            opcoes={[
              ['preto', t('Cor do vídeo')],
              ['cor', t('Outra cor')],
              ['desfocado', t('Desfocado')],
            ]}
          />
          <Bloqueavel ativo={e.fundo === 'cor'}>
            <SeletorCor valor={e.cor} aoMudar={(v) => me({ cor: v })} rotulo={t('Cor das bordas')} />
          </Bloqueavel>
          <p className="text-xs text-fraca">{t('Ou direto no vídeo: arraste para mover, puxe os cantos para dar zoom e a alça de cima para girar.')}</p>
          <AplicarTodos ed={ed} campos={['enquadro']} />
        </>
      ) : null}
      {topico === 'girar' ? (
        <>
          <Deslizante rotulo={t('Ângulo')} valor={g.angulo} aoMudar={(v) => mg({ angulo: v })} min={-180} max={180} formatar={(v) => `${v}°`} padrao={0} />
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="secundario" tamanho="p" icone="girarAnti" onClick={() => mg({ girar: (g.girar + 270) % 360, recorte: null })} title={t('Gira a imagem 90° para a esquerda (tira o recorte)')}>
              {t('90° esquerda')}
            </Botao>
            <Botao variante="secundario" tamanho="p" icone="girar" onClick={() => mg({ girar: (g.girar + 90) % 360, recorte: null })} title={t('Gira a imagem 90° para a direita (tira o recorte)')}>
              {t('90° direita')}
            </Botao>
            <Botao variante={g.espelharH ? 'primario' : 'secundario'} tamanho="p" icone="espelhar" aria-pressed={g.espelharH} onClick={() => mg({ espelharH: !g.espelharH })}>
              {t('Espelhar ↔')}
            </Botao>
            <Botao variante={g.espelharV ? 'primario' : 'secundario'} tamanho="p" icone="espelharV" aria-pressed={g.espelharV} onClick={() => mg({ espelharV: !g.espelharV })}>
              {t('Espelhar ↕')}
            </Botao>
          </div>
          <p className="text-xs text-fraca">{t('O giro de 90° muda o formato da imagem (vídeo deitado vira em pé). O ângulo livre gira dentro da tela.')}</p>
          <AplicarTodos ed={ed} campos={['geo']} />
        </>
      ) : null}
      {topico === 'recortar' ? (
        r ? (
          <>
            <Escolhas rotulo={t('Proporção do recorte')} atributo="data-razao-recorte" valor={recorte.proporcao} aoMudar={recorte.setProporcao} colunas={3} opcoes={RAZOES_RECORTE.map(([v, rot]) => [v, v ? rot : t(rot)])} />
            <div className="grid grid-cols-2 gap-2">
              {[
                ['x', t('Esquerda')],
                ['y', t('Topo')],
                ['w', t('Largura')],
                ['h', t('Altura')],
              ].map(([k, rot]) => (
                <Numero
                  key={k}
                  rotulo={rot}
                  valor={Math.round(r[k] * 1000) / 10}
                  min={0}
                  max={100}
                  passo={0.5}
                  aoMudar={(v) => {
                    const n = { ...r, [k]: Math.min(Math.max(v / 100, 0), 1) }
                    n.w = Math.min(Math.max(0.05, n.w), 1 - n.x)
                    n.h = Math.min(Math.max(0.05, n.h), 1 - n.y)
                    recorte.mudar(n)
                  }}
                />
              ))}
            </div>
            <p className="text-xs text-fraca">{t('Arraste o retângulo e as alças no vídeo. O recorte só vale ao clicar em Aplicar.')}</p>
          </>
        ) : (
          <Vazio>{t('Leve o cursor para dentro deste clipe para recortar.')}</Vazio>
        )
      ) : null}
      {topico === 'aparencia' ? (
        <>
          <Deslizante rotulo={t('Opacidade')} valor={Math.round((clipe.opacidade ?? 1) * 100)} aoMudar={(v) => ed.mudarClipe(clipe.id, { opacidade: v / 100 })} min={0} max={100} formatar={pct} padrao={100} />
          <Moldura v={clipe} mudar={(d) => ed.mudarClipe(clipe.id, d)} />
          <p className="text-xs text-fraca">{t('Cantos, borda e sombra aparecem quando o clipe não cobre a tela inteira (diminua o zoom em Posição).')}</p>
          <AplicarTodos ed={ed} campos={['opacidade', 'raio', 'borda', 'sombra']} />
        </>
      ) : null}
    </Painel>
  )
}

function TransformarCamada({ cab, ed, topico, topicos }) {
  const c = ed.camada
  const m = (d) => ed.mudarCamada(c.id, d)
  const midia = c.tipo === 'imagem' || c.tipo === 'video'
  const r = c.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
  const texto = c.tipo === 'texto'
  const giro = c.girar ?? 0
  return (
    <Painel {...cab} topicos={topicos}>
      <AlvoVideo ed={ed} tipo="camada" />
      {topico === 'posicao' ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Numero rotulo={t('Esquerda')} valor={Math.round(c.x * 1000) / 10} aoMudar={(v) => m({ x: v / 100 })} passo={0.5} />
            <Numero rotulo={t('Topo')} valor={Math.round(c.y * 1000) / 10} aoMudar={(v) => m({ y: v / 100 })} passo={0.5} />
            <Numero rotulo={t('Largura')} valor={Math.round(c.w * 1000) / 10} aoMudar={(v) => m(texto || c.tipo === 'desfoque' || c.tipo === 'forma' ? { w: Math.max(0.01, v / 100) } : { w: Math.max(0.01, v / 100), h: (c.h * Math.max(0.01, v / 100)) / c.w })} min={1} passo={0.5} />
            {texto ? null : <Numero rotulo={t('Altura')} valor={Math.round(c.h * 1000) / 10} aoMudar={(v) => m({ h: Math.max(0.01, v / 100) })} min={1} passo={0.5} />}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="secundario" tamanho="p" icone="centroH" onClick={() => m({ x: 0.5 - c.w / 2 })}>
              {t('Centro ↔')}
            </Botao>
            <Botao variante="secundario" tamanho="p" icone="centroV" onClick={() => m({ y: 0.5 - (texto ? 0.05 : c.h / 2) })}>
              {t('Centro ↕')}
            </Botao>
            <Botao variante="secundario" tamanho="p" icone="ampliar" onClick={() => m({ x: 0, y: 0, w: 1, ...(texto ? {} : { h: 1 }) })} disabled={texto}>
              {t('Tela inteira')}
            </Botao>
          </div>
          <p className="text-xs text-fraca">{t('Ou arraste no vídeo: a caixa move, as alças mudam o tamanho e a bolinha gira.')}</p>
        </>
      ) : null}
      {topico === 'girar' ? (
        c.tipo === 'desfoque' ? (
          <Vazio>{t('A censura não gira.')}</Vazio>
        ) : (
          <>
            <Deslizante rotulo={t('Ângulo')} valor={giro} aoMudar={(v) => m({ girar: v })} min={-180} max={180} formatar={(v) => `${v}°`} padrao={0} />
            <div className="grid grid-cols-2 gap-2">
              <Botao variante="secundario" tamanho="p" icone="girarAnti" onClick={() => m({ girar: ((giro - 90 + 540) % 360) - 180 })}>
                {t('90° esquerda')}
              </Botao>
              <Botao variante="secundario" tamanho="p" icone="girar" onClick={() => m({ girar: ((giro + 90 + 540) % 360) - 180 })}>
                {t('90° direita')}
              </Botao>
              <Botao variante={c.espelharH ? 'primario' : 'secundario'} tamanho="p" icone="espelhar" aria-pressed={Boolean(c.espelharH)} onClick={() => m({ espelharH: !c.espelharH })}>
                {t('Espelhar ↔')}
              </Botao>
              <Botao variante={c.espelharV ? 'primario' : 'secundario'} tamanho="p" icone="espelharV" aria-pressed={Boolean(c.espelharV)} onClick={() => m({ espelharV: !c.espelharV })}>
                {t('Espelhar ↕')}
              </Botao>
            </div>
          </>
        )
      ) : null}
      {topico === 'recortar' ? (
        midia ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['x', t('Esquerda')],
                ['y', t('Topo')],
                ['w', t('Largura')],
                ['h', t('Altura')],
              ].map(([k, rot]) => (
                <Numero
                  key={k}
                  rotulo={rot}
                  valor={Math.round(r[k] * 100)}
                  min={0}
                  max={100}
                  aoMudar={(v) => {
                    const n = { ...r, [k]: Math.min(Math.max(v / 100, 0), 1) }
                    n.w = Math.min(Math.max(0.05, n.w), 1 - n.x)
                    n.h = Math.min(Math.max(0.05, n.h), 1 - n.y)
                    // A caixa acompanha o recorte (a imagem não estica).
                    m({ recorte: n.x === 0 && n.y === 0 && n.w === 1 && n.h === 1 ? null : n, h: c.h * (n.h / r.h) * (r.w / n.w) })
                  }}
                />
              ))}
            </div>
            <Botao variante="secundario" tamanho="p" className="self-start" onClick={() => m({ recorte: null, h: (c.h * r.w) / r.h })} disabled={!c.recorte}>
              {t('Tirar o recorte')}
            </Botao>
          </>
        ) : (
          <Vazio>{t('Só imagens e vídeos por cima são recortados.')}</Vazio>
        )
      ) : null}
      {topico === 'aparencia' ? (
        <>
          <Deslizante rotulo={t('Opacidade')} valor={Math.round((c.opacidade ?? 1) * 100)} aoMudar={(v) => m({ opacidade: v / 100 })} min={0} max={100} formatar={pct} padrao={100} />
          {c.tipo !== 'desfoque' ? <Lista rotulo={t('Mesclagem')} valor={c.mistura ?? 'normal'} aoMudar={(v) => m({ mistura: v })} opcoes={MISTURAS.map((x) => ({ ...x, rotulo: t(x.rotulo) }))} /> : null}
          {midia ? <Moldura v={c} mudar={m} sombraCampo="sombraCamada" /> : null}
          {c.tipo === 'texto' || c.tipo === 'forma' ? <ControlesSombra s={c.sombraCamada ?? null} mudar={(s) => m({ sombraCamada: s ? { ...PADRAO_SOMBRA, ...s } : null })} /> : null}
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Velocidade: constante, curva e reverso ────────────────────────────── */

const TOPICOS_VELOCIDADE = [
  { id: 'constante', rotulo: m('Constante'), icone: 'velocidade', titulo: m('A mesma velocidade no trecho todo') },
  { id: 'curva', rotulo: m('Curva'), icone: 'onda', titulo: m('Rampa: acelera e desacelera no trecho') },
]
const ymax = Math.log(VEL_MAX)
const ymin = Math.log(VEL_MIN)
const paraY = (v, A) => A - ((Math.log(v) - ymin) / (ymax - ymin)) * A
const deY = (y, A) => Math.exp(ymin + ((A - y) / A) * (ymax - ymin))

/** Editor da curva: 5 pontos (começo, ¼, meio, ¾, fim) que sobem e descem (escala logarítmica). */
function EditorCurva({ curva, aoMudar }) {
  const L = 280
  const A = 150
  const svg = useRef(null)
  const pontos = curva.map((v, i) => [(i / (curva.length - 1)) * L, paraY(v, A)])
  const linha = Array.from({ length: 61 }, (_, k) => {
    const u = k / 60
    return `${k ? 'L' : 'M'}${(u * L).toFixed(1)} ${paraY(velocidadeNaCurva(curva, u), A).toFixed(1)}`
  }).join('')
  const arrastar = (i) => (e) => {
    e.preventDefault()
    const alvo = e.currentTarget
    alvo.setPointerCapture?.(e.pointerId)
    const mover = (ev) => {
      const r = svg.current.getBoundingClientRect()
      const y = ((ev.clientY - r.top) / r.height) * A
      let v = deY(Math.min(A, Math.max(0, y)), A)
      v = v >= 1 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100
      if (Math.abs(Math.log(v)) < 0.06) v = 1 // gruda no 1×
      aoMudar(curva.map((x, j) => (j === i ? Math.min(VEL_MAX, Math.max(VEL_MIN, v)) : x)))
    }
    const soltar = () => {
      alvo.removeEventListener('pointermove', mover)
      alvo.removeEventListener('pointerup', soltar)
    }
    alvo.addEventListener('pointermove', mover)
    alvo.addEventListener('pointerup', soltar)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <svg ref={svg} viewBox={`-8 -8 ${L + 16} ${A + 16}`} className="w-full touch-none rounded-lg bg-superficie-2" data-editor-curva="" role="group" aria-label={t('Curva de velocidade')}>
        {[0.25, 1, 4].map((v) => (
          <g key={v}>
            <line x1={0} x2={L} y1={paraY(v, A)} y2={paraY(v, A)} stroke="currentColor" className={v === 1 ? 'text-borda-forte' : 'text-borda'} strokeDasharray={v === 1 ? '' : '3 3'} />
            <text x={2} y={paraY(v, A) - 3} className="fill-fraca text-[9px]">
              {v.toLocaleString(tagIdioma())}×
            </text>
          </g>
        ))}
        <path d={linha} fill="none" stroke="var(--color-acento)" strokeWidth="2.5" />
        {pontos.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={9} fill="var(--color-acento)" fillOpacity="0.15" className="cursor-ns-resize" onPointerDown={arrastar(i)} data-ponto-curva={i} />
            <circle cx={x} cy={y} r={4.5} fill="white" stroke="var(--color-acento)" strokeWidth="2" className="pointer-events-none" />
          </g>
        ))}
      </svg>
      <div className="flex justify-between text-[0.6875rem] text-fraca tabular-nums">
        {curva.map((v, i) => (
          <span key={i}>{v.toLocaleString(tagIdioma())}×</span>
        ))}
      </div>
    </div>
  )
}

export function PainelVelocidade({ cab, ed }) {
  const [topico, setTopico] = useTopico('velocidade', TOPICOS_VELOCIDADE)
  const { clipe, camada } = ed
  if (camada && camada.tipo !== 'video' && camada.tipo !== 'audio') return <Painel {...cab}><AlvoVideo ed={ed} tipo="camada" /><Vazio>{t('Só vídeos e áudios mudam de velocidade.')}</Vazio></Painel>
  if (camada) {
    const c = camada
    const m = (d) => ed.mudarCamada(c.id, d)
    const vel = c.velocidade || 1
    // Mudar a velocidade mantém o mesmo trecho do arquivo (o item encolhe ou estica na linha).
    const mudarVel = (v) => m({ velocidade: v, fim: c.inicio + ((c.fim - c.inicio) * vel) / v })
    return (
      <Painel {...cab}>
        <AlvoVideo ed={ed} tipo="camada" />
        <Velocidade valor={vel} aoMudar={mudarVel} />
        <Escolhas rotulo={t('Velocidades prontas')} valor={vel} aoMudar={mudarVel} colunas={4} opcoes={VELOCIDADES.map((v) => [v, `${v.toLocaleString(tagIdioma())}×`])} />
        <Caixa rotulo={t('Ao contrário (reverso)')} marcado={Boolean(c.reverso)} aoMudar={(v) => m({ reverso: v })} />
        <Caixa rotulo={t('Manter o tom da voz')} dica={t('Desligado, o som fica mais grave ou mais agudo, como fita.')} marcado={c.manterTom !== false} aoMudar={(v) => m({ manterTom: v })} />
        <p className="text-xs text-fraca">{t('Curvas de velocidade valem para os clipes da trilha principal.')}</p>
      </Painel>
    )
  }
  if (!clipe) return <Painel {...cab}><Vazio>{t('Adicione um vídeo para mudar a velocidade.')}</Vazio></Painel>
  const fonte = ed.fontes[clipe.fonte]
  if (fonte?.tipo === 'imagem') return <Painel {...cab}><AlvoVideo ed={ed} /><Vazio>{t('Imagem não tem velocidade: mude a duração em Cortar.')}</Vazio></Painel>
  const m = (d) => ed.mudarClipe(clipe.id, d)
  const curva = Array.isArray(clipe.curva) ? clipe.curva : null
  const vel = clipe.velocidade || 1
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'velocidade', itens: TOPICOS_VELOCIDADE.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Velocidade') }}
      rodape={
        topico === 'curva' && curva ? (
          <Botao variante="secundario" tamanho="p" icone="fechar" className="self-start" onClick={() => m({ curva: null })}>
            {t('Tirar a curva')}
          </Botao>
        ) : null
      }
    >
      <AlvoVideo ed={ed} />
      {topico === 'constante' ? (
        <>
          <Bloqueavel ativo={!curva}>
            <Velocidade valor={vel} aoMudar={(v) => m({ velocidade: v, curva: null })} />
            <Escolhas rotulo={t('Velocidades prontas')} valor={curva ? null : vel} aoMudar={(v) => m({ velocidade: v, curva: null })} colunas={4} opcoes={VELOCIDADES.map((v) => [v, `${v.toLocaleString(tagIdioma())}×`])} />
          </Bloqueavel>
          {curva ? (
            <p className="text-xs text-fraca">
              {t('Este clipe usa uma curva.')}{' '}
              <button type="button" className="font-semibold text-acento hover:underline" onClick={() => m({ curva: null })}>
                {t('Voltar para constante')}
              </button>
            </p>
          ) : null}
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-1.5">
            {CURVAS.map((x) => {
              const sel = curva && x.curva.every((v, i) => Math.abs(v - curva[i]) < 1e-6)
              return (
                <button key={x.id} type="button" aria-pressed={Boolean(sel)} title={t(x.dica)} onClick={() => m({ curva: [...x.curva] })} className={`flex min-w-0 flex-col gap-1 rounded-lg border p-1.5 text-left text-xs font-semibold transition-colors ${sel ? 'border-acento bg-acento/10 text-tinta' : 'border-borda text-suave hover:border-borda-forte hover:text-tinta'}`} data-curva={x.id}>
                  <svg viewBox="0 0 60 22" className="h-6 w-full text-acento" aria-hidden="true">
                    <path d={Array.from({ length: 25 }, (_, k) => `${k ? 'L' : 'M'}${(k / 24) * 60} ${(22 - ((Math.log(velocidadeNaCurva(x.curva, k / 24)) - ymin) / (ymax - ymin)) * 22).toFixed(1)}`).join('')} fill="none" stroke="currentColor" strokeWidth="2" />
                  </svg>
                  <span className="truncate">{t(x.rotulo)}</span>
                </button>
              )
            })}
          </div>
          <EditorCurva curva={curva ?? [vel, vel, vel, vel, vel]} aoMudar={(c) => m({ curva: c })} />
          <p className="text-xs text-fraca">{t('Arraste os 5 pontos (começo, ¼, meio, ¾ e fim do trecho). A duração na linha do tempo se ajusta sozinha: {duracao}.', { duracao: tempo(duracaoClipe(clipe)) })}</p>
        </>
      )}
      <Caixa rotulo={t('Ao contrário (reverso)')} marcado={Boolean(clipe.reverso)} aoMudar={(v) => m({ reverso: v })} />
      <Caixa rotulo={t('Manter o tom da voz')} dica={t('Desligado, o som fica mais grave ou mais agudo, como fita.')} marcado={clipe.manterTom !== false} aoMudar={(v) => m({ manterTom: v })} />
    </Painel>
  )
}

/* ─── Fundo: chroma key ─────────────────────────────────────────────────── */

const TOPICOS_FUNDO = [
  { id: 'chave', rotulo: m('Tirar a cor'), icone: 'contaGotas', titulo: m('Chroma key: a cor que some') },
  { id: 'novo', rotulo: m('Fundo novo'), icone: 'imagem', titulo: m('O que aparece no lugar') },
]
const CORES_CHAVE = [
  ['#00ff00', m('Verde')],
  ['#0047ff', m('Azul')],
  ['#ffffff', m('Branco')],
  ['#000000', m('Preto')],
]

export function PainelFundo({ cab, ed }) {
  const [topico, setTopico] = useTopico('fundo', TOPICOS_FUNDO)
  const { clipe, camada } = ed
  const alvoCamada = camada && (camada.tipo === 'video' || camada.tipo === 'imagem') ? camada : null
  if (camada && !alvoCamada) return <Painel {...cab}><AlvoVideo ed={ed} tipo="camada" /><Vazio>{t('O fundo só sai de vídeos e imagens.')}</Vazio></Painel>
  if (!alvoCamada && !clipe) return <Painel {...cab}><Vazio>{t('Adicione um vídeo ou imagem.')}</Vazio></Painel>
  const item = alvoCamada ?? clipe
  const ch = { ...PADRAO_CHAVE, ...item.chave }
  const m = (d) => (alvoCamada ? ed.mudarCamada(item.id, { chave: { ...ch, ...d } }) : ed.mudarClipe(item.id, { chave: { ...ch, ...d } }))
  const contaGotas = typeof window !== 'undefined' && 'EyeDropper' in window
  const pegarCor = async () => {
    try {
      // O conta-gotas do navegador pega a cor de qualquer ponto da tela (o vídeo mostra o quadro original enquanto a chave está desligada).
      if (ch.ativa) m({ ativa: false })
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      const r = await new window.EyeDropper().open()
      m({ cor: r.sRGBHex, ativa: true })
    } catch {
      if (ch.ativa) m({ ativa: true })
    }
  }
  const fundos = alvoCamada
    ? [['transparente', t('Transparente')]]
    : [
        ['transparente', t('Cor do vídeo')],
        ['cor', t('Cor')],
        ['imagem', t('Imagem')],
        ['video', t('Vídeo')],
        ['desfoque', t('Desfocado')],
      ]
  const fonteFundo = ch.fonteFundo ? ed.fontes[ch.fonteFundo] : null
  return (
    <Painel
      {...cab}
      topicos={alvoCamada ? null : { chave: 'fundo', itens: TOPICOS_FUNDO.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Fundo') }}
      rodape={
        <Botao variante={ch.ativa ? 'secundario' : 'primario'} tamanho="p" icone={ch.ativa ? 'fechar' : 'magica'} className="self-start" onClick={() => m({ ativa: !ch.ativa })} data-chave-ativa={ch.ativa ? 'sim' : 'nao'}>
          {ch.ativa ? t('Desligar o chroma key') : t('Ligar o chroma key')}
        </Botao>
      }
    >
      <AlvoVideo ed={ed} tipo={alvoCamada ? 'camada' : 'clipe'} />
      {topico === 'chave' || alvoCamada ? (
        <>
          <p className="text-xs text-fraca">{t('Some a cor escolhida (fundo verde ou azul, parede lisa). É feito no seu aparelho, quadro a quadro, igual na prévia e no arquivo.')}</p>
          <div className="flex flex-wrap items-end gap-2">
            {CORES_CHAVE.map(([cor, rot]) => (
              <button key={cor} type="button" onClick={() => m({ cor, ativa: true })} aria-pressed={ch.cor === cor} className={`flex h-9 items-center gap-1.5 rounded-lg border px-2 text-xs font-semibold ${ch.cor === cor ? 'border-acento text-tinta' : 'border-borda text-suave hover:text-tinta'}`} data-cor-chave={rot}>
                <span className="size-4 rounded-full ring-1 ring-black/20" style={{ background: cor }} />
                {t(rot)}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <SeletorCor valor={ch.cor} aoMudar={(v) => m({ cor: v })} rotulo={t('Cor que some')} />
            </div>
            {contaGotas ? (
              <Botao variante="secundario" tamanho="p" icone="contaGotas" onClick={pegarCor} title={t('Clique e depois clique na cor do fundo, no vídeo')}>
                {t('Pegar')}
              </Botao>
            ) : null}
          </div>
          <Bloqueavel ativo={ch.ativa}>
            <Deslizante rotulo={t('Tolerância')} valor={Math.round(ch.tolerancia * 100)} aoMudar={(v) => m({ tolerancia: v / 100 })} min={1} max={80} formatar={pct} padrao={30} dica={t('Aumente se sobrar fundo; diminua se sumir parte da pessoa.')} />
            <Deslizante rotulo={t('Suavidade da borda')} valor={Math.round(ch.suavidade * 100)} aoMudar={(v) => m({ suavidade: v / 100 })} min={0} max={50} formatar={pct} padrao={10} />
            <Deslizante rotulo={t('Tirar o reflexo da cor')} valor={Math.round(ch.derramamento * 100)} aoMudar={(v) => m({ derramamento: v / 100 })} min={0} max={100} formatar={pct} padrao={50} dica={t('Tira o verde (ou azul) que vaza no cabelo e nas bordas.')} />
          </Bloqueavel>
        </>
      ) : (
        <>
          <Escolhas rotulo={t('No lugar do fundo')} atributo="data-fundo-novo" valor={ch.fundo} aoMudar={(v) => m({ fundo: v, ativa: true })} colunas={3} opcoes={fundos} />
          <Bloqueavel ativo={ch.fundo === 'cor'}>
            <SeletorCor valor={ch.corFundo} aoMudar={(v) => m({ corFundo: v })} rotulo={t('Cor do fundo novo')} />
          </Bloqueavel>
          <Bloqueavel ativo={ch.fundo === 'imagem' || ch.fundo === 'video'}>
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-xs text-suave">{fonteFundo && (fonteFundo.tipo === (ch.fundo === 'video' ? 'video' : 'imagem')) ? fonteFundo.arquivo.name : t('Nenhum arquivo escolhido')}</span>
              <Botao variante="secundario" tamanho="p" icone="arquivoMais" onClick={() => ed.importar(`fundo:${ch.fundo}:${clipe.id}`)}>
                {t('Escolher')}
              </Botao>
            </div>
          </Bloqueavel>
          <Bloqueavel ativo={ch.fundo === 'desfoque'}>
            <Deslizante rotulo={t('Desfoque do fundo')} valor={Math.round(ch.desfoque * 100)} aoMudar={(v) => m({ desfoque: v / 100 })} min={5} max={100} formatar={pct} padrao={50} />
          </Bloqueavel>
          <p className="text-xs text-fraca">{t('“Desfocado” usa o próprio vídeo borrado atrás de quem ficou (efeito de câmera com fundo desfocado). Um vídeo de fundo toca em loop.')}</p>
        </>
      )}
    </Painel>
  )
}

