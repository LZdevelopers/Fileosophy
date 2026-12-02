/* Painéis do modo favicon: Ícone (fundo), Biblioteca (ícones, modelos, símbolos, cores) e Exportar. */
import { useEffect, useMemo, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { Aviso, Botao, Caixa, Deslizante, Entrada, Progresso } from '../../../componentes/ui'
import { Resultados } from '../../../componentes/ferramenta/Resultados'
import { renderizarDocumento } from '../_editor/documento'
import { Painel, useTopico } from '../_editor/painel'
import { Bloqueavel, Escolhas, Miniatura } from '../_editor/paineis'
import { CATEGORIAS_ICONES } from './icones'
import { DEGRADES, MODELOS, PADRAO_FUNDO_ICONE, PALETAS, SIMBOLOS } from './biblioteca'
import { LADO_DOC, TAMANHOS_FAVICON, USO_TAMANHO, svgDoIcone } from './motor'

/* ─── Ícone: o fundo ────────────────────────────────────────────────────── */

export function PainelIcone({ cab, cfg, aoMudar }) {
  const c = { ...PADRAO_FUNDO_ICONE, ...cfg }
  const tipo = cfg ? c.tipo : 'transparente'
  const m = (d) => aoMudar({ ...c, ...d })
  return (
    <Painel {...cab}>
      <Escolhas
        rotulo="Fundo do ícone"
        atributo="data-fundo-icone"
        valor={tipo}
        aoMudar={(v) => (v === 'transparente' ? aoMudar(null) : m({ tipo: v }))}
        colunas={3}
        opcoes={[
          ['transparente', 'Transparente'],
          ['cor', 'Cor'],
          ['degrade', 'Degradê'],
        ]}
      />
      <Bloqueavel ativo={Boolean(cfg)}>
        <Escolhas
          rotulo="Forma do fundo"
          atributo="data-forma-fundo"
          valor={c.forma}
          aoMudar={(v) => m({ forma: v })}
          colunas={3}
          opcoes={[
            ['quadrado', 'Quadrado', 'retangulo'],
            ['arredondado', 'Arredondado', 'retanguloArredondado'],
            ['circulo', 'Círculo', 'circulo'],
          ]}
        />
        {c.forma === 'arredondado' ? <Deslizante rotulo="Arredondamento" valor={c.raio} aoMudar={(v) => m({ raio: v })} min={0} max={100} formatar={(v) => `${v}%`} /> : null}
        <SeletorCor valor={c.cor1} aoMudar={(v) => m({ cor1: v })} rotulo={tipo === 'degrade' ? 'Cor inicial' : 'Cor do fundo'} />
        <Bloqueavel ativo={tipo === 'degrade'}>
          <SeletorCor valor={c.cor2} aoMudar={(v) => m({ cor2: v })} rotulo="Cor final" />
          <Deslizante rotulo="Direção" valor={c.angulo} aoMudar={(v) => m({ angulo: v })} min={0} max={360} passo={5} formatar={(v) => `${v}°`} />
          <div className="flex flex-wrap gap-1.5" aria-label="Degradês prontos">
            {DEGRADES.map(([a, b]) => (
              <button key={a + b} type="button" onClick={() => m({ tipo: 'degrade', cor1: a, cor2: b })} className="size-8 rounded-md border border-borda" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} title={`${a} → ${b}`} aria-label={`Degradê ${a} para ${b}`} data-degrade-pronto="" />
            ))}
          </div>
        </Bloqueavel>
        <Caixa rotulo="Borda" marcado={c.borda} aoMudar={(v) => m({ borda: v })} />
        <Bloqueavel ativo={c.borda}>
          <SeletorCor valor={c.corBorda} aoMudar={(v) => m({ corBorda: v })} rotulo="Cor da borda" />
          <Deslizante rotulo="Espessura da borda" valor={c.espBorda} aoMudar={(v) => m({ espBorda: v })} min={2} max={80} formatar={(v) => `${Math.round((v / LADO_DOC) * 100)}%`} />
        </Bloqueavel>
      </Bloqueavel>
      <p className="text-xs text-fraca">O fundo é uma camada (“Fundo do ícone”): fica sempre embaixo e dá para mudar aqui a qualquer momento. Transparente: o ícone some no fundo da aba.</p>
    </Painel>
  )
}

/* ─── Biblioteca ────────────────────────────────────────────────────────── */

const TOPICOS_BIBLIOTECA = [
  { id: 'icones', rotulo: 'Ícones', icone: 'estrela', titulo: 'Ícones prontos' },
  { id: 'modelos', rotulo: 'Modelos', icone: 'galeria', titulo: 'Favicons prontos para personalizar' },
  { id: 'simbolos', rotulo: 'Símbolos', icone: 'hash', titulo: 'Símbolos e emojis' },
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

export function PainelBiblioteca({ cab, opIcone, setOpIcone, iconeSel, aoMudarIcone, aoAdicionarIcone, aoSimbolo, aoModelo, aoCor, alvoCor }) {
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
          {iconeSel ? (
            <p className="rounded-lg border border-acento/40 bg-acento/10 p-2 text-xs text-tinta" data-icone-selecionado="">
              Mudando o ícone selecionado (<strong>{iconeSel.icone.id}</strong>). Clique num ícone abaixo para adicionar outro.
            </p>
          ) : null}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <SeletorCor valor={op.cor} aoMudar={(v) => mudarOp({ cor: v })} rotulo="Cor do ícone" />
            <Caixa rotulo="Cheio" marcado={op.preenchido} aoMudar={(v) => mudarOp({ preenchido: v })} />
          </div>
          <Deslizante rotulo="Espessura do traço" valor={op.espessura} aoMudar={(v) => mudarOp({ espessura: v })} min={0.5} max={3.5} passo={0.25} formatar={(v) => v.toLocaleString('pt-BR')} />
          <Entrada rotulo="Procurar (em inglês: star, heart, code…)" valor={busca} aoMudar={setBusca} placeholder="star" />
          {!busca ? (
            <div className="flex shrink-0 flex-wrap gap-1.5">
              {CATEGORIAS_ICONES.map((c) => (
                <button key={c.id} type="button" onClick={() => setCat(c.id)} aria-pressed={cat === c.id} data-categoria-icone={c.id} className={`h-7 rounded-full border px-2.5 text-xs font-semibold transition-colors ${cat === c.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}>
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
                dangerouslySetInnerHTML={{ __html: svgDoIcone(i.dados, { cor: 'currentColor', espessura: op.espessura, preenchido: op.preenchido }) }}
              />
            ))}
          </div>
          {!icones.length ? <p className="text-xs text-fraca">Nenhum ícone com esse nome.</p> : null}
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
      {topico === 'simbolos' ? (
        <>
          <p className="text-xs text-fraca">Entra como texto: dá para mudar cor, fonte, contorno e sombra depois.</p>
          <div className="grid grid-cols-6 gap-1.5">
            {SIMBOLOS.map((s) => (
              <button key={s} type="button" onClick={() => aoSimbolo(s)} data-simbolo={s} className="grid aspect-square place-items-center rounded-lg border border-borda text-xl text-tinta transition-colors hover:border-acento hover:bg-acento/10">
                {s}
              </button>
            ))}
          </div>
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

/* ─── Exportar ──────────────────────────────────────────────────────────── */

export const PADRAO_EXPORTAR = { lados: [16, 32, 48, 180, 192, 512], extras: [], nome: '', curto: '', tema: '#ffffff', fundoApp: '#ffffff' }

export function PainelExportar({ cab, o, mudarO, gerar, tarefa, html, motivoSvg }) {
  const [extra, setExtra] = useState('')
  const [copiado, setCopiado] = useState(false)
  const processando = tarefa.fase === 'processando'
  const alternar = (l) => mudarO({ lados: o.lados.includes(l) ? o.lados.filter((x) => x !== l) : [...o.lados, l].sort((a, b) => a - b) })
  return (
    <Painel
      {...cab}
      rodape={
        processando ? (
          <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
        ) : (
          <Botao tamanho="g" icone="magica" onClick={gerar} data-gerar-favicon="">
            Gerar favicon
          </Botao>
        )
      }
    >
      {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}
      {tarefa.fase === 'pronto' && tarefa.resultado ? (
        <div className="-mx-4 flex flex-col gap-3" data-favicon-pronto="">
          <Resultados itens={tarefa.resultado} duracao={tarefa.duracao} nomeZip="favicon.zip" aoAjustar={tarefa.reiniciar} rotuloNovo="Gerar de novo" />
          <section className="mx-4 flex flex-col gap-2 rounded-lg border border-borda p-3">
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
            <pre className="overflow-x-auto rounded-md bg-fundo-suave p-2.5 font-mono text-[11px] leading-relaxed text-texto">{html}</pre>
            <p className="text-xs text-fraca">Coloque os arquivos na raiz do site (a mesma pasta do index.html). O ZIP já traz estas linhas em favicon-head.html.</p>
          </section>
        </div>
      ) : null}
      <div className={processando ? 'pointer-events-none flex flex-col gap-4 opacity-60' : 'flex flex-col gap-4'}>
        <div className="flex flex-col gap-1.5" role="group" aria-label="Tamanhos">
          <span className="text-xs font-semibold tracking-wide text-fraca uppercase">Tamanhos</span>
          {TAMANHOS_FAVICON.map((l) => (
            <label key={l} className="flex cursor-pointer items-center gap-2 text-sm" data-tamanho-favicon={l}>
              <input type="checkbox" checked={o.lados.includes(l) || l <= 48} disabled={l <= 48} onChange={() => alternar(l)} className="size-4 accent-[var(--color-marca)]" />
              <span className="w-16 font-semibold text-tinta tabular-nums">
                {l} × {l}
              </span>
              <span className="truncate text-xs text-fraca">{USO_TAMANHO[l]}</span>
            </label>
          ))}
          <p className="text-xs text-fraca">16, 32 e 48 px vão sempre (estão dentro do favicon.ico).</p>
        </div>
        <div className="flex items-end gap-2">
          <Entrada rotulo="Tamanho personalizado (px)" valor={extra} aoMudar={(v) => setExtra(v.replace(/\D/g, '').slice(0, 4))} placeholder="96" inputMode="numeric" />
          <Botao
            variante="secundario"
            tamanho="p"
            onClick={() => {
              const n = Number(extra)
              if (n >= 8 && n <= 2048 && !o.extras.includes(n)) mudarO({ extras: [...o.extras, n].sort((a, b) => a - b) })
              setExtra('')
            }}
            disabled={!(Number(extra) >= 8 && Number(extra) <= 2048)}
            data-adicionar-tamanho=""
          >
            Adicionar
          </Botao>
        </div>
        {o.extras.length ? (
          <div className="flex flex-wrap gap-1.5">
            {o.extras.map((l) => (
              <button key={l} type="button" onClick={() => mudarO({ extras: o.extras.filter((x) => x !== l) })} className="flex h-7 items-center gap-1 rounded-full border border-borda px-2.5 text-xs font-semibold text-suave hover:text-tinta" title="Tirar">
                {l} px <Icone nome="fechar" tamanho={11} />
              </button>
            ))}
          </div>
        ) : null}
        <Entrada rotulo="Nome do site" valor={o.nome} aoMudar={(v) => mudarO({ nome: v })} placeholder="Meu site" maxLength={60} />
        <Entrada rotulo="Nome curto (tela inicial)" valor={o.curto} aoMudar={(v) => mudarO({ curto: v })} placeholder="Até 12 letras" maxLength={12} />
        <SeletorCor valor={o.fundoApp} aoMudar={(v) => mudarO({ fundoApp: v })} rotulo="Fundo no iPhone e no Android (onde for transparente)" />
        <SeletorCor valor={o.tema} aoMudar={(v) => mudarO({ tema: v })} rotulo="Cor do tema (barra do navegador no celular)" />
        <p className={`rounded-lg border p-2.5 text-xs ${motivoSvg ? 'border-borda text-fraca' : 'border-acento/40 bg-acento/10 text-tinta'}`} data-svg-favicon={motivoSvg ? 'nao' : 'sim'}>
          {motivoSvg ? `Sem favicon.svg: ${motivoSvg}. Os PNG e o ICO saem iguais à prévia.` : 'Inclui favicon.svg (vetorial: fica nítido em qualquer tamanho).'}
        </p>
      </div>
    </Painel>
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
