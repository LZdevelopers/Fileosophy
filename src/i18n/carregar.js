/**
 * Carrega os dicionários da interface (en/<parte>.js, es/<parte>.js) sob
 * demanda, para não pesar no JavaScript inicial:
 *
 *   base       layout, páginas, componentes e núcleo (toda página precisa)
 *   motores    mensagens dos motores (ffmpeg, pdf, office…)
 *   <pasta>    textos de src/ferramentas/<pasta>/ (video, pdf, conversor…)
 *
 * Cada ferramenta baixa as partes que o código dela alcança (partes.js,
 * gerado por dev/i18n.mjs seguindo os imports).
 *
 * dev/i18n.mjs decide a parte de cada texto pelo arquivo onde ele está e
 * mantém os dicionários em dia com o código.
 */
import { IDIOMA_PADRAO } from './idiomas.js'
import { idioma, registrarDicionario } from './index.js'
import PARTES from './partes.js'

const arquivos = import.meta.glob('./*/*.js')
const pendentes = new Map()

function carregarParte(codigo, parte) {
  const chave = `${codigo}/${parte}`
  if (!pendentes.has(chave)) {
    const carregar = arquivos[`./${chave}.js`]
    pendentes.set(
      chave,
      carregar
        ? carregar()
            .then((m) => registrarDicionario(codigo, m.default))
            .catch((erro) => {
              pendentes.delete(chave)
              throw erro
            })
        : Promise.resolve(),
    )
  }
  return pendentes.get(chave)
}

/** Garante as partes do dicionário da língua da página (português: nada a fazer). */
export function carregarTraducoes(partes, codigo = idioma()) {
  if (codigo === IDIOMA_PADRAO) return Promise.resolve()
  return Promise.all(partes.map((p) => carregarParte(codigo, p))).then(() => undefined)
}

/** Partes que uma ferramenta usa: a pasta dela e as que o código dela importa (src/i18n/partes.js). */
export function partesDaFerramenta(ferramenta) {
  const pasta = ferramenta.modulo.split('/')[0]
  return PARTES[pasta] ?? [pasta]
}

/** Tudo de uma língua (pré-renderização). */
export function carregarTudo(codigo) {
  const partes = Object.keys(arquivos)
    .filter((k) => k.startsWith(`./${codigo}/`))
    .map((k) => k.slice(codigo.length + 3, -3))
  return carregarTraducoes(partes, codigo)
}
