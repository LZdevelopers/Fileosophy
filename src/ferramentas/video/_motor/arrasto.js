/**
 * Quadros para ARRASTAR o cursor (régua, bordas, barra da tela cheia) com o
 * vídeo parado. O <video> escondido recomeça a decodificar do quadro-chave a
 * cada busca, e enquanto o mouse anda as buscas se atropelam: o player fica
 * para trás ou parado. Aqui os quadros vêm do WebCodecs (Mediabunny), num
 * decodificador só que segue o mouse: andando para a frente, ele decodifica só
 * os quadros que faltam até o novo ponto (cada pacote no máximo uma vez).
 *
 * Só o último ponto pedido importa: se o mouse andou enquanto um quadro era
 * decodificado, os pontos do meio são pulados. Para trás (ou um salto longo),
 * a leitura recomeça no quadro-chave antes do ponto, como no <video>.
 */
const mediabunny = () => import('mediabunny')

export class QuadrosNoPonto {
  constructor(arquivo, lado = 1280) {
    this.arquivo = arquivo
    this.lado = lado
    this.ok = null // null: abrindo · true: decodifica · false: não dá (fica o <video>)
    this.atual = null // { ts, fim, cv } — o último quadro pronto
    this.alvo = null
    this.acordar = null
    this.rodando = false
    this.fechado = false
    this.aoQuadro = null
    this.usado = performance.now()
    this.abrir()
  }

  async abrir() {
    try {
      const mb = await mediabunny()
      if (this.fechado) return
      this.input = new mb.Input({ source: new mb.BlobSource(this.arquivo), formats: mb.ALL_FORMATS })
      const track = await this.input.getPrimaryVideoTrack()
      if (!track || !(await track.canDecode())) throw new Error('sem decodificador para este vídeo')
      this.sink = new mb.VideoSampleSink(track)
      // Onde estão os quadros-chave (lido uma vez: perguntar a cada movimento atrasa).
      const pacotes = new mb.EncodedPacketSink(track)
      const chaves = []
      let pk = await pacotes.getFirstKeyPacket({ metadataOnly: true })
      while (pk && !this.fechado && chaves.length < 100000) {
        chaves.push(pk.timestamp)
        pk = await pacotes.getNextKeyPacket(pk, { metadataOnly: true })
      }
      this.chaves = chaves
      this.ok = !this.fechado
    } catch (e) {
      console.warn('Arrasto: fica o <video> do navegador', e)
      this.ok = false
    }
    if (this.ok && this.alvo != null) this.rodar()
  }

  /** O quadro pronto mostra exatamente o ponto `local`? */
  cobre(local) {
    const a = this.atual
    return Boolean(a) && local >= a.ts - 1e-3 && local < a.fim + 1e-3
  }

  /** Pede o quadro de `local` (o último pedido vale). */
  pedir(local) {
    this.usado = performance.now()
    if (this.cobre(local)) return
    this.alvo = local
    if (!this.ok) return
    if (this.acordar) {
      const a = this.acordar
      this.acordar = null
      a()
    } else if (!this.rodando) this.rodar()
  }

  /** Espera o próximo ponto pedido (ou devolve o que já está esperando). */
  proximo() {
    if (this.alvo != null || this.fechado) return Promise.resolve()
    return new Promise((ok) => (this.acordar = ok))
  }

  /** Desenha a amostra no canvas livre e a deixa na tela. */
  mostrar(s) {
    const dw = s.displayWidth
    const dh = s.displayHeight
    const k = Math.min(1, this.lado / Math.max(dw, dh))
    const w = Math.max(1, Math.round(dw * k))
    const h = Math.max(1, Math.round(dh * k))
    // Dois canvas se revezando: o que está na tela não é apagado no meio do desenho.
    const cv = this.atual?.cv === this.cvA ? (this.cvB ??= document.createElement('canvas')) : (this.cvA ??= document.createElement('canvas'))
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    s.draw(cv.getContext('2d'), 0, 0, w, h)
    this.atual = { ts: s.timestamp, fim: s.timestamp + (s.duration || 1 / 30), cv }
    this.aoQuadro?.()
  }

  /**
   * Vale recomeçar a leitura em `alvo` (em vez de seguir de `ultimo`)? Só se há
   * um quadro-chave depois de `ultimo` e até `alvo`: aí recomeçar decodifica menos.
   */
  compensaRecomecar(alvo, ultimo) {
    if (alvo < ultimo - 1e-3) return true
    if (alvo < ultimo + 0.2) return false
    // Último quadro-chave até o ponto (busca binária).
    const c = this.chaves
    let a = 0
    let b = c.length - 1
    let achado = -Infinity
    while (a <= b) {
      const m = (a + b) >> 1
      if (c[m] <= alvo + 1e-3) {
        achado = c[m]
        a = m + 1
      } else b = m - 1
    }
    return achado > ultimo + 1e-3
  }

  /**
   * Um iterador de quadros em sequência (sem esvaziar o decodificador a cada
   * ponto, o que obrigaria a recomeçar do quadro-chave). Mouse para a frente:
   * continua de onde está. Para trás ou longe demais: recomeça perto do ponto.
   */
  async rodar() {
    if (this.rodando || this.fechado) return
    this.rodando = true
    let it = null
    let ultimo = -Infinity // ts do último quadro lido do iterador
    let guardada = null // amostra lida mas ainda não mostrada (pode ser a do ponto)
    const fecharIt = async () => {
      guardada?.close()
      guardada = null
      await it?.return?.().catch(() => {})
      it = null
    }
    try {
      while (!this.fechado) {
        // Parado um tempo (ou o vídeo tocando): solta o decodificador até o próximo arrasto.
        if (it && (await Promise.race([this.proximo().then(() => true), new Promise((ok) => setTimeout(ok, 1500, false))])) === false) await fecharIt()
        await this.proximo()
        if (this.fechado) break
        let alvo = this.alvo
        this.alvo = null
        if (this.cobre(alvo)) continue
        if (!it || this.compensaRecomecar(alvo, ultimo)) {
          await fecharIt()
          it = this.sink.samples(Math.max(0, alvo - 0.001))
          ultimo = -Infinity
        }
        // Lê até passar do ponto; o mouse pode andar enquanto isso.
        let mostrada = performance.now()
        for (;;) {
          if (guardada && guardada.timestamp + (guardada.duration || 1 / 30) > alvo + 1e-3) {
            if (guardada.timestamp <= alvo + 1e-3 || !this.atual) this.mostrar(guardada)
            break
          }
          const r = await it.next()
          if (this.fechado) break
          if (r.done) {
            if (guardada) this.mostrar(guardada)
            await fecharIt()
            break
          }
          guardada?.close()
          guardada = r.value
          ultimo = guardada.timestamp
          // Um ponto novo chegou no meio: para a frente segue lendo, para trás
          // (ou depois de um quadro-chave) recomeça.
          if (this.alvo != null) {
            if (this.compensaRecomecar(this.alvo, ultimo)) break
            alvo = this.alvo
            this.alvo = null
          }
          // O mouse anda mais rápido que a decodificação: mostra os quadros do
          // caminho (a imagem acompanha, em vez de ficar parada até alcançar).
          const perto = (ts) => Math.abs(ts - alvo)
          if (guardada.timestamp <= alvo && performance.now() - mostrada > 50 && (!this.atual || perto(guardada.timestamp) < perto(this.atual.ts))) {
            this.mostrar(guardada)
            mostrada = performance.now()
          }
        }
      }
    } catch (e) {
      if (!this.fechado) {
        console.warn('Arrasto: o decodificador parou, fica o <video>', e)
        this.ok = false
      }
    } finally {
      await fecharIt()
      this.rodando = false
    }
  }

  fechar() {
    this.fechado = true
    this.atual = null
    this.acordar?.()
    this.input?.dispose?.()
  }
}
