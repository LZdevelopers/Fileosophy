import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CampoTempo, tempo } from '../../componentes/editor/Comum'
import { Icone } from '../../componentes/Icone'
import { SeletorArquivos } from '../../componentes/ferramenta/SeletorArquivos'
import { Aviso, Botao, Caixa, Progresso, SeloCategoria } from '../../componentes/ui'
import { DESCRICAO_AUDIO, EXTENSOES_AUDIO, EXTENSOES_VIDEO, LIMITE_VIDEO } from '../../motores/midia'
import { formatarDuracao } from '../../nucleo/arquivos'
import { useSalvo } from '../../nucleo/salvo'
import { ErroAmigavel } from '../../nucleo/tarefa'
import { TRECHO_MINIMO, batidas, bpmDoToque } from './_bpm/analise.js'
import { decodificar } from './_editor/fontes.js'
import { TAXA } from './_editor/dsp.js'
import { m, t, tagIdioma } from '../../i18n/index.js'
import { Trad } from '../../i18n/Trad.jsx'

const COLUNAS = 2400
const NIVEIS_CONFIANCA = [
  [0.7, m('Alta'), 'text-sucesso', 'bg-sucesso'],
  [0.45, m('Média'), 'text-alerta', 'bg-alerta'],
  [0, m('Baixa'), 'text-perigo', 'bg-perigo'],
]
const MOTIVOS = {
  continuo: m('Quase não há ataques (som contínuo, sem batidas marcadas): não dá para medir um andamento com segurança.'),
  fraco: m('A batida não é regular o bastante neste trecho. Confira pelo metrônomo ou toque no ritmo.'),
  muda: m('O andamento muda ao longo do trecho. Selecione uma parte mais curta e analise só ela.'),
  curto: m('O trecho é curto demais para ter certeza. Selecione pelo menos 15–20 s.'),
}
/** Abaixo disso não há andamento a mostrar: só um palpite, em letra pequena. */
const SEM_ANDAMENTO = 0.15
const RELACOES = {
  metade: m('metade'),
  dobro: m('dobro'),
  '2/3': m('2/3 (ternário)'),
  '3/2': m('3/2 (ternário)'),
}

/** "128" quando é praticamente inteiro, "127,4" quando não. */
const mostrarBpm = (b) => (Math.abs(b - Math.round(b)) < 0.05 ? String(Math.round(b)) : b.toLocaleString(tagIdioma(), { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }))

/** Picos (mínimo e máximo, mono) em COLUNAS fatias, para desenhar a onda. */
function picos(canais) {
  const n = canais[0].length
  const por = Math.max(1, Math.ceil(n / COLUNAS))
  const cols = Math.ceil(n / por)
  const min = new Float32Array(cols)
  const max = new Float32Array(cols)
  for (let c = 0; c < cols; c += 1) {
    let a = 0
    let b = 0
    const fim = Math.min(n, (c + 1) * por)
    for (const ch of canais) {
      for (let i = c * por; i < fim; i += 1) {
        const v = ch[i]
        if (v < a) a = v
        if (v > b) b = v
      }
    }
    min[c] = a
    max[c] = b
  }
  return { min, max }
}

/** Fala com o worker de análise (pedido → promessa). */
function criarAnalisador() {
  const worker = new Worker(new URL('./_bpm/analise.worker.js', import.meta.url), { type: 'module' })
  let seq = 0
  const pendentes = new Map()
  worker.onmessage = (ev) => {
    const { id, ok, erro, progresso } = ev.data
    const p = pendentes.get(id)
    if (!p) return
    if (progresso !== undefined) return p.progresso?.(progresso)
    pendentes.delete(id)
    if (erro) p.rejeitar(new Error(erro))
    else p.resolver(ok)
  }
  return {
    pedir(msg, transferir = [], progresso) {
      const id = (seq += 1)
      return new Promise((resolver, rejeitar) => {
        pendentes.set(id, { resolver, rejeitar, progresso })
        worker.postMessage({ ...msg, id }, transferir)
      })
    },
    encerrar() {
      worker.terminate()
      pendentes.clear()
    },
  }
}

/** Forma de onda com seleção de trecho, grade de batidas e cabeça de leitura. */
function Onda({ som, trecho, aoTrecho, grade, analisado, cabecaRef, aoBuscar }) {
  const tela = useRef(null)
  const caixa = useRef(null)
  const cabeca = useRef(null)
  const [largura, setLargura] = useState(0)
  const arrasto = useRef(null)

  useEffect(() => {
    const el = caixa.current
    if (!el) return undefined
    const ro = new ResizeObserver(() => setLargura(el.clientWidth))
    ro.observe(el)
    setLargura(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    cabecaRef.current = {
      posicionar(t) {
        if (cabeca.current) cabeca.current.style.transform = `translateX(${(t / som.duracao) * largura}px)`
      },
    }
  }, [cabecaRef, largura, som.duracao])

  useEffect(() => {
    const c = tela.current
    if (!c || !largura) return
    const alt = 132
    const dpr = window.devicePixelRatio || 1
    c.width = Math.round(largura * dpr)
    c.height = Math.round(alt * dpr)
    const g = c.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, largura, alt)
    const estilo = getComputedStyle(c)
    const acento = estilo.getPropertyValue('--color-acento').trim() || '#8b5cf6'
    const fraca = estilo.getPropertyValue('--color-fraca').trim() || '#888'
    const pxs = largura / som.duracao
    // Trecho analisado (fundo) e seleção
    if (analisado) {
      g.fillStyle = acento
      g.globalAlpha = 0.07
      g.fillRect(analisado.de * pxs, 0, (analisado.ate - analisado.de) * pxs, alt)
    }
    if (trecho) {
      g.globalAlpha = 0.18
      g.fillStyle = acento
      g.fillRect(trecho.a * pxs, 0, (trecho.b - trecho.a) * pxs, alt)
    }
    // Onda
    g.globalAlpha = 1
    g.fillStyle = acento
    const { min, max } = som.picos
    const meio = alt / 2
    for (let x = 0; x < largura; x += 1) {
      const c0 = Math.floor((x / largura) * min.length)
      const c1 = Math.max(c0 + 1, Math.floor(((x + 1) / largura) * min.length))
      let a = 0
      let b = 0
      for (let k = c0; k < c1 && k < min.length; k += 1) {
        if (min[k] < a) a = min[k]
        if (max[k] > b) b = max[k]
      }
      const y0 = meio - b * (meio - 4)
      const y1 = meio - a * (meio - 4)
      g.fillRect(x, y0, 1, Math.max(1, y1 - y0))
    }
    // Grade de batidas (só se couberem pelo menos 3 px entre elas)
    if (grade?.length > 1 && (grade[1] - grade[0]) * pxs >= 3) {
      g.fillStyle = fraca
      g.globalAlpha = 0.55
      for (const t of grade) g.fillRect(Math.round(t * pxs), 0, 1, 10)
      g.globalAlpha = 1
    }
  }, [som, largura, trecho, grade, analisado])

  const tempoEm = (ev) => {
    const r = caixa.current.getBoundingClientRect()
    return Math.min(som.duracao, Math.max(0, ((ev.clientX - r.left) / r.width) * som.duracao))
  }

  return (
    <div
      ref={caixa}
      data-onda-bpm
      className="relative h-[132px] cursor-text touch-none overflow-hidden rounded-lg border border-borda bg-fundo select-none"
      onPointerDown={(ev) => {
        if (ev.button !== 0) return
        ev.currentTarget.setPointerCapture(ev.pointerId)
        arrasto.current = { t0: tempoEm(ev), x0: ev.clientX, mexeu: false }
      }}
      onPointerMove={(ev) => {
        const a = arrasto.current
        if (!a) return
        if (!a.mexeu && Math.abs(ev.clientX - a.x0) < 4) return
        a.mexeu = true
        const t = tempoEm(ev)
        aoTrecho({ a: Math.min(a.t0, t), b: Math.max(a.t0, t) })
      }}
      onPointerUp={(ev) => {
        const a = arrasto.current
        arrasto.current = null
        if (a && !a.mexeu) aoBuscar(tempoEm(ev))
      }}
      onPointerCancel={() => {
        arrasto.current = null
      }}
    >
      <canvas ref={tela} className="absolute inset-0 h-full w-full" />
      <div ref={cabeca} className="pointer-events-none absolute inset-y-0 left-0 w-px bg-tinta" />
    </div>
  )
}

/** Player do som decodificado (Web Audio): o metrônomo usa o mesmo relógio, então cai em cima da batida. */
function usePlayer(som) {
  const ctx = useRef(null)
  const buffer = useRef(null)
  const fonte = useRef(null)
  const estado = useRef({
    inicioCtx: 0,
    inicioPos: 0,
    laco: null,
    agendadoAte: 0,
  })
  const [tocando, setTocando] = useState(false)
  const posicaoParada = useRef(0)
  const metronomo = useRef({ ligado: false, grade: null })
  const relogio = useRef(0)

  const preparar = () => {
    if (!ctx.current) {
      ctx.current = new AudioContext()
      const b = ctx.current.createBuffer(som.canais.length, som.canais[0].length, TAXA)
      som.canais.forEach((c, i) => b.copyToChannel(c, i))
      buffer.current = b
    }
    return ctx.current
  }

  const posicaoEm = (t) => {
    const e = estado.current
    const p = e.inicioPos + (t - e.inicioCtx)
    if (!e.laco) return p
    const { a, b } = e.laco
    return p < b ? p : a + ((p - a) % (b - a))
  }
  const posicao = () => (fonte.current && ctx.current ? posicaoEm(ctx.current.currentTime) : posicaoParada.current)

  const clique = (quando) => {
    const c = ctx.current
    const o = c.createOscillator()
    const g = c.createGain()
    o.frequency.value = 1760
    g.gain.setValueAtTime(0.0001, quando)
    g.gain.exponentialRampToValueAtTime(0.5, quando + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.04)
    o.connect(g).connect(c.destination)
    o.start(quando)
    o.stop(quando + 0.05)
  }

  /** Agenda os cliques das próximas ~150 ms (relógio do áudio, sem atraso do JS). */
  const agendar = () => {
    const c = ctx.current
    const e = estado.current
    const m = metronomo.current
    const fim = c.currentTime + 0.15
    if (!m.ligado || !m.grade) {
      e.agendadoAte = fim
      return
    }
    const { bpm, referencia } = m.grade
    const per = 60 / bpm
    let t = Math.max(e.agendadoAte, c.currentTime)
    let voltas = 0
    while (t < fim && voltas < 64) {
      voltas += 1
      const pos = posicaoEm(t)
      const proxima = referencia + Math.ceil((pos - referencia - 1e-4) / per) * per
      const limite = e.laco ? e.laco.b : som.duracao
      if (proxima >= limite) {
        if (!e.laco) break
        t += limite - pos + 1e-4 // pula para a volta do laço
        continue
      }
      const quando = t + (proxima - pos)
      if (quando >= fim) break
      clique(quando)
      t = quando + 1e-3
    }
    e.agendadoAte = fim
  }

  const parar = useCallback(() => {
    if (fonte.current) {
      posicaoParada.current = posicao()
      fonte.current.onended = null
      try {
        fonte.current.stop()
      } catch {
        /* já parou */
      }
      fonte.current = null
    }
    clearInterval(relogio.current)
    setTocando(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tocar = (de, laco) => {
    const c = preparar()
    if (fonte.current) parar()
    c.resume()
    const inicio = laco ? Math.min(Math.max(de, laco.a), laco.b - 0.01) : Math.min(de, som.duracao - 0.01)
    const f = c.createBufferSource()
    f.buffer = buffer.current
    f.connect(c.destination)
    if (laco) {
      f.loop = true
      f.loopStart = laco.a
      f.loopEnd = laco.b
    }
    const quando = c.currentTime + 0.03
    f.start(quando, inicio)
    f.onended = () => {
      if (fonte.current !== f) return
      fonte.current = null
      posicaoParada.current = 0
      clearInterval(relogio.current)
      setTocando(false)
    }
    fonte.current = f
    estado.current = {
      inicioCtx: quando,
      inicioPos: inicio,
      laco: laco ?? null,
      agendadoAte: quando,
    }
    clearInterval(relogio.current)
    agendar()
    relogio.current = setInterval(agendar, 25)
    setTocando(true)
  }

  useEffect(
    () => () => {
      clearInterval(relogio.current)
      try {
        fonte.current?.stop()
      } catch {
        /* nada */
      }
      ctx.current?.close()
    },
    [],
  )

  return {
    tocando,
    tocar,
    parar,
    posicao,
    buscar(t) {
      posicaoParada.current = t
    },
    metronomo(ligado, grade) {
      metronomo.current = { ligado, grade }
    },
  }
}

function Toque({ bpm, alternativas, aoEscolher }) {
  const [toques, setToques] = useState([])
  const ultimo = useRef(0)
  const bater = useCallback(() => {
    const agora = performance.now()
    // Parou mais de 2,5 s: começa uma série nova.
    setToques((l) => (agora - ultimo.current > 2500 ? [agora] : [...l.slice(-15), agora]))
    ultimo.current = agora
  }, [])
  useEffect(() => {
    const tecla = (e) => {
      if (e.key.toLowerCase() !== 't' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      bater()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [bater])

  const valor = toques.length >= 4 ? bpmDoToque(toques) : null
  let comparacao = null
  if (valor && bpm) {
    const perto = (a, b) => Math.abs(a / b - 1) < 0.05
    if (perto(valor, bpm)) comparacao = { texto: t('Bate com o resultado.') }
    else {
      const alt = alternativas?.find((a) => perto(valor, a.bpm))
      if (alt)
        comparacao = {
          texto: t('Bate com {bpm} BPM ({relacao} do resultado).', { bpm: mostrarBpm(alt.bpm), relacao: t(RELACOES[alt.relacao]) }),
          alt,
        }
      else
        comparacao = {
          texto: t('Diferente do resultado: confira se tocou em todas as batidas.'),
        }
    }
  }

  return (
    <div className="flex flex-col gap-3" data-toque>
      <h3 className="text-xs font-semibold tracking-wide text-fraca uppercase">{t('Toque no ritmo')}</h3>
      <button
        type="button"
        data-bater
        onPointerDown={(e) => {
          e.preventDefault()
          bater()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (!e.repeat) bater()
          }
        }}
        className="flex h-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-borda-forte bg-superficie text-tinta transition-colors hover:border-acento active:scale-[0.99] active:border-acento active:bg-acento/10"
      >
        <span className="text-2xl font-bold tabular-nums" data-bpm-toque>
          {valor ? mostrarBpm(valor) : '—'}
          {valor ? <span className="ml-1 text-sm font-semibold text-fraca">BPM</span> : null}
        </span>
        <span className="text-xs text-fraca">
          {toques.length === 0 ? t('Clique (ou aperte T) a cada batida') : toques.length < 4 ? t('Continue… {n} de 4 toques', { n: toques.length }) : t('{n} toques · pare 2,5 s para recomeçar', { n: toques.length })}
        </span>
      </button>
      {comparacao ? (
        <p className="text-xs text-fraca">
          {comparacao.texto}{' '}
          {comparacao.alt ? (
            <button type="button" className="font-semibold text-acento hover:underline" onClick={() => aoEscolher(comparacao.alt.bpm)}>
              {t('Usar {bpm}', { bpm: mostrarBpm(comparacao.alt.bpm) })}
            </button>
          ) : null}
        </p>
      ) : null}
    </div>
  )
}

function Medidor({ r, escolhido, aoEscolher, copiado, aoCopiar }) {
  const bpm = escolhido ?? r.bpm
  const [, nivel, cor, fundo] = NIVEIS_CONFIANCA.find(([l]) => r.confianca >= l)
  const semAndamento = r.confianca < SEM_ANDAMENTO
  return (
    <div className="flex flex-col gap-4" data-resultado-bpm data-incerto={r.incerto ? 'sim' : undefined}>
      {semAndamento ? (
        <div>
          <p className="text-xs font-semibold tracking-wide text-fraca uppercase">{t('Andamento')}</p>
          <p className="mt-1 text-3xl font-bold text-tinta" data-sem-andamento>
            {t('Sem andamento claro')}
          </p>
          <p className="mt-1 text-sm text-fraca tabular-nums">
            <Trad texto="Palpite mais provável: {bpm} BPM, mas pouco confiável." bpm={<span data-bpm>{mostrarBpm(r.bpm)}</span>} />
          </p>
        </div>
      ) : (
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-fraca uppercase">{escolhido ? t('Andamento escolhido') : t('Andamento')}</p>
            <p className="leading-none font-bold text-tinta tabular-nums">
              <span className="text-6xl" data-bpm>
                {mostrarBpm(bpm)}
              </span>
              <span className="ml-2 text-xl text-fraca">BPM</span>
            </p>
            {r.incerto ? <p className="mt-1 text-sm font-semibold text-perigo">{t('Resultado incerto')}</p> : null}
          </div>
          <Botao variante="secundario" tamanho="p" icone={copiado ? 'check' : 'copiar'} onClick={() => aoCopiar(mostrarBpm(bpm))}>
            {copiado ? t('Copiado') : t('Copiar')}
          </Botao>
        </div>
      )}

      <div className="flex flex-col gap-1.5" data-confianca={Math.round(r.confianca * 100)}>
        <div className="flex justify-between text-xs">
          <span className="font-semibold text-fraca">{t('Confiança')}</span>
          <span className={`font-semibold ${cor}`}>
            {t(nivel)} · {Math.round(r.confianca * 100)}%
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-borda">
          <div className={`h-full rounded-full ${fundo}`} style={{ width: `${Math.max(3, r.confianca * 100)}%` }} />
        </div>
        <p className="text-xs text-fraca tabular-nums">
          {r.janelas.length
            ? t('Medido em {duracao} de áudio · {acordo}% dos trechos de 10 s concordam.', { duracao: formatarDuracao(r.duracao), acordo: Math.round(r.acordo * 100) })
            : t('Medido em {duracao} de áudio.', { duracao: formatarDuracao(r.duracao) })}
        </p>
      </div>

      {r.incerto && r.motivo ? <Aviso tom="alerta">{t(MOTIVOS[r.motivo])}</Aviso> : null}
      {r.variacao ? (
        <Aviso tom="info">
          {t('O andamento varia ao longo do trecho: de {de} a {ate} BPM. Para medir uma parte só, selecione-a na onda.', { de: mostrarBpm(r.variacao.de), ate: mostrarBpm(r.variacao.ate) })}
        </Aviso>
      ) : null}

      {semAndamento ? null : (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold tracking-wide text-fraca uppercase">{t('Também pode ser')}</p>
          <div className="flex flex-wrap gap-2">
            {r.alternativas.map((a) => (
              <button
                key={a.relacao}
                type="button"
                data-alternativa={a.relacao}
                onClick={() => aoEscolher(escolhido && Math.abs(escolhido - a.bpm) < 0.01 ? null : a.bpm)}
                aria-pressed={Boolean(escolhido && Math.abs(escolhido - a.bpm) < 0.01)}
                className="flex flex-col items-start rounded-lg border border-borda-forte px-3 py-1.5 text-left transition-colors hover:border-acento aria-pressed:border-acento aria-pressed:bg-acento/10"
              >
                <span className="text-sm font-bold text-tinta tabular-nums">{mostrarBpm(a.bpm)} BPM</span>
                <span className="text-[0.6875rem] text-fraca">
                  {t(RELACOES[a.relacao])} · {t('apoio {n}%', { n: Math.round(a.apoio * 100) })}
                </span>
              </button>
            ))}
            {escolhido ? (
              <button type="button" onClick={() => aoEscolher(null)} className="self-center px-2 text-xs font-semibold text-acento hover:underline">
                {t('Voltar para {bpm}', { bpm: mostrarBpm(r.bpm) })}
              </button>
            ) : null}
          </div>
          <p className="text-xs text-fraca">{t('Metade e dobro soam “certos” na mesma música: escolha o que combina com a sua contagem. O apoio diz quanto a batida sustenta cada opção.')}</p>
        </div>
      )}
    </div>
  )
}

function Detector({ arquivo, aoTrocar }) {
  const [som, setSom] = useState(null)
  const [carregando, setCarregando] = useState({
    valor: null,
    rotulo: t('Lendo o áudio'),
  })
  const [erro, setErro] = useState(null)
  const [trecho, setTrecho] = useState(null)
  const [resultado, setResultado] = useState(null) // { de, ate, r }
  const [analisando, setAnalisando] = useState(false)
  const [escolhido, setEscolhido] = useState(null)
  const [comMetronomo, setComMetronomo] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [relogio, setRelogio] = useState(0)
  const analisador = useRef(null)
  const cabecaRef = useRef(null)
  const player = usePlayer(som ?? { canais: [new Float32Array(1)], duracao: 1 })

  const analisar = useCallback(async (de, ate) => {
    if (!analisador.current) return
    setAnalisando(true)
    setEscolhido(null)
    try {
      const r = await analisador.current.pedir({ tipo: 'analisar', de, ate })
      setResultado({ de, ate, r })
    } catch (e) {
      console.error(e)
      setErro(t('Não foi possível analisar este trecho.'))
    } finally {
      setAnalisando(false)
    }
  }, [])

  // Decodifica, manda a mistura mono para o worker e já analisa o arquivo todo.
  useEffect(() => {
    let vivo = true
    const a = criarAnalisador()
    analisador.current = a
    ;(async () => {
      try {
        const { canais, duracao } = await decodificar(arquivo, {
          progresso: (v, rotulo) => vivo && setCarregando({ valor: v, rotulo: rotulo ?? t('Lendo o áudio') }),
        })
        if (!vivo) return
        const mono = new Float32Array(canais[0].length)
        for (const c of canais) for (let i = 0; i < mono.length; i += 1) mono[i] += c[i] / canais.length
        setCarregando({ valor: 0, rotulo: t('Procurando as batidas') })
        await a.pedir({ tipo: 'carregar', mono, taxa: TAXA }, [mono.buffer], (p) => vivo && setCarregando({ valor: p, rotulo: t('Procurando as batidas') }))
        if (!vivo) return
        setSom({ canais, duracao, picos: picos(canais) })
        if (duracao >= TRECHO_MINIMO) {
          setAnalisando(true)
          const r = await a.pedir({ tipo: 'analisar', de: 0, ate: duracao })
          if (vivo) setResultado({ de: 0, ate: duracao, r })
        }
      } catch (e) {
        console.error(e)
        if (vivo) setErro(e instanceof ErroAmigavel ? e.message : t('Não foi possível ler o áudio deste arquivo.'))
      } finally {
        if (vivo) setAnalisando(false)
      }
    })()
    return () => {
      vivo = false
      a.encerrar()
      analisador.current = null
    }
  }, [arquivo])

  // Cabeça de leitura e relógio
  useEffect(() => {
    if (!som) return undefined
    let q = 0
    const laco = () => {
      const agora = player.posicao()
      cabecaRef.current?.posicionar(agora)
      setRelogio((v) => (Math.abs(v - agora) >= 0.1 ? agora : v))
      if (player.tocando) q = requestAnimationFrame(laco)
    }
    laco()
    return () => cancelAnimationFrame(q)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [som, player.tocando])

  const r = resultado?.r?.erro ? null : resultado?.r
  const comGrade = Boolean(r && r.confianca >= SEM_ANDAMENTO)
  const bpmAtual = comGrade ? (escolhido ?? r.bpm) : null
  const grade = useMemo(() => (comGrade && resultado ? batidas(bpmAtual, r.primeiraBatida, resultado.de, resultado.ate) : null), [comGrade, r, resultado, bpmAtual])
  useEffect(() => {
    player.metronomo(comMetronomo && comGrade, comGrade ? { bpm: bpmAtual, referencia: r.primeiraBatida } : null)
  }, [player, comMetronomo, comGrade, r, bpmAtual])

  const lacoAtual = trecho && trecho.b - trecho.a >= 0.2 ? trecho : null
  const tocarOuPausar = () => {
    if (player.tocando) player.parar()
    else {
      const p = player.posicao()
      player.tocar(lacoAtual && (p < lacoAtual.a || p >= lacoAtual.b) ? lacoAtual.a : p >= som.duracao - 0.05 ? 0 : p, lacoAtual)
    }
  }
  // Espaço toca/pausa (fora de campos).
  useEffect(() => {
    const tecla = (e) => {
      if (e.key !== ' ' || e.target.closest?.('input, textarea, select, button, [contenteditable]')) return
      e.preventDefault()
      if (som) tocarOuPausar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  const copiar = async (texto) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      /* sem permissão: nada */
    }
  }

  if (erro && !som) {
    return (
      <Aviso
        tom="erro"
        titulo={t('Não deu para abrir')}
        acao={
          <Botao variante="secundario" tamanho="p" onClick={aoTrocar}>
            {t('Escolher outro')}
          </Botao>
        }
      >
        {erro}
      </Aviso>
    )
  }

  const alvo = trecho && trecho.b - trecho.a >= 0.2 ? { de: trecho.a, ate: trecho.b } : { de: 0, ate: som?.duracao ?? 0 }
  const mesmoAlvo = resultado && Math.abs(resultado.de - alvo.de) < 0.01 && Math.abs(resultado.ate - alvo.ate) < 0.01
  const curtoDemais = alvo.ate - alvo.de < TRECHO_MINIMO

  return (
    <section aria-label="BPM" className="cartao" data-bpm-finder data-pronto={som && !analisando ? 'sim' : undefined}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-borda px-4 py-3 sm:px-5">
        <SeloCategoria categoria="audio" icone="metronomo" tamanho="p" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-tinta" title={arquivo.name}>
            {arquivo.name}
          </p>
          <p className="text-xs text-fraca tabular-nums">{som ? formatarDuracao(som.duracao) : '…'}</p>
        </div>
        <Botao variante="fantasma" tamanho="p" icone="recomecar" onClick={aoTrocar}>
          {t('Trocar arquivo')}
        </Botao>
      </div>

      {!som ? (
        <div className="p-5">
          <Progresso valor={carregando.valor} rotulo={carregando.rotulo} />
        </div>
      ) : (
        <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <Onda
              som={som}
              trecho={trecho}
              aoTrecho={setTrecho}
              grade={grade}
              analisado={resultado && !resultado.r.erro ? resultado : null}
              cabecaRef={cabecaRef}
              aoBuscar={(x) =>
                player.tocando ? player.tocar(x, lacoAtual && x >= lacoAtual.a && x < lacoAtual.b ? lacoAtual : null) : (player.buscar(x), cabecaRef.current?.posicionar(x), setRelogio(x))
              }
            />
            <div className="flex flex-wrap items-end gap-3">
              <button
                type="button"
                data-tocar-bpm
                onClick={tocarOuPausar}
                aria-label={player.tocando ? t('Pausar') : t('Tocar')}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-tinta text-fundo transition-transform active:scale-95"
              >
                <Icone nome={player.tocando ? 'pausa' : 'play'} tamanho={18} />
              </button>
              <p className="self-center text-sm font-semibold text-tinta tabular-nums" data-relogio-bpm>
                {tempo(relogio)} <span className="text-fraca">/ {tempo(som.duracao)}</span>
              </p>
              <Caixa rotulo={t('Metrônomo junto')} marcado={comMetronomo} aoMudar={setComMetronomo} className="self-center" />
              <div className="ml-auto flex items-end gap-2">
                <CampoTempo
                  rotulo={t('Início')}
                  valor={trecho?.a ?? 0}
                  aoMudar={(v) =>
                    setTrecho((tr) => ({
                      a: Math.max(0, Math.min(v, (tr?.b ?? som.duracao) - 0.2)),
                      b: tr?.b ?? som.duracao,
                    }))
                  }
                />
                <CampoTempo
                  rotulo={t('Fim')}
                  valor={trecho?.b ?? som.duracao}
                  aoMudar={(v) =>
                    setTrecho((tr) => ({
                      a: tr?.a ?? 0,
                      b: Math.min(som.duracao, Math.max(v, (tr?.a ?? 0) + 0.2)),
                    }))
                  }
                />
              </div>
            </div>
            <p className="text-xs text-fraca">{t('Arraste na onda para escolher um trecho (o player repete só ele); clique para ir a um ponto. Os tracinhos no alto marcam as batidas encontradas.')}</p>
            <div className="flex flex-wrap items-center gap-2 border-t border-borda pt-4">
              <Botao icone="metronomo" onClick={() => analisar(alvo.de, alvo.ate)} carregando={analisando} disabled={analisando || curtoDemais} data-analisar>
                {trecho && !mesmoAlvo ? t('Analisar o trecho') : mesmoAlvo ? t('Analisar de novo') : t('Analisar BPM')}
              </Botao>
              {trecho ? (
                <Botao variante="fantasma" tamanho="p" onClick={() => setTrecho(null)}>
                  {t('Usar o áudio todo')}
                </Botao>
              ) : null}
              <span className="text-xs text-fraca tabular-nums">
                {trecho ? t('Trecho: {de} – {ate} ({duracao})', { de: tempo(alvo.de), ate: tempo(alvo.ate), duracao: formatarDuracao(alvo.ate - alvo.de) }) : t('Áudio todo')}
                {curtoDemais ? ` · ${t('escolha pelo menos {n} s', { n: TRECHO_MINIMO })}` : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-6 lg:border-l lg:border-borda lg:pl-6">
            {analisando && !resultado ? (
              <Progresso valor={null} rotulo={t('Analisando o andamento')} />
            ) : resultado?.r?.erro === 'semRitmo' ? (
              <Aviso tom="alerta" titulo={t('Sem batida para medir')}>
                {t('Este trecho está em silêncio ou sem ataques. Escolha uma parte com música.')}
              </Aviso>
            ) : resultado?.r?.erro === 'curto' ? (
              <Aviso tom="alerta">{t('O áudio é curto demais: são precisos pelo menos {n} s.', { n: TRECHO_MINIMO })}</Aviso>
            ) : r ? (
              <div className={analisando ? 'opacity-50' : ''}>
                <Medidor r={r} escolhido={escolhido} aoEscolher={setEscolhido} copiado={copiado} aoCopiar={copiar} />
              </div>
            ) : null}
            {erro ? <Aviso tom="erro">{erro}</Aviso> : null}
            <Toque bpm={bpmAtual} alternativas={r?.alternativas} aoEscolher={setEscolhido} />
          </div>
        </div>
      )}
    </section>
  )
}

/** BPM Finder: descobre o andamento de uma música (análise local), com trecho, metrônomo e toque. */
export default function Bpm() {
  const [arquivos, setArquivos] = useSalvo('arquivos', [])
  if (!arquivos.length) {
    return (
      <SeletorArquivos
        arquivos={arquivos}
        aoMudar={setArquivos}
        multiplos={false}
        extensoes={[...EXTENSOES_AUDIO, ...EXTENSOES_VIDEO]}
        descricaoFormatos={t('{formatos} ou vídeo com música', { formatos: DESCRICAO_AUDIO })}
        limiteBytes={LIMITE_VIDEO}
      />
    )
  }
  return <Detector key={arquivos[0].id} arquivo={arquivos[0].arquivo} aoTrocar={() => setArquivos([])} />
}
