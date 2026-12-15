import { useRef } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { tempo } from '../../../componentes/editor/Comum'
import { AreaTexto, Botao, Caixa, Deslizante } from '../../../componentes/ui'
import { PADRAO_CENSURA } from '../../imagem/_editor/censura'
import { FORMAS, PADRAO_FORMA, ehLinha, estiloDa } from '../../imagem/_editor/formas'
import { Bloqueavel, ControlesCensura, ControlesForma } from '../../imagem/_editor/paineis'
import { Painel, useTopico } from '../../imagem/_editor/painel'
import { ANIMACOES, ESTILOS_TEXTO, FONTES, PADRAO_TEXTO } from '../_projeto'
import { AlvoVideo, Alternar, Lista, Vazio, pct, segundos } from './comum'
import { m, mc, t, tagIdioma, tc, tn } from '../../../i18n/index.js'

/* ─── Legendas (.srt / .vtt) ────────────────────────────────────────────── */

const lerHora = (h) => {
  const m = String(h).trim().replace(',', '.').match(/(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/)
  if (!m) return NaN
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3])
}

/** Lê um arquivo de legendas SRT ou WebVTT: [{ inicio, fim, texto }]. */
export function lerLegendas(texto) {
  const blocos = String(texto).replace(/\r/g, '').replace(/^WEBVTT[^\n]*\n/, '').split(/\n\s*\n/)
  const r = []
  for (const b of blocos) {
    const linhas = b.split('\n').filter((l) => l.trim())
    const i = linhas.findIndex((l) => l.includes('-->'))
    if (i < 0) continue
    const [a, z] = linhas[i].split('-->')
    const inicio = lerHora(a)
    const fim = lerHora(z.trim().split(/\s+/)[0])
    const fala = linhas
      .slice(i + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '')
      .trim()
    if (Number.isFinite(inicio) && Number.isFinite(fim) && fim > inicio && fala) r.push({ inicio, fim, texto: fala })
  }
  return r
}

const hora = (s) => {
  const v = Math.max(0, s)
  const h = Math.floor(v / 3600)
  const m = Math.floor((v % 3600) / 60)
  const seg = Math.floor(v % 60)
  const ms = Math.round((v % 1) * 1000)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')},${String(ms).padStart(3, '0')}`
}
/** Os textos de uma trilha como SRT. */
export const paraSrt = (itens) =>
  itens
    .sort((a, b) => a.inicio - b.inicio)
    .map((c, i) => `${i + 1}\n${hora(c.inicio)} --> ${hora(c.fim)}\n${c.texto}\n`)
    .join('\n')

/* ─── Texto ─────────────────────────────────────────────────────────────── */

const TOPICOS_TEXTO = [
  { id: 'estilos', rotulo: m('Estilos'), icone: 'magica', titulo: m('Estilos prontos') },
  { id: 'texto', rotulo: m('Texto'), icone: 'tipo', titulo: m('Fonte, tamanho, cor e alinhamento') },
  { id: 'contorno', rotulo: m('Contorno'), icone: 'caneta', titulo: m('Contorno, sombra e caixa de fundo') },
  { id: 'animar', rotulo: m('Animar'), icone: 'transicao', titulo: m('Entrada e saída') },
  { id: 'legendas', rotulo: m('Legendas'), icone: 'lista', titulo: m('Importar e exportar legendas (.srt)') },
]
const PESOS = [
  [300, m('Fino')],
  [400, mc('peso', 'Normal')],
  [500, m('Médio')],
  [600, m('Seminegrito')],
  [700, m('Negrito')],
  [800, m('Extranegrito')],
  [900, m('Black')],
]

function AmostraEstilo({ d }) {
  const fam = (FONTES.find((x) => x.id === d.fonte) ?? FONTES[0]).css
  const sombra = d.sombra ? (typeof d.sombra === 'object' ? `0 0 10px ${d.sombra.cor}` : '0 2px 4px rgb(0 0 0 / 0.6)') : undefined
  const contorno = d.contorno ? `${Math.max(1, Math.round(d.espessuraContorno * 18))}px ${d.corContorno}` : undefined
  return (
    <span className="grid h-12 w-full place-items-center overflow-hidden rounded-md bg-[linear-gradient(135deg,#334155,#0f172a)] px-1">
      <span
        className="max-w-full truncate px-1.5 py-0.5 leading-tight"
        style={{ fontFamily: fam, fontWeight: d.peso, color: d.cor, background: d.fundo ? d.corFundo : undefined, borderRadius: 4, textShadow: sombra, WebkitTextStroke: contorno, paintOrder: 'stroke fill', letterSpacing: d.espacamento ? `${d.espacamento}em` : undefined, textTransform: d.maiusculas ? 'uppercase' : undefined, fontSize: 15 }}
      >
        Abc
      </span>
    </span>
  )
}

export function PainelTexto({ cab, ed }) {
  const [topico, setTopico] = useTopico('texto-video', TOPICOS_TEXTO)
  const entradaSrt = useRef(null)
  const c0 = ed.camada?.tipo === 'texto' ? ed.camada : null
  const c = c0 ? { ...PADRAO_TEXTO, ...c0 } : null
  const m = (d) => ed.mudarCamada(c.id, d)
  const contorno = c ? (c.contorno ?? !c.fundo) : false
  const sombra = c && c.sombra ? (typeof c.sombra === 'object' ? c.sombra : { cor: '#000000', opacidade: 0.6, desfoque: 0.18, x: 0, y: 0.06 }) : null
  const textosDaTrilha = c ? ed.p.camadas.filter((x) => x.trilha === c.trilha && x.tipo === 'texto') : []
  const topicos = { chave: 'texto-video', itens: TOPICOS_TEXTO.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Texto') }
  const rodape = (
    <Botao tamanho="p" icone="mais" className="self-start" onClick={() => ed.novaCamada('texto')} disabled={!ed.total} data-novo-texto="">
      {t('Novo texto')}
    </Botao>
  )
  return (
    <Painel {...cab} topicos={topicos} rodape={rodape}>
      {c ? <AlvoVideo ed={ed} tipo="camada" /> : null}
      {topico === 'estilos' ? (
        <>
          <p className="text-xs text-fraca">{c ? t('Clique num estilo para aplicar no texto selecionado.') : t('Clique num estilo para criar um texto no cursor.')}</p>
          <div className="grid grid-cols-2 gap-2">
            {ESTILOS_TEXTO.map((s) => (
              <button key={s.id} type="button" onClick={() => (c ? m(s.d) : ed.novaCamada('texto', s.d))} disabled={!ed.total} className="flex flex-col gap-1 rounded-lg border border-borda p-1.5 text-left text-xs font-semibold text-suave transition-colors hover:border-borda-forte hover:text-tinta disabled:opacity-40" data-estilo-texto={s.id}>
                <AmostraEstilo d={{ ...PADRAO_TEXTO, ...s.d }} />
                {t(s.rotulo)}
              </button>
            ))}
          </div>
        </>
      ) : null}
      {topico !== 'estilos' && topico !== 'legendas' && !c ? <Vazio>{t('Selecione um texto no vídeo ou na linha do tempo, ou crie um novo.')}</Vazio> : null}
      {topico === 'texto' && c ? (
        <>
          <AreaTexto rotulo={t('Texto')} valor={c.texto} aoMudar={(v) => m({ texto: v })} rows={3} className="[&_textarea]:min-h-20 [&_textarea]:font-sans [&_textarea]:text-sm" data-campo-texto="" />
          <Lista rotulo={t('Fonte')} valor={c.fonte} aoMudar={(v) => m({ fonte: v })} estilo={{ fontFamily: (FONTES.find((x) => x.id === c.fonte) ?? FONTES[0]).css }} opcoes={FONTES.map((x) => ({ valor: x.id, rotulo: x.rotulo, estilo: { fontFamily: x.css } }))} />
          <Deslizante rotulo={t('Tamanho')} valor={Math.round(c.tamanho * 1000) / 10} aoMudar={(v) => m({ tamanho: v / 100 })} min={1.5} max={30} passo={0.5} formatar={pct} />
          <Lista rotulo={t('Peso')} valor={c.peso ?? (c.negrito ? 700 : 500)} aoMudar={(v) => m({ peso: Number(v), negrito: Number(v) >= 600 })} opcoes={PESOS.map(([v, r]) => ({ valor: v, rotulo: t(r) }))} />
          <SeletorCor valor={c.cor} aoMudar={(v) => m({ cor: v })} rotulo={t('Cor do texto')} />
          <div className="flex flex-wrap items-center gap-1.5">
            <Alternar rotulo={t('Itálico')} ativo={c.italico} aoMudar={(v) => m({ italico: v })}>
              <i className="font-serif">I</i>
            </Alternar>
            <Alternar rotulo={t('Maiúsculas')} ativo={c.maiusculas} aoMudar={(v) => m({ maiusculas: v })}>
              <span className="text-xs font-bold">AA</span>
            </Alternar>
            <span className="mx-1 h-6 w-px bg-borda" />
            {[
              ['esquerda', t('Alinhar à esquerda'), 'alinharEsquerda'],
              ['centro', t('Centralizar'), 'alinharCentro'],
              ['direita', t('Alinhar à direita'), 'alinharDireita'],
            ].map(([v, rot, ic]) => (
              <Alternar key={v} rotulo={rot} ativo={c.alinhar === v} aoMudar={() => m({ alinhar: v })}>
                <Icone nome={ic} tamanho={16} />
              </Alternar>
            ))}
          </div>
          <Deslizante rotulo={t('Espaço entre letras')} valor={Math.round(c.espacamento * 100)} aoMudar={(v) => m({ espacamento: v / 100 })} min={-10} max={60} formatar={(v) => `${(v / 100).toLocaleString(tagIdioma())} em`} padrao={0} />
          <Deslizante rotulo={t('Espaço entre linhas')} valor={Math.round((c.entrelinha ?? 1.2) * 100)} aoMudar={(v) => m({ entrelinha: v / 100 })} min={80} max={250} formatar={(v) => `${(v / 100).toLocaleString(tagIdioma())}×`} padrao={120} />
          <Deslizante rotulo={t('Opacidade')} valor={Math.round((c.opacidade ?? 1) * 100)} aoMudar={(v) => m({ opacidade: v / 100 })} min={0} max={100} formatar={pct} padrao={100} />
        </>
      ) : null}
      {topico === 'contorno' && c ? (
        <>
          <Caixa rotulo={t('Contorno nas letras')} marcado={contorno} aoMudar={(v) => m({ contorno: v })} />
          <Bloqueavel ativo={contorno}>
            <SeletorCor valor={c.corContorno} aoMudar={(v) => m({ corContorno: v })} rotulo={t('Cor do contorno')} />
            <Deslizante rotulo={t('Espessura do contorno')} valor={Math.round(c.espessuraContorno * 100)} aoMudar={(v) => m({ espessuraContorno: v / 100 })} min={2} max={35} formatar={pct} padrao={12} />
          </Bloqueavel>
          <Caixa rotulo={t('Sombra')} marcado={Boolean(sombra)} aoMudar={(v) => m({ sombra: v ? { cor: '#000000', opacidade: 0.6, desfoque: 0.18, x: 0, y: 0.06 } : false })} />
          <Bloqueavel ativo={Boolean(sombra)}>
            <SeletorCor valor={sombra?.cor ?? '#000000'} aoMudar={(v) => m({ sombra: { ...sombra, cor: v } })} rotulo={t('Cor da sombra')} />
            <Deslizante rotulo={t('Opacidade da sombra')} valor={Math.round((sombra?.opacidade ?? 0.6) * 100)} aoMudar={(v) => m({ sombra: { ...sombra, opacidade: v / 100 } })} min={0} max={100} formatar={pct} />
            <Deslizante rotulo={t('Desfoque da sombra')} valor={Math.round((sombra?.desfoque ?? 0.18) * 100)} aoMudar={(v) => m({ sombra: { ...sombra, desfoque: v / 100 } })} min={0} max={100} formatar={pct} />
            <Deslizante rotulo={t('Distância da sombra')} valor={Math.round((sombra?.y ?? 0.06) * 100)} aoMudar={(v) => m({ sombra: { ...sombra, y: v / 100, x: v / 200 } })} min={-30} max={30} formatar={pct} padrao={6} />
          </Bloqueavel>
          <Caixa rotulo={t('Caixa de fundo')} marcado={Boolean(c.fundo)} aoMudar={(v) => m({ fundo: v, corFundo: c.corFundo ?? '#000000', opacidadeFundo: c.opacidadeFundo ?? 0.55 })} />
          <Bloqueavel ativo={Boolean(c.fundo)}>
            <SeletorCor valor={c.corFundo ?? '#000000'} aoMudar={(v) => m({ corFundo: v })} rotulo={t('Cor da caixa')} />
            <Deslizante rotulo={t('Opacidade da caixa')} valor={Math.round((c.opacidadeFundo ?? 0.55) * 100)} aoMudar={(v) => m({ opacidadeFundo: v / 100 })} min={5} max={100} formatar={pct} />
            <Deslizante rotulo={t('Folga em volta')} valor={Math.round((c.respiro ?? 0.3) * 100)} aoMudar={(v) => m({ respiro: v / 100 })} min={0} max={100} formatar={pct} padrao={30} />
          </Bloqueavel>
        </>
      ) : null}
      {topico === 'animar' && c ? <ControlesAnimacao c={c} m={m} texto /> : null}
      {topico === 'legendas' ? (
        <>
          <input
            ref={entradaSrt}
            type="file"
            accept=".srt,.vtt,text/vtt,application/x-subrip"
            className="sr-only"
            tabIndex={-1}
            aria-label={t('Escolher arquivo de legendas')}
            onChange={async (e) => {
              const a = e.target.files?.[0]
              e.target.value = ''
              if (a) ed.importarLegendas(lerLegendas(await a.text()), a.name)
            }}
            data-entrada-srt=""
          />
          <p className="text-sm text-suave">{t('Importe um arquivo .srt ou .vtt: cada fala vira um texto na hora certa, numa trilha só para as legendas, com o estilo “Legenda”. Depois dá para editar cada uma.')}</p>
          <Botao variante="secundario" tamanho="p" icone="arquivoMais" className="self-start" onClick={() => entradaSrt.current?.click()} data-importar-srt="">
            {t('Importar legendas')}
          </Botao>
          <Bloqueavel ativo={textosDaTrilha.length > 0}>
            <Botao variante="secundario" tamanho="p" icone="baixar" className="self-start" onClick={() => ed.baixarTexto(paraSrt(textosDaTrilha), `${t('legendas')}.srt`)}>
              {t('Baixar os textos desta trilha (.srt)')}
            </Botao>
            <p className="text-xs text-fraca">{c ? tn(textosDaTrilha.length, '{n} texto na trilha do texto selecionado.', '{n} textos na trilha do texto selecionado.') : t('Selecione um texto da trilha de legendas.')}</p>
          </Bloqueavel>
        </>
      ) : null}
    </Painel>
  )
}

/** Animação de entrada e saída (e os fades) de uma camada. */
export function ControlesAnimacao({ c, m, texto = false }) {
  const opcoes = [{ valor: '', rotulo: t('Nenhuma') }, ...ANIMACOES.filter((a) => texto || !a.soTexto).map((a) => ({ valor: a.id, rotulo: t(a.rotulo) }))]
  const dur = Math.max(0.1, c.fim - c.inicio)
  return (
    <>
      {[
        ['animEntrada', t('Entrada'), t('Duração da entrada')],
        ['animSaida', tc('animação', 'Saída'), t('Duração da saída')],
      ].map(([chave, rot, rotDur]) => {
        const an = c[chave]
        return (
          <div key={chave} className="flex flex-col gap-2">
            <Lista rotulo={rot} valor={an?.tipo ?? ''} aoMudar={(v) => m({ [chave]: v ? { tipo: v, dur: an?.dur ?? Math.min(0.6, dur / 2) } : null })} opcoes={opcoes} atributo={`data-${chave}`} />
            <Bloqueavel ativo={Boolean(an)}>
              <Deslizante rotulo={rotDur} valor={an?.dur ?? 0.6} aoMudar={(v) => m({ [chave]: { ...an, dur: v } })} min={0.1} max={Math.max(0.2, Math.min(5, dur))} passo={0.1} formatar={segundos} />
            </Bloqueavel>
          </div>
        )
      })}
      <Deslizante rotulo={t('Fade in')} valor={c.fadeIn ?? 0} aoMudar={(v) => m({ fadeIn: v })} min={0} max={3} passo={0.1} formatar={segundos} padrao={0} />
      <Deslizante rotulo={t('Fade out')} valor={c.fadeOut ?? 0} aoMudar={(v) => m({ fadeOut: v })} min={0} max={3} passo={0.1} formatar={segundos} padrao={0} />
      <p className="text-xs text-fraca">{t('Aparece de {inicio} a {fim}. Para mudar, arraste na linha do tempo ou use Cortar.', { inicio: tempo(c.inicio), fim: tempo(c.fim) })}</p>
    </>
  )
}

/* ─── Elementos: imagem por cima, formas, censura, camada de ajuste ─────── */

const TOPICOS_ELEMENTOS = [
  { id: 'imagem', rotulo: m('Imagem'), icone: 'imagem', titulo: m('Imagem, logo, GIF ou vídeo por cima do vídeo') },
  { id: 'formas', rotulo: m('Formas'), icone: 'formas', titulo: m('Retângulo, círculo, seta, balão…') },
  { id: 'censura', rotulo: m('Censura'), icone: 'censura', titulo: m('Pixelar, desfocar ou tarjar uma área') },
  { id: 'ajuste', rotulo: m('Ajuste'), icone: 'ajustar', titulo: m('Filtro e efeitos só num trecho') },
  { id: 'animar', rotulo: m('Animar'), icone: 'transicao', titulo: m('Entrada e saída do elemento') },
]

export function PainelElementos({ cab, ed }) {
  const [topico, setTopico] = useTopico('elementos', TOPICOS_ELEMENTOS)
  const c = ed.camada
  const forma = c?.tipo === 'forma' ? c : null
  const censura = c?.tipo === 'desfoque' ? c : null
  const ajuste = c?.tipo === 'ajuste' ? c : null
  const porCima = c?.tipo === 'imagem' || c?.tipo === 'video' ? c : null
  const m = (d) => ed.mudarCamada(c.id, d)
  const novaForma = (f) => ed.novaCamada('forma', { ...PADRAO_FORMA, ...(forma ? estiloDa(forma) : {}), forma: f, ...(ehLinha(f) ? { p0: [0.05, 0.5], p1: [0.95, 0.5], h: 0.12, estilo: 'contorno' } : {}) })
  return (
    <Painel {...cab} topicos={{ chave: 'elementos', itens: TOPICOS_ELEMENTOS.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Elementos') }}>
      {topico === 'formas' ? (
        <>
          <p className="text-xs text-fraca">{t('Clique numa forma para pôr no cursor. Depois arraste no vídeo para mover e redimensionar.')}</p>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={t('Formas')}>
            {FORMAS.map((f) => (
              <button key={f.id} type="button" onClick={() => novaForma(f.id)} disabled={!ed.total} title={t(f.rotulo)} aria-label={t(f.rotulo)} className="flex flex-col items-center gap-1 rounded-lg border border-borda px-1 py-2 text-[0.625rem] font-semibold text-suave transition-colors hover:border-borda-forte hover:text-tinta disabled:opacity-40" data-forma={f.id}>
                <Icone nome={f.icone} tamanho={18} />
                <span className="w-full truncate text-center">{t(f.rotulo)}</span>
              </button>
            ))}
          </div>
          {forma ? (
            <div className="flex flex-col gap-3 border-t border-borda pt-4">
              <AlvoVideo ed={ed} tipo="camada" />
              <ControlesForma e={estiloDa(forma)} mudar={m} />
            </div>
          ) : null}
        </>
      ) : null}
      {topico === 'imagem' ? (
        <>
          <button
            type="button"
            onClick={() => ed.importar('sobreposicao')}
            disabled={!ed.total}
            className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-borda-forte px-4 py-6 text-center transition-colors hover:border-acento hover:bg-acento-suave disabled:pointer-events-none disabled:opacity-40"
            data-imagem-por-cima=""
          >
            <span className="grid size-11 place-items-center rounded-full bg-acento-suave text-acento">
              <Icone nome="imagemMais" tamanho={22} />
            </span>
            <span className="text-sm font-semibold text-tinta">{t('Colocar uma imagem por cima do vídeo')}</span>
            <span className="text-xs text-fraca">{t('Logo, foto, GIF ou outro vídeo (PNG com fundo transparente fica sem fundo)')}</span>
          </button>
          <p className="text-xs text-fraca">{t('Ela entra no cursor, numa trilha própria. Arraste no vídeo para mover e pelas alças para mudar o tamanho; na linha do tempo, puxe as pontas para dizer quanto tempo ela aparece.')}</p>
          {porCima ? (
            <div className="flex flex-col gap-3 border-t border-borda pt-4">
              <AlvoVideo ed={ed} tipo="camada" />
              <Deslizante rotulo={t('Opacidade')} valor={Math.round((porCima.opacidade ?? 1) * 100)} aoMudar={(v) => m({ opacidade: v / 100 })} min={0} max={100} formatar={pct} padrao={100} />
              <div className="grid grid-cols-2 gap-2">
                <Botao variante="secundario" tamanho="p" icone="posicao" onClick={() => ed.irPara('transformar')}>
                  {t('Recortar, girar…')}
                </Botao>
                <Botao variante="secundario" tamanho="p" icone="transicao" onClick={() => setTopico('animar')}>
                  {t('Animar')}
                </Botao>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
      {topico === 'censura' ? (
        <>
          <p className="text-xs text-fraca">{t('Cubra rostos, placas ou dados. A área aparece no cursor; arraste no vídeo para posicionar.')}</p>
          <Botao tamanho="p" icone="censura" className="self-start" onClick={() => ed.novaCamada('desfoque', { ...PADRAO_CENSURA, estilo: 'pixel' })} disabled={!ed.total} data-nova-censura="">
            {t('Nova censura')}
          </Botao>
          {censura ? (
            <div className="flex flex-col gap-3 border-t border-borda pt-4">
              <AlvoVideo ed={ed} tipo="camada" />
              <ControlesCensura c={{ ...PADRAO_CENSURA, ...censura }} mudar={m} />
            </div>
          ) : null}
        </>
      ) : null}
      {topico === 'ajuste' ? (
        <>
          <p className="text-sm text-suave">{t('Uma camada de ajuste aplica filtro, ajustes e efeitos em tudo que está embaixo dela, só no trecho em que ela aparece.')}</p>
          <div className="grid grid-cols-2 gap-2">
            <Botao tamanho="p" icone="mais" onClick={() => ed.novaCamada('ajuste', {})} disabled={!ed.total} data-nova-ajuste="">
              {t('No cursor (3 s)')}
            </Botao>
            <Botao variante="secundario" tamanho="p" icone="mais" onClick={() => ed.novaCamada('ajuste', { inicio: 0, fim: ed.total })} disabled={!ed.total}>
              {t('No vídeo todo')}
            </Botao>
          </div>
          {ajuste ? (
            <div className="flex flex-col gap-3 border-t border-borda pt-4">
              <AlvoVideo ed={ed} tipo="camada" />
              <Deslizante rotulo={t('Força do ajuste')} valor={Math.round((ajuste.opacidade ?? 1) * 100)} aoMudar={(v) => m({ opacidade: v / 100 })} min={0} max={100} formatar={pct} padrao={100} />
              <div className="grid grid-cols-2 gap-2">
                <Botao variante="secundario" tamanho="p" icone="filtro" onClick={() => ed.irPara('filtros')}>
                  {t('Filtros')}
                </Botao>
                <Botao variante="secundario" tamanho="p" icone="efeitos" onClick={() => ed.irPara('efeitos')}>
                  {t('Efeitos')}
                </Botao>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
      {topico === 'animar' ? c && c.tipo !== 'audio' && c.tipo !== 'ajuste' ? <><AlvoVideo ed={ed} tipo="camada" /><ControlesAnimacao c={c} m={m} texto={c.tipo === 'texto'} /></> : <Vazio>{t('Selecione um elemento, imagem ou vídeo por cima para animar.')}</Vazio> : null}
    </Painel>
  )
}
