import { Modos } from '../../componentes/ferramenta/Modos'
import Dividir from './dividir'
import Unir from './unir'
import { t } from '../../i18n/index.js'

/** Juntar vários vídeos ou dividir um em partes, na mesma página. */
export default function JuntarDividir() {
  return (
    <Modos
      modos={[
        { valor: 'juntar', rotulo: t('Juntar'), icone: 'unir', Componente: Unir },
        { valor: 'dividir', rotulo: t('Dividir'), icone: 'separar', Componente: Dividir },
      ]}
    />
  )
}
