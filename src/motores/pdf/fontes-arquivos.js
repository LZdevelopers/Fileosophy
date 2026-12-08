/**
 * Endereços dos arquivos das fontes (WOFF dos pacotes @fontsource), só os
 * pesos 400 e 700, normal e itálico. O Vite copia cada um para o build; o
 * navegador baixa só os que forem usados.
 * (WOFF e não WOFF2: o pdf-lib só consegue embutir um subconjunto de WOFF.)
 */
// Caminho relativo (o absoluto "/node_modules/…" não resolve no build no Windows).
// eager + ?url: só os endereços entram no código; os arquivos ficam à parte.
const ENDERECOS = import.meta.glob('../../../node_modules/@fontsource/{arimo,tinos,cousine,carlito,caladea}/files/*-{latin,latin-ext,vietnamese,cyrillic,cyrillic-ext,greek,greek-ext}-{400,700}-{normal,italic}.woff', {
  query: '?url',
  import: 'default',
  eager: true,
})
/** nome do arquivo → endereço */
const ARQUIVOS = Object.fromEntries(Object.entries(ENDERECOS).map(([k, u]) => [k.split('/').pop(), u]))

const cache = new Map()

export async function carregarArquivoFonte(id, peso, estilo, sub) {
  const caminho = `${id}-${sub}-${peso}-${estilo}.woff`
  if (!cache.has(caminho)) {
    const url = ARQUIVOS[caminho]
    if (!url) throw new Error(`Fonte não encontrada: ${caminho}`)
    cache.set(
      caminho,
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(`Falha ao baixar a fonte ${caminho}`)
          return r.arrayBuffer()
        }),
    )
    cache.get(caminho).catch(() => cache.delete(caminho))
  }
  return cache.get(caminho)
}
