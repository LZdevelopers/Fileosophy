import { useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { Botao, Caixa, Entrada, Seletor } from '../../../componentes/ui'
import { Painel } from '../../imagem/_editor/painel'
import { Escolhas, Grupo } from '../../imagem/_editor/paineis'
import { ESTILOS, MARGENS, PAPEIS, TAMANHOS, corParaHex, estiloDe, margensDe, papelDe } from './modelo'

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
    <Painel icone="tipo" titulo="Texto" dica="Vale para o texto selecionado ou para o que você digitar">
      <Seletor
        rotulo="Estilo do parágrafo"
        valor={ESTILOS.some(([v]) => v === estilo) ? estilo : ''}
        aoMudar={(v) => v && uno('StyleApply', [['Style', v], ['FamilyName', 'ParagraphStyles']])}
        opcoes={[...(ESTILOS.some(([v]) => v === estilo) ? [] : [{ valor: '', rotulo: estilo ? `Outro (${estilo})` : 'Misturado' }]), ...ESTILOS.map(([valor, rotulo]) => ({ valor, rotulo }))]}
        data-estilo-paragrafo=""
      />
      <Seletor
        rotulo="Fonte"
        valor={fonte}
        aoMudar={(v) => uno('CharFontName', [['CharFontName.FamilyName', v]])}
        opcoes={[...(fonte ? [] : [{ valor: '', rotulo: 'Misturada' }]), ...listaFontes.map((f) => ({ valor: f, rotulo: f }))]}
        dica={fontes.length ? null : 'Carregando a lista de fontes…'}
        data-fonte=""
      />
      <Seletor
        rotulo="Tamanho"
        valor={typeof tamanho === 'number' ? String(tamanho) : ''}
        aoMudar={(v) => v && uno('FontHeight', [['FontHeight.Height', Number(v), 'float']])}
        opcoes={[...(typeof tamanho === 'number' ? [] : [{ valor: '', rotulo: 'Misturado' }]), ...listaTamanhos.map((t) => ({ valor: String(t), rotulo: `${String(t).replace('.', ',')} pt` }))]}
        data-tamanho=""
      />
      <Grupo titulo="Estilo">
        <div className="flex gap-1.5" role="group" aria-label="Estilo">
          <Alternar estado={e('Bold')} rotulo="Negrito (Ctrl+B)" icone="negrito" comando="Bold" aoClicar={() => uno('Bold')} />
          <Alternar estado={e('Italic')} rotulo="Itálico (Ctrl+I)" icone="italico" comando="Italic" aoClicar={() => uno('Italic')} />
          <Alternar estado={e('Underline')} rotulo="Sublinhado (Ctrl+U)" icone="sublinhado" comando="Underline" aoClicar={() => uno('Underline')} />
          <Alternar estado={e('Strikeout')} rotulo="Tachado" icone="tachado" comando="Strikeout" aoClicar={() => uno('Strikeout')} />
        </div>
        <div className="flex gap-1.5">
          <Alternar estado={e('SuperScript')} rotulo="Sobrescrito" icone="sobrescrito" comando="SuperScript" aoClicar={() => uno('SuperScript')} />
          <Alternar estado={e('SubScript')} rotulo="Subscrito" icone="subscrito" comando="SubScript" aoClicar={() => uno('SubScript')} />
          <Acao icone="limparFormato" rotulo="Limpar formatação" comando="ResetAttributes" onClick={() => uno('ResetAttributes')} />
        </div>
      </Grupo>
      <SeletorCor rotulo="Cor do texto" valor={corEscolhida ?? corParaHex(e('Color')?.valor) ?? '#000000'} aoMudar={mudarCor} />
      <Grupo titulo="Realce" direita={corParaHex(e('CharBackColor')?.valor) ? <button type="button" className="text-xs font-semibold text-suave hover:text-tinta" onClick={() => uno('CharBackColor', [['CharBackColor', -1]])} data-sem-realce="">Tirar realce</button> : null}>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cor do realce">
          {['#fff176', '#a5d6a7', '#81d4fa', '#f8bbd0', '#ffcc80', '#e0e0e0'].map((c) => (
            <button key={c} type="button" title={`Realçar com ${c}`} aria-label={`Realçar com ${c}`} onClick={() => uno('CharBackColor', [['CharBackColor', Number.parseInt(c.slice(1), 16)]])} className={`size-8 rounded-lg border-2 ${corParaHex(e('CharBackColor')?.valor) === c ? 'border-tinta' : 'border-borda'}`} style={{ background: c }} data-realce={c} />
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
    <Painel icone="paragrafo" titulo="Parágrafo" dica="Vale para os parágrafos selecionados (ou o do cursor)">
      <Escolhas
        rotulo="Alinhamento"
        valor={alinhamento}
        aoMudar={(v) => uno(v)}
        colunas={4}
        empilhado
        atributo="data-alinhamento"
        opcoes={[
          ['LeftPara', 'Esquerda', 'alinharEsquerda'],
          ['CenterPara', 'Centro', 'alinharCentro'],
          ['RightPara', 'Direita', 'alinharDireita'],
          ['JustifyPara', 'Justificar', 'justificar'],
        ]}
      />
      <Grupo titulo="Listas">
        <div className="flex gap-1.5">
          <Alternar estado={e('DefaultBullet')} rotulo="Lista com marcadores" icone="listaMarcadores" comando="DefaultBullet" aoClicar={() => uno('DefaultBullet')} />
          <Alternar estado={e('DefaultNumbering')} rotulo="Lista numerada" icone="lista" comando="DefaultNumbering" aoClicar={() => uno('DefaultNumbering')} />
        </div>
      </Grupo>
      <Grupo titulo="Recuo">
        <div className="flex gap-1.5">
          <Acao icone="recuoMenos" rotulo="Diminuir" comando="DecrementIndent" onClick={() => uno('DecrementIndent')} />
          <Acao icone="recuoMais" rotulo="Aumentar" comando="IncrementIndent" onClick={() => uno('IncrementIndent')} />
        </div>
      </Grupo>
      <Escolhas
        rotulo="Espaço entre as linhas"
        valor={espaco}
        aoMudar={(v) => uno(v)}
        colunas={3}
        atributo="data-espacamento"
        opcoes={[
          ['SpacePara1', 'Simples'],
          ['SpacePara15', '1,5'],
          ['SpacePara2', 'Duplo'],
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
    <Painel icone="mais" titulo="Inserir" dica="Entra onde está o cursor">
      <Grupo titulo="Imagem">
        <Botao variante="secundario" icone="imagemMais" onClick={aoImagem} data-inserir-imagem="">
          Escolher imagem
        </Botao>
      </Grupo>
      <Grupo titulo="Tabela">
        <div className="grid grid-cols-2 gap-2">
          <Entrada rotulo="Linhas" type="number" min={1} max={50} valor={String(tabela.linhas)} aoMudar={(v) => setTabela((t) => ({ ...t, linhas: v }))} onBlur={() => setTabela((t) => ({ ...t, linhas: limitar(t.linhas) }))} data-tabela-linhas="" />
          <Entrada rotulo="Colunas" type="number" min={1} max={20} valor={String(tabela.colunas)} aoMudar={(v) => setTabela((t) => ({ ...t, colunas: v }))} onBlur={() => setTabela((t) => ({ ...t, colunas: limitar(t.colunas) }))} data-tabela-colunas="" />
        </div>
        <Botao variante="secundario" icone="tabela" onClick={() => aoTabela(limitar(tabela.linhas), Math.min(20, limitar(tabela.colunas)))} data-inserir-tabela="">
          Inserir tabela
        </Botao>
      </Grupo>
      <Grupo titulo="Link">
        <Entrada rotulo="Endereço" valor={link.endereco} aoMudar={(v) => setLink((l) => ({ ...l, endereco: v }))} placeholder="https://…" data-link-endereco="" />
        <Entrada rotulo="Texto do link" dica="Vazio: usa o texto selecionado ou o endereço" valor={link.rotulo} aoMudar={(v) => setLink((l) => ({ ...l, rotulo: v }))} data-link-texto="" />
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
          Inserir link
        </Botao>
      </Grupo>
      <Grupo titulo="Página">
        <Botao variante="secundario" icone="quebraPagina" onClick={() => uno('InsertPagebreak')} data-quebra-pagina="">
          Quebra de página
        </Botao>
      </Grupo>
    </Painel>
  )
}

export function PainelPagina({ pagina, mudar }) {
  if (!pagina) return <Painel icone="arquivo" titulo="Página" dica="Lendo a página…" />
  const papel = papelDe(pagina)
  const margens = margensDe(pagina)
  const cm = (v) => (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  return (
    <Painel icone="arquivo" titulo="Página" dica={`${cm(pagina.largura)} × ${cm(pagina.altura)} cm · vale para as páginas com o mesmo estilo`}>
      <Escolhas
        rotulo="Papel"
        valor={papel}
        aoMudar={(id) => {
          const [, , w, h] = PAPEIS.find((p) => p[0] === id)
          mudar(pagina.deitada ? { largura: h, altura: w } : { largura: w, altura: h })
        }}
        colunas={3}
        atributo="data-papel"
        opcoes={PAPEIS.map(([id, rotulo]) => [id, rotulo])}
      />
      <Escolhas
        rotulo="Orientação"
        valor={pagina.deitada ? 'paisagem' : 'retrato'}
        aoMudar={(v) => mudar({ deitada: v === 'paisagem' })}
        colunas={2}
        atributo="data-orientacao"
        opcoes={[
          ['retrato', 'Retrato'],
          ['paisagem', 'Paisagem'],
        ]}
      />
      <Grupo titulo="Margens">
        <Escolhas valor={margens} aoMudar={(id) => mudar({ margens: MARGENS.find((m) => m[0] === id)[2] })} colunas={2} atributo="data-margens" rotulo="Margens" opcoes={MARGENS.map(([id, rotulo]) => [id, rotulo])} />
        <p className="text-xs text-fraca" data-margens-atuais="">
          Topo {cm(pagina.margens[0])} · Base {cm(pagina.margens[1])} · Esquerda {cm(pagina.margens[2])} · Direita {cm(pagina.margens[3])} cm
        </p>
      </Grupo>
      <Grupo titulo="Número da página no rodapé">
        <Escolhas
          rotulo="Número da página"
          valor={null}
          aoMudar={(v) => mudar(v === 'nenhum' ? { semRodape: true } : { numeros: v })}
          colunas={4}
          atributo="data-numero-pagina"
          opcoes={[
            ['esquerda', 'Esquerda'],
            ['centro', 'Centro'],
            ['direita', 'Direita'],
            ['nenhum', 'Tirar'],
          ]}
        />
        <p className="text-xs text-fraca">{pagina.rodape ? 'Este estilo de página tem rodapé. Escolher uma posição troca o que estiver nele pelo número.' : 'Liga o rodapé e põe o número da página nele.'}</p>
      </Grupo>
    </Painel>
  )
}

export function PainelBuscar({ busca, setBusca, aoBuscar, resultado }) {
  const pronto = busca.texto.length > 0
  return (
    <Painel icone="substituir" titulo="Buscar e substituir" dica="Procura no documento inteiro, a partir do cursor">
      <Entrada
        rotulo="Buscar"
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
      <Entrada rotulo="Substituir por" valor={busca.troca} aoMudar={(v) => setBusca((b) => ({ ...b, troca: v }))} data-buscar-troca="" />
      <div className="flex flex-col gap-2">
        <Caixa rotulo="Diferenciar maiúsculas" marcado={busca.maiusculas} aoMudar={(v) => setBusca((b) => ({ ...b, maiusculas: v }))} />
        <Caixa rotulo="Só a palavra inteira" marcado={busca.palavraInteira} aoMudar={(v) => setBusca((b) => ({ ...b, palavraInteira: v }))} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Botao variante="secundario" icone="buscar" disabled={!pronto} onClick={() => aoBuscar('proximo')} data-buscar-proximo="">
          Próximo
        </Botao>
        <Botao variante="secundario" icone="substituir" disabled={!pronto} onClick={() => aoBuscar('substituir')} data-buscar-substituir="">
          Substituir
        </Botao>
      </div>
      <Botao icone="substituirTudo" disabled={!pronto} onClick={() => aoBuscar('todos')} data-buscar-todos="">
        Substituir tudo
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
  const n = (v) => (typeof v === 'number' ? v.toLocaleString('pt-BR') : '…')
  return (
    <Painel icone="info" titulo="Documento" dica="Informações gravadas dentro do arquivo">
      <dl className="grid grid-cols-3 gap-2 text-center" data-contagem="">
        {[
          ['Páginas', info?.paginas],
          ['Palavras', info?.palavras],
          ['Caracteres', info?.caracteres],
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
          <Entrada rotulo="Título" valor={meta.titulo ?? ''} aoMudar={(v) => setMeta((m) => ({ ...m, titulo: v, mexido: true }))} data-meta-titulo="" />
          <Entrada rotulo="Autor" valor={meta.autor ?? ''} aoMudar={(v) => setMeta((m) => ({ ...m, autor: v, mexido: true }))} data-meta-autor="" />
          <Entrada rotulo="Assunto" valor={meta.assunto ?? ''} aoMudar={(v) => setMeta((m) => ({ ...m, assunto: v, mexido: true }))} data-meta-assunto="" />
          <Botao type="submit" variante="secundario" icone="check" disabled={!meta.mexido} data-meta-salvar="">
            Gravar no documento
          </Botao>
        </form>
      ) : null}
    </Painel>
  )
}
