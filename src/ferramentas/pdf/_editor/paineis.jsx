import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { AreaTexto, Botao, Caixa, Deslizante, Entrada, Progresso, Seletor } from '../../../componentes/ui'
import { FONTES } from '../../../motores/pdf/fontes'
import { IDIOMAS_OCR } from '../../../motores/ocr'
import { AcaoRapida, Painel, useTopico } from '../../imagem/_editor/painel'
import { Bloqueavel, Escolhas, Grupo } from '../../imagem/_editor/paineis'
import { CARIMBOS, MARGENS_VAZIAS } from './modelo'
import { m, t, tn } from '../../../i18n/index.js'

/*
 * Painéis da direita do editor de PDF, no molde do editor de imagem:
 * cabeçalho, tópicos (um aberto por vez), conteúdo e a ação principal no
 * rodapé. Com um item selecionado, o painel é o do item.
 */

const POSICOES = ['topo-esquerda', 'topo-centro', 'topo-direita', 'base-esquerda', 'base-centro', 'base-direita']
const ROTULO_POS = { 'topo-esquerda': m('Topo à esquerda'), 'topo-centro': m('Topo no centro'), 'topo-direita': m('Topo à direita'), 'base-esquerda': m('Pé à esquerda'), 'base-centro': m('Pé no centro'), 'base-direita': m('Pé à direita') }

/** Tópicos de lista no topo do arquivo (rótulos marcados com m()) já traduzidos. */
const traduzirTopicos = (itens) => itens.map((x) => ({ ...x, rotulo: t(x.rotulo) }))

function Alternar({ ativo, aoMudar, rotulo, icone }) {
  return (
    <button type="button" aria-pressed={Boolean(ativo)} aria-label={rotulo} title={rotulo} onClick={() => aoMudar(!ativo)} className={`grid h-9 min-w-9 flex-1 place-items-center rounded-lg border px-2 transition-colors ${ativo ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`} data-alternar={icone}>
      <Icone nome={icone} tamanho={15} />
    </button>
  )
}

function SeletorFonte({ valor, aoMudar }) {
  return (
    <Seletor
      rotulo={t('Fonte')}
      valor={valor}
      aoMudar={aoMudar}
      opcoes={FONTES.map((f) => ({ valor: f.id, rotulo: t('{fonte} (medidas da {igual})', { fonte: f.rotulo, igual: f.igual }) }))}
      dica={t('Fontes livres com as mesmas medidas das mais usadas: o texto ocupa o mesmo espaço que ocuparia na original.')}
    />
  )
}

/** Fonte, tamanho, cor, estilo e alinhamento (texto novo ou selecionado). */
export function EstiloTexto({ e, mudar, comAlinhamento = true }) {
  return (
    <div className="flex flex-col gap-4">
      <SeletorFonte valor={e.fonte} aoMudar={(v) => mudar({ fonte: v })} />
      <Deslizante rotulo={t('Tamanho')} valor={e.tamanho} aoMudar={(v) => mudar({ tamanho: v })} min={4} max={120} passo={0.5} formatar={(v) => `${v} pt`} />
      <SeletorCor rotulo={t('Cor')} valor={e.cor} aoMudar={(v) => mudar({ cor: v })} />
      <div className="flex gap-1.5" role="group" aria-label={t('Estilo')}>
        <Alternar ativo={e.negrito} aoMudar={(v) => mudar({ negrito: v })} rotulo={t('Negrito')} icone="negrito" />
        <Alternar ativo={e.italico} aoMudar={(v) => mudar({ italico: v })} rotulo={t('Itálico')} icone="italico" />
        <Alternar ativo={e.sublinhado} aoMudar={(v) => mudar({ sublinhado: v })} rotulo={t('Sublinhado')} icone="sublinhado" />
        <Alternar ativo={e.tachado} aoMudar={(v) => mudar({ tachado: v })} rotulo={t('Tachado')} icone="tachado" />
      </div>
      {comAlinhamento ? (
        <Escolhas
          rotulo={t('Alinhamento')}
          valor={e.alinhamento}
          aoMudar={(v) => mudar({ alinhamento: v })}
          colunas={4}
          empilhado
          atributo="data-alinhamento"
          opcoes={[
            ['esquerda', t('Esquerda'), 'alinharEsquerda'],
            ['centro', t('Centro'), 'alinharCentro'],
            ['direita', t('Direita'), 'alinharDireita'],
            ['justificado', t('Justificar'), 'justificar'],
          ]}
        />
      ) : null}
    </div>
  )
}

/* ─── Painéis das ferramentas ─────────────────────────────────────────── */

export function PainelSelecionar({ elementos, aoSelecionar, nomeDe, pagina }) {
  return (
    <Painel icone="ponteiro" titulo={t('Selecionar')} dica={t('Clique num item para mexer nele. Para copiar o texto do PDF, arraste o mouse por cima.')}>
      <Grupo titulo={t('Itens na página {n}', { n: pagina })}>
        {elementos.length ? (
          <ul className="flex flex-col gap-1" data-lista-itens="">
            {elementos.map((el) => (
              <li key={el.id}>
                <button type="button" onClick={() => aoSelecionar(el.id)} className="flex w-full items-center gap-2 rounded-lg border border-borda px-2.5 py-2 text-left text-xs font-semibold text-suave hover:border-borda-forte hover:text-tinta">
                  <Icone nome={nomeDe(el).icone} tamanho={14} />
                  <span className="truncate">{nomeDe(el).rotulo}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-fraca">{t('Nada posto nesta página ainda. Use Texto, Imagens, Formas ou Anotar.')}</p>
        )}
      </Grupo>
    </Painel>
  )
}

export function PainelTexto({ estilo, mudar, editavel }) {
  return (
    <Painel icone="tipo" titulo={t('Texto')} dica={t('Clique num texto do PDF para editar. Clique num espaço vazio para escrever um texto novo.')}>
      {!editavel ? <p className="rounded-lg bg-superficie-2 p-3 text-xs text-suave">{t('Esta página está girada: o texto original só pode ser editado com a página na posição em que veio. Textos novos funcionam normalmente.')}</p> : null}
      <Grupo titulo={t('Como fica o texto novo')}>
        <EstiloTexto e={estilo} mudar={mudar} />
      </Grupo>
      <p className="text-xs text-fraca">{t('Ao editar um texto do PDF, o texto antigo sai do arquivo (não fica escondido por baixo) e o novo entra no mesmo lugar, com a fonte de medidas iguais. Ctrl+Z desfaz.')}</p>
    </Painel>
  )
}

export function PainelImagem({ aoEscolher }) {
  return (
    <Painel icone="imagem" titulo={t('Imagens')} dica={t('Clique numa imagem do PDF para mover, trocar, recortar ou apagar. Clique num espaço vazio para pôr uma imagem nova.')} rodape={<Botao icone="imagemMais" onClick={aoEscolher}>{t('Pôr uma imagem')}</Botao>}>
      <p className="text-xs text-fraca">{t('As imagens do PDF ficam com o contorno tracejado. Mexer numa delas não recomprime a imagem: o arquivo final usa a mesma imagem que já estava lá.')}</p>
    </Painel>
  )
}

export function PainelFormas({ estilo, mudar }) {
  return (
    <Painel icone="formas" titulo={t('Formas')} dica={t('Arraste na página para desenhar. Clique numa forma para selecionar.')}>
      <Escolhas
        rotulo={t('Forma')}
        valor={estilo.forma}
        aoMudar={(v) => mudar({ forma: v })}
        colunas={4}
        empilhado
        atributo="data-forma"
        opcoes={[
          ['retangulo', t('Retângulo'), 'retangulo'],
          ['elipse', t('Círculo'), 'circulo'],
          ['linha', t('Linha'), 'linha'],
          ['seta', t('Seta'), 'setaReta'],
        ]}
      />
      <SeletorCor rotulo={t('Cor do contorno')} valor={estilo.cor} aoMudar={(v) => mudar({ cor: v })} />
      <Deslizante rotulo={t('Espessura')} valor={estilo.espessura} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={16} passo={0.5} formatar={(v) => `${v} pt`} />
      <Caixa rotulo={t('Tracejado')} marcado={Boolean(estilo.tracejado)} aoMudar={(v) => mudar({ tracejado: v })} />
      <Bloqueavel ativo={estilo.forma === 'retangulo' || estilo.forma === 'elipse'}>
        <Caixa rotulo={t('Preencher')} marcado={Boolean(estilo.preenchimento)} aoMudar={(v) => mudar({ preenchimento: v ? '#fde68a' : null })} />
        <Bloqueavel ativo={Boolean(estilo.preenchimento)}>
          <SeletorCor rotulo={t('Cor de dentro')} valor={estilo.preenchimento ?? '#fde68a'} aoMudar={(v) => mudar({ preenchimento: v })} />
        </Bloqueavel>
      </Bloqueavel>
      <p className="text-xs text-fraca">{t('Segure Shift para um quadrado ou círculo perfeito.')}</p>
    </Painel>
  )
}

const MODOS_ANOTAR = [
  ['destaque', m('Marca-texto'), 'marcaTexto'],
  ['sublinhado', m('Sublinhar'), 'sublinhado'],
  ['tachado', m('Tachar'), 'tachado'],
  ['caneta', m('Caneta'), 'caneta'],
  ['marca', m('Pincel marca'), 'pincel'],
  ['comentario', m('Comentário'), 'balao'],
  ['nota', m('Nota'), 'texto'],
]
const DICAS_ANOTAR = {
  destaque: m('Arraste por cima do texto, como quem seleciona.'),
  sublinhado: m('Arraste por cima do texto para sublinhar.'),
  tachado: m('Arraste por cima do texto para riscar.'),
  caneta: m('Desenhe à mão livre.'),
  marca: m('Marca-texto à mão livre, por cima de qualquer coisa.'),
  comentario: m('Clique onde quer o comentário: ele vira um comentário de verdade do PDF (o leitor mostra o ícone e o texto).'),
  nota: m('Clique para pôr uma nota adesiva visível.'),
}
export function PainelAnotar({ estilo, mudar }) {
  const modo = estilo.modo
  return (
    <Painel icone="marcaTexto" titulo={t('Anotar')} dica={t(DICAS_ANOTAR[modo])}>
      <Escolhas rotulo={t('Anotação')} valor={modo} aoMudar={(v) => mudar({ modo: v })} colunas={2} atributo="data-modo-anotar" opcoes={MODOS_ANOTAR.map(([v, r, icone]) => [v, t(r), icone])} />
      {['destaque', 'sublinhado', 'tachado', 'marca'].includes(modo) ? <SeletorCor rotulo={t('Cor')} valor={estilo.corMarca} aoMudar={(v) => mudar({ corMarca: v })} /> : null}
      {modo === 'caneta' ? (
        <>
          <SeletorCor rotulo={t('Cor')} valor={estilo.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo={t('Espessura')} valor={estilo.espessura} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={12} passo={0.5} formatar={(v) => `${v} pt`} />
        </>
      ) : null}
      {modo === 'marca' ? <Deslizante rotulo={t('Largura do pincel')} valor={estilo.larguraMarca} aoMudar={(v) => mudar({ larguraMarca: v })} min={4} max={30} formatar={(v) => `${v} pt`} /> : null}
      {modo === 'comentario' ? <Entrada rotulo={t('Seu nome (opcional)')} valor={estilo.autor} aoMudar={(v) => mudar({ autor: v })} dica={t('Aparece como autor do comentário nos leitores de PDF.')} /> : null}
    </Painel>
  )
}

export function PainelCarimbo({ estilo, mudar }) {
  return (
    <Painel icone="carimbo" titulo={t('Carimbos')} dica={t('Escolha o carimbo e clique na página onde quer pôr.')}>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t('Carimbo')}>
        {CARIMBOS.map((c) => (
          <button
            key={c.texto}
            type="button"
            role="radio"
            aria-checked={estilo.texto === t(c.texto)}
            onClick={() => mudar({ texto: t(c.texto), cor: c.cor })}
            className={`h-10 rounded-lg border-2 text-xs font-extrabold tracking-wide transition-colors ${estilo.texto === t(c.texto) ? 'bg-superficie-2 ring-2 ring-acento' : 'hover:bg-superficie-2'}`}
            style={{ color: c.cor, borderColor: c.cor }}
            data-carimbo={c.texto}
          >
            {t(c.texto)}
          </button>
        ))}
      </div>
      <Entrada rotulo={t('Texto do carimbo')} valor={estilo.texto} aoMudar={(v) => mudar({ texto: v.toUpperCase() })} />
      <SeletorCor rotulo={t('Cor')} valor={estilo.cor} aoMudar={(v) => mudar({ cor: v })} />
      <Caixa rotulo={t('Com a data de hoje embaixo')} marcado={Boolean(estilo.data)} aoMudar={(v) => mudar({ data: v })} />
    </Painel>
  )
}

export function PainelAssinatura({ assinatura, aoCriar }) {
  return (
    <Painel icone="assinatura" titulo={t('Assinar')} dica={assinatura ? t('Clique na página onde quer a assinatura.') : t('Crie a sua assinatura: desenhe, digite ou envie uma imagem.')} rodape={<Botao icone="assinatura" variante={assinatura ? 'secundario' : 'primario'} onClick={aoCriar}>{assinatura ? t('Trocar a assinatura') : t('Criar assinatura')}</Botao>}>
      {assinatura ? (
        <div className="grid place-items-center rounded-lg border border-borda bg-white p-3">
          <img src={assinatura.url} alt={t('Sua assinatura')} className="max-h-24 max-w-full object-contain" />
        </div>
      ) : null}
      <p className="text-xs text-fraca">{t('É uma assinatura visual (a imagem da sua assinatura no documento). A assinatura fica salva só neste navegador.')}</p>
    </Painel>
  )
}

/* ─── Páginas ─────────────────────────────────────────────────────────── */

const TOPICOS_PAGINAS = [
  { id: 'organizar', rotulo: m('Organizar'), icone: 'camadas' },
  { id: 'margens', rotulo: m('Cabeçalho e rodapé'), icone: 'numeros' },
  { id: 'marca', rotulo: m('Marca d’água'), icone: 'carimbo' },
]
export function PainelPaginas({ nSel, total, acoes, margens, marca, mudar }) {
  const [topico, setTopico] = useTopico('paginas', TOPICOS_PAGINAS)
  const mudarMargens = (d) => mudar({ margens: { ...margens, ...d } })
  const w = (d) => mudar({ marca: { ...marca, ...d } })
  return (
    <Painel icone="camadas" titulo={t('Páginas')} dica={`${tn(total, '1 página', '{n} páginas')}${nSel ? ` · ${tn(nSel, '1 selecionada', '{n} selecionadas')}` : ''}`} topicos={{ itens: traduzirTopicos(TOPICOS_PAGINAS), valor: topico, aoMudar: setTopico, chave: 'paginas' }}>
      {topico === 'organizar' ? (
        <>
          <p className="text-xs text-fraca">{t('Na coluna de miniaturas: arraste para reordenar; Ctrl+clique seleciona várias.')}</p>
          <Grupo titulo={nSel ? t('Com as selecionadas') : t('Selecione páginas nas miniaturas')}>
            <Bloqueavel ativo={nSel > 0} className="grid grid-cols-2 gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="girarAnti" onClick={() => acoes.girar(-90)}>{t('90° esquerda')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="girar" onClick={() => acoes.girar(90)}>{t('90° direita')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="duplicar" onClick={acoes.duplicar}>{t('Duplicar')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="extrair" onClick={acoes.extrair}>{t('Extrair')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="substituir" onClick={acoes.substituir}>{t('Substituir')}</Botao>
              <Botao variante="perigo" tamanho="p" icone="apagar" onClick={acoes.excluir}>{t('Excluir')}</Botao>
            </Bloqueavel>
          </Grupo>
          <Grupo titulo={t('Inserir')}>
            <div className="grid grid-cols-1 gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="arquivoMais" onClick={acoes.inserirPdf}>{nSel ? t('Páginas de outro PDF depois da seleção') : t('Páginas de outro PDF no fim')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="mais" onClick={acoes.branca}>{t('Página em branco')}</Botao>
            </div>
          </Grupo>
        </>
      ) : null}
      {topico === 'margens' ? (
        <>
          <Caixa rotulo={t('Cabeçalho e rodapé em todas as páginas')} marcado={margens.ativo} aoMudar={(v) => mudarMargens({ ativo: v })} />
          <Bloqueavel ativo={margens.ativo}>
            <div className="flex flex-wrap gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="numeros" onClick={() => mudarMargens({ ativo: true, itens: { ...margens.itens, 'base-centro': '{n} / {total}' } })} data-numerar="">{t('Numerar no pé')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="numeros" onClick={() => mudarMargens({ ativo: true, itens: { ...margens.itens, 'base-direita': t('Página {n} de {total}') } })}>{t('“Página 1 de N”')}</Botao>
            </div>
            {POSICOES.map((pos) => (
              <Entrada key={pos} rotulo={t(ROTULO_POS[pos])} valor={margens.itens?.[pos] ?? ''} aoMudar={(v) => mudarMargens({ itens: { ...MARGENS_VAZIAS, ...margens.itens, [pos]: v } })} placeholder={t('(vazio)')} />
            ))}
            <p className="text-xs text-fraca">{t('{n} = número da página · {total} = quantas páginas · {data} = data de hoje · {titulo} = título do documento')}</p>
            <div className="grid grid-cols-2 gap-3">
              <Entrada rotulo={t('Começar em')} type="number" min="0" valor={String(margens.inicio ?? 1)} aoMudar={(v) => mudarMargens({ inicio: Math.max(0, Number(v) || 0) })} />
              <Deslizante rotulo={t('Tamanho')} valor={margens.tamanho} aoMudar={(v) => mudarMargens({ tamanho: v })} min={6} max={24} passo={0.5} formatar={(v) => `${v} pt`} />
            </div>
            <Deslizante rotulo={t('Distância da borda')} valor={margens.distancia ?? 28} aoMudar={(v) => mudarMargens({ distancia: v })} min={8} max={90} formatar={(v) => `${v} pt`} />
            <SeletorFonte valor={margens.fonte ?? 'arimo'} aoMudar={(v) => mudarMargens({ fonte: v })} />
            <SeletorCor rotulo={t('Cor')} valor={margens.cor} aoMudar={(v) => mudarMargens({ cor: v })} />
          </Bloqueavel>
        </>
      ) : null}
      {topico === 'marca' ? (
        <>
          <Caixa rotulo={t('Escrever em todas as páginas')} marcado={marca.ativo} aoMudar={(v) => w({ ativo: v })} />
          <Bloqueavel ativo={marca.ativo}>
            <Entrada rotulo={t('Texto')} valor={marca.texto} aoMudar={(v) => w({ texto: v })} />
            <Deslizante rotulo={t('Transparência')} valor={marca.opacidade} aoMudar={(v) => w({ opacidade: v })} min={5} max={80} formatar={(v) => `${v}%`} />
            <Deslizante rotulo={t('Tamanho')} valor={marca.tamanho} aoMudar={(v) => w({ tamanho: v })} min={16} max={160} formatar={(v) => `${v} pt`} />
            <Deslizante rotulo={t('Inclinação')} valor={marca.angulo} aoMudar={(v) => w({ angulo: v })} min={-90} max={90} formatar={(v) => `${v}°`} />
            <SeletorFonte valor={marca.fonte ?? 'arimo'} aoMudar={(v) => w({ fonte: v })} />
            <SeletorCor rotulo={t('Cor')} valor={marca.cor} aoMudar={(v) => w({ cor: v })} />
          </Bloqueavel>
        </>
      ) : null}
    </Painel>
  )
}

export function PainelFormulario({ campos, preenchidos, aoLimpar }) {
  return (
    <Painel icone="formulario" titulo={t('Campos do formulário')} dica={campos == null ? t('Procurando campos…') : campos ? t('Os campos aparecem em azul na página: clique e preencha.') : t('Este PDF não tem campos de formulário.')} rodape={preenchidos ? <Botao variante="secundario" icone="redefinir" onClick={aoLimpar}>{t('Voltar aos valores originais')}</Botao> : null}>
      {campos ? (
        <p className="text-sm text-texto">
          {tn(campos, '1 campo no documento', '{n} campos no documento')}{preenchidos ? ` · ${tn(preenchidos, '1 preenchido aqui', '{n} preenchidos aqui')}` : ''}.
        </p>
      ) : null}
      <p className="text-xs text-fraca">{t('Ao baixar, os valores ficam gravados nos campos (o leitor de PDF mostra o que você digitou).')}</p>
    </Painel>
  )
}

export function PainelOcr({ estado, idioma, setIdioma, paginaAtual, semTexto, reconhecidas, aoReconhecer, tarefa, mostrarIncertas, setMostrarIncertas, aoCopiar, aoBaixarTxt, aoApagar }) {
  const atual = reconhecidas[paginaAtual]
  return (
    <Painel
      icone="ocr"
      titulo={t('OCR — reconhecer texto')}
      dica={t('Para páginas digitalizadas ou fotos de documentos: o texto passa a dar para selecionar, copiar e buscar. O original não muda até você baixar.')}
      rodape={
        tarefa ? (
          <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
        ) : (
          <div className="flex flex-col gap-1.5">
            <Botao icone="ocr" onClick={() => aoReconhecer('atual')} data-ocr-atual="">
              {t('Reconhecer esta página')}
            </Botao>
            <Botao variante="secundario" icone="ocr" onClick={() => aoReconhecer('sem-texto')} disabled={!semTexto.length}>
              {semTexto.length ? t('Todas as sem texto ({n})', { n: semTexto.length }) : t('Nenhuma página sem texto')}
            </Botao>
            <Botao variante="secundario" icone="ocr" onClick={() => aoReconhecer('selecionadas')}>
              {t('Só as selecionadas')}
            </Botao>
          </div>
        )
      }
    >
      <Seletor rotulo={t('Idioma do documento')} valor={idioma} aoMudar={setIdioma} opcoes={IDIOMAS_OCR.map((o) => ({ ...o, rotulo: t(o.rotulo) }))} dica={t('O modelo de cada idioma é baixado na primeira vez e fica guardado no navegador.')} />
      {estado ? <p className="text-xs text-fraca">{estado}</p> : null}
      <Grupo titulo={t('Página {n}', { n: paginaAtual + 1 })}>
        {atual ? (
          <div className="flex flex-col gap-3" data-ocr-resultado="">
            <p className={`rounded-lg p-3 text-xs ${atual.confianca < 70 ? 'bg-[#f59e0b]/15 text-tinta' : 'bg-superficie-2 text-suave'}`}>
              {tn(atual.palavras.length, '1 palavra reconhecida', '{n} palavras reconhecidas')} · {t('confiança média {c}%', { c: atual.confianca })}{atual.confianca < 70 ? `. ${t('Confiança baixa: o texto pode ter erros — confira antes de usar.')}` : '.'}
            </p>
            <Caixa rotulo={t('Marcar as palavras incertas')} dica={t('Em laranja na página (confiança abaixo de 60%).')} marcado={mostrarIncertas} aoMudar={setMostrarIncertas} />
            <div className="flex flex-wrap gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="copiar" onClick={aoCopiar}>{t('Copiar o texto')}</Botao>
              <Botao variante="secundario" tamanho="p" icone="baixar" onClick={aoBaixarTxt}>{t('Baixar .txt')}</Botao>
              <AcaoRapida icone="apagar" rotulo={t('Esquecer o reconhecimento desta página')} perigo onClick={aoApagar} />
            </div>
          </div>
        ) : (
          <p className="text-xs text-fraca">{semTexto.includes(paginaAtual) ? t('Esta página não tem texto (é uma imagem): o OCR serve para ela.') : t('Esta página já tem texto selecionável. O OCR só é preciso em páginas digitalizadas.')}</p>
        )}
      </Grupo>
      <p className="text-xs text-fraca">{t('Ao baixar, o texto reconhecido vai por trás das páginas (PDF pesquisável), sem mudar a aparência. Dá para desligar isso na janela do Baixar.')}</p>
    </Painel>
  )
}

export function PainelDocumento({ meta, mudar }) {
  const d = (x) => mudar({ meta: { ...meta, ...x } })
  return (
    <Painel icone="info" titulo={t('Dados do documento')} dica={t('Aparecem nas propriedades do arquivo e ajudam a achar o PDF numa busca. Em branco, o campo sai vazio.')}>
      <Entrada rotulo={t('Título')} valor={meta.titulo} aoMudar={(v) => d({ titulo: v })} placeholder={t('(vazio)')} />
      <Entrada rotulo={t('Autor')} valor={meta.autor} aoMudar={(v) => d({ autor: v })} placeholder={t('(vazio)')} />
      <Entrada rotulo={t('Assunto')} valor={meta.assunto} aoMudar={(v) => d({ assunto: v })} placeholder={t('(vazio)')} />
      <Entrada rotulo={t('Palavras-chave')} valor={meta.palavras} aoMudar={(v) => d({ palavras: v })} placeholder={t('separadas por vírgula')} />
    </Painel>
  )
}

/* ─── Painel do item selecionado ──────────────────────────────────────── */

const TOPICOS_TEXTO = [
  { id: 'texto', rotulo: m('Texto'), icone: 'tipo' },
  { id: 'caixa', rotulo: m('Caixa'), icone: 'retangulo' },
]
const TOPICOS_IMAGEM = [
  { id: 'imagem', rotulo: m('Imagem'), icone: 'imagem' },
  { id: 'recorte', rotulo: m('Recortar'), icone: 'recortar' },
]

/** Giro, opacidade e camada (comum a quase todos). */
function Aparencia({ el, mudar, semGiro = false }) {
  return (
    <>
      {semGiro ? null : <Deslizante rotulo={t('Girar')} valor={Math.round(el.rot ?? 0)} aoMudar={(v) => mudar({ rot: v })} min={0} max={359} formatar={(v) => `${v}°`} padrao={0} />}
      <Deslizante rotulo={t('Opacidade')} valor={el.opacidade ?? 100} aoMudar={(v) => mudar({ opacidade: v })} min={5} max={100} formatar={(v) => `${v}%`} padrao={100} />
    </>
  )
}

export function PainelItem({ el, mudar, acoes, voltar, info, trecho = null }) {
  const tituloDe = { texto: el.origem ? t('Texto do PDF') : t('Texto'), imagem: el.origem ? t('Imagem do PDF') : t('Imagem'), retangulo: t('Retângulo'), elipse: t('Círculo'), linha: t('Linha'), seta: t('Seta'), caneta: t('Desenho'), marcacao: t('Marcação'), comentario: t('Comentário'), carimbo: t('Carimbo') }
  const [topTexto, setTopTexto] = useTopico('item-texto', TOPICOS_TEXTO)
  const [topImagem, setTopImagem] = useTopico('item-imagem', TOPICOS_IMAGEM)
  const topicos = el.tipo === 'texto' ? { itens: traduzirTopicos(TOPICOS_TEXTO), valor: topTexto, aoMudar: setTopTexto, chave: 'item-texto' } : el.tipo === 'imagem' ? { itens: traduzirTopicos(TOPICOS_IMAGEM), valor: topImagem, aoMudar: setTopImagem, chave: 'item-imagem' } : null
  const camadas = (
    <>
      <AcaoRapida icone="frente" rotulo={t('Trazer para a frente')} onClick={acoes.frente} />
      <AcaoRapida icone="tras" rotulo={t('Mandar para trás')} onClick={acoes.tras} />
      <AcaoRapida icone="duplicar" rotulo={t('Duplicar (Ctrl+D)')} onClick={acoes.duplicar} />
      <AcaoRapida icone="apagar" rotulo={t('Excluir (Delete)')} perigo onClick={acoes.excluir} />
    </>
  )
  const corte = { e: 0, d: 0, t: 0, b: 0, ...(el.corte ?? {}) }
  return (
    <Painel icone={el.tipo === 'texto' ? 'tipo' : el.tipo === 'imagem' ? 'imagem' : el.tipo === 'comentario' ? 'balao' : el.tipo === 'carimbo' ? 'carimbo' : 'formas'} titulo={tituloDe[el.tipo] ?? t('Item')} acoes={camadas} voltar={voltar} topicos={topicos} data-painel-item={el.tipo}>
      {info ? <p className="rounded-lg bg-superficie-2 p-3 text-xs text-suave" data-info-origem="">{info}</p> : null}
      {el.tipo === 'texto' && topTexto === 'texto' ? (
        <>
          <AreaTexto rotulo={t('Texto')} valor={el.texto} aoMudar={(v) => mudar({ texto: v })} rows={4} className="[&_textarea]:min-h-24 [&_textarea]:font-sans" />
          <p className={`rounded-lg p-3 text-xs ${trecho ? 'bg-acento/10 font-semibold text-tinta' : 'bg-superficie-2 text-suave'}`} data-alcance-estilo={trecho ? 'trecho' : 'tudo'}>
            {trecho ? t('Fonte, tamanho, cor e estilo valem só para o trecho selecionado.') : t('Para mudar só uma parte, entre no texto (clique duas vezes nele) e selecione o trecho. Sem seleção, vale para o texto todo.')}
          </p>
          <EstiloTexto e={trecho ? { ...el, ...trecho } : el} mudar={mudar} />
          <Deslizante rotulo={t('Entre as linhas')} valor={el.entrelinha ?? 1.2} aoMudar={(v) => mudar({ entrelinha: v })} min={0.8} max={3} passo={0.05} formatar={(v) => `${v.toFixed(2)}×`} padrao={1.2} />
          <Deslizante rotulo={t('Entre as letras')} valor={el.espacamento ?? 0} aoMudar={(v) => mudar({ espacamento: v })} min={-2} max={10} passo={0.1} formatar={(v) => `${v.toFixed(1)} pt`} padrao={0} />
        </>
      ) : null}
      {el.tipo === 'texto' && topTexto === 'caixa' ? (
        <>
          <Caixa rotulo={t('Largura acompanha o texto (uma linha só)')} marcado={Boolean(el.autoLargura)} aoMudar={(v) => mudar({ autoLargura: v })} />
          <Caixa rotulo={t('Fundo')} marcado={Boolean(el.fundo)} aoMudar={(v) => mudar({ fundo: v ? '#fff3a3' : null, margem: v ? Math.max(el.margem ?? 0, 4) : el.margem })} />
          <Bloqueavel ativo={Boolean(el.fundo)}>
            <SeletorCor rotulo={t('Cor do fundo')} valor={el.fundo ?? '#fff3a3'} aoMudar={(v) => mudar({ fundo: v })} />
          </Bloqueavel>
          <Caixa rotulo={t('Borda')} marcado={Boolean(el.borda)} aoMudar={(v) => mudar({ borda: v ? '#26262b' : null, margem: v ? Math.max(el.margem ?? 0, 4) : el.margem })} />
          <Bloqueavel ativo={Boolean(el.borda)}>
            <SeletorCor rotulo={t('Cor da borda')} valor={el.borda ?? '#26262b'} aoMudar={(v) => mudar({ borda: v })} />
            <Deslizante rotulo={t('Espessura da borda')} valor={el.larguraBorda ?? 1} aoMudar={(v) => mudar({ larguraBorda: v })} min={0.5} max={8} passo={0.5} formatar={(v) => `${v} pt`} />
          </Bloqueavel>
          <Deslizante rotulo={t('Margem interna')} valor={el.margem ?? 0} aoMudar={(v) => mudar({ margem: v })} min={0} max={30} passo={0.5} formatar={(v) => `${v} pt`} />
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.tipo === 'imagem' && topImagem === 'imagem' ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Botao variante="secundario" tamanho="p" icone="substituir" onClick={acoes.trocarImagem}>{t('Trocar a imagem')}</Botao>
            <Botao variante="secundario" tamanho="p" icone="espelhar" onClick={() => mudar({ espelhoH: !el.espelhoH })} aria-pressed={Boolean(el.espelhoH)}>{t('Espelhar ↔')}</Botao>
            <Botao variante="secundario" tamanho="p" icone="espelharV" onClick={() => mudar({ espelhoV: !el.espelhoV })} aria-pressed={Boolean(el.espelhoV)}>{t('Espelhar ↕')}</Botao>
            <Botao variante="secundario" tamanho="p" icone="girar" onClick={() => mudar({ rot: ((el.rot ?? 0) + 90) % 360 })}>{t('Girar 90°')}</Botao>
          </div>
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.tipo === 'imagem' && topImagem === 'recorte' ? (
        <>
          <p className="text-xs text-fraca">{t('Corta as bordas da imagem (a caixa diminui junto). Dá para voltar quando quiser.')}</p>
          {[
            ['e', t('Esquerda')],
            ['d', t('Direita')],
            ['t', t('Em cima')],
            ['b', t('Embaixo')],
          ].map(([k, rot]) => (
            <Deslizante key={k} rotulo={rot} valor={Math.round(corte[k] * 100)} aoMudar={(v) => acoes.recortar(k, v / 100)} min={0} max={90} formatar={(v) => `${v}%`} padrao={0} />
          ))}
        </>
      ) : null}
      {el.tipo === 'retangulo' || el.tipo === 'elipse' ? (
        <>
          <SeletorCor rotulo={t('Cor do contorno')} valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo={t('Espessura')} valor={el.espessura ?? 2} aoMudar={(v) => mudar({ espessura: v })} min={0} max={16} passo={0.5} formatar={(v) => `${v} pt`} />
          <Caixa rotulo={t('Tracejado')} marcado={Boolean(el.tracejado)} aoMudar={(v) => mudar({ tracejado: v })} />
          <Caixa rotulo={t('Preencher')} marcado={Boolean(el.preenchimento)} aoMudar={(v) => mudar({ preenchimento: v ? '#fde68a' : null })} />
          <Bloqueavel ativo={Boolean(el.preenchimento)}>
            <SeletorCor rotulo={t('Cor de dentro')} valor={el.preenchimento ?? '#fde68a'} aoMudar={(v) => mudar({ preenchimento: v })} />
          </Bloqueavel>
          {el.tipo === 'retangulo' ? <Deslizante rotulo={t('Cantos arredondados')} valor={el.raio ?? 0} aoMudar={(v) => mudar({ raio: v })} min={0} max={60} formatar={(v) => `${v} pt`} padrao={0} /> : null}
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.tipo === 'linha' || el.tipo === 'seta' ? (
        <>
          <SeletorCor rotulo={t('Cor')} valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo={t('Espessura')} valor={el.espessura ?? 2} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={16} passo={0.5} formatar={(v) => `${v} pt`} />
          <Caixa rotulo={t('Tracejado')} marcado={Boolean(el.tracejado)} aoMudar={(v) => mudar({ tracejado: v })} />
          {el.tipo === 'seta' ? <Caixa rotulo={t('Ponta dos dois lados')} marcado={Boolean(el.duasPontas)} aoMudar={(v) => mudar({ duasPontas: v })} /> : null}
          <Aparencia el={el} mudar={mudar} semGiro />
        </>
      ) : null}
      {el.tipo === 'caneta' ? (
        <>
          <SeletorCor rotulo={t('Cor')} valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo={t('Espessura')} valor={el.espessura ?? 2} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={30} passo={0.5} formatar={(v) => `${v} pt`} />
          <Aparencia el={el} mudar={mudar} semGiro />
        </>
      ) : null}
      {el.tipo === 'marcacao' ? (
        <>
          <Escolhas
            rotulo={t('Tipo')}
            valor={el.estilo ?? 'destaque'}
            aoMudar={(v) => mudar({ estilo: v })}
            colunas={3}
            opcoes={[
              ['destaque', t('Marca-texto'), 'marcaTexto'],
              ['sublinhado', t('Sublinhar'), 'sublinhado'],
              ['tachado', t('Tachar'), 'tachado'],
            ]}
          />
          <SeletorCor rotulo={t('Cor')} valor={el.cor ?? '#ffe600'} aoMudar={(v) => mudar({ cor: v })} />
        </>
      ) : null}
      {el.tipo === 'comentario' ? (
        <>
          <AreaTexto rotulo={t('Comentário')} valor={el.texto} aoMudar={(v) => mudar({ texto: v })} rows={5} className="[&_textarea]:min-h-28 [&_textarea]:font-sans" />
          <Entrada rotulo={t('Autor')} valor={el.autor ?? ''} aoMudar={(v) => mudar({ autor: v })} placeholder={t('(opcional)')} />
          <SeletorCor rotulo={t('Cor do ícone')} valor={el.cor ?? '#f5c400'} aoMudar={(v) => mudar({ cor: v })} />
        </>
      ) : null}
      {el.tipo === 'carimbo' ? (
        <>
          <AreaTexto rotulo={t('Texto')} valor={el.texto} aoMudar={(v) => mudar({ texto: v })} rows={2} className="[&_textarea]:font-sans" />
          <SeletorCor rotulo={t('Cor')} valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo={t('Espessura da borda')} valor={el.espessura ?? 3} aoMudar={(v) => mudar({ espessura: v })} min={1} max={8} passo={0.5} formatar={(v) => `${v} pt`} />
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.origem ? (
        <Botao variante="secundario" tamanho="p" icone="redefinir" onClick={acoes.restaurar} data-restaurar-original="">
          {t('Voltar ao original do PDF')}
        </Botao>
      ) : null}
    </Painel>
  )
}
