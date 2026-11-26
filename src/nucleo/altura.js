import { useLayoutEffect, useState } from 'react'

/**
 * Editores em tela cheia: o editor ocupa exatamente o resto da janela (do
 * ponto onde ele começa até embaixo) e a PÁGINA não rola — o que não couber
 * rola dentro do próprio editor. Devolve a altura em px (null antes de medir).
 *
 *   const raiz = useRef(null)
 *   const altura = useAlturaDaTela(raiz)
 *   <div ref={raiz} style={altura ? { height: altura } : undefined} className="overflow-y-auto">
 */
export function useAlturaDaTela(ref, { margem = 12, minimo = 320 } = {}) {
  const [altura, setAltura] = useState(null)
  useLayoutEffect(() => {
    const html = document.documentElement
    const antes = html.style.overflow
    html.style.overflow = 'hidden'
    scrollTo({ top: 0 })
    const medir = () => {
      const topo = ref.current?.getBoundingClientRect().top ?? 0
      setAltura(Math.max(minimo, Math.floor(innerHeight - topo - margem)))
    }
    medir()
    addEventListener('resize', medir)
    // O que fica acima (cabeçalho, avisos) pode mudar de altura depois.
    const obs = new ResizeObserver(medir)
    obs.observe(document.body)
    return () => {
      html.style.overflow = antes
      removeEventListener('resize', medir)
      obs.disconnect()
    }
  }, [ref, margem, minimo])
  return altura
}
