import { useEffect } from 'react'
import { produto } from '../../textos'
import { Link } from '../../nucleo/roteador'

/**
 * Logo: Atlas segurando um arquivo (public/logos/logo-atlas.svg), desenhado na
 * cor do texto por máscara CSS, então segue o tema (branco no escuro, preto no
 * claro). PROPORCAO = largura / altura do desenho.
 */
const PROPORCAO = 375 / 663
const ALTURA = 44

/**
 * Favicons em teste: abra qualquer página com ?favicon=1, 2, 3, 4 ou 5 para ver
 * na aba (a escolha fica guardada neste navegador; ?favicon=padrao volta ao
 * do index.html). Escolhido o favicon, ele vira o padrão e isto sai.
 */
const FAVICONS = ['1', '2', '3', '4', '5']
const CHAVE_FAVICON = 'favicon-em-teste'

function useFaviconEmTeste() {
  useEffect(() => {
    try {
      const pedido = new URLSearchParams(window.location.search).get('favicon')
      if (pedido === 'padrao') localStorage.removeItem(CHAVE_FAVICON)
      else if (FAVICONS.includes(pedido)) localStorage.setItem(CHAVE_FAVICON, pedido)
      const escolhido = localStorage.getItem(CHAVE_FAVICON)
      if (!FAVICONS.includes(escolhido)) return
      for (const link of document.querySelectorAll('link[rel="icon"]')) {
        link.setAttribute('href', `/logos/favicon-atlas-${escolhido}.svg`)
        link.setAttribute('type', 'image/svg+xml')
      }
    } catch {
      // sem localStorage (modo privado restrito): fica o favicon do index.html
    }
  }, [])
}

export function Simbolo({ altura = ALTURA, className = '' }) {
  const url = 'url(/logos/logo-atlas.svg)'
  return (
    <span
      aria-hidden="true"
      data-logo="atlas"
      className={`block shrink-0 bg-current text-tinta ${className}`}
      style={{ width: Math.round(altura * PROPORCAO), height: altura, maskImage: url, WebkitMaskImage: url, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }}
    />
  )
}

export function Marca({ className = '' }) {
  useFaviconEmTeste()
  return (
    <Link para="/" className={`inline-flex items-center gap-2.5 rounded-lg ${className}`} aria-label={`${produto.nome} — página inicial`}>
      <Simbolo />
      <span className="font-display text-[1.15rem] leading-none font-extrabold tracking-[-0.03em] text-tinta">{produto.nome}</span>
    </Link>
  )
}

/**
 * Assinatura "Um projeto LZdev [símbolo]": o símbolo oficial (a estrela, usada como
 * máscara para ter a cor do texto) fica logo depois do nome; os dois formam o
 * link e, ao passar o mouse, mudam juntos de cor com uma transição suave.
 */
export function AssinaturaLzdev() {
  return (
    <p className="inline-flex items-center gap-2 text-sm text-fraca">
      <span>Um projeto</span>
      <a
        href="https://lzdev.com.br"
        target="_blank"
        rel="noopener noreferrer"
        className="group inline-flex items-center gap-1.5 rounded-sm font-display font-extrabold text-tinta underline-offset-4 transition-colors duration-300 hover:text-acento"
      >
        <span className="group-hover:underline">LZdev</span>
        <span
          aria-hidden="true"
          className="block size-7 bg-current transition-colors duration-300"
          style={{ maskImage: 'url(/lzdev-marca.png)', WebkitMaskImage: 'url(/lzdev-marca.png)', maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat' }}
        />
      </a>
    </p>
  )
}
