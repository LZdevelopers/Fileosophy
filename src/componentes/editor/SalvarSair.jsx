import { useProjeto } from '../../nucleo/projetos'
import { Botao } from '../ui'
import { t } from '../../i18n/index.js'

/**
 * "Salvar e sair": volta para "Meus projetos". O editor grava tudo ao sair
 * (o que já estava salvo a cada mudança, mais o que tinha acabado de mudar).
 */
export function BotaoSalvarSair({ disabled = false }) {
  const projeto = useProjeto()
  if (!projeto) return null
  return (
    <Botao variante="secundario" tamanho="p" icone="salvar" onClick={projeto.sair} disabled={disabled} title={t('Volta para Meus projetos; a edição fica salva')} data-voltar-projetos="" data-salvar-sair="">
      {t('Salvar e sair')}
    </Botao>
  )
}
