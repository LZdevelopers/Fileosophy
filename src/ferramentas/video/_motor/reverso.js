/**
 * Quadros para tocar um trecho AO CONTRÁRIO na prévia: o <video> do navegador
 * só toca para a frente, então os quadros são decodificados pelo WebCodecs
 * (Mediabunny) em blocos de ~1 s antes do ponto atual e servidos de trás para
 * a frente — o mesmo jeito da exportação.
 */
const mediabunny = () => import('mediabunny')

export class QuadrosReversos {
  constructor(arquivo, lado = 720) {
    this.arquivo = arquivo
    this.lado = lado
    this.quadros = [] // { ts, cv } em ordem de ts
    this.carregando = null
    this.pedido = null
    this.aoCarregar = null
    this.fechado = false
  }

  async abrir() {
    if (this.track !== undefined) return this.track
    const mb = await mediabunny()
    this.input = new mb.Input({ source: new mb.BlobSource(this.arquivo), formats: mb.ALL_FORMATS })
    const track = await this.input.getPrimaryVideoTrack().catch(() => null)
    this.track = track && (await track.canDecode().catch(() => false)) ? track : null
    this.sink = this.track ? new mb.VideoSampleSink(this.track) : null
    return this.track
  }

  /** O quadro mais perto de `local` (o último com ts ≤ local); pede o bloco se faltar. */
  quadro(local) {
    const q = this.quadros
    let melhor = null
    for (let i = q.length - 1; i >= 0; i -= 1) {
      if (q[i].ts <= local + 1e-3) {
        melhor = q[i]
        break
      }
    }
    const primeiro = q[0]?.ts ?? Infinity
    const ultimo = q[q.length - 1]?.ts ?? -Infinity
    // Falta o pedaço (ou está acabando o bloco carregado para trás): carrega o anterior.
    if (!melhor || local > ultimo + 0.15 || local < primeiro + 0.35) this.pedir(local)
    return melhor?.cv ?? q[0]?.cv ?? null
  }

  pedir(local) {
    this.pedido = local
    if (this.carregando || this.fechado) return
    this.carregando = (async () => {
      while (this.pedido != null && !this.fechado) {
        const alvo = this.pedido
        this.pedido = null
        if (!(await this.abrir())) return
        const ini = Math.max(0, alvo - 1.2)
        const fim = alvo + 0.1
        const novos = []
        for await (const a of this.sink.samples(ini, fim)) {
          const dw = a.displayWidth
          const dh = a.displayHeight
          const k = Math.min(1, this.lado / Math.max(dw, dh))
          const cv = new OffscreenCanvas(Math.max(1, Math.round(dw * k)), Math.max(1, Math.round(dh * k)))
          a.draw(cv.getContext('2d'), 0, 0, cv.width, cv.height)
          novos.push({ ts: a.timestamp, cv })
          a.close()
          if (this.fechado) return
        }
        // Junta, sem repetir, e guarda no máximo ~3 s em volta do ponto.
        const mapa = new Map(this.quadros.map((x) => [Math.round(x.ts * 1000), x]))
        for (const x of novos) mapa.set(Math.round(x.ts * 1000), x)
        this.quadros = [...mapa.values()].filter((x) => Math.abs(x.ts - alvo) < 3).sort((a, b) => a.ts - b.ts)
        this.aoCarregar?.()
      }
    })()
      .catch((e) => console.warn('Reverso: não deu para decodificar', e))
      .finally(() => {
        this.carregando = null
      })
  }

  fechar() {
    this.fechado = true
    this.quadros = []
    this.input?.dispose?.()
  }
}
