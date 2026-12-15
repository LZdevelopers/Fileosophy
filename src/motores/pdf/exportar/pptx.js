/**
 * PDF → PowerPoint (PPTX), no navegador. Três modos:
 *
 *   fidelidade   cada página vira a imagem de fundo do slide: fica idêntica,
 *                mas nada dentro dela é editável.
 *   equilibrado  o fundo é a página SEM o texto; o texto volta por cima em
 *                caixas de texto do PowerPoint, linha por linha, no mesmo
 *                lugar (fica quase idêntico e o texto é editável).
 *   editavel     caixas de texto com parágrafos corridos (o texto se ajusta
 *                ao editar), as imagens do PDF como imagens soltas e, no
 *                fundo, só os desenhos (linhas, fundos coloridos, gráficos).
 *
 * O que não dá para recriar como objeto do PowerPoint (desenhos vetoriais,
 * texto girado ou dentro de grupos) fica no fundo, como imagem.
 */
import { lerEstrutura } from './estrutura'
import { DECLARACAO, aplicativoOffice, emu, empacotar, extImagem, hex, propriedadesOffice, RELS_RAIZ, xml } from './pacote'
import { t, tn, tagIdioma } from '../../../i18n/index.js'

const MODOS = ['fidelidade', 'equilibrado', 'editavel'] // textos e avisos: MODOS_PPTX em motores/conversor.js

const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
const GRUPO = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

/* Limites do PowerPoint para o tamanho do slide: 1 a 56 polegadas. */
const MIN_LADO = 72
const MAX_LADO = 56 * 72

/** Um trecho de texto (a:r), com o "\n" virando quebra de linha. */
function trechosXml(trechos, s) {
  const partes = []
  for (const t of trechos) {
    const rPr = `<a:rPr lang="${tagIdioma()}" sz="${Math.max(100, Math.min(400000, Math.round(t.tamanho * s * 100)))}"${t.negrito ? ' b="1"' : ''}${t.italico ? ' i="1"' : ''}${t.sublinhado ? ' u="sng"' : ''}${t.tachado ? ' strike="sngStrike"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${hex(t.cor)}"/></a:solidFill><a:latin typeface="${xml(t.fonte)}"/><a:cs typeface="${xml(t.fonte)}"/></a:rPr>`
    String(t.texto)
      .split('\n')
      .forEach((pedaco, i) => {
        if (i > 0) partes.push(`<a:br>${rPr}</a:br>`)
        if (pedaco) partes.push(`<a:r>${rPr}<a:t>${xml(pedaco)}</a:t></a:r>`)
      })
  }
  return { corpo: partes.join(''), fim: trechos[0] ? `<a:endParaRPr lang="${tagIdioma()}" sz="${Math.max(100, Math.round(trechos[0].tamanho * s * 100))}" dirty="0"/>` : '' }
}

const ALINHAR = { esquerda: 'l', centro: 'ctr', direita: 'r', justificado: 'just' }

/**
 * Caixa de texto de um parágrafo do PDF. `corrido`: um parágrafo só, que o
 * PowerPoint quebra (editável de verdade); senão, uma linha por linha do PDF.
 * Justificado vai sempre corrido, na largura exata do bloco (o PowerPoint só
 * justifica linhas quebradas por ele).
 */
function caixaDeTexto(id, par, s, ox, oy, modoCorrido) {
  const corrido = modoCorrido || (par.alinhamento === 'justificado' && par.linhas.length > 2)
  const tam = par.tamanho
  // Altura de cada linha: a do PDF (passo) ou 1,2× a letra; a linha de base fica a ~0,21× do pé da linha.
  const linha = par.passo && par.passo > tam * 0.9 ? par.passo : tam * 1.2
  const topo = par.base - (linha - tam * 0.21)
  const folga = modoCorrido ? tam * 0.6 : corrido ? tam * 0.15 : 2 / s
  let x = par.x0
  if (corrido && par.alinhamento === 'centro') x -= folga / 2
  else if (corrido && par.alinhamento === 'direita') x -= folga
  const largura = par.x1 - par.x0 + folga
  const n = corrido ? Math.max(1, par.linhas.length) : par.linhas.length
  const altura = Math.max(linha * n, par.fundo - topo)
  const pPr = (algn) => `<a:pPr algn="${algn}"><a:lnSpc><a:spcPts val="${Math.round(linha * s * 100)}"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft><a:buNone/></a:pPr>`
  const corpo = corrido
    ? (() => {
        const p = trechosXml(par.trechos, s)
        return `<a:p>${pPr(ALINHAR[par.alinhamento] ?? 'l')}${p.corpo}${p.fim}</a:p>`
      })()
    : par.linhas
        .map((l) => {
          const p = trechosXml(l, s)
          const algn = par.alinhamento === 'justificado' ? 'l' : ALINHAR[par.alinhamento] ?? 'l'
          return `<a:p>${pPr(algn)}${p.corpo}${p.fim}</a:p>`
        })
        .join('')
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Texto ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${emu(ox + x * s)}" y="${emu(oy + topo * s)}"/><a:ext cx="${emu(largura * s)}" cy="${emu(altura * s)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="${corrido ? 'square' : 'none'}" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/>${corpo}</p:txBody></p:sp>`
}

function imagemXml(id, rel, x, y, w, h, nome = 'Imagem') {
  return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="${nome} ${id}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`
}

/**
 * Converte. opcoes: { modo, paginas }. Devolve { blob, detalhe }.
 */
export async function pdfParaPptx(arquivo, { modo = 'equilibrado', paginas = '' } = {}, ctx = {}) {
  const m = MODOS.includes(modo) ? modo : 'equilibrado'
  const estrutura = await lerEstrutura(
    arquivo,
    m === 'fidelidade'
      ? { paginas, texto: false, fundo: 'pagina' }
      : { paginas, texto: true, imagens: m === 'editavel', fundo: m === 'editavel' ? 'semTextoNemImagens' : 'semTexto' },
    { progresso: (v, r) => ctx.progresso?.(v * 0.9, r), sinal: ctx.sinal },
  )
  const lista = estrutura.paginas
  ctx.progresso?.(0.92, t('Montando a apresentação'))

  // Tamanho do slide: o da primeira página (dentro dos limites do PowerPoint).
  const p0 = lista[0]
  const ajuste = Math.min(1, MAX_LADO / Math.max(p0.largura, p0.altura), Math.max(1, MIN_LADO / Math.min(p0.largura, p0.altura)))
  const W = p0.largura * ajuste
  const H = p0.altura * ajuste

  const arquivos = []
  const midias = []
  let nMidia = 0
  let caixas = 0
  let comoImagem = 0
  const slides = lista.map((p, i) => {
    const s = Math.min(W / p.largura, H / p.altura)
    const ox = (W - p.largura * s) / 2
    const oy = (H - p.altura * s) / 2
    const rels = [`<Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`]
    const midia = (blob) => {
      nMidia += 1
      const nome = `image${nMidia}.${extImagem(blob)}`
      midias.push([`ppt/media/${nome}`, blob])
      const rel = `rId${rels.length + 1}`
      rels.push(`<Relationship Id="${rel}" Type="${REL}/image" Target="../media/${nome}"/>`)
      return rel
    }
    let fundo = ''
    const formas = []
    let id = 2
    if (p.fundo?.blob) {
      const rel = midia(p.fundo.blob)
      const mesmaProporcao = Math.abs(p.largura / p.altura - W / H) < 0.01
      if (mesmaProporcao) fundo = `<p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="${rel}"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>`
      else formas.push(imagemXml((id += 1), rel, ox, oy, p.largura * s, p.altura * s, 'Página'))
    }
    // Página com texto, mas nenhum que tenha virado caixa de texto (girada, texto em grupos…).
    if (m !== 'fidelidade' && (p.textoSolto || p.paragrafos.length) && !p.paragrafos.some((x) => !x.noFundo)) comoImagem += 1
    for (const im of p.imagens) {
      if (!im.blob) continue
      formas.push(imagemXml((id += 1), midia(im.blob), ox + im.x * s, oy + im.y * s, im.w * s, im.h * s))
    }
    for (const par of p.paragrafos) {
      if (par.noFundo) continue
      formas.push(caixaDeTexto((id += 1), par, s, ox, oy, m === 'editavel'))
      caixas += 1
    }
    arquivos.push([`ppt/slides/slide${i + 1}.xml`, `${DECLARACAO}<p:sld ${NS}><p:cSld>${fundo}<p:spTree>${GRUPO}${formas.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`])
    arquivos.push([`ppt/slides/_rels/slide${i + 1}.xml.rels`, `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`])
    return i + 1
  })

  const titulo = arquivo.name.replace(/\.pdf$/i, '')
  const tipos = [
    '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
    '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
    '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
    '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
    '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>',
    '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>',
    '<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
    ...slides.map((n) => `<Override PartName="/ppt/slides/slide${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`),
  ]
  const relsApresentacao = [
    `<Relationship Id="rId1" Type="${REL}/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
    `<Relationship Id="rId2" Type="${REL}/theme" Target="theme/theme1.xml"/>`,
    `<Relationship Id="rId3" Type="${REL}/presProps" Target="presProps.xml"/>`,
    `<Relationship Id="rId4" Type="${REL}/viewProps" Target="viewProps.xml"/>`,
    `<Relationship Id="rId5" Type="${REL}/tableStyles" Target="tableStyles.xml"/>`,
    ...slides.map((n) => `<Relationship Id="rId${n + 5}" Type="${REL}/slide" Target="slides/slide${n}.xml"/>`),
  ]

  const blob = await empacotar(
    [
      ['[Content_Types].xml', `${DECLARACAO}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${tipos.join('')}</Types>`],
      ['_rels/.rels', RELS_RAIZ('ppt/presentation.xml')],
      ['docProps/core.xml', propriedadesOffice(titulo)],
      ['docProps/app.xml', aplicativoOffice()],
      [
        'ppt/presentation.xml',
        `${DECLARACAO}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((n) => `<p:sldId id="${255 + n}" r:id="rId${n + 5}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${emu(W)}" cy="${emu(H)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
      ],
      ['ppt/_rels/presentation.xml.rels', `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relsApresentacao.join('')}</Relationships>`],
      ['ppt/presProps.xml', `${DECLARACAO}<p:presentationPr ${NS}/>`],
      ['ppt/viewProps.xml', `${DECLARACAO}<p:viewPr ${NS}><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="72008" cy="72008"/></p:viewPr>`],
      ['ppt/tableStyles.xml', `${DECLARACAO}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`],
      [
        'ppt/slideMasters/slideMaster1.xml',
        `${DECLARACAO}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GRUPO}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`,
      ],
      [
        'ppt/slideMasters/_rels/slideMaster1.xml.rels',
        `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="${REL}/theme" Target="../theme/theme1.xml"/></Relationships>`,
      ],
      ['ppt/slideLayouts/slideLayout1.xml', `${DECLARACAO}<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Em branco"><p:spTree>${GRUPO}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
      ['ppt/slideLayouts/_rels/slideLayout1.xml.rels', `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`],
      ['ppt/theme/theme1.xml', TEMA],
      ...arquivos,
      ...midias,
    ],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  )
  ctx.progresso?.(1, t('Pronto'))

  const partes = [tn(lista.length, '1 slide', '{n} slides')]
  if (m !== 'fidelidade') partes.push(tn(caixas, '1 caixa de texto', '{n} caixas de texto'))
  if (comoImagem) partes.push(tn(comoImagem, '1 página ficou só como imagem', '{n} páginas ficaram só como imagem'))
  return { blob, detalhe: partes.join(' · ') }
}

const TEMA = `${DECLARACAO}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Hipotetic"><a:themeElements><a:clrScheme name="Office"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="44546A"/></a:dk2><a:lt2><a:srgbClr val="E7E6E6"/></a:lt2><a:accent1><a:srgbClr val="4472C4"/></a:accent1><a:accent2><a:srgbClr val="ED7D31"/></a:accent2><a:accent3><a:srgbClr val="A5A5A5"/></a:accent3><a:accent4><a:srgbClr val="FFC000"/></a:accent4><a:accent5><a:srgbClr val="5B9BD5"/></a:accent5><a:accent6><a:srgbClr val="70AD47"/></a:accent6><a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink></a:clrScheme><a:fontScheme name="Office"><a:majorFont><a:latin typeface="Calibri Light"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`
