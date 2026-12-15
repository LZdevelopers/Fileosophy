import { Icone } from '../../../componentes/Icone'
import { tempo } from '../../../componentes/editor/Comum'
import { Botao, Caixa, Deslizante } from '../../../componentes/ui'
import { Bloqueavel, Escolhas } from '../../imagem/_editor/paineis'
import { Painel, useTopico } from '../../imagem/_editor/painel'
import { volumeNoEnvelope } from '../_motor/audio'
import { PADRAO_AUDIO, PADRAO_SOM, duracaoClipe, iniciosNaLinha } from '../_projeto'
import { AlvoVideo, Vazio, pct, segundos, sinal } from './comum'
import { m, mc, t, tc } from '../../../i18n/index.js'

const TOPICOS_AUDIO = [
  { id: 'volume', rotulo: m('Volume'), icone: 'volume', titulo: m('Volume, fades, loop e ducking') },
  { id: 'som', rotulo: m('Som'), icone: 'onda', titulo: m('Ruído, voz, graves, médios, agudos e eco') },
  { id: 'trecho', rotulo: m('Por trecho'), icone: 'regua', titulo: m('Volume diferente em cada parte (envelope)') },
  { id: 'trilhas', rotulo: m('Adicionar'), icone: 'musica', titulo: m('Música, efeitos sonoros e narração') },
  { id: 'geral', rotulo: m('Geral'), icone: 'ajustar', titulo: m('O som do vídeo todo') },
]
const RUIDO = [
  ['nao', mc('desligado', 'Não')],
  ['leve', mc('intensidade', 'Leve')],
  ['medio', m('Médio')],
  ['forte', m('Forte')],
]
const db = (v) => `${sinal(v)} dB`

/** Ruído, voz, equalizador (3 faixas) e eco de um trecho (ou do vídeo todo). */
function ControlesSom({ s, mudar, comEco = true }) {
  const v = { ...PADRAO_SOM, ...s }
  const m = (d) => mudar({ ...v, ...d })
  return (
    <>
      <Escolhas rotulo={t('Redução de ruído')} atributo="data-ruido" valor={v.ruido} aoMudar={(x) => m({ ruido: x })} colunas={4} opcoes={RUIDO.map(([v, rot]) => [v, t(rot)])} />
      <Caixa rotulo={t('Realçar a voz')} dica={t('Equalização para fala e um compressor que deixa o volume mais constante.')} marcado={v.voz} aoMudar={(x) => m({ voz: x })} />
      <Deslizante rotulo={t('Graves')} valor={v.graves} aoMudar={(x) => m({ graves: x })} min={-12} max={12} formatar={db} padrao={0} />
      <Deslizante rotulo={t('Médios')} valor={v.medios} aoMudar={(x) => m({ medios: x })} min={-12} max={12} formatar={db} padrao={0} />
      <Deslizante rotulo={t('Agudos')} valor={v.agudos} aoMudar={(x) => m({ agudos: x })} min={-12} max={12} formatar={db} padrao={0} />
      {comEco ? <Deslizante rotulo={t('Eco')} valor={Math.round(v.eco * 100)} aoMudar={(x) => m({ eco: x / 100 })} min={0} max={100} formatar={(x) => (x ? `${x}%` : t('não'))} padrao={0} /> : null}
    </>
  )
}

/** Quem o painel de áudio está mexendo: item de áudio, vídeo por cima ou o clipe. */
function alvoAudio(ed) {
  const c = ed.camada
  if (c && (c.tipo === 'audio' || c.tipo === 'video')) return { item: c, camada: true, mudar: (d) => ed.mudarCamada(c.id, d), dur: c.fim - c.inicio, temSom: c.tipo === 'audio' || ed.fontes[c.fonte]?.temAudio }
  if (c) return { item: null, camada: true }
  const k = ed.clipe
  if (k) return { item: k, camada: false, mudar: (d) => ed.mudarClipe(k.id, d), dur: duracaoClipe(k), temSom: ed.fontes[k.fonte]?.tipo === 'video' && ed.fontes[k.fonte]?.temAudio }
  return { item: null }
}

export function PainelAudio({ cab, ed }) {
  const [topico, setTopico] = useTopico('audio-video', TOPICOS_AUDIO)
  const a = alvoAudio(ed)
  const it = a.item
  const topicos = { chave: 'audio-video', itens: TOPICOS_AUDIO.map((x) => ({ ...x, rotulo: t(x.rotulo), titulo: t(x.titulo) })), valor: topico, aoMudar: setTopico, rotulo: t('Áudio') }
  const precisaItem = topico === 'volume' || topico === 'som' || topico === 'trecho'
  const tr = ed.somTratado
  const estadoSom = (
    <p className="flex items-center gap-1.5 text-xs text-fraca" data-som-previa={tr.estado}>
      <span className={`size-1.5 shrink-0 rounded-full ${tr.estado === 'pronto' || tr.estado === 'direto' ? 'bg-sucesso' : tr.estado === 'erro' ? 'bg-perigo' : 'bg-alerta'}`} />
      {tr.estado === 'pronto' ? t('O som da prévia já é o mixado, igual ao do arquivo.') : tr.estado === 'direto' ? t('O som da prévia é o mesmo do arquivo (volumes e fades ao vivo).') : tr.estado === 'gerando' ? t('Mixando o som da prévia (ruído, EQ, ducking e efeitos entram em instantes)…') : tr.estado === 'erro' ? t('Não deu para mixar o som da prévia; o arquivo exportado ainda sai com tudo.') : t('Sem som no projeto.')}
    </p>
  )
  if (precisaItem && (!it || !a.temSom)) {
    return (
      <Painel {...cab} topicos={topicos}>
        {a.camada ? <AlvoVideo ed={ed} tipo="camada" /> : it ? <AlvoVideo ed={ed} /> : null}
        <Vazio>{it ? t('Este item não tem som.') : a.camada ? t('Selecione um áudio ou vídeo para mexer no som dele.') : t('Adicione um vídeo com som ou um áudio.')}</Vazio>
        {estadoSom}
      </Painel>
    )
  }
  const m = a.mudar
  const fonte = it ? ed.fontes[it.fonte] : null
  let conteudo = null
  let rodape = null
  if (topico === 'volume') {
    const ehAudio = it.tipo === 'audio'
    const vol = it.volume ?? (it.tipo === 'video' && a.camada ? 0 : 1)
    conteudo = (
      <>
        <Deslizante rotulo={t('Volume')} valor={Math.round(vol * 100)} aoMudar={(v) => m({ volume: v / 100, mudo: false })} min={0} max={200} passo={5} formatar={(v) => (v ? `${v}%` : t('mudo'))} padrao={100} dica={vol > 1 ? t('Acima de 100% aumenta o som (pode distorcer se já for alto).') : undefined} />
        <Caixa rotulo={a.camada ? t('Mudo') : t('Tirar o som original (mudo)')} marcado={Boolean(it.mudo)} aoMudar={(v) => m({ mudo: v })} />
        {ehAudio ? (
          <>
            <Deslizante rotulo={t('Fade in do som')} valor={it.fadeIn ?? 0} aoMudar={(v) => m({ fadeIn: v })} min={0} max={10} passo={0.25} formatar={segundos} padrao={0} />
            <Deslizante rotulo={t('Fade out do som')} valor={it.fadeOut ?? 0} aoMudar={(v) => m({ fadeOut: v })} min={0} max={10} passo={0.25} formatar={segundos} padrao={0} />
            <Caixa rotulo={t('Repetir (loop)')} dica={t('Toca de novo do começo até o fim do item na linha do tempo.')} marcado={Boolean(it.repetir)} aoMudar={(v) => m({ repetir: v })} />
            <Caixa rotulo={t('Abaixar sozinho quando houver fala (ducking)')} dica={t('O volume desce enquanto o vídeo ou a narração têm som.')} marcado={Boolean(it.ducking)} aoMudar={(v) => m({ ducking: v })} />
            <Botao variante="secundario" tamanho="p" icone="repetir" className="self-start" onClick={() => m({ inicio: it.inicio, fim: Math.max(it.inicio + 0.5, ed.total), repetir: true })} disabled={!ed.total}>
              {t('Até o fim do vídeo')}
            </Botao>
          </>
        ) : (
          <p className="text-xs text-fraca">{t('Os fades do clipe (em Cortar) valem para a imagem e para o som. Nas transições, o som dos dois clipes se mistura.')}</p>
        )}
      </>
    )
    if (!a.camada && fonte?.tipo === 'video') {
      rodape = (
        <div className="flex flex-wrap gap-2">
          <Botao variante="secundario" tamanho="p" icone="onda" onClick={() => ed.acoes.separarAudio(it.id)} title={t('O som do clipe vira um item na trilha de narração (e o clipe fica mudo)')} data-separar-audio="">
            {t('Separar o áudio')}
          </Botao>
          <Botao variante="secundario" tamanho="p" icone="musica" onClick={() => ed.importar('trocar-audio')} title={t('Deixa o clipe mudo e põe uma música no lugar, no mesmo trecho')}>
            {t('Trocar o áudio')}
          </Botao>
        </div>
      )
    }
  } else if (topico === 'som') {
    conteudo = (
      <>
        <ControlesSom s={it.som} mudar={(s) => m({ som: s })} />
        <p className="text-xs text-fraca">{t('Feito pelo FFmpeg no seu aparelho. A prévia toca com tudo isso assim que a mixagem fica pronta (o aviso abaixo diz quando).')}</p>
      </>
    )
    rodape = (
      <Botao variante="secundario" tamanho="p" icone="redefinir" className="self-start" onClick={() => m({ som: null })} disabled={!it.som}>
        {t('Redefinir o som')}
      </Botao>
    )
  } else if (topico === 'trecho') {
    const pontos = [...(it.envelope ?? [])].sort((x, y) => x.t - y.t)
    const inicio = a.camada ? it.inicio : iniciosNaLinha(ed.p)[ed.p.clipes.indexOf(it)]
    const s = Math.min(Math.max(0, ed.agora() - inicio), a.dur)
    const noCursor = Math.round(s * 100) / 100
    const mudarPontos = (ps) => m({ envelope: ps.length ? ps.sort((x, y) => x.t - y.t) : null })
    conteudo = (
      <>
        <p className="text-xs text-fraca">{t('Pontos de volume ao longo do item, ligados em linha reta (a linha amarela na linha do tempo). Leve o cursor até onde quer mudar e adicione um ponto.')}</p>
        {pontos.length ? (
          <ul className="flex flex-col gap-2" data-envelope={pontos.length}>
            {pontos.map((q, i) => (
              <li key={`${q.t}-${i}`} className="flex items-end gap-1.5">
                <button type="button" className="mb-1 w-14 shrink-0 text-left text-xs font-semibold text-acento tabular-nums hover:underline" onClick={() => ed.buscar(inicio + q.t)} title={t('Ir para este ponto')}>
                  {tempo(q.t)}
                </button>
                <Deslizante className="min-w-0 flex-1" rotulo={t('Volume no ponto')} valor={Math.round(q.v * 100)} aoMudar={(v) => mudarPontos(pontos.map((x, j) => (j === i ? { ...x, v: v / 100 } : x)))} min={0} max={200} passo={5} formatar={pct} padrao={100} />
                <button type="button" onClick={() => mudarPontos(pontos.filter((_, j) => j !== i))} className="mb-0.5 grid size-7 shrink-0 place-items-center rounded-md text-suave hover:bg-superficie-3 hover:text-tinta" aria-label={t('Tirar este ponto')} title={t('Tirar este ponto')}>
                  <Icone nome="fechar" tamanho={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Vazio>{t('Sem pontos: o volume é o mesmo no item todo.')}</Vazio>
        )}
      </>
    )
    rodape = (
      <div className="flex flex-wrap gap-2">
        <Botao tamanho="p" icone="mais" onClick={() => mudarPontos([...pontos.filter((q) => Math.abs(q.t - noCursor) > 0.05), { t: noCursor, v: Math.round(volumeNoEnvelope(pontos, noCursor) * 100) / 100 }])} disabled={ed.agora() < inicio - 0.01 || ed.agora() > inicio + a.dur + 0.01} data-ponto-volume="">
          {t('Ponto no cursor ({tempo})', { tempo: tempo(noCursor) })}
        </Botao>
        <Botao variante="secundario" tamanho="p" icone="fechar" onClick={() => mudarPontos([])} disabled={!pontos.length}>
          {t('Tirar todos')}
        </Botao>
      </div>
    )
  } else if (topico === 'trilhas') {
    const g = ed.gravacao
    conteudo = (
      <>
        <div className="flex flex-col gap-2">
          {[
            ['musica', t('Música'), 'musica', t('Fica embaixo de tudo; pode repetir e abaixar sozinha na fala.')],
            ['efeitos', t('Efeito sonoro'), 'onda', t('Sons curtos no ponto do cursor.')],
            ['narracao', t('Narração (arquivo)'), 'microfone', t('A sua voz gravada antes.')],
          ].map(([papel, rot, ic, dica]) => (
            <button key={papel} type="button" onClick={() => ed.importar(`audio:${papel}`)} className="flex items-center gap-2.5 rounded-lg border border-borda p-2.5 text-left transition-colors hover:border-borda-forte hover:bg-superficie-2" data-adicionar-audio={papel}>
              <Icone nome={ic} tamanho={18} className="shrink-0 text-suave" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-tinta">{rot}</span>
                <span className="block text-xs text-fraca">{dica}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 rounded-lg border border-borda bg-superficie-2 p-2.5">
          <span className="text-xs font-semibold tracking-wide text-fraca uppercase">{t('Gravar narração')}</span>
          {g.gravando ? (
            <p className="flex items-center gap-2 text-sm font-semibold text-tinta" data-gravando="">
              <span className="size-2.5 animate-pulse rounded-full bg-perigo" /> {t('Gravando · {tempo}', { tempo: tempo(g.segundos) })}
            </p>
          ) : (
            <p className="text-xs text-fraca">{t('Grava pelo microfone a partir do cursor ({tempo}), com o vídeo tocando sem som para você acompanhar. O áudio fica só no seu aparelho.', { tempo: tempo(ed.agora()) })}</p>
          )}
          {g.erro ? <p className="text-xs text-perigo">{g.erro}</p> : null}
          <Botao variante={g.gravando ? 'perigo' : 'secundario'} tamanho="p" icone="microfone" className="self-start" onClick={g.gravando ? g.parar : g.iniciar} data-gravar="">
            {g.gravando ? t('Parar e usar') : t('Gravar')}
          </Botao>
        </div>
      </>
    )
  } else if (topico === 'geral') {
    const au = { ...PADRAO_AUDIO, ...ed.p.audio }
    const ma = (d) => ed.mudar((x) => ({ audio: { ...PADRAO_AUDIO, ...x.audio, ...d } }))
    conteudo = (
      <>
        <Deslizante rotulo={t('Volume geral')} valor={Math.round(au.volume * 100)} aoMudar={(v) => ma({ volume: v / 100 })} min={0} max={200} passo={5} formatar={pct} padrao={100} />
        <Caixa rotulo={t('Vídeo sem som')} marcado={au.mudo} aoMudar={(v) => ma({ mudo: v })} />
        <Bloqueavel ativo={!au.mudo}>
          <ControlesSom s={au} mudar={(s) => ma({ ruido: s.ruido, voz: s.voz, graves: s.graves, medios: s.medios, agudos: s.agudos })} comEco={false} />
          <Escolhas
            rotulo={t('Normalizar o volume (loudness)')}
            atributo="data-normalizar"
            valor={au.normalizar}
            aoMudar={(v) => ma({ normalizar: v })}
            colunas={3}
            opcoes={[
              ['nao', tc('desligado', 'Não')],
              ['streaming', '-14 LUFS'],
              ['podcast', '-16 LUFS'],
            ]}
          />
          <p className="-mt-3 text-xs text-fraca">{t('-14 LUFS: YouTube, Spotify, Instagram. -16 LUFS: podcast e voz.')}</p>
          <Deslizante rotulo={t('Fade in do som')} valor={au.fadeIn} aoMudar={(v) => ma({ fadeIn: v })} min={0} max={10} passo={0.25} formatar={segundos} padrao={0} />
          <Deslizante rotulo={t('Fade out do som')} valor={au.fadeOut} aoMudar={(v) => ma({ fadeOut: v })} min={0} max={10} passo={0.25} formatar={segundos} padrao={0} />
        </Bloqueavel>
      </>
    )
    rodape = (
      <Botao variante="secundario" tamanho="p" icone="baixar" className="self-start" onClick={ed.exportarAudio} disabled={!ed.total}>
        {t('Baixar só o som (MP3)')}
      </Botao>
    )
  }
  return (
    <Painel {...cab} topicos={topicos} rodape={rodape}>
      {precisaItem ? <AlvoVideo ed={ed} tipo={a.camada ? 'camada' : 'clipe'} /> : null}
      {conteudo}
      {estadoSom}
    </Painel>
  )
}
