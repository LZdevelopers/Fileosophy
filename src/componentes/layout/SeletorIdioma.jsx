import { useEffect, useRef, useState } from 'react'
import { idioma, t } from '../../i18n/index.js'
import { COOKIE_IDIOMA, IDIOMAS, caminhoNoIdioma, infoIdioma } from '../../i18n/idiomas.js'
import { useRota } from '../../nucleo/roteador'
import { Icone } from '../Icone'

const UM_ANO = 60 * 60 * 24 * 365

/**
 * Guarda a escolha num cookie: a Vercel lê e leva direto à língua certa nas
 * próximas visitas (ver dev/vercel-rotas.mjs). Vale para o português também
 * (impede o redirecionamento pela língua do navegador).
 */
function lembrarIdioma(codigo) {
  const seguro = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${COOKIE_IDIOMA}=${codigo}; Path=/; Max-Age=${UM_ANO}; SameSite=Lax${seguro}`
}

/**
 * Seletor de língua (no topo, ao lado do tema). Cada opção é um link comum
 * para a mesma página na outra língua: funciona sem JavaScript e os
 * buscadores seguem. Trocar de língua carrega a página de novo.
 */
export function SeletorIdioma({ className = '' }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  const { caminho } = useRota()
  const atual = infoIdioma(idioma())

  useEffect(() => {
    if (!aberto) return
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false)
    const tecla = (e) => e.key === 'Escape' && setAberto(false)
    addEventListener('pointerdown', fora)
    addEventListener('keydown', tecla)
    return () => {
      removeEventListener('pointerdown', fora)
      removeEventListener('keydown', tecla)
    }
  }, [aberto])

  return (
    <div ref={caixa} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-haspopup="true"
        aria-label={t('Língua: {nome}', { nome: atual.nome })}
        title={t('Mudar a língua')}
        className="flex h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-suave uppercase transition-colors hover:bg-superficie-2 hover:text-tinta"
      >
        <Icone nome="globo" tamanho={17} />
        {atual.codigo}
      </button>
      {aberto ? (
        <ul className="absolute right-0 z-50 mt-1.5 w-44 overflow-hidden rounded-xl border border-borda bg-superficie p-1 shadow-[var(--shadow-flutuante)]">
          {IDIOMAS.map((i) => {
            const escolhido = i.codigo === atual.codigo
            return (
              <li key={i.codigo}>
                <a
                  href={caminhoNoIdioma(caminho, i.codigo)}
                  hrefLang={i.tag}
                  lang={i.tag}
                  aria-current={escolhido ? 'true' : undefined}
                  onClick={(e) => {
                    lembrarIdioma(i.codigo)
                    if (escolhido) {
                      e.preventDefault()
                      setAberto(false)
                      return
                    }
                    // Mantém a busca e a âncora da página atual.
                    e.currentTarget.href = caminhoNoIdioma(caminho, i.codigo) + location.search + location.hash
                  }}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors hover:bg-superficie-2 ${escolhido ? 'font-semibold text-tinta' : 'text-suave hover:text-tinta'}`}
                >
                  {i.nome}
                  {escolhido ? <Icone nome="check" tamanho={15} /> : null}
                </a>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
