import { useEffect, useMemo, useRef, useState } from 'react'
import { ElementoCaixa, Moldura, PontasLinha, TextoNaPagina, Traco, useVariante } from './Elementos'
import { aplicarFormulario, camposDe, desenhar, estruturaDe, paginaLimpa, temRemocao, textoDe } from './leitura'
import { caixaDe, montarMargens, transformavel } from './modelo'
import { t } from '../../../i18n/index.js'

/*
 * Uma página no editor: o desenho fiel (pdf.js) e, por cima, as camadas:
 *   base      (gira com a página) texto selecionável, campos, OCR, busca,
 *             contornos do que dá para editar;
 *   elementos o que a pessoa pôs (na página como aparece);
 *   moldura   a seleção.
 */

const LADO_MAX = 4096 // lado maior do canvas (zoom alto: limita a memória)

/** Transforma a camada "base" (página sem giro) para a página girada. */
function transformarBase(giro, bw, bh, escala) {
  if (giro === 90) return `translate(${bh * escala}px, 0) rotate(90deg)`
  if (giro === 180) return `translate(${bw * escala}px, ${bh * escala}px) rotate(180deg)`
  if (giro === 270) return `translate(0, ${bw * escala}px) rotate(270deg)`
  return undefined
}

/** Ponto dentro de um elemento (considerando o giro dele)? */
export function pontoNoElemento(el, x, y) {
  const c = caixaDe(el)
  if (!transformavel(el) || !el.rot) return x >= c.x - 3 && x <= c.x + c.w + 3 && y >= c.y - 3 && y <= c.y + c.h + 3
  const cx = el.x + el.w / 2
  const cy = el.y + el.h / 2
  const a = (-(el.rot || 0) * Math.PI) / 180
  const lx = (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a)
  const ly = (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)
  return Math.abs(lx) <= el.w / 2 + 3 && Math.abs(ly) <= el.h / 2 + 3
}

/** Camada de texto do pdf.js (invisível, mas dá para selecionar e copiar). */
function CamadaTexto({ doc, indice, escala }) {
  const [itens, setItens] = useState(null)
  useEffect(() => {
    let vivo = true
    textoDe(doc, indice).then((t) => vivo && setItens(t))
    return () => {
      vivo = false
    }
  }, [doc, indice])
  const medidor = useMemo(() => (typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null), [])
  if (!itens || !medidor) return null
  const { vista } = itens
  return (
    <div className="absolute inset-0 leading-none select-text selection:bg-acento/35" data-camada-texto="">
      {itens.itens.map((it, i) => {
        if (!it.str || !it.transform) return null
        const [a, b, c, d, x, y] = it.transform
        const tam = Math.hypot(c, d)
        if (!tam || Math.abs(b) > tam * 0.02 || Math.abs(c) > tam * 0.02) return null
        medidor.font = `${tam * escala}px sans-serif`
        const larg = medidor.measureText(it.str).width || 1
        return (
          <span
            key={i}
            className="absolute origin-top-left whitespace-pre text-transparent"
            style={{ left: (x - vista[0]) * escala, top: (vista[3] - y - tam * 0.85) * escala, fontSize: tam * escala, fontFamily: 'sans-serif', transform: `scaleX(${(it.width * escala) / larg})` }}
          >
            {it.str}
          </span>
        )
      })}
    </div>
  )
}

/** Cabeçalho, rodapé e marca d'água: os mesmos elementos que vão para o PDF (montarMargens). */
function Margens({ margens, marca, numero, total, meta, W, H, escala }) {
  const vm = useVariante(margens.fonte ?? 'arimo', false, false, `${Object.values(margens.itens ?? {}).join(' ')} 0123456789/`)
  const vw = useVariante(marca.fonte ?? 'arimo', true, false, marca.texto)
  const lista = montarMargens({ vm: margens.ativo ? vm : null, vw: marca.ativo ? vw : null, margens, marca, numero, total, meta, W, H })
  return lista.map((el) => (
    <div key={el.id} className="pointer-events-none absolute" style={{ left: el.x * escala, top: el.y * escala, width: el.w * escala, height: el.h * escala }} data-margem={el.id}>
      <ElementoCaixa el={el} escala={escala} />
    </div>
  ))
}

/** Campos de formulário preenchíveis por cima da página. */
function Campos({ doc, indice, valores, aoMudar, escala, ativo }) {
  const [campos, setCampos] = useState([])
  useEffect(() => {
    let vivo = true
    camposDe(doc, indice).then((c) => vivo && setCampos(c))
    return () => {
      vivo = false
    }
  }, [doc, indice])
  if (!ativo || !campos.length) return null
  const valorDe = (c) => (c.id in valores ? valores[c.id] : c.tipo === 'marcar' || c.tipo === 'opcao' ? c.valor && c.valor !== 'Off' && (c.tipo === 'opcao' ? c.valor === c.exportar : true) : (c.valor ?? ''))
  return (
    <div className="absolute inset-0" data-campos="">
      {campos.map((c) => {
        const estilo = { left: c.x * escala, top: c.y * escala, width: c.w * escala, height: c.h * escala, fontSize: Math.max(8, Math.min(c.h * 0.65, 14)) * escala }
        const comum = 'absolute rounded-[2px] border border-acento/70 bg-acento/10 px-1 text-[#111] focus:bg-white focus:outline-2 focus:outline-acento'
        if (c.tipo === 'texto') {
          const Tag = c.multilinha ? 'textarea' : 'input'
          return <Tag key={c.id} aria-label={c.nome} title={c.nome} disabled={c.somenteLeitura} maxLength={c.maximo ?? undefined} value={valorDe(c) ?? ''} onChange={(e) => aoMudar(c, e.target.value)} className={`${comum} resize-none`} style={estilo} data-campo={c.nome} onPointerDown={(e) => e.stopPropagation()} />
        }
        if (c.tipo === 'lista') {
          return (
            <select key={c.id} aria-label={c.nome} title={c.nome} disabled={c.somenteLeitura} value={Array.isArray(valorDe(c)) ? valorDe(c)[0] : valorDe(c)} onChange={(e) => aoMudar(c, e.target.value)} className={comum} style={estilo} data-campo={c.nome} onPointerDown={(e) => e.stopPropagation()}>
              <option value="" />
              {c.opcoes.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          )
        }
        return (
          <label key={c.id} className="absolute grid cursor-pointer place-items-center rounded-[2px] border border-acento/70 bg-acento/10" style={estilo} title={c.nome} onPointerDown={(e) => e.stopPropagation()}>
            <input type={c.tipo === 'opcao' ? 'radio' : 'checkbox'} disabled={c.somenteLeitura} checked={Boolean(valorDe(c))} onChange={(e) => {
                // Opção (rádio): marcar uma desmarca as outras do mesmo grupo.
                if (c.tipo === 'opcao' && e.target.checked) campos.filter((o) => o.nome === c.nome && o.id !== c.id).forEach((o) => aoMudar(o, false))
                aoMudar(c, e.target.checked)
              }} className="size-[70%] accent-[var(--color-acento)]" data-campo={c.nome} aria-label={c.nome} />
          </label>
        )
      })}
    </div>
  )
}

export function Pagina(props) {
  const { leitura, fonte, pg, numero, total, visual, base, escala, ferramenta, modo, elementos, selecionado, editando, formulario, ocr, busca, buscaAtual, margens, marca, meta, mostrarIncertas } = props
  const { aoClicar, aoArrastar, aoSelecionar, aoMoverElemento, aoComecarMudanca, aoEditarTexto, aoSairTexto, edicaoTexto, aoMudarElemento, aoBloco, aoImagemDaPagina, aoMudarCampo, registrar, aoAviso } = props
  const canvas = useRef(null)
  const caixa = useRef(null)
  const [visivel, setVisivel] = useState(false)
  const [estrutura, setEstrutura] = useState(null)
  const [desenhando, setDesenhando] = useState(null) // rascunho de forma, traço ou marcação
  const [pronta, setPronta] = useState(false)
  const [desenhado, setDesenhado] = useState(null) // o que foi tirado, na versão que o canvas mostra agora

  const original = !pg.branca && leitura?.doc
  const rotacaoTotal = pg.branca ? 0 : ((leitura?.rotacoes?.[pg.indice] ?? 0) + pg.giro) % 360
  const conteudoEditavel = original && rotacaoTotal === 0
  const verEstrutura = conteudoEditavel && visivel && ['texto', 'imagem', 'anotar'].includes(ferramenta)

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { rootMargin: '900px 0px' })
    obs.observe(caixa.current)
    return () => obs.disconnect()
  }, [])

  // Desenho: o PDF original ou a página limpa (sem o que foi tirado), com os campos preenchidos.
  const removidos = pg.removidos
  const chaveRem = JSON.stringify(removidos ?? null)
  const valoresForm = formulario?.[pg.fonte]
  const chaveForm = JSON.stringify(valoresForm ?? null)
  useEffect(() => {
    if (!visivel || !original) {
      if (!visivel && canvas.current) {
        // Longe da tela: devolve a memória do desenho.
        canvas.current.width = 0
        canvas.current.height = 0
        setPronta(false)
      }
      return undefined
    }
    const ctl = new AbortController()
    const chave = chaveRem
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1
    const escalaReal = Math.min(escala * dpr, LADO_MAX / Math.max(visual.w, visual.h))
    ;(async () => {
      let doc = leitura.doc
      let n = pg.indice + 1
      if (temRemocao(pg)) {
        doc = await paginaLimpa(pg.fonte, fonte.arquivo, pg.indice, removidos)
        n = 1
      } else if (valoresForm) aplicarFormulario(doc, valoresForm)
      if (ctl.signal.aborted) return
      const campos = temRemocao(pg) ? 'normal' : ferramenta === 'formulario' ? 'ocultos' : valoresForm ? 'valores' : 'normal'
      await desenhar(doc, n, pg.giro, escalaReal, canvas.current, { campos, sinal: ctl.signal })
      if (!ctl.signal.aborted) {
        setPronta(true)
        setDesenhado(chave)
      }
    })().catch(() => {})
    return () => ctl.abort()
  }, [visivel, original, leitura, fonte, pg.indice, pg.giro, chaveRem, chaveForm, escala, visual.w, visual.h, ferramenta === 'formulario']) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!verEstrutura) return undefined
    let vivo = true
    estruturaDe(fonte.arquivo, leitura.doc, pg.indice)
      .then((e) => vivo && setEstrutura(e))
      .catch(() => vivo && setEstrutura({ blocos: [], imagens: [], inclinados: [], erro: true }))
    return () => {
      vivo = false
    }
  }, [verEstrutura, fonte, leitura, pg.indice])

  const ponto = (e) => {
    const r = caixa.current.getBoundingClientRect()
    return [(e.clientX - r.left) / escala, (e.clientY - r.top) / escala]
  }

  /* Ferramentas que arrastam para criar (formas, caneta, marcações). */
  const desenhaAoArrastar = ferramenta === 'formas' || (ferramenta === 'anotar' && ['destaque', 'sublinhado', 'tachado', 'caneta', 'marca'].includes(modo))
  const linhasTexto = useMemo(() => {
    const l = []
    if (conteudoEditavel && estrutura) for (const b of estrutura.blocos) for (const x of b.linhas) l.push({ x0: x.x0, x1: x.x1, base: x.base, tamanho: x.tamanho, n: x.texto.length })
    const o = ocr?.palavras
    if (o?.length && pg.giro === 0) {
      // Palavras do OCR em linhas.
      const ordem = [...o].sort((p, q) => p.y + p.h / 2 - (q.y + q.h / 2) || p.x - q.x)
      for (const w of ordem) {
        const ultima = l.find((x) => x.ocr && Math.abs(x.base - (w.y + w.h)) < w.h * 0.5)
        if (ultima) {
          ultima.x0 = Math.min(ultima.x0, w.x)
          ultima.x1 = Math.max(ultima.x1, w.x + w.w)
        } else l.push({ x0: w.x, x1: w.x + w.w, base: w.y + w.h, tamanho: w.h / 0.75, ocr: true })
      }
    }
    return l.sort((p, q) => p.base - q.base || p.x0 - q.x0)
  }, [conteudoEditavel, estrutura, ocr, pg.giro])

  /** Retângulos de marcação de texto entre dois pontos (como selecionar texto). */
  const retangulosEntre = (a, b) => {
    const [ini, fim] = a[1] <= b[1] ? [a, b] : [b, a]
    const dentro = linhasTexto.filter((l) => l.base + l.tamanho * 0.25 >= ini[1] && l.base - l.tamanho * 0.85 <= fim[1])
    if (!dentro.length) return null
    return dentro
      .map((l, i) => {
        let x0 = l.x0
        let x1 = l.x1
        if (dentro.length === 1) {
          x0 = Math.max(l.x0, Math.min(a[0], b[0]))
          x1 = Math.min(l.x1, Math.max(a[0], b[0]))
        } else if (i === 0) x0 = Math.max(l.x0, ini[0])
        else if (i === dentro.length - 1) x1 = Math.min(l.x1, fim[0])
        return [x0, l.base - l.tamanho * 0.85, Math.max(0, x1 - x0), l.tamanho * 1.1]
      })
      .filter((r) => r[2] > 0.5)
  }

  const aoApertar = (e) => {
    if (e.button !== 0) return
    const alvoVazio = e.target === caixa.current || e.target === canvas.current || e.target.closest?.('[data-fundo-clicavel]')
    if (!alvoVazio && !desenhaAoArrastar) return
    const [x, y] = ponto(e)
    if (!desenhaAoArrastar) {
      if (ferramenta === 'selecionar') return aoSelecionar(null) // deixa selecionar texto
      e.preventDefault()
      return aoClicar(pg.id, x, y)
    }
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      // ponteiro que já soltou: segue sem capturar
    }
    const ini = [x, y]
    let moveu = false
    const pontos = [[x, y]]
    const mover = (ev) => {
      const [px, py] = ponto(ev)
      if (Math.hypot(px - ini[0], py - ini[1]) * escala > 3) moveu = true
      if (!moveu) return
      if (ferramenta === 'anotar' && (modo === 'caneta' || modo === 'marca')) {
        pontos.push([px, py])
        setDesenhando({ tipo: 'caneta', modo, pontos: [...pontos] })
      } else if (ferramenta === 'anotar') {
        setDesenhando({ tipo: 'marcacao', estilo: modo, retangulos: retangulosEntre(ini, [px, py]) ?? [[Math.min(ini[0], px), Math.min(ini[1], py), Math.abs(px - ini[0]), Math.abs(py - ini[1])]] })
      } else setDesenhando({ tipo: 'forma', x0: ini[0], y0: ini[1], x1: px, y1: py, shift: ev.shiftKey })
    }
    const soltar = (ev) => {
      removeEventListener('pointermove', mover)
      removeEventListener('pointerup', soltar)
      setDesenhando(null)
      const [px, py] = ponto(ev)
      if (!moveu) {
        // Clique sem arrastar: seleciona o que estiver embaixo (de cima para baixo).
        const alvo = [...elementos].reverse().find((el) => pontoNoElemento(el, x, y))
        if (alvo) return aoSelecionar(alvo.id)
        if (ferramenta === 'formas') return aoArrastar(pg.id, { tipo: 'forma', x0: x - 60, y0: y - 40, x1: x + 60, y1: y + 40, clique: true })
        if (ferramenta === 'anotar') return aoSelecionar(null)
        return undefined
      }
      if (ferramenta === 'anotar' && (modo === 'caneta' || modo === 'marca')) aoArrastar(pg.id, { tipo: 'caneta', pontos: simplificar(pontos) })
      else if (ferramenta === 'anotar') aoArrastar(pg.id, { tipo: 'marcacao', estilo: modo, retangulos: retangulosEntre(ini, [px, py]) ?? [[Math.min(ini[0], px), Math.min(ini[1], py), Math.abs(px - ini[0]), Math.abs(py - ini[1])]] })
      else aoArrastar(pg.id, { tipo: 'forma', x0: ini[0], y0: ini[1], x1: px, y1: py, shift: ev.shiftKey })
      return undefined
    }
    addEventListener('pointermove', mover)
    addEventListener('pointerup', soltar)
    return undefined
  }

  const moverElemento = (el) => (e) => {
    if (e.button !== 0 || desenhaAoArrastar) return
    e.stopPropagation()
    if (editando === el.id) return
    e.preventDefault()
    aoSelecionar(el.id)
    const ini = { x: e.clientX, y: e.clientY }
    let comecou = false
    const mover = (ev) => {
      const dx = (ev.clientX - ini.x) / escala
      const dy = (ev.clientY - ini.y) / escala
      if (!comecou && Math.hypot(dx, dy) * escala < 2) return
      if (!comecou) aoComecarMudanca(el.id)
      comecou = true
      aoMoverElemento(el.id, dx, dy)
    }
    const soltar = () => {
      removeEventListener('pointermove', mover)
      removeEventListener('pointerup', soltar)
      if (!comecou && ferramenta === 'texto' && el.tipo === 'texto' && selecionado === el.id) aoEditarTexto(el.id)
    }
    addEventListener('pointermove', mover)
    addEventListener('pointerup', soltar)
  }

  // Enquanto o canvas ainda mostra o original (a página limpa está sendo desenhada),
  // o que veio do PDF fica invisível: senão o texto aparece duplicado por um instante.
  const atrasado = !pg.branca && desenhado !== chaveRem
  const oculto = (el) => (atrasado && el.origem ? { opacity: 0 } : null)
  const W = visual.w
  const H = visual.h
  const sel = elementos.find((el) => el.id === selecionado)
  const cursor = ferramenta === 'selecionar' || ferramenta === 'paginas' || ferramenta === 'documento' || ferramenta === 'ocr' || ferramenta === 'formulario' ? 'cursor-auto' : ferramenta === 'texto' ? 'cursor-text' : 'cursor-crosshair'

  return (
    <div
      ref={(el) => {
        caixa.current = el
        registrar(pg.id, el)
      }}
      data-pagina={numero}
      onPointerDown={aoApertar}
      onDoubleClick={(e) => {
        const [x, y] = ponto(e)
        const alvo = [...elementos].reverse().find((el) => el.tipo === 'texto' && pontoNoElemento(el, x, y))
        if (alvo) aoEditarTexto(alvo.id)
      }}
      className={`relative mx-auto shrink-0 bg-white shadow-[var(--shadow-cartao)] select-none ${cursor}`}
      style={{ width: W * escala, height: H * escala }}
    >
      {pg.branca ? null : <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" aria-label={t('Página {n}', { n: numero })} />}
      {!pg.branca && !pronta ? <div className="esqueleto pointer-events-none absolute inset-0" /> : null}

      {/* Camada base: gira junto com a página */}
      {original && visivel ? (
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: base.w * escala, height: base.h * escala, transform: transformarBase(pg.giro, base.w, base.h, escala) }}>
          {ferramenta === 'selecionar' && !temRemocao(pg) && !leitura.rotacoes?.[pg.indice] ? <CamadaTexto doc={leitura.doc} indice={pg.indice} escala={escala} /> : null}
          {ocr?.palavras?.length ? (
            <div className="absolute inset-0 select-text selection:bg-acento/35" data-ocr="">
              {ocr.palavras.map((w, i) => (
                <span
                  key={i}
                  className={`absolute leading-none whitespace-pre text-transparent ${mostrarIncertas && w.c < 60 ? 'rounded-[2px] bg-[#f59e0b]/35 outline outline-[#f59e0b]' : ''}`}
                  style={{ left: w.x * escala, top: w.y * escala, width: w.w * escala, height: w.h * escala, fontSize: w.h * escala * 0.9 }}
                  title={mostrarIncertas && w.c < 60 ? t('Confiança baixa ({c}%): pode estar errado', { c: w.c }) : undefined}
                  data-incerta={w.c < 60 ? '' : undefined}
                >
                  {w.t}{' '}
                </span>
              ))}
            </div>
          ) : null}
          {busca?.length ? (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {busca.map((r, i) => (
                <span key={i} className={`absolute rounded-[1px] ${r.atual ? 'bg-[#f97316]/55 outline-2 outline-[#f97316]' : 'bg-[#facc15]/45'}`} style={{ left: r.x * escala, top: r.y * escala, width: r.w * escala, height: r.h * escala, mixBlendMode: 'multiply' }} data-busca={r.atual ? 'atual' : ''} />
              ))}
            </div>
          ) : null}
          <Campos doc={leitura.doc} indice={pg.indice} valores={valoresForm ?? {}} aoMudar={(c, v) => aoMudarCampo(pg.fonte, c, v)} escala={escala} ativo={ferramenta === 'formulario' && !temRemocao(pg)} />
        </div>
      ) : null}

      {/* O que dá para editar no conteúdo original */}
      {verEstrutura && estrutura && ferramenta === 'texto' ? (
        <div className="absolute inset-0" data-fundo-clicavel="">
          {estrutura.blocos.filter((b) => !b.trechos?.some((t) => removidos?.textos?.includes(t))).map((b) => (
            <button
              key={b.id}
              type="button"
              aria-label={b.editavel ? t('Editar o texto “{texto}”', { texto: b.texto.slice(0, 40) }) : t('Texto que não dá para editar: {texto}', { texto: b.texto.slice(0, 40) })}
              title={b.editavel ? [b.fonteExata ? (b.fonteOriginal ?? t('Texto')) : t('{fonte} (fonte parecida)', { fonte: b.fonteOriginal ?? t('Texto') }), t('clique para editar'), b.misto ? t('tem partes com outro estilo: ao editar, fica tudo no estilo principal') : null].filter(Boolean).join(' · ') : b.motivo && t(b.motivo)}
              data-bloco={b.editavel ? 'editavel' : 'travado'}
              data-texto-bloco={b.texto.slice(0, 60)}
              onPointerDown={(e) => {
                e.stopPropagation()
                e.preventDefault()
                if (b.editavel) aoBloco(pg, b)
                else aoAviso(b.motivo && t(b.motivo))
              }}
              className={`absolute rounded-[2px] outline-1 transition-colors ${b.editavel ? 'cursor-text outline-dashed outline-acento/0 hover:bg-acento/10 hover:outline-acento' : 'cursor-not-allowed outline-dashed outline-transparent hover:outline-[#f59e0b]'}`}
              style={{ left: (b.x0 - 2) * escala, top: b.topo * escala, width: (b.x1 - b.x0 + 4) * escala, height: (b.fundo - b.topo) * escala }}
            />
          ))}
        </div>
      ) : null}
      {verEstrutura && estrutura && ferramenta === 'imagem' ? (
        <div className="absolute inset-0" data-fundo-clicavel="">
          {estrutura.imagens.filter((im) => !removidos?.imagens?.includes(im.id)).map((im) => (
            <button
              key={im.id}
              type="button"
              aria-label={t('Imagem do PDF: clique para mexer nela')}
              title={im.editavel ? t('Clique para mover, trocar, recortar ou apagar esta imagem') : im.motivo && t(im.motivo)}
              data-imagem-pagina={im.id}
              onPointerDown={(e) => {
                e.stopPropagation()
                e.preventDefault()
                if (im.editavel) aoImagemDaPagina(pg, im)
                else aoAviso(im.motivo && t(im.motivo))
              }}
              className="absolute outline-2 outline-dashed outline-acento/40 hover:bg-acento/10 hover:outline-acento"
              style={{ left: im.x * escala, top: im.y * escala, width: im.w * escala, height: im.h * escala }}
            />
          ))}
        </div>
      ) : null}

      <Margens margens={margens} marca={marca} numero={numero} total={total} meta={meta} W={W} H={H} escala={escala} />

      {/* Elementos */}
      {elementos.map((el) =>
        ['linha', 'seta', 'caneta', 'marcacao'].includes(el.tipo) ? (
          <div key={el.id} className="contents" data-elemento={el.tipo}>
            <Traco el={el} escala={escala} W={W} H={H} />
            <div
              onPointerDown={moverElemento(el)}
              className={`absolute ${desenhaAoArrastar ? 'pointer-events-none' : 'cursor-move'}`}
              style={(() => {
                const c = caixaDe(el)
                return { left: c.x * escala, top: c.y * escala, width: c.w * escala, height: c.h * escala }
              })()}
            />
          </div>
        ) : (
          <div
            key={el.id}
            onPointerDown={moverElemento(el)}
            data-elemento={el.tipo}
            data-id={el.id}
            className={`absolute touch-none ${desenhaAoArrastar ? 'pointer-events-none' : ferramenta === 'texto' && el.tipo === 'texto' ? 'cursor-text' : 'cursor-move'} ${el.id === selecionado ? '' : 'hover:outline-1 hover:outline-dashed hover:outline-acento/60'}`}
            style={{ left: el.x * escala, top: el.y * escala, width: (el.tipo === 'comentario' ? 20 : el.w) * escala, height: (el.tipo === 'comentario' ? 20 : el.h) * escala, ...oculto(el) }}
          >
            <ElementoCaixa el={el} escala={escala} editando={editando === el.id} />
          </div>
        ),
      )}

      {/* Rascunho do que está sendo desenhado */}
      {desenhando?.tipo === 'forma' ? <RascunhoForma d={desenhando} escala={escala} modo={modo} /> : null}
      {desenhando?.tipo === 'caneta' ? <Traco el={{ tipo: 'caneta', modo: desenhando.modo, pontos: desenhando.pontos, ...props.estiloAnotar }} escala={escala} W={W} H={H} /> : null}
      {desenhando?.tipo === 'marcacao' ? <Traco el={{ tipo: 'marcacao', estilo: desenhando.estilo, retangulos: desenhando.retangulos, cor: props.estiloAnotar?.corMarca }} escala={escala} W={W} H={H} /> : null}

      {/* Seleção e edição */}
      {sel && editando !== sel.id ? (
        sel.tipo === 'linha' || sel.tipo === 'seta' ? (
          <>
            <Moldura el={sel} escala={escala} />
            <PontasLinha el={sel} escala={escala} aoMudar={(patch, fim) => aoMudarElemento(sel.id, patch, fim)} aoComecar={() => aoComecarMudanca(sel.id)} />
          </>
        ) : (
          <Moldura el={sel} escala={escala} aoMudar={(patch, fim) => aoMudarElemento(sel.id, patch, fim)} aoComecar={() => aoComecarMudanca(sel.id)} />
        )
      ) : null}
      {editando && elementos.some((el) => el.id === editando) ? <TextoNaPagina el={elementos.find((el) => el.id === editando)} escala={escala} oculto={Boolean(oculto(elementos.find((el) => el.id === editando)))} aoMudar={(patch) => aoMudarElemento(editando, patch)} aoSair={aoSairTexto} {...edicaoTexto} /> : null}
    </div>
  )
}

function RascunhoForma({ d, escala, modo }) {
  if (modo === 'linha' || modo === 'seta') {
    return (
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <line x1={d.x0 * escala} y1={d.y0 * escala} x2={d.x1 * escala} y2={d.y1 * escala} stroke="var(--color-acento)" strokeWidth="2" strokeDasharray="5 4" />
      </svg>
    )
  }
  let w = Math.abs(d.x1 - d.x0)
  let h = Math.abs(d.y1 - d.y0)
  if (d.shift) w = h = Math.max(w, h)
  const x = d.x1 < d.x0 ? d.x0 - w : d.x0
  const y = d.y1 < d.y0 ? d.y0 - h : d.y0
  return <div className={`pointer-events-none absolute border-2 border-dashed border-acento ${modo === 'elipse' ? 'rounded-[50%]' : ''}`} style={{ left: x * escala, top: y * escala, width: w * escala, height: h * escala }} />
}

/** Menos pontos num traço (sem mudar o desenho): Ramer–Douglas–Peucker simples. */
function simplificar(pontos, tol = 0.6) {
  if (pontos.length < 3) return pontos
  const dist = (p, a, b) => {
    const [x, y] = p
    const [x1, y1] = a
    const [x2, y2] = b
    const l = Math.hypot(x2 - x1, y2 - y1) || 1
    return Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / l
  }
  let max = 0
  let idx = 0
  for (let i = 1; i < pontos.length - 1; i += 1) {
    const d = dist(pontos[i], pontos[0], pontos[pontos.length - 1])
    if (d > max) {
      max = d
      idx = i
    }
  }
  if (max <= tol) return [pontos[0], pontos[pontos.length - 1]]
  return [...simplificar(pontos.slice(0, idx + 1), tol).slice(0, -1), ...simplificar(pontos.slice(idx), tol)]
}
