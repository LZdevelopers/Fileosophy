/* Painéis do modo favicon: Ícone (fundo), Biblioteca (ícones, modelos, símbolos, cores) e Exportar. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icone } from '../../../componentes/Icone'
import { SeletorCor } from '../../../componentes/SeletorCor'
import { Aviso, Botao, Caixa, Deslizante, Entrada, Progresso } from '../../../componentes/ui'
import { Resultados } from '../../../componentes/ferramenta/Resultados'
import { Painel, traduzirItens, useTopico } from '../_editor/painel'
import { Bloqueavel, Escolhas, Grupo } from '../_editor/paineis'
import { CATEGORIAS_ICONES } from './icones'
import { DEGRADES, PADRAO_FUNDO_ICONE, PALETAS, SIMBOLOS } from './biblioteca'
import { PADRAO_FUNDO_LISO } from './logo'
import { LADO_DOC, TAMANHOS_FAVICON, USO_TAMANHO, svgDoIcone, tamanhoDe } from './motor'
import { m, t, tagIdioma, tc } from '../../../i18n/index.js'
import { Trad } from '../../../i18n/Trad.jsx'

/* ─── Fundo do ícone ────────────────────────────────────────────────────── */

const TOPICOS_FUNDO_FAV = [
  { id: 'cor', rotulo: m('Cor'), icone: 'paleta', titulo: m('Transparente, cor sólida ou degradê') },
  { id: 'forma', rotulo: m('Forma'), icone: 'formas', titulo: m('Quadrado, arredondado ou círculo') },
  { id: 'borda', rotulo: m('Borda'), icone: 'circulo', titulo: m('Contorno em volta do fundo') },
]

export function PainelIcone({ cab, cfg, aoMudar }) {
  const [topico, setTopico] = useTopico('fav-fundo', TOPICOS_FUNDO_FAV)
  const c = { ...PADRAO_FUNDO_ICONE, ...cfg }
  const tipo = cfg ? c.tipo : 'transparente'
  const campo = (d) => aoMudar({ ...c, ...d })
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'fav-fundo', itens: traduzirItens(TOPICOS_FUNDO_FAV), valor: topico, aoMudar: setTopico, rotulo: t('Fundo do ícone') }}
      rodape={
        <>
          <Botao variante="secundario" tamanho="p" icone="fechar" className="self-start" onClick={() => aoMudar(null)} disabled={!cfg} data-sem-fundo="">
            {t('Deixar sem fundo')}
          </Botao>
          <p className="text-xs text-fraca">{t('O fundo é a camada “Fundo do ícone”, sempre embaixo. Sem fundo, o desenho fica direto sobre a aba do navegador.')}</p>
        </>
      }
    >
      {topico === 'cor' ? (
        <>
          <Escolhas
            rotulo={t('Tipo de fundo')}
            atributo="data-fundo-icone"
            valor={tipo}
            aoMudar={(v) => (v === 'transparente' ? aoMudar(null) : campo({ tipo: v }))}
            colunas={3}
            opcoes={[
              ['transparente', t('Nenhum')],
              ['cor', t('Cor')],
              ['degrade', t('Degradê')],
            ]}
          />
          <Bloqueavel ativo={Boolean(cfg)}>
            <SeletorCor valor={c.cor1} aoMudar={(v) => campo({ cor1: v })} rotulo={tipo === 'degrade' ? t('Cor inicial') : t('Cor do fundo')} />
          </Bloqueavel>
          <Bloqueavel ativo={tipo === 'degrade'}>
            <SeletorCor valor={c.cor2} aoMudar={(v) => campo({ cor2: v })} rotulo={t('Cor final')} />
            <Deslizante rotulo={t('Direção do degradê')} valor={c.angulo} aoMudar={(v) => campo({ angulo: v })} min={0} max={360} passo={5} formatar={(v) => `${v}°`} />
          </Bloqueavel>
          <Grupo titulo={t('Degradês prontos')}>
            <div className="grid grid-cols-8 gap-1.5">
              {DEGRADES.map(([a, b]) => (
                <button key={a + b} type="button" onClick={() => campo({ tipo: 'degrade', cor1: a, cor2: b })} className="aspect-square rounded-md border border-borda transition-transform hover:scale-105" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} title={`${a} → ${b}`} aria-label={t('Degradê {a} para {b}', { a, b })} data-degrade-pronto="" />
              ))}
            </div>
          </Grupo>
        </>
      ) : null}
      {topico === 'forma' ? (
        <Bloqueavel ativo={Boolean(cfg)}>
          <Escolhas
            rotulo={t('Forma do fundo')}
            atributo="data-forma-fundo"
            valor={c.forma}
            aoMudar={(v) => campo({ forma: v })}
            colunas={3}
            empilhado
            opcoes={[
              ['quadrado', t('Quadrado'), 'retangulo'],
              ['arredondado', t('Arredondado'), 'retanguloArredondado'],
              ['circulo', t('Círculo'), 'circulo'],
            ]}
          />
          <Bloqueavel ativo={c.forma === 'arredondado'}>
            <Deslizante rotulo={t('Arredondamento')} valor={c.raio} aoMudar={(v) => campo({ raio: v })} min={0} max={100} formatar={(v) => `${v}%`} />
          </Bloqueavel>
          {!cfg ? <p className="text-xs text-fraca">{t('Escolha uma cor ou um degradê em Cor para o fundo aparecer.')}</p> : null}
        </Bloqueavel>
      ) : null}
      {topico === 'borda' ? (
        <Bloqueavel ativo={Boolean(cfg)}>
          <Caixa rotulo={t('Borda em volta do fundo')} marcado={c.borda} aoMudar={(v) => campo({ borda: v })} />
          <Bloqueavel ativo={c.borda}>
            <SeletorCor valor={c.corBorda} aoMudar={(v) => campo({ corBorda: v })} rotulo={t('Cor da borda')} />
            <Deslizante rotulo={t('Espessura da borda')} valor={c.espBorda} aoMudar={(v) => campo({ espBorda: v })} min={2} max={80} formatar={(v) => `${Math.round((v / LADO_DOC) * 100)}%`} />
          </Bloqueavel>
        </Bloqueavel>
      ) : null}
    </Painel>
  )
}

/* ─── Logo: a logo da pessoa, sem o fundo e encaixada no ícone ──────────── */

const TOPICOS_LOGO = [
  { id: 'fundo', rotulo: m('Tirar fundo'), icone: 'borracha', titulo: m('Tirar o fundo da logo (branco, outra cor ou com IA)') },
  { id: 'encaixe', rotulo: m('Encaixe'), icone: 'encaixar', titulo: m('Tamanho e posição da logo no ícone') },
]

function EnviarArquivo({ aoArquivos, extensoes, children, className, ...props }) {
  return (
    <label
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        aoArquivos(e.dataTransfer.files)
      }}
      className={className}
      {...props}
    >
      <input
        type="file"
        accept={extensoes}
        className="sr-only"
        onChange={(e) => {
          aoArquivos(e.target.files)
          e.target.value = ''
        }}
      />
      {children}
    </label>
  )
}

export function PainelLogo({ cab, logo, analise, extensoes, aoEnviar, aoTrocar, aoTirarLiso, aoIa, aoRestaurar, tarefa, ocupado, margem, aoMargem, aoCentralizar }) {
  const [topico, setTopico] = useTopico('fav-logo', TOPICOS_LOGO)
  const [cfg, setCfg] = useState(() => ({ ...PADRAO_FUNDO_LISO, ...(logo?.fundoLiso ?? {}) }))
  const [vazio, setVazio] = useState(false)
  const espera = useRef(0) // (o editor recria o painel ao trocar de logo: key)
  useEffect(() => () => clearTimeout(espera.current), [])
  const tirar = async (c) => setVazio((await aoTirarLiso(c)) === false)
  // Com o fundo já tirado, mexer na tolerância refaz na hora (a partir do original)
  const mudarCfg = (d) => {
    const c = { ...cfg, ...d }
    setCfg(c)
    if (!logo?.fundoLiso) return
    clearTimeout(espera.current)
    espera.current = setTimeout(() => tirar(c), 180)
  }

  if (!logo) {
    return (
      <Painel {...cab}>
        <EnviarArquivo
          aoArquivos={aoEnviar}
          extensoes={extensoes}
          data-enviar-logo=""
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-borda-forte bg-superficie-2 px-4 py-8 text-center hover:border-fraca"
        >
          <Icone nome="imagemMais" tamanho={26} className="text-acento" />
          <span className="font-display text-sm font-bold text-tinta">{t('Enviar sua logo')}</span>
          <span className="text-xs text-suave">{t('SVG, PNG, JPG ou WebP. Clique ou solte aqui.')}</span>
        </EnviarArquivo>
        <p className="text-xs text-fraca">{t('Depois é só tirar o fundo (um fundo branco sai com um clique) e encaixar a logo no ícone.')}</p>
      </Painel>
    )
  }

  const lisoTirado = Boolean(logo.fundoLiso)
  const sugerirLiso = analise && !analise.transparente && analise.liso >= 0.6
  const processando = tarefa.fase === 'processando'
  return (
    <Painel
      {...cab}
      topicos={{ chave: 'fav-logo', itens: traduzirItens(TOPICOS_LOGO), valor: topico, aoMudar: setTopico, rotulo: t('Logo') }}
      rodape={
        <EnviarArquivo
          aoArquivos={aoTrocar}
          extensoes={extensoes}
          data-trocar-logo=""
          className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-botao)] border border-borda text-sm font-semibold text-tinta hover:border-borda-forte"
        >
          <Icone nome="enviar" tamanho={15} />
          {t('Trocar a logo')}
        </EnviarArquivo>
      }
    >
      {topico === 'fundo' ? (
        <>
          <div className="rounded-xl border border-borda p-3 text-xs" data-analise-logo={analise ? (analise.transparente ? 'transparente' : sugerirLiso ? 'liso' : 'detalhado') : 'carregando'}>
            {!analise ? (
              <span className="text-fraca">{t('Olhando o fundo da logo…')}</span>
            ) : analise.transparente ? (
              <span className="flex items-center gap-2 text-tinta">
                <Icone nome="check" tamanho={14} className="shrink-0 text-sucesso" />
                {logo.arquivoOriginal ? t('Fundo tirado: a logo está sem fundo.') : t('Sua logo já tem fundo transparente.')}
              </span>
            ) : (
              <span className="flex items-center gap-2 text-tinta">
                <span className="size-5 shrink-0 rounded border border-borda-forte" style={{ background: analise.hex }} />
                {sugerirLiso ? (
                  <span>
                    <Trad texto="Fundo liso {cor}: sai com um clique em {botao}." cor={<span className="font-mono text-suave">{analise.hex}</span>} botao={<strong>{t('Tirar o fundo')}</strong>} />
                  </span>
                ) : (
                  t('O fundo tem mais de uma cor: a IA deve se sair melhor.')
                )}
              </span>
            )}
          </div>
          <Grupo titulo={t('Fundo de uma cor só (branco, preto…)')}>
            <Botao variante={sugerirLiso && !lisoTirado ? 'primario' : 'secundario'} tamanho="p" icone="borracha" onClick={() => tirar(cfg)} disabled={ocupado} data-tirar-fundo-liso="">
              {lisoTirado ? t('Tirar de novo') : t('Tirar o fundo')}
            </Botao>
            <Deslizante rotulo={t('Tolerância')} valor={Math.round(cfg.tolerancia * 100)} aoMudar={(v) => mudarCfg({ tolerancia: v / 100 })} min={2} max={45} padrao={Math.round(PADRAO_FUNDO_LISO.tolerancia * 100)} formatar={(v) => `${v}%`} />
            <Caixa rotulo={t('Tirar também os buracos (o meio do O, do A…)')} marcado={cfg.buracos} aoMudar={(v) => mudarCfg({ buracos: v })} />
            <p className="text-xs text-fraca">{t('Some só a cor que encosta na borda: os brancos de dentro da logo ficam. Sobrou um contorno? Aumente a tolerância.')}</p>
            {vazio ? <Aviso tom="erro">{t('Com essa tolerância a logo inteira sumiria. Diminua a tolerância.')}</Aviso> : null}
          </Grupo>
          <Grupo titulo={t('Fundo com detalhes (IA)')}>
            {processando ? (
              <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} />
            ) : (
              <Botao variante={analise && !analise.transparente && !sugerirLiso ? 'primario' : 'secundario'} tamanho="p" icone="magica" onClick={aoIa} disabled={ocupado} data-segmentar-logo="">
                {t('Remover fundo com IA')}
              </Botao>
            )}
            <p className="text-xs text-fraca">{t('Para fotos, degradês e fundos com textura. Roda no seu aparelho (na primeira vez, baixa o modelo).')}</p>
            {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}
          </Grupo>
          {logo.arquivoOriginal ? (
            <Botao variante="fantasma" tamanho="p" icone="redefinir" className="self-start" onClick={aoRestaurar} disabled={ocupado} data-restaurar-logo="">
              {t('Voltar ao original (com fundo)')}
            </Botao>
          ) : null}
        </>
      ) : null}
      {topico === 'encaixe' ? (
        <>
          <Deslizante rotulo={t('Margem em volta')} valor={Math.round(margem * 100)} aoMudar={(v) => aoMargem(v / 100)} min={0} max={30} padrao={6} formatar={(v) => `${v}%`} />
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="secundario" tamanho="p" icone="encaixar" onClick={() => aoMargem(margem)} data-encaixar-logo="">
              {t('Encaixar no ícone')}
            </Botao>
            <Botao variante="secundario" tamanho="p" icone="centroH" onClick={aoCentralizar} data-centralizar-logo="">
              {t('Centralizar')}
            </Botao>
          </div>
          <p className="text-xs text-fraca">{t('A logo inteira, centrada e do maior tamanho que cabe com essa margem. Na tela, arraste para mover e use as alças para mudar o tamanho.')}</p>
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Biblioteca ────────────────────────────────────────────────────────── */

const TOPICOS_BIBLIOTECA = [
  { id: 'icones', rotulo: m('Ícones'), icone: 'estrela', titulo: m('Ícones prontos') },
  { id: 'estilo', rotulo: m('Estilo'), icone: 'paleta', titulo: m('Cor, traço e preenchimento do ícone') },
  { id: 'letras', rotulo: m('Letras'), icone: 'tipo', titulo: m('Letras, monogramas, símbolos e emojis') },
  { id: 'cores', rotulo: m('Cores'), icone: 'paleta', titulo: m('Paletas de cores') },
]

export function PainelBiblioteca({ cab, opIcone, setOpIcone, iconeSel, aoMudarIcone, aoAdicionarIcone, aoSimbolo, aoLetras, aoCor, alvoCor }) {
  const [letras, setLetras] = useState('AB')
  const [fonteLetras, setFonteLetras] = useState('jakarta')
  const [topico, setTopico] = useTopico('fav-biblioteca', TOPICOS_BIBLIOTECA)
  const [cat, setCat] = useState(CATEGORIAS_ICONES[0].id)
  const [busca, setBusca] = useState('')
  const icones = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (q) return CATEGORIAS_ICONES.flatMap((c) => c.icones).filter((i, k, l) => i.id.includes(q) && l.findIndex((x) => x.id === i.id) === k)
    return CATEGORIAS_ICONES.find((c) => c.id === cat)?.icones ?? []
  }, [cat, busca])
  const op = iconeSel ? { ...opIcone, ...iconeSel.icone } : opIcone
  const mudarOp = (d) => (iconeSel ? aoMudarIcone(d) : setOpIcone((x) => ({ ...x, ...d })))
  return (
    <Painel {...cab} topicos={{ chave: 'fav-biblioteca', itens: traduzirItens(TOPICOS_BIBLIOTECA), valor: topico, aoMudar: setTopico, rotulo: t('Biblioteca') }}>
      {topico === 'icones' ? (
        <>
          <Entrada rotulo={t('Procurar')} valor={busca} aoMudar={setBusca} placeholder={t('Em inglês: star, heart, code…')} aria-label={t('Procurar ícone')} />
          {!busca ? (
            <div className="flex shrink-0 flex-wrap gap-1.5" role="tablist" aria-label={t('Categorias de ícones')}>
              {CATEGORIAS_ICONES.map((c) => (
                <button key={c.id} type="button" role="tab" onClick={() => setCat(c.id)} aria-selected={cat === c.id} data-categoria-icone={c.id} className={`h-7 rounded-full border px-2.5 text-xs font-semibold transition-colors ${cat === c.id ? 'border-marca bg-marca text-sobre-marca' : 'border-borda text-suave hover:text-tinta'}`}>
                  {t(c.rotulo)}
                </button>
              ))}
            </div>
          ) : null}
          <div className="grid grid-cols-6 gap-1.5">
            {icones.map((i) => (
              <button
                key={i.id}
                type="button"
                title={i.id}
                aria-label={t('Adicionar o ícone {nome}', { nome: i.id })}
                onClick={() => aoAdicionarIcone(i.id)}
                data-icone-biblioteca={i.id}
                className="grid aspect-square place-items-center rounded-lg border border-borda text-tinta transition-colors hover:border-acento hover:bg-acento/10 [&>svg]:size-6"
                dangerouslySetInnerHTML={{ __html: svgDoIcone(i.dados, { cor: 'currentColor', espessura: opIcone.espessura, preenchido: opIcone.preenchido }) }}
              />
            ))}
          </div>
          {!icones.length ? <p className="text-xs text-fraca">{t('Nenhum ícone com esse nome.')}</p> : null}
          <p className="text-xs text-fraca"><Trad texto="Clique para adicionar. Cor e traço ficam em {estilo}." estilo={<em>{t('Estilo')}</em>} /></p>
        </>
      ) : null}
      {topico === 'estilo' ? (
        <>
          <p className={`rounded-lg border p-2.5 text-xs ${iconeSel ? 'border-acento/40 bg-acento/10 text-tinta' : 'border-borda text-suave'}`} data-icone-selecionado={iconeSel ? '' : undefined}>
            {iconeSel ? (
              <>
                <Trad texto="Mudando o ícone selecionado: {nome}." nome={<strong>{iconeSel.icone.id}</strong>} />
              </>
            ) : (
              t('Nenhum ícone selecionado: estas escolhas valem para os próximos ícones que você adicionar.')
            )}
          </p>
          <SeletorCor valor={op.cor} aoMudar={(v) => mudarOp({ cor: v })} rotulo={t('Cor do ícone')} />
          <Deslizante rotulo={t('Espessura do traço')} valor={op.espessura} aoMudar={(v) => mudarOp({ espessura: v })} min={0.5} max={3.5} passo={0.25} padrao={2} formatar={(v) => v.toLocaleString(tagIdioma())} />
          <Caixa rotulo={t('Ícone cheio (preenchido)')} marcado={op.preenchido} aoMudar={(v) => mudarOp({ preenchido: v })} />
        </>
      ) : null}
      {topico === 'letras' ? (
        <>
          <Entrada rotulo={t('Letras')} valor={letras} aoMudar={(v) => setLetras(v.slice(0, 4))} placeholder="AB" maxLength={4} dica={t('Uma letra, um monograma ou uma sigla (até 4).')} />
          <Escolhas
            rotulo={t('Estilo da letra')}
            atributo="data-fonte-letras"
            valor={fonteLetras}
            aoMudar={setFonteLetras}
            colunas={3}
            opcoes={[
              ['jakarta', t('Moderna')],
              ['inter', tc('fonte', 'Simples')],
              ['georgia', t('Clássica')],
              ['impact', t('Forte')],
              ['courier', t('Máquina')],
              ['comic', t('Divertida')],
            ]}
          />
          <Botao icone="mais" onClick={() => letras.trim() && aoLetras(letras.trim(), fonteLetras)} disabled={!letras.trim()} data-adicionar-letras="">
            {t('Adicionar no centro')}
          </Botao>
          <Grupo titulo={t('Símbolos e emojis')}>
            <div className="grid grid-cols-6 gap-1.5">
              {SIMBOLOS.map((sb) => (
                <button key={sb} type="button" onClick={() => aoSimbolo(sb)} data-simbolo={sb} className="grid aspect-square place-items-center rounded-lg border border-borda text-xl text-tinta transition-colors hover:border-acento hover:bg-acento/10">
                  {sb}
                </button>
              ))}
            </div>
          </Grupo>
          <p className="text-xs text-fraca">{t('Entram como texto, já centrados: mude cor, fonte, contorno e sombra na camada (o lápis em cima dela).')}</p>
        </>
      ) : null}
      {topico === 'cores' ? (
        <>
          <p className="text-xs text-fraca">
            <Trad texto="Clique numa cor para usar em: {alvo}." alvo={<strong className="text-tinta">{alvoCor}</strong>} />
          </p>
          {PALETAS.map((pal) => (
            <div key={pal.nome} className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-suave">{t(pal.nome)}</span>
              <div className="flex gap-1.5">
                {pal.cores.map((cor) => (
                  <button key={cor} type="button" onClick={() => aoCor(cor)} className="h-8 flex-1 rounded-md border border-borda" style={{ background: cor }} title={cor} aria-label={t('Usar a cor {cor}', { cor })} data-cor-paleta={cor} />
                ))}
              </div>
            </div>
          ))}
        </>
      ) : null}
    </Painel>
  )
}

/* ─── Exportar (janela, como o Baixar dos outros editores) ─────────────── */

export const PADRAO_EXPORTAR = { lados: [16, 32, 48, 180, 192, 512], extras: [], nome: '', curto: '', tema: '#ffffff', fundoApp: '#ffffff' }

const cartao = (ativo) =>
  `flex flex-col items-start gap-0.5 rounded-xl border-2 px-3 py-2 text-left transition-colors disabled:cursor-not-allowed ${ativo ? 'border-acento bg-acento-suave' : 'border-borda bg-superficie hover:border-borda-forte'}`

/** O favicon pequeno (da mestre, com a mesma redução do arquivo) para o topo da janela. */
function MiniFavicon({ mestre, lado }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !mestre) return
    el.width = lado
    el.height = lado
    const ctx = el.getContext('2d')
    ctx.clearRect(0, 0, lado, lado)
    ctx.drawImage(tamanhoDe(mestre, lado), 0, 0)
  }, [mestre, lado])
  return <canvas ref={ref} style={{ width: lado, height: lado }} aria-hidden="true" />
}

/** O que vai sair, com as opções atuais (para a lista e o resumo). */
function arquivosPrevistos(o, svg) {
  const pngs = [...new Set([16, 32, ...o.lados.filter((l) => l <= 128), ...o.extras])].sort((a, b) => a - b)
  const android = o.lados.includes(192) || o.lados.includes(512)
  return [
    svg ? 'favicon.svg' : null,
    t('favicon.ico (16, 32 e 48 px)'),
    `${pngs.length} PNG (${pngs.join(', ')} px)`,
    o.lados.includes(180) ? 'apple-touch-icon.png (180 px)' : null,
    android ? t('Android: {tamanhos} px + ícone adaptável', { tamanhos: o.lados.includes(192) && o.lados.includes(512) ? t('{a} e {b}', { a: 192, b: 512 }) : o.lados.includes(192) ? '192' : '512' }) : null,
    android ? 'site.webmanifest' : null,
    t('favicon-head.html (as tags do <head>)'),
  ].filter(Boolean)
}

export function DialogoExportarFavicon({ aberto, aoFechar, o, mudarO, gerar, tarefa, html, motivoSvg, mestre }) {
  const dialogo = useRef(null)
  const [extra, setExtra] = useState('')
  const [copiado, setCopiado] = useState(false)
  useEffect(() => {
    const d = dialogo.current
    if (aberto && !d.open) d.showModal()
    else if (!aberto && d.open) d.close()
  }, [aberto])
  const processando = tarefa.fase === 'processando'
  const pronto = tarefa.fase === 'pronto' && tarefa.resultado
  // Sempre a partir do valor atual (dois cliques seguidos não se atropelam)
  const alternar = (l) => mudarO((x) => ({ lados: x.lados.includes(l) ? x.lados.filter((k) => k !== l) : [...x.lados, l].sort((a, b) => a - b) }))
  const adicionarExtra = () => {
    const n = Number(extra)
    if (n >= 8 && n <= 2048) mudarO((x) => (x.extras.includes(n) ? {} : { extras: [...x.extras, n].sort((a, b) => a - b) }))
    setExtra('')
  }
  const previstos = arquivosPrevistos(o, !motivoSvg)
  return (
    <dialog
      ref={dialogo}
      onClose={aoFechar}
      aria-labelledby="titulo-exportar-favicon"
      data-dialogo-favicon=""
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl border border-borda bg-superficie p-0 text-texto shadow-[var(--shadow-flutuante)] backdrop:bg-sobreposicao"
    >
      {aberto ? (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
          <div className="flex items-center gap-3 border-b border-borda px-5 py-4">
            <span className="flex items-end gap-2" aria-hidden="true">
              {[16, 32, 48].map((l) => (
                <span key={l} className="xadrez grid place-items-center rounded p-0.5">
                  <MiniFavicon mestre={mestre} lado={l} />
                </span>
              ))}
            </span>
            <h2 id="titulo-exportar-favicon" className="flex-1 text-lg">
              {pronto ? t('Favicon pronto') : t('Exportar favicon')}
            </h2>
            <button type="button" onClick={aoFechar} aria-label={t('Fechar')} className="grid size-9 place-items-center rounded-full text-suave hover:bg-superficie-2 hover:text-tinta">
              <Icone nome="fechar" tamanho={18} />
            </button>
          </div>

          <div className="rolagem-fina flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
            {tarefa.fase === 'erro' ? <Aviso tom="erro">{tarefa.mensagem}</Aviso> : null}
            {processando ? <Progresso valor={tarefa.progresso} rotulo={tarefa.rotulo} aoCancelar={tarefa.cancelar} /> : null}
            {pronto ? (
              <>
                <div className="shrink-0">
                  <Resultados itens={tarefa.resultado} duracao={tarefa.duracao} nomeZip="favicon.zip" />
                </div>
                <section className="flex shrink-0 flex-col gap-2 rounded-xl border border-borda p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-tinta">{t('Cole no <head> do site')}</h3>
                    <Botao
                      variante="secundario"
                      tamanho="p"
                      icone={copiado ? 'check' : 'copiar'}
                      onClick={async () => {
                        await navigator.clipboard.writeText(html)
                        setCopiado(true)
                        setTimeout(() => setCopiado(false), 1500)
                      }}
                    >
                      {copiado ? t('Copiado') : t('Copiar')}
                    </Botao>
                  </div>
                  <pre className="overflow-x-auto rounded-md bg-fundo-suave p-3 font-mono text-xs leading-relaxed text-texto">{html}</pre>
                  <p className="text-xs text-fraca">{t('Coloque os arquivos na raiz do site (a mesma pasta do index.html). O ZIP já traz estas linhas em favicon-head.html.')}</p>
                </section>
              </>
            ) : null}
            {!pronto && !processando ? (
              <>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-[0.8125rem] font-semibold text-tinta">{t('Tamanhos')}</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t('Tamanhos')}>
                    {TAMANHOS_FAVICON.map((l) => {
                      const fixo = l <= 48
                      const ativo = fixo || o.lados.includes(l)
                      return (
                        <button key={l} type="button" aria-pressed={ativo} disabled={fixo} onClick={() => alternar(l)} className={cartao(ativo)} data-tamanho-favicon={l} title={fixo ? t('Vai sempre: está dentro do favicon.ico') : t(USO_TAMANHO[l])}>
                          <span className="flex w-full items-center justify-between gap-1 text-sm font-bold text-tinta tabular-nums">
                            {l} × {l}
                            {ativo ? <Icone nome="check" tamanho={14} className="text-acento" /> : null}
                          </span>
                          <span className="text-xs text-fraca">{fixo ? t('{uso} · no .ico', { uso: t(USO_TAMANHO[l]) }) : t(USO_TAMANHO[l])}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-suave">{t('Outro tamanho:')}</span>
                    <span className="flex h-9 w-28 items-center rounded-lg border border-borda-forte bg-superficie focus-within:border-acento">
                      <input
                        value={extra}
                        onChange={(e) => setExtra(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), adicionarExtra())}
                        placeholder="96"
                        inputMode="numeric"
                        aria-label={t('Tamanho personalizado em pixels')}
                        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-tinta focus:outline-none"
                      />
                      <span className="pr-3 text-xs text-fraca">px</span>
                    </span>
                    <Botao variante="secundario" tamanho="p" icone="mais" onClick={adicionarExtra} disabled={!(Number(extra) >= 8 && Number(extra) <= 2048)} data-adicionar-tamanho="">
                      {t('Adicionar')}
                    </Botao>
                    {o.extras.map((l) => (
                      <button key={l} type="button" onClick={() => mudarO({ extras: o.extras.filter((x) => x !== l) })} className="flex h-7 items-center gap-1 rounded-full border border-borda px-2.5 text-xs font-semibold text-suave hover:text-tinta" title={t('Tirar este tamanho')}>
                        {l} px <Icone nome="fechar" tamanho={11} />
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="grid gap-4 sm:grid-cols-2">
                  <legend className="mb-2 text-[0.8125rem] font-semibold text-tinta">{t('Site')}</legend>
                  <Entrada rotulo={t('Nome do site')} valor={o.nome} aoMudar={(v) => mudarO({ nome: v })} placeholder={t('Meu site')} maxLength={60} />
                  <Entrada rotulo={t('Nome curto (celular)')} valor={o.curto} aoMudar={(v) => mudarO({ curto: v })} placeholder={t('Até 12 letras')} maxLength={12} />
                  <SeletorCor valor={o.fundoApp} aoMudar={(v) => mudarO({ fundoApp: v })} rotulo={t('Fundo no iPhone e Android')} />
                  <SeletorCor valor={o.tema} aoMudar={(v) => mudarO({ tema: v })} rotulo={t('Cor do tema')} />
                  <p className="text-xs text-fraca sm:col-span-2">{t('O fundo aparece onde o ícone é transparente no celular (veja na prévia, em Celular). A cor do tema pinta a barra do navegador no celular.')}</p>
                </fieldset>

                <section className="flex flex-col gap-2 rounded-xl border border-borda bg-fundo-suave p-4" data-arquivos-previstos="">
                  <h3 className="text-[0.8125rem] font-semibold text-tinta">{t('Vai junto no ZIP')}</h3>
                  <ul className="grid gap-1 text-xs text-suave sm:grid-cols-2">
                    {previstos.map((p) => (
                      <li key={p} className="flex items-center gap-1.5">
                        <Icone nome="check" tamanho={12} className="shrink-0 text-acento" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-fraca" data-svg-favicon={motivoSvg ? 'nao' : 'sim'}>
                    {motivoSvg ? t('Sem favicon.svg: {motivo}. ICO e PNG saem iguais à prévia.', { motivo: motivoSvg }) : t('Com favicon.svg: o desenho é todo vetorial (nítido em qualquer tamanho).')}
                  </p>
                </section>
              </>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-borda bg-fundo-suave px-5 py-4">
            {pronto ? (
              <>
                <p className="min-w-0 flex-1 text-xs text-fraca">{t('Baixe tudo no ZIP ou um arquivo por vez.')}</p>
                <Botao variante="secundario" icone="voltar" onClick={tarefa.reiniciar} data-voltar-opcoes="">
                  {t('Mudar opções')}
                </Botao>
                <Botao onClick={aoFechar}>{t('Concluir')}</Botao>
              </>
            ) : (
              <>
                <p className="min-w-0 flex-1 text-xs text-fraca">{t('Os arquivos saem iguais à prévia.')}</p>
                <Botao variante="secundario" onClick={aoFechar}>
                  {t('Cancelar')}
                </Botao>
                <Botao icone="magica" onClick={gerar} disabled={processando} data-gerar-favicon="">
                  {t('Gerar favicon')}
                </Botao>
              </>
            )}
          </div>
        </div>
      ) : null}
    </dialog>
  )
}

/* ─── Começo: imagem, do zero ou modelo ─────────────────────────────────── */

export function InicioFavicon({ aoArquivos, aoBranco, extensoes }) {
  return (
    <div className="flex min-h-[22rem] flex-1 flex-col gap-3" data-inicio-favicon="">
      <EnviarArquivo
        aoArquivos={aoArquivos}
        extensoes={extensoes}
        className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-cartao)] border-2 border-dashed border-borda-forte bg-superficie-2 px-5 py-10 text-center hover:border-fraca"
      >
        <Icone nome="imagemMais" tamanho={34} className="text-acento" />
        <span className="font-display text-lg font-bold text-tinta">{t('Envie sua logo')}</span>
        <span className="max-w-sm text-sm text-suave">{t('SVG, PNG, JPG ou WebP. Clique ou solte aqui. Com fundo branco ou de outra cor, ele sai com um clique, e a logo se encaixa no ícone.')}</span>
      </EnviarArquivo>
      <button type="button" onClick={aoBranco} className="flex items-center justify-center gap-2 self-center rounded-full px-4 py-2 text-sm font-semibold text-suave hover:bg-superficie-2 hover:text-tinta" data-favicon-do-zero="">
        <Icone nome="pincel" tamanho={16} />
        {t('Não tenho logo: começar do zero (letras, ícones e formas)')}
      </button>
    </div>
  )
}
