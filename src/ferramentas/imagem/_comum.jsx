import { SeletorCor } from '../../componentes/SeletorCor'
import { Deslizante, Segmentado, Seletor } from '../../componentes/ui'
import { t } from '../../i18n/index.js'

/** Controles repetidos nas ferramentas de imagem. */

export const FORMATOS_SAIDA = [
  { valor: 'jpg', rotulo: 'JPG' },
  { valor: 'png', rotulo: 'PNG' },
  { valor: 'webp', rotulo: 'WebP' },
  { valor: 'avif', rotulo: 'AVIF' },
]

export function EscolhaFormato({ valor, aoMudar, comOriginal = false, rotulo = t('Formato de saída') }) {
  const opcoes = comOriginal ? [{ valor: 'original', rotulo: t('Manter') }, ...FORMATOS_SAIDA] : FORMATOS_SAIDA
  const dicas = {
    original: t('Cada imagem sai no formato em que entrou.'),
    jpg: t('Compatível com tudo. Sem transparência.'),
    png: t('Sem perdas e com transparência. Arquivos maiores.'),
    webp: t('Bem menor que JPG e PNG, com transparência. Aceito por todos os navegadores atuais.'),
    avif: t('O menor de todos, com transparência. Mais lento para gerar; alguns programas antigos não abrem.'),
  }
  return <Segmentado rotulo={rotulo} valor={valor} aoMudar={aoMudar} opcoes={opcoes} dica={dicas[valor]} />
}

export function Qualidade({ valor, aoMudar, formato }) {
  if (formato === 'png') return null
  return (
    <Deslizante
      rotulo={t('Qualidade')}
      valor={valor}
      aoMudar={aoMudar}
      min={10}
      max={100}
      formatar={(v) => `${v}%`}
      dica={valor >= 90 ? t('Quase sem perda visível; arquivo maior.') : valor >= 70 ? t('Bom equilíbrio entre qualidade e tamanho.') : t('Arquivo bem menor; detalhes finos podem borrar.')}
    />
  )
}

/** Cor (fundo de quem perde a transparência, texto, pincel…): o seletor de cor do site. */
export function CorDeFundo({ valor, aoMudar, rotulo = t('Fundo (no lugar da transparência)') }) {
  return <SeletorCor valor={valor} aoMudar={aoMudar} rotulo={rotulo} />
}

export function EscalaSvg({ valor, aoMudar }) {
  return (
    <Seletor
      rotulo={t('Tamanho dos SVGs')}
      valor={String(valor)}
      aoMudar={(v) => aoMudar(Number(v))}
      opcoes={[
        { valor: '1', rotulo: t('1× (tamanho original)') },
        { valor: '2', rotulo: t('2× (telas retina)') },
        { valor: '4', rotulo: t('4× (impressão)') },
        { valor: '8', rotulo: '8×' },
      ]}
      dica={t('SVG é vetorial: escolha em que tamanho ele vira imagem.')}
    />
  )
}

export const temSvg = (arquivos) => arquivos.some((a) => /\.svg$/i.test(a.arquivo.name))
