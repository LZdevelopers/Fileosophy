/**
 * Worker do detector de BPM: calcula a curva de ataques do arquivo inteiro
 * uma vez (a parte pesada) e responde às análises de trechos sobre ela.
 */
import { analisarCurva, curvaAtaques, reduzir } from './analise.js'

let curva = null

self.onmessage = (ev) => {
  const { id, tipo } = ev.data
  try {
    if (tipo === 'carregar') {
      const x = reduzir([ev.data.mono], ev.data.taxa)
      curva = curvaAtaques(x, (p) => self.postMessage({ id, progresso: p }))
      self.postMessage({ id, ok: { quadros: curva.length } })
    } else if (tipo === 'analisar') {
      if (!curva) throw new Error('sem curva')
      self.postMessage({
        id,
        ok: analisarCurva(curva, ev.data.de, ev.data.ate),
      })
    }
  } catch (e) {
    self.postMessage({ id, erro: String(e?.message ?? e) })
  }
}
