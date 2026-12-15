import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AvisoRecuperado } from '../../componentes/editor/AvisoRecuperado'
import { Icone } from '../../componentes/Icone'
import { Resultados } from '../../componentes/ferramenta/Resultados'
import { DialogoBaixar, NomeEditavel, OpcoesCartoes } from '../../componentes/ferramenta/Baixar'
import { MenuContexto } from '../../componentes/editor/MenuContexto'
import { OpcoesSaidaAudio, estimarBytesAudio } from './_comum'
import { Aviso, Botao, Progresso, Segmentado, SeloCategoria } from '../../componentes/ui'
import { DESCRICAO_AUDIO, EXTENSOES_AUDIO, EXTENSOES_VIDEO, FORMATOS_AUDIO, processarAudio } from '../../motores/midia'
import { extensaoDe, formatarBytes, formatarDuracao, semExtensao } from '../../nucleo/arquivos'
import { useTarefa } from '../../nucleo/tarefa'
import { BotaoAcao, CampoTempo, tempo, useHistorico } from '../../componentes/editor/Comum'
import { useAlturaDaTela } from '../../nucleo/altura'
import { useEmEdicao } from '../../nucleo/edicao'
import { receber } from '../../nucleo/entrega'
import { BotaoSalvarSair } from '../../componentes/editor/SalvarSair'
import { useProjeto, useProjetoSalvo } from '../../nucleo/projetos'
import { apagarTudo, guardar, ler } from '../../nucleo/rascunho'
import { usePrefixoSalvo } from '../../nucleo/salvo'
import { useRota } from '../../nucleo/roteador'
import { abrirPorCaminho } from '../catalogo'
import { ContextoTopicos } from '../imagem/_editor/painel'
import { TAXA } from './_editor/dsp.js'
import { analisar, decodificar, picoNaFonte, silenciosNaFonte } from './_editor/fontes.js'
import { EscritorWav } from './_editor/medidas.js'
import { CORES, Linha, PPS_MAX, PPS_MIN } from './_editor/linha.jsx'
import { PainelFerramenta } from './_editor/paineis.jsx'
import {
  clipesDaFaixa,
  colarTrecho,
  comprimento,
  converterAntigo,
  copiarTrecho,
  dividir,
  duplicarClipe,
  duplicarFaixa,
  duracaoProjeto,
  fimDe,
  fontesUsadas,
  inserirEspaco,
  mudarClipe,
  mudarFaixa,
  nomeGravacao,
  novaFaixa,
  novoClipe,
  novoId,
  novoProjeto,
  removerFaixa,
  removerTrecho,
} from './_editor/projeto.js'
import { m, t, tagIdioma, tc, tn } from '../../i18n/index.js'

/*
 * Editor de áudio multipista. O som é decodificado a 44,1 kHz e entregue a um
 * worker (motor próprio: mixagem, efeitos, tempo/tom) que alimenta um
 * AudioWorklet — a prévia e o arquivo final saem do MESMO código. Tudo no
 * aparelho da pessoa.
 */

const ACEITOS = [...EXTENSOES_AUDIO, ...EXTENSOES_VIDEO]
/** "parte 2" antes de "parte 10". */
const ordemNatural = (a, b) => a.name.localeCompare(b.name, tagIdioma(), { numeric: true, sensitivity: 'base' })
const ALTURAS = [56, 72, 96, 128, 168]
const AMPLIAR = [1, 2, 4, 8]
const EPS = 1e-4

const GRUPOS = [
  {
    id: 'editar',
    rotulo: m('Editar'),
    itens: [
      { id: 'editar', rotulo: m('Editar'), icone: 'cortar', dica: m('Cortar, copiar, colar, dividir, juntar e silêncio') },
      { id: 'volume', rotulo: m('Volume'), icone: 'volume', dica: m('Ganho, fades, crossfade e normalizar') },
      { id: 'tempo', rotulo: m('Tempo e tom'), icone: 'velocidade', dica: m('Velocidade, duração e tom, independentes') },
    ],
  },
  {
    id: 'efeitos',
    rotulo: m('Efeitos'),
    itens: [
      { id: 'voz', rotulo: m('Voz'), icone: 'microfoneVoz', dica: m('Efeitos e presets de voz') },
      { id: 'efeitos', rotulo: m('Efeitos'), icone: 'efeitos', dica: m('Biblioteca de efeitos e a cadeia') },
      { id: 'eq', rotulo: m('EQ'), icone: 'equalizador', dica: m('Equalizador visual') },
      { id: 'limpeza', rotulo: m('Limpeza'), icone: 'vassoura', dica: m('Ruído, zumbido, cliques e picos') },
    ],
  },
  {
    id: 'criar',
    rotulo: m('Criar'),
    itens: [
      { id: 'gravar', rotulo: m('Gravar'), icone: 'microfone', dica: m('Gravar do microfone') },
      { id: 'faixas', rotulo: m('Mixer'), icone: 'faixas', dica: m('Faixas: volume, pan, mudo e solo') },
    ],
  },
]

/** Prévia do projeto ("Meus projetos"): as faixas com a forma de onda. */
function gerarPrevia(projeto, fontes) {
  const W = 640
  const H = 480
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#121216'
  ctx.fillRect(0, 0, W, H)
  const total = Math.max(1, duracaoProjeto(projeto))
  const faixas = projeto.faixas.filter((f) => projeto.clipes.some((cl) => cl.faixa === f.id))
  const n = Math.max(1, faixas.length)
  const alt = (H - 40) / n
  faixas.forEach((f, i) => {
    const y = 20 + i * alt
    ctx.fillStyle = CORES[f.cor % CORES.length]
    for (const cl of clipesDaFaixa(projeto, f.id)) {
      const a = fontes.get(cl.fonte)?.analise
      if (!a) continue
      const nv = a.niveis[a.niveis.length - 1]
      const x0 = (cl.inicio / total) * W
      const x1 = (fimDe(cl) / total) * W
      for (let x = Math.floor(x0); x < x1; x += 3) {
        const t = ((x - x0) / Math.max(1, x1 - x0)) * cl.dur
        const s = cl.inverter ? cl.de + cl.dur - t : cl.de + t
        const k = Math.floor((s * TAXA) / nv.porColuna)
        const v = Math.max(-(nv.min[k] ?? 0), nv.max[k] ?? 0) / 32767
        const h = Math.max(2, v * alt * 0.85 * 10 ** (cl.ganho / 20))
        ctx.fillRect(x, y + alt / 2 - h / 2, 2, h)
      }
    }
  })
  return c
}

/** Grava as amostras em WAV (para guardar as gravações no rascunho). */
function wavDe(canais, frames) {
  const w = new EscritorWav({ taxa: TAXA, bits: 24, canais: canais.length })
  const B = 65536
  for (let i = 0; i < frames; i += B) {
    const n = Math.min(B, frames - i)
    const L = canais[0].subarray(i, i + n)
    const R = (canais[1] ?? canais[0]).subarray(i, i + n)
    w.escrever(L, R, n)
  }
  return w.blob()
}

const mensagemErro = (e) => e?.mensagem ?? (e?.name === 'EncodingError' ? t('Não foi possível ler este arquivo. Ele pode estar corrompido ou não ter áudio.') : t('Não foi possível abrir este arquivo.'))

function Editor({ inicial, aoDescartarSalvo, pronto = true }) {
  const pre = usePrefixoSalvo('audio:')
  const projetoSalvo = useProjeto()
  const raiz = useRef(null)
  const altura = useAlturaDaTela(raiz)
  const tarefa = useTarefa()

  const [projeto, setProjeto] = useState(null)
  const [fontes, setFontes] = useState(() => new Map())
  const fontesRef = useRef(fontes)
  fontesRef.current = fontes
  const [carregando, setCarregando] = useState(null) // { v, r }
  const [erro, setErro] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [nome, setNome] = useState(inicial?.nome ?? null)

  // Página do editor (/audio/trim, /audio/change-speed…): abre já na ferramenta e no tópico dela.
  const { caminho } = useRota()
  const [atalho] = useState(() => abrirPorCaminho(caminho))
  const [ferramenta, setFerramenta] = useState(atalho?.ferramenta ?? 'editar')
  const [topicos, setTopicos] = useState(() => atalho?.topicos ?? {})
  const ctxTopicos = useMemo(() => ({ ler: (k) => topicos[k], definir: (k, v) => setTopicos((atual) => ({ ...atual, [k]: v })) }), [topicos])

  const [vista, setVista] = useState({ inicio: 0, pps: 40 })
  const [sel, setSel] = useState(null)
  const [cursor, setCursor] = useState(0)
  const [clipeSel, setClipeSel] = useState(null)
  const [faixaSel, setFaixaSel] = useState(null)
  const [alturaFaixa, setAlturaFaixa] = useState(96)
  const [ampliar, setAmpliar] = useState(1)
  const [ima, setIma] = useState(true)
  const [repetir, setRepetir] = useState(false)
  const [ignorarEfeitos, setIgnorarEfeitos] = useState(false)
  const [tocando, setTocando] = useState(false)
  const [menu, setMenu] = useState(null)
  const [alvo, setAlvo] = useState('clipe')
  const [efAberto, setEfAberto] = useState(null)
  const [gravacao, setGravacao] = useState(null)
  const [baixando, setBaixando] = useState(null)
  const area = useRef(null) // o que foi copiado
  const [temCopia, setTemCopia] = useState(false)
  const largura = useRef(800)
  const cabeca = useRef({ el: null, posicionar: null })
  const relogio = useRef(null)
  const inicioTocar = useRef(0)

  const historico = useHistorico(projeto, setProjeto, Boolean(projeto))
  const projetoRef = useRef(projeto)
  projetoRef.current = projeto
  const vazio = !projeto || projeto.clipes.length === 0
  useEmEdicao(!vazio)
  const duracao = projeto ? duracaoProjeto(projeto) : 0
  const clipe = projeto?.clipes.find((c) => c.id === clipeSel) ?? null
  const faixa = projeto?.faixas.find((f) => f.id === faixaSel) ?? projeto?.faixas[0] ?? null
  const ocupado = tarefa.fase === 'processando' || Boolean(carregando) || Boolean(gravacao)

  /* ─── Motor ──────────────────────────────────────────────────────────── */
  const cliente = useRef(null)
  const montado = useRef(true)
  const [motorPronto, setMotorPronto] = useState(false)
  useEffect(() => {
    montado.current = true
    let c = null
    import('./_editor/cliente.js').then(({ ClienteAudio }) => {
      if (!montado.current) return
      c = new ClienteAudio()
      cliente.current = c
      setMotorPronto(true)
    })
    return () => {
      montado.current = false
      c?.encerrar()
      cliente.current = null
    }
  }, [])

  // O projeto vai para o motor a cada mudança (o motor só refaz o que mudou).
  useEffect(() => {
    if (motorPronto && projeto) cliente.current?.definirProjeto(projeto, { ignorarEfeitos })
  }, [projeto, ignorarEfeitos, motorPronto])

  /* ─── Fontes ─────────────────────────────────────────────────────────── */
  const usado = () => [...fontesRef.current.values()].reduce((s, f) => s + f.frames * f.nCanais * 4, 0)

  /** Registra uma fonte já decodificada: análise (onda), worker e rascunho. */
  const registrarFonte = (id, nomeFonte, canais, frames, blob, chave = 'fonte') => {
    if (!cliente.current) throw new Error('editor fechado')
    const analise = analisar(canais)
    const f = { id, nome: nomeFonte, duracao: frames / TAXA, frames, nCanais: canais.length, analise, chave }
    cliente.current.enviarFonte(id, canais, frames)
    if (blob && chave === 'fonte') guardar(`${pre}fonte:${id}`, blob)
    setFontes((m) => new Map(m).set(id, f))
    fontesRef.current = new Map(fontesRef.current).set(id, f)
    return f
  }

  /** Decodifica e registra vários arquivos (em sequência, com progresso). */
  const abrirArquivos = async (lista, aoCadaUm) => {
    const r = []
    for (let i = 0; i < lista.length; i += 1) {
      const { id, arquivo, chave, salvo } = lista[i]
      const rotulo = lista.length > 1 ? t('Lendo {n} de {total}', { n: i + 1, total: lista.length }) : t('Lendo o áudio')
      setCarregando({ v: null, r: rotulo })
      try {
        const d = await decodificar(arquivo, { usado: usado(), progresso: (v) => setCarregando({ v, r: rotulo }) })
        if (!montado.current) return r
        const f = registrarFonte(id, semExtensao(arquivo.name ?? t('Áudio')), d.canais, d.frames, salvo ? null : arquivo, chave)
        r.push(f)
        aoCadaUm?.(f)
      } catch (e) {
        console.error(e)
        setErro(arquivo.name ? t('“{nome}”: {erro}', { nome: arquivo.name, erro: mensagemErro(e) }) : mensagemErro(e))
      }
    }
    setCarregando(null)
    return r
  }

  // Ao abrir: decodifica as fontes salvas (ou a gravação recebida) e monta o projeto.
  useEffect(() => {
    if (!motorPronto || projeto || !pronto) return
    let vivo = true
    ;(async () => {
      const lista = inicial?.fontes ?? []
      const abertas = await abrirArquivos(lista)
      if (!vivo) return
      let p
      if (inicial?.projeto) {
        const ok = new Set(abertas.map((f) => f.id))
        p = { ...inicial.projeto, clipes: inicial.projeto.clipes.filter((c) => ok.has(c.fonte)) }
        if (!p.faixas.length) p.faixas = [novaFaixa(p)]
      } else if (inicial?.antigo) {
        // Projeto do editor antigo (um trecho só): vira clipes na faixa 1.
        const mapa = new Map(abertas.map((f) => [f.id, f]))
        const seq = abertas.map((f) => ({ id: f.id, duracao: f.duracao }))
        const silencios = (a, b) => {
          const o = inicial.antigo
          const r = []
          let off = 0
          for (const f of abertas) {
            const ia = Math.max(a, off) - off
            const ib = Math.min(b, off + f.duracao) - off
            if (ib > ia) for (const [x, y] of silenciosNaFonte(f.analise, ia, ib, { limiar: o.limiar ?? -45, modo: o.silencioOnde === 'tudo' ? 'tudo' : 'pontas', minimo: 0.5 })) r.push([x + off, y + off])
            off += f.duracao
          }
          return o.silencioOnde === 'tudo' ? r : r.filter(([x, y]) => x <= a + 0.05 || y >= b - 0.05)
        }
        const ganhoNormalizar = (a, b) => {
          let pico = 0
          let off = 0
          for (const f of abertas) {
            const ia = Math.max(a, off) - off
            const ib = Math.min(b, off + f.duracao) - off
            if (ib > ia) pico = Math.max(pico, picoNaFonte(mapa.get(f.id).analise, ia, ib))
            off += f.duracao
          }
          return pico > 0 ? 10 ** (-1 / 20) / pico : 1
        }
        p = converterAntigo(inicial.antigo, seq, { silencios, ganhoNormalizar })
      } else {
        p = novoProjeto()
        let t = 0
        for (const f of abertas) {
          p.clipes.push(novoClipe(p.faixas[0].id, f.id, t, 0, f.duracao))
          t += f.duracao
        }
      }
      setProjeto(p)
      setFaixaSel(p.faixas[0]?.id ?? null)
      historico.reiniciar()
      // Vê o projeto inteiro.
      const d = duracaoProjeto(p)
      if (d > 0) setVista({ inicio: 0, pps: Math.min(PPS_MAX, Math.max(PPS_MIN, (largura.current * 0.96) / d)) })
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motorPronto, pronto])

  /* ─── Rascunho e "Meus projetos" ─────────────────────────────────────── */
  const salvarPendente = useRef(null)
  useEffect(() => {
    if (!projeto || !pronto) return undefined
    const salvar = () => {
      salvarPendente.current = null
      const usadas = fontesUsadas(projeto)
      const lista = [...fontesRef.current.values()].filter((f) => usadas.has(f.id)).map((f) => ({ id: f.id, nome: f.nome, duracao: f.duracao, chave: f.chave }))
      guardar(`${pre}projeto`, { versao: 2, projeto, fontes: lista, nome, salvoEm: Date.now() })
    }
    salvarPendente.current = salvar
    const espera = setTimeout(salvar, 500)
    return () => clearTimeout(espera)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projeto, nome])
  useEffect(() => () => salvarPendente.current?.(), [])

  const primeiraFonte = projeto?.clipes.length ? fontes.get([...projeto.clipes].sort((a, b) => a.inicio - b.inicio)[0].fonte) : null
  const nomePadrao = primeiraFonte ? t('{nome}-editado', { nome: primeiraFonte.nome }) : t('audio-editado')
  const nomeAtual = nome ?? nomePadrao

  useProjetoSalvo({
    pronto: pronto && (Boolean(projeto) || Boolean(erro)),
    vazio,
    versao: projeto,
    nome: primeiraFonte?.nome,
    gerar: () => (projeto && !vazio ? gerarPrevia(projeto, fontesRef.current) : null),
  })

  /* ─── Mudanças no projeto ────────────────────────────────────────────── */
  const mudar = useCallback((m) => setProjeto((p) => (typeof m === 'function' ? m(p) : { ...p, ...m })), [])
  const faixasAlvo = () => (sel?.faixas?.length ? sel.faixas : faixa ? [faixa.id] : projeto.faixas.map((f) => f.id))

  const adicionarArquivos = async (lista, { t: instante = null, faixa: idFaixa = null, separadas = false } = {}) => {
    const novos = [...(lista ?? [])].sort(ordemNatural)
    const validos = novos.filter((a) => a.size && ACEITOS.includes(extensaoDe(a.name)))
    if (novos.length > validos.length) setAviso(tn(novos.length - validos.length, 'Um arquivo não é de áudio nem vídeo e foi ignorado.', '{n} arquivos não são de áudio nem vídeo e foram ignorados.'))
    if (!validos.length) return
    const abertas = await abrirArquivos(validos.map((arquivo) => ({ id: novoId('s'), arquivo })))
    if (!abertas.length) return
    // O primeiro áudio aberto é o ponto de partida do Ctrl+Z (o projeto vazio não volta).
    const eraVazio = projetoRef.current?.clipes.length === 0
    // Calculado fora do setProjeto: o primeiro clipe novo fica escolhido (os
    // painéis de clipe — tempo, volume, efeitos — já funcionam sem clicar).
    const montar = (p0) => {
      let p = p0
      const vazioAntes = p.clipes.length === 0
      if (separadas && !vazioAntes) {
        // Cada arquivo numa faixa nova, no mesmo ponto (para mixar).
        const inicio = instante ?? 0
        const novos = []
        for (const f of abertas) {
          const nf = novaFaixa(p, f.nome)
          const c = novoClipe(nf.id, f.id, inicio, 0, f.duracao)
          novos.push(c)
          p = { ...p, faixas: [...p.faixas, nf], clipes: [...p.clipes, c] }
        }
        return { p, primeiro: novos[0] }
      }
      // Soltou abaixo da última faixa: faixa nova.
      let destino = idFaixa === 'nova' ? null : idFaixa
      if (idFaixa === 'nova' && !vazioAntes) {
        const nf = novaFaixa(p, abertas[0].nome)
        p = { ...p, faixas: [...p.faixas, nf] }
        destino = nf.id
      }
      // Em sequência na faixa (juntar): depois do último clipe, ou onde soltou.
      const alvoF = destino || (p.faixas.some((f) => f.id === faixaSel) ? faixaSel : p.faixas[0].id)
      let inicio = instante ?? clipesDaFaixa(p, alvoF).reduce((m, c) => Math.max(m, fimDe(c)), 0)
      const novos = abertas.map((f) => {
        const c = novoClipe(alvoF, f.id, inicio, 0, f.duracao)
        inicio += f.duracao
        return c
      })
      return { p: { ...p, clipes: [...p.clipes, ...novos] }, primeiro: novos[0] }
    }
    const { p: proximo, primeiro } = montar(projetoRef.current)
    setProjeto(proximo)
    if (primeiro) {
      setClipeSel(primeiro.id)
      setFaixaSel(primeiro.faixa)
    }
    if (eraVazio) {
      historico.reiniciar()
      const d = abertas.reduce((s, f) => s + f.duracao, 0)
      setVista({ inicio: 0, pps: Math.min(PPS_MAX, Math.max(PPS_MIN, (largura.current * 0.96) / d)) })
    }
  }

  /** Gravação do microfone pronta: vira fonte e clipe (já editável). */
  const adicionarGravacao = ({ canais, frames }, { inicio, faixa: idFaixa, compensar = 0 }) => {
    if (!frames) return
    const nomeG = nomeGravacao(projeto.faixas)
    const id = novoId('s')
    const f = registrarFonte(id, nomeG, canais, frames, wavDe(canais, frames))
    const corte = Math.min(compensar, f.duracao * 0.5)
    let q = projeto
    let alvoF = idFaixa
    if (!alvoF || !q.faixas.some((x) => x.id === alvoF)) {
      const nf = novaFaixa(q, nomeG)
      q = { ...q, faixas: [...q.faixas, nf] }
      alvoF = nf.id
    }
    const c = novoClipe(alvoF, id, inicio, corte, f.duracao - corte)
    setProjeto({ ...q, clipes: [...q.clipes, c] })
    setClipeSel(c.id)
    setFaixaSel(alvoF)
  }

  /* ─── Reprodução ─────────────────────────────────────────────────────── */
  const quadro = useRef(0)
  const estado = useRef({})
  estado.current = { vista, cursor, sel, repetir, duracao, tocando }

  const pararAnimacao = () => cancelAnimationFrame(quadro.current)
  const animar = () => {
    const c = cliente.current
    if (!c) return
    const t = c.tempo
    cabeca.current.posicionar?.(t)
    if (relogio.current) relogio.current.textContent = tempo(t)
    // Acompanha: passou da tela, vira a página.
    const { vista: v } = estado.current
    const vis = largura.current / v.pps
    if (t > v.inicio + vis * 0.97 || t < v.inicio) setVista((x) => ({ ...x, inicio: Math.max(0, t - vis * 0.03) }))
    quadro.current = requestAnimationFrame(animar)
  }

  const tocar = async (de = null) => {
    const c = cliente.current
    if (!c || !projeto) return
    const { sel: s, cursor: cur, repetir: rep, duracao: d } = estado.current
    let inicio = de ?? cur
    let ate = null
    let laco = null
    if (s && s.b - s.a > EPS) {
      if (de == null && (inicio < s.a - EPS || inicio >= s.b - 0.01)) inicio = s.a
      if (rep) laco = [s.a, s.b]
      else ate = s.b
    } else if (rep && d > 0) {
      laco = [0, d]
      if (inicio >= d) inicio = 0
    } else if (inicio >= d - 0.01) inicio = 0
    inicioTocar.current = inicio
    try {
      await c.tocar({ de: inicio, laco, ate })
    } catch (e) {
      console.error(e)
      setErro(t('O navegador não deixou tocar o áudio. Tente de novo ou use outro navegador.'))
      return
    }
    c.aoFim = () => {
      setTocando(false)
      pararAnimacao()
      setCursor(inicioTocar.current)
      cabeca.current.posicionar?.(inicioTocar.current)
    }
    setTocando(true)
    pararAnimacao()
    quadro.current = requestAnimationFrame(animar)
  }

  /** Pausa: o cursor fica onde parou. */
  const pausar = () => {
    const c = cliente.current
    if (!c || !estado.current.tocando) return
    const t = c.tempo
    c.parar()
    pararAnimacao()
    setTocando(false)
    setCursor(t)
  }
  /** Para e volta para onde começou. */
  const parar = () => {
    const c = cliente.current
    if (!c) return
    c.parar()
    pararAnimacao()
    setTocando(false)
    setCursor(inicioTocar.current)
  }
  const alternar = () => (estado.current.tocando ? pausar() : tocar())
  useEffect(() => () => pararAnimacao(), [])

  /** Muda o cursor; tocando, a reprodução pula para lá. */
  const irPara = (t, { tocar: seguir = true } = {}) => {
    const v = Math.max(0, t)
    setCursor(v)
    if (estado.current.tocando && seguir) tocar(v)
  }

  // Ouvir de novo com a mudança (botões "ouvir" dos painéis).
  const ouvir = () => {
    const s = estado.current.sel
    if (s && s.b - s.a > EPS) return tocar(s.a)
    if (clipe) return tocar(clipe.inicio)
    return tocar()
  }

  /* ─── Vista (zoom) ───────────────────────────────────────────────────── */
  const zoomEm = (f, centro = null) => {
    setVista((v) => {
      const pps = Math.min(PPS_MAX, Math.max(PPS_MIN, v.pps * f))
      const c = centro ?? (estado.current.tocando ? cliente.current.tempo : estado.current.cursor)
      const x = Math.min(Math.max((c - v.inicio) * v.pps, 0), largura.current)
      return { pps, inicio: Math.max(0, c - x / pps) }
    })
  }
  const ajustarTudo = () => {
    const d = Math.max(duracao, 1)
    setVista({ inicio: 0, pps: Math.min(PPS_MAX, Math.max(PPS_MIN, (largura.current * 0.96) / d)) })
  }
  const zoomSelecao = () => {
    if (!sel) return
    const d = Math.max(sel.b - sel.a, 0.05)
    const pps = Math.min(PPS_MAX, Math.max(PPS_MIN, (largura.current * 0.9) / d))
    setVista({ pps, inicio: Math.max(0, sel.a - (largura.current * 0.05) / pps) })
  }

  /* ─── Edição ─────────────────────────────────────────────────────────── */
  const temSel = Boolean(sel && sel.b - sel.a > EPS)

  const copiar = () => {
    if (temSel) area.current = copiarTrecho(projeto, sel.a, sel.b, sel.faixas)
    else if (clipe) area.current = { duracao: comprimento(clipe), faixas: [[{ ...clipe, inicio: 0 }]] }
    else return false
    setTemCopia(true)
    return true
  }
  const apagar = ({ fechar = true } = {}) => {
    if (temSel) {
      mudar((p) => removerTrecho(p, sel.a, sel.b, sel.faixas, { fechar }))
      setCursor(sel.a)
      setSel(null)
    } else if (clipe) {
      mudar((p) => ({ ...p, clipes: p.clipes.filter((c) => c.id !== clipe.id) }))
      setClipeSel(null)
    }
  }
  const cortar = () => copiar() && apagar()
  const colar = () => {
    if (!area.current) return
    const alvoF = faixa?.id ?? projeto.faixas[0].id
    const t = cursor
    mudar((p) => colarTrecho(p, area.current, t, alvoF))
    const i = projeto.faixas.findIndex((f) => f.id === alvoF)
    setSel({ a: t, b: t + area.current.duracao, faixas: projeto.faixas.slice(i, i + area.current.faixas.length).map((f) => f.id) })
  }
  const dividirAqui = () => {
    if (temSel) mudar((p) => dividir(dividir(p, sel.a, sel.faixas), sel.b, sel.faixas))
    else mudar((p) => dividir(p, cursor, faixa ? [faixa.id] : null))
  }
  const duplicar = () => {
    if (temSel) {
      const copia = copiarTrecho(projeto, sel.a, sel.b, sel.faixas)
      const primeira = projeto.faixas.find((f) => sel.faixas.includes(f.id)).id
      mudar((p) => colarTrecho(p, copia, sel.b, primeira))
      setSel({ ...sel, a: sel.b, b: sel.b + copia.duracao })
    } else if (clipe) mudar((p) => duplicarClipe(p, clipe.id))
  }
  const inserirSilencio = (d) => mudar((p) => inserirEspaco(p, cursor, d, faixasAlvo()))
  const manterSo = () => {
    if (!temSel) return
    let q = removerTrecho(projeto, sel.b, Math.max(duracaoProjeto(projeto), sel.b), sel.faixas)
    q = removerTrecho(q, 0, sel.a, sel.faixas)
    setProjeto(q)
    setSel({ ...sel, a: 0, b: sel.b - sel.a })
    setCursor(0)
    // O que sobrou fica escolhido: dá para ajustar fade, tempo e efeitos direto.
    const resto = clipesDaFaixa(q, sel.faixas[0])[0]
    if (resto) setClipeSel(resto.id)
  }

  /** Aplica `m` aos clipes do trecho selecionado (dividindo nas pontas) ou ao clipe escolhido. */
  const noAlvoDeClipes = (m) => {
    if (temSel) {
      const q = dividir(dividir(projeto, sel.a, sel.faixas), sel.b, sel.faixas)
      const novos = q.clipes.filter((c) => sel.faixas.includes(c.faixa) && c.inicio >= sel.a - EPS && fimDe(c) <= sel.b + EPS).map((c) => c.id)
      setProjeto({ ...q, clipes: q.clipes.map((c) => (novos.includes(c.id) ? { ...c, ...(typeof m === 'function' ? m(c) : m) } : c)) })
      if (novos.length) setClipeSel(novos[0])
      return
    }
    if (clipe) mudar((p) => mudarClipe(p, clipe.id, m))
  }

  /**
   * Velocidade de um clipe: o que vem depois na mesma faixa anda junto
   * (a sequência continua colada, como no editor de um arquivo só).
   */
  const mudarVelocidade = (id, m) =>
    mudar((p) => {
      const c = p.clipes.find((x) => x.id === id)
      if (!c) return p
      const novo = { ...c, ...m }
      const delta = comprimento(novo) - comprimento(c)
      const fim = fimDe(c)
      return { ...p, clipes: p.clipes.map((x) => (x.id === id ? novo : x.faixa === c.faixa && x.inicio >= fim - EPS ? { ...x, inicio: Math.max(0, x.inicio + delta) } : x)) }
    })

  /** Pausas em silêncio (linha do tempo) de uma faixa, entre a e b. */
  const silenciosDaFaixa = (p, idFaixa, a, b, { limiar, modo, minimo }) => {
    const r = []
    const lista = clipesDaFaixa(p, idFaixa)
    for (const c of lista) {
      const fa = fontesRef.current.get(c.fonte)?.analise
      if (!fa) continue
      const ta = Math.max(a, c.inicio)
      const tb = Math.min(b, fimDe(c))
      if (tb - ta < 0.02) continue
      const vel = c.velocidade
      const s0 = c.inverter ? c.de + c.dur - (tb - c.inicio) * vel : c.de + (ta - c.inicio) * vel
      const s1 = c.inverter ? c.de + c.dur - (ta - c.inicio) * vel : c.de + (tb - c.inicio) * vel
      for (const [x, y] of silenciosNaFonte(fa, s0, s1, { limiar, modo: 'tudo', minimo })) {
        const t0 = c.inverter ? c.inicio + (c.de + c.dur - y) / vel : c.inicio + (x - c.de) / vel
        const t1 = c.inverter ? c.inicio + (c.de + c.dur - x) / vel : c.inicio + (y - c.de) / vel
        r.push([Math.max(ta, t0), Math.min(tb, t1)])
      }
    }
    // Buracos sem clipe também são silêncio.
    let t = a
    for (const c of lista) {
      if (c.inicio > t + minimo && c.inicio > a) r.push([t, Math.min(b, c.inicio)])
      t = Math.max(t, fimDe(c))
    }
    // Junta o que encosta.
    r.sort((x, y) => x[0] - y[0])
    const juntos = []
    for (const [x, y] of r) {
      if (y - x < 0.01) continue
      const u = juntos[juntos.length - 1]
      if (u && x <= u[1] + 0.03) u[1] = Math.max(u[1], y)
      else juntos.push([x, y])
    }
    const fimF = Math.min(b, lista.reduce((m, c) => Math.max(m, fimDe(c)), 0))
    return modo === 'tudo' ? juntos.filter(([x, y]) => y - x >= Math.min(minimo, 0.2) || x <= a + 0.05 || y >= fimF - 0.05) : juntos.filter(([x, y]) => x <= a + 0.05 || y >= fimF - 0.05)
  }

  const removerSilencio = (opcoes) => {
    let total = 0
    let q = projeto
    for (const id of faixasAlvo()) {
      const a = temSel ? sel.a : 0
      const b = temSel ? sel.b : duracaoProjeto(q)
      const lista = silenciosDaFaixa(q, id, a, b, opcoes).sort((x, y) => y[0] - x[0])
      for (const [x, y] of lista) {
        q = removerTrecho(q, x, y, [id])
        total += y - x
      }
    }
    if (total > 0.01) setProjeto(q)
    setSel(null)
    setAviso(total > 0.01 ? t('Saíram {duracao} de silêncio.', { duracao: formatarDuracao(total) }) : t('Nenhum silêncio encontrado com esse limite.'))
    return total
  }

  /** Mede o clipe (ou os do trecho) e acerta o ganho: pico em −1 dB ou loudness alvo. */
  const normalizar = async ({ tipo = 'pico', lufs = -16, pico = -1 } = {}) => {
    const c = cliente.current
    const alvos = temSel ? projeto.clipes.filter((x) => sel.faixas.includes(x.faixa) && fimDe(x) > sel.a && x.inicio < sel.b) : clipe ? [clipe] : projeto.clipes.filter((x) => x.faixa === faixa?.id)
    if (!alvos.length) return
    setCarregando({ v: null, r: t('Medindo o volume') })
    try {
      const ganhos = new Map()
      for (const [i, x] of alvos.entries()) {
        setCarregando({ v: i / alvos.length, r: t('Medindo o volume') })
        const m = await c.medir(x, x.inicio, fimDe(x))
        if (!Number.isFinite(m.pico) || m.pico < -90) continue
        let delta = pico - m.pico
        if (tipo === 'lufs' && Number.isFinite(m.lufs)) delta = Math.min(lufs - m.lufs, pico - m.pico)
        ganhos.set(x.id, Math.round(Math.min(40, Math.max(-40, x.ganho + delta)) * 10) / 10)
      }
      mudar((p) => ({ ...p, clipes: p.clipes.map((x) => (ganhos.has(x.id) ? { ...x, ganho: ganhos.get(x.id) } : x)) }))
      const detalhe = tipo === 'lufs' ? t('{lufs} LUFS, pico até {pico} dB', { lufs, pico }) : t('pico em {pico} dB', { pico })
      setAviso(ganhos.size ? tn(ganhos.size, 'Volume acertado em 1 clipe ({detalhe}).', 'Volume acertado em {n} clipes ({detalhe}).', { detalhe }) : t('Esse trecho está em silêncio.'))
    } catch (e) {
      console.error(e)
      setErro(t('Não foi possível medir o volume.'))
    } finally {
      setCarregando(null)
    }
  }

  /* ─── Efeitos (cadeia do alvo) ───────────────────────────────────────── */
  const alvoEfetivo = alvo === 'clipe' && !clipe ? (faixa ? 'faixa' : 'mestre') : alvo
  const cadeiaAlvo = !projeto ? [] : alvoEfetivo === 'clipe' ? clipe.efeitos : alvoEfetivo === 'faixa' ? (faixa?.efeitos ?? []) : projeto.mestre.efeitos
  const mudarCadeia = (nova, alvoUsar = alvoEfetivo) => {
    const valor = typeof nova === 'function' ? nova(cadeiaAlvo) : nova
    if (alvoUsar === 'clipe' && clipe) mudar((p) => mudarClipe(p, clipe.id, { efeitos: valor }))
    else if (alvoUsar === 'faixa' && faixa) mudar((p) => mudarFaixa(p, faixa.id, { efeitos: valor }))
    else mudar((p) => ({ ...p, mestre: { ...p.mestre, efeitos: valor } }))
  }
  /** Adiciona efeitos ao alvo. "Só no trecho": o trecho vira um clipe à parte e recebe os efeitos. */
  const adicionarEfeitos = (lista, { substituir = false, soTrecho = false } = {}) => {
    if (!lista.length) return
    if (soTrecho && temSel) {
      let primeiro = null
      let aberto = null
      const q = dividir(dividir(projeto, sel.a, sel.faixas), sel.b, sel.faixas)
      setProjeto({
        ...q,
        clipes: q.clipes.map((c) => {
          if (!sel.faixas.includes(c.faixa) || c.inicio < sel.a - EPS || fimDe(c) > sel.b + EPS) return c
          const novos = lista.map((ef) => ({ ...ef, id: novoId('e'), p: { ...ef.p } }))
          if (!primeiro) {
            primeiro = c.id
            aberto = novos[novos.length - 1].id
          }
          return { ...c, efeitos: substituir ? novos : [...c.efeitos, ...novos] }
        }),
      })
      if (primeiro) setClipeSel(primeiro)
      setAlvo('clipe')
      setEfAberto(aberto)
      return
    }
    mudarCadeia(substituir ? lista : [...cadeiaAlvo, ...lista])
    setEfAberto(lista[lista.length - 1].id)
  }

  /* ─── Faixas ─────────────────────────────────────────────────────────── */
  const acoesFaixa = {
    nova: (nome) => {
      const nf = novaFaixa(projeto, typeof nome === 'string' ? nome : undefined)
      mudar((p) => ({ ...p, faixas: [...p.faixas, nf] }))
      setFaixaSel(nf.id)
      return nf.id
    },
    duplicar: (id) => mudar((p) => duplicarFaixa(p, id)),
    remover: (id) => {
      mudar((p) => removerFaixa(p, id))
      if (faixaSel === id) setFaixaSel(null)
    },
    mudar: (id, m) => mudar((p) => mudarFaixa(p, id, m)),
    mover: (id, d) =>
      mudar((p) => {
        const i = p.faixas.findIndex((f) => f.id === id)
        const j = i + d
        if (i < 0 || j < 0 || j >= p.faixas.length) return p
        const faixas = [...p.faixas]
        ;[faixas[i], faixas[j]] = [faixas[j], faixas[i]]
        return { ...p, faixas }
      }),
  }

  /* ─── Linha do tempo: mover e aparar ─────────────────────────────────── */
  const aoMoverClipe = (id, inicio, idFaixa) => mudar((p) => mudarClipe(p, id, { inicio, faixa: idFaixa }))
  const aoAparar = (c0, lado, t) => {
    const fonte = fontesRef.current.get(c0.fonte)
    const durFonte = fonte?.duracao ?? c0.de + c0.dur
    const vel = c0.velocidade
    const min = 0.01
    if (lado === 'inicio') {
      // Começo: no normal, mexe no "de"; invertido, mexe no fim do trecho da fonte.
      let novoInicio = Math.min(t, fimDe(c0) - min)
      const delta = (novoInicio - c0.inicio) * vel // >0 encurta
      let de = c0.de
      let dur = c0.dur - delta
      if (!c0.inverter) {
        de = c0.de + delta
        if (de < 0) {
          dur += de
          novoInicio -= de / vel
          de = 0
        }
      } else if (de + dur > durFonte) {
        dur = durFonte - de
        novoInicio = fimDe(c0) - dur / vel
      }
      novoInicio = Math.max(0, novoInicio)
      mudar((p) => mudarClipe(p, c0.id, { inicio: novoInicio, de, dur, fadeIn: Math.min(c0.fadeIn, dur / vel) }))
    } else {
      let dur = Math.max(min, (t - c0.inicio) * vel)
      let de = c0.de
      if (!c0.inverter) dur = Math.min(dur, durFonte - c0.de)
      else {
        de = c0.de + c0.dur - dur
        if (de < 0) {
          dur += de
          de = 0
        }
      }
      mudar((p) => mudarClipe(p, c0.id, { de, dur, fadeOut: Math.min(c0.fadeOut, dur / vel) }))
    }
  }

  /* ─── Menu do botão direito ──────────────────────────────────────────── */
  const abrirMenu = ({ x, y, clipe: c }) => {
    const itens = [
      { rotulo: t('Cortar'), icone: 'cortar', atalho: 'Ctrl+X', acao: cortar, desativado: !temSel && !c },
      { rotulo: t('Copiar'), icone: 'copiar', atalho: 'Ctrl+C', acao: copiar, desativado: !temSel && !c },
      { rotulo: t('Colar no cursor'), icone: 'colarTrecho', atalho: 'Ctrl+V', acao: colar, desativado: !temCopia },
      { rotulo: temSel ? t('Apagar o trecho') : t('Apagar o clipe'), icone: 'apagar', atalho: 'Del', acao: () => apagar(), desativado: !temSel && !c, perigo: true },
      '-',
      { rotulo: temSel ? t('Dividir nas pontas da seleção') : t('Dividir no cursor'), icone: 'separar', atalho: 'S', acao: dividirAqui },
      { rotulo: t('Duplicar'), icone: 'duplicar', atalho: 'Ctrl+D', acao: duplicar, desativado: !temSel && !c },
      ...(temSel ? [{ rotulo: t('Manter só a seleção'), icone: 'recortar', acao: manterSo }, { rotulo: t('Silenciar o trecho'), icone: 'semAudio', acao: () => apagar({ fechar: false }) }, { rotulo: t('Zoom na seleção'), icone: 'zoomMais', acao: zoomSelecao }] : []),
      ...(c && !temSel ? ['-', { rotulo: c.inverter ? t('Tocar para frente') : t('Inverter (de trás para frente)'), icone: 'inverterAudio', acao: () => mudar((p) => mudarClipe(p, c.id, { inverter: !c.inverter })) }, { rotulo: t('Efeitos deste clipe'), icone: 'efeitos', acao: () => { setAlvo('clipe'); setFerramenta('efeitos'); setTopicos((atual) => ({ ...atual, efeitos: 'cadeia' })) } }] : []),
    ]
    setMenu({ x, y, titulo: temSel ? t('Seleção · {duracao}', { duracao: tempo(sel.b - sel.a) }) : c ? (fontes.get(c.fonte)?.nome ?? t('Clipe')) : t('Linha do tempo'), itens })
  }

  /* ─── Atalhos ────────────────────────────────────────────────────────── */
  const teclas = useRef(null)
  teclas.current = (e) => {
    if (!projeto || ocupado || baixando || menu) return
    const emCampo = e.target.closest?.('input:not([type=range]):not([type=checkbox]), textarea, select, [contenteditable]')
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      if (emCampo) return
      const k = e.key.toLowerCase()
      const acoes = {
        z: () => (e.shiftKey ? historico.refazer() : historico.desfazer()),
        y: historico.refazer,
        x: cortar,
        c: copiar,
        v: colar,
        d: duplicar,
        a: () => setSel({ a: 0, b: Math.max(duracao, 0.01), faixas: projeto.faixas.map((f) => f.id) }),
        '=': () => zoomEm(1.5),
        '+': () => zoomEm(1.5),
        '-': () => zoomEm(1 / 1.5),
        0: ajustarTudo,
      }
      if (acoes[k]) {
        e.preventDefault()
        acoes[k]()
      }
      return
    }
    if (emCampo || e.altKey || e.target.closest?.('[role=slider], [role=menu]')) return
    // Espaço também em botões (menos em campos): toca/pausa sem "clicar" o botão focado.
    if (e.code === 'Space') {
      e.preventDefault()
      alternar()
      return
    }
    if (e.target.closest?.('button, a')) return
    const k = e.key
    const passo = e.shiftKey ? 5 : 1
    const acoes = {
      Delete: () => apagar({ fechar: !e.shiftKey }),
      Backspace: () => apagar({ fechar: !e.shiftKey }),
      s: dividirAqui,
      S: dividirAqui,
      i: () => setSel((s) => ({ a: cursor, b: Math.max(cursor + 0.01, s?.b ?? duracao), faixas: s?.faixas ?? faixasAlvo() })),
      I: () => setSel((s) => ({ a: cursor, b: Math.max(cursor + 0.01, s?.b ?? duracao), faixas: s?.faixas ?? faixasAlvo() })),
      o: () => setSel((s) => ({ a: Math.min(s?.a ?? 0, cursor - 0.01), b: cursor, faixas: s?.faixas ?? faixasAlvo() })),
      O: () => setSel((s) => ({ a: Math.min(s?.a ?? 0, cursor - 0.01), b: cursor, faixas: s?.faixas ?? faixasAlvo() })),
      l: () => setRepetir((r) => !r),
      L: () => setRepetir((r) => !r),
      m: () => faixa && acoesFaixa.mudar(faixa.id, { mudo: !faixa.mudo }),
      M: () => faixa && acoesFaixa.mudar(faixa.id, { mudo: !faixa.mudo }),
      Home: () => irPara(0),
      End: () => irPara(duracao),
      ArrowLeft: () => irPara(Math.max(0, (tocando ? cliente.current.tempo : cursor) - passo)),
      ArrowRight: () => irPara(Math.min(duracao, (tocando ? cliente.current.tempo : cursor) + passo)),
      Escape: () => {
        setSel(null)
        setClipeSel(null)
      },
      '+': () => zoomEm(1.5),
      '=': () => zoomEm(1.5),
      '-': () => zoomEm(1 / 1.5),
    }
    if (acoes[k]) {
      e.preventDefault()
      acoes[k]()
    }
  }
  useEffect(() => {
    const f = (e) => teclas.current(e)
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  /* ─── Exportar ───────────────────────────────────────────────────────── */
  const faixaComSom = (id) => projeto?.clipes.some((c) => c.faixa === id)
  const trechoDe = (b) => {
    if (b.escopo === 'selecao' && temSel) return [sel.a, sel.b]
    return [0, duracao]
  }
  const abrirBaixar = () => {
    if (tocando) pausar()
    setBaixando((b) => ({ formato: 'mp3', bitrate: 192, taxa: TAXA, bits: 16, canais: 2, normalizar: 'nao', ...(b ?? {}), escopo: 'tudo', escopoFaixa: faixa?.id }))
  }
  const exportar = (b, nomeFinal) =>
    tarefa.executar(async (ctx) => {
      const [de, ate] = trechoDe(b)
      const somente = b.escopo === 'faixa' ? b.escopoFaixa : null
      const normalizar = b.normalizar === 'nao' ? null : b.normalizar === 'pico' ? { tipo: 'pico', pico: -1 } : { tipo: 'lufs', lufs: Number(b.normalizar), pico: -1 }
      const semPerdas = FORMATOS_AUDIO[b.formato]?.semPerdas
      const bits = b.formato === 'wav' ? b.bits : b.formato === 'flac' ? Math.min(24, b.bits) : 16
      const direto = b.formato === 'wav' && b.taxa === TAXA
      const etapas = direto ? 1 : 2
      ctx.progresso(0, t('Mixando'))
      const r = await cliente.current.exportar(
        // Exportando até o fim (tudo ou uma faixa), a cauda de reverb/eco entra no arquivo.
        { projeto, de, ate, bits: direto ? bits : bits === 16 ? 16 : 24, canais: b.canais, normalizar, somenteFaixa: somente, cauda: !(b.escopo === 'selecao' && temSel) },
        { sinal: ctx.sinal, progresso: (v, rot) => ctx.progresso(v / etapas, rot) },
      )
      let blob = r.wav
      if (!direto) {
        const extra = b.formato === 'wav' ? { pcm: bits === 32 ? 'pcm_f32le' : bits === 24 ? 'pcm_s24le' : 'pcm_s16le' } : {}
        blob = await processarAudio(
          new File([r.wav], 'mix.wav', { type: 'audio/wav' }),
          { formato: b.formato, bitrate: b.bitrate, taxa: b.taxa !== TAXA ? b.taxa : undefined, codec: extra.pcm },
          { sinal: ctx.sinal, progresso: (v) => ctx.progresso(0.5 + (v ?? 0) / 2, t('Gerando o arquivo')) },
          r.duracao ?? ate - de,
        )
      }
      const med = r.medidas ?? {}
      const detalhe = [
        formatarDuracao(r.duracao ?? ate - de),
        semPerdas ? `${b.formato === 'flac' ? Math.min(24, bits) : bits} bits` : `${b.bitrate} kbps`,
        `${(b.taxa / 1000).toLocaleString(tagIdioma())} kHz`,
        b.canais === 1 ? t('mono') : t('estéreo'),
        Number.isFinite(med.lufs) ? `${med.lufs.toLocaleString(tagIdioma(), { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })} LUFS` : null,
      ]
        .filter(Boolean)
        .join(' · ')
      return [{ nome: `${nomeFinal}.${b.formato}`, blob, detalhe }]
    }, t('Mixando'))

  if (tarefa.fase === 'pronto') return <Resultados itens={tarefa.resultado} duracao={tarefa.duracao} aoAjustar={tarefa.reiniciar} aoReiniciar={projetoSalvo ? projetoSalvo.sair : tarefa.reiniciar} rotuloNovo={projetoSalvo ? t('Meus projetos') : t('Voltar ao editor')} />

  const processando = tarefa.fase === 'processando'
  const entrada = (
    <input
      id="entrada-audio-editor"
      type="file"
      multiple
      accept={ACEITOS.map((e) => `.${e}`).join(',')}
      className="sr-only"
      tabIndex={-1}
      aria-label={t('Escolher áudio')}
      onChange={(e) => {
        if (projeto && motorPronto) adicionarArquivos(e.target.files)
        e.target.value = ''
      }}
    />
  )
  const escolher = () => document.getElementById('entrada-audio-editor')?.click()

  // O que os painéis da direita usam.
  const ed = {
    projeto,
    fontes,
    mudar,
    sel,
    setSel,
    temSel,
    cursor,
    irPara,
    clipe,
    faixa,
    setClipeSel,
    setFaixaSel,
    duracao,
    tocando,
    ouvir,
    tocar,
    pausar,
    cliente,
    // edição
    copiar,
    cortar,
    colar,
    apagar,
    temCopia,
    dividirAqui,
    duplicar,
    inserirSilencio,
    manterSo,
    removerSilencio,
    normalizar,
    noAlvoDeClipes,
    mudarVelocidade,
    escolher,
    adicionarArquivos,
    // efeitos
    alvo: alvoEfetivo,
    setAlvo,
    cadeiaAlvo,
    mudarCadeia,
    adicionarEfeitos,
    efAberto,
    setEfAberto,
    ignorarEfeitos,
    setIgnorarEfeitos,
    // faixas e gravação
    acoesFaixa,
    gravacao,
    setGravacao,
    adicionarGravacao,
    ocupado: processando || Boolean(carregando),
    setAviso,
    setErro,
    setCarregando,
  }

  const [deB, ateB] = baixando ? trechoDe(baixando) : [0, 0]
  const segundosB = ateB - deB

  return (
    <div ref={raiz} className="flex flex-col gap-3 overflow-y-auto overscroll-contain lg:overflow-hidden" style={altura ? { height: altura } : undefined} data-editor-audio="" data-pronto={projeto && motorPronto && !carregando ? 'sim' : undefined}>
      {/* Barra do topo */}
      <section aria-label={t('Áudio')} className="cartao flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5">
        <SeloCategoria categoria="audio" icone="arquivoAudio" tamanho="p" />
        <div className="min-w-0 flex-1 basis-40">
          {vazio ? <p className="text-sm font-semibold text-tinta">{t('Nenhum áudio aberto')}</p> : <NomeEditavel key={nomeAtual} nome={nomeAtual} extensao={baixando?.formato ?? 'mp3'} aoMudar={(n) => setNome(n === nomePadrao ? null : n)} desativado={processando} rotulo={t('Renomear o áudio final')} />}
          <p className="truncate text-xs text-fraca tabular-nums">
            {vazio
              ? t('Escolha, arraste ou grave um áudio para começar')
              : `${tempo(duracao)} · ${tn(projeto.faixas.length, '1 faixa', '{n} faixas')} · ${tn(projeto.clipes.length, '1 clipe', '{n} clipes')}`}
          </p>
        </div>
        {entrada}
        <Botao variante="secundario" tamanho="p" icone="arquivoMais" onClick={escolher} disabled={ocupado || !projeto}>
          {vazio ? t('Escolher áudio') : t('Juntar áudio')}
        </Botao>
        <BotaoSalvarSair disabled={processando} />
        <div className="flex items-center gap-0.5">
          <BotaoAcao rotulo={t('Desfazer (Ctrl+Z)')} icone="desfazer" onClick={historico.desfazer} disabled={!historico.podeDesfazer || ocupado} />
          <BotaoAcao rotulo={t('Refazer (Ctrl+Shift+Z)')} icone="refazerAcao" onClick={historico.refazer} disabled={!historico.podeRefazer || ocupado} />
        </div>
        <div className="flex items-center gap-0.5 rounded-lg border border-borda px-0.5" title={t('Ctrl + roda do mouse: zoom no ponto · Shift + roda: andar no tempo')}>
          <BotaoAcao rotulo={t('Afastar (−)')} icone="zoomMenos" onClick={() => zoomEm(1 / 1.5)} disabled={!projeto || vista.pps <= PPS_MIN} data-zoom-menos="" />
          <button type="button" onClick={ajustarTudo} disabled={!projeto} className="h-8 min-w-[4.5rem] rounded-md px-1.5 text-xs font-semibold text-suave tabular-nums hover:text-tinta" title={t('Ver o projeto inteiro (Ctrl 0)')} data-zoom="">
            {vista.pps >= 100 ? `${Math.round(vista.pps)} px/s` : t('{tempo} na tela', { tempo: tempo(largura.current / vista.pps).replace(/\.\d$/, '') })}
          </button>
          <BotaoAcao rotulo={t('Aproximar (+)')} icone="zoomMais" onClick={() => zoomEm(1.5)} disabled={!projeto || vista.pps >= PPS_MAX} data-zoom-mais="" />
        </div>
        {processando ? (
          <div className="w-60">
            <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
          </div>
        ) : (
          <Botao icone="baixar" onClick={abrirBaixar} disabled={vazio || ocupado}>
            {t('Baixar')}
          </Botao>
        )}
      </section>

      {erro ? (
        <Aviso tom="erro" aoFechar={() => setErro(null)}>
          {erro}
        </Aviso>
      ) : null}
      {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}

      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[4.75rem_minmax(0,1fr)_22rem]">
        {/* Ferramentas */}
        <nav aria-label={t('Ferramentas')} className="cartao flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] lg:min-h-0 lg:flex-col lg:gap-0 lg:overflow-x-hidden lg:overflow-y-auto [&::-webkit-scrollbar]:hidden">
          {GRUPOS.map((g, i) => (
            <div key={g.id} role="group" aria-label={t(g.rotulo)} className={`flex shrink-0 gap-1 lg:flex-col lg:gap-0.5 ${i ? 'border-l border-borda pl-1 lg:mt-1.5 lg:border-t lg:border-l-0 lg:pt-1.5 lg:pl-0' : ''}`}>
              {g.itens.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={ferramenta === f.id}
                  disabled={!projeto || processando || Boolean(gravacao)}
                  onClick={() => setFerramenta(f.id)}
                  title={t('{nome}: {dica}', { nome: t(f.rotulo), dica: t(f.dica) })}
                  data-ferramenta={f.id}
                  className={`flex min-w-[3.75rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-center text-[0.625rem] leading-tight font-semibold transition-colors disabled:opacity-40 lg:min-w-0 ${ferramenta === f.id ? 'bg-marca text-sobre-marca' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
                >
                  <Icone nome={f.icone} tamanho={18} />
                  {t(f.rotulo)}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* Centro: transporte e linha do tempo */}
        <div className="flex min-h-0 flex-col gap-3">
          <section aria-label={t('Reprodução')} className="cartao flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => irPara(0)} disabled={!projeto} aria-label={t('Voltar ao início (Home)')} title={t('Voltar ao início (Home)')} className="grid size-9 place-items-center rounded-full text-suave hover:bg-superficie-2 hover:text-tinta disabled:opacity-40">
                <Icone nome="voltarInicio" tamanho={18} />
              </button>
              <button
                type="button"
                onClick={alternar}
                disabled={vazio || Boolean(gravacao)}
                aria-label={tocando ? t('Pausar') : t('Tocar')}
                title={tocando ? t('Pausar (espaço)') : t('Tocar (espaço)')}
                className="grid size-11 place-items-center rounded-full bg-marca text-sobre-marca shadow-[var(--shadow-cartao)] transition-[background-color,transform] hover:bg-marca-hover active:scale-95 disabled:opacity-40"
                data-tocar=""
              >
                <Icone nome={tocando ? 'pausa' : 'play'} tamanho={20} className={tocando ? '' : 'translate-x-0.5'} fill="currentColor" />
              </button>
              <button type="button" onClick={parar} disabled={!tocando} aria-label={t('Parar (volta para onde começou)')} title={t('Parar (volta para onde começou)')} className="grid size-9 place-items-center rounded-full text-suave hover:bg-superficie-2 hover:text-tinta disabled:opacity-40">
                <Icone nome="parar" tamanho={16} fill="currentColor" />
              </button>
              <button
                type="button"
                onClick={() => setRepetir((r) => !r)}
                aria-pressed={repetir}
                aria-label={t('Repetir (L)')}
                title={repetir ? t('Repetindo a seleção ou o projeto (L)') : t('Repetir a seleção ou o projeto (L)')}
                className={`grid size-9 place-items-center rounded-full transition-colors ${repetir ? 'bg-acento-suave text-acento' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
                data-repetir=""
              >
                <Icone nome="repetir" tamanho={17} />
              </button>
            </div>
            <p className="font-display text-xl leading-none font-bold text-tinta tabular-nums" title={t('Posição / duração do projeto')}>
              <span ref={relogio} data-relogio="">
                {tempo(cursor)}
              </span>
              <span className="text-sm font-semibold text-fraca"> / {tempo(duracao)}</span>
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <CampoTempo rotulo={t('Início')} valor={temSel ? sel.a : cursor} aoMudar={(v) => (temSel ? setSel({ ...sel, a: Math.min(Math.max(0, v), sel.b - 0.01) }) : irPara(v))} />
              <CampoTempo rotulo={t('Fim')} valor={temSel ? sel.b : cursor} aoMudar={(v) => setSel((s) => ({ a: Math.min(s?.a ?? cursor, v - 0.01), b: Math.max(v, (s?.a ?? cursor) + 0.01), faixas: s?.faixas ?? faixasAlvo() }))} />
              {temSel ? <span className="pb-2 text-xs font-semibold text-fraca tabular-nums">{t('{duracao} selecionados', { duracao: formatarDuracao(sel.b - sel.a) })}</span> : null}
            </div>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                aria-pressed={ignorarEfeitos}
                onClick={() => setIgnorarEfeitos((v) => !v)}
                title={t('Compare: ouvir sem nenhum efeito (A/B)')}
                className={`h-8 rounded-lg px-2.5 text-xs font-bold transition-colors ${ignorarEfeitos ? 'bg-alerta text-white' : 'text-suave hover:bg-superficie-2 hover:text-tinta'}`}
                data-ab=""
              >
                {ignorarEfeitos ? t('Sem efeitos') : 'A/B'}
              </button>
              <button type="button" aria-pressed={ima} onClick={() => setIma((v) => !v)} title={t('Ímã: encostar nas bordas dos clipes, no cursor e na seleção')} aria-label={t('Ímã')} className={`grid size-8 place-items-center rounded-lg transition-colors ${ima ? 'bg-superficie-3 text-tinta' : 'text-fraca hover:text-tinta'}`}>
                <Icone nome="ima" tamanho={15} />
              </button>
              <div className="flex items-center rounded-lg border border-borda">
                <BotaoAcao rotulo={t('Faixas mais baixas')} icone="zoomVerticalMenos" onClick={() => setAlturaFaixa((h) => ALTURAS[Math.max(0, ALTURAS.indexOf(h) - 1)])} disabled={alturaFaixa === ALTURAS[0]} />
                <BotaoAcao rotulo={t('Faixas mais altas')} icone="zoomVerticalMais" onClick={() => setAlturaFaixa((h) => ALTURAS[Math.min(ALTURAS.length - 1, ALTURAS.indexOf(h) + 1)])} disabled={alturaFaixa === ALTURAS[ALTURAS.length - 1]} />
                <button type="button" onClick={() => setAmpliar((a) => AMPLIAR[(AMPLIAR.indexOf(a) + 1) % AMPLIAR.length])} title={t('Ampliar a onda na vertical (só a vista: o som não muda)')} className="h-8 w-9 text-xs font-bold text-suave tabular-nums hover:text-tinta" data-ampliar="">
                  {ampliar}×
                </button>
              </div>
            </div>
          </section>

          <section aria-label={t('Linha do tempo')} className="cartao relative flex h-[28rem] min-h-0 flex-col overflow-hidden lg:h-auto lg:flex-1">
            {projeto ? (
              <Linha
                projeto={projeto}
                fontes={fontes}
                vista={vista}
                aoVista={setVista}
                aoLargura={(w) => (largura.current = w)}
                sel={sel}
                aoSel={setSel}
                cursor={cursor}
                aoCursor={(x) => irPara(x)}
                clipeSel={clipeSel}
                aoClipe={setClipeSel}
                faixaSel={faixa?.id}
                aoFaixa={setFaixaSel}
                alturaFaixa={alturaFaixa}
                ampliar={ampliar}
                ima={ima}
                aoMoverClipe={aoMoverClipe}
                aoAparar={aoAparar}
                aoMenu={abrirMenu}
                aoMudarFaixa={acoesFaixa.mudar}
                cabecaRef={cabeca}
                gravando={gravacao}
                desativado={processando || Boolean(gravacao)}
                aoArquivos={(lista, o) => adicionarArquivos(lista, o)}
              />
            ) : null}
            {vazio && !carregando ? (
              <div className="absolute inset-x-0 top-7 bottom-10 z-20 grid place-items-center p-4" style={{ left: 148 }}>
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    adicionarArquivos(e.dataTransfer.files)
                  }}
                  className="flex max-w-md cursor-pointer flex-col items-center gap-3 rounded-[var(--radius-cartao)] border-2 border-dashed border-borda-forte bg-superficie/95 px-6 py-8 text-center hover:border-fraca"
                  data-soltar-audio=""
                >
                  <SeloCategoria categoria="audio" icone="arquivoAudio" tamanho="gg" />
                  <span className="font-display text-lg font-bold text-tinta">{t('Escolha, arraste ou grave um áudio')}</span>
                  <span className="text-sm text-suave">{t('{formatos} ou vídeo. Vários arquivos entram em sequência (juntar); depois dá para levá-los a faixas separadas e mixar.', { formatos: DESCRICAO_AUDIO })}</span>
                  <span className="flex flex-wrap justify-center gap-2">
                    <Botao icone="arquivoMais" onClick={escolher} disabled={!projeto}>
                      {t('Escolher áudio')}
                    </Botao>
                    <Botao variante="secundario" icone="microfone" onClick={() => setFerramenta('gravar')} disabled={!projeto}>
                      {t('Gravar')}
                    </Botao>
                  </span>
                </label>
              </div>
            ) : null}
            {carregando || !projeto ? (
              <div className="absolute inset-0 z-30 grid place-items-center bg-superficie/70">
                <div className="w-64">
                  <Progresso valor={carregando?.v ?? null} rotulo={carregando?.r ?? t('Preparando o editor')} />
                </div>
              </div>
            ) : null}
          </section>
          {aviso ? (
            <Aviso tom="info" aoFechar={() => setAviso(null)} className="shrink-0">
              {aviso}
            </Aviso>
          ) : null}
        </div>

        {/* Direita: opções da ferramenta */}
        <ContextoTopicos.Provider value={ctxTopicos}>
          <aside className={`cartao flex min-h-0 flex-col overflow-hidden ${processando || !projeto ? 'pointer-events-none opacity-60' : ''}`} aria-label={t('Opções da ferramenta')} data-painel-opcoes="" inert={processando || !projeto ? true : undefined}>
            {projeto ? <PainelFerramenta ferramenta={ferramenta} ed={ed} /> : null}
          </aside>
        </ContextoTopicos.Provider>
      </div>

      <MenuContexto menu={menu} aoFechar={() => setMenu(null)} />

      {/* Baixar: formato, qualidade, taxa, canais, o que exportar e o volume final */}
      <DialogoBaixar
        aberto={Boolean(baixando)}
        aoFechar={() => setBaixando(null)}
        titulo={t('Baixar o áudio')}
        nome={nomeAtual}
        extensao={baixando?.formato}
        resumo={
          baixando ? (
            <span data-estimativa="">
              {tempo(segundosB)} · {(baixando.taxa / 1000).toLocaleString(tagIdioma())} kHz · {baixando.canais === 1 ? t('mono') : t('estéreo')} ·{' '}
              {t('Tamanho estimado: ~{tamanho}', { tamanho: formatarBytes(estimarBytesAudio(baixando.formato, baixando.bitrate, segundosB) * (baixando.formato === 'wav' || baixando.formato === 'flac' ? (baixando.taxa / 44100) * (baixando.canais / 2) * (baixando.bits / 16) : 1)) })}
            </span>
          ) : null
        }
        aoConfirmar={(n) => {
          const b = baixando
          setNome(n === nomePadrao ? null : n)
          setBaixando(null)
          exportar(b, n)
        }}
      >
        {baixando ? (
          <>
            <OpcoesCartoes
              rotulo={t('O que baixar')}
              valor={baixando.escopo}
              aoMudar={(v) => setBaixando((b) => ({ ...b, escopo: v }))}
              opcoes={[
                { valor: 'tudo', rotulo: t('A mixagem'), dica: t('{n} faixa(s) · {duracao}', { n: projeto.faixas.filter((f) => faixaComSom(f.id)).length, duracao: tempo(duracao) }) },
                ...(temSel ? [{ valor: 'selecao', rotulo: t('Só a seleção'), dica: tempo(sel.b - sel.a) }] : []),
                ...(faixa && faixaComSom(faixa.id) && projeto.faixas.length > 1 ? [{ valor: 'faixa', rotulo: t('Só uma faixa'), dica: faixa.nome }] : []),
              ]}
            />
            <OpcoesSaidaAudio formato={baixando.formato} bitrate={baixando.bitrate} segundos={segundosB} aoMudar={(d) => setBaixando((b) => ({ ...b, ...d }))} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Segmentado
                rotulo={t('Canais')}
                valor={baixando.canais}
                aoMudar={(v) => setBaixando((b) => ({ ...b, canais: v }))}
                opcoes={[
                  { valor: 2, rotulo: t('Estéreo') },
                  { valor: 1, rotulo: t('Mono') },
                ]}
              />
              <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold text-tinta">
                {t('Taxa de amostragem')}
                <select value={baixando.taxa} onChange={(e) => setBaixando((b) => ({ ...b, taxa: Number(e.target.value) }))} className="h-10 rounded-[var(--radius-controle)] border border-borda-forte bg-superficie px-3 text-sm font-normal" data-taxa="">
                  {[8000, 16000, 22050, 32000, 44100, 48000, 96000].filter((taxa) => baixando.formato !== 'opus' || taxa === 48000 || taxa <= 48000).map((taxa) => {
                    const khz = (taxa / 1000).toLocaleString(tagIdioma())
                    return (
                      <option key={taxa} value={taxa}>
                        {taxa === 44100 ? t('{khz} kHz (CD, a do projeto)', { khz }) : taxa === 48000 ? t('{khz} kHz (vídeo)', { khz }) : taxa <= 16000 ? t('{khz} kHz (voz)', { khz }) : `${khz} kHz`}
                      </option>
                    )
                  })}
                </select>
              </label>
            </div>
            {baixando.formato === 'wav' || baixando.formato === 'flac' ? (
              <Segmentado
                rotulo={tc('bits', 'Resolução')}
                valor={baixando.bits}
                aoMudar={(v) => setBaixando((b) => ({ ...b, bits: v }))}
                opcoes={[{ valor: 16, rotulo: '16 bits' }, { valor: 24, rotulo: '24 bits' }, ...(baixando.formato === 'wav' ? [{ valor: 32, rotulo: t('32 bits float') }] : [])]}
              />
            ) : null}
            <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold text-tinta">
              {t('Volume final')}
              <select value={baixando.normalizar} onChange={(e) => setBaixando((b) => ({ ...b, normalizar: e.target.value }))} className="h-10 rounded-[var(--radius-controle)] border border-borda-forte bg-superficie px-3 text-sm font-normal" data-normalizar="">
                <option value="nao">{t('Como está (com limitador em −0,3 dB)')}</option>
                <option value="pico">{t('Normalizar o pico em −1 dB')}</option>
                <option value="-14">{t('Loudness −14 LUFS (streaming, música)')}</option>
                <option value="-16">{t('Loudness −16 LUFS (podcast)')}</option>
                <option value="-23">{t('Loudness −23 LUFS (TV, rádio)')}</option>
              </select>
            </label>
            <p className="text-xs text-fraca">
              {t('Sai exatamente o que você ouve: efeitos, volumes, mudo/solo e o limitador do mestre.')} {baixando.normalizar !== 'nao' ? t('O volume é medido numa primeira passada e ajustado sem passar de −1 dB de pico.') : ''}
            </p>
          </>
        ) : null}
      </DialogoBaixar>
    </div>
  )
}

/** Editor de áudio multipista: cortes, efeitos de voz, EQ, limpeza, gravação e mixagem. */
export default function EditorAudio() {
  const pre = usePrefixoSalvo('audio:')
  const [inicial, setInicial] = useState(null)
  const [salvo, setSalvo] = useState(null)
  const [pronto, setPronto] = useState(false)
  const [chave, setChave] = useState(0)

  // Ao abrir: a gravação vinda do gravador ("Editar") ou a edição deixada aberta.
  useEffect(() => {
    let vivo = true
    ;(async () => {
      const entregue = receber('audio/editor')
      if (entregue) {
        apagarTudo(pre)
        const id = novoId('s')
        guardar(`${pre}fonte:${id}`, entregue)
        setInicial({ fontes: [{ id, arquivo: entregue, chave: 'fonte', salvo: true }] })
        setPronto(true)
        return
      }
      const s = await ler(`${pre}projeto`)
      const lista = []
      if (s?.versao === 2) {
        for (const f of s.fontes ?? []) {
          const blob = await ler(`${pre}${f.chave ?? 'fonte'}:${f.id}`)
          if (blob) lista.push({ id: f.id, arquivo: blob instanceof File ? blob : new File([blob], `${f.nome}.wav`, { type: blob.type }), chave: f.chave ?? 'fonte', nome: f.nome, salvo: true })
        }
      } else {
        // Formato antigo: arquivos em sequência + um trecho só.
        for (const id of s?.arquivos ?? []) {
          const arquivo = await ler(`${pre}arquivo:${id}`)
          if (arquivo) lista.push({ id, arquivo, chave: 'arquivo', salvo: true })
        }
      }
      if (!vivo) return
      // O nome da fonte: o do arquivo (gravações guardadas viram File com o nome salvo).
      const fontes = lista.map((x) => ({ ...x, arquivo: x.nome && !(x.arquivo.name ?? '').startsWith(x.nome) ? new File([x.arquivo], `${x.nome}.${extensaoDe(x.arquivo.name ?? '') || 'wav'}`, { type: x.arquivo.type }) : x.arquivo }))
      if (lista.length) {
        setInicial(s?.versao === 2 ? { projeto: s.projeto, fontes, nome: s.nome ?? null } : { antigo: s.o ?? null, fontes })
        setSalvo({ quando: s.salvoEm ?? Date.now() })
      }
      setPronto(true)
    })()
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      {salvo && salvo.aviso !== false ? (
        <AvisoRecuperado
          quando={salvo.quando}
          aoFechar={() => setSalvo((s) => (s ? { ...s, aviso: false } : s))}
          aoRecomecar={() => {
            setSalvo(null)
            setInicial(null)
            setChave((k) => k + 1)
            // Depois de o editor antigo sair (ele grava o que estava pendente ao sair).
            setTimeout(() => apagarTudo(pre), 0)
          }}
        />
      ) : null}
      {pronto ? <Editor key={chave} inicial={inicial} aoDescartarSalvo={() => setSalvo(null)} /> : <Editor key="carregando" inicial={null} pronto={false} />}
    </>
  )
}
