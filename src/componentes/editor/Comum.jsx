import { useEffect, useId, useRef, useState } from 'react'
import { Icone } from '../Icone'
import { guardarComArquivos, lerComArquivos } from '../../nucleo/arquivosSalvos'
import { usePrefixoSalvo } from '../../nucleo/salvo'
import { t, tagIdioma } from '../../i18n/index.js'

/*
 * Peças comuns aos editores (áudio e vídeo): o mesmo padrão de tela, o mesmo
 * controle de velocidade livre, o mesmo desfazer/refazer.
 */

/** 65.43 → "1:05.4" */
export const tempo = (s) => {
  const v = Math.max(0, s || 0)
  const min = Math.floor(v / 60)
  return `${min}:${(v - min * 60).toFixed(1).padStart(4, '0')}`
}
/** "1:05.4" / "65,4" → 65.4 (NaN se inválido). */
export const lerTempo = (texto) => {
  const p = String(texto).trim().replace(',', '.').split(':').map(Number)
  if (!p.length || p.some((n) => Number.isNaN(n) || n < 0)) return NaN
  return p.reduce((total, n) => total * 60 + n, 0)
}


export const VEL_MIN = 0.1
export const VEL_MAX = 10

/**
 * Velocidade livre: controle deslizante (0,25× a 4×, com 1× no meio) e um
 * campo onde dá para digitar qualquer valor de 0,1× a 10×.
 */
export function Velocidade({ valor, aoMudar }) {
  const [texto, setTexto] = useState(null)
  const id = useId()
  const posicao = Math.log2(Math.min(Math.max(valor, 0.25), 4))
  const fixar = (v) => aoMudar(Math.round(Math.min(Math.max(v, VEL_MIN), VEL_MAX) * 100) / 100)
  return (
    <div className="flex flex-col gap-2.5">
      <div className="-mt-2 flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-xs font-semibold tracking-wide text-fraca uppercase">
          {t('Velocidade')}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id={id}
            inputMode="decimal"
            value={texto ?? valor.toLocaleString(tagIdioma(), { useGrouping: false })}
            onFocus={(e) => {
              setTexto(valor.toLocaleString(tagIdioma(), { useGrouping: false }))
              e.currentTarget.select()
            }}
            onChange={(e) => {
              setTexto(e.target.value)
              const v = Number(e.target.value.replace(',', '.'))
              if (e.target.value.trim() && Number.isFinite(v) && v >= VEL_MIN && v <= VEL_MAX) fixar(v)
            }}
            onBlur={() => {
              const v = Number(String(texto ?? '').replace(',', '.'))
              if (Number.isFinite(v) && v > 0) fixar(v)
              setTexto(null)
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="h-8 w-16 rounded-lg border border-borda-forte bg-superficie px-2 text-right text-sm font-semibold text-tinta tabular-nums focus:border-acento focus:outline-none"
          />
          <span className="text-sm font-semibold text-suave">×</span>
          {valor !== 1 ? (
            <button type="button" onClick={() => aoMudar(1)} className="ml-1 text-xs font-semibold text-suave hover:text-tinta">
              {t('Normal')}
            </button>
          ) : null}
        </div>
      </div>
      <input
        type="range"
        min={-2}
        max={2}
        step={0.01}
        value={posicao}
        aria-label={t('Velocidade (0,25× a 4×)')}
        aria-valuetext={`${valor.toLocaleString(tagIdioma())}×`}
        onChange={(e) => fixar(2 ** Number(e.target.value))}
        onDoubleClick={() => aoMudar(1)}
        className="deslizante"
        style={{ '--preenchido': `${((posicao + 2) / 4) * 100}%` }}
      />
      <div className="flex justify-between text-[0.6875rem] text-fraca tabular-nums">
        <span>{(0.25).toLocaleString(tagIdioma())}×</span>
        <span>1×</span>
        <span>4×</span>
      </div>
    </div>
  )
}


/**
 * Histórico para desfazer/refazer. Mudanças seguidas (arrastar um controle)
 * viram um passo só: o estado é registrado quando para de mudar por 350 ms.
 */
/** Identidade de um estado para conferir se o histórico salvo é deste estado (arquivos pelo tamanho e tipo). */
const assinaturaDe = (estado) => {
  try {
    return JSON.stringify(estado, (_, v) => (v instanceof Blob ? `blob:${v.size}:${v.type}:${v.name ?? ''}` : v))
  } catch {
    return null
  }
}
/** Troca os arquivos iguais (mesmo tamanho, tipo e nome) pelos do estado atual: o histórico não duplica a foto no banco. */
function unificarArquivos(valor, mapa) {
  if (valor instanceof Blob) return mapa.get(`${valor.size}:${valor.type}:${valor.name ?? ''}`) ?? valor
  if (Array.isArray(valor)) return valor.map((v) => unificarArquivos(v, mapa))
  if (valor && typeof valor === 'object' && Object.getPrototypeOf(valor) === Object.prototype) return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, unificarArquivos(v, mapa)]))
  return valor
}
function arquivosDe(valor, mapa = new Map()) {
  if (valor instanceof Blob) mapa.set(`${valor.size}:${valor.type}:${valor.name ?? ''}`, valor)
  else if (Array.isArray(valor)) valor.forEach((v) => arquivosDe(v, mapa))
  else if (valor && typeof valor === 'object' && Object.getPrototypeOf(valor) === Object.prototype) Object.values(valor).forEach((v) => arquivosDe(v, mapa))
  return mapa
}
const MAX_SALVO = 60

/**
 * Desfazer/refazer. Dentro de uma ferramenta (ou de um projeto em "Meus
 * projetos"), o histórico fica salvo: sair (Salvar e sair, fechar a aba) e
 * voltar continua desfazendo de onde parou.
 */
export function useHistorico(estado, definir, ativo) {
  const h = useRef({ base: null, passado: [], futuro: [], timer: 0, aplicando: false })
  const [, atualizar] = useState(0)
  const prefixo = usePrefixoSalvo(null)
  const chave = prefixo ? `${prefixo}historico` : null
  const estadoRef = useRef(estado)
  estadoRef.current = estado
  const carregou = useRef(false) // já tentou trazer o histórico salvo (só depois disso ele é gravado)
  // Grava o histórico pouco depois de cada passo: fechar a aba ou sair sem "Salvar e sair" não perde o Ctrl+Z.
  const gravarRef = useRef(null)
  const agenda = useRef(0)
  const agendarGravacao = () => {
    clearTimeout(agenda.current)
    agenda.current = setTimeout(() => gravarRef.current?.(), 400)
  }

  useEffect(() => {
    const x = h.current
    if (!ativo) return undefined
    if (x.base === null) {
      x.base = estado
      x.aplicando = false
      return undefined
    }
    if (x.aplicando) {
      x.aplicando = false
      x.base = estado
      return undefined
    }
    clearTimeout(x.timer)
    x.timer = setTimeout(() => {
      if (estado === x.base) return
      x.passado.push(x.base)
      if (x.passado.length > 200) x.passado.shift()
      x.base = estado
      x.futuro = []
      atualizar((n) => n + 1)
      agendarGravacao()
    }, 350)
    return () => clearTimeout(x.timer)
  }, [estado, ativo])

  // Ao abrir: traz o histórico salvo, se ele for deste mesmo estado.
  useEffect(() => {
    const x = h.current
    if (!chave || !ativo || carregou.current || x.base === null) return
    carregou.current = true
    const base = x.base
    const assinatura = assinaturaDe(base)
    lerComArquivos(chave, prefixo).catch(() => null).then((s) => {
      if (!s || !assinatura) return
      if (h.current.base !== base || h.current.passado.length || h.current.futuro.length) return // já mexeu: o de agora vale
      const mapa = arquivosDe(base)
      const passado = (s.passado ?? []).map((v) => unificarArquivos(v, mapa))
      let futuro = (s.futuro ?? []).map((v) => unificarArquivos(v, mapa))
      if (s.assinatura !== assinatura) {
        // O projeto foi salvo um passo além do histórico (saiu logo depois de mexer):
        // o último estado do histórico vira mais um passo do Ctrl+Z (o refazer não vale mais).
        if (s.atual === undefined) return
        passado.push(unificarArquivos(s.atual, mapa))
        futuro = []
      }
      h.current.passado = passado.slice(-200)
      h.current.futuro = futuro
      atualizar((n) => n + 1)
    })
  }, [chave, ativo, estado])

  // Ao sair (desmontar, esconder a aba): grava o histórico.
  useEffect(() => {
    if (!chave) return undefined
    const gravar = () => {
      const x = h.current
      if (!carregou.current || x.base === null) return
      let { passado, base, futuro } = x
      const atual = estadoRef.current
      if (atual !== base) {
        // O que ainda esperava os 350 ms entra agora.
        passado = [...passado, base]
        base = atual
        futuro = []
      }
      guardarComArquivos(chave, { passado: passado.slice(-MAX_SALVO), futuro: futuro.slice(-MAX_SALVO), atual: base, assinatura: assinaturaDe(base), quando: Date.now() }, prefixo).catch((e) => console.warn('Não foi possível salvar o histórico:', e))
    }
    gravarRef.current = gravar
    const aoEsconder = () => document.visibilityState === 'hidden' && gravar()
    document.addEventListener('visibilitychange', aoEsconder)
    addEventListener('pagehide', gravar)
    return () => {
      clearTimeout(agenda.current)
      document.removeEventListener('visibilitychange', aoEsconder)
      removeEventListener('pagehide', gravar)
      gravar()
    }
  }, [chave])

  /** Registra na hora o que ainda estava esperando os 350 ms. */
  const consolidar = () => {
    const x = h.current
    clearTimeout(x.timer)
    if (x.base !== null && estado !== x.base) {
      x.passado.push(x.base)
      x.base = estado
      x.futuro = []
    }
  }
  const desfazer = () => {
    consolidar()
    const x = h.current
    if (!x.passado.length) return
    x.futuro.push(x.base)
    x.base = x.passado.pop()
    x.aplicando = true
    definir(x.base)
    atualizar((n) => n + 1)
    agendarGravacao()
  }
  const refazer = () => {
    consolidar()
    const x = h.current
    if (!x.futuro.length) return
    x.passado.push(x.base)
    x.base = x.futuro.pop()
    x.aplicando = true
    definir(x.base)
    atualizar((n) => n + 1)
    agendarGravacao()
  }
  /** Esquece tudo: o próximo estado vira a base. */
  const reiniciar = () => {
    const x = h.current
    clearTimeout(x.timer)
    x.base = null
    x.passado = []
    x.futuro = []
    atualizar((n) => n + 1)
  }
  const x = h.current
  return { desfazer, refazer, reiniciar, podeDesfazer: x.passado.length > 0 || (x.base !== null && estado !== x.base), podeRefazer: x.futuro.length > 0 && estado === x.base }
}


export function BotaoAcao({ rotulo, icone, ...props }) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} className="grid size-8 place-items-center rounded-lg text-suave transition-colors hover:bg-superficie-2 hover:text-tinta disabled:opacity-30 disabled:hover:bg-transparent" {...props}>
      <Icone nome={icone} tamanho={16} />
    </button>
  )
}

/** Bloco de ajustes (uma coluna da faixa de baixo). */
export function Painel({ titulo, children }) {
  return (
    <div className="cartao flex min-w-0 flex-col gap-3 p-4">
      {titulo ? <h3 className="text-xs font-semibold tracking-wide text-fraca uppercase">{titulo}</h3> : null}
      {children}
    </div>
  )
}

/** <select> compacto, sem rótulo visível (barra do topo). */
export function SeletorCompacto({ rotulo, valor, aoMudar, opcoes }) {
  return (
    <label className="relative">
      <span className="sr-only">{rotulo}</span>
      <select
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        title={rotulo}
        className="h-9 appearance-none rounded-lg border border-borda-forte bg-superficie pr-8 pl-3 text-[0.8125rem] font-semibold text-tinta transition-colors hover:border-fraca/60 focus:border-acento focus:outline-none"
      >
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <Icone nome="setaBaixo" tamanho={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-fraca" />
    </label>
  )
}

/** Campo de tempo (m:ss.s) que só aplica ao sair ou apertar Enter. */
export function CampoTempo({ rotulo, valor, aoMudar }) {
  const [texto, setTexto] = useState(tempo(valor))
  const [editando, setEditando] = useState(false)
  // Lê o valor do próprio campo: o estado pode ainda não ter sido atualizado.
  const aplicar = (e) => {
    setEditando(false)
    const lido = lerTempo(e?.currentTarget?.value ?? texto)
    if (!Number.isNaN(lido)) aoMudar(lido)
  }
  return (
    <label className="flex flex-col gap-1 text-[0.6875rem] font-semibold tracking-wide text-fraca uppercase">
      {rotulo}
      <input
        value={editando ? texto : tempo(valor)}
        onFocus={() => {
          setTexto(tempo(valor))
          setEditando(true)
        }}
        onChange={(e) => {
          setEditando(true)
          setTexto(e.target.value)
        }}
        onBlur={aplicar}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        inputMode="decimal"
        className="h-9 w-24 rounded-lg border border-borda-forte bg-superficie px-2.5 text-sm font-semibold text-tinta normal-case tabular-nums focus:border-acento focus:outline-none"
      />
    </label>
  )
}

