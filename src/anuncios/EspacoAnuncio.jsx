import { useEffect, useRef, useState } from 'react'
import { categoriaDa } from '../ferramentas/catalogo'
import { ISOLADAS, useRota } from '../nucleo/roteador'
import { resolverRota } from '../nucleo/rotas'
import { ANUNCIOS, anunciosLigados } from './config'
import { precisaPerguntar, useEscolhaDeAnuncios } from './consentimento'
import { t } from '../i18n/index.js'

/** O script do AdSense, uma vez por página (só quando um espaço vai aparecer). */
let scriptPedido = false
function carregarScript() {
  if (scriptPedido) return
  scriptPedido = true
  const s = document.createElement('script')
  s.async = true
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ANUNCIOS.cliente}`
  s.crossOrigin = 'anonymous'
  document.head.append(s)
}

/** Esta página pode ter anúncios? (regras fixas de anuncios/config.js + exceções configuradas) */
export function paginaPermiteAnuncios(caminho) {
  if (!anunciosLigados() || ISOLADAS.has(caminho)) return false
  const rota = resolverRota(caminho)
  if (rota.tipo === '404' || rota.tipo === 'redirecionar') return false
  if (ANUNCIOS.semAnuncios.caminhos.includes(caminho)) return false
  if (rota.tipo === 'ferramenta') {
    if (rota.ferramenta.telaCheia && !ANUNCIOS.editores) return false
    const c = categoriaDa(rota.ferramenta)
    if (c && ANUNCIOS.semAnuncios.categorias.includes(c.id)) return false
  }
  return true
}

/**
 * Espaço de anúncio (anuncios/config.js → espacos). Sem anúncios ligados, sem
 * slot configurado, numa página sem anúncios ou antes da escolha da pessoa:
 * não desenha nada. Com tudo certo: um bloco com altura reservada (não empurra
 * o conteúdo quando o anúncio chega) e o rótulo "Publicidade".
 *
 * Só no navegador: o HTML pré-renderizado nunca tem anúncio (a escolha da
 * pessoa só existe no navegador).
 */
export function EspacoAnuncio({ id, className = '' }) {
  const { caminho } = useRota()
  const escolha = useEscolhaDeAnuncios()
  const [montado, setMontado] = useState(false)
  useEffect(() => setMontado(true), [])
  const espaco = ANUNCIOS.espacos[id]
  const pode = montado && espaco?.slot && paginaPermiteAnuncios(caminho) && (!precisaPerguntar() || escolha)

  const ins = useRef(null)
  useEffect(() => {
    if (!pode || !ins.current) return
    if (escolha === 'nao-personalizados') (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = 1
    carregarScript()
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      /* bloqueador de anúncios ou falha da rede: o espaço fica vazio */
    }
  }, [pode, escolha])

  if (!pode) return null
  return (
    <aside aria-label={t('Publicidade')} className={`mx-auto w-full max-w-3xl ${className}`}>
      <p className="mb-1 text-[0.6875rem] tracking-wide text-fraca uppercase">{t('Publicidade')}</p>
      <div style={{ minHeight: espaco.altura }} className="overflow-hidden rounded-[var(--radius-cartao)] border border-borda bg-fundo-suave">
        <ins
          ref={ins}
          className="adsbygoogle block"
          style={{ display: 'block', minHeight: espaco.altura }}
          data-ad-client={ANUNCIOS.cliente}
          data-ad-slot={espaco.slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  )
}
