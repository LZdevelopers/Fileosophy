import { useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { Botao, Caixa, Entrada, Seletor } from '../../../componentes/ui'
import { Painel } from '../../imagem/_editor/painel'
import { Escolhas, Grupo } from '../../imagem/_editor/paineis'
import { ESTILOS, MARGENS, PAPEIS, TAMANHOS, corParaHex, estiloDe, margensDe, papelDe } from './modelo'
import { t, tagIdioma, tc } from '../../../i18n/index.js'

/*
 * Painéis da direita do editor de documentos (mesmo molde dos editores de
 * imagem e de PDF). Cada controle manda um comando ao LibreOffice e mostra o
 * estado que ele devolve (negrito ligado, fonte do trecho, página atual…).
 */

/** Botão liga/desliga ligado ao estado de um comando do LibreOffice. */
function Alternar({ estado, rotulo, icone, aoClicar, comando }) {
  const ativo = estado?.valor === true
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={rotulo}
      title={rotulo}
      disabled={estado ? !estado.ativo : false}
      onClick={aoClicar}
      className={`grid h-9 min-w-9 flex-1 place-items-center rounded-lg border px-2 transition-colors disabled:opacity-40 ${ativo ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}
      data-comando={comando}
    >
      <Icone nome={icone} tamanho={15} />
    </button>
  )
}

/** Botão de ação simples (não fica ligado). */
function Acao({ icone, rotulo, onClick, desativado, comando }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desativado}
      title={rotulo}
      className="flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-borda px-2 text-xs font-semibold text-suave transition-colors hover:text-tinta disabled:opacity-40"
      data-comando={comando}
    >
      <Icone nome={icone} tamanho={15} className="shrink-0" />
      <span className="truncate">{rotulo}</span>
    </button>
  )
}

export function PainelTexto({ estados, fontes, uno, unoContinuo }) {
  const e = (id) => estados[id]
  // Enquanto a pessoa arrasta no seletor, ele mostra a cor dela, não a que o
  // LibreOffice ainda está aplicando (senão a bolinha volta e "repete" o arrasto).
  const [corEscolhida, setCorEscolhida] = useState(null)
  const mudarCor = (hex) => {
    setCorEscolhida(hex)
    unoContinuo('Color', [['Color', Number.parseInt(hex.slice(1), 16)]], () => setCorEscolhida(null))
  }
  const estilo = estiloDe(e('StyleApply')?.valor)
  const fonte = e('CharFontName')?.valor ?? ''
  const tamanho = e('FontHeight')?.valor
  const listaFontes = fonte && !fontes.includes(fonte) ? [fonte, ...fontes] : fontes
  const listaTamanhos = typeof tamanho === 'number' && !TAMANHOS.includes(tamanho) ? [...TAMANHOS, tamanho].sort((a, b) => a - b) : TAMANHOS
  return (
    <Painel icone="tipo" titulo={t('Texto')} dica={t('Vale para o texto selecionado ou para o que você digitar')}>
      <Seletor
        rotulo={t('Estilo do parágrafo')}
        valor={ESTILOS.some(([v]) => v === estilo) ? estilo : ''}
        aoMudar={(v) => v && uno('StyleApply', [['Style', v], ['FamilyName', 'ParagraphStyles']])}
        opcoes={[...(ESTILOS.some(([v]) => v === estilo) ? [] : [{ valor: '', rotulo: estilo ? t('Outro ({estilo})', { estilo }) : t('Misturado') }]), ...ESTILOS.map(([valor, rotulo]) => ({ valor, rotulo: t(rotulo) }))]}
        data-estilo-paragrafo=""
      />
      <Seletor
        rotulo={t('Fonte')}
        valor={fonte}
        aoMudar={(v) => uno('CharFontName', [['CharFontName.FamilyName', v]])}
        opcoes={[...(fonte ? [] : [{ valor: '', rotulo: t('Misturada') }]), ...listaFontes.map((f) => ({ valor: f, rotulo: f }))]}
        dica={fontes.length ? null : t('Carregando a lista de fontes…')}
        data-fonte=""
      />
      <Seletor
        rotulo={t('Tamanho')}
        valor={typeof tamanho === 'number' ? String(tamanho) : ''}
        aoMudar={(v) => v && uno('FontHeight', [['FontHeight.Height', Number(v), 'float']])}
        opcoes={[...(typeof tamanho === 'number' ? [] : [{ valor: '', rotulo: t('Misturado') }]), ...listaTamanhos.map((tam) => ({ valor: String(tam), rotulo: `${tam.toLocaleString(tagIdioma())} pt` }))]}
        data-tamanho=""
      />
      <Grupo titulo={t('Estilo')}>
        <div className="flex gap-1.5" role="group" aria-label={t('Estilo')}>
          <Alternar estado={e('Bold')} rotulo={t('Negrito (Ctrl+B)')} icone="negrito" comando="Bold" aoClicar={() => uno('Bold')} />
          <Alternar estado={e('Italic')} rotulo={t('Itálico (Ctrl+I)')} icone="italico" comando="Italic" aoClicar={() => uno('Italic')} />
          <Alternar estado={e('Underline')} rotulo={t('Sublinhado (Ctrl+U)')} icone="sublinhado" comando="Underline" aoClicar={() => uno('Underline')} />
          <Alternar estado={e('Strikeout')} rotulo={t('Tachado')} icone="tachado" comando="Strikeout" aoClicar={() => uno('Strikeout')} />
        </div>
        <div className="flex gap-1.5">
          <Alternar estado={e('SuperScript')} rotulo={t('Sobrescrito')} icone="sobrescrito" comando="SuperScript" aoClicar={() => uno('SuperScript')} />
          <Alternar estado={e('SubScript')} rotulo={t('Subscrito')} icone="subscrito" comando="SubScript" aoClicar={() => uno('SubScript')} />
          <Acao icone="limparFormato" rotulo={t('Limpar formatação')} comando="ResetAttributes" onClick={() => uno('ResetAttributes')} />
        </div>
      </Grupo>
      <SeletorCor rotulo={t('Cor do texto')} valor={corEscolhida ?? corParaHex(e('Color')?.valor) ?? '#000000'} aoMudar={mudarCor} />
      <Grupo titulo={t('Realce')} direita={corParaHex(e('CharBackColor')?.valor) ? <button type="button" className="text-xs font-semibold text-suave hover:text-tinta" onClick={() => uno('CharBackColor', [['CharBackColor', -1]])} data-sem-realce="">{t('Tirar realce')}</button> : null}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Cor do realce')}>
          {['#fff176', '#a5d6a7', '#81d4fa', '#f8bbd0', '#ffcc80', '#e0e0e0'].map((c) => (
            <button key={c} type="button" title={t('Realçar com {cor}', { cor: c })} aria-label={t('Realçar com {cor}', { cor: c })} onClick={() => uno('CharBackColor', [['CharBackColor', Number.parseInt(c.slice(1), 16)]])} className={`size-8 rounded-lg border-2 ${corParaHex(e('CharBackColor')?.valor) === c ? 'border-tinta' : 'border-borda'}`} style={{ background: c }} data-realce={c} />
          ))}
        </div>
      </Grupo>
    </Painel>
  )
}

export function PainelParagrafo({ estados, uno }) {
  const e = (id) => estados[id]
  const alinhamento = ['LeftPara', 'CenterPara', 'RightPara', 'JustifyPara'].find((id) => e(id)?.valor === true) ?? null
  const espaco = ['SpacePara1', 'SpacePara15', 'SpacePara2'].find((id) => e(id)?.valor === true) ?? null
  return (
    <Painel icone="paragrafo" titulo={t('Parágrafo')} dica={t('Vale para os parágrafos selecionados (ou o do cursor)')}>
      <Escolhas
        rotulo={t('Alinhamento')}
        valor={alinhamento}
        aoMudar={(v) => uno(v)}
        colunas={4}
        empilhado
        atributo="data-alinhamento"
        opcoes={[
          ['LeftPara', t('Esquerda'), 'alinharEsquerda'],
          ['CenterPara', t('Centro'), 'alinharCentro'],
          ['RightPara', t('Direita'), 'alinharDireita'],
          ['JustifyPara', t('Justificar'), 'justificar'],
        ]}
      />
      <Grupo titulo={t('Listas')}>
        <div className="flex gap-1.5">
          <Alternar estado={e('DefaultBullet')} rotulo={t('Lista com marcadores')} icone="listaMarcadores" comando="DefaultBullet" aoClicar={() => uno('DefaultBullet')} />
          <Alternar estado={e('DefaultNumbering')} rotulo={t('Lista numerada')} icone="lista" comando="DefaultNumbering" aoClicar={() => uno('DefaultNumbering')} />
        </div>
      </Grupo>
      <Grupo titulo={t('Recuo')}>
        <div className="flex gap-1.5">
          <Acao icone="recuoMenos" rotulo={t('Diminuir')} comando="DecrementIndent" onClick={() => uno('DecrementIndent')} />
          <Acao icone="recuoMais" rotulo={t('Aumentar')} comando="IncrementIndent" onClick={() => uno('IncrementIndent')} />
        </div>
      </Grupo>
      <Escolhas
        rotulo={t('Espaço entre as linhas')}
        valor={espaco}
        aoMudar={(v) => uno(v)}
        colunas={3}
        atributo="data-espacamento"
        opcoes={[
          ['SpacePara1', tc('espaçamento', 'Simples')],
          ['SpacePara15', (1.5).toLocaleString(tagIdioma())],
          ['SpacePara2', t('Duplo')],
        ]}
      />
    </Painel>
  )
}

export function PainelInserir({ aoImagem, aoTabela, aoLink, uno }) {
  const [tabela, setTabela] = useState({ linhas: 3, colunas: 3 })
  const [link, setLink] = useState({ endereco: '', rotulo: '' })
  const enderecoValido = /^(https?:\/\/|mailto:)\S+$/i.test(link.endereco.trim()) || /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(link.endereco.trim())
  const limitar = (v) => Math.max(1, Math.min(50, Math.round(Number(v) || 1)))
  return (
    <Painel icone="mais" titulo={t('Inserir')} dica={t('Entra onde está o cursor')}>
      <Grupo titulo={t('Imagem')}>
        <Botao variante="secundario" icone="imagemMais" onClick={aoImagem} data-inserir-imagem="">
          {t('Escolher imagem')}
        </Botao>
      </Grupo>
      <Grupo titulo={t('Tabela')}>
        <div className="grid grid-cols-2 gap-2">
          <Entrada rotulo={t('Linhas')} type="number" min={1} max={50} valor={String(tabela.linhas)} aoMudar={(v) => setTabela((tb) => ({ ...tb, linhas: v }))} onBlur={() => setTabela((tb) => ({ ...tb, linhas: limitar(tb.linhas) }))} data-tabela-linhas="" />
          <Entrada rotulo={t('Colunas')} type="number" min={1} max={20} valor={String(tabela.colunas)} aoMudar={(v) => setTabela((tb) => ({ ...tb, colunas: v }))} onBlur={() => setTabela((tb) => ({ ...tb, colunas: limitar(tb.colunas) }))} data-tabela-colunas="" />
        </div>
        <Botao variante="secundario" icone="tabela" onClick={() => aoTabela(limitar(tabela.linhas), Math.min(20, limitar(tabela.colunas)))} data-inserir-tabela="">
          {t('Inserir tabela')}
        </Botao>
      </Grupo>
      <Grupo titulo={t('Link')}>
        <Entrada rotulo={t('Endereço')} valor={link.endereco} aoMudar={(v) => setLink((l) => ({ ...l, endereco: v }))} placeholder="https://…" data-link-endereco="" />
        <Entrada rotulo={t('Texto do link')} dica={t('Vazio: usa o texto selecionado ou o endereço')} valor={link.rotulo} aoMudar={(v) => setLink((l) => ({ ...l, rotulo: v }))} data-link-texto="" />
        <Botao
          variante="secundario"
          icone="hiperlink"
          disabled={!enderecoValido}
          onClick={() => {
            const e = link.endereco.trim()
            aoLink(/^(https?:|mailto:)/i.test(e) ? e : `https://${e}`, link.rotulo.trim())
            setLink({ endereco: '', rotulo: '' })
          }}
          data-inserir-link=""
        >
          {t('Inserir link')}
        </Botao>
      </Grupo>
      <Grupo titulo={t('Página')}>
        <Botao variante="secundario" icone="quebraPagina" onClick={() => uno('InsertPagebreak')} data-quebra-pagina="">
          {t('Quebra de página')}
        </Botao>
      </Grupo>
    </Painel>
  )
}

export function PainelPagina({ pagina, mudar }) {
  if (!pagina) return <Painel icone="arquivo" titulo={t('Página')} dica={t('Lendo a página…')} />
  const papel = papelDe(pagina)
  const margens = margensDe(pagina)
  const cm = (v) => (v / 1000).toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })
  return (
    <Painel icone="arquivo" titulo={t('Página')} dica={t('{largura} × {altura} cm · vale para as páginas com o mesmo estilo', { largura: cm(pagina.largura), altura: cm(pagina.altura) })}>
      <Escolhas
        rotulo={t('Papel')}
        valor={papel}
        aoMudar={(id) => {
          const [, , w, h] = PAPEIS.find((p) => p[0] === id)
          mudar(pagina.deitada ? { largura: h, altura: w } : { largura: w, altura: h })
        }}
        colunas={3}
        atributo="data-papel"
        opcoes={PAPEIS.map(([id, rotulo]) => [id, t(rotulo)])}
      />
      <Escolhas
        rotulo={t('Orientação')}
        valor={pagina.deitada ? 'paisagem' : 'retrato'}
        aoMudar={(v) => mudar({ deitada: v === 'paisagem' })}
        colunas={2}
        atributo="data-orientacao"
        opcoes={[
          ['retrato', t('Retrato')],
          ['paisagem', t('Paisagem')],
        ]}
      />
      <Grupo titulo={t('Margens')}>
        <Escolhas valor={margens} aoMudar={(id) => mudar({ margens: MARGENS.find((mg) => mg[0] === id)[2] })} colunas={2} atributo="data-margens" rotulo={t('Margens')} opcoes={MARGENS.map(([id, rotulo]) => [id, t(rotulo)])} />
        <p className="text-xs text-fraca" data-margens-atuais="">
          {t('Topo {topo} · Base {base} · Esquerda {esquerda} · Direita {direita} cm', { topo: cm(pagina.margens[0]), base: cm(pagina.margens[1]), esquerda: cm(pagina.margens[2]), direita: cm(pagina.margens[3]) })}
        </p>
      </Grupo>
      <Grupo titulo={t('Número da página no rodapé')}>
        <Escolhas
          rotulo={t('Número da página')}
          valor={null}
          aoMudar={(v) => mudar(v === 'nenhum' ? { semRodape: true } : { numeros: v })}
          colunas={4}
          atributo="data-numero-pagina"
          opcoes={[
            ['esquerda', t('Esquerda')],
            ['centro', t('Centro')],
            ['direita', t('Direita')],
            ['nenhum', t('Tirar')],
          ]}
        />
        <p className="text-xs text-fraca">{pagina.rodape ? t('Este estilo de página tem rodapé. Escolher uma posição troca o que estiver nele pelo número.') : t('Liga o rodapé e põe o número da página nele.')}</p>
      </Grupo>
    </Painel>
  )
}

export function PainelBuscar({ busca, setBusca, aoBuscar, resultado }) {
  const pronto = busca.texto.length > 0
  return (
    <Painel icone="substituir" titulo={t('Buscar e substituir')} dica={t('Procura no documento inteiro, a partir do cursor')}>
      <Entrada
        rotulo={t('Buscar')}
        valor={busca.texto}
        aoMudar={(v) => setBusca((b) => ({ ...b, texto: v }))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && pronto) {
            e.preventDefault()
            aoBuscar('proximo')
          }
        }}
        data-buscar-texto=""
      />
      <Entrada rotulo={t('Substituir por')} valor={busca.troca} aoMudar={(v) => setBusca((b) => ({ ...b, troca: v }))} data-buscar-troca="" />
      <div className="flex flex-col gap-2">
        <Caixa rotulo={t('Diferenciar maiúsculas')} marcado={busca.maiusculas} aoMudar={(v) => setBusca((b) => ({ ...b, maiusculas: v }))} />
        <Caixa rotulo={t('Só a palavra inteira')} marcado={busca.palavraInteira} aoMudar={(v) => setBusca((b) => ({ ...b, palavraInteira: v }))} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Botao variante="secundario" icone="buscar" disabled={!pronto} onClick={() => aoBuscar('proximo')} data-buscar-proximo="">
          {t('Próximo')}
        </Botao>
        <Botao variante="secundario" icone="substituir" disabled={!pronto} onClick={() => aoBuscar('substituir')} data-buscar-substituir="">
          {t('Substituir')}
        </Botao>
      </div>
      <Botao icone="substituirTudo" disabled={!pronto} onClick={() => aoBuscar('todos')} data-buscar-todos="">
        {t('Substituir tudo')}
      </Botao>
      {resultado ? (
        <p className="text-sm text-suave" role="status" data-buscar-resultado="">
          {resultado}
        </p>
      ) : null}
    </Painel>
  )
}

export function PainelDocumento({ meta, setMeta, aoSalvarMeta, info }) {
  const n = (v) => (typeof v === 'number' ? v.toLocaleString(tagIdioma()) : '…')
  return (
    <Painel icone="info" titulo={t('Documento')} dica={t('Informações gravadas dentro do arquivo')}>
      <dl className="grid grid-cols-3 gap-2 text-center" data-contagem="">
        {[
          [t('Páginas'), info?.paginas],
          [t('Palavras'), info?.palavras],
          [t('Caracteres'), info?.caracteres],
        ].map(([r, v]) => (
          <div key={r} className="rounded-lg bg-superficie-2 px-1 py-2">
            <dt className="text-[0.6875rem] text-fraca">{r}</dt>
            <dd className="text-sm font-bold text-tinta tabular-nums">{n(v)}</dd>
          </div>
        ))}
      </dl>
      {meta ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            aoSalvarMeta()
          }}
        >
          <Entrada rotulo={t('Título')} valor={meta.titulo ?? ''} aoMudar={(v) => setMeta((mt) => ({ ...mt, titulo: v, mexido: true }))} data-meta-titulo="" />
          <Entrada rotulo={t('Autor')} valor={meta.autor ?? ''} aoMudar={(v) => setMeta((mt) => ({ ...mt, autor: v, mexido: true }))} data-meta-autor="" />
          <Entrada rotulo={t('Assunto')} valor={meta.assunto ?? ''} aoMudar={(v) => setMeta((mt) => ({ ...mt, assunto: v, mexido: true }))} data-meta-assunto="" />
          <Botao type="submit" variante="secundario" icone="check" disabled={!meta.mexido} data-meta-salvar="">
            {t('Gravar no documento')}
          </Botao>
        </form>
      ) : null}
    </Painel>
  )
}
