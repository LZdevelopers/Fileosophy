/*
 * Roda DENTRO do LibreOffice do navegador: o soffice.js carrega este arquivo
 * com importScripts no worker em que o LibreOffice (WASM) trabalha, depois
 * do zeta.js. Por isso é um script clássico, sem import/export.
 *
 * Fala com a página por uma porta (zetajs.mainPort):
 *   pedido   { id, cmd, ...dados }   →   resposta { id, ok, erro?, ...dados }
 *   eventos  { evento: 'estado' | 'mudou', ... }
 *
 * Os arquivos vêm e vão pelo sistema de arquivos do Emscripten (/tmp): a
 * página escreve a entrada, pede o comando e lê a saída.
 */
'use strict'

Module.zetajs.then(function (zetajs) {
  const css = zetajs.uno.com.sun.star
  const contexto = zetajs.getUnoComponentContext()
  const mesa = css.frame.Desktop.create(contexto)
  const porta = zetajs.mainPort
  const transformador = css.util.URLTransformer.create(contexto)

  const pv = (Name, Value) => new css.beans.PropertyValue({ Name, Value })
  const tipos = {
    short: () => zetajs.type.short,
    float: () => zetajs.type.float,
    double: () => zetajs.type.double,
    long: () => zetajs.type.long,
  }
  // Argumento de comando: [nome, valor, tipo?]. Número sem tipo vira long (inteiro) ou double.
  const argumento = ([nome, valor, tipo]) => pv(nome, tipo && tipos[tipo] ? new zetajs.Any(tipos[tipo](), valor) : valor)
  const definir = (obj, nome, valor, tipo) => obj.setPropertyValue(nome, tipo ? new zetajs.Any(tipos[tipo](), valor) : valor)

  let doc = null
  let ctrl = null
  let tipoDoc = null
  let ouvintes = []
  let soVista = false // mudança só de tela (zoom): o documento não mudou

  function erroDe(e) {
    try {
      const u = zetajs.catchUnoException(e)
      return String(u?.Message || u?.val?.Message || e?.message || e)
    } catch {
      return String(e?.message || e)
    }
  }

  function tipoDe(modelo) {
    if (modelo.supportsService('com.sun.star.text.TextDocument')) return 'texto'
    if (modelo.supportsService('com.sun.star.sheet.SpreadsheetDocument')) return 'planilha'
    if (modelo.supportsService('com.sun.star.presentation.PresentationDocument')) return 'apresentacao'
    if (modelo.supportsService('com.sun.star.drawing.DrawingDocument')) return 'desenho'
    return null
  }

  function url(comando) {
    const io = { val: new css.util.URL({ Complete: '.uno:' + comando }) }
    transformador.parseStrict(io)
    return io.val
  }

  function despachar(comando, args) {
    if (!ctrl) throw new Error('Nenhum documento aberto')
    const u = url(comando)
    const d = ctrl.queryDispatch(u, '_self', 0)
    if (!d) return false
    d.dispatch(u, (args || []).map(argumento))
    return true
  }

  // Valor de um estado do LibreOffice em algo que dá para mandar à página.
  // Estruturas: a fonte (FontDescriptor) vale pelo Name, o tamanho pela
  // Height e o estilo de parágrafo (Template) pelo StyleName.
  const CAMPOS = { CharFontName: 'Name', FontHeight: 'Height', StyleApply: 'StyleName' }
  function simples(id, v) {
    if (v == null || typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') return v ?? null
    for (const campo of CAMPOS[id] ? [CAMPOS[id]] : ['Value', 'Name']) {
      try {
        const x = v[campo]
        if (x != null && x !== '' && typeof x !== 'object' && typeof x !== 'function') return x
      } catch {
        /* campo que este tipo não tem */
      }
    }
    return null
  }

  // Estados que a barra do editor mostra (negrito ligado, fonte, tamanho…).
  const ESTADOS = [
    'Bold', 'Italic', 'Underline', 'Strikeout', 'SuperScript', 'SubScript',
    'CharFontName', 'FontHeight', 'Color', 'CharBackColor',
    'LeftPara', 'CenterPara', 'RightPara', 'JustifyPara',
    'DefaultBullet', 'DefaultNumbering', 'StyleApply',
    'Undo', 'Redo', 'SpacePara1', 'SpacePara15', 'SpacePara2',
  ]

  function ouvirEstados() {
    ouvintes = []
    for (const id of ESTADOS) {
      const u = url(id)
      const d = ctrl.queryDispatch(u, '_self', 0)
      if (!d) continue
      const ouvinte = zetajs.unoObject([css.frame.XStatusListener], {
        disposing() {},
        statusChanged(st) {
          let valor = null
          try {
            valor = simples(id, zetajs.fromAny(st.State))
          } catch {
            valor = null
          }
          porta.postMessage({ evento: 'estado', id, valor, ativo: Boolean(st.IsEnabled) })
        },
      })
      d.addStatusListener(ouvinte, u)
      ouvintes.push(ouvinte) // referência viva: o LibreOffice só guarda um ponteiro fraco em alguns casos
    }
  }

  function esconderInterface() {
    const quadro = ctrl.getFrame()
    const janela = quadro.getContainerWindow()
    janela.FullScreen = true
    const layout = quadro.LayoutManager
    for (const el of ['private:resource/menubar/menubar', 'private:resource/statusbar/statusbar']) layout.hideElement(el)
    // A barra lateral: só fecha se estiver aberta (o comando alterna).
    try {
      const u = url('Sidebar')
      const d = ctrl.queryDispatch(u, '_self', 0)
      let aberta = false
      const ouvinte = zetajs.unoObject([css.frame.XStatusListener], {
        disposing() {},
        statusChanged(st) {
          try {
            aberta = zetajs.fromAny(st.State) === true
          } catch {
            aberta = false
          }
        },
      })
      d.addStatusListener(ouvinte, u)
      d.removeStatusListener(ouvinte, u)
      if (aberta) d.dispatch(u, [])
    } catch {
      /* sem barra lateral */
    }
    try {
      const vista = ctrl.getViewSettings()
      vista.setPropertyValue('ShowRulers', false)
    } catch {
      /* planilha/apresentação: sem réguas do Writer */
    }
  }

  // Barras de ferramentas do LibreOffice desligadas de vez: a barra é a do site.
  function semBarras() {
    try {
      const config = css.configuration.ReadWriteAccess.create(contexto, 'en-US')
      for (const modulo of ['Writer', 'Calc', 'Impress', 'Draw']) {
        const estados = config.getByHierarchicalName('/org.openoffice.Office.UI.' + modulo + 'WindowState/UIElements/States')
        for (const nome of estados.getElementNames()) {
          if (!nome.startsWith('private:resource/toolbar/')) continue
          const el = estados.getByName(nome)
          if (el.getByName('Visible')) el.setPropertyValue('Visible', false)
        }
      }
      config.commitChanges()
    } catch (e) {
      console.warn('office: barras', erroDe(e))
    }
  }

  // Idioma padrão dos documentos novos: português do Brasil (ortografia, hifenização, autocorreção).
  function idioma() {
    try {
      const config = css.configuration.ReadWriteAccess.create(contexto, 'en-US')
      config.replaceByHierarchicalName('/org.openoffice.Office.Linguistic/General/DefaultLocale', 'pt-BR')
      config.commitChanges()
    } catch (e) {
      console.warn('office: idioma', erroDe(e))
    }
  }

  function gravar(modelo, tipo, caminho, filtros, ext, extras) {
    const f = filtros[tipo]?.[ext]
    if (!f) throw Object.assign(new Error('formato'), { codigo: 'formato' })
    const props = [pv('Overwrite', true), pv('FilterName', f[0])]
    if (f[1]) props.push(pv('FilterOptions', f[1]))
    if (extras) props.push(...extras)
    modelo.storeToURL('file://' + caminho, props)
  }

  // Sem tela, um diálogo (reparar arquivo, senha, filtro) esperaria para sempre:
  // toda pergunta do LibreOffice é respondida com "cancelar" e a abertura falha.
  const semPerguntas = zetajs.unoObject([css.task.XInteractionHandler], {
    handle(pedido) {
      for (const c of pedido.getContinuations()) {
        if (c.queryInterface(zetajs.type.interface(css.task.XInteractionAbort))) return c.select()
      }
      for (const c of pedido.getContinuations()) {
        if (c.queryInterface(zetajs.type.interface(css.task.XInteractionDisapprove))) return c.select()
      }
    },
  })

  function carregarOculto(caminho, entrada) {
    const props = [pv('Hidden', true), pv('ReadOnly', false), pv('InteractionHandler', semPerguntas)]
    if (entrada) props.push(pv('FilterName', entrada[0]), pv('FilterOptions', entrada[1]))
    const modelo = mesa.loadComponentFromURL('file://' + caminho, '_blank', 0, props)
    if (!modelo) throw Object.assign(new Error('abrir'), { codigo: 'abrir' })
    return modelo
  }

  // ─── Página (estilo de página do cursor) ────────────────────────────────
  function estiloDaPagina() {
    const nome = ctrl.getViewCursor().getPropertyValue('PageStyleName')
    return doc.getStyleFamilies().getByName('PageStyles').getByName(nome)
  }
  const LADOS = ['TopMargin', 'BottomMargin', 'LeftMargin', 'RightMargin']
  function lerPagina() {
    const e = estiloDaPagina()
    return {
      largura: e.getPropertyValue('Width'),
      altura: e.getPropertyValue('Height'),
      deitada: e.getPropertyValue('IsLandscape'),
      margens: LADOS.map((l) => e.getPropertyValue(l)),
      rodape: e.getPropertyValue('FooterIsOn'),
    }
  }

  function numerarPaginas(posicao) {
    const e = estiloDaPagina()
    e.setPropertyValue('FooterIsOn', true)
    const texto = e.getPropertyValue('FooterText')
    texto.setString('')
    const campo = doc.createInstance('com.sun.star.text.TextField.PageNumber')
    campo.setPropertyValue('NumberingType', new zetajs.Any(zetajs.type.short, 4)) // ARABIC
    campo.setPropertyValue('SubType', new zetajs.Any(zetajs.type.enum('com.sun.star.text.PageNumberType'), css.text.PageNumberType.CURRENT))
    const cursor = texto.createTextCursor()
    texto.insertTextContent(cursor, campo, false)
    const ajuste = { esquerda: css.style.ParagraphAdjust.LEFT, centro: css.style.ParagraphAdjust.CENTER, direita: css.style.ParagraphAdjust.RIGHT }[posicao] ?? css.style.ParagraphAdjust.CENTER
    cursor.gotoStart(false)
    cursor.gotoEnd(true)
    cursor.setPropertyValue('ParaAdjust', ajuste)
  }

  // ─── Busca ──────────────────────────────────────────────────────────────
  function descritor(d, base) {
    base.setSearchString(d.texto)
    base.setPropertyValue('SearchCaseSensitive', Boolean(d.maiusculas))
    base.setPropertyValue('SearchWords', Boolean(d.palavraInteira))
    return base
  }
  function proximo(d) {
    const sd = descritor(d, doc.createSearchDescriptor())
    const vc = ctrl.getViewCursor()
    let achado = doc.findNext(vc.getEnd(), sd)
    let voltou = false
    if (!achado) {
      achado = doc.findFirst(sd)
      voltou = Boolean(achado)
    }
    if (achado) ctrl.select(achado)
    return { achou: Boolean(achado), voltou }
  }
  function contar(d) {
    if (!d.texto) return 0
    return doc.findAll(descritor(d, doc.createSearchDescriptor())).getCount()
  }

  const comandos = {
    // Converte um arquivo sem mostrar nada: { de, para, ext, filtros }.
    converter(d) {
      const modelo = carregarOculto(d.de, d.entrada)
      try {
        const tipo = tipoDe(modelo)
        gravar(modelo, tipo, d.para, d.filtros, d.ext)
        return { tipo }
      } finally {
        modelo.close(true)
      }
    },

    // Abre (ou cria) o documento que a pessoa vai editar, no canvas.
    abrir(d) {
      if (doc) {
        try {
          doc.setModified(false)
        } catch {
          /* já fechado */
        }
      }
      const fonte = d.novo ? 'private:factory/swriter' : 'file://' + d.de
      const modelo = mesa.loadComponentFromURL(fonte, '_default', 0, [pv('Hidden', false), pv('InteractionHandler', semPerguntas)])
      if (!modelo) throw Object.assign(new Error('abrir'), { codigo: 'abrir' })
      doc = modelo
      tipoDoc = tipoDe(modelo)
      ctrl = modelo.getCurrentController()
      esconderInterface()
      ouvirEstados()
      modelo.addModifyListener(
        zetajs.unoObject([css.util.XModifyListener], {
          disposing() {},
          modified() {
            if (!soVista) porta.postMessage({ evento: 'mudou' })
          },
        }),
      )
      modelo.setModified(false)
      return { tipo: tipoDoc }
    },

    uno(d) {
      return { feito: despachar(d.comando, d.args) }
    },

    salvar(d) {
      gravar(doc, tipoDoc, d.para, d.filtros, d.ext, d.pdf ? [pv('FilterData', new zetajs.Any(zetajs.type.sequence(zetajs.type.struct(css.beans.PropertyValue)), Object.entries(d.pdf).map(([k, v]) => pv(k, v))))] : null)
      return {}
    },

    info() {
      const n = (p) => {
        try {
          return doc.getPropertyValue(p)
        } catch {
          return null
        }
      }
      let paginas = null
      let pagina = null
      try {
        paginas = ctrl.getPropertyValue('PageCount')
        pagina = ctrl.getViewCursor().getPage()
      } catch {
        /* sem cursor de página (documento que não é texto) */
      }
      return { paginas, pagina, palavras: n('WordCount'), caracteres: n('CharacterCount') }
    },

    // Fontes instaladas no LibreOffice do navegador (as que o documento pode usar de verdade).
    fontes() {
      const kit = css.awt.Toolkit.create(contexto)
      const tela = kit.createScreenCompatibleDevice(1, 1)
      const nomes = new Set()
      for (const f of tela.getFontDescriptors()) if (f.Name) nomes.add(f.Name)
      return { fontes: [...nomes].sort((a, b) => a.localeCompare(b)) }
    },

    // Primeira página como PNG (prévia em "Meus projetos").
    previa(d) {
      const dados = [pv('PixelWidth', d.largura), pv('PixelHeight', d.altura)]
      // A exportação PNG muda o zoom da tela aberta e não devolve: guarda o
      // zoom e a posição da vista antes e devolve depois.
      const vista = ctrl.getViewSettings()
      const tipo = vista.getPropertyValue('ZoomType')
      const valor = vista.getPropertyValue('ZoomValue')
      let posicao = null
      try {
        posicao = ctrl.getViewData()
      } catch {
        posicao = null
      }
      const mexido = doc.isModified()
      soVista = true
      try {
        doc.storeToURL('file://' + d.para, [
          pv('Overwrite', true),
          pv('FilterName', 'writer_png_Export'),
          pv('FilterData', new zetajs.Any(zetajs.type.sequence(zetajs.type.struct(css.beans.PropertyValue)), dados)),
        ])
      } finally {
        try {
          if (tipo === 3) {
            definir(vista, 'ZoomType', 3, 'short')
            definir(vista, 'ZoomValue', valor, 'short')
          } else {
            definir(vista, 'ZoomType', tipo, 'short')
          }
          if (posicao != null) ctrl.restoreViewData(posicao)
          if (!mexido) doc.setModified(false)
        } finally {
          soVista = false
        }
      }
      return {}
    },

    // Imagem no cursor, como caractere (anda com o texto), no tamanho
    // natural e no máximo da largura útil da página.
    imagem(d) {
      const provedor = css.graphic.GraphicProvider.create(contexto)
      const grafico = provedor.queryGraphic([pv('URL', 'file://' + d.de)])
      if (!grafico) throw Object.assign(new Error('imagem'), { codigo: 'imagem' })
      const props = provedor.queryGraphicDescriptor([pv('URL', 'file://' + d.de)])
      let largura = 0
      let altura = 0
      try {
        const mm = props.getPropertyValue('Size100thMM')
        largura = mm.Width
        altura = mm.Height
      } catch {
        /* só em pixels */
      }
      if (!largura || !altura) {
        const px = props.getPropertyValue('SizePixel')
        largura = Math.round((px.Width * 2540) / 96)
        altura = Math.round((px.Height * 2540) / 96)
      }
      const p = lerPagina()
      const util = p.largura - p.margens[2] - p.margens[3]
      if (largura > util) {
        altura = Math.round((altura * util) / largura)
        largura = util
      }
      const forma = doc.createInstance('com.sun.star.text.TextGraphicObject')
      forma.setPropertyValue('Graphic', grafico)
      forma.setPropertyValue('AnchorType', css.text.TextContentAnchorType.AS_CHARACTER)
      forma.setPropertyValue('Width', largura)
      forma.setPropertyValue('Height', altura)
      const vc = ctrl.getViewCursor()
      vc.getText().insertTextContent(vc.getStart(), forma, false)
      return {}
    },

    tabela(d) {
      const tabela = doc.createInstance('com.sun.star.text.TextTable')
      tabela.initialize(d.linhas, d.colunas)
      const vc = ctrl.getViewCursor()
      vc.getText().insertTextContent(vc.getStart(), tabela, false)
      return {}
    },

    link(d) {
      const vc = ctrl.getViewCursor()
      if (vc.isCollapsed()) {
        const texto = vc.getText()
        const cursor = texto.createTextCursorByRange(vc.getStart())
        texto.insertString(cursor, d.rotulo || d.endereco, true)
        cursor.setPropertyValue('HyperLinkURL', d.endereco)
        vc.gotoRange(cursor.getEnd(), false)
      } else {
        vc.setPropertyValue('HyperLinkURL', d.endereco)
      }
      return {}
    },

    // Zoom é só da tela: não conta como mudança no documento (nem dispara o
    // salvamento automático).
    zoom(d) {
      const vista = ctrl.getViewSettings()
      const mexido = doc.isModified()
      soVista = true
      try {
        // DocumentZoomType: 1 = largura da página, 2 = página inteira, 3 = valor.
        if (d.tipo) definir(vista, 'ZoomType', d.tipo, 'short')
        if (d.valor) {
          definir(vista, 'ZoomType', 3, 'short')
          definir(vista, 'ZoomValue', d.valor, 'short')
        }
        if (!mexido) doc.setModified(false)
      } finally {
        soVista = false
      }
      return { valor: vista.getPropertyValue('ZoomValue') }
    },

    pagina(d) {
      if (d.mudar) {
        const e = estiloDaPagina()
        const m = d.mudar
        if (m.largura && m.altura) {
          e.setPropertyValue('Width', m.largura)
          e.setPropertyValue('Height', m.altura)
        }
        if (typeof m.deitada === 'boolean' && m.deitada !== e.getPropertyValue('IsLandscape')) {
          const w = e.getPropertyValue('Width')
          const h = e.getPropertyValue('Height')
          e.setPropertyValue('IsLandscape', m.deitada)
          e.setPropertyValue('Width', h)
          e.setPropertyValue('Height', w)
        }
        if (m.margens) m.margens.forEach((v, i) => v != null && e.setPropertyValue(LADOS[i], v))
        if (m.numeros) numerarPaginas(m.numeros)
        if (m.semRodape) e.setPropertyValue('FooterIsOn', false)
      }
      return lerPagina()
    },

    metadados(d) {
      const p = doc.getDocumentProperties()
      if (d.mudar) {
        for (const [k, v] of Object.entries(d.mudar)) p[k] = v
      }
      return { titulo: p.Title, autor: p.Author, assunto: p.Subject, descricao: p.Description }
    },

    buscar(d) {
      if (!d.texto) return { total: 0, achou: false }
      if (d.acao === 'substituir') {
        const sel = ctrl.getSelection()
        const atual = sel && sel.getCount && sel.getCount() > 0 ? sel.getByIndex(0) : null
        const igual = (a, b) => (d.maiusculas ? a === b : a.toLocaleLowerCase() === b.toLocaleLowerCase())
        if (atual && igual(atual.getString(), d.texto)) atual.setString(d.troca ?? '')
        const r = proximo(d)
        return { ...r, total: contar(d) }
      }
      if (d.acao === 'todos') {
        const rd = descritor(d, doc.createReplaceDescriptor())
        rd.setReplaceString(d.troca ?? '')
        return { trocados: doc.replaceAll(rd), total: 0 }
      }
      if (d.acao === 'contar') return { total: contar(d) }
      return { ...proximo(d), total: contar(d) }
    },

    fechar() {
      if (doc) {
        try {
          doc.setModified(false)
          doc.close(true)
        } catch {
          /* já fechado */
        }
      }
      doc = null
      ctrl = null
      return {}
    },
  }

  porta.onmessage = function (e) {
    const { id, cmd, ...dados } = e.data
    const f = comandos[cmd]
    if (!f) return porta.postMessage({ id, ok: false, erro: 'comando desconhecido: ' + cmd })
    try {
      porta.postMessage({ id, ok: true, ...(f(dados) || {}) })
    } catch (erro) {
      porta.postMessage({ id, ok: false, codigo: erro?.codigo ?? null, erro: erroDe(erro) })
    }
  }

  semBarras()
  idioma()
  porta.postMessage({ evento: 'pronto' })
})
