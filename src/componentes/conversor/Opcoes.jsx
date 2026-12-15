import { FORMATOS, MODOS_PPTX, opcoesPadrao } from '../../motores/conversor'
import { Deslizante, Entrada, Segmentado, Seletor } from '../ui'
import { t } from '../../i18n/index.js'

/**
 * Ajustes opcionais de uma conversão (o padrão já é bom). Só aparecem os que
 * fazem sentido para o par origem → destino.
 */
export function OpcoesConversao({ entrada, destino, opcoes, mudar }) {
  const o = { ...opcoesPadrao(entrada, destino), ...opcoes }
  const grupo = FORMATOS[destino]?.grupo
  const campos = []

  if (typeof o.qualidade === 'number' && destino !== 'png') {
    campos.push(
      <Deslizante key="q" rotulo={t('Qualidade')} valor={o.qualidade} aoMudar={(v) => mudar('qualidade', v)} min={10} max={100} formatar={(v) => `${v}%`} dica={o.qualidade >= 90 ? t('Quase sem perda visível; arquivo maior.') : o.qualidade >= 70 ? t('Bom equilíbrio entre qualidade e tamanho.') : t('Arquivo bem menor; detalhes finos podem borrar.')} />,
    )
  }
  if ('escalaSvg' in o) {
    campos.push(
      <Seletor
        key="svg"
        rotulo={t('Tamanho dos SVGs')}
        valor={String(o.escalaSvg)}
        aoMudar={(v) => mudar('escalaSvg', Number(v))}
        opcoes={[
          { valor: '1', rotulo: t('1× (tamanho original)') },
          { valor: '2', rotulo: t('2× (telas retina)') },
          { valor: '4', rotulo: t('4× (impressão)') },
          { valor: '8', rotulo: '8×' },
        ]}
      />,
    )
  }
  if ('dpi' in o) {
    campos.push(
      <Seletor
        key="dpi"
        rotulo={t('Resolução')}
        valor={String(o.dpi)}
        aoMudar={(v) => mudar('dpi', Number(v))}
        opcoes={[
          { valor: '72', rotulo: t('72 dpi · tela, arquivos pequenos') },
          { valor: '150', rotulo: t('150 dpi · leitura confortável') },
          { valor: '200', rotulo: t('200 dpi · boa nitidez') },
          { valor: '300', rotulo: t('300 dpi · impressão') },
        ]}
      />,
      <Entrada key="pag" rotulo={t('Páginas')} valor={o.paginas} aoMudar={(v) => mudar('paginas', v)} placeholder={t('Todas')} dica={t('Vazio = todas. Ex.: 1-3, 5. Várias páginas saem num ZIP.')} />,
    )
  }
  if ('modo' in o) {
    campos.push(
      // A explicação do modo escolhido aparece logo abaixo do arquivo (avisoDe).
      <div key="modo" className="sm:col-span-2">
        <Segmentado
          rotulo={t('Modo')}
          valor={o.modo}
          aoMudar={(v) => mudar('modo', v)}
          opcoes={Object.entries(MODOS_PPTX).map(([valor, modo]) => ({ valor, rotulo: t(modo.rotulo) }))}
        />
      </div>,
    )
  }
  if ('planilhas' in o) {
    campos.push(
      <Segmentado
        key="planilhas"
        rotulo={t('Planilhas')}
        valor={o.planilhas}
        aoMudar={(v) => mudar('planilhas', v)}
        opcoes={[
          { valor: 'pagina', rotulo: t('Uma por página') },
          { valor: 'unica', rotulo: t('Tudo numa só') },
        ]}
      />,
    )
  }
  if ('paginas' in o && !('dpi' in o)) {
    campos.push(<Entrada key="pag" rotulo={t('Páginas')} valor={o.paginas} aoMudar={(v) => mudar('paginas', v)} placeholder={t('Todas')} dica={t('Vazio = todas. Ex.: 1-3, 5.')} />)
  }
  if ('fonte' in o && 'tamanhoLetra' in o) {
    campos.push(
      <Seletor
        key="fonte"
        rotulo={t('Fonte')}
        valor={o.fonte}
        aoMudar={(v) => mudar('fonte', v)}
        opcoes={[
          { valor: 'arimo', rotulo: t('Arimo (como Arial)') },
          { valor: 'tinos', rotulo: t('Tinos (como Times New Roman)') },
          { valor: 'cousine', rotulo: t('Cousine (monoespaçada, para código)') },
        ]}
      />,
      <Segmentado key="tl" rotulo={t('Tamanho da letra')} valor={String(o.tamanhoLetra)} aoMudar={(v) => mudar('tamanhoLetra', Number(v))} opcoes={[10, 11, 12, 14].map((v) => ({ valor: String(v), rotulo: `${v}` }))} />,
      <Seletor
        key="pagina"
        rotulo={t('Tamanho da página')}
        valor={o.pagina}
        aoMudar={(v) => mudar('pagina', v)}
        opcoes={[
          { valor: 'a4', rotulo: 'A4' },
          { valor: 'carta', rotulo: t('Carta') },
          { valor: 'a5', rotulo: 'A5' },
        ]}
      />,
    )
  }
  if ('papel' in o) {
    campos.push(
      <Seletor
        key="papel"
        rotulo={t('Tamanho da página')}
        valor={o.papel}
        aoMudar={(v) => mudar('papel', v)}
        opcoes={[
          { valor: 'imagem', rotulo: t('Igual à imagem') },
          { valor: 'a4', rotulo: 'A4' },
          { valor: 'carta', rotulo: t('Carta') },
          { valor: 'a5', rotulo: 'A5' },
        ]}
      />,
    )
    if (o.papel !== 'imagem') {
      campos.push(
        <Segmentado
          key="margem"
          rotulo={t('Margem')}
          valor={String(o.margem)}
          aoMudar={(v) => mudar('margem', Number(v))}
          opcoes={[
            { valor: '0', rotulo: t('Sem') },
            { valor: '20', rotulo: t('Pequena') },
            { valor: '40', rotulo: t('Grande') },
          ]}
        />,
      )
    }
  }
  if ('largura' in o && 'fps' in o) {
    campos.push(
      <div key="trecho" className="grid grid-cols-2 gap-3">
        <Entrada rotulo={t('Início')} valor={o.inicio} aoMudar={(v) => mudar('inicio', v)} placeholder="0:00" dica={t('minutos:segundos')} />
        <Entrada rotulo={t('Fim')} valor={o.fim} aoMudar={(v) => mudar('fim', v)} placeholder={t('até 30 s')} />
      </div>,
      <Seletor
        key="largura"
        rotulo={t('Largura')}
        valor={String(o.largura)}
        aoMudar={(v) => mudar('largura', Number(v))}
        opcoes={[240, 320, 480, 640, 800].map((v) => ({ valor: String(v), rotulo: v === 480 ? t('{n} px (recomendado)', { n: v }) : `${v} px` }))}
      />,
      <Segmentado key="fps" rotulo={t('Fluidez')} valor={String(o.fps)} aoMudar={(v) => mudar('fps', Number(v))} opcoes={[8, 12, 15, 24].map((v) => ({ valor: String(v), rotulo: `${v} fps` }))} />,
    )
  }
  if (grupo === 'video' && typeof o.qualidade === 'string') {
    campos.push(
      <Segmentado
        key="qv"
        rotulo={t('Qualidade')}
        valor={o.qualidade}
        aoMudar={(v) => mudar('qualidade', v)}
        opcoes={[
          { valor: 'baixa', rotulo: t('Menor') },
          { valor: 'media', rotulo: t('Média') },
          { valor: 'alta', rotulo: t('Alta') },
          { valor: 'muito_alta', rotulo: t('Máxima') },
        ]}
      />,
      <Seletor
        key="res"
        rotulo={t('Resolução')}
        valor={String(o.resolucao)}
        aoMudar={(v) => mudar('resolucao', Number(v))}
        opcoes={[
          { valor: '0', rotulo: t('Manter a original') },
          { valor: '1080', rotulo: 'Full HD (1080p)' },
          { valor: '720', rotulo: 'HD (720p)' },
          { valor: '480', rotulo: '480p' },
          { valor: '360', rotulo: '360p' },
        ]}
        dica={t('Nunca aumentamos o vídeo: se ele já for menor, fica como está.')}
      />,
    )
  }
  if ('bitrate' in o) {
    campos.push(
      <Seletor
        key="br"
        rotulo={t('Qualidade do áudio')}
        valor={String(o.bitrate)}
        aoMudar={(v) => mudar('bitrate', Number(v))}
        opcoes={[
          { valor: '96', rotulo: t('96 kbps · voz, podcast') },
          { valor: '128', rotulo: t('128 kbps · bom') },
          { valor: '192', rotulo: t('192 kbps · muito bom') },
          { valor: '256', rotulo: t('256 kbps · excelente') },
          { valor: '320', rotulo: t('320 kbps · máximo') },
        ]}
      />,
    )
  }

  if (!campos.length) return <p className="text-sm text-fraca">{t('Esta conversão não tem ajustes: sai com a melhor qualidade possível.')}</p>
  return <div className="grid gap-4 sm:grid-cols-2">{campos}</div>
}
