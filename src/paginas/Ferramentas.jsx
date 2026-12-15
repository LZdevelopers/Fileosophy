import { useEffect, useMemo, useState } from 'react'
import { EspacoAnuncio } from '../anuncios/EspacoAnuncio'
import { Icone } from '../componentes/Icone'
import { GradeCartoes } from '../componentes/ListaFerramentas'
import { ehEditor } from '../componentes/ferramenta/Atalhos'
import { SeloCategoria } from '../componentes/ui'
import { t } from '../i18n/index.js'
import { PAGINAS, buscarFerramentas, caminhoDaCategoria, categoriaDa, categoriaPorId, categoriasComFerramentas, ferramentaPorSlug, ferramentas, ferramentasDaCategoria, gruposDaCategoria, normalizar } from '../ferramentas/catalogo'

/**
 * Todas as ferramentas, no jeito do iLovePDF: título grande, filtros em
 * pílulas no centro e uma grade de cartões. /tools#audio abre filtrado.
 */
export function Ferramentas() {
  const cats = categoriasComFerramentas()
  const [aba, setAba] = useState('todas')
  const [busca, setBusca] = useState('')

  useEffect(() => {
    const ler = () => {
      const c = categoriaPorId(decodeURIComponent(location.hash.slice(1)))
      if (c) setAba(c.id)
    }
    ler()
    addEventListener('hashchange', ler)
    return () => removeEventListener('hashchange', ler)
  }, [])

  const escolher = (id) => {
    setAba(id)
    history.replaceState(null, '', id === 'todas' ? PAGINAS.ferramentas : caminhoDaCategoria(categoriaPorId(id)))
  }

  const termo = normalizar(busca.trim())
  const lista = useMemo(() => {
    // Com busca: a mesma do topo do site (sinônimos, plural…), na ordem de relevância.
    if (termo) return buscarFerramentas(busca, Infinity).filter((f) => aba === 'todas' || categoriaDa(f)?.id === aba)
    const conversor = ferramentaPorSlug('converter')
    const todas = [...(aba === 'todas' && conversor ? [conversor] : []), ...cats.filter((c) => aba === 'todas' || c.id === aba).flatMap((c) => [...ferramentasDaCategoria(c.id)].sort((x, y) => Number(ehEditor(y)) - Number(ehEditor(x))))]
    return todas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aba, termo])

  // Categoria com grupos (PDF), sem busca: o editor no topo e as outras em grupos.
  const grupos = aba !== 'todas' && !termo ? gruposDaCategoria(aba) : null
  const editores = grupos ? lista.filter(ehEditor) : []

  // Cada página que aparece no menu conta uma vez (o conversor, que não tem categoria, entra em "Todas").
  const contagem = (id) => (id === 'todas' ? ferramentas.length : ferramentasDaCategoria(id).length)

  return (
    <div className="mx-auto w-full max-w-[118rem] px-4 pt-8 sm:px-8 sm:pt-10">
      <header className="mx-auto max-w-4xl text-center">
        <h1 className="text-[clamp(2.2rem,4.2vw,3.5rem)] leading-[1.06] font-extrabold tracking-[-0.03em]">{t('Todas as ferramentas para os seus arquivos')}</h1>
        <p className="mt-4 text-lg text-suave sm:text-xl">{t('Vídeo, áudio, imagens, PDF, documentos e compactados. Grátis, sem cadastro e, quase sempre, sem enviar nada para ninguém.')}</p>
      </header>

      <div className="mt-8 flex flex-col items-center gap-5">
        <div role="tablist" aria-label={t('Categorias')} className="flex max-w-full flex-wrap justify-center gap-2">
          {[{ id: 'todas', nome: t('Todas') }, ...cats].map((c) => {
            const ativa = aba === c.id
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={ativa}
                onClick={() => escolher(c.id)}
                className={`inline-flex h-12 items-center gap-2.5 rounded-full border px-5 text-base font-semibold transition-colors ${ativa ? 'border-marca bg-marca text-sobre-marca' : 'border-borda bg-superficie text-texto hover:border-borda-forte hover:text-tinta'}`}
              >
                {c.id !== 'todas' ? <SeloCategoria categoria={c.id} icone={c.id} tamanho="pp" className="-ml-2.5 !rounded-full" /> : null}
                {c.nome}
                <span className={`text-xs tabular-nums ${ativa ? 'opacity-70' : 'text-fraca'}`}>{contagem(c.id)}</span>
              </button>
            )
          })}
        </div>
        <label className="relative w-full max-w-md">
          <span className="sr-only">{t('Filtrar ferramentas')}</span>
          <Icone nome="buscar" tamanho={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-fraca" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={t('Filtrar: cortar, mp3, pdf…')}
            className="h-12 w-full rounded-full border border-borda bg-superficie pr-4 pl-11 text-base text-tinta placeholder:text-fraca focus:border-acento focus:outline-none"
          />
        </label>
      </div>

      <div key={`${aba}|${termo}`} className="mt-10">
        {grupos ? (
          <div className="flex flex-col gap-12">
            {editores.length ? <GradeCartoes lista={editores} rotulo={t('Editor')} grande /> : null}
            {grupos.map((g) => (
              <section key={g.id} aria-labelledby={`grupo-${g.id}`} data-grupo={g.id}>
                <h2 id={`grupo-${g.id}`} className="mb-5 font-display text-2xl font-bold tracking-[-0.01em] text-tinta">
                  {g.nome}
                </h2>
                <GradeCartoes lista={g.itens} rotulo={g.nome} grande />
              </section>
            ))}
          </div>
        ) : lista.length ? (
          <GradeCartoes lista={lista} rotulo={t('Ferramentas')} grande />
        ) : (
          <p className="py-16 text-center text-suave">
            {t('Nenhuma ferramenta com “{busca}”.', { busca })}{' '}
            <button type="button" className="font-semibold text-tinta underline" onClick={() => setBusca('')}>
              {t('Limpar a busca')}
            </button>
          </p>
        )}
        <EspacoAnuncio id="ferramentas-lista" className="mt-16" />
      </div>
    </div>
  )
}
