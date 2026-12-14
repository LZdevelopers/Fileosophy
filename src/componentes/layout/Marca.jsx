import { useEffect, useState } from 'react'
import { produto } from '../../textos'
import { Link } from '../../nucleo/roteador'

/**
 * Logos em teste (public/logos/). Abra qualquer página com ?logo=atlas,
 * ?logo=filosofo, ?logo=pensador ou ?logo=criacao para ver o logo e o favicon
 * dele; a escolha fica guardada neste navegador. ?logo=padrao volta ao símbolo
 * atual. Quando a marca for escolhida, ela vira o padrão e isto sai.
 * `proporcao` = largura / altura do desenho; `altura` em px no cabeçalho.
 */
export const LOGOS = {
  atlas: { nome: 'Atlas', proporcao: 375 / 663, altura: 44 },
  filosofo: { nome: 'Filósofo', proporcao: 717 / 1012, altura: 44 },
  pensador: { nome: 'Pensador', proporcao: 448 / 910, altura: 44 },
  criacao: { nome: 'Criação', proporcao: 1293 / 341, altura: 30 },
}
const CHAVE_LOGO = 'logo-em-teste'

function trocarFavicon(href) {
  for (const link of document.querySelectorAll('link[rel="icon"]')) {
    link.dataset.original ??= link.getAttribute('href')
    link.setAttribute('href', href ?? link.dataset.original)
    if (href) link.setAttribute('type', 'image/svg+xml')
  }
}

/** Logo em teste: lê ?logo= (ou a última escolha) depois de montar, para não quebrar a hidratação. */
function useLogoEmTeste() {
  const [logo, setLogo] = useState(null)
  useEffect(() => {
    try {
      const pedido = new URLSearchParams(window.location.search).get('logo')
      if (pedido === 'padrao') localStorage.removeItem(CHAVE_LOGO)
      else if (LOGOS[pedido]) localStorage.setItem(CHAVE_LOGO, pedido)
      const escolhido = localStorage.getItem(CHAVE_LOGO)
      const valido = LOGOS[escolhido] ? escolhido : null
      setLogo(valido)
      trocarFavicon(valido ? `/logos/favicon-${valido}.svg` : null)
    } catch {
      // sem localStorage (modo privado restrito): fica o símbolo atual
    }
  }, [])
  return logo
}

/** Desenho do logo na cor do texto (máscara CSS: o SVG vira a forma, a cor vem do tema). */
function LogoDesenho({ id }) {
  const { proporcao, altura } = LOGOS[id]
  const url = `url(/logos/logo-${id}.svg)`
  return (
    <span
      aria-hidden="true"
      data-logo={id}
      className="block shrink-0 bg-current text-tinta"
      style={{ width: Math.round(altura * proporcao), height: altura, maskImage: url, WebkitMaskImage: url, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }}
    />
  )
}

/**
 * Símbolo provisório: duas folhas sobrepostas (arquivo entrando → arquivo
 * saindo), na cor de ação do tema. Nome e símbolo mudam só aqui e em
 * src/textos.js quando a marca for definida.
 */
export function Simbolo({ tamanho = 28, className = '' }) {
  return (
    <svg viewBox="0 0 32 32" width={tamanho} height={tamanho} aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="8" className="fill-marca" />
      <path d="M9 9.5A1.5 1.5 0 0 1 10.5 8H16l4 4v7.5a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 9 19.5z" className="fill-sobre-marca" opacity="0.38" />
      <path
        d="M13 12.5a1.5 1.5 0 0 1 1.5-1.5H20l4 4v8.5a1.5 1.5 0 0 1-1.5 1.5h-8a1.5 1.5 0 0 1-1.5-1.5z"
        className="fill-sobre-marca"
      />
      <path d="M17 19.2h3.6m0 0-1.5-1.5m1.5 1.5-1.5 1.5" className="stroke-marca" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Marca({ className = '' }) {
  const logo = useLogoEmTeste()
  return (
    <Link para="/" className={`inline-flex items-center gap-2.5 rounded-lg ${className}`} aria-label={`${produto.nome} — página inicial`}>
      {logo ? <LogoDesenho id={logo} /> : <Simbolo />}
      <span className="font-display text-[1.15rem] leading-none font-extrabold tracking-[-0.03em] text-tinta">{produto.nome}</span>
    </Link>
  )
}

/**
 * Assinatura "Um projeto LZdev" com o símbolo oficial (estrela branca sem
 * fundo; no tema claro é invertida para preto). Só "LZdev" é link.
 */
export function AssinaturaLzdev() {
  return (
    <p className="inline-flex items-center gap-2.5 text-sm text-fraca">
      <img src="/lzdev-marca.png" alt="" width="28" height="28" className="size-7 invert escuro:invert-0" />
      <span>
        Um projeto{' '}
        <a
          href="https://lzdev.com.br"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-sm font-display font-extrabold text-tinta underline-offset-4 transition-colors hover:text-acento hover:underline"
        >
          LZdev
        </a>
      </span>
    </p>
  )
}
