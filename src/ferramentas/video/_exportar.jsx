import { useEffect, useRef, useState } from 'react'
import { tempo } from '../../componentes/editor/Comum'
import { Icone } from '../../componentes/Icone'
import { Botao, Caixa, Segmentado } from '../../componentes/ui'
import { CODECS_AUDIO } from './_motor/audio'
import { CONTEINERES, NOMES_CODEC, codecsDisponiveis, temWebCodecs } from './_motor/exportar'
import { m, t } from '../../i18n/index.js'
import { Trad } from '../../i18n/Trad.jsx'
import { LADO_MAX, MAX_SEGUNDOS_GIF, PADRAO_GIF, QUALIDADES_VIDEO, RESOLUCOES, bitrateVideo, duracaoTotal, emMB, estimarBytes, quadroBase, quadroGif, tamanhoFinal } from './_projeto'

export const FORMATOS = [
  { id: 'mp4', rotulo: 'MP4', dica: m('Abre em tudo') },
  { id: 'webm', rotulo: 'WebM', dica: m('Para a web') },
  { id: 'mov', rotulo: 'MOV', dica: m('QuickTime · Apple') },
  { id: 'mkv', rotulo: 'MKV', dica: m('Matroska') },
  { id: 'gif', rotulo: 'GIF', dica: m('Animado · sem som') },
  { id: 'mp3', rotulo: 'MP3', dica: m('Só o áudio') },
]
const VIDEO = new Set(['mp4', 'webm', 'mov', 'mkv'])
const KBPS_AUDIO = [96, 128, 160, 192, 256, 320]

/** Nome de arquivo sem caracteres que o sistema não aceita. */
export const limparNome = (nome) =>
  String(nome ?? '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)

const opcaoCartao = (ativo) =>
  `flex flex-col items-start gap-0.5 rounded-xl border-2 px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${ativo ? 'border-acento bg-acento-suave' : 'border-borda bg-superficie hover:border-borda-forte'}`
const campoNumero = 'h-9 w-24 rounded-lg border border-borda-forte bg-superficie px-2.5 text-sm font-semibold text-tinta tabular-nums focus:border-acento focus:outline-none'

/** Opções de um <select> simples (rótulo em cima). */
function Lista({ rotulo, valor, aoMudar, opcoes, dica, atributo }) {
  return (
    <label className="relative flex min-w-0 flex-col gap-1.5 text-[0.8125rem] font-semibold text-tinta">
      {rotulo}
      <select value={String(valor)} onChange={(e) => aoMudar(e.target.value)} className="h-10 appearance-none rounded-lg border border-borda-forte bg-superficie pr-8 pl-3 text-sm font-medium text-tinta focus:border-acento focus:outline-none" {...(atributo ? { [atributo]: '' } : {})}>
        {opcoes.map((o) => (
          <option key={String(o.valor)} value={String(o.valor)} disabled={o.desativado}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <Icone nome="setaBaixo" tamanho={14} className="pointer-events-none absolute right-2.5 bottom-3 text-fraca" />
      {dica ? <span className="text-xs font-normal text-fraca">{dica}</span> : null}
    </label>
  )
}

/**
 * Janela de exportação: nome, formato, resolução (até 4K ou personalizada),
 * FPS, qualidade (níveis, tamanho exato ou bitrate), codecs de vídeo e áudio.
 * Só aparecem os codecs que ESTE navegador codifica no tamanho escolhido
 * (testados com o WebCodecs); um formato sem nenhum fica travado, com o motivo.
 */
export function DialogoExportar({ aberto, aoFechar, p, fontes, nomePadrao, aoExportar }) {
  const dialogo = useRef(null)
  const [o, setO] = useState(null)
  const [codecs, setCodecs] = useState(null) // { [formato]: [codec] } para o tamanho/bitrate atuais
  const webcodecs = temWebCodecs()

  useEffect(() => {
    const d = dialogo.current
    if (aberto) {
      setO({
        nome: p.nome || nomePadrao,
        formato: p.formato,
        resolucao: p.resolucao,
        largura: p.largura,
        altura: p.altura,
        qualidade: p.qualidade,
        bitrate: p.bitrate || 8000,
        alvoMB: p.alvoMB || 10,
        fps: p.fps || 30,
        codecVideo: p.codecVideo || 'auto',
        codecAudio: p.codecAudio || 'auto',
        kbpsAudio: p.kbpsAudio || 0,
        gif: { ...PADRAO_GIF, ...p.gif },
      })
      if (!d.open) d.showModal()
    } else if (d.open) d.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto])

  const T = duracaoTotal(p)
  const q = o ? { ...p, ...o } : p
  const final = tamanhoFinal(q, fontes)
  const bitrate = bitrateVideo(q, final, T)

  // Testa os codecs de todos os formatos de vídeo no tamanho atual.
  useEffect(() => {
    if (!aberto || !o || !webcodecs) return undefined
    let vivo = true
    const espera = setTimeout(async () => {
      const r = {}
      for (const f of VIDEO) r[f] = await codecsDisponiveis(f, final.w, final.h, bitrate, o.fps).catch(() => [])
      if (vivo) setCodecs(r)
    }, 150)
    return () => {
      vivo = false
      clearTimeout(espera)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, final.w, final.h, Math.round(bitrate / 50000), o?.fps])

  const podeGif = T <= MAX_SEGUNDOS_GIF + 0.05
  const m = (d) => setO((x) => ({ ...x, ...d }))
  const base = quadroBase({ ...p, resolucao: 0 }, fontes)
  const video = o && VIDEO.has(o.formato)
  const disponiveis = codecs?.[o?.formato] ?? null
  const semCodec = video && disponiveis && !disponiveis.length
  const estimado = o ? estimarBytes(p, fontes, o) : 0
  const ext = o?.formato ?? 'mp4'
  const g = o ? quadroGif(q, final) : null
  const audios = o && CONTEINERES[o.formato] ? CONTEINERES[o.formato].audio : []
  const codecAudio = o?.codecAudio !== 'auto' && audios.includes(o?.codecAudio) ? o.codecAudio : audios[0]
  const kbpsPadrao = o?.formato === 'webm' ? 128 : o?.formato === 'mp3' ? 192 : 160

  const motivoFormato = (f) => {
    if (f === 'gif' && !podeGif) return t('GIF só para vídeos de até {max} s (este tem {duracao})', { max: MAX_SEGUNDOS_GIF, duracao: tempo(T) })
    if ((VIDEO.has(f) || f === 'gif') && !webcodecs) return t('Este navegador não codifica vídeo (sem WebCodecs). Use o Chrome ou o Edge atualizado.')
    if (VIDEO.has(f) && codecs && !codecs[f]?.length) return t('Este navegador não codifica {formato} em {largura} × {altura}', { formato: f.toUpperCase(), largura: final.w, altura: final.h })
    return null
  }

  const confirmar = (e) => {
    e?.preventDefault()
    if (motivoFormato(o.formato)) return
    const nome = limparNome(o.nome) || nomePadrao
    const codecVideo = o.codecVideo !== 'auto' && disponiveis?.includes(o.codecVideo) ? o.codecVideo : 'auto'
    aoExportar({ ...o, nome, codecVideo, codecAudio: o.codecAudio !== 'auto' && audios.includes(o.codecAudio) ? o.codecAudio : 'auto' })
  }

  const limiteLado = (v) => Math.max(16, Math.min(LADO_MAX, Math.round(Number(v) || 0)))

  return (
    <dialog
      ref={dialogo}
      onClose={aoFechar}
      aria-labelledby="titulo-exportar"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-borda bg-superficie p-0 text-texto shadow-[var(--shadow-flutuante)] backdrop:bg-sobreposicao"
      data-dialogo-exportar=""
    >
      {aberto && o ? (
        <form onSubmit={confirmar} className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex items-center gap-3 border-b border-borda px-5 py-4">
            <h2 id="titulo-exportar" className="flex-1 text-lg">
              {t('Exportar')}
            </h2>
            <button type="button" onClick={aoFechar} aria-label={t('Fechar')} className="grid size-9 place-items-center rounded-full text-suave hover:bg-superficie-2 hover:text-tinta">
              <Icone nome="fechar" tamanho={18} />
            </button>
          </div>

          <div className="rolagem-fina flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
            <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold text-tinta">
              {t('Nome do arquivo')}
              <span className="flex items-center rounded-lg border border-borda-forte bg-superficie focus-within:border-acento">
                <input value={o.nome} onChange={(e) => m({ nome: e.target.value })} aria-label={t('Nome do arquivo')} spellCheck={false} className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm font-medium text-tinta focus:outline-none" />
                <span className="pr-3 text-sm text-fraca">.{ext}</span>
              </span>
            </label>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[0.8125rem] font-semibold text-tinta">{t('Formato')}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {FORMATOS.map((f) => {
                  const motivo = motivoFormato(f.id)
                  return (
                    <button key={f.id} type="button" role="radio" aria-checked={o.formato === f.id} disabled={Boolean(motivo)} onClick={() => m({ formato: f.id })} className={opcaoCartao(o.formato === f.id)} title={motivo ?? undefined} data-formato={f.id}>
                      <span className="text-sm font-bold text-tinta">{f.rotulo}</span>
                      <span className="text-xs text-fraca">{motivo ? t('Indisponível aqui') : t(f.dica)}</span>
                    </button>
                  )
                })}
              </div>
              {motivoFormato(o.formato) ? <p className="text-xs text-perigo">{motivoFormato(o.formato)}.</p> : null}
            </fieldset>

            {video ? (
              <>
                <div className="flex flex-col gap-2">
                  <p className="text-[0.8125rem] font-semibold text-tinta">{t('Resolução')}</p>
                  <div role="radiogroup" aria-label={t('Resolução')} className="grid grid-cols-4 gap-1.5">
                    {RESOLUCOES.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        role="radio"
                        aria-checked={o.resolucao === r.id}
                        onClick={() => m({ resolucao: r.id })}
                        title={r.id === 0 ? t('O tamanho do vídeo ({altura}p)', { altura: Math.round(Math.min(base.w, base.h)) }) : undefined}
                        className={`h-9 rounded-lg border-2 px-2 text-sm font-semibold whitespace-nowrap transition-colors ${r.id === 'personalizada' ? 'col-span-2' : ''} ${o.resolucao === r.id ? 'border-acento bg-acento-suave text-tinta' : 'border-borda text-suave hover:border-borda-forte hover:text-tinta'}`}
                        data-resolucao={r.id}
                      >
                        {r.id === 0 ? t('Original · {altura}p', { altura: Math.round(Math.min(base.w, base.h)) }) : r.id === 'personalizada' ? t(r.rotulo) : r.rotulo}
                      </button>
                    ))}
                  </div>
                  {o.resolucao === 'personalizada' ? (
                    <div className="flex flex-wrap items-end gap-2 text-xs text-fraca">
                      <label className="flex flex-col gap-1 font-semibold">
                        {t('Largura')}
                        <input type="number" min={16} max={LADO_MAX} step={2} value={o.largura} onChange={(e) => m({ largura: Number(e.target.value) || 0 })} onBlur={(e) => m({ largura: limiteLado(e.target.value) })} className={campoNumero} aria-label={t('Largura em pixels')} data-largura="" />
                      </label>
                      <span className="pb-2">×</span>
                      <label className="flex flex-col gap-1 font-semibold">
                        {t('Altura')}
                        <input type="number" min={16} max={LADO_MAX} step={2} value={o.altura} onChange={(e) => m({ altura: Number(e.target.value) || 0 })} onBlur={(e) => m({ altura: limiteLado(e.target.value) })} className={campoNumero} aria-label={t('Altura em pixels')} data-altura="" />
                      </label>
                      <span className="pb-2">{t('px (até {max}). Se a proporção for outra, o vídeo se encaixa com bordas.', { max: LADO_MAX })}</span>
                    </div>
                  ) : null}
                  {final.w * final.h > base.w * base.h * 1.05 ? <p className="text-xs text-fraca">{t('Maior que o original: a imagem é ampliada (não ganha detalhe), e o arquivo fica maior.')}</p> : null}
                </div>

                <Segmentado rotulo={t('Quadros por segundo (FPS)')} valor={o.fps} aoMudar={(v) => m({ fps: v })} opcoes={[24, 25, 30, 50, 60].map((v) => ({ valor: v, rotulo: `${v}` }))} dica={t('30 é o padrão. 60 deixa o movimento mais suave (arquivo maior e exportação mais lenta).')} />

                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-[0.8125rem] font-semibold text-tinta">{t('Qualidade')}</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {QUALIDADES_VIDEO.map((x) => (
                      <button key={x.id} type="button" role="radio" aria-checked={o.qualidade === x.id} onClick={() => m({ qualidade: x.id })} className={opcaoCartao(o.qualidade === x.id)} data-qualidade={x.id}>
                        <span className="flex w-full items-baseline gap-2">
                          <span className="text-sm font-bold text-tinta">{t(x.rotulo)}</span>
                          <span className="ml-auto text-xs font-semibold text-suave tabular-nums">~{emMB(estimarBytes(p, fontes, { ...o, qualidade: x.id }))}</span>
                        </span>
                        <span className="text-xs text-fraca">{t(x.dica)}</span>
                      </button>
                    ))}
                    <div className={opcaoCartao(o.qualidade === 'alvo')}>
                      <button type="button" role="radio" aria-checked={o.qualidade === 'alvo'} onClick={() => m({ qualidade: 'alvo' })} className="text-left">
                        <span className="text-sm font-bold text-tinta">{t('Tamanho exato')}</span>
                        <span className="block text-xs text-fraca">{t('A qualidade se ajusta para caber.')}</span>
                      </button>
                      <label className="mt-1 flex items-center gap-1.5 text-xs text-fraca">
                        <input type="number" min={1} max={4000} step={1} value={o.alvoMB} onFocus={() => m({ qualidade: 'alvo' })} onChange={(e) => m({ qualidade: 'alvo', alvoMB: Math.max(1, Number(e.target.value) || 1) })} aria-label={t('Tamanho do arquivo em MB')} className={campoNumero} />
                        MB
                      </label>
                    </div>
                    <div className={opcaoCartao(o.qualidade === 'bitrate')}>
                      <button type="button" role="radio" aria-checked={o.qualidade === 'bitrate'} onClick={() => m({ qualidade: 'bitrate' })} className="text-left">
                        <span className="text-sm font-bold text-tinta">{t('Bitrate')}</span>
                        <span className="block text-xs text-fraca">{t('Para quem já sabe o valor.')}</span>
                      </button>
                      <label className="mt-1 flex items-center gap-1.5 text-xs text-fraca">
                        <input type="number" min={100} max={200000} step={100} value={o.bitrate} onFocus={() => m({ qualidade: 'bitrate' })} onChange={(e) => m({ qualidade: 'bitrate', bitrate: Math.max(100, Number(e.target.value) || 100) })} aria-label={t('Bitrate do vídeo em kbps')} className={campoNumero} data-bitrate="" />
                        kbps
                      </label>
                    </div>
                  </div>
                </fieldset>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Lista
                    rotulo={t('Codec de vídeo')}
                    atributo="data-codec-video"
                    valor={o.codecVideo !== 'auto' && disponiveis?.includes(o.codecVideo) ? o.codecVideo : 'auto'}
                    aoMudar={(v) => m({ codecVideo: v })}
                    opcoes={[{ valor: 'auto', rotulo: disponiveis?.length ? t('Automático ({codec})', { codec: NOMES_CODEC[disponiveis[0]] }) : disponiveis ? t('Nenhum disponível') : t('Verificando…') }, ...(disponiveis ?? []).map((c) => ({ valor: c, rotulo: NOMES_CODEC[c] }))]}
                  />
                  <Lista rotulo={t('Codec de áudio')} atributo="data-codec-audio" valor={o.codecAudio !== 'auto' && audios.includes(o.codecAudio) ? o.codecAudio : 'auto'} aoMudar={(v) => m({ codecAudio: v })} opcoes={[{ valor: 'auto', rotulo: t('Automático ({codec})', { codec: CODECS_AUDIO[audios[0]]?.rotulo }) }, ...audios.map((c) => ({ valor: c, rotulo: CODECS_AUDIO[c].rotulo }))]} />
                  <Lista rotulo={t('Bitrate do áudio')} valor={o.kbpsAudio || kbpsPadrao} aoMudar={(v) => m({ kbpsAudio: Number(v) })} opcoes={KBPS_AUDIO.filter((k) => codecAudio !== 'opus' || k <= 256).map((k) => ({ valor: k, rotulo: `${k} kbps` }))} />
                </div>
                {semCodec ? null : <p className="-mt-3 text-xs text-fraca">{t('Só aparecem os codecs que este navegador codifica em {largura} × {altura}. H.264 abre em qualquer aparelho; H.265, VP9 e AV1 dão arquivos menores com a mesma imagem.', { largura: final.w, altura: final.h })}</p>}
              </>
            ) : null}

            {o.formato === 'gif' ? (
              <>
                <Segmentado
                  rotulo={t('Largura do GIF')}
                  valor={Math.min(o.gif.largura, final.w)}
                  aoMudar={(v) => m({ gif: { ...o.gif, largura: v } })}
                  opcoes={[...new Set([320, 480, 640, 800].filter((v) => v < final.w).concat(Math.min(800, final.w)))].map((v) => ({ valor: v, rotulo: `${v} px` }))}
                />
                <Segmentado rotulo={t('Quadros por segundo')} valor={o.gif.fps} aoMudar={(v) => m({ gif: { ...o.gif, fps: v } })} opcoes={[10, 15, 20, 25].map((v) => ({ valor: v, rotulo: `${v} fps` }))} />
                <Caixa rotulo={t('Repetir sem parar (loop)')} marcado={o.gif.loop} aoMudar={(v) => m({ gif: { ...o.gif, loop: v } })} />
                <p className="text-xs text-fraca">{t('O GIF não tem som. Para arquivos menores, diminua a largura ou o FPS.')}</p>
              </>
            ) : null}

            {o.formato === 'mp3' ? (
              <>
                <Lista rotulo={t('Bitrate do MP3')} valor={o.kbpsAudio || 192} aoMudar={(v) => m({ kbpsAudio: Number(v) })} opcoes={KBPS_AUDIO.map((k) => ({ valor: k, rotulo: `${k} kbps` }))} />
                <p className="text-sm text-suave">{t('Só o som do vídeo montado: os clipes, as trilhas de música, efeitos e narração, com tudo o que foi ajustado em Áudio.')}</p>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-borda bg-fundo-suave px-5 py-4">
            <div className="min-w-0 flex-1 text-xs text-fraca tabular-nums">
              <p className="text-sm font-semibold text-tinta">
                <Trad texto="Tamanho estimado: {tamanho}" tamanho={<span data-estimativa="">~{emMB(estimado)}</span>} />
              </p>
              <p>
                {o.formato === 'mp3' ? t('Áudio') : o.formato === 'gif' ? `${g.w} × ${g.h} px · ${g.fps} fps` : `${final.w} × ${final.h} px · ${o.fps} fps`} · {tempo(T)}
              </p>
            </div>
            <Botao variante="secundario" onClick={aoFechar}>
              {t('Cancelar')}
            </Botao>
            <Botao type="submit" icone="baixar" data-exportar="" disabled={Boolean(motivoFormato(o.formato)) || (video && !disponiveis)}>
              {t('Exportar {formato}', { formato: FORMATOS.find((f) => f.id === o.formato)?.rotulo })}
            </Botao>
          </div>
        </form>
      ) : null}
    </dialog>
  )
}
