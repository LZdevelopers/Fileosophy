import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { caminhoDa, ferramentas } from '../ferramentas/catalogo'
import { naLingua } from '../i18n/index.js'
import { caminhoSemIdioma, idiomaDoCaminho } from '../i18n/idiomas.js'

/**
 * Roteador mínimo. As rotas do site são estáticas (catálogo de ferramentas),
 * então não precisamos de um framework: cada endereço é pré-renderizado no
 * build (dev/prerenderizar.mjs) e, no navegador, a navegação interna troca só
 * o conteúdo via History API — sem recarregar a página.
 *
 * Línguas: o endereço completo tem o prefixo (/en/pdf/merge), mas o roteador
 * entrega aos componentes o caminho SEM ele (/pdf/merge), igual nas três
 * línguas. Links e navegar() recebem o caminho sem prefixo e acrescentam o da
 * página (naLingua). Ir para outra língua recarrega a página.
 *
 * A troca é feita em `startTransition`: enquanto o código da próxima
 * ferramenta carrega, a página atual continua na tela (sem "piscar" vazio).
 */

/**
 * Páginas servidas com isolamento entre origens (COOP/COEP, ver vercel.json):
 * libera várias threads para a IA no processador e o LibreOffice do navegador
 * (editor de documentos e conversor). Vêm do catálogo (`isolada`). O isolamento vale para o
 * documento inteiro, então entrar ou sair delas recarrega a página (senão os
 * vídeos incorporados de outras páginas, como os do YouTube, quebrariam).
 */
export const ISOLADAS = new Set(ferramentas.filter((f) => f.isolada).map(caminhoDa))

const ContextoRota = createContext({ caminho: '/', navegar: () => {} })

/** "/pdf/merge/" → "/pdf/merge"; "" → "/". */
export function normalizarCaminho(caminho) {
  const limpo = String(caminho || '/').split(/[?#]/)[0].replace(/\/+$/, '')
  return limpo || '/'
}

export function Roteador({ caminhoInicial, children }) {
  // Caminho sem o prefixo da língua (a língua não muda sem recarregar).
  const [caminho, setCaminho] = useState(() => caminhoSemIdioma(normalizarCaminho(caminhoInicial)))

  useEffect(() => {
    const aoVoltar = () => startTransition(() => setCaminho(caminhoSemIdioma(normalizarCaminho(location.pathname))))
    addEventListener('popstate', aoVoltar)
    return () => removeEventListener('popstate', aoVoltar)
  }, [])

  const navegar = useCallback((destino, { substituir = false } = {}) => {
    const url = new URL(naLingua(destino), location.href)
    if (url.origin !== location.origin) {
      location.href = url.href
      return
    }
    const novo = normalizarCaminho(url.pathname)
    const atual = normalizarCaminho(location.pathname)
    const semLingua = caminhoSemIdioma(novo)
    const trocaLingua = idiomaDoCaminho(novo) !== idiomaDoCaminho(atual)
    if (trocaLingua || (novo !== atual && (ISOLADAS.has(semLingua) || ISOLADAS.has(caminhoSemIdioma(atual))))) {
      // Outra língua, ou entra/sai de uma página isolada: carrega o documento de novo.
      location.href = novo + url.search + url.hash
      return
    }
    history[substituir ? 'replaceState' : 'pushState'](null, '', novo + url.search + url.hash)
    startTransition(() => setCaminho(semLingua))
    if (url.hash) {
      // A página nova renderiza numa transição: espera a âncora aparecer (até ~0,5 s).
      const id = decodeURIComponent(url.hash.slice(1))
      let tentativas = 0
      const rolar = () => {
        const alvo = document.getElementById(id)
        if (alvo) alvo.scrollIntoView({ block: 'start' })
        else if ((tentativas += 1) < 30) requestAnimationFrame(rolar)
        else scrollTo({ top: 0 })
      }
      requestAnimationFrame(rolar)
    } else {
      scrollTo({ top: 0 })
    }
  }, [])

  const valor = useMemo(() => ({ caminho, navegar }), [caminho, navegar])
  return <ContextoRota.Provider value={valor}>{children}</ContextoRota.Provider>
}

export const useRota = () => useContext(ContextoRota)

/**
 * <a> que navega sem recarregar quando o destino é interno. Cliques com
 * Ctrl/⌘/Shift/botão do meio, `target` ou `download` seguem o comportamento
 * normal do navegador (abrir em nova aba etc.).
 */
export function Link({ para, onClick, children, ...props }) {
  const { navegar } = useRota()
  return (
    <a
      href={naLingua(para)}
      onClick={(evento) => {
        onClick?.(evento)
        if (
          evento.defaultPrevented ||
          evento.button !== 0 ||
          evento.metaKey ||
          evento.ctrlKey ||
          evento.shiftKey ||
          evento.altKey ||
          props.target ||
          props.download
        ) {
          return
        }
        evento.preventDefault()
        navegar(para)
      }}
      {...props}
    >
      {children}
    </a>
  )
}
