import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { Caixa, Deslizante, Segmentado, Seletor } from '../../../componentes/ui'
import { useTema } from '../../../nucleo/preferencias'
import { TAXA } from './dsp.js'
import { EFEITOS, FREQS_GRAFICO, TIPOS_BANDA, formatarParam, opcoesTraduzidas, padraoDe, respostaEq } from './efeitos.js'
import { t, tagIdioma, tc } from '../../../i18n/index.js'

/* ─── Um parâmetro ────────────────────────────────────────────────────────── */

/** Controle de um parâmetro: deslizante (com o valor escrito), opções ou caixa. */
export function ControleParam({ def, valor, aoMudar }) {
  if (def.tipo === 'caixa') return <Caixa rotulo={t(def.rotulo)} marcado={Boolean(valor)} aoMudar={aoMudar} />
  if (def.tipo === 'opcao') {
    if (def.opcoes.length <= 3) return <Segmentado rotulo={t(def.rotulo)} valor={valor} aoMudar={aoMudar} opcoes={opcoesTraduzidas(def.opcoes)} />
    return <Seletor rotulo={t(def.rotulo)} valor={valor} aoMudar={aoMudar} opcoes={opcoesTraduzidas(def.opcoes)} />
  }
  return <Deslizante rotulo={t(def.rotulo)} valor={valor} aoMudar={aoMudar} min={def.min} max={def.max} passo={def.passo} padrao={def.padrao} formatar={(v) => formatarParam(def, v)} />
}

/** Todos os parâmetros de um efeito. */
export function ParamsEfeito({ ef, aoMudar }) {
  const def = EFEITOS[ef.tipo]
  if (!def) return null
  const p = { ...padraoDe(ef.tipo), ...ef.p }
  return (
    <div className="flex flex-col gap-3.5">
      {def.params.map((d) => (
        <ControleParam key={d.id} def={d} valor={p[d.id]} aoMudar={(v) => aoMudar({ ...ef, p: { ...ef.p, [d.id]: v } })} />
      ))}
    </div>
  )
}

/* ─── A cadeia ────────────────────────────────────────────────────────────── */

/**
 * Cadeia de efeitos: na ordem em que o som passa. Cada um liga/desliga,
 * sobe/desce, abre os ajustes e sai. `extra(ef)` desenha algo a mais num
 * efeito (ex.: o equalizador visual, a captura do ruído).
 */
export function Cadeia({ cadeia, aoMudar, aberto, aoAbrir, extra, vazio = t('Nenhum efeito aqui ainda.') }) {
  if (!cadeia.length) return <p className="rounded-lg border border-dashed border-borda px-3 py-4 text-center text-xs text-fraca">{vazio}</p>
  const mover = (i, d) => {
    const j = i + d
    if (j < 0 || j >= cadeia.length) return
    const nova = [...cadeia]
    ;[nova[i], nova[j]] = [nova[j], nova[i]]
    aoMudar(nova)
  }
  return (
    <ol className="flex flex-col gap-1.5" aria-label={t('Cadeia de efeitos')} data-cadeia="">
      {cadeia.map((ef, i) => {
        const def = EFEITOS[ef.tipo]
        const nome = def ? t(def.nome) : ef.tipo
        const abrir = aberto === ef.id
        return (
          <li key={ef.id} className={`rounded-xl border ${abrir ? 'border-borda-forte bg-superficie' : 'border-borda bg-superficie'}`} data-efeito={ef.tipo}>
            <div className="flex items-center gap-1 py-1 pr-1 pl-2">
              <input
                type="checkbox"
                checked={ef.ativo}
                onChange={(e) => aoMudar(cadeia.map((x) => (x.id === ef.id ? { ...x, ativo: e.target.checked } : x)))}
                aria-label={t('Ligar {nome}', { nome })}
                title={ef.ativo ? t('Ligado (clique para desligar e comparar)') : t('Desligado')}
                className="size-4 shrink-0 cursor-pointer accent-[var(--color-marca)]"
                data-ligar-efeito=""
              />
              <button type="button" onClick={() => aoAbrir(abrir ? null : ef.id)} className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1 text-left ${ef.ativo ? 'text-tinta' : 'text-fraca line-through'}`} aria-expanded={abrir}>
                <span className="w-4 shrink-0 text-center text-[0.6875rem] font-bold text-fraca tabular-nums">{i + 1}</span>
                <Icone nome={def?.icone ?? 'efeitos'} tamanho={15} className="shrink-0 text-fraca" />
                <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold">{nome}</span>
                <Icone nome="setaBaixo" tamanho={14} className={`shrink-0 text-fraca transition-transform ${abrir ? 'rotate-180' : ''}`} />
              </button>
              <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={t('Subir (antes na cadeia)')} title={t('Subir (o som passa antes)')} className="grid size-7 place-items-center rounded-md text-fraca hover:bg-superficie-2 hover:text-tinta disabled:opacity-30">
                <Icone nome="setaBaixo" tamanho={13} className="rotate-180" />
              </button>
              <button type="button" onClick={() => mover(i, 1)} disabled={i === cadeia.length - 1} aria-label={t('Descer (depois na cadeia)')} title={t('Descer (o som passa depois)')} className="grid size-7 place-items-center rounded-md text-fraca hover:bg-superficie-2 hover:text-tinta disabled:opacity-30">
                <Icone nome="setaBaixo" tamanho={13} />
              </button>
              <button type="button" onClick={() => aoMudar(cadeia.filter((x) => x.id !== ef.id))} aria-label={t('Tirar {nome}', { nome })} title={t('Tirar da cadeia')} className="grid size-7 place-items-center rounded-md text-fraca hover:bg-perigo-suave hover:text-perigo" data-tirar-efeito="">
                <Icone nome="apagar" tamanho={14} />
              </button>
            </div>
            {abrir ? (
              <div className="flex flex-col gap-3.5 border-t border-borda px-3 pt-3 pb-3.5">
                {def?.descricao ? <p className="text-xs text-fraca">{t(def.descricao)}</p> : null}
                {extra?.(ef)}
                <ParamsEfeito ef={ef} aoMudar={(novo) => aoMudar(cadeia.map((x) => (x.id === ef.id ? novo : x)))} />
                <button type="button" onClick={() => aoMudar(cadeia.map((x) => (x.id === ef.id ? { ...x, p: { ...padraoDe(x.tipo), ...(x.p.perfil ? { perfil: x.p.perfil } : {}) } } : x)))} className="self-start text-xs font-semibold text-suave hover:text-tinta">
                  {t('Voltar ao padrão')}
                </button>
              </div>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

/* ─── Equalizador visual ──────────────────────────────────────────────────── */

const F_MIN = 20
const F_MAX = 20000
const DB = 18
const xDeF = (f, w) => (Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN)) * w
const fDeX = (x, w) => F_MIN * (F_MAX / F_MIN) ** (x / w)

/**
 * Curva do equalizador ao vivo (o que cada banda faz e a soma), com o
 * espectro do que está tocando atrás. No paramétrico, os pontos arrastam
 * (frequência e ganho) e a roda do mouse muda a largura (Q).
 */
export function CurvaEq({ p, aoMudar, analisador, tocando }) {
  const cv = useRef(null)
  const tema = useTema()
  const espectro = useRef(null)
  const [foco, setFoco] = useState(null)
  const pRef = useRef(p)
  pRef.current = p

  const desenhar = () => {
    const el = cv.current
    if (!el) return
    const dpr = window.devicePixelRatio || 1
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h) return
    if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr)
    if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr)
    const c = el.getContext('2d')
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, w, h)
    const css = getComputedStyle(el)
    const borda = css.getPropertyValue('--color-borda').trim()
    const fraca = css.getPropertyValue('--color-fraca').trim()
    const acento = css.getPropertyValue('--color-acento').trim()
    const yDb = (db) => h / 2 - (db / DB) * (h / 2 - 6)
    // Grade
    c.strokeStyle = borda
    c.fillStyle = fraca
    c.font = '500 9.5px system-ui, sans-serif'
    c.lineWidth = 1
    for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
      const x = Math.round(xDeF(f, w)) + 0.5
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, h)
      c.stroke()
      c.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x + 2, h - 3)
    }
    for (const db of [-12, -6, 0, 6, 12]) {
      const y = Math.round(yDb(db)) + 0.5
      c.globalAlpha = db === 0 ? 1 : 0.6
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(w, y)
      c.stroke()
      c.globalAlpha = 1
      c.fillText(`${db > 0 ? '+' : ''}${db}`, 2, y - 2)
    }
    // Espectro do que está tocando (depois de todos os efeitos)
    const a = analisador
    if (a && tocando) {
      if (!espectro.current || espectro.current.length !== a.frequencyBinCount) espectro.current = new Float32Array(a.frequencyBinCount)
      const dados = espectro.current
      a.getFloatFrequencyData(dados)
      const taxa = a.context.sampleRate
      c.fillStyle = fraca
      c.globalAlpha = 0.25
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w; x += 2) {
        const f = fDeX(x, w)
        const k = Math.min(dados.length - 1, Math.round((f / taxa) * a.fftSize))
        const db = Math.max(-100, dados[k])
        c.lineTo(x, h - ((db + 100) / 100) * h)
      }
      c.lineTo(w, h)
      c.fill()
      c.globalAlpha = 1
    }
    // Curva
    const pts = []
    for (let x = 0; x <= w; x += 2) pts.push(fDeX(x, w))
    const r = respostaEq(pRef.current, pts, TAXA)
    c.strokeStyle = acento
    c.lineWidth = 2
    c.beginPath()
    r.forEach((db, i) => {
      const y = yDb(Math.max(-DB, Math.min(DB, db)))
      if (i === 0) c.moveTo(i * 2, y)
      else c.lineTo(i * 2, y)
    })
    c.stroke()
    c.fillStyle = acento
    c.globalAlpha = 0.12
    c.lineTo(w, yDb(0))
    c.lineTo(0, yDb(0))
    c.fill()
    c.globalAlpha = 1
    // Pontos das bandas (paramétrico)
    if (pRef.current.modo !== 'grafico') {
      ;(pRef.current.bandas ?? []).forEach((b, i) => {
        const x = xDeF(b.f, w)
        const y = ['passaAlta', 'passaBaixa', 'notch'].includes(b.tipo) ? yDb(0) : yDb(b.g)
        c.beginPath()
        c.arc(x, y, foco === i ? 7 : 5.5, 0, Math.PI * 2)
        c.fillStyle = b.ativo === false ? fraca : acento
        c.fill()
        c.strokeStyle = '#fff'
        c.lineWidth = 1.5
        c.stroke()
        c.fillStyle = '#fff'
        c.font = '700 8px system-ui, sans-serif'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText(String(i + 1), x, y + 0.5)
        c.textAlign = 'start'
        c.textBaseline = 'alphabetic'
      })
    }
  }

  useLayoutEffect(desenhar)
  useEffect(() => {
    const el = cv.current
    if (!el) return undefined
    const ro = new ResizeObserver(desenhar)
    ro.observe(el)
    return () => ro.disconnect()
  })
  // Espectro ao vivo enquanto toca.
  useEffect(() => {
    if (!tocando || !analisador) return undefined
    let q = 0
    const laco = () => {
      desenhar()
      q = requestAnimationFrame(laco)
    }
    q = requestAnimationFrame(laco)
    return () => cancelAnimationFrame(q)
  })
  void tema

  const banda = (e) => {
    const r = cv.current.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const h = r.height
    const yDb = (db) => h / 2 - (db / DB) * (h / 2 - 6)
    let melhor = null
    let dist = 14
    ;(p.bandas ?? []).forEach((b, i) => {
      const by = ['passaAlta', 'passaBaixa', 'notch'].includes(b.tipo) ? yDb(0) : yDb(b.g)
      const d = Math.hypot(xDeF(b.f, r.width) - x, by - y)
      if (d < dist) {
        dist = d
        melhor = i
      }
    })
    return melhor
  }

  const aoApertar = (e) => {
    if (p.modo === 'grafico') return
    const i = banda(e)
    if (i == null) return
    setFoco(i)
    const alvo = e.currentTarget
    alvo.setPointerCapture(e.pointerId)
    const mover = (ev) => {
      const r = alvo.getBoundingClientRect()
      const f = Math.round(Math.min(F_MAX, Math.max(F_MIN, fDeX(ev.clientX - r.left, r.width))))
      const g = Math.round(Math.max(-DB, Math.min(DB, ((r.height / 2 - (ev.clientY - r.top)) / (r.height / 2 - 6)) * DB)) * 2) / 2
      const bandas = pRef.current.bandas.map((b, k) => (k === i ? { ...b, f, g: ['passaAlta', 'passaBaixa', 'notch'].includes(b.tipo) ? b.g : g } : b))
      aoMudar({ ...pRef.current, bandas })
    }
    const soltar = () => {
      alvo.removeEventListener('pointermove', mover)
      alvo.removeEventListener('pointerup', soltar)
    }
    alvo.addEventListener('pointermove', mover)
    alvo.addEventListener('pointerup', soltar)
  }

  useEffect(() => {
    const el = cv.current
    if (!el) return undefined
    const roda = (e) => {
      if (pRef.current.modo === 'grafico') return
      const i = banda(e)
      if (i == null) return
      e.preventDefault()
      const bandas = pRef.current.bandas.map((b, k) => (k === i ? { ...b, q: Math.round(Math.min(12, Math.max(0.2, b.q * Math.exp(-e.deltaY * 0.002))) * 100) / 100 } : b))
      aoMudar({ ...pRef.current, bandas })
    }
    el.addEventListener('wheel', roda, { passive: false })
    return () => el.removeEventListener('wheel', roda)
  })

  return (
    <canvas
      ref={cv}
      className={`block h-44 w-full rounded-lg bg-superficie-2 ${p.modo === 'grafico' ? '' : 'cursor-grab'}`}
      onPointerDown={aoApertar}
      onPointerMove={(e) => p.modo !== 'grafico' && !e.buttons && setFoco(banda(e))}
      onPointerLeave={() => setFoco(null)}
      aria-label={t('Curva do equalizador: arraste os pontos (frequência e ganho); roda do mouse muda a largura')}
      data-curva-eq=""
    />
  )
}

/** Equalizador: curva + controles das bandas (paramétrico) ou 10 faixas (gráfico). */
export function EditorEq({ p, aoMudar, analisador, tocando }) {
  const [banda, setBanda] = useState(0)
  const b = p.bandas?.[banda]
  const mudarBanda = (m) => aoMudar({ ...p, bandas: p.bandas.map((x, i) => (i === banda ? { ...x, ...m } : x)) })
  return (
    <div className="flex flex-col gap-3">
      <CurvaEq p={p} aoMudar={aoMudar} analisador={analisador} tocando={tocando} />
      <Segmentado
        valor={p.modo ?? 'parametrico'}
        aoMudar={(v) => aoMudar({ ...p, modo: v })}
        opcoes={[
          { valor: 'parametrico', rotulo: t('Paramétrico') },
          { valor: 'grafico', rotulo: t('Gráfico (10)') },
        ]}
      />
      {p.modo === 'grafico' ? (
        <div className="grid grid-cols-10 gap-0.5" data-eq-grafico="">
          {FREQS_GRAFICO.map((f, i) => {
            const v = p.grafico?.[i] ?? 0
            return (
              <label key={f} className="flex flex-col items-center gap-1">
                <span className="text-[0.625rem] font-semibold text-tinta tabular-nums">{v > 0 ? `+${v}` : v}</span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={v}
                  onChange={(e) => aoMudar({ ...p, grafico: FREQS_GRAFICO.map((_, k) => (k === i ? Number(e.target.value) : (p.grafico?.[k] ?? 0))) })}
                  onDoubleClick={() => aoMudar({ ...p, grafico: FREQS_GRAFICO.map((_, k) => (k === i ? 0 : (p.grafico?.[k] ?? 0))) })}
                  aria-label={`${f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}`}
                  className="h-28 w-4 cursor-pointer accent-[var(--color-acento)] [writing-mode:vertical-lr] [direction:rtl]"
                />
                <span className="text-[0.5625rem] text-fraca tabular-nums">{f >= 1000 ? `${f / 1000}k` : f}</span>
              </label>
            )
          })}
        </div>
      ) : b ? (
        <div className="flex flex-col gap-3">
          <div role="tablist" aria-label={t('Bandas')} className="grid grid-cols-5 gap-1 rounded-xl bg-superficie-2 p-1">
            {p.bandas.map((x, i) => (
              <button key={i} type="button" role="tab" aria-selected={banda === i} onClick={() => setBanda(i)} className={`rounded-lg py-1 text-xs font-bold tabular-nums ${banda === i ? 'bg-superficie text-tinta shadow-[var(--shadow-cartao)]' : 'text-suave hover:text-tinta'} ${x.ativo === false ? 'line-through opacity-60' : ''}`}>
                {i + 1}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <Seletor className="flex-1" rotulo={t('Tipo')} valor={b.tipo} aoMudar={(v) => mudarBanda({ tipo: v })} opcoes={opcoesTraduzidas(TIPOS_BANDA)} />
            <div className="pb-2.5">
              <Caixa rotulo={t('Ligada')} marcado={b.ativo !== false} aoMudar={(v) => mudarBanda({ ativo: v })} />
            </div>
          </div>
          <Deslizante rotulo={t('Frequência')} valor={Math.log10(b.f)} min={Math.log10(20)} max={Math.log10(20000)} passo={0.005} aoMudar={(v) => mudarBanda({ f: Math.round(10 ** v) })} formatar={() => (b.f >= 1000 ? `${(b.f / 1000).toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })} kHz` : `${b.f} Hz`)} />
          {['passaAlta', 'passaBaixa', 'notch'].includes(b.tipo) ? null : <Deslizante rotulo={t('Ganho')} valor={b.g} min={-18} max={18} passo={0.5} padrao={0} aoMudar={(v) => mudarBanda({ g: v })} formatar={(v) => `${v > 0 ? '+' : ''}${v.toLocaleString(tagIdioma())} dB`} />}
          <Deslizante rotulo={b.tipo === 'graves' || b.tipo === 'agudos' ? tc('eq', 'Inclinação') : t('Largura (Q)')} valor={b.q} min={0.2} max={b.tipo === 'notch' ? 30 : 12} passo={0.05} aoMudar={(v) => mudarBanda({ q: v })} formatar={(v) => v.toLocaleString(tagIdioma(), { maximumFractionDigits: 2 })} />
        </div>
      ) : null}
      <Deslizante rotulo={t('Ganho geral')} valor={p.ganho ?? 0} min={-12} max={12} passo={0.5} padrao={0} aoMudar={(v) => aoMudar({ ...p, ganho: v })} formatar={(v) => `${v > 0 ? '+' : ''}${v.toLocaleString(tagIdioma())} dB`} />
    </div>
  )
}

/** Nível ao vivo (barra com pico): `ler()` devolve { pico, rms } em 0…1. */
export function Medidor({ ler, ativo, rotulo = t('Nível'), className = '' }) {
  const barra = useRef(null)
  const picoEl = useRef(null)
  const texto = useRef(null)
  useEffect(() => {
    if (!ativo) return undefined
    let q = 0
    let segura = 0
    let quando = 0
    const laco = (agora) => {
      const v = ler()
      if (v) {
        const db = 20 * Math.log10(Math.max(v.pico, 1e-6))
        const pos = Math.max(0, Math.min(1, (db + 60) / 60))
        if (pos >= segura || agora - quando > 1200) {
          segura = pos
          quando = agora
        }
        if (barra.current) barra.current.style.width = `${(1 - pos) * 100}%`
        if (picoEl.current) picoEl.current.style.left = `${segura * 100}%`
        if (texto.current) texto.current.textContent = db <= -59 ? '−∞' : `${db.toLocaleString(tagIdioma(), { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }).replace('-', '−')} dB`
        if (picoEl.current) picoEl.current.style.background = v.pico >= 0.99 || segura >= 0.995 ? '#ef4444' : ''
      }
      q = requestAnimationFrame(laco)
    }
    q = requestAnimationFrame(laco)
    return () => cancelAnimationFrame(q)
  }, [ativo, ler])
  return (
    <div className={`flex flex-col gap-1 ${className}`} data-medidor="">
      <div className="flex items-center justify-between text-[0.6875rem] font-semibold text-fraca">
        <span>{rotulo}</span>
        <span ref={texto} className="tabular-nums">
          −∞
        </span>
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-[linear-gradient(90deg,#10b981_0%,#10b981_70%,#f59e0b_85%,#ef4444_100%)]">
        <div ref={barra} className="absolute inset-y-0 right-0 bg-superficie-3" style={{ width: '100%' }} />
        <div ref={picoEl} className="absolute inset-y-0 w-0.5 bg-tinta" style={{ left: 0 }} />
      </div>
    </div>
  )
}
