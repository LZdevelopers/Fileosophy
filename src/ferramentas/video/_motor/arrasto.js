/**
 * O quadro exato enquanto o usuário arrasta a régua, uma borda ou um item.
 *
 * O player mostra o próprio <video> do navegador (nítido e leve). Mas, parado,
 * cada mudança de ponto é uma busca no <video>, e no Firefox cada busca leva
 * 100–400 ms: arrastando, a imagem quase não anda. Então, SÓ durante o arrasto:
 *
 * - `QuadrosDoArrasto` decodifica o arquivo pelo WebCodecs (Mediabunny), em
 *   sequência: para a frente segue o mouse sem recomeçar (pulando para um
 *   quadro-chave do caminho se ficar para trás); num ponto novo começa no
 *   quadro-chave anterior; com o ponto pronto, já enche ~1 s antes dele (o
 *   arrasto para trás encontra tudo guardado);
 * - `TelaDoArrasto` mostra esses quadros num canvas WebGL por cima do <video>
 *   (no Firefox, desenhar um quadro decodificado num canvas 2D custa ~40 ms;
 *   no WebGL, ~5 ms) e guarda uma cópia pequena de cada um (voltar é na hora).
 *
 * Quando o <video> chega ao ponto, o Palco esconde o canvas e volta a imagem
 * nítida do vídeo. Nada disso é criado ao abrir o vídeo, só no primeiro arrasto.
 * O quadro escolhido é o mesmo da exportação: o último com início ≤ ponto.
 */
const mediabunny = () => import('mediabunny')

const LADO_GUARDADO = 512 // cópias guardadas (só aparecem durante o arrasto)
const MAX_GUARDADOS = 150 // por arquivo (~5 s a 30 fps; ~90 MB de textura em 512 px)
const ANTES = 1.5 // s antes do ponto ao encher para trás (se a lista de quadros-chave não está pronta)
const ADIANTE = 12 // quadros decodificados além do ponto com o mouse parado
const CONFERIR = 8 // primeiros quadros depois de recomeçar (e o do ponto): conferidos contra o quadro preto (ver TelaDoArrasto)
const SALTO = 0.25 // s: o decodificador atrás do mouse mais que isso pula para o quadro-chave do ponto, se houver um no caminho
const SOLTAR = 150 // ms sem pedido novo: solta o decodificador (ver #esperarOuSoltar)
const FOLGA = 0.9 // s: faltando isso antes do ponto, já enche o trecho anterior (arrastar para trás)

/** Decodifica um arquivo de vídeo seguindo os pedidos do arrasto. */
export class QuadrosDoArrasto {
  /**
   * @param {Blob} arquivo
   * @param {{ guardado: (t: number) => boolean, coberto: (de: number, ate: number) => boolean, aoQuadro: (amostra: any, mostrar: boolean, conferir: boolean) => void }} ganchos
   */
  constructor(arquivo, ganchos) {
    this.arquivo = arquivo
    this.ganchos = ganchos
    this.ok = true
    this.alvo = null
    this.usado = performance.now()
    this.it = null
    this.pos = -Infinity // início do último quadro decodificado
    this.ini = 0 // onde o iterador atual começou
    this.rodando = false
    this.acordar = null
    this.fechado = false
  }

  async abrir() {
    if (this.sink !== undefined) return this.sink
    const mb = await mediabunny()
    this.input = new mb.Input({ source: new mb.BlobSource(this.arquivo), formats: mb.ALL_FORMATS })
    const trilha = await this.input.getPrimaryVideoTrack().catch(() => null)
    const pode = trilha ? await trilha.canDecode().catch(() => false) : false
    this.sink = pode ? new mb.VideoSampleSink(trilha, { optimizeForLatency: true }) : null
    if (!this.sink) this.ok = false
    else {
      this.pacotes = new mb.EncodedPacketSink(trilha)
      this.#lerChaves()
    }
    return this.sink
  }

  /** Lista os quadros-chave (só o índice do arquivo, sem decodificar), em segundo plano. */
  async #lerChaves() {
    try {
      const lista = []
      let k = await this.pacotes.getFirstPacket({ metadataOnly: true })
      if (k && k.type !== 'key') k = await this.pacotes.getNextKeyPacket(k, { metadataOnly: true })
      while (k && !this.fechado) {
        lista.push(k.timestamp)
        k = await this.pacotes.getNextKeyPacket(k, { metadataOnly: true })
      }
      this.chaves = lista
    } catch {
      this.chaves = null
    }
  }

  /** O último quadro-chave com início ≤ t (null se a lista ainda não está pronta). */
  #chaveAte(t) {
    const c = this.chaves
    if (!c?.length) return null
    let a = 0
    let b = c.length - 1
    if (c[0] > t) return null
    while (a < b) {
      const m = (a + b + 1) >> 1
      if (c[m] <= t + 1e-6) a = m
      else b = m - 1
    }
    return c[a]
  }

  /** O ponto (tempo no arquivo) que o player quer mostrar. */
  pedir(t) {
    this.usado = performance.now()
    if (!this.ok || this.fechado) return
    const novo = Math.max(0, t)
    // Para que lado o mouse anda (para trás, vale encher o trecho anterior).
    if (this.alvo != null && Math.abs(novo - this.alvo) > 1e-6) this.paraTras = novo < this.alvo
    this.alvo = novo
    this.#acordar()
    if (!this.rodando) this.#rodar()
  }

  /** Tocando: solta o decodificador (o <video> dá conta). */
  descansar() {
    this.alvo = null
    this.#acordar()
  }

  fechar() {
    this.fechado = true
    this.alvo = null
    this.#acordar()
  }

  #acordar() {
    const a = this.acordar
    this.acordar = null
    a?.()
  }

  #esperar() {
    return new Promise((ok) => {
      this.acordar = ok
    })
  }

  /**
   * Espera o próximo pedido; se ele demora, solta o decodificador. Um decodificador
   * aberto segura quadros na placa de vídeo, e o <video> (que vai buscar o ponto
   * quando o mouse para) fica sem eles: não mostra o quadro novo ou trava buscando.
   */
  async #esperarOuSoltar() {
    let veio = false
    const pedido = this.#esperar().then(() => {
      veio = true
    })
    await Promise.race([pedido, new Promise((ok) => setTimeout(ok, SOLTAR))])
    if (veio) return
    await this.#largar()
    await pedido
  }

  /** Recomeça a decodificar em `ini` (do quadro-chave anterior). */
  async #comecar(ini) {
    await this.#largar()
    this.ini = ini
    this.desdeInicio = 0
    this.it = this.sink.samples(ini)[Symbol.asyncIterator]()
  }

  async #largar() {
    const it = this.it
    this.it = null
    this.pos = -Infinity
    await it?.return?.().catch(() => {})
  }

  async #rodar() {
    this.rodando = true
    try {
      if (!(await this.abrir())) return
      let recomecou = false
      let adiante = 0
      while (!this.fechado) {
        const alvo = this.alvo
        if (alvo == null) break
        const temAlvo = this.ganchos.guardado(alvo)
        const antes = Math.max(0, alvo - FOLGA)
        // O iterador atual ainda vai passar pelo trecho logo antes do ponto?
        const enchendo = this.it && this.ini <= antes + 1e-6 && this.pos < alvo
        const seguir = this.it && alvo >= this.pos - 1e-6 && alvo - this.pos < 2
        if (temAlvo) {
          // Já guardado (o dono mostra). Se falta o trecho logo antes, enche para trás antes de
          // o mouse chegar lá — já indo para trás, ou de folga (o ponto e uns quadros adiante
          // prontos); se o iterador atual começou antes desse trecho, ele passa ou já passou
          // por lá. Senão adianta uns quadros e espera.
          // (Uma vez por ponto: com muitos quadros por segundo a memória pode não caber o trecho.)
          if ((this.paraTras || adiante >= ADIANTE) && this.encheuPara !== alvo && !this.ganchos.coberto(antes, alvo) && !(this.it && this.ini <= antes + 1e-6)) {
            // Do quadro-chave logo antes do trecho (o mínimo a decodificar para cobri-lo).
            this.encheuPara = alvo
            await this.#comecar(this.#chaveAte(antes) ?? Math.max(0, alvo - ANTES - FOLGA))
            recomecou = true
          } else if (!enchendo && (!seguir || adiante >= ADIANTE)) {
            await this.#esperarOuSoltar()
            adiante = 0
            continue
          }
        } else if (!seguir) {
          // Ponto novo: decodifica do quadro-chave anterior até ele (o caminho já fica
          // guardado, sem custo a mais); o trecho de antes do quadro-chave, se o mouse
          // for para trás, vem depois (acima).
          await this.#comecar(this.#chaveAte(alvo) ?? alvo)
          recomecou = true
        } else if (alvo - this.pos > SALTO) {
          // Muito atrás do mouse (arrasto rápido para a frente): se há um quadro-chave no
          // caminho, começa nele — os quadros dali em diante também são caminho, aparecem.
          const k = this.#chaveAte(alvo)
          if (k != null && k > this.pos + 1e-6) {
            await this.#comecar(k)
            recomecou = false
          }
        }
        const r = await this.it.next()
        if (this.fechado) {
          r.value?.close()
          break
        }
        if (r.done) {
          // Fim do arquivo: o último quadro já foi entregue; espera outro ponto.
          this.it = null
          this.pos = Infinity
          if (this.alvo === alvo) await this.#esperar()
          continue
        }
        const s = r.value
        this.pos = s.timestamp
        const agora = this.alvo ?? alvo
        const cobre = s.timestamp <= agora + 1e-6 && agora < s.timestamp + (s.duration || 1 / 30) - 1e-6
        // Seguindo para a frente, os quadros do caminho também aparecem (a imagem anda
        // junto com o mouse); depois de recomeçar, só o do ponto (senão pisca o passado).
        const mostrar = cobre || (!recomecou && s.timestamp < agora)
        try {
          this.desdeInicio += 1
          this.ganchos.aoQuadro(s, mostrar, cobre || this.desdeInicio <= CONFERIR)
        } finally {
          s.close()
        }
        if (cobre) recomecou = false
        // (Uns quadros além do ponto já prontos: o topo do laço decide se enche para trás ou espera.)
        if (s.timestamp > agora + 1e-6) adiante += 1
        else adiante = 0
      }
    } catch (e) {
      console.warn('Arrasto: não deu para decodificar', e)
      this.ok = false
    } finally {
      await this.#largar()
      this.rodando = false
      if (this.fechado) this.input?.dispose?.()
      else if (this.alvo != null && this.ok) this.#rodar()
    }
  }
}

const VERTICE = `#version 300 es
in vec2 p;
out vec2 uv;
uniform int rot;
uniform bool inv;
void main() {
  vec2 d = vec2((p.x + 1.0) * 0.5, (1.0 - p.y) * 0.5);
  vec2 s = d;
  if (rot == 1) s = vec2(d.y, 1.0 - d.x);
  else if (rot == 2) s = vec2(1.0 - d.x, 1.0 - d.y);
  else if (rot == 3) s = vec2(1.0 - d.y, d.x);
  if (inv) s.y = 1.0 - s.y;
  uv = s;
  gl_Position = vec4(p, 0.0, 1.0);
}`
const FRAGMENTO = `#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D t;
out vec4 cor;
void main() { cor = vec4(texture(t, uv).rgb, 1.0); }`

/** Canvas WebGL que mostra os quadros do arrasto, com memória por arquivo. */
export class TelaDoArrasto {
  /** Cria a tela, ou devolve null se o navegador não tem WebGL2. */
  static criar() {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true })
    if (!gl) return null
    try {
      return new TelaDoArrasto(canvas, gl)
    } catch (e) {
      console.warn('Arrasto: sem WebGL', e)
      return null
    }
  }

  constructor(canvas, gl) {
    this.canvas = canvas
    this.gl = gl
    const sombra = (tipo, codigo) => {
      const s = gl.createShader(tipo)
      gl.shaderSource(s, codigo)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, sombra(gl.VERTEX_SHADER, VERTICE))
    gl.attachShader(prog, sombra(gl.FRAGMENT_SHADER, FRAGMENTO))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
    gl.useProgram(prog)
    this.uRot = gl.getUniformLocation(prog, 'rot')
    this.uInv = gl.getUniformLocation(prog, 'inv')
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    this.texQuadro = this.#textura()
    this.fbo = gl.createFramebuffer()
    this.guardados = new Map() // arquivo (chave) → Map(ts em µs → { ts, dur, tex, w, h })
    this.mostrado = null // { chave, ts, dur }
  }

  #textura() {
    const gl = this.gl
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return tex
  }

  #desenhar(tex, rot, inv, w, h) {
    const gl = this.gl
    gl.viewport(0, 0, w, h)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(this.uRot, rot)
    gl.uniform1i(this.uInv, inv ? 1 : 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  /** Recebe um quadro decodificado: guarda uma cópia pequena e, se pedido, mostra inteiro. */
  receber(chave, s, mostrar, alvo, conferir = true) {
    const gl = this.gl
    const dw = s.displayWidth
    const dh = s.displayHeight
    const rot = (((Math.round((s.rotation || 0) / 90) % 4) + 4) % 4)
    // Cópia pequena, já em pé (a rotação aplicada), para voltar sem decodificar.
    let mapa = this.guardados.get(chave)
    if (!mapa) this.guardados.set(chave, (mapa = new Map()))
    const k = Math.min(1, LADO_GUARDADO / Math.max(dw, dh))
    const w = Math.max(1, Math.round(dw * k))
    const h = Math.max(1, Math.round(dh * k))
    const id = Math.round(s.timestamp * 1e6)
    let g = mapa.get(id)
    if (!g || g.w !== w || g.h !== h) {
      if (g) gl.deleteTexture(g.tex)
      const tex = this.#textura()
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      g = { ts: s.timestamp, dur: s.duration || 1 / 30, tex, w, h }
      mapa.set(id, g)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.tex, 0)
    // No Firefox, logo depois de o decodificador recomeçar, às vezes o quadro decodificado
    // no hardware chega ao WebGL antes de a placa terminar de escrevê-lo, e sai todo preto.
    // Nesses quadros (`conferir`; os outros, ao aparecer — mostrarGuardado), confere uma linha da cópia e, se veio toda preta, envia
    // de novo (um quadro preto de verdade passa na 3ª vez). Conferir obriga a esperar a
    // placa, por isso não é feito em todo quadro.
    g.conferido = conferir
    for (let tentativa = 0; tentativa < (conferir ? 3 : 1); tentativa += 1) {
      const quadro = s.toVideoFrame()
      try {
        gl.bindTexture(gl.TEXTURE_2D, this.texQuadro)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, quadro)
      } finally {
        quadro.close()
      }
      this.#desenhar(this.texQuadro, rot, false, w, h)
      if (!conferir || !this.#preto(w, h)) break
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    this.#aparar(mapa, alvo ?? s.timestamp)
    if (mostrar) {
      const kc = Math.min(1, 1920 / Math.max(dw, dh))
      this.#tamanho(Math.round(dw * kc), Math.round(dh * kc))
      this.#desenhar(this.texQuadro, rot, false, this.canvas.width, this.canvas.height)
      this.mostrado = { chave, ts: g.ts, dur: g.dur }
      this.canvas.dataset.ts = g.ts
    }
  }

  /** A linha do meio do quadro preso ao framebuffer é toda preta? */
  #preto(w, h) {
    const gl = this.gl
    const n = w * 4
    if (!this.linha || this.linha.length < n) this.linha = new Uint8Array(n)
    gl.readPixels(0, h >> 1, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.linha)
    for (let i = 0; i < n; i += 4) if (this.linha[i] | this.linha[i + 1] | this.linha[i + 2]) return false
    return true
  }

  /** Mantém só os guardados mais perto do ponto. */
  #aparar(mapa, alvo) {
    if (mapa.size <= MAX_GUARDADOS) return
    const longe = [...mapa.entries()].sort((a, b) => Math.abs(b[1].ts - alvo) - Math.abs(a[1].ts - alvo))
    for (const [id, g] of longe.slice(0, mapa.size - MAX_GUARDADOS)) {
      this.gl.deleteTexture(g.tex)
      mapa.delete(id)
    }
  }

  #tamanho(w, h) {
    if (this.canvas.width !== w) this.canvas.width = w
    if (this.canvas.height !== h) this.canvas.height = h
  }

  /** Os guardados cobrem o trecho [de, ate] sem buraco? */
  coberto(chave, de, ate) {
    const mapa = this.guardados.get(chave)
    if (!mapa) return false
    const lista = [...mapa.values()].filter((g) => g.ts + g.dur > de + 1e-6 && g.ts <= ate + 1e-6).sort((a, b) => a.ts - b.ts)
    // (No começo do arquivo o primeiro quadro nem sempre começa em 0.)
    if (!lista.length || lista[0].ts > Math.max(de, 0.1) + 1e-6) return false
    for (let i = 1; i < lista.length; i += 1) if (lista[i].ts - (lista[i - 1].ts + lista[i - 1].dur) > lista[i - 1].dur / 2) return false
    const ult = lista[lista.length - 1]
    return ult.ts + ult.dur >= ate - 1e-6
  }

  /** O quadro guardado que cobre `t` (o último com início ≤ t), ou null. */
  quadroEm(chave, t) {
    const mapa = this.guardados.get(chave)
    if (!mapa) return null
    for (const g of mapa.values()) if (g.ts <= t + 1e-6 && t < g.ts + g.dur - 1e-6) return g
    return null
  }

  /** Mostra o quadro guardado `g` (se já não é o da tela). Falso se a cópia saiu preta (é descartada). */
  mostrarGuardado(chave, g) {
    const m = this.mostrado
    if (m && m.chave === chave && Math.abs(m.ts - g.ts) < 1e-6) return true
    if (!g.conferido) {
      const gl = this.gl
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.tex, 0)
      const preto = this.#preto(g.w, g.h)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      if (preto) {
        // Provavelmente o quadro que chegou antes da hora: decodifica de novo.
        gl.deleteTexture(g.tex)
        this.guardados.get(chave)?.delete(Math.round(g.ts * 1e6))
        return false
      }
      g.conferido = true
    }
    if (!this.canvas.width || this.canvas.width < 2) this.#tamanho(g.w, g.h)
    this.#desenhar(g.tex, 0, true, this.canvas.width, this.canvas.height)
    this.mostrado = { chave, ts: g.ts, dur: g.dur }
    this.canvas.dataset.ts = g.ts // o quadro na tela (os testes conferem)
    return true
  }

  esquecer(chave) {
    const mapa = this.guardados.get(chave)
    if (!mapa) return
    for (const g of mapa.values()) this.gl.deleteTexture(g.tex)
    this.guardados.delete(chave)
    if (this.mostrado?.chave === chave) this.mostrado = null
  }

  descartar() {
    for (const chave of [...this.guardados.keys()]) this.esquecer(chave)
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
