import { ModeloConversao } from '../../componentes/ferramenta/ModeloConversao'
import { Deslizante, Entrada, Segmentado } from '../../componentes/ui'
import { FORMATOS_CRIACAO, criar } from '../../motores/compactados'
import { formatarBytes, semExtensao } from '../../nucleo/arquivos'
import { ErroAmigavel } from '../../nucleo/tarefa'
import { t, tn } from '../../i18n/index.js'

function Configuracoes({ opcoes, mudar, arquivos }) {
  const f = FORMATOS_CRIACAO[opcoes.formato]
  return (
    <div className="flex flex-col gap-5">
      <Segmentado
        rotulo={t('Formato')}
        valor={opcoes.formato}
        aoMudar={(v) => mudar('formato', v)}
        opcoes={Object.entries(FORMATOS_CRIACAO).map(([v, x]) => ({ valor: v, rotulo: x.rotulo }))}
        dica={t(f.dica)}
      />
      {opcoes.formato !== 'tar' ? (
        <Deslizante
          rotulo={t('Nível de compressão')}
          valor={opcoes.nivel}
          aoMudar={(v) => mudar('nivel', v)}
          min={0}
          max={9}
          formatar={(v) => (v === 0 ? t('só guardar') : v <= 3 ? t('rápido') : v <= 6 ? t('normal') : t('máximo'))}
          dica={t('Fotos, vídeos e PDFs já são comprimidos: aumentar o nível quase não muda o tamanho deles.')}
        />
      ) : null}
      {f.senha ? (
        <Entrada
          rotulo={t('Senha (opcional)')}
          type="password"
          autoComplete="new-password"
          valor={opcoes.senha}
          aoMudar={(v) => mudar('senha', v)}
          dica={opcoes.formato === '7z' ? t('AES-256. No 7Z, até os nomes dos arquivos ficam ocultos sem a senha.') : t('AES-256. Alguns programas antigos (como o compactador do Windows) não abrem ZIP com AES: use o 7-Zip.')}
        />
      ) : null}
      <Entrada rotulo={t('Nome do arquivo')} valor={opcoes.nome} aoMudar={(v) => mudar('nome', v)} placeholder={arquivos.length === 1 ? semExtensao((arquivos[0].caminho ?? arquivos[0].arquivo.name).split('/').pop()) : t('arquivos')} sufixo={`.${f.ext}`} />
    </div>
  )
}

/**
 * Dois itens com o mesmo caminho (duas imagens coladas viram "image.png") se
 * sobrescreveriam dentro do compactado: o segundo vira "image (2).png".
 */
function caminhosUnicos(itens) {
  const usados = new Set()
  return itens.map((i) => {
    const caminho = i.caminho ?? i.arquivo.name
    if (!usados.has(caminho.toLowerCase())) {
      usados.add(caminho.toLowerCase())
      return caminho
    }
    const ponto = caminho.lastIndexOf('.')
    const temExt = ponto > caminho.lastIndexOf('/') + 1
    const base = temExt ? caminho.slice(0, ponto) : caminho
    const ext = temExt ? caminho.slice(ponto) : ''
    let n = 2
    while (usados.has(`${base} (${n})${ext}`.toLowerCase())) n += 1
    const unico = `${base} (${n})${ext}`
    usados.add(unico.toLowerCase())
    return unico
  })
}

/** Compactar arquivos e pastas (a estrutura de pastas é mantida). */
export default function Compactar({ formato = 'zip' }) {
  return (
    <ModeloConversao
      descricaoFormatos={t('Qualquer tipo de arquivo, ou pastas inteiras')}
      limiteBytes={1024 * 1024 * 1024}
      maximo={5000}
      pastas
      aceitarColar
      renomeavel
      opcoesIniciais={{ formato, nivel: 5, senha: '', nome: '' }}
      Configuracoes={Configuracoes}
      rotuloAcao={t('Compactar')}
      processar={async (itens, o, { progresso }) => {
        const total = itens.reduce((s, i) => s + i.arquivo.size, 0)
        if (total > 1.5 * 1024 * 1024 * 1024) throw new ErroAmigavel(t('São {total} no total — acima do que o navegador consegue compactar com segurança (1,5 GB).', { total: formatarBytes(total) }))
        const f = FORMATOS_CRIACAO[o.formato]
        const blob = await criar(
          caminhosUnicos(itens).map((caminho, n) => ({ caminho, dados: itens[n].arquivo })),
          { formato: o.formato, nivel: o.nivel, senha: o.senha },
          progresso,
        )
        const base = o.nome.trim() || (itens.length === 1 ? semExtensao((itens[0].caminho ?? itens[0].arquivo.name).split('/').pop()) : t('arquivos'))
        return [{ nome: `${base}.${f.ext}`, blob, original: total, detalhe: o.senha && f.senha ? tn(itens.length, '1 arquivo · com senha', '{n} arquivos · com senha') : tn(itens.length, '1 arquivo', '{n} arquivos') }]
      }}
    />
  )
}
