import { useEffect, useState } from 'react'
import { Botao } from '../componentes/ui'
import { PAGINAS } from '../ferramentas/catalogo'
import { Link } from '../nucleo/roteador'
import { t } from '../i18n/index.js'
import { escolherAnuncios, precisaPerguntar, useEscolhaDeAnuncios } from './consentimento'

/**
 * Pergunta sobre anúncios personalizados (LGPD). Só existe com anúncios
 * ligados e consentimento 'proprio' (anuncios/config.js); até a pessoa
 * escolher, nenhum anúncio é carregado. As duas opções têm o mesmo peso
 * visual: recusar é tão fácil quanto aceitar.
 */
export function AvisoAnuncios() {
  const escolha = useEscolhaDeAnuncios()
  const [montado, setMontado] = useState(false)
  useEffect(() => setMontado(true), [])
  if (!montado || !precisaPerguntar() || escolha) return null
  return (
    <div role="dialog" aria-labelledby="aviso-anuncios-titulo" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-[var(--radius-cartao)] border border-borda bg-superficie p-4 shadow-lg sm:inset-x-6">
      <p id="aviso-anuncios-titulo" className="text-sm font-semibold text-tinta">
        {t('Anúncios mantêm o site gratuito')}
      </p>
      <p className="mt-1 text-sm text-suave">
        {t('Seus arquivos continuam no seu aparelho. Você escolhe se os anúncios podem usar cookies para mostrar o que combina com seus interesses.')}{' '}
        <Link para={PAGINAS.cookies} className="font-semibold text-tinta underline underline-offset-4">
          {t('Saiba mais')}
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Botao variante="secundario" tamanho="p" onClick={() => escolherAnuncios('nao-personalizados')}>
          {t('Só anúncios não personalizados')}
        </Botao>
        <Botao variante="secundario" tamanho="p" onClick={() => escolherAnuncios('personalizados')}>
          {t('Aceitar anúncios personalizados')}
        </Botao>
      </div>
    </div>
  )
}
