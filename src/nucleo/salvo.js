import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { guardarComArquivos, lerComArquivos } from './arquivosSalvos'
import { useTarefa } from './tarefa'

/*
 * Tudo o que a pessoa está fazendo numa ferramenta fica salvo no navegador
 * (IndexedDB, com os arquivos junto): sair do site sem querer e voltar
 * continua de onde parou. Nada sai do aparelho.
 *
 *   const [arquivos, setArquivos] = useSalvo('arquivos', [])
 *
 * funciona como useState (o 3º valor diz se o que estava salvo já foi lido); a chave ganha o prefixo da ferramenta atual
 * (ContextoSalvo, montado pela página da ferramenta). Fora de uma ferramenta,
 * é um useState comum.
 */

export const ContextoSalvo = createContext(null)

/** Igualdade estrutural simples (para não "recuperar" o estado inicial). */
function iguais(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (a instanceof Blob || b instanceof Blob) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  return ka.length === kb.length && ka.every((k) => iguais(a[k], b[k]))
}

/** Prefixo das chaves da ferramenta atual (ou do projeto aberto); fora de uma ferramenta, `padrao`. */
export const usePrefixoSalvo = (padrao) => useContext(ContextoSalvo)?.prefixo ?? padrao

export function useSalvo(nome, inicial) {
  const ctx = useContext(ContextoSalvo)
  const chave = ctx ? `${ctx.prefixo}${nome}` : null
  const [valor, setValorBruto] = useState(inicial)
  const atual = useRef(valor)
  atual.current = valor
  const carregado = useRef(!chave)
  const [pronto, setPronto] = useState(!chave)
  const mexeu = useRef(false)
  const sujo = useRef(false) // a pessoa mudou algo que ainda não foi gravado
  const inicialRef = useRef(inicial)

  // A pessoa mexeu antes de o salvo chegar: o que ela fez vale mais.
  const setValor = useCallback((v) => {
    mexeu.current = true
    sujo.current = true
    setValorBruto(v)
  }, [])

  // Só grava o que a pessoa mudou: nunca regrava o padrão por cima do que estava salvo
  // (por exemplo, se a leitura falhou com o banco ocupado).
  const gravar = useCallback(() => {
    if (!chave || !carregado.current || !sujo.current || ctx?.descartando?.current) return
    sujo.current = false
    guardarComArquivos(chave, { v: atual.current, quando: Date.now() }, ctx.prefixo).catch((e) => {
      // Não gravou (banco ocupado, sem espaço…): tenta de novo na próxima oportunidade.
      console.warn(`Não foi possível salvar "${chave}":`, e)
      sujo.current = true
    })
  }, [chave, ctx])

  useEffect(() => {
    if (!chave) return undefined
    let vivo = true
    lerComArquivos(chave, ctx.prefixo)
      .then((salvo) => {
        if (!vivo) return
        carregado.current = true
        setPronto(true)
        // A pessoa mexeu enquanto o salvo era lido (banco lento): grava já o que ela fez.
        if (mexeu.current) return gravar()
        if (salvo && salvo.v !== undefined && !iguais(salvo.v, inicialRef.current)) {
          setValorBruto(salvo.v)
          ctx?.aoRecuperar?.(salvo.quando)
        }
      })
      .catch((e) => {
        if (!vivo) return
        // Não deu para ler: segue com o padrão, mas só grava se a pessoa mudar algo.
        console.warn(`Não foi possível ler "${chave}":`, e)
        carregado.current = true
        setPronto(true)
        if (mexeu.current) gravar()
      })
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave])

  // Grava pouco depois de cada mudança…
  useEffect(() => {
    if (!chave || !carregado.current) return undefined
    const t = setTimeout(gravar, 350)
    return () => clearTimeout(t)
  }, [valor, chave, gravar])

  // …e na hora ao esconder a página ou sair da ferramenta.
  useEffect(() => {
    if (!chave) return undefined
    const aoEsconder = () => document.visibilityState === 'hidden' && gravar()
    document.addEventListener('visibilitychange', aoEsconder)
    addEventListener('pagehide', gravar)
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder)
      removeEventListener('pagehide', gravar)
      gravar()
    }
  }, [chave, gravar])

  return [valor, setValor, pronto]
}

/**
 * useTarefa com o resultado salvo: terminou e a pessoa saiu antes de baixar?
 * Ao voltar, o resultado aparece de novo. Começar outra operação apaga o antigo.
 */
export function useTarefaSalva(nome = 'resultado') {
  const tarefa = useTarefa()
  const [salvo, setSalvo] = useSalvo(nome, null)
  const { fase, resultado, duracao, restaurar, reiniciar } = tarefa

  useEffect(() => {
    if (fase === 'pronto' && resultado != null) setSalvo({ resultado, duracao })
    else if (fase === 'processando') setSalvo(null)
  }, [fase, resultado, duracao, setSalvo])

  useEffect(() => {
    if (salvo && fase === 'ocioso') restaurar(salvo.resultado, salvo.duracao)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salvo])

  const reiniciarSalvo = useCallback(() => {
    setSalvo(null)
    reiniciar()
  }, [setSalvo, reiniciar])

  return { ...tarefa, reiniciar: reiniciarSalvo }
}
