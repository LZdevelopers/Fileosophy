import { ModeloConversao } from '../../componentes/ferramenta/ModeloConversao'
import { Caixa } from '../../componentes/ui'
import { LIMITE_PDF } from '../../motores/pdf'
import { extrairImagens } from '../../motores/pdf/extrair-imagens'

const PEQUENA = 48

function Configuracoes({ opcoes, mudar }) {
  return (
    <div className="flex flex-col gap-4">
      <Caixa rotulo="Ignorar imagens pequenas" dica={`Ícones, marcadores e enfeites com menos de ${PEQUENA} px.`} marcado={opcoes.ignorarPequenas} aoMudar={(v) => mudar('ignorarPequenas', v)} />
      <p className="text-xs text-fraca">Cada imagem sai no tamanho em que está guardada no PDF. Fotos em JPEG saem como estão, sem perder qualidade; as outras saem em PNG, sem perdas e com a transparência. A mesma imagem repetida em várias páginas sai uma vez só.</p>
    </div>
  )
}

const base = (nome) => nome.replace(/\.pdf$/i, '')

export default function ExtrairImagens() {
  return (
    <ModeloConversao
      extensoes={['pdf']}
      descricaoFormatos="PDF"
      limiteBytes={LIMITE_PDF}
      opcoesIniciais={{ ignorarPequenas: true }}
      Configuracoes={Configuracoes}
      rotuloAcao="Extrair imagens"
      rotuloProcessando="Extraindo"
      nomeZip="imagens-do-pdf.zip"
      processar={async (itens, o, { progresso, sinal }) => {
        const saida = []
        for (const [i, item] of itens.entries()) {
          const imagens = await extrairImagens(item.arquivo, { minimo: o.ignorarPequenas ? PEQUENA : 0 }, {
            progresso: (v, rotulo) => progresso((i + (v ?? 0)) / itens.length, itens.length > 1 ? `${item.arquivo.name}: ${rotulo}` : rotulo),
            sinal,
          })
          const porPagina = {}
          for (const img of imagens) {
            porPagina[img.pagina] = (porPagina[img.pagina] ?? 0) + 1
            saida.push({
              nome: `${base(item.arquivo.name)}-pagina-${img.pagina}-${porPagina[img.pagina]}.${img.original ? 'jpg' : 'png'}`,
              blob: img.blob,
              detalhe: `${img.largura} × ${img.altura} px${img.original ? ' · JPEG original' : ''}`,
            })
          }
        }
        return saida
      }}
    />
  )
}
