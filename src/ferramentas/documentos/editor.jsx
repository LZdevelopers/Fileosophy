import { useCallback, useEffect, useRef, useState } from 'react'
import { BotaoAcao } from '../../componentes/editor/Comum'
import { BotaoSalvarSair } from '../../componentes/editor/SalvarSair'
import { DialogoBaixar, NomeEditavel, OpcoesCartoes } from '../../componentes/ferramenta/Baixar'
import { Icone } from '../../componentes/Icone'
import { Aviso, Botao, Progresso, SeloCategoria } from '../../componentes/ui'
import { EXTENSOES_EDITOR, MIMES, officePossivel } from '../../motores/office/formatos.js'
import { useAlturaDaTela } from '../../nucleo/altura'
import { baixarBlob, detectarTipo, extensaoDe, semExtensao } from '../../nucleo/arquivos'
import { useEmEdicao } from '../../nucleo/edicao'
import { useProjetoSalvo } from '../../nucleo/projetos'
import { useSalvo } from '../../nucleo/salvo'
import { ContextoTopicos } from '../imagem/_editor/painel'
import { FERRAMENTAS, SAIDAS } from './_editor/modelo'
import { PainelBuscar, PainelDocumento, PainelInserir, PainelPagina, PainelParagrafo, PainelTexto } from './_editor/paineis'
import { t, tagIdioma, tn } from '../../i18n/index.js'

/*
 * Editor de documentos (DOCX, ODT, RTF, DOC, TXT): o próprio LibreOffice,
 * rodando no navegador (motores/office), desenha e edita o documento no
 * canvas do meio, com a fidelidade do LibreOffice instalado. As barras do
 * LibreOffice ficam escondidas: a barra, as ferramentas e os painéis são os
 * do site (mesmo visual do editor de PDF) e mandam comandos UNO a ele.
 *
 *   ferramentas (esquerda)  Texto · Parágrafo · Inserir · Página · Buscar · Documento
 *   documento (meio)        o LibreOffice: clique e digite
 *   painel (direita)        opções da ferramenta, com o estado do trecho do cursor
 *
 * O documento fica salvo no navegador ("Meus projetos"): pouco depois de cada
 * mudança, o LibreOffice grava um ODT, que volta ao abrir o projeto.
 */

const ZOOMS = [50, 75, 100, 125, 150, 200]
const ACEITOS = EXTENSOES_EDITOR.map((e) => `.${e}`).join(',')
const LIMITE = 100 * 1024 * 1024

const PAPEIS_ABERTOS = new Set(['docx', 'doc', 'odt', 'rtf', 'txt'])

/** Extensão real de um documento (o conteúdo manda; a extensão desempata). */
async function extensaoReal(arquivo) {
  const nome = extensaoDe(arquivo.name)
  const real = (await detectarTipo(arquivo).catch(() => null))?.ext
  if (real === 'docx' || real === 'odt' || real === 'rtf') return real
  if ((real === 'zip' || real === 'cfb') && PAPEIS_ABERTOS.has(nome)) return nome
  if (real === 'txt' || (!real && nome === 'txt')) return 'txt'
  if (real === 'cfb') return 'doc'
  return PAPEIS_ABERTOS.has(nome) ? nome : null
}

export default function EditorDocumentos() {
  const raiz = useRef(null)
  const altura = useAlturaDaTela(raiz)
  const palco = useRef(null)
  const entradaDoc = useRef(null)
  const entradaImagem = useRef(null)
  const officeRef = useRef(null)
  const abertoRef = useRef(null) // { arquivo } já aberto no LibreOffice (não reabrir)

  // { nome, formato (o de origem: é o padrão ao baixar), arquivo (Blob atual), ext (do arquivo) }
  const [doc, setDoc, prontoSalvo] = useSalvo('documento', null)
  const [topicosSalvos, setTopicosSalvos] = useSalvo('topicos', null)
  const [ferramenta, setFerramenta] = useSalvo('ferramenta', 'texto')

  const [fase, setFase] = useState('ocioso') // ocioso | carregando | abrindo | pronto | erro
  const [progresso, setProgresso] = useState({ valor: 0, rotulo: '' })
  const [erro, setErro] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [estados, setEstados] = useState({})
  const [fontes, setFontes] = useState([])
  const [info, setInfo] = useState(null)
  const [pagina, setPagina] = useState(null)
  const [meta, setMeta] = useState(null)
  const [zoom, setZoom] = useState('100')
  const [busca, setBusca] = useState({ texto: '', troca: '', maiusculas: false, palavraInteira: false })
  const [resultadoBusca, setResultadoBusca] = useState(null)
  const [baixando, setBaixando] = useState(null)
  const [ocupado, setOcupado] = useState(null)
  const [soltando, setSoltando] = useState(false)

  const vazio = !doc
  const pronto = fase === 'pronto'
  useEmEdicao(!vazio)

  useEffect(() => {
    if (!aviso) return undefined
    const temporizador = setTimeout(() => setAviso(null), 3500)
    return () => clearTimeout(temporizador)
  }, [aviso])

  // ─── LibreOffice ──────────────────────────────────────────────────────────
  const pedir = useCallback(async (cmd, dados) => {
    const office = officeRef.current
    if (!office) throw new Error('LibreOffice ainda não carregou')
    return office.pedir(cmd, dados)
  }, [])

  const focar = () => requestAnimationFrame(() => officeRef.current && import('../../motores/office').then((motor) => motor.canvasDoOffice().focus()))

  // Comando repetido muitas vezes seguidas (arrastar no seletor de cor): um
  // envio por vez e, enquanto ele roda, só o último pedido espera. Sem isso os
  // pedidos fazem fila e o LibreOffice "repete" o arrasto depois.
  const continuos = useRef(new Map())
  const unoContinuo = useCallback(
    (comando, args, aoTerminar) => {
      const atual = continuos.current.get(comando)
      if (atual) {
        atual.proximo = args
        atual.aoTerminar = aoTerminar
        return
      }
      const enviar = (a) => {
        const item = { proximo: null, aoTerminar }
        continuos.current.set(comando, item)
        pedir('uno', { comando, args: a })
          .catch((e) => setErro(e?.mensagem ?? t('O comando não funcionou.')))
          .finally(() => {
            if (item.proximo) return enviar(item.proximo)
            continuos.current.delete(comando)
            item.aoTerminar?.()
          })
      }
      enviar(args)
    },
    [pedir],
  )

  const uno = useCallback(
    (comando, args) => {
      pedir('uno', { comando, args }).catch((e) => setErro(e?.mensagem ?? t('O comando não funcionou.')))
      focar()
    },
    [pedir],
  )

  const atualizarInfo = useCallback(() => {
    pedir('info')
      .then((r) => setInfo({ paginas: r.paginas, pagina: r.pagina, palavras: r.palavras, caracteres: r.caracteres }))
      .catch(() => {})
  }, [pedir])

  // Grava o documento como ODT no navegador pouco depois de cada mudança.
  const autosalvar = useRef(null)
  const gravarAgora = useCallback(async () => {
    const office = officeRef.current
    if (!office) return
    const { FILTROS } = await import('../../motores/office')
    const para = `/tmp/hipotetic-editor.odt`
    try {
      await office.pedir('salvar', { para, ext: 'odt', filtros: FILTROS })
      const bytes = office.ler(para)
      office.apagar(para)
      const arquivo = new Blob([bytes], { type: MIMES.odt })
      abertoRef.current = { arquivo }
      setDoc((d) => (d ? { ...d, arquivo, ext: 'odt' } : d))
    } catch (e) {
      console.warn('Não foi possível guardar o documento:', e)
    }
  }, [setDoc])

  const aoMudar = useCallback(() => {
    clearTimeout(autosalvar.current)
    autosalvar.current = setTimeout(() => {
      gravarAgora()
      atualizarInfo()
    }, 2000)
  }, [gravarAgora, atualizarInfo])
  useEffect(() => () => clearTimeout(autosalvar.current), [])

  // Abre o documento salvo (ou o escolhido) no LibreOffice.
  const abrirNoOffice = useCallback(
    async (d) => {
      setErro(null)
      setFase((f) => (f === 'pronto' ? 'abrindo' : 'carregando'))
      try {
        const motor = await import('../../motores/office')
        const office = await motor.obterOffice((valor, rotulo) => setProgresso({ valor, rotulo }))
        officeRef.current = office
        // O canvas do LibreOffice vem para o palco.
        palco.current?.append(motor.canvasDoOffice())
        motor.redimensionado()
        setFase('abrindo')
        let de = null
        if (d.arquivo) de = await motor.colocarArquivo(office, d.arquivo, d.ext)
        try {
          await office.pedir('abrir', de ? { de } : { novo: true })
        } finally {
          if (de) office.apagar(de)
        }
        abertoRef.current = { arquivo: d.arquivo }
        motor.redimensionado()
        setFase('pronto')
        setEstados({})
        office.pedir('zoom', { valor: 100 }).catch(() => {})
        setZoom('100')
        atualizarInfo()
        office.pedir('pagina', {}).then(setPagina, () => {})
        office.pedir('metadados', {}).then((r) => setMeta({ ...r, mexido: false }), () => {})
        if (!fontes.length) office.pedir('fontes').then((r) => setFontes(r.fontes), () => {})
        focar()
      } catch (e) {
        console.warn('editor de documentos:', e)
        setFase('erro')
        setErro(e?.codigo === 'abrir' ? t('O LibreOffice não conseguiu abrir este arquivo. Ele pode estar corrompido ou protegido por senha.') : (e?.mensagem ?? t('Não foi possível abrir o documento.')))
      }
    },
    [atualizarInfo, fontes.length],
  )

  // Eventos do LibreOffice: estado da barra e "o documento mudou".
  useEffect(() => {
    const office = officeRef.current
    if (!office || !pronto) return undefined
    const parar = [
      office.ouvir('estado', (msg) => setEstados((s) => ({ ...s, [msg.id]: { valor: msg.valor, ativo: msg.ativo } }))),
      office.ouvir('mudou', aoMudar),
      office.ouvir('quebrou', (motivo) => {
        setFase('erro')
        setErro(motivo)
      }),
    ]
    return () => parar.forEach((f) => f())
  }, [pronto, aoMudar])

  // Abrir o que estava salvo (projeto reaberto) assim que o salvo chegar.
  useEffect(() => {
    if (!prontoSalvo || !doc || abertoRef.current) return
    if (!officePossivel()) {
      setFase('erro')
      setErro(t('Este navegador não consegue rodar o LibreOffice nesta página. Use uma versão recente do Chrome, Edge, Firefox ou Safari.'))
      return
    }
    abertoRef.current = { arquivo: doc.arquivo }
    abrirNoOffice(doc)
  }, [prontoSalvo, doc, abrirNoOffice])

  // Ao sair do editor: grava o que faltou e guarda o canvas (ele continua vivo).
  useEffect(
    () => () => {
      if (autosalvar.current) gravarAgora()
      import('../../motores/office').then((motor) => motor.guardarCanvas())
    },
    [gravarAgora],
  )

  // O LibreOffice acompanha o tamanho do palco.
  useEffect(() => {
    const el = palco.current
    if (!el) return undefined
    const obs = new ResizeObserver(() => officeRef.current && import('../../motores/office').then((motor) => motor.redimensionado()))
    obs.observe(el)
    // Arrastar no documento seleciona o texto DELE, não o da página.
    const semSelecao = (e) => e.preventDefault()
    el.addEventListener('selectstart', semSelecao)
    return () => {
      obs.disconnect()
      el.removeEventListener('selectstart', semSelecao)
    }
  }, [])

  // Prévia em "Meus projetos": a primeira página, desenhada pelo LibreOffice.
  useProjetoSalvo({
    pronto: prontoSalvo,
    vazio,
    versao: doc?.arquivo,
    nome: doc?.nome,
    gerar: async () => {
      const office = officeRef.current
      if (!office || fase !== 'pronto') return null
      const para = '/tmp/hipotetic-previa.png'
      await office.pedir('previa', { para, largura: 420, altura: 594 })
      const bytes = office.ler(para)
      office.apagar(para)
      return new Blob([bytes], { type: 'image/png' })
    },
  })

  // ─── Abrir arquivos ───────────────────────────────────────────────────────
  const abrirArquivo = async (arquivo) => {
    if (!arquivo) return
    if (arquivo.size > LIMITE) return setErro(t('Documento grande demais (até 100 MB).'))
    const ext = await extensaoReal(arquivo)
    if (!ext) return setErro(t('Este arquivo não é um documento de texto que o editor abre (DOCX, ODT, RTF, DOC ou TXT). Planilhas e apresentações podem ser convertidas no Conversor.'))
    if (!officePossivel()) return setErro(t('Este navegador não consegue rodar o LibreOffice nesta página. Use uma versão recente do Chrome, Edge, Firefox ou Safari.'))
    const d = { nome: semExtensao(arquivo.name), formato: ext === 'txt' ? 'txt' : ext, arquivo, ext }
    abertoRef.current = { arquivo }
    setDoc(d)
    abrirNoOffice(d)
  }

  const novoDocumento = () => {
    if (!officePossivel()) return setErro(t('Este navegador não consegue rodar o LibreOffice nesta página. Use uma versão recente do Chrome, Edge, Firefox ou Safari.'))
    const d = { nome: t('Documento sem título'), formato: 'docx', arquivo: null, ext: null }
    abertoRef.current = { arquivo: null }
    setDoc(d)
    abrirNoOffice(d)
  }

  // ─── Ações ────────────────────────────────────────────────────────────────
  const mudarZoom = (v) => {
    setZoom(v)
    const dados = v === 'largura' ? { tipo: 1 } : v === 'pagina' ? { tipo: 2 } : { valor: Number(v) }
    pedir('zoom', dados).catch(() => {})
    focar()
  }

  const mudarPagina = async (mudar) => {
    try {
      setPagina(await pedir('pagina', { mudar }))
      atualizarInfo()
      aoMudar()
    } catch (e) {
      setErro(e?.mensagem ?? t('Não foi possível mudar a página.'))
    }
    focar()
  }

  const buscar = async (acao) => {
    try {
      const r = await pedir('buscar', { ...busca, acao })
      if (acao === 'todos') setResultadoBusca(r.trocados ? tn(r.trocados, '1 troca feita.', '{n} trocas feitas.') : t('Nada encontrado.'))
      else if (!r.achou) setResultadoBusca(t('Nada encontrado.'))
      else setResultadoBusca(r.voltou ? tn(r.total, '1 ocorrência · voltou ao começo', '{n} ocorrências · voltou ao começo') : tn(r.total, '1 ocorrência', '{n} ocorrências'))
    } catch (e) {
      setErro(e?.mensagem ?? t('A busca não funcionou.'))
    }
  }

  const inserirImagem = async (arquivo) => {
    if (!arquivo) return
    try {
      const motor = await import('../../motores/office')
      const tipo = (await detectarTipo(arquivo).catch(() => null))?.ext
      if (!['png', 'jpg', 'gif', 'webp', 'bmp', 'svg'].includes(tipo)) return setErro(t('Escolha uma imagem PNG, JPG, GIF, WEBP, BMP ou SVG.'))
      const de = await motor.colocarArquivo(officeRef.current, arquivo, tipo)
      try {
        await pedir('imagem', { de })
      } finally {
        officeRef.current.apagar(de)
      }
      focar()
    } catch (e) {
      setErro(e?.mensagem ?? t('Não foi possível inserir a imagem.'))
    }
  }

  const baixar = async ({ nome, formato }) => {
    setOcupado(t('Gerando o arquivo'))
    try {
      const { FILTROS } = await import('../../motores/office')
      const para = `/tmp/hipotetic-saida.${formato}`
      await pedir('salvar', { para, ext: formato, filtros: FILTROS })
      const bytes = officeRef.current.ler(para)
      officeRef.current.apagar(para)
      baixarBlob(new Blob([bytes], { type: MIMES[formato] }), `${nome}.${formato}`)
      if (nome !== doc.nome) setDoc((d) => ({ ...d, nome }))
    } catch (e) {
      setErro(e?.mensagem ?? t('Não foi possível gerar o arquivo.'))
    } finally {
      setOcupado(null)
    }
  }

  // ─── Painel ───────────────────────────────────────────────────────────────
  const painel = () => {
    switch (ferramenta) {
      case 'paragrafo':
        return <PainelParagrafo estados={estados} uno={uno} />
      case 'inserir':
        return (
          <PainelInserir
            uno={uno}
            aoImagem={() => entradaImagem.current?.click()}
            aoTabela={(linhas, colunas) => {
              pedir('tabela', { linhas, colunas }).then(focar, (e) => setErro(e?.mensagem ?? t('Não foi possível inserir a tabela.')))
            }}
            aoLink={(endereco, rotulo) => {
              pedir('link', { endereco, rotulo }).then(focar, (e) => setErro(e?.mensagem ?? t('Não foi possível inserir o link.')))
            }}
          />
        )
      case 'pagina':
        return <PainelPagina pagina={pagina} mudar={mudarPagina} />
      case 'buscar':
        return <PainelBuscar busca={busca} setBusca={setBusca} aoBuscar={buscar} resultado={resultadoBusca} />
      case 'documento':
        return (
          <PainelDocumento
            meta={meta}
            setMeta={setMeta}
            info={info}
            aoSalvarMeta={async () => {
              try {
                const r = await pedir('metadados', { mudar: { Title: meta.titulo ?? '', Author: meta.autor ?? '', Subject: meta.assunto ?? '' } })
                setMeta({ ...r, mexido: false })
                setAviso(t('Gravado no documento.'))
                aoMudar()
              } catch (e) {
                setErro(e?.mensagem ?? t('Não foi possível gravar.'))
              }
            }}
          />
        )
      default:
        return <PainelTexto estados={estados} fontes={fontes} uno={uno} unoContinuo={unoContinuo} />
    }
  }

  const ctxTopicos = { ler: (k) => topicosSalvos?.[k], definir: (k, v) => setTopicosSalvos((x) => ({ ...(x ?? {}), [k]: v })) }
  const carregando = fase === 'carregando' || fase === 'abrindo'
  const nInfo = info?.paginas
  const paginasInfo = typeof nInfo === 'number' ? tn(nInfo, '1 página', '{n} páginas') : t('{n} páginas', { n: '…' })
  const palavrasInfo = typeof info?.palavras === 'number' ? tn(info.palavras, '1 palavra', '{n} palavras', { n: info.palavras.toLocaleString(tagIdioma()) }) : null
  const linhaInfo = vazio ? t('Abra um documento ou comece um em branco') : !pronto ? t('Abrindo…') : palavrasInfo ? `${paginasInfo} · ${palavrasInfo}` : paginasInfo

  return (
    <div ref={raiz} className="flex flex-col gap-3 overflow-y-auto overscroll-contain lg:overflow-hidden" style={altura ? { height: altura } : undefined} data-editor-documentos="">
      {/* Barra do topo */}
      <section aria-label={t('Documento')} className="cartao flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5">
        <SeloCategoria categoria="documentos" icone="documentos" tamanho="p" />
        <div className="min-w-0 flex-1 basis-40">
          {vazio ? <p className="text-sm font-semibold text-tinta">{t('Nenhum documento aberto')}</p> : <NomeEditavel key={doc.nome} nome={doc.nome} extensao={doc.formato} aoMudar={(n) => setDoc((d) => ({ ...d, nome: n }))} rotulo={t('Renomear o documento')} />}
          <p className="text-xs text-fraca tabular-nums" data-info-documento="">
            {linhaInfo}
          </p>
        </div>
        <input
          ref={entradaDoc}
          type="file"
          accept={ACEITOS}
          className="sr-only"
          tabIndex={-1}
          aria-label={t('Escolher documento')}
          onChange={(e) => {
            abrirArquivo(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        {vazio ? (
          <Botao variante="secundario" tamanho="p" icone="arquivoMais" onClick={() => entradaDoc.current?.click()}>
            {t('Escolher documento')}
          </Botao>
        ) : null}
        <BotaoSalvarSair disabled={carregando} />
        <div className="flex items-center gap-0.5">
          <BotaoAcao rotulo={t('Desfazer (Ctrl+Z)')} icone="desfazer" onClick={() => uno('Undo')} disabled={!pronto || estados.Undo?.ativo === false} data-comando="Undo" />
          <BotaoAcao rotulo={t('Refazer (Ctrl+Y)')} icone="refazerAcao" onClick={() => uno('Redo')} disabled={!pronto || estados.Redo?.ativo === false} data-comando="Redo" />
        </div>
        <label className="relative flex items-center rounded-lg border border-borda px-0.5">
          <span className="sr-only">{t('Zoom')}</span>
          <select value={zoom} onChange={(e) => mudarZoom(e.target.value)} disabled={!pronto} className="h-8 w-[7.5rem] cursor-pointer appearance-none rounded-md bg-transparent text-center text-xs font-semibold text-suave tabular-nums hover:text-tinta focus:outline-none" aria-label={t('Zoom')} data-zoom="">
            <option value="largura">{t('Largura da tela')}</option>
            <option value="pagina">{t('Página inteira')}</option>
            {ZOOMS.map((z) => (
              <option key={z} value={String(z)}>
                {z}%
              </option>
            ))}
          </select>
        </label>
        {ocupado ? (
          <div className="w-52">
            <Progresso valor={null} rotulo={ocupado} />
          </div>
        ) : (
          <Botao icone="baixar" onClick={() => setBaixando({ formato: SAIDAS.some(([e]) => e === doc?.formato) ? doc.formato : 'docx' })} disabled={!pronto}>
            {t('Baixar')}
          </Botao>
        )}
      </section>

      {erro ? (
        <Aviso tom="erro" aoFechar={() => setErro(null)}>
          {erro}
          {fase === 'erro' && doc ? (
            <button type="button" className="ml-2 font-semibold underline" onClick={() => abrirNoOffice(doc)}>
              {t('Tentar de novo')}
            </button>
          ) : null}
        </Aviso>
      ) : null}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[4.75rem_minmax(0,1fr)_22rem]">
        {/* Ferramentas */}
        <nav aria-label={t('Ferramentas')} className="cartao flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] lg:min-h-0 lg:flex-col lg:gap-0.5 lg:overflow-x-hidden lg:overflow-y-auto [&::-webkit-scrollbar]:hidden">
          {FERRAMENTAS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={ferramenta === f.id}
              disabled={!pronto}
              onClick={() => setFerramenta(f.id)}
              title={`${t(f.rotulo)}: ${t(f.dica)}`}
              data-ferramenta={f.id}
              className={`flex min-w-[3.75rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-center text-[0.625rem] leading-tight font-semibold transition-colors disabled:opacity-40 lg:min-w-0 ${ferramenta === f.id ? 'bg-marca text-sobre-marca' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
            >
              <Icone nome={f.icone} tamanho={18} />
              {t(f.rotulo)}
            </button>
          ))}
        </nav>

        {/* Documento */}
        <div className="flex min-h-0 flex-col gap-2">
          <section
            aria-label={t('Documento em edição')}
            onDragOver={(e) => {
              if (![...(e.dataTransfer?.types ?? [])].includes('Files')) return
              e.preventDefault()
              setSoltando(true)
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSoltando(false)}
            onDrop={(e) => {
              if (!e.dataTransfer.files?.length) return
              e.preventDefault()
              setSoltando(false)
              const a = e.dataTransfer.files[0]
              if (/^image\//.test(a.type) && pronto) inserirImagem(a)
              else abrirArquivo(a)
            }}
            className={`relative flex min-h-[70vh] flex-1 overflow-hidden rounded-[var(--radius-cartao)] bg-superficie-2 lg:min-h-0 ${soltando ? 'outline-2 outline-dashed outline-acento' : ''}`}
          >
            {/* O canvas do LibreOffice entra aqui (sem borda nem padding: o clique depende disso). */}
            <div ref={palco} className={`absolute inset-0 ${pronto ? '' : 'invisible'}`} data-palco-office="" />
            {vazio ? (
              <div className="relative m-auto flex w-full flex-col items-center gap-4 px-4 py-6">
                <button type="button" onClick={() => entradaDoc.current?.click()} className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-borda-forte px-10 py-12 text-center hover:border-fraca">
                  <SeloCategoria categoria="documentos" icone="documentos" tamanho="gg" />
                  <span className="font-display text-lg font-bold text-tinta">{t('Escolha ou arraste um documento aqui')}</span>
                  <span className="max-w-md text-sm text-suave">{t('DOCX, ODT, RTF, DOC ou TXT, com o layout do arquivo. Edite e baixe em Word, ODT, PDF e outros. O documento não sai do seu aparelho.')}</span>
                </button>
                <Botao variante="secundario" icone="arquivoMais" onClick={novoDocumento} data-documento-novo="">
                  {t('Começar um documento em branco')}
                </Botao>
                <p className="max-w-md text-center text-xs text-fraca">{t('Na primeira vez, o navegador baixa o LibreOffice (cerca de 50 MB). Depois ele fica guardado.')}</p>
              </div>
            ) : null}
            {!vazio && carregando ? (
              <div className="relative m-auto w-full max-w-sm px-6" data-carregando-office="">
                <Progresso valor={fase === 'abrindo' ? null : progresso.valor} rotulo={fase === 'abrindo' ? t('Abrindo o documento') : progresso.rotulo || t('Carregando o LibreOffice')} />
              </div>
            ) : null}
          </section>
          {pronto ? (
            <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[0.6875rem] text-fraca" aria-label={t('Status')} data-status="">
              <span className="tabular-nums">{info?.pagina && info?.paginas ? t('Página {n} de {total}', { n: info.pagina, total: info.paginas }) : ''}</span>
              <span className="min-w-0 flex-1 truncate">{t('Clique no documento e digite · Ctrl+Z desfaz · arraste uma imagem para inserir')}</span>
              <span>{t('Salvo no navegador')}</span>
            </footer>
          ) : null}
        </div>

        {/* Painel da ferramenta */}
        <ContextoTopicos.Provider value={ctxTopicos}>
          <aside className="cartao flex min-h-0 flex-col overflow-hidden" aria-label={t('Opções da ferramenta')} data-painel-opcoes="">
            {pronto ? painel() : <p className="p-4 text-sm text-fraca">{vazio ? t('Abra um documento para ver as ferramentas.') : t('As ferramentas aparecem quando o documento abrir.')}</p>}
          </aside>
        </ContextoTopicos.Provider>
      </div>

      {aviso ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" role="status" data-aviso-editor="">
          <p className="pointer-events-auto max-w-lg rounded-xl bg-black/85 px-4 py-2.5 text-sm text-white shadow-lg">{aviso}</p>
        </div>
      ) : null}

      <input
        ref={entradaImagem}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp,image/bmp,image/svg+xml"
        className="sr-only"
        tabIndex={-1}
        aria-label={t('Escolher imagem')}
        data-entrada-imagem=""
        onChange={(e) => {
          inserirImagem(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <DialogoBaixar
        aberto={Boolean(baixando)}
        aoFechar={() => setBaixando(null)}
        titulo={t('Baixar o documento')}
        nome={doc?.nome}
        extensao={baixando?.formato}
        rotuloConfirmar={t('Baixar')}
        resumo={baixando ? SAIDAS.filter(([e]) => e === baixando.formato).map(([, , dica]) => t(dica))[0] ?? null : null}
        aoConfirmar={(nome) => {
          const s = { ...baixando, nome }
          setBaixando(null)
          baixar(s)
        }}
      >
        {baixando ? <OpcoesCartoes rotulo={t('Formato')} valor={baixando.formato} aoMudar={(v) => setBaixando((b) => ({ ...b, formato: v }))} opcoes={SAIDAS.map(([valor, rotulo, dica]) => ({ valor, rotulo: t(rotulo), dica: t(dica) }))} /> : null}
      </DialogoBaixar>
    </div>
  )
}
