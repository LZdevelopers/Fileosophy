/**
 * O som do projeto, montado pelo ffmpeg (o mesmo motor do editor de áudio
 * e das ferramentas de áudio do site): cada trecho com corte, reverso,
 * velocidade (constante ou em curva, mantendo ou não o tom), volume (e o
 * volume por trecho), tratamento (ruído, voz, graves/médios/agudos, eco),
 * fades e ducking; depois a mixagem, o tratamento geral e a normalização.
 *
 * O resultado serve à exportação (codificado em AAC, Opus, Vorbis ou MP3) e à
 * prévia (WAV): o que se ouve antes de exportar é o mesmo arquivo.
 */
import { executarFfmpeg } from '../../../motores/ffmpeg'
import { filtroVelocidadeAudio } from '../../../motores/midia'
import { extensaoDe } from '../../../nucleo/arquivos'
import { ErroAmigavel } from '../../../nucleo/tarefa'
import { t } from '../../../i18n/index.js'
import { PADRAO_AUDIO, PADRAO_SOM, duracaoClipe, duracaoPrincipal, duracaoTotal, iniciosNaLinha, velocidadeNaCurva } from '../_projeto'

const fixo = (n) => Number((Number.isFinite(n) ? n : 0).toFixed(4))
const TAXA = 48000
const FORMATO = `aresample=${TAXA},aformat=sample_fmts=fltp:channel_layouts=stereo`

export const CODECS_AUDIO = {
  aac: { rotulo: 'AAC', args: (k) => ['-c:a', 'aac', '-b:a', `${k}k`], saida: 'som.m4a', mime: 'audio/mp4' },
  opus: { rotulo: 'Opus', args: (k) => ['-c:a', 'libopus', '-b:a', `${Math.min(k, 256)}k`], saida: 'som.webm', mime: 'audio/webm' },
  vorbis: { rotulo: 'Vorbis', args: (k) => ['-c:a', 'libvorbis', '-b:a', `${k}k`], saida: 'som.webm', mime: 'audio/webm' },
  mp3: { rotulo: 'MP3', args: (k) => ['-c:a', 'libmp3lame', '-b:a', `${k}k`], saida: 'som.mp3', mime: 'audio/mpeg' },
  wav: { rotulo: 'WAV', args: () => ['-c:a', 'pcm_s16le'], saida: 'som.wav', mime: 'audio/wav' },
}

/** Velocidade constante no áudio: mantendo o tom (atempo) ou como fita (tom muda junto). */
function velocidade(v, manterTom) {
  if (Math.abs(v - 1) < 1e-4) return ''
  return manterTom === false ? `asetrate=${Math.round(TAXA * v)},aresample=${TAXA}` : filtroVelocidadeAudio(v)
}

/** Tratamento de um trecho (ou do som geral). */
export function filtrosDoSom(bruto) {
  const s = { ...PADRAO_SOM, ...bruto }
  const f = []
  if (s.ruido && s.ruido !== 'nao') f.push('highpass=f=80', `afftdn=nr=${{ leve: 10, medio: 18, forte: 28 }[s.ruido] ?? 12}:nf=-42:tn=1`)
  if (s.voz) f.push('equalizer=f=250:t=q:w=1.2:g=-2', 'equalizer=f=3500:t=q:w=1.2:g=3', 'acompressor=threshold=-20dB:ratio=3:attack=15:release=250:makeup=2')
  if (s.graves) f.push(`bass=g=${fixo(s.graves)}:f=110:w=0.6`)
  if (s.medios) f.push(`equalizer=f=1000:t=q:w=0.9:g=${fixo(s.medios)}`)
  if (s.agudos) f.push(`treble=g=${fixo(s.agudos)}:f=6000:w=0.6`)
  if (s.eco > 0) f.push(`aecho=0.8:${fixo(0.4 + 0.4 * s.eco)}:${Math.round(60 + 340 * s.eco)}:${fixo(0.25 + 0.4 * s.eco)}`)
  return f
}

/**
 * Volume por trecho (pontos { t, v } em segundos do item na linha do tempo,
 * ligados em linha reta) como expressão do ffmpeg.
 */
function exprEnvelope(pontos, base) {
  const ps = [...(pontos ?? [])].filter((x) => Number.isFinite(x?.t) && Number.isFinite(x?.v)).sort((a, b) => a.t - b.t)
  if (!ps.length) return null
  let e = fixo(ps[ps.length - 1].v * base)
  for (let i = ps.length - 2; i >= 0; i -= 1) {
    const a = ps[i]
    const b = ps[i + 1]
    const inc = (b.v - a.v) / Math.max(1e-6, b.t - a.t)
    e = `if(lt(t,${fixo(b.t)}),${fixo(a.v * base)}+${fixo(inc * base)}*(t-${fixo(a.t)}),${e})`
  }
  return `if(lt(t,${fixo(ps[0].t)}),${fixo(ps[0].v * base)},${e})`
}

/** Volume no instante s (segundos do item), com o envelope — a prévia usa a mesma conta. */
export function volumeNoEnvelope(pontos, s) {
  const ps = [...(pontos ?? [])].sort((a, b) => a.t - b.t)
  if (!ps.length) return 1
  if (s <= ps[0].t) return ps[0].v
  for (let i = 1; i < ps.length; i += 1) {
    if (s <= ps[i].t) {
      const a = ps[i - 1]
      const b = ps[i]
      return a.v + ((b.v - a.v) * (s - a.t)) / Math.max(1e-6, b.t - a.t)
    }
  }
  return ps[ps.length - 1].v
}

/**
 * Monta o filter_complex. Devolve { entradas, args, saida (rótulo final), T }
 * ou null quando o projeto não tem som nenhum.
 */
export function montarSom(p, fontes) {
  const T = duracaoTotal(p)
  const entradas = new Map()
  const args = []
  const f = []
  let n = 0
  const nomeNoFs = (id) => `f${id}.${extensaoDe(fontes[id].arquivo.name) || 'bin'}`
  const entrada = (id, antes) => {
    const nome = nomeNoFs(id)
    if (!entradas.has(nome)) entradas.set(nome, fontes[id].arquivo)
    args.push(...antes, '-i', nome)
    return n++
  }
  const vozes = [] // som do vídeo e narração (o que abaixa a música com ducking)
  const outros = []
  const comDucking = []
  let rotulo = 0
  const novo = () => `s${rotulo++}`

  /**
   * Um trecho: [corte, corte+len] do arquivo, que vira `dur` segundos na linha
   * (velocidade v, ou curva), começando em `inicio` (linha do tempo).
   */
  const trecho = ({ id, corte, len, dur, inicio, v = 1, curva = null, reverso = false, manterTom = true, volume = 1, envelope = null, som = null, fadeIn = 0, fadeOut = 0, repetir = false }) => {
    const fonte = fontes[id]
    if (!fonte || !(dur > 0.01) || !(volume > 0)) return null
    const durFonte = fonte.duracao || Infinity
    const k = repetir ? entrada(id, ['-stream_loop', '-1']) : entrada(id, [...(corte > 0.001 ? ['-ss', String(fixo(corte))] : []), '-t', String(fixo(Math.min(len, durFonte - corte) + 0.25))])
    const cadeia = []
    if (repetir) cadeia.push(`atrim=start=${fixo(corte)}:end=${fixo(corte + len)}`)
    else cadeia.push(`atrim=0:${fixo(len)}`)
    cadeia.push('asetpts=PTS-STARTPTS', FORMATO)
    if (reverso) cadeia.push('areverse')
    let saida
    if (curva) {
      // Curva de velocidade: o trecho em pedaços, cada um com a velocidade média dele.
      const N = 16
      const base = novo()
      f.push(`[${k}:a]${cadeia.join(',')},asplit=${N}${Array.from({ length: N }, (_, j) => `[${base}p${j}]`).join('')}`)
      const partes = []
      for (let j = 0; j < N; j += 1) {
        const u0 = j / N
        const u1 = (j + 1) / N
        // Velocidade média do pedaço = trecho / tempo na linha (Simpson)
        // (a curva vale na ordem em que o trecho toca, com ou sem reverso — igual à imagem)
        const w = (u) => 1 / velocidadeNaCurva(curva, u)
        const tempo = ((u1 - u0) / 6) * (w(u0) + 4 * w((u0 + u1) / 2) + w(u1))
        const vj = (u1 - u0) / Math.max(1e-6, tempo)
        const vel = velocidade(vj, manterTom)
        f.push(`[${base}p${j}]atrim=${fixo(u0 * len)}:${fixo(u1 * len)},asetpts=PTS-STARTPTS${vel ? `,${vel}` : ''}[${base}q${j}]`)
        partes.push(`[${base}q${j}]`)
      }
      saida = novo()
      f.push(`${partes.join('')}concat=n=${N}:v=0:a=1[${saida}]`)
    } else {
      const vel = velocidade(v, manterTom)
      if (vel) cadeia.push(vel)
      saida = novo()
      f.push(`[${k}:a]${cadeia.join(',')}[${saida}]`)
    }
    const fim = []
    // Duração exata na linha (atempo arredonda): completa com silêncio e corta.
    fim.push(`apad=whole_dur=${fixo(dur)}`, `atrim=0:${fixo(dur)}`, 'asetpts=PTS-STARTPTS')
    const env = exprEnvelope(envelope, volume)
    fim.push(env ? `volume='${env}':eval=frame` : `volume=${fixo(volume)}`)
    fim.push(...filtrosDoSom(som))
    if (fadeIn > 0) fim.push(`afade=t=in:st=0:d=${fixo(Math.min(fadeIn, dur))}`)
    if (fadeOut > 0) fim.push(`afade=t=out:st=${fixo(Math.max(0, dur - fadeOut))}:d=${fixo(Math.min(fadeOut, dur))}`)
    const atraso = Math.round(inicio * 1000)
    if (atraso > 0) fim.push(`adelay=${atraso}:all=1`)
    const pronto = novo()
    f.push(`[${saida}]${fim.join(',')}[${pronto}]`)
    return `[${pronto}]`
  }

  // 1. Trilha principal: o som de cada clipe (com crossfade nas transições).
  if (!p.principal?.muda) {
    const inicios = iniciosNaLinha(p)
    p.clipes.forEach((c, i) => {
      const fonte = fontes[c.fonte]
      if (fonte?.tipo !== 'video' || !fonte.temAudio || c.mudo) return
      const dur = duracaoClipe(c)
      const antes = i > 0 && p.clipes[i - 1].transicao?.tipo ? Math.min(p.clipes[i - 1].transicao.dur ?? 0.8, duracaoClipe(p.clipes[i - 1]) / 2, dur / 2) : 0
      const depois = c.transicao?.tipo && p.clipes[i + 1] ? Math.min(c.transicao.dur ?? 0.8, dur / 2, duracaoClipe(p.clipes[i + 1]) / 2) : 0
      const s = trecho({
        id: c.fonte,
        corte: c.inicio,
        len: c.fim - c.inicio,
        dur,
        inicio: inicios[i],
        v: c.velocidade || 1,
        curva: Array.isArray(c.curva) && c.curva.length > 1 ? c.curva : null,
        reverso: c.reverso,
        manterTom: c.manterTom !== false,
        volume: c.volume ?? 1,
        envelope: c.envelope,
        som: c.som,
        fadeIn: Math.max(antes, c.fadeIn ?? 0),
        fadeOut: Math.max(depois, c.fadeOut ?? 0),
      })
      if (s) vozes.push(s)
    })
  }

  // 2. Camadas de vídeo com som e os itens das trilhas de áudio.
  const mudas = new Set(p.trilhas.filter((tr) => tr.muda).map((tr) => tr.id))
  for (const c of p.camadas) {
    if (mudas.has(c.trilha) || c.mudo) continue
    const fonte = fontes[c.fonte]
    if (!fonte) continue
    if (c.tipo === 'video' ? !(fonte.temAudio && (c.volume ?? 0) > 0) : c.tipo !== 'audio') continue
    const dur = Math.max(0, Math.min(c.fim, T) - c.inicio)
    const v = c.velocidade || 1
    const corte = c.corte ?? 0
    const len = dur * v
    const s = trecho({ id: c.fonte, corte, len, dur, inicio: c.inicio, v, reverso: c.reverso, manterTom: c.manterTom !== false, volume: c.volume ?? 1, envelope: c.envelope, som: c.som, fadeIn: c.fadeIn ?? 0, fadeOut: c.fadeOut ?? 0, repetir: Boolean(c.repetir) && len > (fonte.duracao ?? Infinity) - corte })
    if (!s) continue
    const papel = p.trilhas.find((tr) => tr.id === c.trilha)?.papel
    if (papel === 'narracao' || c.tipo === 'video') vozes.push(s)
    else if (c.ducking) comDucking.push(s)
    else outros.push(s)
  }

  if (!vozes.length && !outros.length && !comDucking.length) return null

  // 3. Ducking: a música abaixa sozinha quando há fala/som do vídeo.
  const partes = []
  if (comDucking.length && vozes.length) {
    const voz = novo()
    f.push(`${vozes.join('')}amix=inputs=${vozes.length}:duration=longest:dropout_transition=0:normalize=0,asplit=${comDucking.length + 1}[${voz}m]${comDucking.map((_, j) => `[${voz}k${j}]`).join('')}`)
    partes.push(`[${voz}m]`)
    comDucking.forEach((s, j) => {
      const d = novo()
      f.push(`${s}[${voz}k${j}]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[${d}]`)
      partes.push(`[${d}]`)
    })
  } else partes.push(...vozes, ...comDucking)
  partes.push(...outros)

  // 4. Mixagem, som geral, fades e normalização; duração exata do vídeo.
  const au = { ...PADRAO_AUDIO, ...p.audio }
  const geral = []
  const vol = au.mudo ? 0 : au.volume
  if (Math.abs(vol - 1) > 1e-4) geral.push(`volume=${fixo(vol)}`)
  geral.push(...filtrosDoSom({ ruido: au.ruido, voz: au.voz, graves: au.graves, medios: au.medios, agudos: au.agudos }))
  const somIn = Math.max(p.fadeIn ?? 0, au.fadeIn ?? 0)
  const somOut = Math.max(p.fadeOut ?? 0, au.fadeOut ?? 0)
  if (somIn) geral.push(`afade=t=in:st=0:d=${fixo(somIn)}`)
  if (somOut) geral.push(`afade=t=out:st=${fixo(Math.max(0, T - somOut))}:d=${fixo(somOut)}`)
  if (au.normalizar && au.normalizar !== 'nao') geral.push(`loudnorm=I=${au.normalizar === 'podcast' ? -16 : -14}:TP=-1.5:LRA=11`, FORMATO)
  geral.push(`apad=whole_dur=${fixo(T)}`, `atrim=0:${fixo(T)}`)
  const mix = partes.length > 1 ? `${partes.join('')}amix=inputs=${partes.length}:duration=longest:dropout_transition=0:normalize=0,` : `${partes[0]}`
  f.push(`${mix}${partes.length > 1 ? '' : 'anull,'}${geral.join(',')}[somfinal]`)
  return { entradas, args, filtro: f.join(';'), saida: '[somfinal]', T }
}

/**
 * Gera o som do projeto. codec: aac | opus | vorbis | mp3 | wav. Devolve
 * { dados (Uint8Array), nome, mime } ou null (projeto sem som).
 */
export async function gerarSom(p, fontes, { codec = 'aac', kbps = 160, progresso, sinal, rotulo = t('Mixando o áudio') } = {}) {
  const m = montarSom(p, fontes)
  if (!m) return null
  const cod = CODECS_AUDIO[codec] ?? CODECS_AUDIO.aac
  const dados = await executarFfmpeg({
    entradas: [...m.entradas].map(([nome, dados]) => ({ nome, dados })),
    args: [...m.args, '-filter_complex', m.filtro, '-map', m.saida, '-t', String(fixo(m.T)), '-ar', String(TAXA), '-ac', '2', ...cod.args(kbps)],
    saida: cod.saida,
    duracao: m.T,
    aoProgredir: progresso,
    sinal,
    rotulo,
  }).catch((erro) => {
    if (erro?.name === 'AbortError') throw erro
    if (erro instanceof ErroAmigavel) throw erro
    console.error(erro?.log ?? erro)
    throw new ErroAmigavel(t('Não foi possível montar o áudio do vídeo. Algum arquivo de som pode estar corrompido.'))
  })
  return { dados, nome: cod.saida, mime: cod.mime }
}

/** "Assinatura" do som do projeto: muda quando algo que afeta o áudio muda (para refazer a prévia tratada). */
export function assinaturaDoSom(p) {
  return JSON.stringify([
    p.clipes.map((c) => [c.fonte, c.inicio, c.fim, c.velocidade, c.curva, c.reverso, c.manterTom, c.volume, c.mudo, c.envelope, c.som, c.fadeIn, c.fadeOut, c.transicao?.tipo, c.transicao?.dur]),
    p.camadas.filter((c) => c.tipo === 'audio' || c.tipo === 'video').map((c) => [c.fonte, c.trilha, c.inicio, c.fim, c.corte, c.velocidade, c.reverso, c.manterTom, c.volume, c.mudo, c.envelope, c.som, c.fadeIn, c.fadeOut, c.repetir, c.ducking]),
    p.trilhas.map((tr) => tr.muda),
    p.principal?.muda,
    p.audio,
    p.fadeIn,
    p.fadeOut,
    duracaoPrincipal(p),
  ])
}
