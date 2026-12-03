/* Painéis do modo favicon: Ícone (fundo), Biblioteca (ícones, modelos, símbolos, cores) e Exportar. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { Aviso, Botao, Caixa, Deslizante, Entrada, Progresso } from '../../../componentes/ui'
import { Resultados } from '../../../componentes/ferramenta/Resultados'
import { renderizarDocumento } from '../_editor/documento'
import { Painel, useTopico } from '../_editor/painel'
import { Bloqueavel, Escolhas, Grupo, Miniatura } from '../_editor/paineis'
import { CATEGORIAS_ICONES } from './icones'
import { DEGRADES, MODELOS, PADRAO_FUNDO_ICONE, PALETAS, SIMBOLOS } from './biblioteca'
import { LADO_DOC, TAMANHOS_FAVICON, USO_TAMANHO, analisarFavicon, svgDoIcone, tamanhoDe } from './motor'

/* ─── Fundo do ícone ────────────────────────────────────────────────────── */

const TOPICOS_FUNDO_FAV = [
  { id: 'cor', rotulo: 'Cor', icone: 'paleta', titulo: 'Transparente, cor sólida ou degradê' },
  { id: 'forma', rotulo: 'Forma', icone: 'formas', titulo: 'Quadrado, arredondado ou círculo' },
  { id: 'borda', rotulo: 'Borda', icone: 'circulo', titulo: 'Contorno em volta do fundo' },
]

export function PainelIcone({ cab, cfg, aoMudar }) {
  const [topico, setTopico] = useTopico('fav-fundo', TOPICOS_FUNDO_FAV)
  const c = { ...PADRAO_FUNDO_ICONE, ...cfg }
  const tipo = cfg ? c.tipo : 'transparente'
  const m = (d) => aoMudar({ ...c, ...d })
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'fav-fundo', itens: TOPICOS_FUNDO_FAV, valor: topico, aoMudar: setTopico, rotulo: 'Fundo do ícone' }}
      rodape={
        <>
          <Botao variante="secundario" tamanho="p" icone="fechar" className="self-start" onClick={() => aoMudar(null)} disabled={!cfg} data-sem-fundo="">
            Deixar sem fundo
          </Botao>
          <p className="text-xs text-fraca">O fundo é a camada “Fundo do ícone”, sempre embaixo. Sem fundo, o desenho fica direto sobre a aba do navegador.</p>
        </>
      }
    >
      {topico === 'cor' ? (
        <>
          <Escolhas
            rotulo="Tipo de fundo"
            atributo="data-fundo-icone"
            valor={tipo}
            aoMudar={(v) => (v === 'transparente' ? aoMudar(null) : m({ tipo: v }))}
            colunas={3}
            opcoes={[
              ['transparente', 'Nenhum'],
              ['cor', 'Cor'],
              ['degrade', 'Degradê'],
            ]}
          />
          <Bloqueavel ativo={Boolean(cfg)}>
            <SeletorCor valor={c.cor1} aoMudar={(v) => m({ cor1: v })} rotulo={tipo === 'degrade' ? 'Cor inicial' : 'Cor do fundo'} />
          </Bloqueavel>
          <Bloqueavel ativo={tipo === 'degrade'}>
            <SeletorCor valor={c.cor2} aoMudar={(v) => m({ cor2: v })} rotulo="Cor final" />
            <Deslizante rotulo="Direção do degradê" valor={c.angulo} aoMudar={(v) => m({ angulo: v })} min={0} max={360} passo={5} formatar={(v) => `${v}°`} />
          </Bloqueavel>
          <Grupo titulo="Degradês prontos">
            <div className="grid grid-cols-8 gap-1.5">
              {DEGRADES.map(([a, b]) => (
                <button key={a + b} type="button" onClick={() => m({ tipo: 'degrade', cor1: a, cor2: b })} className="aspect-square rounded-md border border-borda transition-transform hover:scale-105" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} title={`${a} → ${b}`} aria-label={`Degradê ${a} para ${b}`} data-degrade-pronto="" />
              ))}
            </div>
          </Grupo>
        </>
      ) : null}
      {topico === 'forma' ? (
        <Bloqueavel ativo={Boolean(cfg)}>
          <Escolhas
            rotulo="Forma do fundo"
            atributo="data-forma-fundo"
            valor={c.forma}
            aoMudar={(v) => m({ forma: v })}
            colunas={3}
            empilhado
            opcoes={[
              ['quadrado', 'Quadrado', 'retangulo'],
              ['arredondado', 'Arredondado', 'retanguloArredondado'],
              ['circulo', 'Círculo', 'circulo'],
            ]}
          />
          <Bloqueavel ativo={c.forma === 'arredondado'}>
            <Deslizante rotulo="Arredondamento" valor={c.raio} aoMudar={(v) => m({ raio: v })} min={0} max={100} formatar={(v) => `${v}%`} />
          </Bloqueavel>
          {!cfg ? <p className="text-xs text-fraca">Escolha uma cor ou um degradê em Cor para o fundo aparecer.</p> : null}
        </Bloqueavel>
      ) : null}
      {topico === 'borda' ? (
        <Bloqueavel ativo={Boolean(cfg)}>
          <Caixa rotulo="Borda em volta do fundo" marcado={c.borda} aoMudar={(v) => m({ borda: v })} />
          <Bloqueavel ativo={c.borda}>
            <SeletorCor valor={c.corBorda} aoMudar={(v) => m({ corBorda: v })} rotulo="Cor da borda" />
            <Deslizante rotulo="Espessura da borda" valor={c.espBorda} aoMudar={(v) => m({ espBorda: v })} min={2} max={80} formatar={(v) => `${Math.round((v / LADO_DOC) * 100)}%`} />
          </Bloqueavel>
        </Bloqueavel>
      ) : null}
    </Painel>
  )
}

/* ─── Biblioteca ────────────────────────────────────────────────────────── */

const TOPICOS_BIBLIOTECA = [
  { id: 'icones', rotulo: 'Ícones', icone: 'estrela', titulo: 'Ícones prontos' },
  { id: 'estilo', rotulo: 'Estilo', icone: 'caneta', titulo: 'Cor, traço e preenchimento do ícone' },
  { id: 'modelos', rotulo: 'Modelos', icone: 'galeria', titulo: 'Favicons prontos para personalizar' },
  { id: 'letras', rotulo: 'Letras', icone: 'tipo', titulo: 'Letras, monogramas, símbolos e emojis' },
  { id: 'cores', rotulo: 'Cores', icone: 'paleta', titulo: 'Paletas de cores' },
]

/** Miniaturas reais dos modelos (renderizadas como o arquivo final). */
function useMiniaturasModelos(ativo) {
  const [minis, setMinis] = useState({})
  useEffect(() => {
    if (!ativo) return undefined
    let vivo = true
    ;(async () => {
      const vazia = new OffscreenCanvas(LADO_DOC, LADO_DOC)
      vazia.getContext('2d')
      for (const mod of MODELOS) {
        const camadas = await mod.criar()
        const cv = await renderizarDocumento({ base: vazia, camadas, W: 96, H: 96, desenhos: new Map() })
        if (!vivo) return
        setMinis((x) => ({ ...x, [mod.id]: cv }))
      }
    })().catch(() => {})
    return () => {
      vivo = false
    }
  }, [ativo])
  return minis
}

export function PainelBiblioteca({ cab, opIcone, setOpIcone, iconeSel, aoMudarIcone, aoAdicionarIcone, aoSimbolo, aoLetras, aoModelo, aoCor, alvoCor }) {
  const [letras, setLetras] = useState('AB')
  const [fonteLetras, setFonteLetras] = useState('jakarta')
  const [topico, setTopico] = useTopico('fav-biblioteca', TOPICOS_BIBLIOTECA)
  const [cat, setCat] = useState(CATEGORIAS_ICONES[0].id)
  const [busca, setBusca] = useState('')
  const minis = useMiniaturasModelos(topico === 'modelos')
  const icones = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (q) return CATEGORIAS_ICONES.flatMap((c) => c.icones).filter((i, k, l) => i.id.includes(q) && l.findIndex((x) => x.id === i.id) === k)
    return CATEGORIAS_ICONES.find((c) => c.id === cat)?.icones ?? []
  }, [cat, busca])
  const op = iconeSel ? { ...opIcone, ...iconeSel.icone } : opIcone
  const mudarOp = (d) => (iconeSel ? aoMudarIcone(d) : setOpIcone((x) => ({ ...x, ...d })))
  return (
    <Painel {...cab} topicos={{ chave: 'fav-biblioteca', itens: TOPICOS_BIBLIOTECA, valor: topico, aoMudar: setTopico, rotulo: 'Biblioteca' }}>
      {topico === 'icones' ? (
        <>
          <Entrada rotulo="Procurar" valor={busca} aoMudar={setBusca} placeholder="Em inglês: star, heart, code…" aria-label="Procurar ícone" />
          {!busca ? (
            <div className="flex shrink-0 flex-wrap gap-1.5" role="tablist" aria-label="Categorias de ícones">
              {CATEGORIAS_ICONES.map((c) => (
                <button key={c.id} type="button" role="tab" onClick={() => setCat(c.id)} aria-selected={cat === c.id} data-categoria-icone={c.id} className={`h-7 rounded-full border px-2.5 text-xs font-semibold transition-colors ${cat === c.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}>
                  {c.rotulo}
                </button>
              ))}
            </div>
          ) : null}
          <div className="grid grid-cols-6 gap-1.5">
            {icones.map((i) => (
              <button
                key={i.id}
                type="button"
                title={i.id}
                aria-label={`Adicionar o ícone ${i.id}`}
                onClick={() => aoAdicionarIcone(i.id)}
                data-icone-biblioteca={i.id}
                className="grid aspect-square place-items-center rounded-lg border border-borda text-tinta transition-colors hover:border-acento hover:bg-acento/10 [&>svg]:size-6"
                dangerouslySetInnerHTML={{ __html: svgDoIcone(i.dados, { cor: 'currentColor', espessura: opIcone.espessura, preenchido: opIcone.preenchido }) }}
              />
            ))}
          </div>
          {!icones.length ? <p className="text-xs text-fraca">Nenhum ícone com esse nome.</p> : null}
          <p className="text-xs text-fraca">Clique para adicionar. Cor e traço ficam em <em>Estilo</em>.</p>
        </>
      ) : null}
      {topico === 'estilo' ? (
        <>
          <p className={`rounded-lg border p-2.5 text-xs ${iconeSel ? 'border-acento/40 bg-acento/10 text-tinta' : 'border-borda text-suave'}`} data-icone-selecionado={iconeSel ? '' : undefined}>
            {iconeSel ? (
              <>
                Mudando o ícone selecionado: <strong>{iconeSel.icone.id}</strong>.
              </>
            ) : (
              'Nenhum ícone selecionado: estas escolhas valem para os próximos ícones que você adicionar.'
            )}
          </p>
          <SeletorCor valor={op.cor} aoMudar={(v) => mudarOp({ cor: v })} rotulo="Cor do ícone" />
          <Deslizante rotulo="Espessura do traço" valor={op.espessura} aoMudar={(v) => mudarOp({ espessura: v })} min={0.5} max={3.5} passo={0.25} padrao={2} formatar={(v) => v.toLocaleString('pt-BR')} />
          <Caixa rotulo="Ícone cheio (preenchido)" marcado={op.preenchido} aoMudar={(v) => mudarOp({ preenchido: v })} />
        </>
      ) : null}
      {topico === 'modelos' ? (
        <>
          <p className="text-xs text-fraca">Um ponto de partida: troca as camadas atuais pelas do modelo (Ctrl+Z volta). Depois é só mudar a letra, as cores e o ícone.</p>
          <div className="grid grid-cols-2 gap-2">
            {MODELOS.map((mod) => (
              <button key={mod.id} type="button" onClick={() => aoModelo(mod)} data-modelo-favicon={mod.id} className="group flex flex-col items-center gap-1.5 rounded-lg border border-borda p-2 transition-colors hover:border-borda-forte">
                <span className="xadrez grid size-20 place-items-center rounded-md">{minis[mod.id] ? <Miniatura fonte={minis[mod.id]} className="size-16" /> : <Icone nome="carregando" tamanho={16} className="animate-girar text-fraca" />}</span>
                <span className="text-xs font-semibold text-suave group-hover:text-tinta">{mod.nome}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
      {topico === 'letras' ? (
        <>
          <Entrada rotulo="Letras" valor={letras} aoMudar={(v) => setLetras(v.slice(0, 4))} placeholder="AB" maxLength={4} dica="Uma letra, um monograma ou uma sigla (até 4)." />
          <Escolhas
            rotulo="Estilo da letra"
            atributo="data-fonte-letras"
            valor={fonteLetras}
            aoMudar={setFonteLetras}
            colunas={3}
            opcoes={[
              ['jakarta', 'Moderna'],
              ['inter', 'Simples'],
              ['georgia', 'Clássica'],
              ['impact', 'Forte'],
              ['courier', 'Máquina'],
              ['comic', 'Divertida'],
            ]}
          />
          <Botao icone="mais" onClick={() => letras.trim() && aoLetras(letras.trim(), fonteLetras)} disabled={!letras.trim()} data-adicionar-letras="">
            Adicionar no centro
          </Botao>
          <Grupo titulo="Símbolos e emojis">
            <div className="grid grid-cols-6 gap-1.5">
              {SIMBOLOS.map((sb) => (
                <button key={sb} type="button" onClick={() => aoSimbolo(sb)} data-simbolo={sb} className="grid aspect-square place-items-center rounded-lg border border-borda text-xl text-tinta transition-colors hover:border-acento hover:bg-acento/10">
                  {sb}
                </button>
              ))}
            </div>
          </Grupo>
          <p className="text-xs text-fraca">Entram como texto, já centrados: mude cor, fonte, contorno e sombra na camada (o lápis em cima dela).</p>
        </>
      ) : null}
      {topico === 'cores' ? (
        <>
          <p className="text-xs text-fraca">
            Clique numa cor para usar em: <strong className="text-tinta">{alvoCor}</strong>.
          </p>
          {PALETAS.map((pal) => (
            <div key={pal.nome} className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-suave">{pal.nome}</span>
              <div className="flex gap-1.5">
                {pal.cores.map((cor) => (
                  <button key={cor} type="button" onClick={() => aoCor(cor)} className="h-8 flex-1 rounded-md border border-borda" style={{ background: cor }} title={cor} aria-label={`Usar a cor ${cor}`} data-cor-paleta={cor} />
                ))}
              </div>
            </div>
          ))}
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Revisar: guias, encaixe e legibilidade ────────────────────────────── */

const TOPICOS_REVISAR = [
  { id: 'guias', rotulo: 'Guias', icone: 'encaixar', titulo: 'Áreas seguras e encaixe do desenho' },
  { id: 'legibilidade', rotulo: 'Legibilidade', icone: 'ver', titulo: 'Contraste nas abas e tamanho do desenho' },
]

export const GUIAS_FAVICON = [
  ['nenhuma', 'Nenhuma'],
  ['circulo', 'Android (círculo)'],
  ['ios', 'iPhone (cantos)'],
  ['margem', 'Margem de 10%'],
]

const veredito = (r) => (r >= 3 ? { tom: 'bom', texto: 'Bem visível' } : r >= 1.6 ? { tom: 'medio', texto: 'Pouco contraste' } : { tom: 'ruim', texto: 'Quase some' })
const corTom = { bom: 'text-sucesso', medio: 'text-alerta', ruim: 'text-perigo' }

function AbaDeTeste({ mestre, escura, razaoContraste }) {
  const v = veredito(razaoContraste)
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-borda p-3" data-teste-aba={escura ? 'escura' : 'clara'}>
      <span className="text-xs font-semibold text-suave">{escura ? 'Aba escura' : 'Aba clara'}</span>
      <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px]" style={{ background: escura ? '#35363a' : '#ffffff', color: escura ? '#e8eaed' : '#202124' }}>
        <MiniFavicon mestre={mestre} lado={16} />
        Meu site
      </span>
      <span className={`text-xs font-semibold ${corTom[v.tom]}`}>
        {v.texto} <span className="font-normal text-fraca tabular-nums">· {razaoContraste.toLocaleString('pt-BR')}:1</span>
      </span>
    </div>
  )
}

export function PainelRevisar({ cab, mestre, guia, aoGuia, aoCentralizar, aoEncaixar, temDesenho }) {
  const [topico, setTopico] = useTopico('fav-revisar', TOPICOS_REVISAR)
  const a = useMemo(() => analisarFavicon(mestre), [mestre])
  const dicas = []
  if (a) {
    if (a.claro < 1.6) dicas.push('Na aba clara o desenho quase some: use um fundo (ferramenta Fundo) ou cores mais escuras.')
    if (a.escuro < 1.6) dicas.push('Na aba escura o desenho quase some: use um fundo ou cores mais claras.')
    if (a.cobertura < 0.2) dicas.push('O desenho ocupa pouco do quadrado: em 16 px vira poucos pixels. Use “Encaixar na área segura”.')
  }
  return (
    <Painel {...cab} topicos={{ chave: 'fav-revisar', itens: TOPICOS_REVISAR, valor: topico, aoMudar: setTopico, rotulo: 'Revisar' }}>
      {topico === 'guias' ? (
        <>
          <Escolhas rotulo="Guia na tela" atributo="data-guia-favicon" valor={guia} aoMudar={aoGuia} opcoes={GUIAS_FAVICON} />
          <p className="text-xs text-fraca">
            {guia === 'circulo'
              ? 'O Android recorta o ícone em círculo (e outras formas): o importante deve ficar dentro do círculo tracejado.'
              : guia === 'ios'
                ? 'O iPhone arredonda os cantos assim: nada importante nos cantos.'
                : guia === 'margem'
                  ? 'Uma margem de 10% em volta deixa o ícone respirar nas abas e nos atalhos.'
                  : 'Mostra na tela onde o desenho fica seguro em cada lugar (a guia não vai para o arquivo).'}
          </p>
          <Grupo titulo="Ajustar o desenho">
            <div className="grid grid-cols-2 gap-2">
              <Botao variante="secundario" tamanho="p" icone="centroH" onClick={aoCentralizar} data-centralizar-tudo="">
                Centralizar tudo
              </Botao>
              <Botao variante="secundario" tamanho="p" icone="encaixar" onClick={aoEncaixar} data-encaixar-tudo="">
                Encaixar na área
              </Botao>
            </div>
            <p className="text-xs text-fraca">Move (e, no encaixe, aumenta ou diminui) textos, ícones, imagens e formas juntos, até caber nos 80% do meio. O fundo do ícone{temDesenho ? ' e os desenhos à mão ficam' : ' fica'} onde está.</p>
          </Grupo>
        </>
      ) : null}
      {topico === 'legibilidade' ? (
        a ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <AbaDeTeste mestre={mestre} razaoContraste={a.claro} />
              <AbaDeTeste mestre={mestre} escura razaoContraste={a.escuro} />
            </div>
            <div className="flex flex-col gap-1.5 rounded-xl border border-borda p-3" data-ocupacao={Math.round(a.cobertura * 100)}>
              <span className="flex items-center justify-between text-xs font-semibold text-suave">
                Quanto do quadrado o desenho ocupa (16 px)
                <span className="text-tinta tabular-nums">{Math.round(a.cobertura * 100)}%</span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-superficie-2">
                <span className={`block h-full rounded-full ${a.cobertura < 0.2 ? 'bg-alerta' : 'bg-sucesso'}`} style={{ width: `${Math.min(100, a.cobertura * 100)}%` }} />
              </span>
            </div>
            {dicas.length ? (
              <ul className="flex flex-col gap-1.5" data-dicas-favicon="">
                {dicas.map((d) => (
                  <li key={d} className="flex gap-2 rounded-lg bg-alerta/10 p-2.5 text-xs text-tinta">
                    <Icone nome="alerta" tamanho={14} className="mt-0.5 shrink-0 text-alerta" />
                    {d}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 rounded-lg bg-sucesso/10 p-2.5 text-xs text-tinta" data-dicas-favicon="ok">
                <Icone nome="check" tamanho={14} className="shrink-0 text-sucesso" />
                Bom: visível nas duas abas e com bom tamanho.
              </p>
            )}
            <p className="text-xs text-fraca">Para ver todos os tamanhos lado a lado, use a prévia em Tamanhos.</p>
          </>
        ) : (
          <p className="text-xs text-fraca">Desenhe algo para ver a análise.</p>
        )
      ) : null}
    </Painel>
  )
}

/* ─── Exportar (janela, como o Baixar dos outros editores) ─────────────── */

export const PADRAO_EXPORTAR = { lados: [16, 32, 48, 180, 192, 512], extras: [], nome: '', curto: '', tema: '#ffffff', fundoApp: '#ffffff' }

const cartao = (ativo) =>
  `flex flex-col items-start gap-0.5 rounded-xl border-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed ${ativo ? 'border-acento bg-acento-suave' : 'border-borda bg-superficie hover:border-borda-forte'}`

/** O favicon pequeno (da mestre, com a mesma redução do arquivo) para o topo da janela. */
function MiniFavicon({ mestre, lado }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !mestre) return
    el.width = lado
    el.height = lado
    const ctx = el.getContext('2d')
    ctx.clearRect(0, 0, lado, lado)
    ctx.drawImage(tamanhoDe(mestre, lado), 0, 0)
  }, [mestre, lado])
  return <canvas ref={ref} style={{ width: lado, height: lado }} aria-hidden="true" />
}

/** O que vai sair, com as opções atuais (para a lista e o resumo). */
function arquivosPrevistos(o, svg) {
  const pngs = [...new Set([16, 32, ...o.lados.filter((l) => l <= 128), ...o.extras])].sort((a, b) => a - b)
  const android = o.lados.includes(192) || o.lados.includes(512)
  return [
    svg ? 'favicon.svg' : null,
    'favicon.ico (16, 32 e 48 px)',
    `${pngs.length} PNG (${pngs.join(', ')} px)`,
    o.lados.includes(180) ? 'apple-touch-icon.png (180 px)' : null,
    android ? `Android: ${[o.lados.includes(192) ? '192' : null, o.lados.includes(512) ? '512' : null].filter(Boolean).join(' e ')} px + ícone adaptável` : null,
    android ? 'site.webmanifest' : null,
    'favicon-head.html (as tags do <head>)',
  ].filter(Boolean)
}

export function DialogoExportarFavicon({ aberto, aoFechar, o, mudarO, gerar, tarefa, html, motivoSvg, mestre }) {
  const dialogo = useRef(null)
  const [extra, setExtra] = useState('')
  const [copiado, setCopiado] = useState(false)
  useEffect(() => {
    const d = dialogo.current
    if (aberto && !d.open) d.showModal()
    else if (!aberto && d.open) d.close()
  }, [aberto])
  const processando = tarefa.fase === 'processando'
  const pronto = tarefa.fase === 'pronto' && tarefa.resultado
  // Sempre a partir do valor atual (dois cliques seguidos não se atropelam)
  const alternar = (l) => mudarO((x) => ({ lados: x.lados.includes(l) ? x.lados.filter((k) => k !== l) : [...x.lados, l].sort((a, b) => a - b) }))
  const adicionarExtra = () => {
    const n = Number(extra)
    if (n >= 8 && n <= 2048) mudarO((x) => (x.extras.includes(n) ? {} : { extras: [...x.extras, n].sort((a, b) => a - b) }))
    setExtra('')
  }
  const previstos = arquivosPrevistos(o, !motivoSvg)
  return (
    <dialog
      ref={dialogo}
      onClose={aoFechar}
      aria-labelledby="titulo-exportar-favicon"
      data-dialogo-favicon=""
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-borda bg-superficie p-0 text-texto shadow-[var(--shadow-flutuante)] backdrop:bg-sobreposicao"
    >
      {aberto ? (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex items-center gap-3 border-b border-borda px-5 py-4">
            <span className="flex items-end gap-2" aria-hidden="true">
              {[16, 32, 48].map((l) => (
                <span key={l} className="xadrez grid place-items-center rounded p-0.5">
                  <MiniFavicon mestre={mestre} lado={l} />
                </span>
              ))}
            </span>
            <h2 id="titulo-exportar-favicon" className="flex-1 text-lg">
              {pronto ? 'Favicon pronto' : 'Exportar favicon'}
            </h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="grid size-9 place-items-center rounded-full text-suave hover:bg-superficie-2 hover:text-tinta">
              <Icone nome="fechar" tamanho={18} />
            </button>
          </div>

          <div className="rolagem-fina flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
            {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}
            {processando ? <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} /> : null}
            {pronto ? (
              <>
                <div className="shrink-0">
                  <Resultados itens={tarefa.resultado} duracao={tarefa.duracao} nomeZip="favicon.zip" />
                </div>
                <section className="flex shrink-0 flex-col gap-2 rounded-xl border border-borda p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-tinta">Cole no &lt;head&gt; do site</h3>
                    <Botao
                      variante="secundario"
                      tamanho="p"
                      icone={copiado ? 'check' : 'copiar'}
                      onClick={async () => {
                        await navigator.clipboard.writeText(html)
                        setCopiado(true)
                        setTimeout(() => setCopiado(false), 1500)
                      }}
                    >
                      {copiado ? 'Copiado' : 'Copiar'}
                    </Botao>
                  </div>
                  <pre className="overflow-x-auto rounded-md bg-fundo-suave p-3 font-mono text-xs leading-relaxed text-texto">{html}</pre>
                  <p className="text-xs text-fraca">Coloque os arquivos na raiz do site (a mesma pasta do index.html). O ZIP já traz estas linhas em favicon-head.html.</p>
                </section>
              </>
            ) : null}
            {!pronto && !processando ? (
              <>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-[0.8125rem] font-semibold text-tinta">Tamanhos</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Tamanhos">
                    {TAMANHOS_FAVICON.map((l) => {
                      const fixo = l <= 48
                      const ativo = fixo || o.lados.includes(l)
                      return (
                        <button key={l} type="button" aria-pressed={ativo} disabled={fixo} onClick={() => alternar(l)} className={cartao(ativo)} data-tamanho-favicon={l} title={fixo ? 'Vai sempre: está dentro do favicon.ico' : USO_TAMANHO[l]}>
                          <span className="flex w-full items-center justify-between gap-1 text-sm font-bold text-tinta tabular-nums">
                            {l} × {l}
                            {ativo ? <Icone nome="check" tamanho={14} className="text-acento" /> : null}
                          </span>
                          <span className="text-xs text-fraca">{fixo ? `${USO_TAMANHO[l]} · no .ico` : USO_TAMANHO[l]}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-suave">Outro tamanho:</span>
                    <span className="flex h-9 w-28 items-center rounded-lg border border-borda-forte bg-superficie focus-within:border-acento">
                      <input
                        value={extra}
                        onChange={(e) => setExtra(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), adicionarExtra())}
                        placeholder="96"
                        inputMode="numeric"
                        aria-label="Tamanho personalizado em pixels"
                        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-tinta focus:outline-none"
                      />
                      <span className="pr-3 text-xs text-fraca">px</span>
                    </span>
                    <Botao variante="secundario" tamanho="p" icone="mais" onClick={adicionarExtra} disabled={!(Number(extra) >= 8 && Number(extra) <= 2048)} data-adicionar-tamanho="">
                      Adicionar
                    </Botao>
                    {o.extras.map((l) => (
                      <button key={l} type="button" onClick={() => mudarO({ extras: o.extras.filter((x) => x !== l) })} className="flex h-7 items-center gap-1 rounded-full border border-borda px-2.5 text-xs font-semibold text-suave hover:text-tinta" title="Tirar este tamanho">
                        {l} px <Icone nome="fechar" tamanho={11} />
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="mb-2 text-[0.8125rem] font-semibold text-tinta">Site</legend>
                  <Entrada rotulo="Nome do site" valor={o.nome} aoMudar={(v) => mudarO({ nome: v })} placeholder="Meu site" maxLength={60} />
                  <Entrada rotulo="Nome curto (celular)" valor={o.curto} aoMudar={(v) => mudarO({ curto: v })} placeholder="Até 12 letras" maxLength={12} />
                  <SeletorCor valor={o.fundoApp} aoMudar={(v) => mudarO({ fundoApp: v })} rotulo="Fundo no iPhone e Android" />
                  <SeletorCor valor={o.tema} aoMudar={(v) => mudarO({ tema: v })} rotulo="Cor do tema" />
                  <p className="text-xs text-fraca sm:col-span-2">O fundo aparece onde o ícone é transparente no celular (veja na prévia, em Celular). A cor do tema pinta a barra do navegador no celular.</p>
                </fieldset>

                <section className="flex flex-col gap-2 rounded-xl border border-borda bg-fundo-suave p-4" data-arquivos-previstos="">
                  <h3 className="text-[0.8125rem] font-semibold text-tinta">Vai junto no ZIP</h3>
                  <ul className="grid gap-1 text-xs text-suave sm:grid-cols-2">
                    {previstos.map((p) => (
                      <li key={p} className="flex items-center gap-1.5">
                        <Icone nome="check" tamanho={12} className="shrink-0 text-acento" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-fraca" data-svg-favicon={motivoSvg ? 'nao' : 'sim'}>
                    {motivoSvg ? `Sem favicon.svg: ${motivoSvg}. ICO e PNG saem iguais à prévia.` : 'Com favicon.svg: o desenho é todo vetorial (nítido em qualquer tamanho).'}
                  </p>
                </section>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-borda bg-fundo-suave px-5 py-4">
            {pronto ? (
              <>
                <p className="min-w-0 flex-1 text-xs text-fraca">Baixe tudo no ZIP ou um arquivo por vez.</p>
                <Botao variante="secundario" icone="voltar" onClick={tarefa.reiniciar} data-voltar-opcoes="">
                  Mudar opções
                </Botao>
                <Botao onClick={aoFechar}>Concluir</Botao>
              </>
            ) : (
              <>
                <p className="min-w-0 flex-1 text-xs text-fraca">Os arquivos saem iguais à prévia.</p>
                <Botao variante="secundario" onClick={aoFechar}>
                  Cancelar
                </Botao>
                <Botao icone="magica" onClick={gerar} disabled={processando} data-gerar-favicon="">
                  Gerar favicon
                </Botao>
              </>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  )
}

/* ─── Começo: imagem, do zero ou modelo ─────────────────────────────────── */

export function InicioFavicon({ aoArquivos, aoBranco, aoModelo, extensoes }) {
  const minis = useMiniaturasModelos(true)
  return (
    <div className="flex min-h-[22rem] flex-1 flex-col gap-3 overflow-y-auto" data-inicio-favicon="">
      <div className="grid gap-3 sm:grid-cols-2">
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            aoArquivos(e.dataTransfer.files)
          }}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-cartao)] border-2 border-dashed border-borda-forte bg-superficie-2 px-5 py-7 text-center hover:border-fraca"
        >
          <input type="file" accept={extensoes} className="sr-only" onChange={(e) => aoArquivos(e.target.files)} />
          <Icone nome="imagemMais" tamanho={28} className="text-acento" />
          <span className="font-display text-base font-bold text-tinta">Usar uma imagem ou logo</span>
          <span className="max-w-xs text-xs text-suave">SVG, PNG, JPG ou WebP, de preferência quadrada. Ela vira uma camada: dá para recortar, mover e mudar o tamanho.</span>
        </label>
        <button type="button" onClick={aoBranco} className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-cartao)] border border-borda bg-superficie-2 px-5 py-7 text-center hover:border-borda-forte" data-favicon-do-zero="">
          <Icone nome="pincel" tamanho={28} className="text-acento" />
          <span className="font-display text-base font-bold text-tinta">Começar do zero</span>
          <span className="max-w-xs text-xs text-suave">Fundo, ícones, letras, formas e desenho à mão, em camadas.</span>
        </button>
      </div>
      <div className="cartao flex flex-col gap-2 p-4">
        <p className="text-sm font-semibold text-tinta">Ou parta de um modelo</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {MODELOS.map((mod) => (
            <button key={mod.id} type="button" onClick={() => aoModelo(mod)} data-modelo-inicio={mod.id} className="group flex flex-col items-center gap-1 rounded-lg border border-borda p-1.5 hover:border-borda-forte" title={mod.nome}>
              <span className="xadrez grid aspect-square w-full place-items-center rounded-md">{minis[mod.id] ? <Miniatura fonte={minis[mod.id]} className="size-3/4" /> : null}</span>
              <span className="w-full truncate text-center text-[11px] font-semibold text-suave group-hover:text-tinta">{mod.nome}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
