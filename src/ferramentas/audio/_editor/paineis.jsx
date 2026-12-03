import { useCallback, useEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { Aviso, Botao, Caixa, Deslizante, Segmentado, Seletor } from '../../../componentes/ui'
import { CampoTempo, Velocidade, tempo } from '../../../componentes/editor/Comum'
import { formatarDuracao } from '../../../nucleo/arquivos'
import { AcaoRapida, Painel, useTopico } from '../../imagem/_editor/painel'
import { Cadeia, EditorEq, Medidor } from './cadeia.jsx'
import { EFEITOS, LISTA_EFEITOS, PRESETS_EQ, PRESETS_LIMPEZA, PRESETS_VOZ, cadeiaDoPreset, novoEfeito, padraoDe } from './efeitos.js'
import { CANAIS, clipesDaFaixa, comprimento, crossfade, fimDe, mudarClipe, novaFaixa, novoId, volumeNoTrecho } from './projeto.js'
import { CORES } from './linha.jsx'

const sinal = (v, casas = 1) => `${v > 0 ? '+' : ''}${v.toLocaleString('pt-BR', { maximumFractionDigits: casas })}`
const limitar = (v, a, b) => Math.min(Math.max(v, a), b)

/** Grade de botões de ação (ícone + nome). */
function Acoes({ itens, colunas = 3 }) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
      {itens.filter(Boolean).map((a) => (
        <button
          key={a.rotulo}
          type="button"
          onClick={a.acao}
          disabled={a.desativado}
          title={a.dica ?? a.rotulo}
          className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[0.6875rem] leading-tight font-semibold transition-colors disabled:opacity-35 ${a.perigo ? 'border-borda text-suave hover:border-perigo/40 hover:bg-perigo-suave hover:text-perigo' : 'border-borda text-suave hover:border-borda-forte hover:bg-superficie-2 hover:text-tinta'}`}
          data-acao={a.id ?? a.rotulo}
        >
          <Icone nome={a.icone} tamanho={17} />
          <span className="w-full truncate text-center">{a.rotulo}</span>
          {a.atalho ? <kbd className="font-sans text-[0.625rem] font-normal text-fraca">{a.atalho}</kbd> : null}
        </button>
      ))}
    </div>
  )
}

/** Subir/descer (listas). */
function Seta({ para, rotulo, ...props }) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} className="grid size-8 shrink-0 place-items-center rounded-lg text-suave transition-colors hover:bg-superficie-2 hover:text-tinta disabled:pointer-events-none disabled:opacity-40" {...props}>
      <Icone nome="setaBaixo" tamanho={15} className={para === 'cima' ? 'rotate-180' : ''} />
    </button>
  )
}

function Titulo({ children, direita }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h3 className="text-xs font-semibold tracking-wide text-fraca uppercase">{children}</h3>
      {direita}
    </div>
  )
}

/** Número com deslizante e campo (para valores exatos). */
function Numero({ rotulo, valor, aoMudar, min, max, passo = 1, unidade = '', padrao, casas = 2, dica }) {
  const [texto, setTexto] = useState(null)
  const fixar = (v) => aoMudar(limitar(Math.round(v / passo) * passo, min, max))
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.8125rem] font-semibold text-tinta">{rotulo}</span>
        <span className="flex items-center gap-1">
          <input
            inputMode="decimal"
            value={texto ?? valor.toLocaleString('pt-BR', { maximumFractionDigits: casas })}
            onFocus={(e) => {
              setTexto(valor.toLocaleString('pt-BR', { maximumFractionDigits: casas }))
              e.currentTarget.select()
            }}
            onChange={(e) => setTexto(e.target.value)}
            onBlur={() => {
              const v = Number(String(texto ?? '').replace(',', '.').replace('−', '-'))
              if (Number.isFinite(v)) fixar(v)
              setTexto(null)
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label={rotulo}
            className="h-7 w-16 rounded-md border border-borda-forte bg-superficie px-1.5 text-right text-xs font-semibold text-tinta tabular-nums focus:border-acento focus:outline-none"
          />
          <span className="w-8 text-xs text-fraca">{unidade}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
        onDoubleClick={padrao === undefined ? undefined : () => aoMudar(padrao)}
        title={padrao === undefined ? undefined : 'Clique duas vezes para voltar ao padrão'}
        aria-label={`${rotulo} (deslizante)`}
        className="deslizante"
        style={{ '--preenchido': `${((valor - min) / (max - min)) * 100}%` }}
      />
      {dica ? <p className="text-xs text-fraca">{dica}</p> : null}
    </div>
  )
}

function SemClipe({ ed, texto = 'Clique num clipe na linha do tempo para ajustá-lo.' }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-borda px-4 py-6 text-center">
      <Icone nome="onda" tamanho={22} className="text-fraca" />
      <p className="text-xs text-fraca">{texto}</p>
      {ed.projeto.clipes.length ? null : (
        <Botao tamanho="p" variante="secundario" icone="arquivoMais" onClick={ed.escolher}>
          Escolher áudio
        </Botao>
      )}
    </div>
  )
}

function OuvirBotao({ ed, rotulo = 'Ouvir' }) {
  return (
    <Botao variante="secundario" tamanho="p" icone={ed.tocando ? 'pausa' : 'fones'} onClick={() => (ed.tocando ? ed.pausar() : ed.ouvir())} disabled={!ed.projeto.clipes.length}>
      {ed.tocando ? 'Pausar' : rotulo}
    </Botao>
  )
}

/* ─── Editar ──────────────────────────────────────────────────────────────── */

function PainelEditar({ ed }) {
  const itens = [
    { id: 'trecho', rotulo: 'Trecho', icone: 'selecao' },
    { id: 'clipe', rotulo: 'Clipe', icone: 'onda' },
    { id: 'silencio', rotulo: 'Silêncio', icone: 'semAudio' },
    { id: 'juntar', rotulo: 'Juntar', icone: 'juntar' },
  ]
  const [topico, setTopico] = useTopico('editar', itens)
  const [espaco, setEspaco] = useState(1)
  const [silencio, setSilencio] = useState({ modo: 'pontas', limiar: -45, minimo: 0.5 })
  const [vezes, setVezes] = useState(2)
  const [cruzar, setCruzar] = useState(1)
  const { sel, temSel, clipe } = ed
  const proximo = clipe ? clipesDaFaixa(ed.projeto, clipe.faixa).find((c) => c.id !== clipe.id && c.inicio >= clipe.inicio && c.inicio <= fimDe(clipe) + 30) : null
  const lista = ed.faixa ? clipesDaFaixa(ed.projeto, ed.faixa.id) : []

  /** Troca a ordem de dois clipes vizinhos da faixa (a sequência continua colada). */
  const trocar = (i, d) => {
    const j = i + d
    if (j < 0 || j >= lista.length) return
    const ordem = [...lista]
    ;[ordem[i], ordem[j]] = [ordem[j], ordem[i]]
    let t = Math.min(lista[i].inicio, lista[j].inicio)
    const novos = new Map()
    for (const c of ordem.slice(Math.min(i, j), Math.max(i, j) + 1)) {
      novos.set(c.id, t)
      t += comprimento(c)
    }
    ed.mudar((p) => ({ ...p, clipes: p.clipes.map((c) => (novos.has(c.id) ? { ...c, inicio: novos.get(c.id) } : c)) }))
  }

  return (
    <Painel icone="cortar" titulo="Editar" dica="Cortes, cópias, silêncio e a ordem dos áudios" topicos={{ itens, valor: topico, aoMudar: setTopico, chave: 'editar' }}>
      {topico === 'trecho' ? (
        <>
          <p className="text-xs text-fraca">
            {temSel ? (
              <>
                Selecionado: <strong className="text-tinta tabular-nums">{tempo(sel.a)}</strong> a <strong className="text-tinta tabular-nums">{tempo(sel.b)}</strong> ({formatarDuracao(sel.b - sel.a)}) em {sel.faixas.length} faixa{sel.faixas.length > 1 ? 's' : ''}.
              </>
            ) : (
              'Arraste na onda para selecionar um trecho (Shift estende; arraste para cima/baixo para pegar várias faixas). Teclas I e O marcam início e fim no cursor.'
            )}
          </p>
          <Acoes
            itens={[
              { rotulo: 'Cortar', icone: 'cortar', atalho: 'Ctrl X', acao: ed.cortar, desativado: !temSel && !clipe },
              { rotulo: 'Copiar', icone: 'copiar', atalho: 'Ctrl C', acao: ed.copiar, desativado: !temSel && !clipe },
              { rotulo: 'Colar', icone: 'colarTrecho', atalho: 'Ctrl V', acao: ed.colar, desativado: !ed.temCopia, dica: 'Cola no cursor, abrindo espaço' },
              { rotulo: 'Apagar', icone: 'apagar', atalho: 'Del', acao: () => ed.apagar(), desativado: !temSel && !clipe, perigo: true, dica: 'Tira o trecho e junta o que sobra' },
              { rotulo: 'Silenciar', icone: 'semAudio', atalho: 'Shift Del', acao: () => ed.apagar({ fechar: false }), desativado: !temSel, dica: 'Tira o som do trecho, sem mexer no resto' },
              { rotulo: 'Dividir', icone: 'separar', atalho: 'S', acao: ed.dividirAqui, dica: temSel ? 'Divide os clipes nas pontas da seleção' : 'Divide o clipe no cursor' },
              { rotulo: 'Duplicar', icone: 'duplicar', atalho: 'Ctrl D', acao: ed.duplicar, desativado: !temSel && !clipe },
              { rotulo: 'Manter só', icone: 'recortar', acao: ed.manterSo, desativado: !temSel, dica: 'Corta fora tudo que não está selecionado' },
              { rotulo: 'Tudo', icone: 'selecao', atalho: 'Ctrl A', acao: () => ed.setSel({ a: 0, b: Math.max(ed.duracao, 0.01), faixas: ed.projeto.faixas.map((f) => f.id) }), desativado: !ed.duracao },
            ]}
          />
          <div className="flex flex-col gap-2">
            <Titulo>Inserir silêncio no cursor</Titulo>
            <div className="flex items-end gap-2">
              <CampoTempo rotulo="Duração" valor={espaco} aoMudar={(v) => setEspaco(limitar(v, 0.01, 3600))} />
              <Botao variante="secundario" tamanho="p" className="h-9" icone="mais" onClick={() => ed.inserirSilencio(espaco)}>
                Inserir em {tempo(ed.cursor)}
              </Botao>
            </div>
          </div>
        </>
      ) : null}

      {topico === 'clipe' ? (
        clipe ? (
          <>
            <div className="rounded-xl bg-superficie-2 px-3 py-2.5 text-xs text-suave">
              <p className="truncate font-semibold text-tinta">{ed.fontes.get(clipe.fonte)?.nome ?? 'Áudio'}</p>
              <p className="tabular-nums">
                Na linha do tempo: {tempo(clipe.inicio)} → {tempo(fimDe(clipe))} ({formatarDuracao(comprimento(clipe))})
              </p>
              <p className="tabular-nums">
                Do original: {tempo(clipe.de)} → {tempo(clipe.de + clipe.dur)}
              </p>
            </div>
            <div className="flex items-end gap-2">
              <CampoTempo rotulo="Começa em" valor={clipe.inicio} aoMudar={(v) => ed.mudar((p) => mudarClipe(p, clipe.id, { inicio: Math.max(0, v) }))} />
              <Caixa className="pb-2" rotulo="Tocar de trás para frente" marcado={clipe.inverter} aoMudar={(v) => ed.mudar((p) => mudarClipe(p, clipe.id, { inverter: v }))} />
            </div>
            <Seletor rotulo="Canais" valor={clipe.canais} aoMudar={(v) => ed.mudar((p) => mudarClipe(p, clipe.id, { canais: v }))} opcoes={CANAIS} dica={ed.fontes.get(clipe.fonte)?.nCanais === 1 ? 'Este áudio é mono: os dois lados tocam igual.' : 'Mono soma os dois lados; dá para usar um lado só ou trocá-los.'} />
            <div className="flex flex-col gap-2">
              <Titulo>Repetir (loop)</Titulo>
              <div className="flex items-end gap-2">
                <Numero rotulo="Vezes" valor={vezes} aoMudar={setVezes} min={2} max={64} passo={1} casas={0} />
                <Botao
                  variante="secundario"
                  tamanho="p"
                  icone="repetir"
                  onClick={() =>
                    ed.mudar((p) => {
                      const c = p.clipes.find((x) => x.id === clipe.id)
                      const comp = comprimento(c)
                      const total = comp * (vezes - 1)
                      // Abre espaço depois do clipe e põe as cópias coladas.
                      const fim = fimDe(c)
                      const outros = p.clipes.map((x) => (x.faixa === c.faixa && x.id !== c.id && x.inicio >= fim - 1e-4 ? { ...x, inicio: x.inicio + total } : x))
                      const copias = Array.from({ length: vezes - 1 }, (_, k) => ({ ...c, id: novoId('c'), inicio: fim + comp * k, efeitos: c.efeitos.map((e) => ({ ...e, id: novoId('e'), p: { ...e.p } })) }))
                      return { ...p, clipes: [...outros, ...copias] }
                    })
                  }
                >
                  Repetir
                </Botao>
              </div>
            </div>
            {proximo ? (
              <div className="flex flex-col gap-2">
                <Titulo>Crossfade com o próximo</Titulo>
                <Deslizante rotulo="Duração" valor={cruzar} aoMudar={setCruzar} min={0.1} max={10} passo={0.1} formatar={(v) => `${v.toLocaleString('pt-BR')} s`} />
                <Botao variante="secundario" tamanho="p" icone="juntar" onClick={() => ed.mudar((p) => crossfade(p, clipe.id, proximo.id, cruzar))}>
                  Sobrepor com crossfade
                </Botao>
                <p className="text-xs text-fraca">O próximo clipe (e o que vem depois) anda para trás; na sobreposição um some enquanto o outro entra, sem queda de volume.</p>
              </div>
            ) : null}
            <Botao
              variante="secundario"
              tamanho="p"
              icone="novaFaixa"
              onClick={() =>
                ed.mudar((p) => {
                  const nf = novaFaixa(p)
                  return { ...p, faixas: [...p.faixas, nf], clipes: p.clipes.map((c) => (c.id === clipe.id ? { ...c, faixa: nf.id } : c)) }
                })
              }
            >
              Levar para uma faixa nova
            </Botao>
          </>
        ) : (
          <SemClipe ed={ed} />
        )
      ) : null}

      {topico === 'silencio' ? (
        <>
          <p className="text-xs text-fraca">Acha as pausas pelo volume e tira da {ed.temSel ? 'seleção' : `faixa “${ed.faixa?.nome ?? ''}”`}. O que vem depois anda para trás.</p>
          <Segmentado
            valor={silencio.modo}
            aoMudar={(v) => setSilencio((s) => ({ ...s, modo: v }))}
            opcoes={[
              { valor: 'pontas', rotulo: 'Início e fim' },
              { valor: 'tudo', rotulo: 'Todas as pausas' },
            ]}
          />
          <Deslizante rotulo="Conta como silêncio" valor={silencio.limiar} aoMudar={(v) => setSilencio((s) => ({ ...s, limiar: v }))} min={-70} max={-20} formatar={(v) => `abaixo de ${v} dB`} />
          {silencio.modo === 'tudo' ? <Deslizante rotulo="Pausa mínima" valor={silencio.minimo} aoMudar={(v) => setSilencio((s) => ({ ...s, minimo: v }))} min={0.2} max={5} passo={0.1} formatar={(v) => `${v.toLocaleString('pt-BR')} s`} /> : null}
          <Botao icone="semAudio" onClick={() => ed.removerSilencio(silencio)} disabled={!ed.projeto.clipes.length}>
            Remover silêncio
          </Botao>
          <p className="text-xs text-fraca">Nas pausas do meio fica um respiro de 0,1 s de cada lado (a fala não fica cortada). Ctrl+Z desfaz.</p>
        </>
      ) : null}

      {topico === 'juntar' ? (
        <>
          <p className="text-xs text-fraca">Abra mais áudios: em sequência na faixa (juntar) ou cada um numa faixa (para tocar junto e mixar). Também dá para arrastar arquivos direto para uma faixa.</p>
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="secundario" tamanho="p" icone="juntar" onClick={ed.escolher}>
              Em sequência
            </Botao>
            <Botao
              variante="secundario"
              tamanho="p"
              icone="faixas"
              onClick={() => {
                const el = document.createElement('input')
                el.type = 'file'
                el.multiple = true
                el.accept = document.getElementById('entrada-audio-editor')?.accept ?? 'audio/*'
                el.onchange = () => ed.adicionarArquivos(el.files, { separadas: true, t: ed.cursor })
                el.click()
              }}
            >
              Em faixas
            </Botao>
          </div>
          {lista.length > 1 ? (
            <div className="flex flex-col gap-2">
              <Titulo>Ordem na faixa “{ed.faixa.nome}”</Titulo>
              <ol className="flex flex-col gap-1" aria-label="Ordem dos clipes">
                {lista.map((c, i) => (
                  <li key={c.id} className={`flex h-9 items-center gap-1 rounded-lg border pr-1 pl-2.5 text-xs ${c.id === ed.clipe?.id ? 'border-acento' : 'border-borda'}`}>
                    <span className="w-4 font-bold text-fraca tabular-nums">{i + 1}</span>
                    <button type="button" onClick={() => ed.setClipeSel(c.id)} className="min-w-0 flex-1 truncate text-left font-medium text-tinta" title={ed.fontes.get(c.fonte)?.nome}>
                      {ed.fontes.get(c.fonte)?.nome ?? 'Áudio'} <span className="text-fraca tabular-nums">· {tempo(comprimento(c))}</span>
                    </button>
                    <Seta para="cima" rotulo="Mover para antes" onClick={() => trocar(i, -1)} disabled={i === 0} />
                    <Seta para="baixo" rotulo="Mover para depois" onClick={() => trocar(i, 1)} disabled={i === lista.length - 1} />
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Volume ──────────────────────────────────────────────────────────────── */

function PainelVolume({ ed }) {
  const itens = [
    { id: 'clipe', rotulo: 'Clipe', icone: 'onda' },
    { id: 'trecho', rotulo: 'Trecho', icone: 'selecao' },
    { id: 'normalizar', rotulo: 'Normalizar', icone: 'normalizar' },
  ]
  const [topico, setTopico] = useTopico('volume', itens)
  const [db, setDb] = useState(-6)
  const [norma, setNorma] = useState({ tipo: 'pico', lufs: -16, pico: -1 })
  const { clipe, temSel, sel } = ed
  const comp = clipe ? comprimento(clipe) : 0
  const maxFade = Math.max(0.1, Math.min(30, Math.floor(comp * 10) / 10))
  const mudarC = (m) => ed.mudar((p) => mudarClipe(p, clipe.id, m))

  return (
    <Painel icone="volume" titulo="Volume" dica="Ganho, fades, volume de trechos e normalização" topicos={{ itens, valor: topico, aoMudar: setTopico, chave: 'volume' }} rodape={<OuvirBotao ed={ed} />}>
      {topico === 'clipe' ? (
        clipe ? (
          <>
            <Numero rotulo="Ganho do clipe" valor={clipe.ganho} aoMudar={(v) => mudarC({ ganho: v })} min={-40} max={24} passo={0.5} unidade="dB" padrao={0} casas={1} />
            <Numero rotulo="Fade in" valor={Math.min(clipe.fadeIn, maxFade)} aoMudar={(v) => mudarC({ fadeIn: v })} min={0} max={maxFade} passo={0.05} unidade="s" padrao={0} />
            <Numero rotulo="Fade out" valor={Math.min(clipe.fadeOut, maxFade)} aoMudar={(v) => mudarC({ fadeOut: v })} min={0} max={maxFade} passo={0.05} unidade="s" padrao={0} />
            <p className="text-xs text-fraca">A onda mostra o volume como vai soar. Clipes sobrepostos na mesma faixa fazem crossfade sozinhos (potência constante, sem buraco no volume).</p>
          </>
        ) : (
          <SemClipe ed={ed} />
        )
      ) : null}
      {topico === 'trecho' ? (
        temSel ? (
          <>
            <p className="text-xs text-fraca">
              Muda o volume só de {tempo(sel.a)} a {tempo(sel.b)} (linha amarela da faixa), com rampas curtas nas pontas.
            </p>
            <Numero rotulo="Volume do trecho" valor={db} aoMudar={setDb} min={-60} max={12} passo={0.5} unidade="dB" padrao={0} casas={1} />
            <Botao icone="volume" onClick={() => ed.mudar((p) => sel.faixas.reduce((q, f) => volumeNoTrecho(q, f, sel.a, sel.b, db), p))}>
              Aplicar no trecho
            </Botao>
            <div className="grid grid-cols-2 gap-2">
              <Botao variante="secundario" tamanho="p" onClick={() => ed.noAlvoDeClipes((c) => ({ fadeIn: comprimento(c), fadeOut: 0 }))}>
                Fade in no trecho
              </Botao>
              <Botao variante="secundario" tamanho="p" onClick={() => ed.noAlvoDeClipes((c) => ({ fadeOut: comprimento(c), fadeIn: 0 }))}>
                Fade out no trecho
              </Botao>
            </div>
          </>
        ) : (
          <p className="rounded-xl border border-dashed border-borda px-4 py-6 text-center text-xs text-fraca">Selecione um trecho na linha do tempo (arraste na onda) para mudar só o volume dele.</p>
        )
      ) : null}
      {topico === 'trecho' && ed.faixa?.envelope.length ? (
        <Botao variante="fantasma" tamanho="p" icone="redefinir" onClick={() => ed.acoesFaixa.mudar(ed.faixa.id, { envelope: [] })}>
          Tirar os volumes de trecho da faixa
        </Botao>
      ) : null}
      {topico === 'normalizar' ? (
        <>
          <p className="text-xs text-fraca">Mede o som de verdade e acerta o ganho {temSel ? 'dos clipes da seleção' : clipe ? 'do clipe escolhido' : `dos clipes da faixa “${ed.faixa?.nome ?? ''}”`}.</p>
          <Segmentado
            valor={norma.tipo}
            aoMudar={(v) => setNorma((n) => ({ ...n, tipo: v }))}
            opcoes={[
              { valor: 'pico', rotulo: 'Pico' },
              { valor: 'lufs', rotulo: 'Loudness (LUFS)' },
            ]}
          />
          {norma.tipo === 'lufs' ? <Numero rotulo="Loudness alvo" valor={norma.lufs} aoMudar={(v) => setNorma((n) => ({ ...n, lufs: v }))} min={-30} max={-8} passo={0.5} unidade="LUFS" casas={1} dica="−14 streaming · −16 podcast · −23 TV" /> : null}
          <Numero rotulo="Pico máximo" valor={norma.pico} aoMudar={(v) => setNorma((n) => ({ ...n, pico: v }))} min={-12} max={0} passo={0.1} unidade="dB" casas={1} />
          <Botao icone="normalizar" onClick={() => ed.normalizar(norma)} disabled={ed.ocupado || !ed.projeto.clipes.length}>
            Normalizar
          </Botao>
          <p className="text-xs text-fraca">Loudness pela norma ITU-R BS.1770 (a mesma do Spotify e do YouTube). Nunca passa do pico máximo.</p>
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Tempo e tom ─────────────────────────────────────────────────────────── */

function PainelTempo({ ed }) {
  const { clipe } = ed
  if (!clipe) {
    return (
      <Painel icone="velocidade" titulo="Tempo e tom" dica="Velocidade e tom independentes, por clipe">
        <SemClipe ed={ed} texto={ed.temSel ? 'Para mudar só um trecho, divida-o antes (tecla S) e clique no pedaço.' : undefined} />
      </Painel>
    )
  }
  const semitons = Math.trunc(clipe.tom)
  const cents = Math.round((clipe.tom - semitons) * 100)
  const tom = (st, ct) => ed.mudar((p) => mudarClipe(p, clipe.id, { tom: Math.round((st + ct / 100) * 100) / 100 }))
  const vel = (v) => ed.mudarVelocidade(clipe.id, { velocidade: limitar(v, 0.1, 10) })
  return (
    <Painel icone="velocidade" titulo="Tempo e tom" dica="Mude a velocidade sem mudar o tom, ou o tom sem mudar a duração" rodape={<OuvirBotao ed={ed} rotulo="Ouvir o clipe" />}>
      <Velocidade valor={clipe.velocidade} aoMudar={vel} />
      <div className="flex flex-wrap gap-1">
        {[0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 2].map((v) => (
          <button key={v} type="button" onClick={() => vel(v)} aria-pressed={clipe.velocidade === v} className={`h-7 rounded-full px-2.5 text-xs font-semibold tabular-nums transition-colors ${clipe.velocidade === v ? 'bg-marca text-sobre-marca' : 'bg-superficie-2 text-suave hover:text-tinta'}`}>
            {v.toLocaleString('pt-BR')}×
          </button>
        ))}
      </div>
      <div className="flex items-end gap-2">
        <CampoTempo rotulo="Duração" valor={comprimento(clipe)} aoMudar={(t) => t > 0 && vel(clipe.dur / t)} />
        <p className="pb-2 text-xs text-fraca">Original: {tempo(clipe.dur)}. Digite a duração que quer.</p>
      </div>
      <Caixa
        rotulo="Tom acompanha a velocidade (efeito fita)"
        dica={clipe.preservarTom ? 'Desligado: a velocidade muda sem mudar o tom (time-stretch).' : 'Ligado: mais rápido fica mais agudo, como fita ou disco.'}
        marcado={!clipe.preservarTom}
        aoMudar={(v) => ed.mudar((p) => mudarClipe(p, clipe.id, { preservarTom: !v }))}
      />
      <div className="flex flex-col gap-3">
        <Titulo direita={clipe.tom ? <button type="button" onClick={() => tom(0, 0)} className="text-xs font-semibold text-suave hover:text-tinta">Zerar</button> : null}>Tom</Titulo>
        <Numero rotulo="Semitons" valor={semitons} aoMudar={(v) => tom(v, cents)} min={-24} max={24} passo={1} unidade="st" padrao={0} casas={0} />
        <Numero rotulo="Cents (ajuste fino)" valor={cents} aoMudar={(v) => tom(semitons, v)} min={-99} max={99} passo={1} unidade="ct" padrao={0} casas={0} />
        <p className="text-xs text-fraca">
          {clipe.tom ? `${sinal(clipe.tom, 2)} semitons: ` : ''}12 semitons = uma oitava. A duração não muda. Para a voz não ficar “de esquilo”, use “Mudar tom” em Voz, que mantém os formantes.
        </p>
      </div>
    </Painel>
  )
}

/* ─── Efeitos: alvo, biblioteca, cadeia, presets ──────────────────────────── */

const CHAVE_PRESETS = 'hipotetic:audio:presets'
function lerPresets() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_PRESETS) ?? '[]')
  } catch {
    return []
  }
}

/** Onde os efeitos entram: clipe, faixa ou o mestre (tudo); e "só no trecho". */
function Alvo({ ed, soTrecho, setSoTrecho }) {
  return (
    <div className="flex flex-col gap-2" data-alvo-efeitos="">
      <Segmentado
        rotulo="Aplicar em"
        valor={ed.alvo}
        aoMudar={ed.setAlvo}
        opcoes={[
          { valor: 'clipe', rotulo: 'Clipe', desativado: !ed.clipe },
          { valor: 'faixa', rotulo: 'Faixa' },
          { valor: 'mestre', rotulo: 'Tudo' },
        ]}
      />
      <p className="-mt-1 truncate text-xs text-fraca">
        {ed.alvo === 'clipe' ? `Clipe: ${ed.fontes.get(ed.clipe?.fonte)?.nome ?? ''}` : ed.alvo === 'faixa' ? `Faixa: ${ed.faixa?.nome ?? ''}` : 'Mestre: a mixagem inteira'}
        {ed.cadeiaAlvo.length ? ` · ${ed.cadeiaAlvo.length} efeito${ed.cadeiaAlvo.length > 1 ? 's' : ''}` : ''}
      </p>
      {ed.temSel ? <Caixa rotulo={`Só no trecho selecionado (${tempo(ed.sel.b - ed.sel.a)})`} dica="O trecho vira um clipe à parte com o efeito." marcado={soTrecho} aoMudar={setSoTrecho} /> : null}
    </div>
  )
}

function Biblioteca({ lista, aoEscolher }) {
  return (
    <div className="grid grid-cols-2 gap-1.5" data-biblioteca="">
      {lista.map((d) => (
        <button key={d.id} type="button" onClick={() => aoEscolher(d.id)} title={d.descricao} className="flex min-w-0 items-center gap-2 rounded-xl border border-borda px-2.5 py-2 text-left transition-colors hover:border-borda-forte hover:bg-superficie-2" data-adicionar-efeito={d.id}>
          <Icone nome={d.icone} tamanho={16} className="shrink-0 text-fraca" />
          <span className="min-w-0 truncate text-xs font-semibold text-tinta">{d.nome}</span>
        </button>
      ))}
    </div>
  )
}

/** Extras de um efeito na cadeia: o equalizador visual e a captura do ruído. */
function useExtras(ed) {
  return (ef) => {
    if (ef.tipo === 'eq') return <EditorEq p={{ ...padraoDe('eq'), ...ef.p }} aoMudar={(p) => ed.mudarCadeia(ed.cadeiaAlvo.map((x) => (x.id === ef.id ? { ...x, p } : x)))} analisador={ed.cliente.current?.analisador} tocando={ed.tocando} />
    if (ef.tipo === 'ruido') return <CapturaRuido ed={ed} ef={ef} />
    return null
  }
}

function CadeiaComPresets({ ed }) {
  const [presets, setPresets] = useState(lerPresets)
  const [nomeNovo, setNomeNovo] = useState('')
  const extra = useExtras(ed)
  const salvar = () => {
    const nome = nomeNovo.trim() || `Meu preset ${presets.length + 1}`
    const novo = { id: `u${Date.now().toString(36)}`, nome, cadeia: ed.cadeiaAlvo.map((e) => ({ tipo: e.tipo, p: e.p, ativo: e.ativo })) }
    const lista = [...presets, novo]
    localStorage.setItem(CHAVE_PRESETS, JSON.stringify(lista))
    setPresets(lista)
    setNomeNovo('')
  }
  return (
    <>
      <Cadeia cadeia={ed.cadeiaAlvo} aoMudar={ed.mudarCadeia} aberto={ed.efAberto} aoAbrir={ed.setEfAberto} extra={extra} vazio="Nenhum efeito aqui ainda. Escolha um na biblioteca." />
      {ed.cadeiaAlvo.length ? (
        <div className="flex items-end gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-[0.6875rem] font-semibold tracking-wide text-fraca uppercase">
            Salvar a cadeia como preset
            <input value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} placeholder="Nome do preset" maxLength={40} className="h-9 rounded-lg border border-borda-forte bg-superficie px-2.5 text-sm font-normal text-tinta normal-case focus:border-acento focus:outline-none" />
          </label>
          <Botao variante="secundario" tamanho="p" className="h-9" icone="salvar" onClick={salvar}>
            Salvar
          </Botao>
        </div>
      ) : null}
      {presets.length ? (
        <div className="flex flex-col gap-1.5">
          <Titulo>Meus presets</Titulo>
          {presets.map((pr) => (
            <div key={pr.id} className="flex items-center gap-1 rounded-lg border border-borda py-1 pr-1 pl-2.5">
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-tinta" title={pr.cadeia.map((x) => EFEITOS[x.tipo]?.nome).join(' → ')}>
                {pr.nome} <span className="font-normal text-fraca">· {pr.cadeia.length}</span>
              </span>
              <Botao variante="fantasma" tamanho="p" onClick={() => ed.adicionarEfeitos(pr.cadeia.filter((x) => EFEITOS[x.tipo]).map((x) => ({ ...novoEfeito(x.tipo, x.p), ativo: x.ativo !== false })), { substituir: true })}>
                Usar
              </Botao>
              <AcaoRapida
                icone="apagar"
                rotulo={`Apagar o preset ${pr.nome}`}
                perigo
                onClick={() => {
                  const lista = presets.filter((x) => x.id !== pr.id)
                  localStorage.setItem(CHAVE_PRESETS, JSON.stringify(lista))
                  setPresets(lista)
                }}
              />
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}

function PainelVoz({ ed }) {
  const n = ed.cadeiaAlvo.length
  const itens = [
    { id: 'presets', rotulo: 'Presets', icone: 'magica' },
    { id: 'efeitos', rotulo: 'Efeitos de voz', icone: 'microfoneVoz' },
    { id: 'cadeia', rotulo: n ? `Cadeia (${n})` : 'Cadeia', icone: 'faixas' },
  ]
  const [topico, setTopico] = useTopico('voz', itens)
  const [soTrecho, setSoTrecho] = useState(false)
  const adicionar = (tipo) => {
    ed.adicionarEfeitos([novoEfeito(tipo)], { soTrecho: soTrecho && ed.temSel })
    setTopico('cadeia')
  }
  return (
    <Painel icone="microfoneVoz" titulo="Voz" dica="Mude a voz: presets prontos ou efeitos combináveis" topicos={{ itens, valor: topico, aoMudar: setTopico, chave: 'voz' }} rodape={<OuvirBotao ed={ed} />}>
      <Alvo ed={ed} soTrecho={soTrecho} setSoTrecho={setSoTrecho} />
      {topico === 'presets' ? (
        <>
          <div className="grid grid-cols-2 gap-1.5" data-presets-voz="">
            {PRESETS_VOZ.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => {
                  ed.adicionarEfeitos(cadeiaDoPreset(pr), { substituir: true, soTrecho: soTrecho && ed.temSel })
                  if (!ed.tocando) setTimeout(ed.ouvir, 60)
                }}
                title={pr.cadeia.map((x) => EFEITOS[x.tipo]?.nome).join(' → ')}
                className="flex min-w-0 items-center gap-2 rounded-xl border border-borda px-2.5 py-2.5 text-left transition-colors hover:border-borda-forte hover:bg-superficie-2"
                data-preset-voz={pr.id}
              >
                <Icone nome={pr.icone} tamanho={17} className="shrink-0 text-acento" />
                <span className="min-w-0 truncate text-[0.8125rem] font-semibold text-tinta">{pr.rotulo}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-fraca">O preset troca os efeitos do alvo e já toca. Depois, ajuste cada parte em “Cadeia” ou compare com o botão A/B. Ctrl+Z desfaz.</p>
        </>
      ) : null}
      {topico === 'efeitos' ? <Biblioteca lista={LISTA_EFEITOS.filter((d) => d.categoria === 'voz' || d.voz)} aoEscolher={adicionar} /> : null}
      {topico === 'cadeia' ? <CadeiaComPresets ed={ed} /> : null}
    </Painel>
  )
}

function PainelEfeitos({ ed }) {
  const n = ed.cadeiaAlvo.length
  const itens = [
    { id: 'audio', rotulo: 'Efeitos', icone: 'efeitos' },
    { id: 'eq', rotulo: 'EQ e dinâmica', icone: 'compressor' },
    { id: 'cadeia', rotulo: n ? `Cadeia (${n})` : 'Cadeia', icone: 'faixas' },
  ]
  const [topico, setTopico] = useTopico('efeitos', itens)
  const [soTrecho, setSoTrecho] = useState(false)
  const adicionar = (tipo) => {
    ed.adicionarEfeitos([novoEfeito(tipo)], { soTrecho: soTrecho && ed.temSel })
    setTopico('cadeia')
  }
  return (
    <Painel icone="efeitos" titulo="Efeitos" dica="Biblioteca por categoria; a ordem da cadeia é a ordem do som" topicos={{ itens, valor: topico, aoMudar: setTopico, chave: 'efeitos' }} rodape={<OuvirBotao ed={ed} />}>
      <Alvo ed={ed} soTrecho={soTrecho} setSoTrecho={setSoTrecho} />
      {topico === 'audio' ? <Biblioteca lista={LISTA_EFEITOS.filter((d) => d.categoria === 'audio')} aoEscolher={adicionar} /> : null}
      {topico === 'eq' ? <Biblioteca lista={LISTA_EFEITOS.filter((d) => d.categoria === 'eq')} aoEscolher={adicionar} /> : null}
      {topico === 'cadeia' ? <CadeiaComPresets ed={ed} /> : null}
    </Painel>
  )
}

/* ─── EQ visual ───────────────────────────────────────────────────────────── */

function PainelEq({ ed }) {
  const [soTrecho, setSoTrecho] = useState(false)
  const ef = ed.cadeiaAlvo.find((x) => x.tipo === 'eq')
  const p = { ...padraoDe('eq'), ...(ef?.p ?? {}) }
  const mudarEq = (novo) => {
    if (ef) ed.mudarCadeia(ed.cadeiaAlvo.map((x) => (x.id === ef.id ? { ...x, p: novo } : x)))
    else ed.adicionarEfeitos([novoEfeito('eq', novo)], { soTrecho: soTrecho && ed.temSel })
  }
  return (
    <Painel
      icone="equalizador"
      titulo="Equalizador"
      dica="Arraste os pontos da curva; atrás, o espectro do que está tocando"
      acoes={ef ? <AcaoRapida icone={ef.ativo ? 'ver' : 'verNao'} rotulo={ef.ativo ? 'Desligar o EQ (comparar)' : 'Ligar o EQ'} onClick={() => ed.mudarCadeia(ed.cadeiaAlvo.map((x) => (x.id === ef.id ? { ...x, ativo: !x.ativo } : x)))} /> : null}
      rodape={<OuvirBotao ed={ed} />}
    >
      <Alvo ed={ed} soTrecho={soTrecho} setSoTrecho={setSoTrecho} />
      <div className="grid grid-cols-4 gap-1" data-presets-eq="">
        {PRESETS_EQ.map((pr) => (
          <button key={pr.id} type="button" onClick={() => mudarEq({ ...p, bandas: pr.bandas.map((b) => ({ ...b })), grafico: [...pr.grafico] })} className="rounded-lg border border-borda px-1 py-1.5 text-[0.6875rem] leading-tight font-semibold text-suave hover:border-borda-forte hover:bg-superficie-2 hover:text-tinta" data-preset-eq={pr.id}>
            {pr.rotulo}
          </button>
        ))}
      </div>
      <EditorEq p={p} aoMudar={mudarEq} analisador={ed.cliente.current?.analisador} tocando={ed.tocando} />
      {ef ? null : <p className="text-xs text-fraca">O equalizador entra na cadeia do alvo na primeira mudança.</p>}
    </Painel>
  )
}

/* ─── Limpeza ─────────────────────────────────────────────────────────────── */

/** Captura do perfil de ruído (trecho só de ruído ou automático). */
function CapturaRuido({ ed, ef }) {
  const [ocupado, setOcupado] = useState(false)
  const capturar = async (auto) => {
    const c = ed.clipe ?? ed.projeto.clipes.find((x) => x.faixa === ed.faixa?.id)
    if (!c) return ed.setAviso('Escolha um clipe para medir o ruído.')
    const a = !auto && ed.temSel ? Math.max(ed.sel.a, c.inicio) : c.inicio
    const b = !auto && ed.temSel ? Math.min(ed.sel.b, fimDe(c)) : fimDe(c)
    if (b - a < 0.1) return ed.setAviso('Selecione pelo menos 0,1 s em que só tem ruído (uma pausa).')
    setOcupado(true)
    try {
      const r = await ed.cliente.current.perfilRuido(c, a, b, auto)
      if (!r.perfil) ed.setAviso(auto ? 'Não deu para achar ruído: o áudio não tem pausas com ruído constante.' : 'Esse trecho é silêncio puro: não há ruído para medir.')
      else ed.mudarCadeia(ed.cadeiaAlvo.map((x) => (x.id === ef.id ? { ...x, p: { ...x.p, perfil: r.perfil } } : x)))
    } catch (e) {
      console.error(e)
      ed.setErro('Não foi possível medir o ruído.')
    } finally {
      setOcupado(false)
    }
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-superficie-2 p-2.5">
      <p className="text-xs text-suave">{ef.p.perfil ? 'Perfil do ruído capturado: a redução segue exatamente esse ruído.' : 'Sem perfil: o ruído é estimado sozinho, nas pausas (bom para chiado constante).'}</p>
      <div className="flex flex-wrap gap-1.5">
        <Botao tamanho="p" variante="secundario" onClick={() => capturar(false)} disabled={ocupado || !ed.temSel} title={ed.temSel ? 'Usa o trecho selecionado (só ruído)' : 'Selecione antes uma pausa só com ruído'}>
          Capturar da seleção
        </Botao>
        <Botao tamanho="p" variante="secundario" onClick={() => capturar(true)} disabled={ocupado}>
          Achar sozinho
        </Botao>
        {ef.p.perfil ? (
          <Botao tamanho="p" variante="fantasma" onClick={() => ed.mudarCadeia(ed.cadeiaAlvo.map((x) => (x.id === ef.id ? { ...x, p: { ...x.p, perfil: null } } : x)))}>
            Esquecer
          </Botao>
        ) : null}
      </div>
    </div>
  )
}

function PainelLimpeza({ ed }) {
  const n = ed.cadeiaAlvo.length
  const itens = [
    { id: 'rapido', rotulo: 'Rápido', icone: 'magica' },
    { id: 'ferramentas', rotulo: 'Ferramentas', icone: 'vassoura' },
    { id: 'cadeia', rotulo: n ? `Cadeia (${n})` : 'Cadeia', icone: 'faixas' },
  ]
  const [topico, setTopico] = useTopico('limpeza', itens)
  const [soTrecho, setSoTrecho] = useState(false)
  const adicionar = (lista) => {
    ed.adicionarEfeitos(lista, { soTrecho: soTrecho && ed.temSel })
    setTopico('cadeia')
  }
  return (
    <Painel icone="vassoura" titulo="Limpeza" dica="Ruído de fundo, zumbido, cliques e picos cortados" topicos={{ itens, valor: topico, aoMudar: setTopico, chave: 'limpeza' }} rodape={<OuvirBotao ed={ed} />}>
      <Alvo ed={ed} soTrecho={soTrecho} setSoTrecho={setSoTrecho} />
      {topico === 'rapido' ? (
        <>
          <button type="button" onClick={() => adicionar([novoEfeito('ruidoFundo')])} className="flex items-center gap-3 rounded-xl border border-borda p-3 text-left transition-colors hover:border-borda-forte hover:bg-superficie-2" data-limpeza="ruidoFundo">
            <Icone nome="vassoura" tamanho={20} className="shrink-0 text-acento" />
            <span>
              <span className="block text-sm font-semibold text-tinta">Remover ruído de fundo</span>
              <span className="block text-xs text-fraca">{EFEITOS.ruidoFundo.descricao}</span>
            </span>
          </button>
          {PRESETS_LIMPEZA.map((pr) => (
            <button key={pr.id} type="button" onClick={() => adicionar(cadeiaDoPreset(pr))} className="flex items-center gap-3 rounded-xl border border-borda p-3 text-left transition-colors hover:border-borda-forte hover:bg-superficie-2" data-limpeza={pr.id}>
              <Icone nome={pr.icone} tamanho={20} className="shrink-0 text-acento" />
              <span>
                <span className="block text-sm font-semibold text-tinta">{pr.rotulo}</span>
                <span className="block text-xs text-fraca">{pr.descricao}</span>
              </span>
            </button>
          ))}
          <p className="text-xs text-fraca">Para tirar silêncios longos, use Editar → Silêncio.</p>
        </>
      ) : null}
      {topico === 'ferramentas' ? (
        <>
          <Biblioteca lista={LISTA_EFEITOS.filter((d) => d.categoria === 'limpeza')} aoEscolher={(t) => adicionar([novoEfeito(t)])} />
          <p className="text-xs text-fraca">Na Redução de ruído, selecione uma pausa só com ruído e clique “Capturar da seleção”: o resultado fica bem mais limpo.</p>
        </>
      ) : null}
      {topico === 'cadeia' ? <CadeiaComPresets ed={ed} /> : null}
    </Painel>
  )
}

/* ─── Gravar ──────────────────────────────────────────────────────────────── */

function erroMicrofone(e) {
  const n = e?.name
  if (!window.isSecureContext) return 'O microfone só funciona em página segura (https).'
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'O navegador bloqueou o microfone. Clique no cadeado ao lado do endereço, permita o microfone e tente de novo.'
  if (n === 'NotFoundError' || n === 'OverconstrainedError' || e?.message === 'sem-microfone') return 'Nenhum microfone encontrado. Conecte um e tente de novo.'
  if (n === 'NotReadableError' || n === 'AbortError') return 'O microfone está em uso por outro programa (ou foi desligado). Feche o outro programa e tente de novo.'
  return 'Não foi possível abrir o microfone.'
}

function PainelGravar({ ed }) {
  const [fase, setFase] = useState('fechado') // fechado · abrindo · pronto · gravando · pausado · salvando
  const [erro, setErro] = useState(null)
  const [entradas, setEntradas] = useState([])
  const [o, setO] = useState({ dispositivo: '', estereo: false, ruido: false, eco: false, ganho: 0, ouvir: false, junto: true, destino: 'nova' })
  const [segundos, setSegundos] = useState(0)
  const [feito, setFeito] = useState(null)
  const mic = useRef(null)
  const nivel = useRef(null)
  const info = useRef(null) // { faixa, inicio, quadros, picos, taxa, segundosAntes }
  const ler = useCallback(() => nivel.current, [])
  const mudar = (m) => setO((x) => ({ ...x, ...m }))

  const fechar = () => {
    mic.current?.fechar()
    mic.current = null
  }
  useEffect(() => () => fechar(), [])

  const abrir = async (opcoes = o) => {
    fechar()
    setErro(null)
    setFase('abrindo')
    try {
      const { Microfone, listarEntradas } = await import('./cliente.js')
      const m = new Microfone({
        aoNivel: (pico, rms) => (nivel.current = { pico, rms }),
        aoBloco: (L) => {
          const x = info.current
          if (!x) return
          x.quadros += L.length
          let v = 0
          for (let i = 0; i < L.length; i += 1) v = Math.max(v, Math.abs(L[i]))
          x.acc = Math.max(x.acc ?? 0, v)
          x.n = (x.n ?? 0) + L.length
          if (x.n >= 1024) {
            x.picos.push(x.acc)
            x.acc = 0
            x.n = 0
          }
        },
      })
      await m.abrir(opcoes)
      m.volume = opcoes.ganho
      m.ouvir = opcoes.ouvir
      mic.current = m
      setEntradas(await listarEntradas())
      setFase('pronto')
    } catch (e) {
      console.error(e)
      setErro(erroMicrofone(e))
      setFase('fechado')
    }
  }

  // Tempo e onda ao vivo na linha do tempo.
  useEffect(() => {
    if (fase !== 'gravando') return undefined
    const id = setInterval(() => {
      const x = info.current
      if (!x || !mic.current) return
      setSegundos(x.quadros / mic.current.ctx.sampleRate)
      ed.setGravacao({ faixa: x.faixa, inicio: x.inicio, duracao: x.quadros / mic.current.ctx.sampleRate, picos: [...x.picos] })
    }, 120)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase])

  const comecar = () => {
    const m = mic.current
    if (!m) return
    let faixa = o.destino === 'selecionada' ? ed.faixa?.id : null
    const vazio = ed.projeto.clipes.length === 0
    if (!faixa && vazio) faixa = ed.projeto.faixas[0].id
    if (!faixa) faixa = ed.acoesFaixa.nova(`Gravação ${ed.projeto.faixas.filter((f) => /^Gravação/.test(f.nome)).length + 1}`)
    const inicio = vazio ? 0 : ed.cursor
    info.current = { faixa, inicio, quadros: 0, picos: [] }
    setFeito(null)
    setSegundos(0)
    if (o.junto && !vazio) ed.tocar(inicio)
    m.iniciar()
    ed.setGravacao({ faixa, inicio, duracao: 0, picos: [] })
    setFase('gravando')
  }
  const pausar = () => {
    mic.current?.pausar()
    ed.pausar()
    setFase('pausado')
  }
  const continuar = () => {
    const x = info.current
    if (o.junto && ed.projeto.clipes.length) ed.tocar(x.inicio + x.quadros / mic.current.ctx.sampleRate)
    mic.current?.continuar()
    setFase('gravando')
  }
  const terminar = async () => {
    const m = mic.current
    const x = info.current
    if (!m || !x) return
    setFase('salvando')
    const tocava = ed.tocando
    if (tocava) ed.pausar()
    try {
      const r = await m.terminar()
      const saida = ed.cliente.current?.ctx
      const compensar = o.junto && tocava ? (saida?.outputLatency || 0) + (saida?.baseLatency || 0) + m.atrasoEntrada : 0
      ed.setGravacao(null)
      ed.adicionarGravacao(r, { inicio: x.inicio, faixa: x.faixa, compensar })
      setFeito(r.frames / 44100)
    } catch (e) {
      console.error(e)
      setErro('Não foi possível salvar a gravação.')
      ed.setGravacao(null)
    }
    info.current = null
    setFase('pronto')
  }

  const gravando = fase === 'gravando' || fase === 'pausado'
  return (
    <Painel icone="microfone" titulo="Gravar" dica="Grave do microfone direto numa faixa">
      {erro ? <Aviso tom="erro">{erro}</Aviso> : null}
      {fase === 'fechado' || fase === 'abrindo' ? (
        <>
          <p className="text-xs text-fraca">O som fica no seu aparelho. O navegador vai pedir permissão para usar o microfone.</p>
          <Botao icone="microfone" onClick={() => abrir()} carregando={fase === 'abrindo'} disabled={fase === 'abrindo'}>
            Ativar o microfone
          </Botao>
        </>
      ) : (
        <>
          <Medidor ler={ler} ativo rotulo="Nível de entrada" />
          {entradas.length > 1 ? (
            <Seletor
              rotulo="Microfone"
              valor={o.dispositivo}
              aoMudar={(v) => {
                const n = { ...o, dispositivo: v }
                setO(n)
                if (!gravando) abrir(n)
              }}
              opcoes={[{ valor: '', rotulo: 'Padrão do sistema' }, ...entradas.map((e) => ({ valor: e.id, rotulo: e.nome }))]}
            />
          ) : null}
          <Numero
            rotulo="Ganho de entrada"
            valor={o.ganho}
            aoMudar={(v) => {
              mudar({ ganho: v })
              if (mic.current) mic.current.volume = v
            }}
            min={-12}
            max={24}
            passo={0.5}
            unidade="dB"
            padrao={0}
            casas={1}
            dica="Fale alto: a barra deve ficar no verde/amarelo, sem chegar ao vermelho."
          />
          {!gravando ? (
            <>
              <Segmentado
                rotulo="Canais"
                valor={o.estereo ? 'estereo' : 'mono'}
                aoMudar={(v) => {
                  const n = { ...o, estereo: v === 'estereo' }
                  setO(n)
                  abrir(n)
                }}
                opcoes={[
                  { valor: 'mono', rotulo: 'Mono' },
                  { valor: 'estereo', rotulo: 'Estéreo' },
                ]}
              />
              <Segmentado
                rotulo="Gravar em"
                valor={o.destino}
                aoMudar={(v) => mudar({ destino: v })}
                opcoes={[
                  { valor: 'nova', rotulo: 'Faixa nova' },
                  { valor: 'selecionada', rotulo: `“${ed.faixa?.nome ?? 'Faixa'}”` },
                ]}
              />
              <Caixa rotulo="Tocar o projeto enquanto grava" dica="Para gravar por cima (narração, voz na música). O atraso do som é compensado. Use fones." marcado={o.junto} aoMudar={(v) => mudar({ junto: v })} />
              <Caixa
                rotulo="Ouvir o microfone"
                dica="Retorno nos fones (pode ter um pequeno atraso)."
                marcado={o.ouvir}
                aoMudar={(v) => {
                  mudar({ ouvir: v })
                  if (mic.current) mic.current.ouvir = v
                }}
              />
              <Caixa
                rotulo="Redução de ruído e de eco do navegador"
                marcado={o.ruido}
                aoMudar={(v) => {
                  const n = { ...o, ruido: v, eco: v }
                  setO(n)
                  abrir(n)
                }}
              />
            </>
          ) : null}
        </>
      )}
      {feito ? (
        <Aviso tom="sucesso">
          Gravação de {formatarDuracao(feito)} adicionada{ed.clipe ? ` em “${ed.faixa?.nome}”` : ''}. Já dá para editar, aplicar efeitos ou gravar outra.
        </Aviso>
      ) : null}
      {fase !== 'fechado' && fase !== 'abrindo' ? (
        <div className="mt-auto flex flex-col gap-2" data-controles-gravar="">
          <p className="text-center font-display text-3xl font-bold text-tinta tabular-nums" data-tempo-gravacao="">
            {fase === 'gravando' ? <span className="mr-2 inline-block size-3 animate-pulse rounded-full bg-perigo align-middle" /> : null}
            {tempo(segundos)}
          </p>
          {gravando ? (
            <div className="grid grid-cols-2 gap-2">
              {fase === 'gravando' ? (
                <Botao variante="secundario" icone="pausa" onClick={pausar}>
                  Pausar
                </Botao>
              ) : (
                <Botao variante="secundario" icone="microfone" onClick={continuar}>
                  Continuar
                </Botao>
              )}
              <Botao icone="pararGravacao" onClick={terminar} data-parar-gravacao="">
                Parar
              </Botao>
            </div>
          ) : (
            <Botao icone="microfone" onClick={comecar} disabled={fase !== 'pronto' || ed.ocupado} className="bg-perigo hover:bg-perigo/90" data-gravar="">
              {fase === 'salvando' ? 'Salvando…' : `Gravar em ${tempo(ed.projeto.clipes.length ? ed.cursor : 0)}`}
            </Botao>
          )}
        </div>
      ) : null}
    </Painel>
  )
}

/* ─── Mixer ───────────────────────────────────────────────────────────────── */

function PainelFaixas({ ed }) {
  const { projeto, acoesFaixa } = ed
  const mestre = projeto.mestre
  const algumSolo = projeto.faixas.some((f) => f.solo)
  return (
    <Painel icone="faixas" titulo="Mixer" dica="Volume, balanço, mudo e solo de cada faixa" acoes={<AcaoRapida icone="novaFaixa" rotulo="Nova faixa" onClick={acoesFaixa.nova} />}>
      <ol className="flex flex-col gap-2" data-mixer="">
        {projeto.faixas.map((f, i) => (
          <li key={f.id} className={`flex flex-col gap-2.5 rounded-xl border p-3 ${f.id === ed.faixa?.id ? 'border-borda-forte bg-superficie-2/50' : 'border-borda'}`} onPointerDown={() => ed.setFaixaSel(f.id)}>
            <div className="flex items-center gap-1.5">
              <span className="size-3 shrink-0 rounded-full" style={{ background: CORES[f.cor % CORES.length] }} />
              <input value={f.nome} onChange={(e) => acoesFaixa.mudar(f.id, { nome: e.target.value })} aria-label="Nome da faixa" className={`h-7 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 text-sm font-semibold hover:border-borda focus:border-acento focus:outline-none ${f.mudo || (algumSolo && !f.solo) ? 'text-fraca' : 'text-tinta'}`} />
              <button type="button" aria-pressed={f.mudo} onClick={() => acoesFaixa.mudar(f.id, { mudo: !f.mudo })} title="Mudo" className={`grid h-7 w-8 place-items-center rounded text-xs font-bold ${f.mudo ? 'bg-alerta text-white' : 'bg-superficie-3 text-suave hover:text-tinta'}`}>
                M
              </button>
              <button type="button" aria-pressed={f.solo} onClick={() => acoesFaixa.mudar(f.id, { solo: !f.solo })} title="Solo" className={`grid h-7 w-8 place-items-center rounded text-xs font-bold ${f.solo ? 'bg-acento text-white' : 'bg-superficie-3 text-suave hover:text-tinta'}`}>
                S
              </button>
            </div>
            <Numero rotulo="Volume" valor={f.volume} aoMudar={(v) => acoesFaixa.mudar(f.id, { volume: v })} min={-40} max={12} passo={0.5} unidade="dB" padrao={0} casas={1} />
            <Numero rotulo="Balanço (E ↔ D)" valor={Math.round(f.pan * 100)} aoMudar={(v) => acoesFaixa.mudar(f.id, { pan: v / 100 })} min={-100} max={100} passo={1} unidade="" padrao={0} casas={0} />
            <div className="flex flex-wrap items-center gap-1 text-xs text-fraca">
              <span className="flex-1">
                {projeto.clipes.filter((c) => c.faixa === f.id).length} clipe(s){f.efeitos.length ? ` · ${f.efeitos.length} efeito(s)` : ''}
              </span>
              <Seta para="cima" rotulo="Subir a faixa" onClick={() => acoesFaixa.mover(f.id, -1)} disabled={i === 0} />
              <Seta para="baixo" rotulo="Descer a faixa" onClick={() => acoesFaixa.mover(f.id, 1)} disabled={i === projeto.faixas.length - 1} />
              <AcaoRapida icone="duplicar" rotulo="Duplicar a faixa" onClick={() => acoesFaixa.duplicar(f.id)} />
              <AcaoRapida icone="apagar" rotulo="Apagar a faixa" perigo onClick={() => acoesFaixa.remover(f.id)} />
            </div>
          </li>
        ))}
      </ol>
      <Botao variante="secundario" tamanho="p" icone="novaFaixa" onClick={acoesFaixa.nova}>
        Nova faixa
      </Botao>
      <div className="flex flex-col gap-2.5 rounded-xl bg-superficie-2 p-3" data-mestre="">
        <Titulo>Mestre (a saída)</Titulo>
        <Numero rotulo="Volume final" valor={mestre.volume} aoMudar={(v) => ed.mudar((p) => ({ ...p, mestre: { ...p.mestre, volume: v } }))} min={-30} max={12} passo={0.5} unidade="dB" padrao={0} casas={1} />
        <Caixa rotulo="Limitador (nunca estoura)" dica="Segura os picos em −0,3 dB, com 3 ms de antecipação." marcado={mestre.limitar !== false} aoMudar={(v) => ed.mudar((p) => ({ ...p, mestre: { ...p.mestre, limitar: v } }))} />
        <Medidor ler={() => lerSaida(ed)} ativo={ed.tocando} rotulo="Saída" />
        <p className="text-xs text-fraca">
          {mestre.efeitos.length ? `${mestre.efeitos.length} efeito(s) na mixagem. ` : ''}Para efeitos na mixagem inteira, escolha “Tudo” em Efeitos.
        </p>
      </div>
    </Painel>
  )
}

const bufSaida = { d: null }
function lerSaida(ed) {
  const a = ed.cliente.current?.analisador
  if (!a) return null
  if (!bufSaida.d || bufSaida.d.length !== a.fftSize) bufSaida.d = new Float32Array(a.fftSize)
  a.getFloatTimeDomainData(bufSaida.d)
  let pico = 0
  let s = 0
  for (const v of bufSaida.d) {
    pico = Math.max(pico, Math.abs(v))
    s += v * v
  }
  return { pico, rms: Math.sqrt(s / bufSaida.d.length) }
}

/* ─── Escolha do painel ───────────────────────────────────────────────────── */

export function PainelFerramenta({ ferramenta, ed }) {
  if (ferramenta === 'volume') return <PainelVolume ed={ed} />
  if (ferramenta === 'tempo') return <PainelTempo ed={ed} />
  if (ferramenta === 'voz') return <PainelVoz ed={ed} />
  if (ferramenta === 'efeitos') return <PainelEfeitos ed={ed} />
  if (ferramenta === 'eq') return <PainelEq ed={ed} />
  if (ferramenta === 'limpeza') return <PainelLimpeza ed={ed} />
  if (ferramenta === 'gravar') return <PainelGravar ed={ed} />
  if (ferramenta === 'faixas') return <PainelFaixas ed={ed} />
  return <PainelEditar ed={ed} />
}
