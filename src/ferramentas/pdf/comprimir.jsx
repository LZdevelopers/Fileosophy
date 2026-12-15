import { ModeloConversao } from '../../componentes/ferramenta/ModeloConversao'
import { Caixa, Deslizante, Grupo, Segmentado } from '../../componentes/ui'
import { LIMITE_PDF } from '../../motores/pdf'
import { ITENS_LIMPEZA, resumoLimpeza } from '../../motores/pdf/limpeza'
import { DICAS_COMPRESSAO, SOB_MEDIDA_PADRAO, otimizarPdf } from '../../motores/pdf/otimizar'
import { trocarExtensao } from '../../nucleo/arquivos'
import { t, tn } from '../../i18n/index.js'

const sobMedidaDe = (o) => ({ ...SOB_MEDIDA_PADRAO, ...o.sobMedida, remover: { ...SOB_MEDIDA_PADRAO.remover, ...o.sobMedida?.remover } })

function Configuracoes({ opcoes, mudar }) {
  const s = sobMedidaDe(opcoes)
  const m = (d) => mudar('sobMedida', { ...s, ...d })
  return (
    <div className="flex flex-col gap-5">
      <Segmentado
        rotulo={t('Compressão')}
        valor={opcoes.nivel}
        aoMudar={(v) => mudar('nivel', v)}
        opcoes={[
          { valor: 'sem-perdas', rotulo: t('Sem perdas') },
          { valor: 'leve', rotulo: t('Leve') },
          { valor: 'recomendado', rotulo: t('Recomendada') },
          { valor: 'forte', rotulo: t('Forte') },
          { valor: 'sob-medida', rotulo: t('Sob medida') },
        ]}
        dica={t(DICAS_COMPRESSAO[opcoes.nivel])}
      />
      {opcoes.nivel === 'sob-medida' ? (
        <>
          <Grupo titulo={t('Fotos')}>
            <div className="flex flex-col gap-4" data-sob-medida="">
              <Deslizante
                rotulo={t('Resolução máxima')}
                valor={s.dpi}
                aoMudar={(v) => m({ dpi: v })}
                min={72}
                max={300}
                passo={6}
                padrao={SOB_MEDIDA_PADRAO.dpi}
                formatar={(v) => `${v} DPI`}
                dica={t('No tamanho em que cada foto aparece na página. 150 DPI fica bom na tela e na impressão comum; 300 é qualidade de gráfica.')}
              />
              <Deslizante rotulo={t('Qualidade')} valor={s.qualidade} aoMudar={(v) => m({ qualidade: v })} min={30} max={95} padrao={SOB_MEDIDA_PADRAO.qualidade} formatar={(v) => `${v}%`} dica={t('Abaixo de 60% as fotos podem mostrar borrões quadriculados.')} />
              <p className="text-xs text-fraca">{t('Vale para as fotos em JPEG, que costumam ser a maior parte do peso. Texto, desenhos e fontes não mudam, e o texto continua selecionável.')}</p>
            </div>
          </Grupo>
          <Grupo titulo={t('Remover também')}>
            <div className="flex flex-col gap-3">
              {ITENS_LIMPEZA.map((x) => (
                <Caixa key={x.id} rotulo={t(x.rotulo)} dica={t(x.dica)} marcado={s.remover[x.id]} aoMudar={(v) => m({ remover: { ...s.remover, [x.id]: v } })} />
              ))}
            </div>
          </Grupo>
        </>
      ) : null}
    </div>
  )
}

export default function Comprimir() {
  return (
    <ModeloConversao
      extensoes={['pdf']}
      descricaoFormatos="PDF"
      limiteBytes={LIMITE_PDF}
      multiplos={false}
      opcoesIniciais={{ nivel: 'recomendado', sobMedida: SOB_MEDIDA_PADRAO }}
      Configuracoes={Configuracoes}
      rotuloAcao={t('Comprimir PDF')}
      processar={async ([item], o, { progresso, sinal }) => {
        const { bytes, imagens, removidos } = await otimizarPdf(item.arquivo, o.nivel, { progresso, sinal, sobMedida: sobMedidaDe(o) })
        const limpeza = resumoLimpeza(removidos)
        // Sem nada removido e sem ficar menor: o original já estava bom.
        if (bytes.length >= item.arquivo.size && !limpeza.length) {
          return [{ nome: item.arquivo.name, blob: item.arquivo, original: item.arquivo.size, detalhe: t('já estava otimizado: mantido o original') }]
        }
        const partes = [imagens ? tn(imagens, '1 imagem recomprimida', '{n} imagens recomprimidas') : null, limpeza.length ? t('removidos: {lista}', { lista: limpeza.join(', ') }) : null].filter(Boolean)
        return [
          {
            nome: trocarExtensao(item.arquivo.name, 'pdf', t('-comprimido')),
            blob: new Blob([bytes], { type: 'application/pdf' }),
            original: item.arquivo.size,
            detalhe: partes.join(' · ') || t('estrutura otimizada'),
          },
        ]
      }}
    />
  )
}
