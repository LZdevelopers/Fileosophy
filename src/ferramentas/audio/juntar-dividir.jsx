import { Modos } from '../../componentes/ferramenta/Modos'
import Dividir from './dividir'
import Unir from './unir'
import { t } from '../../i18n/index.js'

/** Juntar várias faixas em uma, ou dividir uma em várias. */
export default function JuntarDividirAudio() {
  return (
    <Modos
      rotulo={t('O que você quer fazer?')}
      modos={[
        { valor: 'juntar', rotulo: t('Juntar'), icone: 'unir', Componente: Unir },
        { valor: 'dividir', rotulo: t('Dividir'), icone: 'separar', Componente: Dividir },
      ]}
    />
  )
}
