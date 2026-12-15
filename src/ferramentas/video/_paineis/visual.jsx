import { useEffect, useMemo, useRef } from 'react'
import { Icone } from '../../../componentes/Icone'
import { tempo } from '../../../componentes/editor/Comum'
import { Botao, Deslizante } from '../../../componentes/ui'
import { NEUTRO, ehNeutro, renderizarAjustes } from '../../../motores/imagem/ajustes'
import { Bloqueavel, Escolhas, Miniatura, PainelFiltros, ajustesDoFiltro } from '../../imagem/_editor/paineis'
import { Painel, useTopico } from '../../imagem/_editor/painel'
import { EFEITOS_VIDEO, GRUPOS_EFEITO, INTENSIDADE_PADRAO, MAX_EFEITOS_VIDEO, aplicarEfeitoVideo, efeitosDe } from '../_motor/efeitos'
import { DIRECOES, GRUPOS_TRANSICAO, PADRAO_TRANSICAO, TRANSICOES, desenharTransicao, quadrosDeExemplo, transicaoInfo } from '../_motor/transicoes'
import { duracaoClipe, duracaoTransicao } from '../_projeto'
import { AlvoVideo, Vazio, nomeDoItem, pct } from './comum'
import { t, tagIdioma } from '../../../i18n/index.js'

/** Em quem os filtros/efeitos valem: a camada selecionada (imagem, vídeo ou de ajuste) ou o clipe. */
function alvoVisual(ed) {
  const c = ed.camada
  if (c && (c.tipo === 'imagem' || c.tipo === 'video' || c.tipo === 'ajuste')) return { item: c, camada: true, mudar: (d) => ed.mudarCamada(c.id, d) }
  if (c) return { item: null, camada: true }
  if (ed.clipe) return { item: ed.clipe, camada: false, mudar: (d) => ed.mudarClipe(ed.clipe.id, d) }
  return { item: null }
}

/* ─── Filtros e ajustes: o MESMO painel do editor de imagem ────────────── */

export function PainelFiltrosVideo({ cab, ed, verAjustes, aoVerAjustes }) {
  const a = alvoVisual(ed)
  if (!a.item) return <Painel {...cab}>{a.camada ? <AlvoVideo ed={ed} tipo="camada" /> : null}<Vazio>{a.camada ? t('Filtros valem em vídeos, imagens e camadas de ajuste.') : t('Adicione um vídeo ou imagem.')}</Vazio></Painel>
  const fa = a.item
  const mudarAlvo = a.mudar
  const personalizadoSalvo = fa.personalizado ?? (!fa.filtro && fa.ajustes && !ehNeutro(fa.ajustes) ? fa.ajustes : null)
  return (
    <PainelFiltros
      cab={cab}
      reduzida={ed.mini?.cv ?? null}
      versao={ed.mini?.versao ?? 0}
      filtro={fa.filtro?.id === 'personalizado' || (!fa.filtro && fa.ajustes && !ehNeutro(fa.ajustes)) ? { id: 'personalizado', k: 1 } : fa.filtro}
      personalizado={personalizadoSalvo}
      aoEscolher={(id, k) => mudarAlvo({ ajustes: id === 'original' ? null : ajustesDoFiltro(id, k), filtro: id === 'original' ? null : { id, k } })}
      aoPersonalizar={() => {
        const f = fa.filtro
        if (f && f.id !== 'personalizado' && f.id !== 'original') {
          const aj = ajustesDoFiltro(f.id, f.k ?? 1)
          mudarAlvo({ ajustes: aj, filtro: { id: 'personalizado', k: 1 }, personalizado: aj, filtroBase: { id: f.id, k: f.k ?? 1 } })
        } else {
          mudarAlvo({ ajustes: personalizadoSalvo ?? null, filtro: personalizadoSalvo ? { id: 'personalizado', k: 1 } : null, personalizado: personalizadoSalvo, ...(personalizadoSalvo ? {} : { filtroBase: null }) })
        }
        aoVerAjustes(true)
      }}
      filtroBase={fa.filtroBase}
      aoRedefinir={() => {
        const b = fa.filtroBase
        const aj = b ? ajustesDoFiltro(b.id, b.k) : null
        mudarAlvo({ ajustes: aj, filtro: b ? { id: 'personalizado', k: 1 } : null, personalizado: b ? aj : null })
      }}
      verAjustes={verAjustes}
      aoVerAjustes={aoVerAjustes}
      ajustes={fa.ajustes ?? NEUTRO}
      alvo={a.camada ? { camada: { nome: nomeDoItem(fa, ed.fontes) } } : null}
      mudarAjustes={(aj) => mudarAlvo({ ajustes: ehNeutro(aj) ? null : aj, filtro: ehNeutro(aj) ? null : { id: 'personalizado', k: 1 }, personalizado: ehNeutro(aj) ? null : aj })}
    />
  )
}

/* ─── Efeitos de vídeo ──────────────────────────────────────────────────── */

const TOPICOS_EFEITOS = GRUPOS_EFEITO.map((g) => ({ id: g.id, rotulo: g.rotulo, icone: g.icone, titulo: g.titulo }))

export function PainelEfeitosVideo({ cab, ed }) {
  const [topico, setTopico] = useTopico('efeitos-video', TOPICOS_EFEITOS)
  const a = alvoVisual(ed)
  const fa = a.item
  const mini = useMemo(() => {
    const cv = ed.mini?.cv
    if (!cv) return null
    return fa?.ajustes && !ehNeutro(fa.ajustes) ? renderizarAjustes(cv, fa.ajustes) : cv
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ed.mini?.versao, fa?.ajustes])
  const doTopico = EFEITOS_VIDEO.filter((e) => e.grupo === topico)
  const miniaturas = useMemo(() => (mini ? Object.fromEntries(doTopico.map((e) => [e.id, aplicarEfeitoVideo(mini, { id: e.id, k: INTENSIDADE_PADRAO }, { t: 0.4, quadro: 12, estado: new Map(), chave: 'mini' })])) : {}), [mini, topico]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!fa) return <Painel {...cab}>{a.camada ? <AlvoVideo ed={ed} tipo="camada" /> : null}<Vazio>{a.camada ? t('Efeitos valem em vídeos, imagens e camadas de ajuste.') : t('Adicione um vídeo ou imagem.')}</Vazio></Painel>
  const lista = efeitosDe(fa)
  const cheio = lista.length >= MAX_EFEITOS_VIDEO
  const mudar = (efeitos) => a.mudar({ efeitos, efeito: null })
  const alternar = (id) => (lista.some((e) => e.id === id) ? mudar(lista.filter((e) => e.id !== id)) : cheio ? undefined : mudar([...lista, { id, k: INTENSIDADE_PADRAO }]))
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'efeitos-video', itens: TOPICOS_EFEITOS.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: x.titulo ? t(x.titulo) : undefined })), valor: topico, aoMudar: setTopico, rotulo: t('Efeitos') }}
      rodape={
        <Botao variante="secundario" tamanho="p" icone="fechar" className="self-start" onClick={() => mudar([])} disabled={!lista.length} data-sem-efeito="">
          {lista.length > 1 ? t('Tirar todos os efeitos') : t('Tirar o efeito')}
        </Botao>
      }
    >
      <AlvoVideo ed={ed} tipo={a.camada ? 'camada' : 'clipe'} />
      {lista.length ? (
        <div className="flex shrink-0 flex-col gap-2 rounded-lg border border-borda bg-superficie-2 p-2.5" data-efeitos-ligados={lista.length}>
          <span className="text-xs font-semibold tracking-wide text-fraca uppercase">
            {t('Ligados ({n}/{max})', { n: lista.length, max: MAX_EFEITOS_VIDEO })}
          </span>
          {lista.map((e, i) => {
            const info = EFEITOS_VIDEO.find((x) => x.id === e.id)
            return (
              <div key={e.id} className="flex items-end gap-1.5" data-efeito-ligado={e.id}>
                <Deslizante className="min-w-0 flex-1" rotulo={info ? t(info.nome) : e.id} valor={Math.round((e.k ?? INTENSIDADE_PADRAO) * 100)} aoMudar={(v) => mudar(lista.map((x, j) => (j === i ? { ...x, k: v / 100 } : x)))} min={5} max={100} padrao={Math.round(INTENSIDADE_PADRAO * 100)} formatar={pct} />
                <button type="button" onClick={() => mudar(lista.filter((_, j) => j !== i))} className="mb-0.5 grid size-7 shrink-0 place-items-center rounded-md text-suave hover:bg-superficie-3 hover:text-tinta" aria-label={t('Tirar {nome}', { nome: info ? t(info.nome) : '' })} title={t('Tirar este efeito')}>
                  <Icone nome="fechar" tamanho={14} />
                </button>
              </div>
            )
          })}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {doTopico.map((e) => {
          const sel = lista.some((x) => x.id === e.id)
          const travado = !sel && cheio
          return (
            <button
              key={e.id}
              type="button"
              aria-pressed={sel}
              disabled={travado}
              data-efeito={e.id}
              onClick={() => alternar(e.id)}
              title={sel ? t('Clique de novo para tirar') : travado ? t('No máximo {max} efeitos juntos', { max: MAX_EFEITOS_VIDEO }) : t(e.nome)}
              className={`group flex flex-col gap-1.5 rounded-lg border p-1.5 text-left transition-colors disabled:opacity-40 ${sel ? 'border-acento bg-acento/10' : 'border-borda hover:border-borda-forte'}`}
            >
              <span className="xadrez relative block aspect-[4/3] w-full overflow-hidden rounded-md bg-superficie-2">
                <Miniatura fonte={miniaturas[e.id]} className="size-full object-cover" />
                {sel ? (
                  <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-acento text-white shadow">
                    <Icone nome="check" tamanho={12} />
                  </span>
                ) : null}
                {e.anima ? <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[0.5625rem] font-bold text-white">{t('MOVE')}</span> : null}
              </span>
              <span className={`px-0.5 text-xs font-semibold ${sel ? 'text-tinta' : 'text-suave group-hover:text-tinta'}`}>{t(e.nome)}</span>
            </button>
          )
        })}
      </div>
      <p className="text-xs text-fraca">{t('Combine até {max} efeitos (valem na ordem em que foram ligados). “Move” muda a cada quadro: aperte play para ver. Para só um trecho do vídeo, use uma camada de ajuste (Elementos).', { max: MAX_EFEITOS_VIDEO })}</p>
    </Painel>
  )
}

/* ─── Transições ────────────────────────────────────────────────────────── */

const TOPICOS_TRANSICAO = GRUPOS_TRANSICAO.map((g) => ({ id: g.id, rotulo: g.rotulo, icone: g.icone }))
const MW = 112
const MH = 63

/** Miniaturas animadas: um laço só para todas (a transição indo e voltando). */
function useAnimacaoTransicoes(lista, telas, intensidade, direcao) {
  useEffect(() => {
    const [A, B] = quadrosDeExemplo(MW * 2, MH * 2)
    let pedido = 0
    let vivo = true
    const t0 = performance.now()
    const passo = (agora) => {
      if (!vivo) return
      const ciclo = ((agora - t0) / 1600) % 1.5
      const q = Math.min(1, Math.max(0, (ciclo - 0.2) / 1))
      for (const id of lista) {
        const cv = telas.current.get(id)
        if (!cv) continue
        const ctx = cv.getContext('2d')
        ctx.save()
        ctx.clearRect(0, 0, cv.width, cv.height)
        desenharTransicao(ctx, A, B, q, { tipo: id, intensidade, direcao }, cv.width, cv.height)
        ctx.restore()
      }
      pedido = setTimeout(() => requestAnimationFrame(passo), 50)
    }
    requestAnimationFrame(passo)
    return () => {
      vivo = false
      clearTimeout(pedido)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista.join(), intensidade, direcao])
}

export function PainelTransicoes({ cab, ed }) {
  const { p, juncao } = ed
  const atual = juncao >= 0 ? p.clipes[juncao]?.transicao ?? null : null
  const [topico, setTopico] = useTopico('transicoes', TOPICOS_TRANSICAO)
  const doGrupo = TRANSICOES.filter((x) => x.grupo === topico)
  const telas = useRef(new Map())
  useAnimacaoTransicoes(
    doGrupo.map((x) => x.id),
    telas,
    atual?.intensidade ?? 1,
    atual?.direcao ?? 'esquerda',
  )
  if (p.clipes.length < 2 || juncao < 0) {
    return (
      <Painel {...cab}>
        <Vazio>{t('Transições ficam entre dois clipes da trilha principal. Adicione outro vídeo ou imagem e clique no losango entre eles na linha do tempo.')}</Vazio>
        <p className="text-xs text-fraca">{t('Para o vídeo aparecer ou sumir no preto, use o fade do clipe em Cortar.')}</p>
      </Painel>
    )
  }
  const c = p.clipes[juncao]
  const prox = p.clipes[juncao + 1]
  const max = Math.max(0.1, Math.floor((Math.min(duracaoClipe(c), duracaoClipe(prox)) / 2) * 10) / 10)
  const d = duracaoTransicao(p, juncao)
  const m = (dd) => ed.mudarClipe(c.id, { transicao: dd ? { ...PADRAO_TRANSICAO, ...atual, ...dd, dur: Math.min(dd.dur ?? atual?.dur ?? PADRAO_TRANSICAO.dur, max) } : null })
  const info = atual ? transicaoInfo(atual.tipo) : null
  return (
    <Painel
      {...cab}
      titulo={t('Transição: clipe {a} → {b}', { a: juncao + 1, b: juncao + 2 })}
      topicos={{ chave: 'transicoes', itens: TOPICOS_TRANSICAO.map((x) => ({ ...x, rotulo: t(x.rotulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Transições') }}
      rodape={
        <div className="flex flex-wrap gap-2">
          <Botao variante="secundario" tamanho="p" icone="transicao" disabled={!atual} onClick={() => ed.mudar((x) => ({ clipes: x.clipes.map((y, j) => (j < x.clipes.length - 1 ? { ...y, transicao: { ...atual } } : y)) }))} data-transicao-todas="">
            {t('Em todas as junções')}
          </Botao>
          <Botao variante="secundario" tamanho="p" icone="fechar" disabled={!atual} onClick={() => m(null)} data-sem-transicao="">
            {t('Tirar (corte seco)')}
          </Botao>
        </div>
      }
    >
      <div className="flex flex-col gap-3 rounded-lg border border-borda bg-superficie-2 p-2.5">
        <p className="text-xs font-semibold text-tinta">{info ? `${t(info.rotulo)} · ${tempo(d)}` : t('Corte seco (sem transição)')}</p>
        <Bloqueavel ativo={Boolean(atual)}>
          <Deslizante rotulo={t('Duração')} valor={Math.min(atual?.dur ?? PADRAO_TRANSICAO.dur, max)} aoMudar={(v) => m({ dur: v })} min={0.1} max={max} passo={0.1} formatar={(v) => `${v.toLocaleString(tagIdioma())} s`} padrao={Math.min(0.8, max)} dica={atual && d < (atual.dur ?? 0) - 0.01 ? t('No máximo {max} s (metade do clipe mais curto).', { max: max.toLocaleString(tagIdioma()) }) : undefined} />
          <Deslizante rotulo={t('Intensidade')} valor={Math.round((atual?.intensidade ?? 1) * 100)} aoMudar={(v) => m({ intensidade: v / 100 })} min={20} max={150} formatar={pct} padrao={100} />
        </Bloqueavel>
        <Bloqueavel ativo={Boolean(info?.direcional)}>
          <Escolhas rotulo={t('Direção')} atributo="data-direcao" valor={atual?.direcao ?? 'esquerda'} aoMudar={(v) => m({ direcao: v })} colunas={2} opcoes={DIRECOES.map(([v, rot, ...resto]) => [v, t(rot), ...resto])} />
        </Bloqueavel>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {doGrupo.map((tr) => {
          const sel = atual?.tipo === tr.id
          return (
            <button key={tr.id} type="button" aria-pressed={sel} title={tr.dica ? t(tr.dica) : undefined} onClick={() => m({ tipo: tr.id })} data-tipo-transicao={tr.id} className={`group flex flex-col gap-1.5 rounded-lg border p-1.5 text-left transition-colors ${sel ? 'border-acento bg-acento/10' : 'border-borda hover:border-borda-forte'}`}>
              <canvas
                width={MW * 2}
                height={MH * 2}
                ref={(el) => {
                  if (el) telas.current.set(tr.id, el)
                  else telas.current.delete(tr.id)
                }}
                className="aspect-video w-full rounded-md bg-black"
              />
              <span className={`truncate px-0.5 text-xs font-semibold ${sel ? 'text-tinta' : 'text-suave group-hover:text-tinta'}`}>{t(tr.rotulo)}</span>
            </button>
          )
        })}
      </div>
      <p className="text-xs text-fraca">{t('Durante a transição os dois clipes se sobrepõem, então o vídeo fica um pouco mais curto. Para aparecer ou sumir no preto, use os fades do clipe em Cortar.')}</p>
    </Painel>
  )
}
