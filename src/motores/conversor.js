/**
 * Conversor universal: recebe qualquer arquivo, descobre o tipo REAL (pelos
 * bytes) e diz para quais formatos ele pode virar — só o que de fato
 * funciona. Depois chama o motor certo (imagem, mídia, PDF, documentos,
 * compactados). Os motores são carregados só quando usados.
 */
import { detectarTipo, extensaoDe, semExtensao, trocarExtensao } from '../nucleo/arquivos'
import { ErroAmigavel, cancelado } from '../nucleo/tarefa'
import { m, t, tn } from '../i18n/index.js'
import { LIMITE_SERVIDOR, servidorDocumentos } from './documentos'
import { ENTRADAS, destinosOffice, officePossivel } from './office/formatos.js'

/** Grupos de formatos de destino, na ordem em que aparecem no seletor. */
export const GRUPOS = [
  { id: 'imagem', nome: m('Imagem'), icone: 'imagem' },
  { id: 'video', nome: m('Vídeo'), icone: 'video' },
  { id: 'audio', nome: m('Áudio'), icone: 'audio' },
  { id: 'documento', nome: m('Documento'), icone: 'documentos' },
  { id: 'compactado', nome: m('Compactado'), icone: 'compactados' },
]

/** Formatos de destino. */
export const FORMATOS = {
  jpg: { rotulo: 'JPG', grupo: 'imagem', dica: m('Fotos. Abre em tudo; sem transparência.') },
  png: { rotulo: 'PNG', grupo: 'imagem', dica: m('Sem perdas e com transparência.') },
  webp: { rotulo: 'WEBP', grupo: 'imagem', dica: m('Bem menor que JPG e PNG, com transparência.') },
  avif: { rotulo: 'AVIF', grupo: 'imagem', dica: m('O menor de todos; alguns programas antigos não abrem.') },
  gif: { rotulo: 'GIF', grupo: 'imagem', dica: m('Animação sem som que toca em qualquer lugar.') },
  svg: { rotulo: 'SVG', grupo: 'imagem', dica: m('Imagem da web que abre em qualquer navegador.') },
  mp4: { rotulo: 'MP4', grupo: 'video', dica: m('Abre em qualquer aparelho e rede social.') },
  webm: { rotulo: 'WEBM', grupo: 'video', dica: m('Formato aberto da web.') },
  mov: { rotulo: 'MOV', grupo: 'video', dica: m('Padrão da Apple (QuickTime).') },
  mkv: { rotulo: 'MKV', grupo: 'video', dica: m('Contêiner flexível, comum em filmes.') },
  mp3: { rotulo: 'MP3', grupo: 'audio', dica: m('Toca em tudo.') },
  m4a: { rotulo: 'M4A', grupo: 'audio', dica: m('AAC: menor que MP3 na mesma qualidade.') },
  aac: { rotulo: 'AAC', grupo: 'audio', dica: m('AAC puro (ADTS).') },
  wav: { rotulo: 'WAV', grupo: 'audio', dica: m('Sem compressão: qualidade máxima, arquivo grande.') },
  flac: { rotulo: 'FLAC', grupo: 'audio', dica: m('Sem perdas e menor que WAV.') },
  ogg: { rotulo: 'OGG', grupo: 'audio', dica: m('Vorbis, formato aberto.') },
  opus: { rotulo: 'OPUS', grupo: 'audio', dica: m('Ótimo para voz; o do WhatsApp.') },
  pdf: { rotulo: 'PDF', grupo: 'documento', dica: m('Layout fixo, para enviar e imprimir.') },
  docx: { rotulo: 'DOCX', grupo: 'documento', dica: m('Microsoft Word.') },
  odt: { rotulo: 'ODT', grupo: 'documento', dica: m('LibreOffice e Google Docs.') },
  doc: { rotulo: 'DOC', grupo: 'documento', dica: m('Word antigo (97 a 2003).') },
  pptx: { rotulo: 'PPTX', grupo: 'documento', dica: m('Microsoft PowerPoint.') },
  odp: { rotulo: 'ODP', grupo: 'documento', dica: m('Apresentação do LibreOffice Impress.') },
  xlsx: { rotulo: 'XLSX', grupo: 'documento', dica: m('Microsoft Excel.') },
  ods: { rotulo: 'ODS', grupo: 'documento', dica: m('Planilha do LibreOffice Calc.') },
  csv: { rotulo: 'CSV', grupo: 'documento', dica: m('Tabela em texto: abre em qualquer planilha.') },
  rtf: { rotulo: 'RTF', grupo: 'documento', dica: m('Texto formatado simples.') },
  txt: { rotulo: 'TXT', grupo: 'documento', dica: m('Só o texto, sem formatação.') },
  html: { rotulo: 'HTML', grupo: 'documento', dica: m('Página web.') },
  zip: { rotulo: 'ZIP', grupo: 'compactado', dica: m('Abre em qualquer computador e celular.') },
  '7z': { rotulo: '7Z', grupo: 'compactado', dica: m('Compressão maior; precisa do 7-Zip.') },
  tar: { rotulo: 'TAR', grupo: 'compactado', dica: m('Só empacota, sem comprimir.') },
  'tar.gz': { rotulo: 'TAR.GZ', grupo: 'compactado', dica: m('Padrão em Linux e servidores.') },
}

/** Modos do PDF → PowerPoint (o motor fica em motores/pdf/exportar/pptx.js). */
export const MODOS_PPTX = {
  fidelidade: { rotulo: m('Fidelidade visual'), dica: m('Cada slide fica idêntico à página do PDF, mas como imagem: o texto não é editável.') },
  equilibrado: { rotulo: m('Equilibrado'), dica: m('Fica quase igual ao PDF e o texto vira caixas de texto editáveis. Desenhos, gráficos e texto girado ficam no fundo, como imagem.') },
  editavel: { rotulo: m('Editável'), dica: m('Texto em parágrafos que se ajustam ao editar e imagens soltas para mover. O visual pode mudar um pouco (fontes e quebras de linha).') },
}

const MB = 1024 * 1024
/** Limite por tipo de entrada (memória do navegador). */
const LIMITES = { imagem: 60 * MB, video: 2048 * MB, audio: 1024 * MB, pdf: 300 * MB, documento: 100 * MB, markdown: 20 * MB, texto: 20 * MB, compactado: 1024 * MB }

const IMAGENS = ['png', 'jpg', 'webp', 'avif', 'gif', 'bmp', 'svg', 'ico']
const VIDEOS = ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v', '3gp', '3g2', 'ts', 'mts', 'mpg', 'mpeg', 'wmv', 'flv', 'ogv', 'asf']
const AUDIOS = ['mp3', 'wav', 'ogg', 'oga', 'opus', 'flac', 'aac', 'm4a', 'weba', 'wma', 'aiff', 'aif', 'amr']
const COMPACTADOS = ['zip', '7z', 'rar', 'tar', 'gz', 'tgz', 'bz2', 'xz']
const SINONIMOS = { jpeg: 'jpg', htm: 'html', markdown: 'md', qt: 'mov', tif: 'tiff', mpga: 'mp3', 'x-ms-asf': 'asf' }
const canonica = (ext) => SINONIMOS[ext] ?? ext

/**
 * Tipo de um arquivo para conversão: { tipo, ext, rotulo } ou null se não
 * houver conversão possível. tipo: imagem | video | audio | pdf | documento |
 * markdown | texto | compactado. O conteúdo manda; a extensão desempata
 * (um .docx é um ZIP por dentro; um .m4a é um MP4 só de áudio…).
 */
export async function identificar(arquivo) {
  const nome = canonica(extensaoDe(arquivo.name))
  const real = await detectarTipo(arquivo)
  const r = real ? canonica(real.ext) : null
  const como = (tipo, ext) => ({ tipo, ext, rotulo: (ext === 'tar.gz' ? 'TAR.GZ' : ext).toUpperCase() })

  if (!r) return null
  if (r === 'pdf') return como('pdf', 'pdf')
  if (IMAGENS.includes(r)) return como('imagem', r)
  // Office: DOCX/XLSX/PPTX são ZIPs e os antigos (DOC/XLS/PPT) são CFB; a extensão desempata.
  if ((r === 'zip' || r === 'cfb') && ENTRADAS[nome] && nome !== 'txt' && nome !== 'html' && nome !== 'csv' && nome !== 'rtf') return como('documento', nome)
  if (['docx', 'odt', 'rtf', 'xlsx', 'pptx', 'ods', 'odp'].includes(r)) return como('documento', r)
  if (AUDIOS.includes(r) && !VIDEOS.includes(nome)) return como('audio', r === 'oga' ? 'ogg' : r)
  if (r === 'ogg' || r === 'opus') return nome === 'ogv' ? como('video', 'ogv') : como('audio', r)
  if (VIDEOS.includes(r) || r === 'mp4') {
    // MP4/WebM/ASF só de áudio com a extensão de áudio (.m4a, .weba, .wma).
    if (AUDIOS.includes(nome)) return como('audio', nome)
    return como('video', nome === 'mov' && r === 'mp4' ? 'mov' : r === 'asf' ? 'wmv' : r)
  }
  if (r === 'gz' && (nome === 'tgz' || /\.tar\.gz$/i.test(arquivo.name))) return como('compactado', 'tar.gz')
  if (COMPACTADOS.includes(r)) return como('compactado', r)
  if (r === 'html') return como('documento', 'html')
  if (r === 'txt') {
    if (nome === 'md') return como('markdown', 'md')
    if (nome === 'csv') return como('documento', 'csv')
    if (nome === 'html') return como('documento', 'html')
    return como('texto', 'txt')
  }
  return null
}

/** Limite de tamanho para este tipo de entrada. */
export const limiteDe = (entrada) => LIMITES[entrada?.tipo] ?? 100 * MB

const SERVIDOR_DOC = ['pdf', 'docx', 'odt', 'rtf', 'txt', 'html']

/**
 * O LibreOffice do navegador (motores/office) serve aqui? Na pré-renderização
 * (sem window) conta que sim: a página do conversor é isolada e o navegador
 * de quem visita quase sempre consegue.
 */
const comOffice = () => typeof window === 'undefined' || officePossivel()

/**
 * Destinos possíveis: [{ ext, dica?, servidor?, bloqueio? }]. `dica` troca a
 * explicação geral do formato pela desta conversão. `bloqueio` explica
 * por que um destino existe mas não serve para ESTE arquivo (ex.: grande
 * demais para o servidor).
 */
export function destinosPara(entrada, tamanho = 0) {
  if (!entrada) return []
  const { tipo, ext } = entrada
  let lista = []
  const servidor = (exts) => (servidorDocumentos ? exts.map((e) => ({ ext: e, servidor: true })) : [])
  // Documentos: o LibreOffice do navegador; sem ele, o do servidor (quando existe).
  const office = (exts) => (comOffice() ? exts.map((e) => ({ ext: e, office: true })) : servidor(exts.filter((e) => SERVIDOR_DOC.includes(e))))
  if (tipo === 'imagem') {
    lista = ['jpg', 'png', 'webp', 'avif', 'pdf'].map((e) => ({ ext: e }))
    if (ext === 'gif') lista.push({ ext: 'mp4' }, { ext: 'webm' })
  } else if (tipo === 'video') {
    lista = ['mp4', 'webm', 'mov', 'mkv', 'gif', 'mp3', 'm4a', 'wav', 'flac', 'ogg', 'opus'].map((e) => ({ ext: e }))
  } else if (tipo === 'audio') {
    lista = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus'].map((e) => ({ ext: e }))
  } else if (tipo === 'pdf') {
    lista = [
      ...['jpg', 'png', 'webp'].map((e) => ({ ext: e })),
      { ext: 'svg', dica: m('A página como imagem dentro do SVG, com o texto selecionável por cima.') },
      { ext: 'docx', dica: m('Word: texto e imagens editáveis. O layout pode mudar.') },
      { ext: 'odt', dica: m('LibreOffice e Google Docs: texto e imagens editáveis. O layout pode mudar.') },
      { ext: 'pptx', dica: m('PowerPoint: um slide por página, em três modos (fiel, equilibrado ou editável).') },
      { ext: 'xlsx', dica: m('Excel: o texto em linhas e colunas. Bom para tabelas simples.') },
      { ext: 'txt' },
    ]
  } else if (tipo === 'documento') {
    // Com o LibreOffice, tudo; sem ele, ainda dá para tirar o texto no navegador (DOC antigo não).
    if (comOffice()) lista = office(destinosOffice(ext))
    else if (servidorDocumentos && ENTRADAS[ext] === 'texto') lista = servidor(SERVIDOR_DOC)
    else if (['docx', 'odt', 'rtf', 'html'].includes(ext)) lista = [{ ext: 'txt' }]
  } else if (tipo === 'markdown') {
    lista = [{ ext: 'html' }, ...office(['pdf', 'docx', 'odt'])]
  } else if (tipo === 'texto') {
    lista = [{ ext: 'pdf' }, ...office(['docx', 'odt', 'rtf'])]
  } else if (tipo === 'compactado') {
    lista = ['zip', '7z', 'tar', 'tar.gz'].map((e) => ({ ext: e }))
  }
  return lista
    .filter((d) => d.ext !== ext)
    .map((d) => (d.servidor && tamanho > LIMITE_SERVIDOR ? { ...d, bloqueio: m('Até 4,4 MB para conversão no servidor') } : d))
}

/**
 * Limite que a pessoa precisa saber ANTES de converter (aparece sob o
 * arquivo). null quando a conversão não perde nada importante.
 */
export function avisoDe(entrada, destino, opcoes = {}) {
  if (entrada?.tipo === 'pdf') {
    if (destino === 'pptx') {
      const dica = MODOS_PPTX[opcoes.modo ?? 'equilibrado']?.dica
      return dica ? t(dica) : null
    }
    if (destino === 'docx' || destino === 'odt') return t('Texto, imagens e tabelas simples viram conteúdo editável, na ordem de leitura. Desenhos e colunas não são recriados: o layout pode ficar diferente do PDF.')
    if (destino === 'xlsx') return t('As tabelas do PDF viram linhas e colunas; o resto do texto fica na coluna A. Tabelas com células mescladas podem precisar de ajuste.')
    if (destino === 'svg') return t('A página entra como imagem dentro do SVG, com o texto selecionável por cima. As formas não ficam editáveis como vetor.')
  }
  if (entrada?.ext === 'svg' && destino === 'pdf') return t('O SVG entra no PDF como imagem em alta resolução (não continua vetorial).')
  if (destinosPara(entrada).find((d) => d.ext === destino)?.office) {
    const primeira = t('Na primeira conversão o navegador baixa o LibreOffice (cerca de 50 MB); depois ele fica guardado. O arquivo não sai do aparelho.')
    if (destino === 'csv') return t('Só a primeira aba da planilha vai para o CSV. {aviso}', { aviso: primeira })
    if (destino === 'txt') return t('Só o texto, sem formatação nem imagens. {aviso}', { aviso: primeira })
    return primeira
  }
  return null
}

/** Opções ajustáveis de uma conversão e seus valores iniciais. */
export function opcoesPadrao(entrada, destino) {
  const g = FORMATOS[destino]?.grupo
  if (entrada?.tipo === 'pdf' && destino === 'pptx') return { modo: 'equilibrado', paginas: '' }
  if (entrada?.tipo === 'pdf' && destino === 'xlsx') return { planilhas: 'pagina', paginas: '' }
  if (entrada?.tipo === 'pdf' && (destino === 'docx' || destino === 'odt')) return { paginas: '' }
  if (entrada?.tipo === 'texto' && destino === 'pdf') return { pagina: 'a4', fonte: 'arimo', tamanhoLetra: 11 }
  if (entrada?.tipo === 'pdf' && g === 'imagem') return { dpi: 150, paginas: '' }
  if (destino === 'gif' && entrada?.tipo === 'video') return { inicio: '', fim: '', largura: 480, fps: 12 }
  if (g === 'imagem') return { qualidade: 85, ...(entrada?.ext === 'svg' ? { escalaSvg: 1 } : {}) }
  if (destino === 'pdf' && entrada?.tipo === 'imagem') return { papel: 'a4', margem: 20 }
  if (g === 'video') return { qualidade: 'alta', resolucao: 0 }
  if (g === 'audio') return destino === 'wav' || destino === 'flac' ? {} : { bitrate: 192 }
  return {}
}

/**
 * Converte. ctx = { progresso(valor, rotulo), sinal }. Devolve
 * { nome, blob, detalhe? }. Erros esperados chegam como ErroAmigavel.
 */
export async function converter(arquivo, entrada, destino, opcoes = {}, ctx = {}) {
  cancelado(ctx.sinal)
  const o = { ...opcoesPadrao(entrada, destino), ...opcoes }
  const grupo = FORMATOS[destino]?.grupo
  const nome = trocarExtensao(arquivo.name, destino)
  const { tipo } = entrada

  // ─── Imagens ─────────────────────────────────────────────────────────────
  if (tipo === 'imagem' && grupo === 'imagem') {
    const { processarLote } = await import('./imagem')
    const [r] = await processarLote([{ arquivo }], () => ({ escalaSvg: o.escalaSvg ?? 1, saida: { formato: destino, qualidade: o.qualidade, fundo: '#ffffff' } }), { ...ctx, rotulo: t('Convertendo') })
    return { nome: r.nome, blob: r.blob, detalhe: r.detalhe, largura: r.largura, altura: r.altura }
  }
  if (tipo === 'imagem' && destino === 'pdf') {
    const { imagensParaPdf } = await import('./pdf/imagens')
    const r = await imagensParaPdf([arquivo], o, ctx)
    return { nome, blob: r.blob, detalhe: t('1 página') }
  }

  // ─── Vídeo e áudio ──────────────────────────────────────────────────────
  if ((tipo === 'video' || entrada.ext === 'gif') && grupo === 'video') {
    const { converterVideo } = await import('./midia')
    return { nome, ...(await converterVideo(arquivo, { formato: destino, qualidade: o.qualidade, resolucao: o.resolucao }, ctx)) }
  }
  if (tipo === 'video' && destino === 'gif') {
    const { gerarGif, lerTempo } = await import('./gif')
    const [ini, fim] = [lerTempo(o.inicio), lerTempo(o.fim)]
    if (Number.isNaN(ini) || Number.isNaN(fim)) throw new ErroAmigavel(t('Use o tempo como minutos:segundos, por exemplo 0:12 ou 1:05.5.'))
    if (ini != null && fim != null && fim <= ini) throw new ErroAmigavel(t('O fim do trecho precisa ser depois do início.'))
    const r = await gerarGif(arquivo, { inicio: o.inicio, fim: o.fim, largura: o.largura, fps: o.fps, loop: true }, ctx)
    return { nome, blob: r.blob, detalhe: r.detalhe }
  }
  if ((tipo === 'video' || tipo === 'audio') && grupo === 'audio') {
    const { converterAudio } = await import('./midia')
    return { nome, ...(await converterAudio(arquivo, { formato: destino, bitrate: o.bitrate }, ctx)) }
  }

  // ─── PDF ─────────────────────────────────────────────────────────────────
  if (tipo === 'pdf' && destino === 'svg') {
    const { pdfParaSvg } = await import('./pdf/exportar/svg')
    const paginas = await pdfParaSvg(arquivo, { dpi: o.dpi, paginas: o.paginas }, ctx)
    if (paginas.length === 1) return { ...paginas[0], nome }
    const { zipar } = await import('../nucleo/arquivos')
    return { nome: `${semExtensao(arquivo.name)}-svg.zip`, blob: await zipar(paginas), detalhe: t('{n} páginas em ZIP', { n: paginas.length }) }
  }
  if (tipo === 'pdf' && ['pptx', 'docx', 'odt', 'xlsx'].includes(destino)) {
    const motores = {
      pptx: () => import('./pdf/exportar/pptx').then((mod) => mod.pdfParaPptx),
      docx: () => import('./pdf/exportar/docx').then((mod) => mod.pdfParaDocx),
      odt: () => import('./pdf/exportar/odt').then((mod) => mod.pdfParaOdt),
      xlsx: () => import('./pdf/exportar/xlsx').then((mod) => mod.pdfParaXlsx),
    }
    const exportar = await motores[destino]()
    return { nome, ...(await exportar(arquivo, o, ctx)) }
  }
  if (tipo === 'pdf' && grupo === 'imagem') {
    const { pdfParaImagens } = await import('./pdf/imagens')
    const paginas = await pdfParaImagens(arquivo, { formato: destino, dpi: o.dpi, paginas: o.paginas }, ctx)
    if (paginas.length === 1) return { ...paginas[0], nome: trocarExtensao(arquivo.name, destino) }
    // Várias páginas: um ZIP com uma imagem por página.
    const { zipar } = await import('../nucleo/arquivos')
    const blob = await zipar(paginas)
    return { nome: `${semExtensao(arquivo.name)}-${destino}.zip`, blob, detalhe: t('{n} páginas em ZIP', { n: paginas.length }) }
  }
  if (tipo === 'pdf' && destino === 'txt') {
    const { abrirLeitura, extrairTexto } = await import('./pdf')
    const doc = await abrirLeitura(arquivo)
    try {
      const paginas = await extrairTexto(doc, (v) => ctx.progresso?.(v, t('Lendo as páginas')), ctx.sinal)
      const texto = paginas.join('\n\n')
      if (!texto.trim()) throw new ErroAmigavel(t('Este PDF não tem texto (as páginas são imagens). Use o OCR em PDF para reconhecer o texto.'))
      return { nome, blob: new Blob([texto], { type: 'text/plain;charset=utf-8' }), detalhe: tn(paginas.length, '1 página', '{n} páginas') }
    } finally {
      doc.destroy()
    }
  }

  // ─── Documentos ──────────────────────────────────────────────────────────
  if (tipo === 'texto' && destino === 'pdf') {
    const { textoParaPdf } = await import('./pdf/texto')
    const { lerTexto } = await import('../nucleo/arquivos')
    const r = await textoParaPdf(await lerTexto(arquivo), { papel: o.pagina, fonte: o.fonte, tamanho: o.tamanhoLetra, titulo: semExtensao(arquivo.name) }, ctx)
    return { nome, blob: r.blob, detalhe: tn(r.paginas, '1 página', '{n} páginas') }
  }
  if (tipo === 'markdown' && destino === 'html') {
    const { markdownParaHtml } = await import('./markdown')
    const { lerTexto } = await import('../nucleo/arquivos')
    return { nome, blob: new Blob([await markdownParaHtml(await lerTexto(arquivo))], { type: 'text/html;charset=utf-8' }) }
  }
  if ((tipo === 'documento' || tipo === 'texto' || tipo === 'markdown') && destinosPara(entrada).find((d) => d.ext === destino)?.office) {
    const { converterNoOffice } = await import('./office')
    let envio = arquivo
    let ext = entrada.ext
    if (tipo === 'markdown') {
      // O LibreOffice não lê Markdown: vai como a página HTML equivalente.
      const { markdownParaHtml } = await import('./markdown')
      const { lerTexto } = await import('../nucleo/arquivos')
      envio = new File([await markdownParaHtml(await lerTexto(arquivo))], `${semExtensao(arquivo.name)}.html`, { type: 'text/html' })
      ext = 'html'
    }
    const r = await converterNoOffice(envio, ext, destino, ctx)
    return { nome, blob: r.blob }
  }
  if (tipo === 'documento' && destino === 'txt' && !servidorDocumentos) {
    const { extrairTextoDocumento } = await import('./documentos')
    const { texto } = await extrairTextoDocumento(arquivo)
    return { nome, blob: new Blob([texto], { type: 'text/plain;charset=utf-8' }) }
  }
  if (tipo === 'documento' || tipo === 'texto' || tipo === 'markdown') {
    const { converterNoServidor } = await import('./documentos')
    let envio = arquivo
    if (tipo === 'markdown') {
      // O LibreOffice não lê Markdown: vai como a página HTML equivalente.
      const { markdownParaHtml } = await import('./markdown')
      const { lerTexto } = await import('../nucleo/arquivos')
      envio = new File([await markdownParaHtml(await lerTexto(arquivo))], `${semExtensao(arquivo.name)}.html`, { type: 'text/html' })
    }
    ctx.progresso?.(null, t('Convertendo no servidor'))
    return { nome, blob: await converterNoServidor(envio, destino, ctx.sinal) }
  }

  // ─── Compactados ─────────────────────────────────────────────────────────
  if (tipo === 'compactado') {
    const { conferirSeguranca, criar, extrair, listar } = await import('./compactados')
    ctx.progresso?.(null, t('Lendo o arquivo'))
    const l = await listar(arquivo)
    if (l.precisaSenha || l.senhaErrada) throw new ErroAmigavel(t('Este arquivo é protegido por senha. Use “Extrair arquivos” para abri-lo com a senha.'))
    conferirSeguranca(l, arquivo.size)
    cancelado(ctx.sinal)
    const extraidos = await extrair(l)
    const blob = await criar(extraidos.map((e) => ({ caminho: e.caminho, dados: e.blob })), { formato: destino, nivel: 5 }, ctx.progresso)
    const base = semExtensao(arquivo.name).replace(/\.tar$/i, '')
    return { nome: `${base}.${destino}`, blob, detalhe: tn(extraidos.length, '1 arquivo', '{n} arquivos') }
  }

  throw new ErroAmigavel(t('Não é possível converter {origem} para {destino}.', { origem: entrada.rotulo, destino: FORMATOS[destino]?.rotulo ?? destino }))
}
