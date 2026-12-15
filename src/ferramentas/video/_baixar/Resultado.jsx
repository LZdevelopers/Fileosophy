import { useEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { Aviso, BotaoLink, Etiqueta, Segmentado } from '../../../componentes/ui'
import { baixarBlob } from '../../../nucleo/arquivos'
import { formatarBytes, formatarDuracao, nomeSeguro } from '../../../nucleo/arquivos'
import { INDISPONIVEL, prepararExterno, prepararFormato, textoDaApi } from './api'
import { m, t } from '../../../i18n/index.js'

/** Salva um link que já vem como anexo (o navegador não sai da página). */
function salvarLink(url) {
  const a = document.createElement('a')
  a.href = url
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
}

// Erros do serviço externo que tentar de novo agora não resolve.
const AVISO_EXTERNO = {
  'cota-externa': m('Limite de hoje atingido'),
  'limite-pessoa': m('Muitos pedidos; tente mais tarde'),
}

/** Prévia oficial da plataforma (iframe) ou a capa. */
function Player({ player, titulo, miniatura }) {
  if (player?.tipo === 'iframe') {
    const vertical = player.proporcao === '9/16'
    return (
      <div className={`mx-auto w-full overflow-hidden rounded-xl bg-black ${vertical ? 'max-w-[18rem]' : ''}`}>
        <iframe
          src={player.src}
          title={t('Prévia: {titulo}', { titulo })}
          className="block w-full"
          style={{ aspectRatio: player.proporcao }}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          loading="lazy"
        />
      </div>
    )
  }
  return miniatura ? (
    <img src={miniatura} alt="" className="aspect-video w-full rounded-xl object-cover" loading="lazy" />
  ) : (
    <div className="grid aspect-video w-full place-items-center rounded-xl bg-superficie-2 text-fraca">
      <Icone nome="filme" tamanho={32} />
    </div>
  )
}

const ACAO = 'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors'

/** Link do arquivo que o navegador SALVA (anexo), em vez de abrir no player. */
const comoAnexo = (url) => `${url}${url.includes('?') ? '&' : '?'}baixar=1`

/**
 * Uma linha da tabela. Todas funcionam igual: "Baixar" salva o arquivo na
 * pasta de downloads, em qualquer navegador. As diretas saem na hora; as com
 * `processo` (HD, MP3, H.264 do TikTok) são montadas no navegador antes — a
 * linha mostra o progresso e salva sozinha ao terminar.
 */
function Linha({ formato, titulo }) {
  const [estado, setEstado] = useState({ fase: 'parado' })
  const controle = useRef(null)
  const blob = estado.fase === 'pronto' ? estado.blob : null
  const nome = nomeSeguro(`${titulo}.${formato.extensao}`)

  useEffect(() => () => controle.current?.abort(), [])

  const preparar = async () => {
    const atual = new AbortController()
    controle.current = atual
    setEstado({ fase: 'preparando', valor: 0, rotulo: m('Baixando') })
    const aoProgredir = (valor, rotulo) => setEstado({ fase: 'preparando', valor, rotulo })
    if (formato.processo.acao === 'externo') {
      try {
        const link = await prepararExterno(formato.processo, aoProgredir, atual.signal)
        salvarLink(link)
        setEstado({ fase: 'pronto', link })
      } catch (erro) {
        if (!atual.signal.aborted) console.error('Falha no serviço externo:', erro)
        setEstado(atual.signal.aborted ? { fase: 'parado' } : { fase: 'erro', codigo: erro.codigo })
      }
      return
    }
    try {
      const pronto = await prepararFormato(
        formato.processo,
        { extensao: formato.extensao, titulo },
        (valor, rotulo) => setEstado({ fase: 'preparando', valor, rotulo }),
        atual.signal,
      )
      baixarBlob(pronto, nome)
      setEstado({ fase: 'pronto', blob: pronto })
    } catch (erro) {
      if (!atual.signal.aborted) console.error('Falha ao preparar o arquivo:', erro)
      setEstado(atual.signal.aborted ? { fase: 'parado' } : { fase: 'erro' })
    }
  }

  const tamanho = blob ? blob.size : formato.tamanho
  const estimado = formato.tamanhoEstimado && !blob

  let acao
  if (formato.indisponivel) {
    acao = <span className="text-xs text-fraca">{t('Grande demais')}</span>
  } else if (formato.url) {
    acao = (
      <a href={comoAnexo(formato.url)} download={nome} className={`${ACAO} bg-marca text-sobre-marca hover:bg-marca-hover`} data-baixar-formato={formato.id}>
        <Icone nome="baixar" tamanho={14} />
        {t('Baixar')}
      </a>
    )
  } else if (estado.fase === 'preparando') {
    const pct = estado.valor == null ? null : Math.round(estado.valor * 100)
    acao = (
      <div className="flex w-36 items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="h-1.5 overflow-hidden rounded-full bg-superficie-3">
            <div className={`h-full rounded-full bg-acento transition-[width] duration-200 ${pct == null ? 'esqueleto' : ''}`} style={{ width: `${pct ?? 100}%` }} />
          </div>
          <p className="mt-1 truncate text-[0.6875rem] text-fraca tabular-nums">
            {t(estado.rotulo)} {pct == null ? '' : `${pct}%`}
          </p>
        </div>
        <button type="button" onClick={() => controle.current?.abort()} className="grid size-7 shrink-0 place-items-center rounded-md text-fraca hover:bg-superficie-2 hover:text-tinta" aria-label={t('Cancelar')}>
          <Icone nome="fechar" tamanho={14} />
        </button>
      </div>
    )
  } else if (estado.fase === 'erro' && AVISO_EXTERNO[estado.codigo]) {
    acao = <span className="text-xs text-fraca" data-aviso-externo={estado.codigo}>{t(AVISO_EXTERNO[estado.codigo])}</span>
  } else if (blob || estado.link) {
    // Já salvo (a etiqueta "Baixado" diz isso): o botão é o de sempre e salva
    // de novo na hora, sem preparar nem gastar nada.
    acao = (
      <button type="button" onClick={() => (blob ? baixarBlob(blob, nome) : salvarLink(estado.link))} className={`${ACAO} bg-marca text-sobre-marca hover:bg-marca-hover`} data-baixar-formato={formato.id} data-baixado="">
        <Icone nome="baixar" tamanho={14} />
        {t('Baixar')}
      </button>
    )
  } else {
    const erro = estado.fase === 'erro'
    acao = (
      <button type="button" onClick={preparar} className={`${ACAO} ${erro ? 'border border-perigo/40 bg-perigo-suave text-perigo' : 'bg-marca text-sobre-marca hover:bg-marca-hover'}`} data-baixar-formato={formato.id}>
        <Icone nome={erro ? 'refazer' : 'baixar'} tamanho={14} />
        {erro ? t('Tentar de novo') : t('Baixar')}
      </button>
    )
  }

  return (
    <tr className="border-t border-borda">
      <td className="py-2.5 pr-3">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-tinta">
          {textoDaApi(formato.rotulo)}
          {formato.recomendado ? <Etiqueta tom="sucesso">{t('Recomendado')}</Etiqueta> : null}
          {blob || estado.link ? (
            <Etiqueta tom="info" icone="check">
              {t('Baixado')}
            </Etiqueta>
          ) : null}
        </span>
        {formato.detalhe ? <span className="block text-xs text-fraca">{textoDaApi(formato.detalhe)}</span> : null}
      </td>
      <td className="py-2.5 pr-3">
        <span className="rounded-md bg-superficie-2 px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold text-suave uppercase">{formato.extensao}</span>
      </td>
      <td className="hidden py-2.5 pr-3 text-sm whitespace-nowrap text-suave tabular-nums sm:table-cell">
        {tamanho ? `${estimado ? '≈ ' : ''}${formatarBytes(tamanho)}` : '—'}
      </td>
      <td className="py-2.5 text-right">
        <div className="flex justify-end">{acao}</div>
      </td>
    </tr>
  )
}

function Tabela({ formatos, tipo, titulo }) {
  const visiveis = formatos.filter((f) => f.tipo === tipo)
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="text-[0.6875rem] font-semibold tracking-wide text-fraca uppercase">
          <th className="pr-3 pb-2 font-semibold">{t('Qualidade')}</th>
          <th className="pr-3 pb-2 font-semibold">{t('Formato')}</th>
          <th className="hidden pr-3 pb-2 font-semibold sm:table-cell">{t('Tamanho')}</th>
          <th className="pb-2 text-right font-semibold">
            <span className="sr-only">{t('Ação')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {visiveis.map((f) => (
          <Linha key={f.id} formato={f} titulo={titulo} />
        ))}
      </tbody>
    </table>
  )
}

function Downloads({ midia, tipo, aoTipo }) {
  const tipos = [...new Set(midia.formatos.map((f) => f.tipo))]
  const temProcesso = midia.formatos.some((f) => f.processo && f.processo.acao !== 'externo' && f.tipo === tipo)
  const temExterno = midia.formatos.some((f) => f.externo && f.tipo === tipo)
  return (
    <div>
      <Segmentado
        valor={tipo}
        aoMudar={aoTipo}
        opcoes={[
          { valor: 'video', rotulo: t('Vídeo (MP4)'), icone: 'filme' },
          { valor: 'audio', rotulo: t('Só o áudio (MP3)'), icone: 'musica' },
        ]}
        className="mb-3"
      />
      {/* As duas tabelas ficam montadas: trocar de aba não perde um arquivo sendo preparado. */}
      {['video', 'audio'].map((aba) => (
        <div key={aba} hidden={aba !== tipo} data-tabela-formatos={aba}>
          {tipos.includes(aba) ? <Tabela formatos={midia.formatos} tipo={aba} titulo={textoDaApi(midia.titulo)} /> : <p className="rounded-lg bg-superficie-2 p-3 text-sm text-suave">{aba === 'audio' ? t('Este conteúdo não tem áudio para baixar.') : t('Este conteúdo não tem vídeo para baixar.')}</p>}
        </div>
      ))}
      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-fraca">
        <Icone nome="info" tamanho={14} className="mt-px" />
        <span>
          {t('“Baixar” salva o arquivo na sua pasta de downloads, em qualquer navegador.')}
          {temProcesso ? ` ${t('Os que mostram uma barra (HD, MP3) são montados no seu navegador antes e salvam sozinhos ao terminar.')}` : ''}
          {temExterno ? ` ${t('Os “preparados por um serviço parceiro” ficam prontos fora do nosso servidor (de segundos a alguns minutos) e também salvam sozinhos.')}` : ''}
        </span>
      </p>
    </div>
  )
}

/** Link para baixar a capa (via /api/miniatura, que só aceita hosts de capa). */
function linkMiniatura(midia) {
  const nome = encodeURIComponent(t('{titulo} (miniatura)', { titulo: textoDaApi(midia.titulo) }))
  if (midia.fonte === 'youtube') {
    const id = /[?&]v=([\w-]{11})/.exec(midia.origem)?.[1]
    return id ? `/api/miniatura?yt=${id}&nome=${nome}` : null
  }
  return midia.miniatura ? `/api/miniatura?url=${encodeURIComponent(midia.miniatura)}&nome=${nome}` : null
}

export function Resultado({ midia, aoLimpar, tipo, aoTipo }) {
  const indisponivel = !midia.download.disponivel ? INDISPONIVEL[midia.download.motivo] : null
  const duracao = midia.duracao ? formatarDuracao(midia.duracao) : null
  const miniatura = linkMiniatura(midia)
  const titulo = textoDaApi(midia.titulo)

  return (
    <article aria-label={t('Resultado: {titulo}', { titulo })} className="cartao animate-surgir p-4 sm:p-5">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex flex-col gap-3 self-start">
          <Player player={midia.player} titulo={titulo} miniatura={midia.miniatura} />
          {miniatura ? (
            <a href={miniatura} className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-suave hover:text-tinta">
              <Icone nome="imagemBaixar" tamanho={15} />
              {t('Baixar a miniatura')}
            </a>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl leading-snug [overflow-wrap:anywhere]">{titulo}</h2>
            <button type="button" onClick={aoLimpar} className="grid size-8 shrink-0 place-items-center rounded-lg text-fraca hover:bg-superficie-2 hover:text-tinta" aria-label={t('Limpar resultado')}>
              <Icone nome="fechar" tamanho={16} />
            </button>
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-suave">
            <span className="inline-flex items-center gap-1.5">
              <Icone nome={midia.fonte} tamanho={14} colorido={midia.fonte === 'youtube'} />
              {midia.fonte === 'youtube' ? 'YouTube' : 'TikTok'}
            </span>
            {midia.autor ? (
              <span className="inline-flex items-center gap-1.5">
                <Icone nome="usuario" tamanho={14} className="text-fraca" />
                {midia.autor}
              </span>
            ) : null}
            {duracao ? (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Icone nome="relogio" tamanho={14} className="text-fraca" />
                {duracao}
              </span>
            ) : null}
          </p>

          <div className="mt-5">
            {midia.download.disponivel ? (
              <Downloads midia={midia} tipo={tipo} aoTipo={aoTipo} />
            ) : (
              <Aviso
                tom="alerta"
                titulo={indisponivel ? t(indisponivel.titulo) : t('Download indisponível')}
                acao={
                  <BotaoLink href={midia.origem} target="_blank" rel="noopener noreferrer" variante="secundario" tamanho="p" icone="externo">
                    {t('Abrir na plataforma')}
                  </BotaoLink>
                }
              >
                {indisponivel ? t(indisponivel.texto) : null}
              </Aviso>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export function ResultadoCarregando() {
  return (
    <div className="cartao p-4 sm:p-5" aria-busy="true" aria-label={t('Buscando informações')}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="esqueleto aspect-video w-full rounded-xl" />
        <div className="flex flex-col gap-3">
          <div className="esqueleto h-6 w-11/12 rounded-md" />
          <div className="esqueleto h-6 w-2/3 rounded-md" />
          <div className="esqueleto mt-1 h-4 w-1/2 rounded" />
          <div className="esqueleto mt-4 h-10 w-full rounded-lg" />
          <div className="esqueleto h-10 w-full rounded-lg" />
          <div className="esqueleto h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  )
}
