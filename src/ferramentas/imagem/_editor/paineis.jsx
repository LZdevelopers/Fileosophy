import { useEffect, useMemo, useRef, useState } from 'react'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { Icone } from '../../../componentes/Icone'
import { AreaTexto, Aviso, Botao, Caixa, Deslizante, Progresso, Seletor } from '../../../componentes/ui'
import { FILTROS, GRUPOS_FILTRO, NEUTRO, ehNeutro, misturarFiltro, renderizarAjustes } from '../../../motores/imagem/ajustes'
import { MODELOS, modeloNoCache, tempoEstimado } from '../../../motores/imagem/ia'
import { formatarBytes } from '../../../nucleo/arquivos'
import { FONTES, MISTURAS, PADRAO_CAMADA_IMAGEM, PADRAO_SOMBRA } from './documento'
import { ehLinha, estiloDa } from './formas'
import { OPCOES_DO_PINCEL, PINCEIS, infoDo } from './pinceis'
import { PADRAO_TEXTO } from '../../video/_projeto'
import { AcaoRapida, Painel, useTopico } from './painel'
import { EFEITOS, INTENSIDADE_PADRAO, MAX_EFEITOS, aplicarEfeito } from '../../../motores/imagem/efeitos'
import { ESTILOS_CENSURA, FORMAS_CENSURA } from './censura'

/* ─── Peças ────────────────────────────────────────────────────────────── */

export function Grupo({ titulo, children, direita }) {
  return (
    <div className="flex flex-col gap-3">
      {titulo ? (
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-fraca uppercase">{titulo}</h3>
          {direita}
        </div>
      ) : null}
      {children}
    </div>
  )
}

/**
 * Opções que dependem de algo ligado: ficam sempre na tela (nada pula de lugar
 * ao ligar), apagadas e travadas enquanto `ativo` é falso.
 */
export function Bloqueavel({ ativo, children, className = 'flex flex-col gap-3' }) {
  return (
    <div inert={!ativo} aria-disabled={!ativo || undefined} className={`${className} transition-opacity ${ativo ? '' : 'pointer-events-none opacity-40 select-none'}`} data-bloqueado={ativo ? undefined : ''}>
      {children}
    </div>
  )
}

/** Botões de escolha em grade (um ativo). */
/** `empilhado`: ícone em cima do rótulo (para rótulos que não cabem ao lado do ícone). */
export function Escolhas({ valor, aoMudar, opcoes, colunas = 2, rotulo, atributo, empilhado = false }) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }} role="radiogroup" aria-label={rotulo}>
      {opcoes.map(([v, rot, icone]) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={valor === v}
          {...(atributo ? { [atributo]: v ?? 'nenhum' } : {})}
          onClick={() => aoMudar(v)}
          className={`flex min-w-0 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors ${empilhado ? 'flex-col gap-1 py-2' : 'h-9 gap-1.5'} ${valor === v ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}
        >
          {icone ? <Icone nome={icone} tamanho={empilhado ? 16 : 14} className="shrink-0" /> : null}
          <span className="truncate">{rot}</span>
        </button>
      ))}
    </div>
  )
}

function Alternar({ ativo, aoMudar, rotulo, children }) {
  return (
    <button type="button" aria-pressed={ativo} aria-label={rotulo} title={rotulo} onClick={() => aoMudar(!ativo)} className={`grid h-9 min-w-9 place-items-center rounded-lg border px-2 text-sm transition-colors ${ativo ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}>
      {children}
    </button>
  )
}

/** Mostra um OffscreenCanvas num canvas da página. */
export function Miniatura({ fonte, className }) {
  const c = useRef(null)
  useEffect(() => {
    const el = c.current
    if (!el || !fonte) return
    el.width = fonte.width
    el.height = fonte.height
    el.getContext('2d').drawImage(fonte, 0, 0)
  }, [fonte])
  return <canvas ref={c} className={className} />
}

/* ─── Filtros (com a prévia de cada um na própria foto) ────────────────── */

const TOPICOS_FILTROS = [
  { id: 'prontos', rotulo: 'Prontos', icone: 'paleta', titulo: 'Filtros prontos' },
  { id: 'personalizado', rotulo: 'Personalizado', icone: 'ajustar', titulo: 'Luz, cor, tons e detalhe à mão' },
]
const SECOES_AJUSTES = [
  { id: 'luz', rotulo: 'Luz', icone: 'brilho' },
  { id: 'cor', rotulo: 'Cor', icone: 'paleta' },
  { id: 'tons', rotulo: 'Tons', icone: 'paleta' },
  { id: 'detalhe', rotulo: 'Detalhe', icone: 'brilhoUm' },
]
const GRUPOS_TOPICO = GRUPOS_FILTRO.map((g) => ({ id: g.id, rotulo: g.nome }))

/** Uma imagem pequena (para as miniaturas de filtros e efeitos). */
function useMini(reduzida, versao, lado) {
  return useMemo(() => {
    if (!reduzida) return null
    const k = Math.min(1, lado / Math.max(reduzida.width, reduzida.height))
    const c = new OffscreenCanvas(Math.max(1, Math.round(reduzida.width * k)), Math.max(1, Math.round(reduzida.height * k)))
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(reduzida, 0, 0, c.width, c.height)
    return c
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduzida, versao, lado])
}

/**
 * Em quem o filtro/efeito vale: a foto (base) ou a camada de imagem selecionada.
 * `alvo`: { camada?: { nome }, aoUsarFoto? }
 */
export function AlvoDoAjuste({ alvo }) {
  if (!alvo?.camada) return null
  return (
    <div className="flex items-center gap-2 rounded-lg border border-acento/40 bg-acento/10 p-2 text-xs text-tinta" data-alvo-ajuste="camada">
      <Icone nome="camadas" tamanho={14} className="shrink-0 text-acento" />
      <span className="min-w-0 flex-1 truncate">
        Aplicando na camada <strong>{alvo.camada.nome}</strong>
      </span>
      {alvo.aoUsarFoto ? (
        <button type="button" onClick={alvo.aoUsarFoto} className="shrink-0 rounded-md px-1.5 py-0.5 font-semibold text-acento hover:bg-acento/15" data-alvo-foto="">
          Usar na foto
        </button>
      ) : null}
    </div>
  )
}

/**
 * Filtros: "Prontos" (por grupo, com a prévia de cada um na foto) e
 * "Personalizado" (os ajustes à mão, guardados à parte: trocar de filtro não os perde).
 */
export function PainelFiltros({ cab, reduzida, versao, filtro, personalizado, aoEscolher, aoPersonalizar, verAjustes, aoVerAjustes, ajustes, mudarAjustes, filtroBase, aoRedefinir, alvo }) {
  const mini = useMini(reduzida, versao, 180)
  const [grupo, setGrupo] = useTopico('filtros-grupo', GRUPOS_TOPICO)
  const doGrupo = useMemo(() => FILTROS.filter((f) => f.grupo === grupo), [grupo])
  const miniaturas = useMemo(() => (mini ? Object.fromEntries(doGrupo.map((f) => [f.id, renderizarAjustes(mini, f.ajustes)])) : {}), [mini, doGrupo])
  const ativo = filtro?.id ?? null
  const intensidade = ativo === 'personalizado' ? 1 : (filtro?.k ?? 1)
  const selP = ativo === 'personalizado'
  const [secao, setSecao] = useTopico('filtros-ajustes', SECOES_AJUSTES)
  const topico = verAjustes ? 'personalizado' : 'prontos'
  const baseDoFiltro = filtroBase ? FILTROS.find((f) => f.id === filtroBase.id) : null
  const nomeAtivo = ativo && ativo !== 'personalizado' ? FILTROS.find((f) => f.id === ativo)?.nome : null
  return (
    <Painel
      {...cab}
      titulo={verAjustes ? 'Personalizado' : cab.titulo}
      topicos={{ chave: 'filtros', itens: TOPICOS_FILTROS, valor: topico, aoMudar: (t) => (t === 'personalizado' ? aoPersonalizar() : aoVerAjustes(false)), rotulo: 'Filtros' }}
      rodape={
        verAjustes ? (
          <Botao
            variante="secundario"
            tamanho="p"
            icone="redefinir"
            className="self-start"
            onClick={aoRedefinir}
            disabled={baseDoFiltro ? JSON.stringify(ajustes) === JSON.stringify(ajustesDoFiltro(baseDoFiltro.id, filtroBase.k)) : ehNeutro(ajustes)}
            title={baseDoFiltro ? `Volta aos valores do filtro ${baseDoFiltro.nome}` : 'Volta tudo para o zero'}
            data-zerar-ajustes=""
          >
            {baseDoFiltro ? `Redefinir (${baseDoFiltro.nome})` : 'Zerar ajustes'}
          </Botao>
        ) : (
          <Botao variante="secundario" tamanho="p" icone="fechar" className="self-start" onClick={() => aoEscolher('original', 1)} disabled={!ativo || ativo === 'original'} data-sem-filtro="">
            Tirar o filtro
          </Botao>
        )
      }
    >
      <AlvoDoAjuste alvo={alvo} />
      {verAjustes ? (
        <ConteudoAjustes a={ajustes} mudar={mudarAjustes} base={baseDoFiltro} secao={secao} aoSecao={setSecao} />
      ) : (
        <>
          <div className="-mx-1 flex shrink-0 flex-wrap gap-1.5 px-1" role="tablist" aria-label="Grupos de filtros">
            {GRUPOS_FILTRO.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={grupo === g.id}
                data-grupo-filtro={g.id}
                onClick={() => setGrupo(g.id)}
                className={`h-7 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors ${grupo === g.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}
              >
                {g.nome}
              </button>
            ))}
          </div>
          <Bloqueavel ativo={Boolean(ativo && ativo !== 'original' && !selP)}>
            <Deslizante
              rotulo={nomeAtivo ? `Intensidade · ${nomeAtivo}` : 'Intensidade'}
              valor={ativo && ativo !== 'original' && !selP ? Math.round(intensidade * 100) : 100}
              aoMudar={(v) => aoEscolher(ativo, v / 100)}
              min={0}
              max={100}
              padrao={100}
              formatar={(v) => `${v}%`}
            />
          </Bloqueavel>
          <div className="grid grid-cols-2 gap-2">
            {doGrupo.map((f) => {
              const sel = ativo === f.id || (!ativo && f.id === 'original')
              return (
                <button key={f.id} type="button" aria-pressed={sel} data-filtro={f.id} onClick={() => aoEscolher(f.id, f.id === 'original' ? 1 : selP ? 1 : intensidade)} className={`group flex flex-col gap-1.5 rounded-lg border p-1.5 text-left transition-colors ${sel ? 'border-acento bg-acento/10' : 'border-borda hover:border-borda-forte'}`}>
                  <span className="xadrez block aspect-[4/3] w-full overflow-hidden rounded-md">
                    <Miniatura fonte={miniaturas[f.id]} className="size-full object-cover" />
                  </span>
                  <span className={`px-0.5 text-xs font-semibold ${sel ? 'text-tinta' : 'text-suave group-hover:text-tinta'}`}>{f.nome}</span>
                </button>
              )
            })}
          </div>
          <p className="text-xs text-fraca">
            {personalizado ? 'Seus ajustes ficam guardados em Personalizado: pode testar os filtros e voltar neles quando quiser.' : 'Em Personalizado você mexe na luz, na cor, nos tons e no detalhe à mão (ou parte de um filtro pronto).'}
          </p>
        </>
      )}
    </Painel>
  )
}
export const ajustesDoFiltro = (id, k) => misturarFiltro((FILTROS.find((f) => f.id === id) ?? FILTROS[0]).ajustes, k)

/* ─── Ajustes (Personalizado) ──────────────────────────────────────────── */

const corDoMatiz = (h) => `hsl(${h} 85% 55%)`

function ConteudoAjustes({ a, mudar, base, secao, aoSecao }) {
  const aj = { ...NEUTRO, ...a }
  const m = (k) => (v) => mudar({ ...aj, [k]: v })
  const sinal = (v) => `${v > 0 ? '+' : ''}${v}`
  const cem = (v) => sinal(v - 100)
  const pct = (v) => `${v}%`
  const matiz = (v) => (
    <span className="inline-flex items-center gap-1.5">
      <span className="size-3 rounded-full ring-1 ring-black/20" style={{ background: corDoMatiz(v) }} />
      {v}°
    </span>
  )
  const D = (rotulo, k, extra) => <Deslizante key={k} rotulo={rotulo} valor={aj[k]} aoMudar={m(k)} padrao={NEUTRO[k]} {...extra} />
  return (
    <>
      <Escolhas rotulo="Parte dos ajustes" atributo="data-secao-ajustes" valor={secao} aoMudar={aoSecao} colunas={4} opcoes={SECOES_AJUSTES.map((s) => [s.id, s.rotulo])} />
      {base ? (
        <p className="rounded-lg border border-borda bg-superficie-2 p-2.5 text-xs text-suave">
          Personalizando o filtro <strong className="text-tinta">{base.nome}</strong>: os valores dele já estão aqui. Mexa à vontade; <em>Redefinir</em> volta ao filtro como era. Fica só neste projeto.
        </p>
      ) : null}
      {secao === 'luz' ? (
        <>
          {D('Exposição', 'exposicao', { min: -100, max: 100, formatar: sinal })}
          {D('Brilho', 'brilho', { min: 0, max: 200, formatar: cem })}
          {D('Contraste', 'contraste', { min: 0, max: 200, formatar: cem })}
          {D('Sombras', 'sombras', { min: -100, max: 100, formatar: sinal, dica: 'Clareia ou escurece só as partes escuras.' })}
          {D('Realces', 'realces', { min: -100, max: 100, formatar: sinal, dica: 'Recupera (−) ou clareia (+) as partes claras.' })}
          {D('Desbotar', 'desbotar', { formatar: pct, dica: 'Preto lavado, aspecto de filme.' })}
        </>
      ) : null}
      {secao === 'cor' ? (
        <>
          {D('Temperatura', 'temperatura', { min: -100, max: 100, formatar: sinal })}
          {D('Tonalidade', 'tonalidade', { min: -100, max: 100, formatar: sinal, dica: 'Verde (−) ou magenta (+).' })}
          {D('Saturação', 'saturacao', { min: 0, max: 200, formatar: cem })}
          {D('Vibração', 'vibracao', { min: -100, max: 100, formatar: sinal, dica: 'Aviva as cores apagadas sem exagerar as fortes.' })}
          {D('Matiz', 'matiz', { min: -180, max: 180, formatar: (v) => `${v}°` })}
          {D('Preto e branco', 'cinza', { formatar: pct })}
          {D('Sépia', 'sepia', { formatar: pct })}
          <Caixa rotulo="Inverter cores (negativo)" marcado={aj.inverter} aoMudar={m('inverter')} />
        </>
      ) : null}
      {secao === 'tons' ? (
        <>
          <p className="text-xs text-fraca">Uma cor nas sombras e outra nos realces, como nos filmes (ex.: sombras azuladas e realces alaranjados).</p>
          {D('Cor das sombras', 'sombrasMatiz', { min: 0, max: 360, formatar: matiz })}
          {D('Força nas sombras', 'sombrasForca', { formatar: pct })}
          {D('Cor dos realces', 'realcesMatiz', { min: 0, max: 360, formatar: matiz })}
          {D('Força nos realces', 'realcesForca', { formatar: pct })}
        </>
      ) : null}
      {secao === 'detalhe' ? (
        <>
          {D('Nitidez', 'nitidez', { formatar: pct })}
          {D('Clareza', 'clareza', { min: -100, max: 100, formatar: sinal, dica: 'Contraste nos detalhes (−: pele e contornos mais suaves).' })}
          {D('Desfoque', 'desfoque', { min: 0, max: 20, passo: 0.5, formatar: (v) => (v ? v.toLocaleString('pt-BR') : '0') })}
          {D('Vinheta', 'vinheta', { formatar: pct })}
        </>
      ) : null}
      <p className="text-xs text-fraca">Clique duas vezes num controle para voltar ao zero.</p>
    </>
  )
}

/* ─── Efeitos ──────────────────────────────────────────────────────────── */

const TOPICOS_EFEITOS = [
  { id: 'artistico', rotulo: 'Artísticos', icone: 'pincel', titulo: 'Lápis, meio-tom, pixel art, pôster, relevo, óleo' },
  { id: 'retro', rotulo: 'Retrô', icone: 'filme', titulo: 'Grão de filme, VHS, glitch, aberração cromática' },
  { id: 'luz', rotulo: 'Luz e cor', icone: 'brilho', titulo: 'Brilho suave, duotone, neon, vazamento de luz' },
  { id: 'lente', rotulo: 'Lente', icone: 'abertura', titulo: 'Desfoque de movimento, miniatura' },
]

/**
 * Efeitos: vários ao mesmo tempo (aplicados na ordem em que foram ligados),
 * cada um com a sua intensidade; a prévia de cada um na própria foto.
 */
export function PainelEfeitos({ cab, reduzida, versao, ajustes, efeitos, aoMudar, alvo }) {
  const [topico, setTopico] = useTopico('efeitos', TOPICOS_EFEITOS)
  const mini0 = useMini(reduzida, versao, 200)
  const mini = useMemo(() => (mini0 ? renderizarAjustes(mini0, ajustes ?? NEUTRO) : null), [mini0, ajustes])
  const doTopico = EFEITOS.filter((e) => e.grupo === topico)
  const miniaturas = useMemo(() => (mini ? Object.fromEntries(doTopico.map((e) => [e.id, aplicarEfeito(mini, { id: e.id, k: INTENSIDADE_PADRAO })])) : {}), [mini, topico]) // eslint-disable-line react-hooks/exhaustive-deps
  const lista = efeitos ?? []
  const cheio = lista.length >= MAX_EFEITOS
  const alternar = (id) => (lista.some((e) => e.id === id) ? aoMudar(lista.filter((e) => e.id !== id)) : cheio ? undefined : aoMudar([...lista, { id, k: INTENSIDADE_PADRAO }]))
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'efeitos', itens: TOPICOS_EFEITOS, valor: topico, aoMudar: setTopico, rotulo: 'Efeitos' }}
      rodape={
        <Botao variante="secundario" tamanho="p" icone="fechar" className="self-start" onClick={() => aoMudar([])} disabled={!lista.length} data-sem-efeito="">
          {lista.length > 1 ? 'Tirar todos os efeitos' : 'Tirar o efeito'}
        </Botao>
      }
    >
      <AlvoDoAjuste alvo={alvo} />
      {lista.length ? (
        <div className="flex shrink-0 flex-col gap-2 rounded-lg border border-borda bg-superficie-2 p-2.5" data-efeitos-ligados={lista.length}>
          <span className="text-xs font-semibold tracking-wide text-fraca uppercase">Ligados ({lista.length}/{MAX_EFEITOS})</span>
          {lista.map((e, i) => {
            const info = EFEITOS.find((x) => x.id === e.id)
            return (
              <div key={e.id} className="flex items-end gap-1.5" data-efeito-ligado={e.id}>
                <Deslizante
                  className="min-w-0 flex-1"
                  rotulo={info?.nome ?? e.id}
                  valor={Math.round((e.k ?? INTENSIDADE_PADRAO) * 100)}
                  aoMudar={(v) => aoMudar(lista.map((x, j) => (j === i ? { ...x, k: v / 100 } : x)))}
                  min={5}
                  max={100}
                  padrao={Math.round(INTENSIDADE_PADRAO * 100)}
                  formatar={(v) => `${v}%`}
                />
                <button type="button" onClick={() => aoMudar(lista.filter((_, j) => j !== i))} className="mb-0.5 grid size-7 shrink-0 place-items-center rounded-md text-suave hover:bg-superficie-3 hover:text-tinta" aria-label={`Tirar ${info?.nome ?? ''}`} title="Tirar este efeito">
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
              title={sel ? 'Clique de novo para tirar' : travado ? `No máximo ${MAX_EFEITOS} efeitos juntos` : e.nome}
              className={`group flex flex-col gap-1.5 rounded-lg border p-1.5 text-left transition-colors disabled:opacity-40 ${sel ? 'border-acento bg-acento/10' : 'border-borda hover:border-borda-forte'}`}
            >
              <span className="xadrez relative block aspect-[4/3] w-full overflow-hidden rounded-md">
                <Miniatura fonte={miniaturas[e.id]} className="size-full object-cover" />
                {sel ? (
                  <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-acento text-white shadow">
                    <Icone nome="check" tamanho={12} />
                  </span>
                ) : null}
              </span>
              <span className={`px-0.5 text-xs font-semibold ${sel ? 'text-tinta' : 'text-suave group-hover:text-tinta'}`}>{e.nome}</span>
            </button>
          )
        })}
      </div>
      <p className="text-xs text-fraca">Combine até {MAX_EFEITOS} efeitos (valem na ordem em que foram ligados), por cima do filtro. Vale na tela e no arquivo baixado; Ctrl+Z desfaz.</p>
    </Painel>
  )
}

/* ─── Censurar ─────────────────────────────────────────────────────────── */

/** Estilo de uma censura (pixelado, desfoque, tarja, vidro), intensidade, cor e forma. */
export function ControlesCensura({ c, mudar, comForma = true }) {
  return (
    <>
      <Escolhas rotulo="Estilo da censura" atributo="data-estilo-censura" valor={c.estilo} aoMudar={(v) => mudar({ estilo: v })} opcoes={ESTILOS_CENSURA} />
      <Bloqueavel ativo={c.estilo !== 'tarja'}>
        <Deslizante rotulo="Intensidade" valor={Math.round((c.intensidade ?? 0.5) * 100)} aoMudar={(v) => mudar({ intensidade: v / 100 })} min={5} max={100} formatar={(v) => `${v}%`} dica="Mais intensidade: blocos maiores ou mais desfoque (menos dá para reconhecer)." />
      </Bloqueavel>
      <Bloqueavel ativo={c.estilo === 'tarja'}>
        <SeletorCor valor={c.cor ?? '#000000'} aoMudar={(v) => mudar({ cor: v })} rotulo="Cor da tarja" />
      </Bloqueavel>
      {comForma ? <Escolhas rotulo="Forma" atributo="data-forma-censura" valor={c.forma} aoMudar={(v) => mudar({ forma: v })} colunas={3} opcoes={FORMAS_CENSURA} /> : null}
    </>
  )
}

const TOPICOS_CENSURA = [
  { id: 'caixa', rotulo: 'Caixa', icone: 'retangulo', titulo: 'Arraste na imagem para cobrir uma área' },
  { id: 'pincel', rotulo: 'Pincel', icone: 'pincel', titulo: 'Pinte o que quer esconder' },
]

/** O tópico "Censurar" do Desenhar: caixa (arrastar) ou pincel, e como esconder. */
function SecaoCensura({ estilo, mudarEstilo, pincel, mudarPincel, selecionada, aoMudarModo }) {
  const [topico, setTopico] = useTopico('censurar', TOPICOS_CENSURA)
  const caixaSel = selecionada && selecionada.forma !== 'pincel'
  return (
    <>
      <Escolhas
        rotulo="Como censurar"
        atributo="data-modo-censura"
        valor={topico}
        aoMudar={(t) => {
          if (t !== topico) aoMudarModo?.()
          setTopico(t)
        }}
        opcoes={TOPICOS_CENSURA.map((t) => [t.id, t.rotulo, t.icone])}
      />
      <p className="-mb-1 text-xs text-fraca">
        {topico === 'caixa'
          ? caixaSel
            ? 'Mudando a censura selecionada (e as próximas). Arraste para mover; as alças mudam o tamanho e giram.'
            : 'Arraste na imagem para cobrir a área (um rosto, uma placa, um nome). Depois dá para mover, redimensionar e girar.'
          : 'Pinte por cima do que quer esconder. A borracha tira a censura onde passar.'}
      </p>
      {topico === 'pincel' ? (
        <>
          <Escolhas
            rotulo="Pintar ou apagar"
            atributo="data-modo-censura-pincel"
            valor={pincel.apagar ? 'apagar' : 'pintar'}
            aoMudar={(v) => mudarPincel({ apagar: v === 'apagar' })}
            opcoes={[
              ['pintar', 'Pintar', 'pincel'],
              ['apagar', 'Borracha', 'borracha'],
            ]}
          />
          <Deslizante rotulo="Tamanho do pincel" valor={pincel.tamanho} aoMudar={(v) => mudarPincel({ tamanho: v })} min={4} max={400} formatar={(v) => `${v} px`} />
        </>
      ) : null}
      <Grupo titulo="Como esconder">
        <ControlesCensura c={estilo} mudar={mudarEstilo} comForma={topico === 'caixa'} />
      </Grupo>
    </>
  )
}

/* ─── Remover fundo ────────────────────────────────────────────────────── */

/** Remover fundo automático (IA): mostra download, tempo e progresso. */
export function BotaoSegmentar({ tarefa, aoClicar, desativado, feito }) {
  const [noCache, setNoCache] = useState(true)
  useEffect(() => {
    modeloNoCache('fundo').then(setNoCache)
  }, [tarefa.fase])
  if (tarefa.fase === 'processando') return <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
  const segundos = tempoEstimado('fundo')
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-acento/40 bg-acento/8 p-3">
      <Botao tamanho="g" icone="magica" onClick={aoClicar} disabled={desativado || feito} data-ia="fundo">
        {feito ? 'Fundo removido' : 'Remover fundo'}
      </Botao>
      <p className="text-xs text-fraca">
        {feito
          ? 'Ajuste o resultado em Retocar e Borda. Para desfazer, Ctrl+Z.'
          : `Reconhece sozinho a pessoa ou o objeto principal da foto e tira o resto. ${segundos <= 3 ? 'Leva poucos segundos.' : `Leva uns ${segundos} s neste aparelho.`} ${
              noCache ? 'Processado no seu aparelho.' : `Na primeira vez, baixa o modelo (${formatarBytes(MODELOS.fundo.tamanho)}), que fica guardado no navegador.`
            }`}
      </p>
      {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}
    </div>
  )
}

/** Chroma key (como no CapCut): a cor a tirar (com conta-gotas na imagem), intensidade e suavidade. */
function ControlesChave({ cor, aoCor, tolerancia, aoTolerancia, suavidade, aoSuavidade, aoContaGotas, contaGotasAtivo }) {
  return (
    <>
      <SeletorCor valor={cor} aoMudar={aoCor} rotulo="Cor a remover" />
      <Botao variante={contaGotasAtivo ? 'primario' : 'secundario'} tamanho="p" icone="contaGotas" className="self-start" onClick={aoContaGotas} aria-pressed={contaGotasAtivo} title="Depois clique na imagem, na cor que quer tirar" data-conta-gotas-botao="">
        {contaGotasAtivo ? 'Clique na imagem…' : 'Pegar a cor na imagem'}
      </Botao>
      <Deslizante rotulo="Intensidade" valor={Math.round(tolerancia * 200)} aoMudar={(v) => aoTolerancia(v / 200)} min={1} max={100} formatar={(v) => `${v}%`} dica="Quanto a cor pode variar e ainda sair. Aumente se sobrar fundo; diminua se sumir parte do que fica." />
      <Deslizante rotulo="Suavidade da borda" valor={Math.round(suavidade * 400)} aoMudar={(v) => aoSuavidade(v / 400)} min={0} max={100} formatar={(v) => `${v}%`} />
    </>
  )
}

const TOPICOS_FUNDO = [
  { id: 'remover', rotulo: 'Remover', icone: 'magica', titulo: 'Remover o fundo com a IA' },
  { id: 'retocar', rotulo: 'Retocar', icone: 'pincel', titulo: 'Varinha e pincéis de máscara' },
  { id: 'cor', rotulo: 'Tirar cor', icone: 'contaGotas', titulo: 'Tirar uma cor (chroma key)' },
  { id: 'borda', rotulo: 'Borda', icone: 'circulo', titulo: 'Refinar a borda' },
  { id: 'novo', rotulo: 'Novo fundo', icone: 'imagem', titulo: 'O que entra no lugar do fundo' },
]

/**
 * Remover fundo: tudo vale na hora (aparece em todas as ferramentas e no
 * arquivo baixado) e cada mudança entra no Ctrl+Z — não há "Aplicar".
 */
const TOPICOS_DESFOCAR = [
  { id: 'desfocar', rotulo: 'Desfocar', icone: 'abertura', titulo: 'A IA acha a pessoa e desfoca o resto' },
  { id: 'retocar', rotulo: 'Retocar', icone: 'pincel', titulo: 'Acertar o que fica nítido e o que desfoca' },
  { id: 'borda', rotulo: 'Borda', icone: 'circulo', titulo: 'Refinar a borda entre o nítido e o desfocado' },
]

/**
 * Remover fundo e Desfocar fundo (`modo`): a mesma máscara e os mesmos retoques.
 * No Desfocar, o primeiro tópico (`principal`) é o botão da IA e o quanto desfocar.
 */
export function PainelFundo({ cab, modo = 'remover', principal, r, mudar, restaurar, desfazerTraco, tamanhoPadrao, tamanhoMax, carregandoImagem, segmentar, aoContaGotas, contaGotasAtivo, separar = null }) {
  const sinal = (v) => `${v > 0 ? '+' : ''}${v}`
  const tracos = r.tracos?.length ?? 0
  const entradaImagem = useRef(null)
  const desfocar = modo === 'desfocar'
  const itens = desfocar ? TOPICOS_DESFOCAR : TOPICOS_FUNDO
  const [topico, setTopico] = useTopico(desfocar ? 'desfocar' : 'fundo', itens)
  const DICAS = desfocar
    ? {
        varinha: r.varinhaAcao === 'recuperar' ? 'Clique numa área: ela e o que tiver a mesma cor ficam nítidos.' : 'Clique numa área: ela e o que tiver a mesma cor passam a desfocar.',
        apagar: 'Pinte o que deve ficar desfocado (o fundo que a IA deixou nítido).',
        recuperar: 'Pinte o que deve ficar nítido (a parte da pessoa ou do objeto que desfocou).',
      }
    : {
        varinha: r.varinhaAcao === 'recuperar' ? 'Clique numa área: adiciona à máscara tudo da mesma cor.' : 'Clique no fundo: subtrai da máscara tudo da mesma cor.',
        apagar: 'Pinte o que deve sair (oculta).',
        recuperar: 'Pinte o que deve voltar (revela). Enquanto o Revelar está ativo, o que foi removido aparece apagadinho para você ver onde pintar.',
      }
  const alterado = r.automatico || tracos > 0 || r.chaveAtiva
  // Saindo do Retocar, o pincel de máscara desliga (clicar na imagem não pinta sem querer).
  const trocar = (t) => {
    if (topico === 'retocar' && t !== 'retocar' && r.pincel) mudar({ pincel: null })
    setTopico(t)
  }
  return (
    <Painel
      {...cab}
      topicos={{ chave: desfocar ? 'desfocar' : 'fundo', itens, valor: topico, aoMudar: trocar, rotulo: cab?.titulo }}
      rodape={
        <>
          {desfocar ? null : separar}
          <Botao variante="secundario" tamanho="p" icone="redefinir" onClick={restaurar} disabled={!alterado} data-restaurar-fundo="" {...(desfocar ? { 'data-tirar-desfoque': '' } : {})}>
            {desfocar ? 'Tirar o desfoque' : 'Voltar à foto original'}
          </Botao>
          <p className="text-xs text-fraca">{desfocar ? 'A mesma máscara do Remover fundo: o que você acertar aqui vale lá (e vice-versa). Ctrl+Z desfaz.' : 'Tudo aqui já vale para a imagem e para o arquivo baixado. Não gostou? Ctrl+Z.'}</p>
        </>
      }
    >
      {topico === 'desfocar' ? principal : null}
      {topico === 'remover' ? (
        <>
          {segmentar}
          <p className="text-xs text-fraca">Sobrou ou faltou alguma parte? Use Retocar. Fundo de uma cor só (tela verde, branco)? Use Tirar cor.</p>
        </>
      ) : null}
      {topico === 'retocar' ? (
        <>
          <Escolhas
            rotulo="Ferramenta de máscara"
            atributo="data-retoque"
            valor={r.pincel}
            aoMudar={(v) => mudar({ pincel: v })}
            opcoes={[
              ['varinha', 'Varinha mágica', 'magica'],
              ['apagar', desfocar ? 'Desfocar (pincel)' : 'Ocultar (pincel)', desfocar ? 'gota' : 'borracha'],
              ['recuperar', desfocar ? 'Nítido (pincel)' : 'Revelar (pincel)', 'caneta'],
              [null, 'Nenhuma', 'fechar'],
            ]}
          />
          {r.pincel === 'varinha' ? (
            <>
              <Escolhas
                rotulo="Modo da varinha"
                atributo="data-varinha"
                valor={r.varinhaAcao}
                aoMudar={(v) => mudar({ varinhaAcao: v })}
                opcoes={
                  desfocar
                    ? [
                        ['apagar', 'Desfocar'],
                        ['recuperar', 'Deixar nítido'],
                      ]
                    : [
                        ['apagar', 'Subtrair'],
                        ['recuperar', 'Adicionar'],
                      ]
                }
              />
              <Deslizante rotulo="Tolerância" valor={r.tolerancia} aoMudar={(v) => mudar({ tolerancia: v })} min={1} max={100} dica="Quanto a cor pode variar da que você clicou." />
              <Caixa rotulo="Contíguo (só a área ligada ao clique)" marcado={r.contiguo} aoMudar={(v) => mudar({ contiguo: v })} />
            </>
          ) : (
            <Bloqueavel ativo={Boolean(r.pincel)}>
              <Deslizante rotulo="Tamanho do pincel" valor={r.tamanhoPincel ?? tamanhoPadrao} aoMudar={(v) => mudar({ tamanhoPincel: v })} min={2} max={tamanhoMax} formatar={(v) => `${v} px`} />
            </Bloqueavel>
          )}
          <p className="text-xs text-fraca">{r.pincel ? DICAS[r.pincel] : 'Escolha a varinha ou um pincel de máscara e clique ou pinte na imagem.'}</p>
          <div className="flex flex-wrap gap-1.5">
            <Botao variante="secundario" tamanho="p" icone="desfazer" onClick={desfazerTraco} disabled={!tracos} data-desfazer-traco="">
              Desfazer (Ctrl+Z)
            </Botao>
            <Botao variante="fantasma" tamanho="p" onClick={() => mudar({ tracos: [] })} disabled={!tracos}>
              {tracos ? `Limpar retoques (${tracos})` : 'Limpar retoques'}
            </Botao>
          </div>
        </>
      ) : null}
      {topico === 'cor' ? (
        <>
          <Caixa
            rotulo="Tirar uma cor da imagem inteira"
            marcado={Boolean(r.chaveAtiva)}
            aoMudar={(v) => {
              mudar({ chaveAtiva: v })
              if (v !== Boolean(contaGotasAtivo)) aoContaGotas?.() // ligar já pede a cor na imagem; desligar cancela
            }}
          />
          <p className="text-xs text-fraca">Para fundos de uma cor só (tela verde, fundo branco ou preto): some tudo dessa cor, na intensidade que você escolher.</p>
          <Bloqueavel ativo={Boolean(r.chaveAtiva)}>
            <ControlesChave
              cor={r.corChave}
              aoCor={(v) => mudar({ corChave: v })}
              tolerancia={r.toleranciaChave}
              aoTolerancia={(v) => mudar({ toleranciaChave: v })}
              suavidade={r.suavidadeChave}
              aoSuavidade={(v) => mudar({ suavidadeChave: v })}
              aoContaGotas={aoContaGotas}
              contaGotasAtivo={contaGotasAtivo}
            />
          </Bloqueavel>
        </>
      ) : null}
      {topico === 'borda' ? (
        <>
          <Deslizante rotulo="Difusão (feather)" valor={r.borda} aoMudar={(v) => mudar({ borda: v })} min={0} max={10} />
          <Bloqueavel ativo={Boolean(r.automatico)}>
            <Deslizante rotulo="Contrair / expandir" valor={r.contorno} aoMudar={(v) => mudar({ contorno: v })} min={-10} max={10} formatar={sinal} />
            <Deslizante rotulo="Limiar de opacidade" valor={r.limpar} aoMudar={(v) => mudar({ limpar: v })} formatar={(v) => `${v}%`} dica="Remove o halo semitransparente que sobra em volta do que ficou." />
          </Bloqueavel>
          {r.automatico ? null : <p className="-mt-1 text-xs text-fraca">{desfocar ? 'Contrair e limiar valem depois do Desfocar (IA).' : 'Contrair e limiar valem depois do Remover (IA).'}</p>}
        </>
      ) : null}
      {topico === 'novo' ? (
        <>
          <Escolhas
            rotulo="Plano de fundo"
            atributo="data-novo-fundo"
            valor={r.fundo}
            aoMudar={(v) => {
              mudar({ fundo: v })
              if (v === 'imagem' && !r.imagem) entradaImagem.current?.click()
            }}
            opcoes={[
              ['transparente', 'Transparente (alfa)'],
              ['cor', 'Cor sólida'],
              ['desfocado', 'Desfoque (bokeh)'],
              ['imagem', 'Imagem'],
            ]}
          />
          {r.fundo === 'cor' ? (
            <SeletorCor valor={r.cor} aoMudar={(v) => mudar({ cor: v })} rotulo="Cor do plano de fundo" />
          ) : r.fundo === 'desfocado' ? (
            <Deslizante rotulo="Raio do desfoque" valor={r.desfoque} aoMudar={(v) => mudar({ desfoque: v })} min={2} max={60} />
          ) : r.fundo === 'imagem' ? (
            <>
              <Botao variante="secundario" tamanho="p" icone="imagemMais" onClick={() => entradaImagem.current?.click()}>
                {r.imagem ? 'Trocar a imagem' : 'Escolher a imagem'}
              </Botao>
              {carregandoImagem ? <p className="text-xs text-fraca">Carregando a imagem…</p> : null}
              {r.imagem ? <Deslizante rotulo="Desfoque da imagem" valor={r.desfoqueImagem} aoMudar={(v) => mudar({ desfoqueImagem: v })} min={0} max={60} /> : <p className="text-xs text-fraca">Ela cobre o quadro todo, sem esticar.</p>}
            </>
          ) : (
            <p className="text-xs text-fraca">Para manter a transparência, baixe em PNG ou WebP.</p>
          )}
        </>
      ) : null}
      {/* Fora dos tópicos: o seletor da imagem do plano de fundo não pode sumir no meio da escolha */}
      <input
        ref={entradaImagem}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Imagem para o plano de fundo"
        data-imagem-fundo=""
        onChange={(e) => {
          const a = e.target.files?.[0]
          e.target.value = ''
          if (a) mudar({ imagem: a, fundo: 'imagem' })
        }}
      />
    </Painel>
  )
}

/* ─── Pincel ───────────────────────────────────────────────────────────── */

function GradeTipos({ itens, tipo, aoEscolher, rotulo, colunas = 2 }) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }} role="radiogroup" aria-label={rotulo}>
      {itens.map((x) => (
        <button
          key={x.id}
          type="button"
          role="radio"
          aria-checked={tipo === x.id}
          title={x.rotulo}
          data-pincel={x.id}
          onClick={() => aoEscolher(x.id)}
          className={`flex h-9 min-w-0 items-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors ${tipo === x.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}
        >
          <Icone nome={x.icone} tamanho={14} className="shrink-0" />
          <span className="truncate">{x.rotulo}</span>
        </button>
      ))}
    </div>
  )
}

export const TOPICOS_PINCEL = [
  { id: 'pincel', rotulo: 'Pincel', icone: 'pincel', titulo: 'Pincel ou borracha' },
  { id: 'traco', rotulo: 'Traço', icone: 'paleta', titulo: 'Cor, tamanho e opacidade' },
  { id: 'camada', rotulo: 'Camada', icone: 'camadas', titulo: 'Onde o desenho fica' },
  { id: 'censura', rotulo: 'Censurar', icone: 'censura', titulo: 'Pixelar, desfocar ou cobrir uma parte da imagem' },
]

export function PainelPincel({ cab, pincel, mudar, camada, aoNovaCamada, aoContaGotas, contaGotasAtivo, censura: censura0, semCensura = false }) {
  const censura = semCensura ? null : censura0
  const itensPincel = semCensura ? TOPICOS_PINCEL.filter((t) => t.id !== 'censura') : TOPICOS_PINCEL
  const usa = OPCOES_DO_PINCEL[pincel.tipo] ?? []
  const info = infoDo(pincel.tipo)
  const borracha = pincel.tipo === 'borracha'
  const [topico, setTopico] = useTopico('pincel', itensPincel)
  return (
    <Painel
      {...cab}
      topicos={{
        chave: 'pincel',
        itens: itensPincel,
        valor: topico,
        aoMudar: (t) => {
          if (t !== topico && (t === 'censura' || topico === 'censura')) censura?.aoMudarModo?.()
          setTopico(t)
        },
        rotulo: 'Desenhar',
      }}
      rodape={
        topico === 'censura' && censura?.selecionada ? (
          <Botao variante="perigo" tamanho="p" icone="apagar" onClick={censura.aoExcluir} data-excluir-censura="">
            Excluir esta censura
          </Botao>
        ) : null
      }
    >
      {topico === 'censura' && censura ? <SecaoCensura {...censura} /> : null}
      {topico === 'pincel' ? (
        <>
          <Escolhas
            rotulo="Pincel ou borracha"
            atributo="data-grupo-pincel"
            valor={borracha ? 'borracha' : 'pinceis'}
            colunas={2}
            aoMudar={(g) => mudar({ tipo: g === 'borracha' ? 'borracha' : (pincel.ultimoPincel ?? 'pincel') })}
            opcoes={[
              ['pinceis', 'Pincéis', 'pincel'],
              ['borracha', 'Borracha', 'borracha'],
            ]}
          />
          <Bloqueavel ativo={!borracha}>
            <GradeTipos itens={PINCEIS} tipo={borracha ? (pincel.ultimoPincel ?? 'pincel') : pincel.tipo} aoEscolher={(id) => mudar({ tipo: id, ultimoPincel: id })} rotulo="Pincel" />
          </Bloqueavel>
          {info ? <p className="-mt-2 text-xs text-fraca">{info.dica}</p> : null}
        </>
      ) : null}
      {topico === 'traco' ? (
        <>
          <Bloqueavel ativo={usa.includes('cor')}>
            <SeletorCor valor={pincel.cor} aoMudar={(v) => mudar({ cor: v })} rotulo="Cor" />
            <Botao variante={contaGotasAtivo ? 'primario' : 'secundario'} tamanho="p" icone="contaGotas" className="self-start" onClick={aoContaGotas} aria-pressed={contaGotasAtivo} title="Depois clique na imagem, na cor que quer usar" data-conta-gotas-pincel="">
              {contaGotasAtivo ? 'Clique na imagem…' : 'Pegar a cor da imagem'}
            </Botao>
          </Bloqueavel>
          <Bloqueavel ativo={usa.includes('tamanho')}>
            <Deslizante rotulo="Tamanho" valor={pincel.tamanho} aoMudar={(v) => mudar({ tamanho: v })} min={1} max={400} formatar={(v) => `${v} px`} />
          </Bloqueavel>
          <Bloqueavel ativo={usa.includes('opacidade')}>
            <Deslizante rotulo="Opacidade" valor={pincel.opacidade} aoMudar={(v) => mudar({ opacidade: v })} min={1} max={100} formatar={(v) => `${v}%`} />
          </Bloqueavel>
          <Bloqueavel ativo={usa.includes('dureza')}>
            <Deslizante rotulo="Dureza" valor={pincel.dureza} aoMudar={(v) => mudar({ dureza: v })} min={0} max={100} formatar={(v) => `${v}%`} dica="100% = borda dura; menos = borda macia." />
          </Bloqueavel>
          <Bloqueavel ativo={usa.includes('fluxo')}>
            <Deslizante rotulo="Fluxo" valor={pincel.fluxo} aoMudar={(v) => mudar({ fluxo: v })} min={5} max={100} formatar={(v) => `${v}%`} />
          </Bloqueavel>
        </>
      ) : null}
      {topico === 'camada' ? (
        <>
          <p className="text-sm text-suave">
            {camada ? (
              <>
                Desenhando em <strong className="text-tinta">{camada.rotulo || camada.nome}</strong>. A borracha apaga só o desenho, nunca a foto.
              </>
            ) : (
              'O primeiro traço cria uma camada de desenho, separada da foto.'
            )}
          </p>
          <Botao variante="secundario" tamanho="p" icone="camadas" className="self-start" onClick={aoNovaCamada}>
            Nova camada de desenho
          </Botao>
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Sombra de qualquer camada ────────────────────────────────────────── */

/** Liga e ajusta a sombra projetada de uma camada (null = sem sombra). */
export function ControlesSombra({ s, mudar }) {
  const v = { ...PADRAO_SOMBRA, ...s }
  const m = (d) => mudar({ ...v, ...d })
  const pct = (x) => `${x}%`
  return (
    <div className="flex flex-col gap-3" data-sombra-camada="">
      <Caixa rotulo="Sombra" marcado={Boolean(s)} aoMudar={(on) => mudar(on ? { ...PADRAO_SOMBRA } : null)} />
      <Bloqueavel ativo={Boolean(s)}>
        <SeletorCor valor={v.cor} aoMudar={(cor) => m({ cor })} rotulo="Cor da sombra" />
        <Deslizante rotulo="Opacidade da sombra" valor={Math.round(v.opacidade * 100)} aoMudar={(x) => m({ opacidade: x / 100 })} min={0} max={100} formatar={pct} />
        <Deslizante rotulo="Desfoque" valor={Math.round(v.desfoque * 1000) / 10} aoMudar={(x) => m({ desfoque: x / 100 })} min={0} max={15} passo={0.5} formatar={pct} />
        <Deslizante rotulo="Deslocar para o lado" valor={Math.round(v.x * 1000) / 10} aoMudar={(x) => m({ x: x / 100 })} min={-15} max={15} passo={0.5} formatar={pct} padrao={0} />
        <Deslizante rotulo="Deslocar para baixo" valor={Math.round(v.y * 1000) / 10} aoMudar={(x) => m({ y: x / 100 })} min={-15} max={15} passo={0.5} formatar={pct} padrao={2} />
      </Bloqueavel>
    </div>
  )
}

/* ─── Formas (cada forma é uma camada) ─────────────────────────────────── */

/** Estilo de uma forma: usado no painel Formas e nas opções da camada. */
export function ControlesForma({ e, mudar }) {
  const linha = ehLinha(e.forma)
  return (
    <>
      <Bloqueavel ativo={!linha}>
        <Escolhas
          rotulo="Estilo da forma"
          atributo="data-estilo-forma"
          valor={linha ? 'contorno' : e.estilo}
          aoMudar={(v) => mudar({ estilo: v })}
          colunas={3}
          opcoes={[
            ['preenchido', 'Preenchida'],
            ['contorno', 'Contorno'],
            ['ambos', 'Os dois'],
          ]}
        />
      </Bloqueavel>
      <SeletorCor valor={e.cor} aoMudar={(v) => mudar({ cor: v })} rotulo={!linha && e.estilo === 'ambos' ? 'Cor do contorno' : 'Cor'} />
      <Bloqueavel ativo={!linha && e.estilo === 'ambos'}>
        <SeletorCor valor={e.corPreenchimento} aoMudar={(v) => mudar({ corPreenchimento: v })} rotulo="Cor do preenchimento" />
      </Bloqueavel>
      <Bloqueavel ativo={linha || e.estilo !== 'preenchido'}>
        <Deslizante rotulo="Espessura" valor={Math.round(e.espessura)} aoMudar={(v) => mudar({ espessura: v })} min={1} max={120} formatar={(v) => `${v} px`} />
      </Bloqueavel>
      {e.forma === 'arredondado' ? <Deslizante rotulo="Arredondamento" valor={e.raio} aoMudar={(v) => mudar({ raio: v })} min={0} max={100} formatar={(v) => `${v}%`} /> : null}
      {e.forma === 'poligono' ? <Deslizante rotulo="Lados" valor={e.lados} aoMudar={(v) => mudar({ lados: v })} min={3} max={12} /> : null}
      {e.forma === 'estrela' ? <Deslizante rotulo="Pontas" valor={e.pontas} aoMudar={(v) => mudar({ pontas: v })} min={3} max={12} /> : null}
      <Bloqueavel ativo={linha || e.estilo !== 'preenchido'}>
        <Caixa rotulo="Tracejado" marcado={e.tracejado} aoMudar={(v) => mudar({ tracejado: v })} />
      </Bloqueavel>
      <Bloqueavel ativo={!linha && e.estilo !== 'contorno'}>
        <Caixa rotulo="Preenchimento em degradê" marcado={Boolean(e.gradiente)} aoMudar={(v) => mudar({ gradiente: v })} />
        <Bloqueavel ativo={!linha && e.estilo !== 'contorno' && Boolean(e.gradiente)}>
          <SeletorCor valor={e.corGradiente ?? '#7c3aed'} aoMudar={(v) => mudar({ corGradiente: v })} rotulo="Segunda cor do degradê" />
          <Deslizante rotulo="Direção do degradê" valor={e.anguloGradiente ?? 135} aoMudar={(v) => mudar({ anguloGradiente: v })} min={0} max={360} passo={5} formatar={(v) => `${v}°`} />
        </Bloqueavel>
      </Bloqueavel>
    </>
  )
}

const TOPICOS_FORMAS = [
  { id: 'forma', rotulo: 'Forma', icone: 'formas', titulo: 'Qual forma desenhar' },
  { id: 'estilo', rotulo: 'Estilo', icone: 'paleta', titulo: 'Cor, contorno e espessura' },
]

export function PainelFormas({ cab, estilo, mudar, selecionada, formas, aoEditar, aoExcluir }) {
  const [topico, setTopico] = useTopico('formas', TOPICOS_FORMAS)
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'formas', itens: TOPICOS_FORMAS, valor: topico, aoMudar: setTopico, rotulo: 'Formas' }}
      rodape={
        selecionada ? (
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="secundario" tamanho="p" icone="ajustar" onClick={aoEditar}>
              Mais opções
            </Botao>
            <Botao variante="perigo" tamanho="p" icone="apagar" onClick={aoExcluir}>
              Excluir
            </Botao>
          </div>
        ) : null
      }
    >
      <p className="-mb-1 text-xs text-fraca">{selecionada ? 'Mudando a forma selecionada (e as próximas).' : 'Arraste na imagem. Shift: forma regular ou linha a 45°.'}</p>
      {topico === 'forma' ? (
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Forma">
          {formas.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={estilo.forma === x.id}
              title={x.rotulo}
              aria-label={x.rotulo}
              data-forma={x.id}
              onClick={() => mudar({ forma: x.id })}
              className={`grid h-11 place-items-center rounded-lg border transition-colors ${estilo.forma === x.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:border-borda-forte hover:text-tinta'}`}
            >
              <Icone nome={x.icone} tamanho={20} />
            </button>
          ))}
        </div>
      ) : (
        <ControlesForma e={estilo} mudar={mudar} />
      )}
    </Painel>
  )
}

/* ─── Camadas (opções; a lista fica em Camadas.jsx) ───────────────────── */

/** Tirar o fundo de uma camada de imagem (a mesma IA do Remover fundo). */
export function BotaoSegmentarCamada({ tarefa, aoClicar, aoRestaurar, desativado }) {
  if (tarefa.fase === 'processando') return <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <Botao variante="secundario" tamanho="p" icone="magica" onClick={aoClicar} disabled={desativado} data-segmentar-camada="">
          {aoRestaurar ? 'Remover fundo de novo' : 'Remover fundo'}
        </Botao>
        {aoRestaurar ? (
          <Botao variante="fantasma" tamanho="p" icone="redefinir" onClick={aoRestaurar} disabled={desativado}>
            Restaurar original
          </Botao>
        ) : null}
      </div>
      <p className="text-xs text-fraca">{aoRestaurar ? 'Fundo removido. O original fica guardado.' : 'Deixa só a pessoa ou o objeto principal desta imagem.'}</p>
      {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}
    </>
  )
}

const T_POSICAO = { id: 'posicao', rotulo: 'Posição', icone: 'posicao', titulo: 'Centralizar, girar, espelhar e distorcer' }
const T_APARENCIA = { id: 'aparencia', rotulo: 'Aparência', icone: 'aparencia', titulo: 'Opacidade e mesclagem' }
const TOPICOS_CAMADA = {
  texto: [
    { id: 'texto', rotulo: 'Texto', icone: 'tipo', titulo: 'Texto, fonte, tamanho e cor' },
    { id: 'contorno', rotulo: 'Contorno', icone: 'caneta', titulo: 'Contorno e sombra' },
    { id: 'caixa', rotulo: 'Caixa', icone: 'retangulo', titulo: 'Caixa de fundo atrás do texto' },
    T_POSICAO,
    T_APARENCIA,
  ],
  imagem: [
    { id: 'tamanho', rotulo: 'Tamanho', icone: 'regua', titulo: 'Tamanho e recorte' },
    { id: 'cor', rotulo: 'Cor', icone: 'paleta', titulo: 'Brilho, contraste e saturação' },
    { id: 'fundo', rotulo: 'Fundo', icone: 'borracha', titulo: 'Remover o fundo ou uma cor' },
    T_POSICAO,
    T_APARENCIA,
  ],
  forma: [{ id: 'estilo', rotulo: 'Estilo', icone: 'paleta', titulo: 'Cor, contorno e espessura' }, T_POSICAO, T_APARENCIA],
  censura: [{ id: 'censura', rotulo: 'Censura', icone: 'censura', titulo: 'Pixelado, desfoque, tarja ou vidro' }, { ...T_POSICAO, titulo: 'Centralizar, girar e espelhar' }, T_APARENCIA],
  'censura-pincel': [{ id: 'censura', rotulo: 'Censura', icone: 'censura', titulo: 'Pixelado, desfoque, tarja ou vidro' }, T_APARENCIA],
  desenho: [T_APARENCIA],
}
export const ROTULO_TIPO = { texto: 'Texto', imagem: 'Imagem', desenho: 'Desenho', forma: 'Forma', censura: 'Censura' }
export const nomeDaCamada = (c) => c.rotulo || (c.tipo === 'texto' ? c.texto?.split('\n')[0] || 'Texto' : c.nome || ROTULO_TIPO[c.tipo])

/**
 * Opções de uma camada: no topo, o nome e as ações rápidas (duplicar,
 * frente, trás, excluir); embaixo, os tópicos do tipo dela.
 */
export function PainelCamada({ camada: bruta, mudar, acoes, focarTexto, aoFocado, segmentar, contaGotasAtivo, distorcendo = false, voltar, embutido = false }) {
  const texto = useRef(null)
  const tipo = bruta?.tipo === 'censura' && bruta.forma === 'pincel' ? 'censura-pincel' : (bruta?.tipo ?? 'imagem')
  const itens = TOPICOS_CAMADA[tipo] ?? [T_APARENCIA]
  const [topico, setTopico] = useTopico(`camada-${tipo}`, itens)
  // Texto novo: abre no tópico Texto, com o texto selecionado para digitar por cima.
  useEffect(() => {
    if (focarTexto && tipo === 'texto' && topico !== 'texto') setTopico('texto')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focarTexto, bruta?.id])
  useEffect(() => {
    if (focarTexto && texto.current) {
      const t = texto.current.querySelector('textarea')
      t?.focus()
      t?.select()
      // Só uma vez (ao criar): selecionar o texto depois não rouba o foco — o Delete exclui a camada.
      aoFocado?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focarTexto, bruta?.id, topico])
  // Distorcendo: as opções da distorção ficam à vista.
  useEffect(() => {
    if (distorcendo && topico !== 'posicao' && itens.some((t) => t.id === 'posicao')) setTopico('posicao')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [distorcendo])
  if (!bruta) return null
  const c = { ...PADRAO_CAMADA_IMAGEM, ...(bruta.tipo === 'texto' ? PADRAO_TEXTO : {}), ...bruta }
  const m = (d) => mudar(c.id, d)
  const r = c.recorte ?? { x: 0, y: 0, w: 1, h: 1 }
  const contorno = c.contorno ?? !c.fundo
  const aj = { brilho: 0, contraste: 1, saturacao: 1, ...c.ajuste }
  const ICONE = { texto: 'tipo', imagem: 'imagem', desenho: 'caneta', forma: 'formas', censura: 'censura' }

  return (
    <Painel
      icone={ICONE[c.tipo]}
      titulo={nomeDaCamada(c)}
      dica={embutido ? undefined : `Camada de ${ROTULO_TIPO[c.tipo]?.toLowerCase() ?? 'imagem'}`}
      voltar={voltar}
      className={embutido ? 'border-t border-borda' : ''}
      acoes={
        <>
          <AcaoRapida icone="copiar" rotulo="Duplicar" onClick={() => acoes.duplicar(c.id)} data-duplicar-camada="" />
          <AcaoRapida icone="frente" rotulo="Trazer para frente" onClick={() => acoes.ordem(c.id, 1)} data-frente-camada="" />
          <AcaoRapida icone="tras" rotulo="Enviar para trás" onClick={() => acoes.ordem(c.id, -1)} data-tras-camada="" />
          <AcaoRapida icone="apagar" rotulo="Excluir camada" perigo onClick={() => acoes.excluir(c.id)} data-excluir-camada="" />
        </>
      }
      topicos={{ chave: `camada-${c.tipo}`, itens, valor: topico, aoMudar: setTopico, rotulo: 'Opções da camada' }}
      data-painel-camada={c.tipo}
    >
      {c.tipo === 'texto' && topico === 'texto' ? (
        <>
          <div ref={texto}>
            <AreaTexto rotulo="Texto" valor={c.texto} aoMudar={(v) => m({ texto: v })} rows={3} className="[&_textarea]:min-h-20 [&_textarea]:font-sans [&_textarea]:text-sm" />
          </div>
          <label className="relative flex flex-col gap-1.5 text-[0.8125rem] font-semibold text-tinta">
            Fonte
            <select
              value={c.fonte}
              onChange={(e) => m({ fonte: e.target.value })}
              className="h-10 appearance-none rounded-lg border border-borda-forte bg-superficie pr-8 pl-3 text-sm font-medium text-tinta focus:border-acento focus:outline-none"
              style={{ fontFamily: (FONTES.find((x) => x.id === c.fonte) ?? FONTES[0]).css }}
            >
              {FONTES.map((x) => (
                <option key={x.id} value={x.id} style={{ fontFamily: x.css }}>
                  {x.rotulo}
                </option>
              ))}
            </select>
            <Icone nome="setaBaixo" tamanho={14} className="pointer-events-none absolute right-2.5 bottom-3 text-fraca" />
          </label>
          <Deslizante rotulo="Tamanho" valor={Math.round(c.tamanho * 1000) / 10} aoMudar={(v) => m({ tamanho: v / 100 })} min={1} max={40} passo={0.5} formatar={(v) => `${v}%`} />
          <SeletorCor valor={c.cor} aoMudar={(v) => m({ cor: v })} rotulo="Cor do texto" />
          <div className="flex flex-wrap items-center gap-1.5">
            <Alternar rotulo="Negrito" ativo={c.negrito} aoMudar={(v) => m({ negrito: v })}>
              <b>B</b>
            </Alternar>
            <Alternar rotulo="Itálico" ativo={c.italico} aoMudar={(v) => m({ italico: v })}>
              <i className="font-serif">I</i>
            </Alternar>
            <Alternar rotulo="Caixa alta (maiúsculas)" ativo={c.maiusculas} aoMudar={(v) => m({ maiusculas: v })}>
              <span className="text-xs font-bold">AA</span>
            </Alternar>
            <span className="mx-1 h-6 w-px bg-borda" />
            {[
              ['esquerda', 'Alinhar à esquerda', 'alinharEsquerda'],
              ['centro', 'Centralizar', 'alinharCentro'],
              ['direita', 'Alinhar à direita', 'alinharDireita'],
            ].map(([v, rotulo, s]) => (
              <Alternar key={v} rotulo={rotulo} ativo={c.alinhar === v} aoMudar={() => m({ alinhar: v })}>
                <Icone nome={s} tamanho={16} />
              </Alternar>
            ))}
          </div>
          <Deslizante rotulo="Espaçamento (tracking)" valor={Math.round(c.espacamento * 100)} aoMudar={(v) => m({ espacamento: v / 100 })} min={-5} max={50} formatar={(v) => `${(v / 100).toLocaleString('pt-BR')} em`} />
          <Deslizante rotulo="Largura da caixa" valor={Math.round(c.w * 100)} aoMudar={(v) => m({ w: v / 100 })} min={5} max={100} formatar={(v) => `${v}%`} />
        </>
      ) : null}
      {c.tipo === 'texto' && topico === 'contorno' ? (
        <>
          <Caixa rotulo="Contorno (stroke)" marcado={contorno} aoMudar={(v) => m({ contorno: v })} />
          <Bloqueavel ativo={contorno}>
            <SeletorCor valor={c.corContorno} aoMudar={(v) => m({ corContorno: v })} rotulo="Cor do contorno" />
            <Deslizante rotulo="Espessura do contorno" valor={Math.round(c.espessuraContorno * 100)} aoMudar={(v) => m({ espessuraContorno: v / 100 })} min={2} max={30} formatar={(v) => `${v}%`} />
          </Bloqueavel>
          <Caixa rotulo="Sombra projetada" marcado={c.sombra} aoMudar={(v) => m({ sombra: v })} />
        </>
      ) : null}
      {c.tipo === 'texto' && topico === 'caixa' ? (
        <>
          <Caixa rotulo="Fundo atrás do texto" marcado={c.fundo} aoMudar={(v) => m({ fundo: v })} />
          <Bloqueavel ativo={Boolean(c.fundo)}>
            <SeletorCor valor={c.corFundo} aoMudar={(v) => m({ corFundo: v })} rotulo="Cor da caixa" />
            <Deslizante rotulo="Opacidade da caixa" valor={Math.round(c.opacidadeFundo * 100)} aoMudar={(v) => m({ opacidadeFundo: v / 100 })} min={10} max={100} formatar={(v) => `${v}%`} />
          </Bloqueavel>
        </>
      ) : null}

      {c.tipo === 'forma' && topico === 'estilo' ? <ControlesForma e={estiloDa(c)} mudar={m} /> : null}
      {c.tipo === 'censura' && topico === 'censura' ? <ControlesCensura c={c} mudar={m} comForma={c.forma !== 'pincel'} /> : null}

      {c.tipo === 'imagem' && topico === 'tamanho' ? (
        <>
          <Grupo titulo="Encaixar no quadro">
            <div className="grid grid-cols-3 gap-1.5">
              <Botao variante="secundario" tamanho="p" onClick={acoes.ajustarTela}>
                Caber
              </Botao>
              <Botao variante="secundario" tamanho="p" onClick={acoes.cobrirTela}>
                Cobrir
              </Botao>
              <Botao variante="secundario" tamanho="p" onClick={acoes.tamanhoOriginal}>
                Original
              </Botao>
            </div>
          </Grupo>
          <Grupo titulo="Recorte (crop)">
            <div className="grid grid-cols-2 gap-2">
              {[
                ['x', 'Esquerda'],
                ['y', 'Topo'],
                ['w', 'Largura'],
                ['h', 'Altura'],
              ].map(([k, rotulo]) => (
                <label key={k} className="flex flex-col gap-1 text-[0.6875rem] font-semibold tracking-wide text-fraca uppercase">
                  {rotulo} (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(r[k] * 100)}
                    onChange={(e) => {
                      const n = { ...r, [k]: Math.min(Math.max(Number(e.target.value) / 100, 0), 1) }
                      n.w = Math.min(Math.max(0.05, n.w), 1 - n.x)
                      n.h = Math.min(Math.max(0.05, n.h), 1 - n.y)
                      m({ recorte: n.x === 0 && n.y === 0 && n.w === 1 && n.h === 1 ? null : n, h: c.h * (n.h / r.h) * (r.w / n.w) })
                    }}
                    className="h-9 rounded-lg border border-borda-forte bg-superficie px-2.5 text-sm font-semibold text-tinta normal-case tabular-nums focus:border-acento focus:outline-none"
                  />
                </label>
              ))}
            </div>
          </Grupo>
        </>
      ) : null}
      {c.tipo === 'imagem' && topico === 'cor' ? (
        <>
          <Deslizante rotulo="Brilho" valor={Math.round(aj.brilho * 100)} aoMudar={(v) => m({ ajuste: { ...aj, brilho: v / 100 } })} min={-50} max={50} formatar={(v) => `${v > 0 ? '+' : ''}${v}`} />
          <Deslizante rotulo="Contraste" valor={Math.round(aj.contraste * 100)} aoMudar={(v) => m({ ajuste: { ...aj, contraste: v / 100 } })} min={50} max={150} formatar={(v) => `${v}%`} />
          <Deslizante rotulo="Saturação" valor={Math.round(aj.saturacao * 100)} aoMudar={(v) => m({ ajuste: { ...aj, saturacao: v / 100 } })} min={0} max={200} formatar={(v) => (v ? `${v}%` : 'P&B')} />
          {acoes.filtrosDaCamada ? (
            <Botao variante="secundario" tamanho="p" icone="paleta" className="self-start" onClick={() => acoes.filtrosDaCamada(c.id)} data-filtros-camada="">
              Filtros e efeitos nesta camada
            </Botao>
          ) : null}
        </>
      ) : null}
      {c.tipo === 'imagem' && topico === 'fundo' ? (
        <>
          <Grupo titulo="Remover fundo (IA)">{segmentar}</Grupo>
          <Grupo titulo="Remover uma cor (chroma key)">
            <Escolhas
              rotulo="Chroma key"
              atributo="data-chave-camada"
              valor={c.semFundo ?? null}
              aoMudar={(v) => {
                m({ semFundo: v, ...(v === 'cor' && !c.corChave ? { corChave: '#00b140' } : {}) })
                // "Escolher cor" já pede a cor na imagem.
                if ((v === 'cor') !== Boolean(contaGotasAtivo)) acoes.contaGotas?.(v === 'cor' ? c.id : null)
              }}
              colunas={2}
              opcoes={[
                [null, 'Desligado'],
                ['cor', 'Escolher cor', 'contaGotas'],
                ['branco', 'Branco'],
                ['preto', 'Preto'],
              ]}
            />
            {c.semFundo === 'cor' ? (
              <ControlesChave
                cor={c.corChave ?? '#00b140'}
                aoCor={(v) => m({ corChave: v })}
                tolerancia={c.tolerancia}
                aoTolerancia={(v) => m({ tolerancia: v })}
                suavidade={c.suavidade ?? 0.08}
                aoSuavidade={(v) => m({ suavidade: v })}
                aoContaGotas={() => acoes.contaGotas?.(contaGotasAtivo ? null : c.id)}
                contaGotasAtivo={contaGotasAtivo}
              />
            ) : (
              <Bloqueavel ativo={Boolean(c.semFundo)}>
                <Deslizante rotulo="Intensidade" valor={Math.round(c.tolerancia * 200)} aoMudar={(v) => m({ tolerancia: v / 200 })} min={1} max={100} formatar={(v) => `${v}%`} />
                <Deslizante rotulo="Suavidade da borda" valor={Math.round((c.suavidade ?? 0.08) * 400)} aoMudar={(v) => m({ suavidade: v / 400 })} min={0} max={100} formatar={(v) => `${v}%`} />
              </Bloqueavel>
            )}
          </Grupo>
        </>
      ) : null}

      {topico === 'posicao' ? (
        <>
          <Grupo titulo="Centralizar">
            <div className="grid grid-cols-2 gap-2">
              <Botao variante="secundario" tamanho="p" icone="centroH" onClick={acoes.centroHorizontal}>
                Na horizontal
              </Botao>
              <Botao variante="secundario" tamanho="p" icone="centroV" onClick={acoes.centroVertical}>
                Na vertical
              </Botao>
            </div>
          </Grupo>
          <Grupo titulo="Girar e espelhar">
            <Bloqueavel ativo={!c.cantos}>
              <Deslizante rotulo="Rotação" valor={c.cantos ? 0 : c.girar} aoMudar={(v) => m({ girar: v })} min={-180} max={180} formatar={(v) => `${v}°`} />
            </Bloqueavel>
            <div className="flex gap-2">
              <Bloqueavel ativo={!c.cantos} className="flex flex-1 gap-2">
                <Botao variante="secundario" tamanho="p" className="flex-1" icone="girarAnti" aria-label="Girar 90° anti-horário" onClick={() => m({ girar: ((c.girar - 90 + 540) % 360) - 180 })}>
                  90°
                </Botao>
                <Botao variante="secundario" tamanho="p" className="flex-1" icone="girar" aria-label="Girar 90° horário" onClick={() => m({ girar: ((c.girar + 90 + 540) % 360) - 180 })}>
                  90°
                </Botao>
              </Bloqueavel>
              <Botao variante={c.espelharH ? 'primario' : 'secundario'} tamanho="p" icone="espelhar" aria-pressed={c.espelharH} aria-label="Espelhar na horizontal" title="Espelhar na horizontal" onClick={() => m({ espelharH: !c.espelharH })} />
              <Botao variante={c.espelharV ? 'primario' : 'secundario'} tamanho="p" aria-pressed={c.espelharV} icone="espelharV" aria-label="Espelhar na vertical" title="Espelhar na vertical" onClick={() => m({ espelharV: !c.espelharV })} />
            </div>
            {c.cantos ? <p className="-mt-1 text-xs text-fraca">Distorcida: gire pela alça redonda em cima da camada, na imagem.</p> : null}
          </Grupo>
          {c.tipo === 'censura' || !acoes.distorcer ? null : (
          <Grupo titulo="Perspectiva e distorção">
            {distorcendo ? (
              <Botao tamanho="p" icone="check" className="self-start" onClick={acoes.concluirDistorcao} data-concluir-distorcao="">
                Concluir distorção
              </Botao>
            ) : (
              <Botao variante="secundario" tamanho="p" icone="perspectiva" className="self-start" onClick={acoes.distorcer} data-distorcer="">
                {c.cantos ? 'Ajustar os cantos' : 'Distorcer / perspectiva'}
              </Botao>
            )}
            <p className="text-xs text-fraca">
              {distorcendo
                ? 'Arraste os pontos dos cantos na imagem. Para voltar à seleção normal, clique em Concluir, fora da camada ou aperte Esc.'
                : 'Aparece um ponto em cada canto da camada: arraste para inclinar e encaixar (uma logo numa camiseta, numa parede, numa tela).'}
            </p>
            <Bloqueavel ativo={distorcendo}>
              <Escolhas
                rotulo="Como os cantos se movem"
                atributo="data-modo-cantos"
                valor={c.modoCantos ?? 'livre'}
                aoMudar={(v) => m({ modoCantos: v })}
                opcoes={[
                  ['livre', 'Distorcer (livre)'],
                  ['perspectiva', 'Perspectiva'],
                ]}
              />
              <p className="text-xs text-fraca">
                {(c.modoCantos ?? 'livre') === 'livre' ? 'Cada canto vai sozinho até onde você arrastar.' : 'Arrastar um canto move o vizinho do mesmo lado ao contrário: inclina como se estivesse mais longe.'} Shift alterna enquanto arrasta.
              </p>
            </Bloqueavel>
            <Botao variante="secundario" tamanho="p" icone="redefinir" className="self-start" onClick={acoes.semDistorcao} disabled={!c.cantos} data-sem-distorcao="">
              Tirar a distorção
            </Botao>
          </Grupo>
          )}
        </>
      ) : null}

      {topico === 'aparencia' ? (
        <>
          <Deslizante rotulo="Opacidade" valor={Math.round((c.opacidade ?? 1) * 100)} aoMudar={(v) => m({ opacidade: v / 100 })} min={0} max={100} formatar={(v) => `${v}%`} />
          <Seletor rotulo="Modo de mesclagem" valor={c.mistura ?? 'normal'} aoMudar={(v) => m({ mistura: v })} opcoes={MISTURAS} />
          {c.tipo === 'imagem' ? <Deslizante rotulo="Cantos arredondados" valor={Math.round((c.raio ?? 0) * 100)} aoMudar={(v) => m({ raio: v / 100 })} min={0} max={100} formatar={(v) => `${v}%`} /> : null}
          <ControlesSombra s={c.sombraCamada} mudar={(sombraCamada) => m({ sombraCamada })} />
          {c.tipo === 'desenho' ? (
            <Botao variante="secundario" tamanho="p" icone="borracha" className="self-start" onClick={() => acoes.limparDesenho(c.id)}>
              Limpar o desenho
            </Botao>
          ) : null}
        </>
      ) : null}
    </Painel>
  )
}
