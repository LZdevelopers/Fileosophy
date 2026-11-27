import { useProjeto } from '../../nucleo/projetos'
import { Botao } from '../ui'

/**
 * "Salvar e sair": volta para "Meus projetos". O editor grava tudo ao sair
 * (o que já estava salvo a cada mudança, mais o que tinha acabado de mudar).
 */
export function BotaoSalvarSair({ disabled = false }) {
  const projeto = useProjeto()
  if (!projeto) return null
  return (
    <Botao variante="secundario" tamanho="p" icone="salvar" onClick={projeto.sair} disabled={disabled} title="Volta para Meus projetos; a edição fica salva" data-voltar-projetos="" data-salvar-sair="">
      Salvar e sair
    </Botao>
  )
}
