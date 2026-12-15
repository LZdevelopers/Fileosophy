/**
 * PDF → Excel (XLSX), no navegador. As tabelas do PDF (achadas pela
 * posição do texto) viram linhas e colunas da planilha; o texto corrido vai
 * na coluna A. Números em formato brasileiro ou internacional ("1.234,56",
 * "R$ 10,00", "12,5%") viram números de verdade.
 */
import { ErroAmigavel } from '../../../nucleo/tarefa'
import { t, tn, tnc } from '../../../i18n/index.js'
import { lerEstrutura, ordemDeLeitura } from './estrutura'
import { lerNumero } from './numeros.js'
import { DECLARACAO, aplicativoOffice, empacotar, propriedadesOffice, RELS_RAIZ, xml } from './pacote'

const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
/* Estilos de célula (cellXfs): 0 normal, 1 negrito, 2 moeda, 3 porcentagem, 4 número com casas. */
const ESTILO = { normal: 0, negrito: 1, moeda: 2, porcento: 3, decimal: 4 }

/** Letra da coluna: 0 → A, 26 → AA. */
const coluna = (i) => {
  let s = ''
  let n = i + 1
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

/**
 * Grade de uma página: as tabelas achadas (motores/pdf/exportar/tabelas.js)
 * com uma coluna por coluna da tabela; o resto do texto, um parágrafo por
 * linha na coluna A. Na ordem de leitura.
 * Devolve { celulas: [[{ texto, negrito } | null]], larguras (pt) }.
 */
export function gradeDaPagina(pagina) {
  const texto = (trechos) => trechos.map((t) => t.texto).join('').replace(/\s*\n\s*/g, ' ').trim()
  const negrito = (trechos) => trechos.length > 0 && trechos.filter((t) => t.texto.trim()).every((t) => t.negrito)
  const itens = ordemDeLeitura([
    ...pagina.tabelas.map((tb) => ({ ...tb, tipo: 'tabela' })),
    ...pagina.paragrafos.map((par) => ({ ...par, tipo: 'p' })),
  ])
  const celulas = []
  const larguras = []
  const medir = (k, w) => (larguras[k] = Math.max(larguras[k] ?? 0, w))
  for (const it of itens) {
    if (it.tipo === 'tabela') {
      it.larguras.forEach((w, k) => medir(k, w))
      for (const l of it.linhas) celulas.push(l.celulas.map((c) => (c && texto(c.trechos) ? { texto: texto(c.trechos), negrito: negrito(c.trechos) } : null)))
    } else {
      const conteudo = texto(it.trechos)
      if (!conteudo) continue
      medir(0, Math.min(it.x1 - it.x0, 120))
      celulas.push([{ texto: conteudo, negrito: negrito(it.trechos) }])
    }
  }
  return { celulas, larguras }
}

function planilhaXml({ celulas, larguras }) {
  const cols = larguras.length
    ? `<cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(8, Math.min(80, Math.round((w / 5.6 + 2) * 10) / 10))}" customWidth="1"/>`).join('')}</cols>`
    : ''
  const linhas = celulas
    .map((linha, r) => {
      const cs = linha
        .map((c, k) => {
          if (!c) return ''
          const ref = `${coluna(k)}${r + 1}`
          const n = lerNumero(c.texto)
          if (n) {
            const s = n.formato === 'moeda' ? ESTILO.moeda : n.formato === 'porcento' ? ESTILO.porcento : n.formato === 'decimal' ? ESTILO.decimal : c.negrito ? ESTILO.negrito : ESTILO.normal
            return `<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${n.valor}</v></c>`
          }
          return `<c r="${ref}" t="inlineStr"${c.negrito ? ` s="${ESTILO.negrito}"` : ''}><is><t xml:space="preserve">${xml(c.texto)}</t></is></c>`
        })
        .join('')
      return cs ? `<row r="${r + 1}">${cs}</row>` : ''
    })
    .join('')
  return `${DECLARACAO}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}">${cols}<sheetData>${linhas}</sheetData></worksheet>`
}

/** opcoes: { paginas, planilhas: 'pagina' (uma por página) | 'unica' }. */
export async function pdfParaXlsx(arquivo, { paginas = '', planilhas = 'pagina' } = {}, ctx = {}) {
  const { paginas: lista } = await lerEstrutura(arquivo, { paginas, texto: true, tabelas: true }, { progresso: (v, r) => ctx.progresso?.(v * 0.92, r), sinal: ctx.sinal })
  if (!lista.some((p) => p.paragrafos.length || p.tabelas.length)) throw new ErroAmigavel(t('Este PDF não tem texto (as páginas são imagens). Use o OCR em PDF antes para reconhecer o texto.'))
  ctx.progresso?.(0.94, t('Montando a planilha'))

  let folhas = lista.map((p) => ({ nome: t('Página {n}', { n: p.numero }), ...gradeDaPagina(p) }))
  if (planilhas === 'unica') {
    const larguras = []
    const celulas = []
    for (const f of folhas) {
      f.larguras.forEach((w, i) => (larguras[i] = Math.max(larguras[i] ?? 0, w)))
      if (celulas.length && f.celulas.length) celulas.push([])
      celulas.push(...f.celulas)
    }
    folhas = [{ nome: 'PDF', celulas, larguras }]
  }
  folhas = folhas.filter((f, i) => f.celulas.length || i === 0)

  const estilos = `${DECLARACAO}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

  const blob = await empacotar(
    [
      [
        '[Content_Types].xml',
        `${DECLARACAO}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${folhas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
      ],
      ['_rels/.rels', RELS_RAIZ('xl/workbook.xml')],
      ['docProps/core.xml', propriedadesOffice(arquivo.name.replace(/\.pdf$/i, ''))],
      ['docProps/app.xml', aplicativoOffice()],
      ['xl/workbook.xml', `${DECLARACAO}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets>${folhas.map((f, i) => `<sheet name="${xml(f.nome.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      [
        'xl/_rels/workbook.xml.rels',
        `${DECLARACAO}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${folhas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${folhas.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
      ],
      ['xl/styles.xml', estilos],
      ...folhas.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, planilhaXml(f)]),
    ],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  ctx.progresso?.(1, t('Pronto'))
  const total = folhas.reduce((s, f) => s + f.celulas.length, 0)
  return { blob, detalhe: `${tn(folhas.length, '1 planilha', '{n} planilhas')} · ${tnc('planilha', total, '1 linha', '{n} linhas')}` }
}
