import { Modos } from '../../componentes/ferramenta/Modos'
import { t } from '../../i18n/index.js'
import Desbloquear from './desbloquear'
import Proteger from './proteger'

/** Colocar ou tirar a senha de um PDF. */
export default function Senha() {
  return (
    <Modos
      modos={[
        { valor: 'proteger', rotulo: t('Colocar senha'), icone: 'pdfCadeado', Componente: Proteger },
        { valor: 'desbloquear', rotulo: t('Remover senha'), icone: 'desbloquear', Componente: Desbloquear },
      ]}
    />
  )
}
