import { useEffect, useState } from 'react'
import { SeletorArquivos } from '../../componentes/ferramenta/SeletorArquivos'
import { Icone } from '../../componentes/Icone'
import { Etiqueta } from '../../componentes/ui'
import { detectarTipo, extensaoDe, formatarBytes, formatarDuracao } from '../../nucleo/arquivos'
import { useSalvo } from '../../nucleo/salvo'
import { m, t, tagIdioma } from '../../i18n/index.js'
import { Trad } from '../../i18n/Trad.jsx'

/** Propriedades extras conforme o tipo: dimensões, duração, páginas. */
async function propriedades(arquivo, real) {
  try {
    if (/^(jpg|png|gif|webp|avif|bmp|svg|ico)$/.test(real)) {
      const { dimensoes } = await import('../../motores/imagem')
      const d = await dimensoes(arquivo)
      return [[t('Dimensões'), `${Math.round(d.largura)} × ${Math.round(d.altura)} px`]]
    }
    if (/^(mp4|mov|webm|mkv|avi|mp3|m4a|wav|ogg|flac|opus|aac)$/.test(real)) {
      const { infoMidia } = await import('../../motores/midia')
      const i = await infoMidia(arquivo)
      return [
        i.duracao ? [t('Duração'), formatarDuracao(i.duracao)] : null,
        i.largura ? [t('Dimensões'), `${i.largura} × ${i.altura} px`] : null,
        i.codecVideo ? [t('Codec de vídeo'), i.codecVideo] : null,
        i.codecAudio ? [t('Codec de áudio'), i.codecAudio] : null,
      ].filter(Boolean)
    }
    if (real === 'pdf') {
      const { abrirLeitura } = await import('../../motores/pdf')
      const doc = await abrirLeitura(arquivo)
      const n = doc.numPages
      doc.destroy()
      return [[t('Páginas'), String(n)]]
    }
  } catch {
    /* sem propriedades extras */
  }
  return []
}

// Marcadas com m(): a tela traduz com t().
const DESCRICOES = {
  jpg: m('Imagem JPEG'),
  png: m('Imagem PNG'),
  gif: m('Imagem GIF'),
  webp: m('Imagem WebP'),
  avif: m('Imagem AVIF'),
  heic: m('Imagem HEIC (iPhone)'),
  svg: m('Imagem vetorial SVG'),
  bmp: m('Imagem BMP'),
  ico: m('Ícone ICO'),
  pdf: m('Documento PDF'),
  zip: m('Arquivo ZIP'),
  rar: m('Arquivo RAR'),
  '7z': m('Arquivo 7-Zip'),
  gz: m('Arquivo GZIP'),
  tar: m('Arquivo TAR'),
  docx: m('Documento do Word (DOCX)'),
  xlsx: m('Planilha do Excel (XLSX)'),
  pptx: m('Apresentação do PowerPoint (PPTX)'),
  odt: m('Documento ODT (LibreOffice)'),
  cfb: m('Documento antigo do Office (DOC/XLS/PPT)'),
  mp4: m('Vídeo MP4'),
  mov: m('Vídeo QuickTime (MOV)'),
  webm: m('Vídeo WebM'),
  mkv: m('Vídeo Matroska (MKV)'),
  avi: m('Vídeo AVI'),
  mp3: m('Áudio MP3'),
  m4a: m('Áudio M4A (AAC)'),
  wav: m('Áudio WAV'),
  ogg: m('Áudio OGG'),
  flac: m('Áudio FLAC'),
  exe: m('Programa do Windows (EXE)'),
  elf: m('Programa do Linux (ELF)'),
  html: m('Página HTML'),
  txt: m('Texto'),
  rtf: m('Documento RTF'),
  epub: m('Livro digital EPUB'),
}
const EXE = new Set(['exe', 'elf', 'msi', 'dll', 'mach', 'apk', 'deb', 'rpm', 'dmg'])

const IGUAIS = { jpeg: 'jpg', jpg: 'jpg', htm: 'html', tif: 'tiff', m4v: 'mp4', oga: 'ogg', opus: 'ogg' }
const norm = (e) => IGUAIS[e] ?? e

async function analisar(arquivo) {
  const [tipo, inicio] = await Promise.all([detectarTipo(arquivo), arquivo.slice(0, 32).arrayBuffer()])
  const ext = extensaoDe(arquivo.name)
  const real = tipo?.ext ?? null
  const extras = [
    [t('Modificado em'), new Date(arquivo.lastModified).toLocaleString(tagIdioma())],
    ...(await propriedades(arquivo, real)),
  ]
  // .docx/.xlsx são ZIP por dentro, .m4a é MP4 de áudio etc.: não acusar diferença à toa.
  const compativel = !real || !ext || norm(ext) === norm(real) || (real === 'zip' && /^(docx|xlsx|pptx|odt|ods|odp|jar|apk|epub)$/.test(ext)) || (real === 'mp4' && /^(m4a|m4v|mov)$/.test(ext)) || (real === 'cfb' && /^(doc|xls|ppt|msg)$/.test(ext)) || (real === 'txt' && /^(csv|md|json|log|xml|js|css|ini|srt|vtt|yml|yaml)$/.test(ext))
  return {
    arquivo,
    ext,
    real,
    extras,
    mime: tipo?.mime ?? arquivo.type ?? '',
    descricao: real ? (DESCRICOES[real] ? t(DESCRICOES[real]) : real.toUpperCase()) : t('Formato não reconhecido'),
    compativel,
    executavel: real && EXE.has(real) && !EXE.has(ext),
    hex: [...new Uint8Array(inicio)].map((b) => b.toString(16).padStart(2, '0')).join(' '),
    ascii: [...new Uint8Array(inicio)].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '·')).join(''),
  }
}

/** Identifica o tipo REAL de arquivos pela assinatura dos bytes, e acusa extensões enganosas. */
export default function Identificar() {
  const [arquivos, setArquivos] = useSalvo('arquivos', [])
  const [analises, setAnalises] = useState([])

  useEffect(() => {
    let vivo = true
    Promise.all(arquivos.map((a) => analisar(a.arquivo))).then((r) => vivo && setAnalises(r))
    return () => {
      vivo = false
    }
  }, [arquivos])

  return (
    <div className="flex flex-col gap-5">
      <SeletorArquivos arquivos={arquivos} aoMudar={setArquivos} descricaoFormatos={t('Qualquer arquivo')} compacto={Boolean(arquivos.length)} />
      {analises.map((a) => (
        <section key={a.arquivo.name + a.arquivo.size} className={`cartao p-4 ${a.executavel ? 'border-perigo/50' : !a.compativel ? 'border-alerta/50' : ''}`} aria-label={t('Análise de {nome}', { nome: a.arquivo.name })}>
          <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-tinta">{a.arquivo.name}</p>
              <p className="text-xs text-fraca">{formatarBytes(a.arquivo.size)}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Etiqueta tom={a.real ? 'info' : 'neutro'}>{a.descricao}</Etiqueta>
              {a.real ? <Etiqueta>.{a.real}</Etiqueta> : null}
              {a.mime ? <Etiqueta>{a.mime}</Etiqueta> : null}
            </div>
          </div>
          {a.executavel ? (
            <p className="mt-3 flex items-start gap-2 text-sm text-perigo">
              <Icone nome="alerta" tamanho={16} className="mt-0.5" />
              <span>
                <Trad texto="{cuidado} este arquivo se diz {ext}, mas é um {programa}. Não abra se não souber a origem." cuidado={<strong>{t('Cuidado:')}</strong>} ext={<strong>.{a.ext || t('sem extensão')}</strong>} programa={<strong>{t('programa executável')}</strong>} />
              </span>
            </p>
          ) : !a.compativel ? (
            <p className="mt-3 flex items-start gap-2 text-sm text-alerta">
              <Icone nome="alerta" tamanho={16} className="mt-0.5" />
              <span>
                <Trad texto="A extensão diz {ext}, mas o conteúdo é {formato}. Renomeie para .{real} para abrir no programa certo." vars={{ real: a.real }} ext={<strong>.{a.ext}</strong>} formato={<strong>{a.real.toUpperCase()}</strong>} />
              </span>
            </p>
          ) : a.real ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-sucesso">
              <Icone nome="check" tamanho={16} />
              {t('A extensão corresponde ao conteúdo.')}
            </p>
          ) : null}
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
            {a.extras.map(([r, v]) => (
              <div key={r} className="flex gap-2">
                <dt className="text-fraca">{r}:</dt>
                <dd className="font-medium text-tinta">{v}</dd>
              </div>
            ))}
          </dl>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-semibold text-suave">{t('Primeiros bytes (assinatura)')}</summary>
            <pre className="mt-2 overflow-x-auto rounded-md bg-fundo-suave p-3 font-mono text-[0.6875rem] leading-relaxed text-texto">
              {a.hex}
              {'\n'}
              {a.ascii}
            </pre>
          </details>
        </section>
      ))}
    </div>
  )
}
