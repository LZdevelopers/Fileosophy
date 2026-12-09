/**
 * Quadros para ARRASTAR o cursor (régua, bordas, barra da tela cheia) com o
 * vídeo parado. O <video> escondido recomeça a decodificar do quadro-chave a
 * cada busca, e enquanto o mouse anda as buscas se atropelam: o player fica
 * para trás ou parado. Aqui os quadros vêm do WebCodecs (Mediabunny), num
 * decodificador só que segue o mouse.
 *
 * - Para a frente: continua a leitura de onde está (cada quadro decodificado
 *   uma vez só), ou recomeça no quadro-chave se ele está mais perto.
 * - Os quadros lidos perto do cursor ficam guardados (em tamanho de prévia):
 *   voltar para eles é instantâneo. Indo para trás, a leitura que recomeça no
 *   quadro-chave guarda os quadros ANTES do ponto, que são os próximos pedidos.
 * - Com o mouse parado, completa a memória em volta do ponto (para os dois
 *   lados), para o próximo arrasto já começar com os quadros prontos.
 *
 * Só o último ponto pedido importa: se o mouse andou enquanto um quadro era
 * decodificado, os pontos do meio são pulados.
 */
const mediabunny = () => import('mediabunny')

const ORCAMENTO = 32e6 // pixels guardados por todos os decodificadores juntos (~128 MB)
const EPS = 1e-4
const todos = new Set()
let pixelsTotal = 0

/** Abre espaço tirando quadros de quem foi usado há mais tempo (o próprio por último). */
function abrirEspaco(quem) {
  while (pixelsTotal > ORCAMENTO) {
    let alvo = null
    for (const q of todos) if (q !== quem && q.memoria.length && (!alvo || q.usado < alvo.usado)) alvo = q
    if (!alvo) alvo = quem
    if (!alvo.memoria.length || !alvo.descartarUm()) break
  }
}

export class QuadrosNoPonto {
  /** lado: tamanho dos quadros guardados; nitido: o do quadro final, com o mouse parado (0: nenhum). */
  constructor(arquivo, { lado = 720, nitido = 1920 } = {}) {
    this.arquivo = arquivo
    this.lado = lado
    this.nitido = nitido > lado ? nitido : 0
    this.ok = null // null: abrindo · true: decodifica · false: não dá (fica o <video>)
    this.atual = null // { ts, fim, cv } — o quadro na tela
    this.memoria = [] // quadros guardados, em ordem: { ts, fim, cv, px }
    this.alvo = null // ponto pedido ainda sem quadro
    this.ref = null // último ponto pedido (o centro da memória)
    this.direcao = 1
    this.fimVideo = Infinity
    this.acordar = null
    this.rodando = false
    this.fechado = false
    this.aoQuadro = null
    this.usado = performance.now()
    this.lidosOcioso = 0
    todos.add(this)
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
      const fim = await track.computeDuration().catch(() => null)
      if (fim > 0) this.fimVideo = fim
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

  /* ─── Memória ─────────────────────────────────────────────────────────── */

  /** Índice do quadro guardado que mostra o ponto `t` (ou -1). */
  achar(t) {
    const m = this.memoria
    let a = 0
    let b = m.length - 1
    let i = -1
    while (a <= b) {
      const k = (a + b) >> 1
      if (m[k].ts <= t + EPS) {
        i = k
        a = k + 1
      } else b = k - 1
    }
    // Antes do primeiro quadro do vídeo (que às vezes começa um pouco depois do 0): ele mesmo.
    if (i < 0) return m.length && this.primeiro != null && Math.abs(m[0].ts - this.primeiro) < EPS ? 0 : -1
    const q = m[i]
    if (t < q.fim - EPS) return i
    // Depois do último quadro do vídeo: ele mesmo.
    if (q.fim >= this.fimVideo - EPS && t >= q.fim - EPS) return i
    return -1
  }

  /** Quanto da linha do tempo cabe na memória (em segundos), para os dois lados do ponto. */
  janela() {
    const px = this.pxQuadro || this.lado * this.lado * 0.5625
    const dur = this.durQuadro || 1 / 30
    const n = Math.max(12, Math.floor((ORCAMENTO / px) * 0.85))
    const s = n * dur
    return this.direcao < 0 ? { antes: s * 0.75, depois: s * 0.25 } : { antes: s * 0.3, depois: s * 0.7 }
  }

  /** O quadro de `ts` deve ficar guardado (perto do ponto)? */
  perto(ts, fim) {
    const r = this.ref
    if (r == null) return false
    const j = this.janela()
    return fim > r - j.antes && ts < r + j.depois
  }

  /** Converte a amostra num quadro em tamanho de prévia. */
  converter(s, lado = this.lado) {
    const dw = s.displayWidth
    const dh = s.displayHeight
    const k = Math.min(1, lado / Math.max(dw, dh))
    const w = Math.max(1, Math.round(dw * k))
    const h = Math.max(1, Math.round(dh * k))
    if (!this.oc || this.oc.width !== w || this.oc.height !== h) this.oc = new OffscreenCanvas(w, h)
    s.draw(this.oc.getContext('2d'), 0, 0, w, h)
    const dur = s.duration > 0 ? s.duration : 1 / 30
    const nitido = lado !== this.lado
    if (!nitido) {
      this.pxQuadro = w * h
      this.durQuadro = dur
    }
    return { ts: s.timestamp, fim: s.timestamp + dur, cv: this.oc.transferToImageBitmap(), px: w * h, nitido }
  }

  guardar(q) {
    const m = this.memoria
    let i = m.length
    while (i > 0 && m[i - 1].ts > q.ts) i -= 1
    if (i > 0 && Math.abs(m[i - 1].ts - q.ts) < EPS) {
      q.cv.close?.() // já estava
      return m[i - 1]
    }
    m.splice(i, 0, q)
    q.guardado = true
    pixelsTotal += q.px
    abrirEspaco(this)
    return q
  }

  /** Tira o quadro guardado mais longe do ponto. */
  descartarUm() {
    const m = this.memoria
    if (!m.length) return false
    const r = this.ref ?? m[0].ts
    const j = this.janela()
    const centro = r + (j.depois - j.antes) / 2
    const q = Math.abs(m[0].ts - centro) > Math.abs(m[m.length - 1].ts - centro) ? m.shift() : m.pop()
    this.soltar(q)
    return true
  }

  soltar(q) {
    if (q.guardado) {
      q.guardado = false
      pixelsTotal -= q.px
    }
    if (this.atual !== q) q.cv.close?.()
  }

  limparMemoria() {
    for (const q of this.memoria.splice(0)) this.soltar(q)
  }

  /** Põe o quadro na tela. */
  mostrar(q) {
    const antes = this.atual
    if (antes === q) return
    this.atual = q
    if (antes && !antes.guardado) antes.cv.close?.()
    this.aoQuadro?.()
  }

  /* ─── Pedidos ─────────────────────────────────────────────────────────── */

  /** O quadro na tela mostra exatamente o ponto `local`? */
  cobre(local) {
    const a = this.atual
    if (!a) return false
    if (local >= a.ts - EPS && local < a.fim - EPS) return true
    return a.fim >= this.fimVideo - EPS && local >= a.fim - EPS
  }

  /** Pede o quadro de `local` (o último pedido vale). Guardado, aparece na hora. */
  pedir(local) {
    this.usado = performance.now()
    // Depois do fim do vídeo: o último quadro.
    if (local >= this.fimVideo) local = this.fimVideo - 1e-3
    if (this.ref == null || Math.abs(local - this.ref) > EPS) {
      if (this.ref != null) this.direcao = local > this.ref ? 1 : -1
      this.mudouEm = performance.now()
      this.lidosOcioso = 0
    }
    this.ref = local
    if (this.cobre(local)) {
      this.alvo = null
      return
    }
    const i = this.achar(local)
    if (i >= 0) {
      this.alvo = null
      this.mostrar(this.memoria[i])
    } else this.alvo = local
    if (!this.ok) return
    this.despertar()
  }

  despertar() {
    if (this.acordar) {
      const a = this.acordar
      this.acordar = null
      a()
    } else if (!this.rodando) this.rodar()
  }

  /** Espera um pedido (ou o tempo `ms`); devolve se chegou pedido. */
  esperar(ms) {
    if (this.alvo != null || this.fechado) return Promise.resolve(true)
    return new Promise((ok) => {
      const relogio = ms ? setTimeout(() => ((this.acordar = null), ok(false)), ms) : 0
      this.acordar = () => {
        clearTimeout(relogio)
        ok(true)
      }
    })
  }

  /** Último quadro-chave até `t` (busca binária). */
  chaveAte(t) {
    const c = this.chaves
    let a = 0
    let b = c.length - 1
    let achado = c[0] ?? 0
    while (a <= b) {
      const m = (a + b) >> 1
      if (c[m] <= t + EPS) {
        achado = c[m]
        a = m + 1
      } else b = m - 1
    }
    return achado
  }

  /**
   * O que ler agora: { desde, ate } — ler do quadro de `desde` até passar `ate`.
   * Com um ponto pedido, é ele (indo para trás, desde antes dele, para guardar o
   * caminho). Sem pedido, completa a memória em volta do último ponto.
   */
  planejar() {
    const a = this.alvo
    const j = this.janela()
    const dur = this.durQuadro || 1 / 30
    if (a != null) {
      // A leitura começa até ~1 s antes do ponto (sem passar do quadro-chave: o
      // trecho de antes custaria outro inteiro). Decodificar esses quadros custa o
      // mesmo que pulá-los, e um próximo ponto um pouco atrás não recomeça tudo.
      const desde = Math.max(0, a - Math.min(j.antes, 1.2), this.chaveAte(a))
      // Indo para trás, os quadros logo antes do ponto são os próximos pedidos:
      // ficam guardados no caminho.
      if (this.direcao < 0 && this.achar(a - 1e-3) < 0) return { tipo: 'alvo', desde, ate: a, guardarDesde: desde }
      // Para a frente, só os colados ao ponto: converter cada quadro do caminho
      // custaria o dobro de decodificá-lo.
      return { tipo: 'alvo', desde, ate: a, guardarDesde: a - 5 * dur }
    }
    const r = this.ref
    if (r == null) return null
    // Mouse parado: o quadro do ponto em resolução cheia.
    let espera = 0
    if (this.nitido && this.cobre(r) && !this.atual.nitido && this.tentouNitido !== r) {
      espera = 120 - (performance.now() - (this.mudouEm ?? 0))
      if (espera <= 0) return { tipo: 'nitido', desde: r, ate: r, guardarDesde: r - 5 * dur }
    }
    // Enquanto isso (e durante o arrasto, entre um pedido e outro), enche a
    // memória em volta do ponto, primeiro para o lado aonde o mouse vai.
    const encher = this.lidosOcioso > 600 ? null : this.direcao < 0 ? (this.encherAntes(r, j) ?? this.encherDepois(r, j)) : (this.encherDepois(r, j) ?? this.encherAntes(r, j))
    return encher ?? (espera > 0 ? { esperar: espera } : null)
  }

  /** O trecho que falta na memória logo depois do ponto. */
  encherDepois(r, j) {
    const m = this.memoria
    let i = this.achar(r)
    if (i < 0) return null
    while (i + 1 < m.length && m[i + 1].ts <= m[i].fim + 1e-3) i += 1
    const furo = m[i].fim
    const ate = Math.min(r + j.depois, this.fimVideo)
    return furo < ate - 1e-3 ? { tipo: 'encher', desde: furo, ate } : null
  }

  /** O trecho que falta na memória logo antes do ponto. */
  encherAntes(r, j) {
    const m = this.memoria
    let k = this.achar(r)
    if (k < 0) return null
    while (k > 0 && m[k - 1].fim >= m[k].ts - 1e-3) k -= 1
    const comeco = m[k].ts
    const desde = Math.max(0, r - j.antes)
    return comeco > desde + 1e-3 && comeco > (this.primeiro ?? 0) + 1e-3 ? { tipo: 'encher', desde, ate: comeco - 1e-3 } : null
  }

  /** Um iterador de quadros em sequência (sem esvaziar o decodificador a cada ponto). */
  async rodar() {
    if (this.rodando || this.fechado || !this.ok) return
    this.rodando = true
    let it = null
    let pos = -Infinity // ts do último quadro lido
    let posFim = -Infinity
    let anterior = null // { s, q } — a última amostra lida (aberta) e o quadro dela, se convertido
    let mostrou = 0
    let lidos = 0 // quadros lidos desde o (re)começo do leitor
    const fecharIt = async () => {
      anterior?.s.close()
      anterior = null
      const v = it
      it = null
      pos = -Infinity
      posFim = -Infinity
      await v?.return?.().catch(() => {})
    }
    try {
      while (!this.fechado) {
        const plano = this.planejar()
        if (!plano) {
          // Nada a fazer: espera um pedido; parado muito tempo, solta o decodificador.
          if (it) {
            if (!(await this.esperar(1500))) await fecharIt()
          } else await this.esperar(0)
          continue
        }
        if (plano.esperar) {
          await this.esperar(plano.esperar)
          continue
        }
        const { tipo, desde, ate } = plano
        // O quadro do ponto é o último lido, ainda aberto? (o pedido chegou depois)
        const ponto = tipo === 'alvo' ? this.alvo : tipo === 'nitido' ? this.ref : null
        if (ponto != null && anterior && ponto >= anterior.s.timestamp - EPS && ponto < posFim - EPS) {
          if (tipo === 'nitido') {
            this.tentouNitido = ponto
            this.mostrar(this.converter(anterior.s, this.nitido))
          } else {
            anterior.q ??= this.converter(anterior.s)
            this.alvo = null
            this.mostrar(anterior.q)
          }
          continue
        }
        if (tipo === 'nitido') this.tentouNitido = ponto
        // Continua lendo ou recomeça? Recomeça se já passou do trecho, ou se há um
        // quadro-chave depois de onde está (recomeçar nele decodifica menos).
        if (!it || posFim > ate + EPS || this.chaveAte(desde) > pos + EPS) {
          await fecharIt()
          it = this.sink.samples(Math.max(0, desde))
          // Antes do primeiro quadro sair, o leitor já "está" no começo do trecho:
          // um pedido novo logo depois não o faz recomeçar.
          pos = desde - 1e-3
          posFim = desde - 1e-3
          lidos = 0
        }
        const precisa = desde
        const r = await it.next()
        if (this.fechado) {
          r.value?.close()
          break
        }
        if (r.done) {
          // Acabou o vídeo: o último quadro serve para tudo depois dele.
          // Sem nenhum quadro desde `desde`: o vídeo acaba antes dele (nada para encher ali).
          this.fimVideo = Math.min(this.fimVideo, lidos ? posFim : Math.max(desde, 1e-3))
          if (anterior && this.alvo != null && this.alvo >= anterior.s.timestamp - EPS) {
            anterior.q ??= this.converter(anterior.s)
            if (!anterior.q.guardado) anterior.q = this.guardar(anterior.q)
            this.alvo = null
            this.mostrar(anterior.q)
          }
          if (this.alvo != null && !lidos) this.alvo = null // nem um quadro: desiste deste ponto
          await fecharIt()
          continue
        }
        const s = r.value
        lidos += 1
        if (this.primeiro == null && precisa <= EPS) this.primeiro = s.timestamp
        const dur = s.duration > 0 ? s.duration : 1 / 30
        const ts = s.timestamp
        const fim = ts + dur
        let q = null
        if (ts >= (plano.guardarDesde ?? -Infinity) - EPS && this.perto(ts, fim)) q = this.guardar(this.converter(s))
        if (this.alvo == null) this.lidosOcioso += 1
        const a = this.alvo
        if (a == null && tipo === 'nitido' && this.ref >= ts - EPS && this.ref < fim - EPS) this.mostrar(this.converter(s, this.nitido))
        if (a != null) {
          // O quadro do ponto (ou o primeiro depois dele, se o ponto cai num buraco).
          const ehOPonto = (a >= ts - EPS && a < fim - EPS) || ts > a + EPS
          if (ehOPonto) {
            q ??= this.converter(s)
            this.alvo = null
            this.mostrar(q)
            mostrou = performance.now()
          } else if (ts < a && (!this.atual || Math.abs(ts - a) < Math.abs(this.atual.ts - a)) && (q || performance.now() - mostrou > 50)) {
            // O mouse anda mais rápido que a decodificação: mostra os quadros do caminho.
            q ??= this.converter(s)
            this.mostrar(q)
            mostrou = performance.now()
          }
        }
        anterior?.s.close()
        anterior = { s, q }
        pos = ts
        posFim = fim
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

  /** O vídeo vai tocar: para de encher a memória (não disputa o processador com o player). */
  descansar() {
    this.alvo = null
    this.ref = null
  }

  fechar() {
    this.fechado = true
    this.limparMemoria()
    if (this.atual && !this.atual.guardado) this.atual.cv.close?.()
    this.atual = null
    todos.delete(this)
    this.acordar?.()
    this.input?.dispose?.()
  }
}
