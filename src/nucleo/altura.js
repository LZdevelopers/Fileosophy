import { useContext, useLayoutEffect, useState } from 'react'
import { ContextoEmEdicao } from './edicao'

/**
 * Editores em tela cheia: o editor ocupa exatamente o resto da janela (do
 * ponto onde ele começa até embaixo) e a PÁGINA não rola — o que não couber
 * rola dentro do próprio editor. Devolve a altura em px; antes de medir (e no
 * HTML pré-renderizado), uma estimativa em CSS (--altura-editor, em app.css),
 * para a página não pular quando a medida chega.
 *
 * Antes de abrir um arquivo (página de ferramenta sem nada em edição), a página
 * rola normalmente: abaixo do editor vem o texto da ferramenta (para que serve,
 * perguntas…). A trava liga quando um arquivo é aberto.
 *
 *   const raiz = useRef(null)
 *   const altura = useAlturaDaTela(raiz)
 *   <div ref={raiz} style={altura ? { height: altura } : undefined} className="overflow-y-auto">
 */
export function useAlturaDaTela(ref, { margem = 12, minimo = 320 } = {}) {
  const [altura, setAltura] = useState('var(--altura-editor)')
  const emEdicao = useContext(ContextoEmEdicao)
  const travar = emEdicao !== false
  useLayoutEffect(() => {
    const html = document.documentElement
    const antes = html.style.overflow
    if (travar) {
      html.style.overflow = 'hidden'
      scrollTo({ top: 0 })
    }
    const medir = () => {
      // Posição na página (não na janela): sem a trava, a página pode estar rolada.
      const topo = (ref.current?.getBoundingClientRect().top ?? 0) + scrollY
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
  }, [ref, margem, minimo, travar])
  return altura
}
