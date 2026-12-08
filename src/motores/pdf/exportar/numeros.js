/** Números escritos num PDF → números de planilha (função pura). */

/**
 * "1.234,56" → 1234.56; "R$ 10" → { valor: 10, formato: 'moeda' }; "12,5%" → 0.125.
 * Devolve null se não for um número (datas, códigos com zero à esquerda…).
 */
export function lerNumero(bruto) {
  let s = String(bruto).trim()
  let formato = null
  if (/^R\$\s?/i.test(s) || /^-\s?R\$\s?/i.test(s)) {
    formato = 'moeda'
    s = s.replace(/R\$\s?/i, '')
  }
  let porcento = false
  if (/%$/.test(s)) {
    porcento = true
    s = s.slice(0, -1).trim()
  }
  const negativo = /^\(.*\)$/.test(s) || /^-/.test(s)
  s = s.replace(/^\((.*)\)$/, '$1').replace(/^-\s?/, '')
  // Na dúvida ("1.234", "1,5"), vale o jeito brasileiro.
  let n = null
  let casas = false
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^\d+,\d+$/.test(s)) {
    n = Number(s.replace(/\./g, '').replace(',', '.')) // 1.234,56 / 12,5 / 1.234
    casas = s.includes(',')
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    n = Number(s.replace(/,/g, '')) // 1,234.56
    casas = s.includes('.')
  } else if (/^\d+$/.test(s)) n = s.length > 1 && s.startsWith('0') ? null : Number(s) // "007" é código, não número
  else if (/^\d+\.\d+$/.test(s)) {
    n = Number(s) // 3.5
    casas = true
  }
  if (n == null || !Number.isFinite(n) || s.length > 15) return null
  if (negativo) n = -n
  if (porcento) return { valor: n / 100, formato: 'porcento' }
  return { valor: n, formato: formato ?? (casas ? 'decimal' : null) }
}
