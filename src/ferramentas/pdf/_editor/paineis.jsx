import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { AreaTexto, Botao, Caixa, Deslizante, Entrada, Progresso, Seletor } from '../../../componentes/ui'
import { FONTES } from '../../../motores/pdf/fontes'
import { IDIOMAS_OCR } from '../../../motores/ocr'
import { AcaoRapida, Painel, useTopico } from '../../imagem/_editor/painel'
import { Bloqueavel, Escolhas, Grupo } from '../../imagem/_editor/paineis'
import { CARIMBOS, MARGENS_VAZIAS } from './modelo'

/*
 * Painéis da direita do editor de PDF, no molde do editor de imagem:
 * cabeçalho, tópicos (um aberto por vez), conteúdo e a ação principal no
 * rodapé. Com um item selecionado, o painel é o do item.
 */

const POSICOES = ['topo-esquerda', 'topo-centro', 'topo-direita', 'base-esquerda', 'base-centro', 'base-direita']
const ROTULO_POS = { 'topo-esquerda': 'Topo à esquerda', 'topo-centro': 'Topo no centro', 'topo-direita': 'Topo à direita', 'base-esquerda': 'Pé à esquerda', 'base-centro': 'Pé no centro', 'base-direita': 'Pé à direita' }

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
      rotulo="Fonte"
      valor={valor}
      aoMudar={aoMudar}
      opcoes={FONTES.map((f) => ({ valor: f.id, rotulo: `${f.rotulo} (medidas da ${f.igual})` }))}
      dica="Fontes livres com as mesmas medidas das mais usadas: o texto ocupa o mesmo espaço que ocuparia na original."
    />
  )
}

/** Fonte, tamanho, cor, estilo e alinhamento (texto novo ou selecionado). */
export function EstiloTexto({ e, mudar, comAlinhamento = true }) {
  return (
    <div className="flex flex-col gap-4">
      <SeletorFonte valor={e.fonte} aoMudar={(v) => mudar({ fonte: v })} />
      <Deslizante rotulo="Tamanho" valor={e.tamanho} aoMudar={(v) => mudar({ tamanho: v })} min={4} max={120} passo={0.5} formatar={(v) => `${v} pt`} />
      <SeletorCor rotulo="Cor" valor={e.cor} aoMudar={(v) => mudar({ cor: v })} />
      <div className="flex gap-1.5" role="group" aria-label="Estilo">
        <Alternar ativo={e.negrito} aoMudar={(v) => mudar({ negrito: v })} rotulo="Negrito" icone="negrito" />
        <Alternar ativo={e.italico} aoMudar={(v) => mudar({ italico: v })} rotulo="Itálico" icone="italico" />
        <Alternar ativo={e.sublinhado} aoMudar={(v) => mudar({ sublinhado: v })} rotulo="Sublinhado" icone="sublinhado" />
        <Alternar ativo={e.tachado} aoMudar={(v) => mudar({ tachado: v })} rotulo="Tachado" icone="tachado" />
      </div>
      {comAlinhamento ? (
        <Escolhas
          rotulo="Alinhamento"
          valor={e.alinhamento}
          aoMudar={(v) => mudar({ alinhamento: v })}
          colunas={4}
          empilhado
          atributo="data-alinhamento"
          opcoes={[
            ['esquerda', 'Esquerda', 'alinharEsquerda'],
            ['centro', 'Centro', 'alinharCentro'],
            ['direita', 'Direita', 'alinharDireita'],
            ['justificado', 'Justificar', 'justificar'],
          ]}
        />
      ) : null}
    </div>
  )
}

/* ─── Painéis das ferramentas ─────────────────────────────────────────── */

export function PainelSelecionar({ elementos, aoSelecionar, nomeDe, pagina }) {
  return (
    <Painel icone="ponteiro" titulo="Selecionar" dica="Clique num item para mexer nele. Para copiar o texto do PDF, arraste o mouse por cima.">
      <Grupo titulo={`Itens na página ${pagina}`}>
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
          <p className="text-xs text-fraca">Nada posto nesta página ainda. Use Texto, Imagens, Formas ou Anotar.</p>
        )}
      </Grupo>
    </Painel>
  )
}

export function PainelTexto({ estilo, mudar, editavel }) {
  return (
    <Painel icone="tipo" titulo="Texto" dica="Clique num texto do PDF para editar. Clique num espaço vazio para escrever um texto novo.">
      {!editavel ? <p className="rounded-lg bg-superficie-2 p-3 text-xs text-suave">Esta página está girada: o texto original só pode ser editado com a página na posição em que veio. Textos novos funcionam normalmente.</p> : null}
      <Grupo titulo="Como fica o texto novo">
        <EstiloTexto e={estilo} mudar={mudar} />
      </Grupo>
      <p className="text-xs text-fraca">Ao editar um texto do PDF, o texto antigo sai do arquivo (não fica escondido por baixo) e o novo entra no mesmo lugar, com a fonte de medidas iguais. Ctrl+Z desfaz.</p>
    </Painel>
  )
}

export function PainelImagem({ aoEscolher }) {
  return (
    <Painel icone="imagem" titulo="Imagens" dica="Clique numa imagem do PDF para mover, trocar, recortar ou apagar. Clique num espaço vazio para pôr uma imagem nova." rodape={<Botao icone="imagemMais" onClick={aoEscolher}>Pôr uma imagem</Botao>}>
      <p className="text-xs text-fraca">As imagens do PDF ficam com o contorno tracejado. Mexer numa delas não recomprime a imagem: o arquivo final usa a mesma imagem que já estava lá.</p>
    </Painel>
  )
}

export function PainelFormas({ estilo, mudar }) {
  return (
    <Painel icone="formas" titulo="Formas" dica="Arraste na página para desenhar. Clique numa forma para selecionar.">
      <Escolhas
        rotulo="Forma"
        valor={estilo.forma}
        aoMudar={(v) => mudar({ forma: v })}
        colunas={4}
        empilhado
        atributo="data-forma"
        opcoes={[
          ['retangulo', 'Retângulo', 'retangulo'],
          ['elipse', 'Círculo', 'circulo'],
          ['linha', 'Linha', 'linha'],
          ['seta', 'Seta', 'setaReta'],
        ]}
      />
      <SeletorCor rotulo="Cor do contorno" valor={estilo.cor} aoMudar={(v) => mudar({ cor: v })} />
      <Deslizante rotulo="Espessura" valor={estilo.espessura} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={16} passo={0.5} formatar={(v) => `${v} pt`} />
      <Caixa rotulo="Tracejado" marcado={Boolean(estilo.tracejado)} aoMudar={(v) => mudar({ tracejado: v })} />
      <Bloqueavel ativo={estilo.forma === 'retangulo' || estilo.forma === 'elipse'}>
        <Caixa rotulo="Preencher" marcado={Boolean(estilo.preenchimento)} aoMudar={(v) => mudar({ preenchimento: v ? '#fde68a' : null })} />
        <Bloqueavel ativo={Boolean(estilo.preenchimento)}>
          <SeletorCor rotulo="Cor de dentro" valor={estilo.preenchimento ?? '#fde68a'} aoMudar={(v) => mudar({ preenchimento: v })} />
        </Bloqueavel>
      </Bloqueavel>
      <p className="text-xs text-fraca">Segure Shift para um quadrado ou círculo perfeito.</p>
    </Painel>
  )
}

const MODOS_ANOTAR = [
  ['destaque', 'Marca-texto', 'marcaTexto'],
  ['sublinhado', 'Sublinhar', 'sublinhado'],
  ['tachado', 'Tachar', 'tachado'],
  ['caneta', 'Caneta', 'caneta'],
  ['marca', 'Pincel marca', 'pincel'],
  ['comentario', 'Comentário', 'balao'],
  ['nota', 'Nota', 'texto'],
]
const DICAS_ANOTAR = {
  destaque: 'Arraste por cima do texto, como quem seleciona.',
  sublinhado: 'Arraste por cima do texto para sublinhar.',
  tachado: 'Arraste por cima do texto para riscar.',
  caneta: 'Desenhe à mão livre.',
  marca: 'Marca-texto à mão livre, por cima de qualquer coisa.',
  comentario: 'Clique onde quer o comentário: ele vira um comentário de verdade do PDF (o leitor mostra o ícone e o texto).',
  nota: 'Clique para pôr uma nota adesiva visível.',
}
export function PainelAnotar({ estilo, mudar }) {
  const modo = estilo.modo
  return (
    <Painel icone="marcaTexto" titulo="Anotar" dica={DICAS_ANOTAR[modo]}>
      <Escolhas rotulo="Anotação" valor={modo} aoMudar={(v) => mudar({ modo: v })} colunas={2} atributo="data-modo-anotar" opcoes={MODOS_ANOTAR} />
      {['destaque', 'sublinhado', 'tachado', 'marca'].includes(modo) ? <SeletorCor rotulo="Cor" valor={estilo.corMarca} aoMudar={(v) => mudar({ corMarca: v })} /> : null}
      {modo === 'caneta' ? (
        <>
          <SeletorCor rotulo="Cor" valor={estilo.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo="Espessura" valor={estilo.espessura} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={12} passo={0.5} formatar={(v) => `${v} pt`} />
        </>
      ) : null}
      {modo === 'marca' ? <Deslizante rotulo="Largura do pincel" valor={estilo.larguraMarca} aoMudar={(v) => mudar({ larguraMarca: v })} min={4} max={30} formatar={(v) => `${v} pt`} /> : null}
      {modo === 'comentario' ? <Entrada rotulo="Seu nome (opcional)" valor={estilo.autor} aoMudar={(v) => mudar({ autor: v })} dica="Aparece como autor do comentário nos leitores de PDF." /> : null}
    </Painel>
  )
}

export function PainelCarimbo({ estilo, mudar }) {
  return (
    <Painel icone="carimbo" titulo="Carimbos" dica="Escolha o carimbo e clique na página onde quer pôr.">
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Carimbo">
        {CARIMBOS.map((c) => (
          <button
            key={c.texto}
            type="button"
            role="radio"
            aria-checked={estilo.texto === c.texto}
            onClick={() => mudar({ texto: c.texto, cor: c.cor })}
            className={`h-10 rounded-lg border-2 text-xs font-extrabold tracking-wide transition-colors ${estilo.texto === c.texto ? 'bg-superficie-2 ring-2 ring-acento' : 'hover:bg-superficie-2'}`}
            style={{ color: c.cor, borderColor: c.cor }}
            data-carimbo={c.texto}
          >
            {c.texto}
          </button>
        ))}
      </div>
      <Entrada rotulo="Texto do carimbo" valor={estilo.texto} aoMudar={(v) => mudar({ texto: v.toUpperCase() })} />
      <SeletorCor rotulo="Cor" valor={estilo.cor} aoMudar={(v) => mudar({ cor: v })} />
      <Caixa rotulo="Com a data de hoje embaixo" marcado={Boolean(estilo.data)} aoMudar={(v) => mudar({ data: v })} />
    </Painel>
  )
}

export function PainelAssinatura({ assinatura, aoCriar }) {
  return (
    <Painel icone="assinatura" titulo="Assinar" dica={assinatura ? 'Clique na página onde quer a assinatura.' : 'Crie a sua assinatura: desenhe, digite ou envie uma imagem.'} rodape={<Botao icone="assinatura" variante={assinatura ? 'secundario' : 'primario'} onClick={aoCriar}>{assinatura ? 'Trocar a assinatura' : 'Criar assinatura'}</Botao>}>
      {assinatura ? (
        <div className="grid place-items-center rounded-lg border border-borda bg-white p-3">
          <img src={assinatura.url} alt="Sua assinatura" className="max-h-24 max-w-full object-contain" />
        </div>
      ) : null}
      <p className="text-xs text-fraca">É uma assinatura visual (a imagem da sua assinatura no documento). A assinatura fica salva só neste navegador.</p>
    </Painel>
  )
}

/* ─── Páginas ─────────────────────────────────────────────────────────── */

const TOPICOS_PAGINAS = [
  { id: 'organizar', rotulo: 'Organizar', icone: 'camadas' },
  { id: 'margens', rotulo: 'Cabeçalho e rodapé', icone: 'numeros' },
  { id: 'marca', rotulo: 'Marca d’água', icone: 'carimbo' },
]
export function PainelPaginas({ nSel, total, acoes, margens, marca, mudar }) {
  const [topico, setTopico] = useTopico('paginas', TOPICOS_PAGINAS)
  const m = (d) => mudar({ margens: { ...margens, ...d } })
  const w = (d) => mudar({ marca: { ...marca, ...d } })
  return (
    <Painel icone="camadas" titulo="Páginas" dica={`${total} ${total === 1 ? 'página' : 'páginas'}${nSel ? ` · ${nSel} ${nSel === 1 ? 'selecionada' : 'selecionadas'}` : ''}`} topicos={{ itens: TOPICOS_PAGINAS, valor: topico, aoMudar: setTopico, chave: 'paginas' }}>
      {topico === 'organizar' ? (
        <>
          <p className="text-xs text-fraca">Na coluna de miniaturas: arraste para reordenar; Ctrl+clique seleciona várias.</p>
          <Grupo titulo={nSel ? 'Com as selecionadas' : 'Selecione páginas nas miniaturas'}>
            <Bloqueavel ativo={nSel > 0} className="grid grid-cols-2 gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="girarAnti" onClick={() => acoes.girar(-90)}>90° esquerda</Botao>
              <Botao variante="secundario" tamanho="p" icone="girar" onClick={() => acoes.girar(90)}>90° direita</Botao>
              <Botao variante="secundario" tamanho="p" icone="duplicar" onClick={acoes.duplicar}>Duplicar</Botao>
              <Botao variante="secundario" tamanho="p" icone="extrair" onClick={acoes.extrair}>Extrair</Botao>
              <Botao variante="secundario" tamanho="p" icone="substituir" onClick={acoes.substituir}>Substituir</Botao>
              <Botao variante="perigo" tamanho="p" icone="apagar" onClick={acoes.excluir}>Excluir</Botao>
            </Bloqueavel>
          </Grupo>
          <Grupo titulo="Inserir">
            <div className="grid grid-cols-1 gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="arquivoMais" onClick={acoes.inserirPdf}>{nSel ? 'Páginas de outro PDF depois da seleção' : 'Páginas de outro PDF no fim'}</Botao>
              <Botao variante="secundario" tamanho="p" icone="mais" onClick={acoes.branca}>Página em branco</Botao>
            </div>
          </Grupo>
        </>
      ) : null}
      {topico === 'margens' ? (
        <>
          <Caixa rotulo="Cabeçalho e rodapé em todas as páginas" marcado={margens.ativo} aoMudar={(v) => m({ ativo: v })} />
          <Bloqueavel ativo={margens.ativo}>
            <div className="flex flex-wrap gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="numeros" onClick={() => m({ ativo: true, itens: { ...margens.itens, 'base-centro': '{n} / {total}' } })} data-numerar="">Numerar no pé</Botao>
              <Botao variante="secundario" tamanho="p" icone="numeros" onClick={() => m({ ativo: true, itens: { ...margens.itens, 'base-direita': 'Página {n} de {total}' } })}>“Página 1 de N”</Botao>
            </div>
            {POSICOES.map((pos) => (
              <Entrada key={pos} rotulo={ROTULO_POS[pos]} valor={margens.itens?.[pos] ?? ''} aoMudar={(v) => m({ itens: { ...MARGENS_VAZIAS, ...margens.itens, [pos]: v } })} placeholder="(vazio)" />
            ))}
            <p className="text-xs text-fraca">{'{n}'} = número da página · {'{total}'} = quantas páginas · {'{data}'} = data de hoje · {'{titulo}'} = título do documento</p>
            <div className="grid grid-cols-2 gap-3">
              <Entrada rotulo="Começar em" type="number" min="0" valor={String(margens.inicio ?? 1)} aoMudar={(v) => m({ inicio: Math.max(0, Number(v) || 0) })} />
              <Deslizante rotulo="Tamanho" valor={margens.tamanho} aoMudar={(v) => m({ tamanho: v })} min={6} max={24} passo={0.5} formatar={(v) => `${v} pt`} />
            </div>
            <Deslizante rotulo="Distância da borda" valor={margens.distancia ?? 28} aoMudar={(v) => m({ distancia: v })} min={8} max={90} formatar={(v) => `${v} pt`} />
            <SeletorFonte valor={margens.fonte ?? 'arimo'} aoMudar={(v) => m({ fonte: v })} />
            <SeletorCor rotulo="Cor" valor={margens.cor} aoMudar={(v) => m({ cor: v })} />
          </Bloqueavel>
        </>
      ) : null}
      {topico === 'marca' ? (
        <>
          <Caixa rotulo="Escrever em todas as páginas" marcado={marca.ativo} aoMudar={(v) => w({ ativo: v })} />
          <Bloqueavel ativo={marca.ativo}>
            <Entrada rotulo="Texto" valor={marca.texto} aoMudar={(v) => w({ texto: v })} />
            <Deslizante rotulo="Transparência" valor={marca.opacidade} aoMudar={(v) => w({ opacidade: v })} min={5} max={80} formatar={(v) => `${v}%`} />
            <Deslizante rotulo="Tamanho" valor={marca.tamanho} aoMudar={(v) => w({ tamanho: v })} min={16} max={160} formatar={(v) => `${v} pt`} />
            <Deslizante rotulo="Inclinação" valor={marca.angulo} aoMudar={(v) => w({ angulo: v })} min={-90} max={90} formatar={(v) => `${v}°`} />
            <SeletorFonte valor={marca.fonte ?? 'arimo'} aoMudar={(v) => w({ fonte: v })} />
            <SeletorCor rotulo="Cor" valor={marca.cor} aoMudar={(v) => w({ cor: v })} />
          </Bloqueavel>
        </>
      ) : null}
    </Painel>
  )
}

export function PainelFormulario({ campos, preenchidos, aoLimpar }) {
  return (
    <Painel icone="formulario" titulo="Campos do formulário" dica={campos == null ? 'Procurando campos…' : campos ? 'Os campos aparecem em azul na página: clique e preencha.' : 'Este PDF não tem campos de formulário.'} rodape={preenchidos ? <Botao variante="secundario" icone="redefinir" onClick={aoLimpar}>Voltar aos valores originais</Botao> : null}>
      {campos ? (
        <p className="text-sm text-texto">
          {campos} {campos === 1 ? 'campo' : 'campos'} no documento{preenchidos ? ` · ${preenchidos} preenchido${preenchidos === 1 ? '' : 's'} aqui` : ''}.
        </p>
      ) : null}
      <p className="text-xs text-fraca">Ao baixar, os valores ficam gravados nos campos (o leitor de PDF mostra o que você digitou).</p>
    </Painel>
  )
}

export function PainelOcr({ estado, idioma, setIdioma, paginaAtual, semTexto, reconhecidas, aoReconhecer, tarefa, mostrarIncertas, setMostrarIncertas, aoCopiar, aoBaixarTxt, aoApagar }) {
  const atual = reconhecidas[paginaAtual]
  return (
    <Painel
      icone="ocr"
      titulo="OCR — reconhecer texto"
      dica="Para páginas digitalizadas ou fotos de documentos: o texto passa a dar para selecionar, copiar e buscar. O original não muda até você baixar."
      rodape={
        tarefa ? (
          <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
        ) : (
          <div className="flex flex-col gap-1.5">
            <Botao icone="ocr" onClick={() => aoReconhecer('atual')} data-ocr-atual="">
              Reconhecer esta página
            </Botao>
            <Botao variante="secundario" icone="ocr" onClick={() => aoReconhecer('sem-texto')} disabled={!semTexto.length}>
              {semTexto.length ? `Todas as sem texto (${semTexto.length})` : 'Nenhuma página sem texto'}
            </Botao>
            <Botao variante="secundario" icone="ocr" onClick={() => aoReconhecer('selecionadas')}>
              Só as selecionadas
            </Botao>
          </div>
        )
      }
    >
      <Seletor rotulo="Idioma do documento" valor={idioma} aoMudar={setIdioma} opcoes={IDIOMAS_OCR} dica="O modelo de cada idioma é baixado na primeira vez e fica guardado no navegador." />
      {estado ? <p className="text-xs text-fraca">{estado}</p> : null}
      <Grupo titulo={`Página ${paginaAtual + 1}`}>
        {atual ? (
          <div className="flex flex-col gap-3" data-ocr-resultado="">
            <p className={`rounded-lg p-3 text-xs ${atual.confianca < 70 ? 'bg-[#f59e0b]/15 text-tinta' : 'bg-superficie-2 text-suave'}`}>
              {atual.palavras.length} palavras reconhecidas · confiança média {atual.confianca}%{atual.confianca < 70 ? '. Confiança baixa: o texto pode ter erros — confira antes de usar.' : '.'}
            </p>
            <Caixa rotulo="Marcar as palavras incertas" dica="Em laranja na página (confiança abaixo de 60%)." marcado={mostrarIncertas} aoMudar={setMostrarIncertas} />
            <div className="flex flex-wrap gap-1.5">
              <Botao variante="secundario" tamanho="p" icone="copiar" onClick={aoCopiar}>Copiar o texto</Botao>
              <Botao variante="secundario" tamanho="p" icone="baixar" onClick={aoBaixarTxt}>Baixar .txt</Botao>
              <AcaoRapida icone="apagar" rotulo="Esquecer o reconhecimento desta página" perigo onClick={aoApagar} />
            </div>
          </div>
        ) : (
          <p className="text-xs text-fraca">{semTexto.includes(paginaAtual) ? 'Esta página não tem texto (é uma imagem): o OCR serve para ela.' : 'Esta página já tem texto selecionável. O OCR só é preciso em páginas digitalizadas.'}</p>
        )}
      </Grupo>
      <p className="text-xs text-fraca">Ao baixar, o texto reconhecido vai por trás das páginas (PDF pesquisável), sem mudar a aparência. Dá para desligar isso na janela do Baixar.</p>
    </Painel>
  )
}

export function PainelDocumento({ meta, mudar }) {
  const d = (x) => mudar({ meta: { ...meta, ...x } })
  return (
    <Painel icone="info" titulo="Dados do documento" dica="Aparecem nas propriedades do arquivo e ajudam a achar o PDF numa busca. Em branco, o campo sai vazio.">
      <Entrada rotulo="Título" valor={meta.titulo} aoMudar={(v) => d({ titulo: v })} placeholder="(vazio)" />
      <Entrada rotulo="Autor" valor={meta.autor} aoMudar={(v) => d({ autor: v })} placeholder="(vazio)" />
      <Entrada rotulo="Assunto" valor={meta.assunto} aoMudar={(v) => d({ assunto: v })} placeholder="(vazio)" />
      <Entrada rotulo="Palavras-chave" valor={meta.palavras} aoMudar={(v) => d({ palavras: v })} placeholder="separadas por vírgula" />
    </Painel>
  )
}

/* ─── Painel do item selecionado ──────────────────────────────────────── */

const TOPICOS_TEXTO = [
  { id: 'texto', rotulo: 'Texto', icone: 'tipo' },
  { id: 'caixa', rotulo: 'Caixa', icone: 'retangulo' },
]
const TOPICOS_IMAGEM = [
  { id: 'imagem', rotulo: 'Imagem', icone: 'imagem' },
  { id: 'recorte', rotulo: 'Recortar', icone: 'recortar' },
]

/** Giro, opacidade e camada (comum a quase todos). */
function Aparencia({ el, mudar, semGiro = false }) {
  return (
    <>
      {semGiro ? null : <Deslizante rotulo="Girar" valor={Math.round(el.rot ?? 0)} aoMudar={(v) => mudar({ rot: v })} min={0} max={359} formatar={(v) => `${v}°`} padrao={0} />}
      <Deslizante rotulo="Opacidade" valor={el.opacidade ?? 100} aoMudar={(v) => mudar({ opacidade: v })} min={5} max={100} formatar={(v) => `${v}%`} padrao={100} />
    </>
  )
}

export function PainelItem({ el, mudar, acoes, voltar, info, trecho = null }) {
  const tituloDe = { texto: el.origem ? 'Texto do PDF' : 'Texto', imagem: el.origem ? 'Imagem do PDF' : 'Imagem', retangulo: 'Retângulo', elipse: 'Círculo', linha: 'Linha', seta: 'Seta', caneta: 'Desenho', marcacao: 'Marcação', comentario: 'Comentário', carimbo: 'Carimbo' }
  const [topTexto, setTopTexto] = useTopico('item-texto', TOPICOS_TEXTO)
  const [topImagem, setTopImagem] = useTopico('item-imagem', TOPICOS_IMAGEM)
  const topicos = el.tipo === 'texto' ? { itens: TOPICOS_TEXTO, valor: topTexto, aoMudar: setTopTexto, chave: 'item-texto' } : el.tipo === 'imagem' ? { itens: TOPICOS_IMAGEM, valor: topImagem, aoMudar: setTopImagem, chave: 'item-imagem' } : null
  const camadas = (
    <>
      <AcaoRapida icone="frente" rotulo="Trazer para a frente" onClick={acoes.frente} />
      <AcaoRapida icone="tras" rotulo="Mandar para trás" onClick={acoes.tras} />
      <AcaoRapida icone="duplicar" rotulo="Duplicar (Ctrl+D)" onClick={acoes.duplicar} />
      <AcaoRapida icone="apagar" rotulo="Excluir (Delete)" perigo onClick={acoes.excluir} />
    </>
  )
  const corte = { e: 0, d: 0, t: 0, b: 0, ...(el.corte ?? {}) }
  return (
    <Painel icone={el.tipo === 'texto' ? 'tipo' : el.tipo === 'imagem' ? 'imagem' : el.tipo === 'comentario' ? 'balao' : el.tipo === 'carimbo' ? 'carimbo' : 'formas'} titulo={tituloDe[el.tipo] ?? 'Item'} acoes={camadas} voltar={voltar} topicos={topicos} data-painel-item={el.tipo}>
      {info ? <p className="rounded-lg bg-superficie-2 p-3 text-xs text-suave" data-info-origem="">{info}</p> : null}
      {el.tipo === 'texto' && topTexto === 'texto' ? (
        <>
          <AreaTexto rotulo="Texto" valor={el.texto} aoMudar={(v) => mudar({ texto: v })} rows={4} className="[&_textarea]:min-h-24 [&_textarea]:font-sans" />
          <p className={`rounded-lg p-3 text-xs ${trecho ? 'bg-acento/10 font-semibold text-tinta' : 'bg-superficie-2 text-suave'}`} data-alcance-estilo={trecho ? 'trecho' : 'tudo'}>
            {trecho ? 'Fonte, tamanho, cor e estilo valem só para o trecho selecionado.' : 'Para mudar só uma parte, entre no texto (clique duas vezes nele) e selecione o trecho. Sem seleção, vale para o texto todo.'}
          </p>
          <EstiloTexto e={trecho ? { ...el, ...trecho } : el} mudar={mudar} />
          <Deslizante rotulo="Entre as linhas" valor={el.entrelinha ?? 1.2} aoMudar={(v) => mudar({ entrelinha: v })} min={0.8} max={3} passo={0.05} formatar={(v) => `${v.toFixed(2)}×`} padrao={1.2} />
          <Deslizante rotulo="Entre as letras" valor={el.espacamento ?? 0} aoMudar={(v) => mudar({ espacamento: v })} min={-2} max={10} passo={0.1} formatar={(v) => `${v.toFixed(1)} pt`} padrao={0} />
        </>
      ) : null}
      {el.tipo === 'texto' && topTexto === 'caixa' ? (
        <>
          <Caixa rotulo="Largura acompanha o texto (uma linha só)" marcado={Boolean(el.autoLargura)} aoMudar={(v) => mudar({ autoLargura: v })} />
          <Caixa rotulo="Fundo" marcado={Boolean(el.fundo)} aoMudar={(v) => mudar({ fundo: v ? '#fff3a3' : null, margem: v ? Math.max(el.margem ?? 0, 4) : el.margem })} />
          <Bloqueavel ativo={Boolean(el.fundo)}>
            <SeletorCor rotulo="Cor do fundo" valor={el.fundo ?? '#fff3a3'} aoMudar={(v) => mudar({ fundo: v })} />
          </Bloqueavel>
          <Caixa rotulo="Borda" marcado={Boolean(el.borda)} aoMudar={(v) => mudar({ borda: v ? '#26262b' : null, margem: v ? Math.max(el.margem ?? 0, 4) : el.margem })} />
          <Bloqueavel ativo={Boolean(el.borda)}>
            <SeletorCor rotulo="Cor da borda" valor={el.borda ?? '#26262b'} aoMudar={(v) => mudar({ borda: v })} />
            <Deslizante rotulo="Espessura da borda" valor={el.larguraBorda ?? 1} aoMudar={(v) => mudar({ larguraBorda: v })} min={0.5} max={8} passo={0.5} formatar={(v) => `${v} pt`} />
          </Bloqueavel>
          <Deslizante rotulo="Margem interna" valor={el.margem ?? 0} aoMudar={(v) => mudar({ margem: v })} min={0} max={30} passo={0.5} formatar={(v) => `${v} pt`} />
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.tipo === 'imagem' && topImagem === 'imagem' ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            <Botao variante="secundario" tamanho="p" icone="substituir" onClick={acoes.trocarImagem}>Trocar a imagem</Botao>
            <Botao variante="secundario" tamanho="p" icone="espelhar" onClick={() => mudar({ espelhoH: !el.espelhoH })} aria-pressed={Boolean(el.espelhoH)}>Espelhar ↔</Botao>
            <Botao variante="secundario" tamanho="p" icone="espelharV" onClick={() => mudar({ espelhoV: !el.espelhoV })} aria-pressed={Boolean(el.espelhoV)}>Espelhar ↕</Botao>
            <Botao variante="secundario" tamanho="p" icone="girar" onClick={() => mudar({ rot: ((el.rot ?? 0) + 90) % 360 })}>Girar 90°</Botao>
          </div>
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.tipo === 'imagem' && topImagem === 'recorte' ? (
        <>
          <p className="text-xs text-fraca">Corta as bordas da imagem (a caixa diminui junto). Dá para voltar quando quiser.</p>
          {[
            ['e', 'Esquerda'],
            ['d', 'Direita'],
            ['t', 'Em cima'],
            ['b', 'Embaixo'],
          ].map(([k, rot]) => (
            <Deslizante key={k} rotulo={rot} valor={Math.round(corte[k] * 100)} aoMudar={(v) => acoes.recortar(k, v / 100)} min={0} max={90} formatar={(v) => `${v}%`} padrao={0} />
          ))}
        </>
      ) : null}
      {el.tipo === 'retangulo' || el.tipo === 'elipse' ? (
        <>
          <SeletorCor rotulo="Cor do contorno" valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo="Espessura" valor={el.espessura ?? 2} aoMudar={(v) => mudar({ espessura: v })} min={0} max={16} passo={0.5} formatar={(v) => `${v} pt`} />
          <Caixa rotulo="Tracejado" marcado={Boolean(el.tracejado)} aoMudar={(v) => mudar({ tracejado: v })} />
          <Caixa rotulo="Preencher" marcado={Boolean(el.preenchimento)} aoMudar={(v) => mudar({ preenchimento: v ? '#fde68a' : null })} />
          <Bloqueavel ativo={Boolean(el.preenchimento)}>
            <SeletorCor rotulo="Cor de dentro" valor={el.preenchimento ?? '#fde68a'} aoMudar={(v) => mudar({ preenchimento: v })} />
          </Bloqueavel>
          {el.tipo === 'retangulo' ? <Deslizante rotulo="Cantos arredondados" valor={el.raio ?? 0} aoMudar={(v) => mudar({ raio: v })} min={0} max={60} formatar={(v) => `${v} pt`} padrao={0} /> : null}
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.tipo === 'linha' || el.tipo === 'seta' ? (
        <>
          <SeletorCor rotulo="Cor" valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo="Espessura" valor={el.espessura ?? 2} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={16} passo={0.5} formatar={(v) => `${v} pt`} />
          <Caixa rotulo="Tracejado" marcado={Boolean(el.tracejado)} aoMudar={(v) => mudar({ tracejado: v })} />
          {el.tipo === 'seta' ? <Caixa rotulo="Ponta dos dois lados" marcado={Boolean(el.duasPontas)} aoMudar={(v) => mudar({ duasPontas: v })} /> : null}
          <Aparencia el={el} mudar={mudar} semGiro />
        </>
      ) : null}
      {el.tipo === 'caneta' ? (
        <>
          <SeletorCor rotulo="Cor" valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo="Espessura" valor={el.espessura ?? 2} aoMudar={(v) => mudar({ espessura: v })} min={0.5} max={30} passo={0.5} formatar={(v) => `${v} pt`} />
          <Aparencia el={el} mudar={mudar} semGiro />
        </>
      ) : null}
      {el.tipo === 'marcacao' ? (
        <>
          <Escolhas
            rotulo="Tipo"
            valor={el.estilo ?? 'destaque'}
            aoMudar={(v) => mudar({ estilo: v })}
            colunas={3}
            opcoes={[
              ['destaque', 'Marca-texto', 'marcaTexto'],
              ['sublinhado', 'Sublinhar', 'sublinhado'],
              ['tachado', 'Tachar', 'tachado'],
            ]}
          />
          <SeletorCor rotulo="Cor" valor={el.cor ?? '#ffe600'} aoMudar={(v) => mudar({ cor: v })} />
        </>
      ) : null}
      {el.tipo === 'comentario' ? (
        <>
          <AreaTexto rotulo="Comentário" valor={el.texto} aoMudar={(v) => mudar({ texto: v })} rows={5} className="[&_textarea]:min-h-28 [&_textarea]:font-sans" />
          <Entrada rotulo="Autor" valor={el.autor ?? ''} aoMudar={(v) => mudar({ autor: v })} placeholder="(opcional)" />
          <SeletorCor rotulo="Cor do ícone" valor={el.cor ?? '#f5c400'} aoMudar={(v) => mudar({ cor: v })} />
        </>
      ) : null}
      {el.tipo === 'carimbo' ? (
        <>
          <AreaTexto rotulo="Texto" valor={el.texto} aoMudar={(v) => mudar({ texto: v })} rows={2} className="[&_textarea]:font-sans" />
          <SeletorCor rotulo="Cor" valor={el.cor} aoMudar={(v) => mudar({ cor: v })} />
          <Deslizante rotulo="Espessura da borda" valor={el.espessura ?? 3} aoMudar={(v) => mudar({ espessura: v })} min={1} max={8} passo={0.5} formatar={(v) => `${v} pt`} />
          <Aparencia el={el} mudar={mudar} />
        </>
      ) : null}
      {el.origem ? (
        <Botao variante="secundario" tamanho="p" icone="redefinir" onClick={acoes.restaurar} data-restaurar-original="">
          Voltar ao original do PDF
        </Botao>
      ) : null}
    </Painel>
  )
}
