/*
 * Prévia do favicon "em uso": abas do navegador, favoritos, busca e atalhos,
 * tela inicial do celular e todos os tamanhos lado a lado. Cada ícone que
 * aparece aqui sai da mesma imagem-mestre e da mesma redução do arquivo
 * exportado (motor.js), no tamanho em pixels que o navegador usaria.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { TAMANHOS_FAVICON, USO_TAMANHO, iconeApple, iconeMascaravel, tamanhoDe } from './motor'
import { m, t } from '../../../i18n/index.js'

const CENARIOS = [
  { id: 'navegador', rotulo: m('Navegador'), icone: 'globo' },
  { id: 'busca', rotulo: m('Busca e atalhos'), icone: 'buscar' },
  { id: 'celular', rotulo: m('Celular'), icone: 'monitor' },
  { id: 'tamanhos', rotulo: m('Tamanhos'), icone: 'regua' },
]

/** Cache das reduções por mestre (cada tamanho é calculado uma vez por versão do desenho). */
function useReducoes(mestre, fundoApp) {
  return useMemo(() => {
    const cache = new Map()
    return (lado, variante = 'normal') => {
      if (!mestre) return null
      const k = `${variante}:${lado}`
      if (!cache.has(k)) cache.set(k, variante === 'apple' ? iconeApple(mestre, fundoApp, lado) : variante === 'mascara' ? iconeMascaravel(mestre, fundoApp, lado) : tamanhoDe(mestre, lado))
      return cache.get(k)
    }
  }, [mestre, fundoApp])
}

/** O ícone num canvas, em `css` px na tela e `px` px de verdade (o que o navegador usaria nesta tela). */
function Fav({ reducao, css, px, variante, className = '', pixelado = false, style }) {
  const ref = useRef(null)
  const dpr = typeof window === 'undefined' ? 1 : Math.min(3, window.devicePixelRatio || 1)
  const lado = px ?? Math.round(css * dpr)
  const fonte = reducao(lado, variante)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.width = lado
    el.height = lado
    const ctx = el.getContext('2d')
    ctx.clearRect(0, 0, lado, lado)
    if (fonte) ctx.drawImage(fonte, 0, 0)
  }, [fonte, lado])
  return <canvas ref={ref} className={className} style={{ width: css, height: css, imageRendering: pixelado ? 'pixelated' : 'auto', ...style }} aria-hidden="true" />
}

/** Ícone de outro site (letra numa cor): para as abas e atalhos "dos outros". */
function Outro({ letra, cor, tam = 16, redondo = false }) {
  return (
    <span className={`grid shrink-0 place-items-center font-bold text-white ${redondo ? 'rounded-full' : 'rounded-[3px]'}`} style={{ width: tam, height: tam, background: cor, fontSize: tam * 0.62, lineHeight: 1 }} aria-hidden="true">
      {letra}
    </span>
  )
}

export function PreviaFavicon({ mestre, nome, fundoApp = '#ffffff', className = '' }) {
  const [cenario, setCenario] = useState('navegador')
  const [escuro, setEscuro] = useState(false)
  const [android, setAndroid] = useState(false)
  const reducao = useReducoes(mestre, fundoApp)
  const titulo = nome?.trim() || t('Meu site')
  const dominio = `${(nome?.trim() || 'meusite').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'meusite'}.com.br`
  const cores = escuro
    ? { faixa: '#202124', aba: '#35363a', abaTexto: '#e8eaed', outra: '#9aa0a6', barra: '#35363a', campo: '#202124', campoTexto: '#e8eaed', pagina: '#202124', linha: '#3c4043' }
    : { faixa: '#dee1e6', aba: '#ffffff', abaTexto: '#202124', outra: '#5f6368', barra: '#ffffff', campo: '#f1f3f4', campoTexto: '#202124', pagina: '#ffffff', linha: '#e8eaed' }

  return (
    <section className={`cartao flex flex-col gap-2 p-2.5 ${className}`} aria-label={t('Prévia do favicon em uso')} data-previa-favicon="">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold tracking-wide text-fraca uppercase">{t('Prévia ao vivo')}</span>
        {CENARIOS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={cenario === c.id}
            onClick={() => setCenario(c.id)}
            data-cenario={c.id}
            className={`flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors ${cenario === c.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}
          >
            <Icone nome={c.icone} tamanho={13} />
            {t(c.rotulo)}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-1">
          {cenario === 'celular' ? (
            <button type="button" onClick={() => setAndroid((a) => !a)} className="h-7 rounded-full border border-borda px-2.5 text-xs font-semibold text-suave hover:text-tinta" data-previa-sistema="">
              {android ? 'Android' : 'iPhone'}
            </button>
          ) : (
            <button type="button" onClick={() => setEscuro((e) => !e)} className="flex h-7 items-center gap-1 rounded-full border border-borda px-2.5 text-xs font-semibold text-suave hover:text-tinta" data-previa-tema="" title={t('Tema do navegador')}>
              <Icone nome={escuro ? 'escuro' : 'claro'} tamanho={13} />
              {escuro ? t('Escuro') : t('Claro')}
            </button>
          )}
        </span>
      </div>

      <div className="min-h-0 overflow-x-auto overflow-y-hidden rounded-lg">
        {cenario === 'navegador' ? (
          <div className="min-w-[34rem] overflow-hidden rounded-lg border border-borda text-[12px]" style={{ background: cores.pagina }} data-cenario-ativo="navegador">
            {/* Abas */}
            <div className="flex items-end gap-0.5 px-2 pt-1.5" style={{ background: cores.faixa }}>
              {[
                { letra: 'N', cor: '#1a73e8', texto: t('Notícias de hoje') },
                { nosso: true },
                { letra: 'M', cor: '#d93025', texto: t('Caixa de entrada') },
              ].map((a, i) => (
                <div
                  key={i}
                  className={`flex h-8 w-44 min-w-0 items-center gap-2 rounded-t-lg px-3 ${a.nosso ? 'shadow-[0_-1px_2px_rgb(0_0_0/0.08)]' : ''}`}
                  style={{ background: a.nosso ? cores.aba : 'transparent', color: a.nosso ? cores.abaTexto : cores.outra }}
                  data-aba-nossa={a.nosso ? '' : undefined}
                >
                  {a.nosso ? <Fav reducao={reducao} css={16} /> : <Outro letra={a.letra} cor={a.cor} />}
                  <span className="min-w-0 flex-1 truncate">{a.nosso ? titulo : a.texto}</span>
                  <Icone nome="fechar" tamanho={12} />
                </div>
              ))}
              <span className="mb-1.5 ml-1 grid size-6 place-items-center rounded-full" style={{ color: cores.outra }}>
                <Icone nome="mais" tamanho={14} />
              </span>
            </div>
            {/* Endereço */}
            <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: cores.barra, color: cores.outra }}>
              <Icone nome="voltar" tamanho={14} />
              <Icone nome="setaDireita" tamanho={14} />
              <Icone nome="repetir" tamanho={14} />
              <div className="flex h-7 flex-1 items-center gap-2 rounded-full px-3" style={{ background: cores.campo, color: cores.campoTexto }}>
                <Icone nome="seguro" tamanho={12} />
                <span className="truncate">{dominio}</span>
                <span className="ml-auto" style={{ color: cores.outra }}>
                  <Icone nome="estrela" tamanho={13} />
                </span>
              </div>
            </div>
            {/* Favoritos */}
            <div className="flex items-center gap-3 border-b px-3 py-1" style={{ background: cores.barra, color: cores.abaTexto, borderColor: cores.linha }}>
              <span className="flex items-center gap-1.5" data-favorito-nosso="">
                <Fav reducao={reducao} css={16} />
                {titulo}
              </span>
              <span className="flex items-center gap-1.5" style={{ color: cores.outra }}>
                <Icone nome="pasta" tamanho={14} />
                {t('Trabalho')}
              </span>
              <span className="flex items-center gap-1.5" style={{ color: cores.outra }}>
                <Outro letra="V" cor="#ff0033" />
                {t('Vídeos')}
              </span>
              <span className="flex items-center gap-1.5" style={{ color: cores.outra }}>
                <Fav reducao={reducao} css={16} />
              </span>
            </div>
            {/* Página */}
            <div className="flex flex-col gap-2 p-4">
              <div className="h-3 w-1/3 rounded" style={{ background: cores.linha }} />
              <div className="h-2 w-2/3 rounded" style={{ background: cores.linha }} />
              <div className="h-2 w-1/2 rounded" style={{ background: cores.linha }} />
            </div>
          </div>
        ) : null}

        {cenario === 'busca' ? (
          <div className="flex min-w-[34rem] gap-4 rounded-lg border border-borda p-4 text-[12px]" style={{ background: cores.pagina, color: cores.abaTexto }} data-cenario-ativo="busca">
            {/* Resultado de busca */}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-full border" style={{ borderColor: cores.linha, background: escuro ? '#303134' : '#f1f3f4' }}>
                  <Fav reducao={reducao} css={18} />
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-medium">{titulo}</span>
                  <span className="truncate" style={{ color: cores.outra }}>
                    https://{dominio}
                  </span>
                </span>
              </div>
              <span className="text-[15px]" style={{ color: escuro ? '#8ab4f8' : '#1a0dab' }}>
                {t('{titulo} — página inicial', { titulo })}
              </span>
              <span style={{ color: cores.outra }}>{t('Assim o seu ícone aparece ao lado do site nos resultados de busca.')}</span>
            </div>
            {/* Atalhos da nova aba */}
            <div className="grid shrink-0 grid-cols-3 gap-x-3 gap-y-2">
              {[{ nosso: true }, { letra: 'N', cor: '#1a73e8', texto: t('Notícias') }, { letra: 'M', cor: '#d93025', texto: t('Email') }, { letra: 'V', cor: '#ff0033', texto: t('Vídeos') }, { letra: 'B', cor: '#0f9d58', texto: t('Banco') }, { letra: 'L', cor: '#f29900', texto: t('Loja') }].map((a, i) => (
                <span key={i} className="flex w-16 flex-col items-center gap-1" data-atalho-nosso={a.nosso ? '' : undefined}>
                  <span className="grid size-11 place-items-center rounded-full" style={{ background: escuro ? '#35363a' : '#f1f3f4' }}>
                    {a.nosso ? <Fav reducao={reducao} css={24} /> : <Outro letra={a.letra} cor={a.cor} tam={24} redondo />}
                  </span>
                  <span className="w-full truncate text-center text-[11px]">{a.nosso ? titulo : a.texto}</span>
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {cenario === 'celular' ? (
          <div className="flex min-w-[34rem] items-center justify-center gap-6 rounded-lg border border-borda bg-superficie-2 p-3" data-cenario-ativo="celular">
            <div className="relative w-56 overflow-hidden rounded-[1.75rem] border-4 border-black/80 p-4" style={{ background: 'linear-gradient(160deg,#4f46e5,#0ea5e9 55%,#22c55e)' }}>
              <div className="grid grid-cols-4 gap-x-3 gap-y-3">
                {[
                  ['#34c759', 'P'],
                  ['#ff9500', 'F'],
                  ['nosso'],
                  ['#007aff', 'M'],
                  ['#ff2d55', 'C'],
                  ['#5856d6', 'R'],
                  ['#ffcc00', 'N'],
                  ['#8e8e93', 'A'],
                ].map(([cor, letra], i) => (
                  <span key={i} className="flex flex-col items-center gap-1" data-app-nosso={cor === 'nosso' ? '' : undefined}>
                    {cor === 'nosso' ? (
                      android ? (
                        <Fav reducao={reducao} css={40} variante="mascara" className="rounded-full" />
                      ) : (
                        <Fav reducao={reducao} css={40} variante="apple" style={{ borderRadius: '22.5%' }} />
                      )
                    ) : (
                      <span className="grid size-10 place-items-center font-bold text-white" style={{ background: cor, borderRadius: android ? '50%' : '22.5%' }}>
                        {letra}
                      </span>
                    )}
                    <span className="w-12 truncate text-center text-[9px] text-white drop-shadow">{cor === 'nosso' ? titulo : [t('Fotos'), t('Fala'), '', t('Mapas'), t('Câmera'), t('Rádio'), t('Notas'), t('Ajustes')][i]}</span>
                  </span>
                ))}
              </div>
            </div>
            <p className="max-w-56 text-xs text-suave">
              {android
                ? t('Android: o sistema recorta o ícone adaptável (com fundo) em círculo, gota ou quadrado; o desenho fica na área segura do centro.')
                : t('iPhone e iPad usam o apple-touch-icon (180 px) e arredondam os cantos sozinhos. Transparência vira a cor de fundo escolhida.')}
            </p>
          </div>
        ) : null}

        {cenario === 'tamanhos' ? (
          <div className="flex min-w-[34rem] items-end gap-4 rounded-lg border border-borda bg-superficie-2 p-3" data-cenario-ativo="tamanhos">
            {TAMANHOS_FAVICON.filter((l) => l <= 128).map((l) => (
              <figure key={l} className="flex flex-col items-center gap-1" title={t(USO_TAMANHO[l])}>
                <span className="flex gap-1">
                  <span className="xadrez grid place-items-center rounded p-1">
                    <Fav reducao={reducao} css={l} px={l} />
                  </span>
                  {l <= 48 ? (
                    <span className="grid place-items-center rounded bg-neutral-900 p-1" title={t('Sobre fundo escuro (aba no tema escuro)')}>
                      <Fav reducao={reducao} css={l} px={l} />
                    </span>
                  ) : null}
                </span>
                <figcaption className="text-[11px] text-fraca tabular-nums">{l} px</figcaption>
              </figure>
            ))}
            <figure className="ml-auto flex flex-col items-center gap-1" title={t('Cada quadradinho é um pixel do arquivo de 16 px')}>
              <span className="xadrez rounded p-1">
                <Fav reducao={reducao} css={96} px={16} pixelado />
              </span>
              <figcaption className="text-[11px] text-fraca">{t('{n} px ampliado', { n: 16 })}</figcaption>
            </figure>
            <figure className="flex flex-col items-center gap-1" title={t('Cada quadradinho é um pixel do arquivo de 32 px')}>
              <span className="xadrez rounded p-1">
                <Fav reducao={reducao} css={96} px={32} pixelado />
              </span>
              <figcaption className="text-[11px] text-fraca">{t('{n} px ampliado', { n: 32 })}</figcaption>
            </figure>
          </div>
        ) : null}
      </div>
    </section>
  )
}
