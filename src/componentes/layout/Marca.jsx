import { produto } from '../../textos'
import { Link } from '../../nucleo/roteador'
import { t } from '../../i18n/index.js'
import { Trad } from '../../i18n/Trad.jsx'

/**
 * Logo: Atlas segurando um arquivo (public/logos/logo-atlas.svg), desenhado na
 * cor do texto por máscara CSS, então segue o tema (branco no escuro, preto no
 * claro). PROPORCAO = largura / altura do desenho.
 */
const PROPORCAO = 375 / 663
const ALTURA = 48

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
  return (
    <Link para="/" className={`inline-flex items-center gap-2.5 rounded-lg ${className}`} aria-label={t('{nome} — página inicial', { nome: produto.nome })}>
      <Simbolo />
      <span className="font-display text-[1.3rem] leading-none font-extrabold tracking-[-0.03em] text-tinta">{produto.nome}</span>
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
      <Trad
        texto="Um projeto {lzdev}"
        lzdev={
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
        }
      />
    </p>
  )
}
