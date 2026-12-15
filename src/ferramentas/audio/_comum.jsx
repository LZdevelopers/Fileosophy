import { OpcoesCartoes } from '../../componentes/ferramenta/Baixar'
import { Seletor } from '../../componentes/ui'
import { FORMATOS_AUDIO } from '../../motores/midia'
import { formatarBytes } from '../../nucleo/arquivos'
import { m, t } from '../../i18n/index.js'

export const DICAS_FORMATO_AUDIO = {
  manter: m('Cada arquivo sai no formato em que entrou (MP3 continua MP3…).'),
  original: m('Copia o áudio exatamente como está no vídeo: instantâneo e sem perda.'),
  mp3: m('Toca em qualquer lugar. A escolha mais segura.'),
  m4a: m('AAC: melhor qualidade que MP3 no mesmo tamanho. Padrão da Apple.'),
  aac: m('AAC “puro” (ADTS). Prefira M4A, a não ser que o aparelho peça .aac.'),
  ogg: m('Formato aberto. Bom para jogos e sites.'),
  opus: m('O mais eficiente para voz e música na web. Programas antigos podem não abrir.'),
  wav: m('Sem compressão: qualidade máxima e arquivo grande. Para edição.'),
  flac: m('Sem perdas, cerca de metade do WAV. Para quem coleciona música.'),
}
const CURTAS = { mp3: m('Toca em tudo'), m4a: m('AAC · Apple'), aac: m('AAC puro'), ogg: m('Formato aberto'), opus: m('Ótimo para voz'), wav: m('Sem compressão'), flac: m('Sem perdas') }
const QUALIDADES = [
  [96, m('Voz, podcast')],
  [128, m('Bom')],
  [192, m('Muito bom')],
  [256, m('Excelente')],
  [320, m('Máximo')],
]

/**
 * Tamanho estimado do arquivo final: com perdas, kbps × duração (+ ~1% de
 * cabeçalhos); WAV a 44,1 kHz estéreo 16 bits; FLAC cerca de 55% do WAV.
 */
export function estimarBytesAudio(formato, bitrate, segundos) {
  if (!segundos) return 0
  if (formato === 'wav') return 44 + segundos * 44100 * 2 * 2
  if (formato === 'flac') return segundos * 44100 * 2 * 2 * 0.55
  return ((bitrate * 1000) / 8) * segundos * 1.01
}

/** Opções de áudio do modal de baixar: formato e qualidade (kbps), com o tamanho de cada uma. */
export function OpcoesSaidaAudio({ formato, bitrate, aoMudar, segundos }) {
  const mb = (f, k) => (segundos ? `~${formatarBytes(estimarBytesAudio(f, k, segundos))}` : null)
  return (
    <>
      <OpcoesCartoes
        rotulo={t('Formato')}
        valor={formato}
        aoMudar={(v) => aoMudar({ formato: v })}
        opcoes={Object.entries(FORMATOS_AUDIO).map(([v, f]) => ({ valor: v, rotulo: f.rotulo, dica: CURTAS[v] ? t(CURTAS[v]) : undefined }))}
      />
      {FORMATOS_AUDIO[formato]?.semPerdas ? (
        <p className="-mt-2 text-xs text-fraca">{t(DICAS_FORMATO_AUDIO[formato])}</p>
      ) : (
        <OpcoesCartoes
          rotulo={t('Qualidade')}
          valor={bitrate}
          aoMudar={(v) => aoMudar({ bitrate: v })}
          colunas="grid-cols-3 sm:grid-cols-5"
          opcoes={QUALIDADES.map(([k, d]) => ({ valor: k, rotulo: `${k} kbps`, dica: mb(formato, k) ? `${t(d)} · ${mb(formato, k)}` : t(d) }))}
        />
      )}
    </>
  )
}

export function FormatoAudio({ valor, aoMudar, comOriginal = false, comManter = false }) {
  const opcoes = [
    ...(comManter ? [{ valor: 'manter', rotulo: t('Mesmo formato do arquivo') }] : []),
    ...(comOriginal ? [{ valor: 'original', rotulo: t('Original (sem recodificar)') }] : []),
    ...Object.entries(FORMATOS_AUDIO).map(([v, f]) => ({ valor: v, rotulo: f.rotulo })),
  ]
  return <Seletor rotulo={t('Formato de saída')} valor={valor} aoMudar={aoMudar} opcoes={opcoes} dica={DICAS_FORMATO_AUDIO[valor] ? t(DICAS_FORMATO_AUDIO[valor]) : undefined} />
}

export function Bitrate({ valor, aoMudar, formato }) {
  if (FORMATOS_AUDIO[formato]?.semPerdas || formato === 'original') return null
  // 'manter' mostra a qualidade: vale para os formatos com perdas.
  return (
    <Seletor
      rotulo={t('Qualidade')}
      valor={String(valor)}
      aoMudar={(v) => aoMudar(Number(v))}
      opcoes={[
        { valor: '96', rotulo: t('96 kbps · voz, podcast') },
        { valor: '128', rotulo: t('128 kbps · bom') },
        { valor: '192', rotulo: t('192 kbps · muito bom') },
        { valor: '256', rotulo: t('256 kbps · excelente') },
        { valor: '320', rotulo: t('320 kbps · máximo') },
      ]}
    />
  )
}
