import { APELIDOS, PAGINAS, caminhoDa, caminhoDaCategoria, categoriaDa, categorias, ferramentaPorCaminho, ferramentas } from '../ferramentas/catalogo'
import { conteudoDa } from '../ferramentas/conteudo'
import { caminhoDoGuia, guiaPorSlug, guias } from '../guias'
import { idioma, t, tagIdioma, tc } from '../i18n/index.js'
import { IDIOMAS, IDIOMA_RESERVA, caminhoNoIdioma, caminhoSemIdioma, idiomaDoCaminho } from '../i18n/idiomas.js'
import { paginas, produto } from '../textos'
import { normalizarCaminho } from './roteador'

/**
 * Resolve um caminho em uma rota:
 *   /                     → início
 *   /pdf/merge            → ferramenta (ou página de editor)
 *   /privacy, /terms      → páginas de texto
 *   /pdf/unir (antigo)    → redirecionar para o endereço atual
 *   resto                 → 404
 * Com língua (/en/pdf/merge), a rota é a mesma; `idioma` diz qual e
 * `caminho` vem sem o prefixo.
 */
export function resolverRota(caminhoBruto) {
  const completo = normalizarCaminho(caminhoBruto)
  return { ...resolverSemIdioma(caminhoSemIdioma(completo)), idioma: idiomaDoCaminho(completo) }
}

function resolverSemIdioma(caminho) {
  if (caminho === PAGINAS.inicio) return { tipo: 'inicio', caminho }
  if (caminho === PAGINAS.ferramentas) return { tipo: 'ferramentas', caminho }
  if (caminho === PAGINAS.documentacao) return { tipo: 'documentacao', caminho }
  if (caminho === PAGINAS.guias) return { tipo: 'guias', caminho }
  if (caminho.startsWith(`${PAGINAS.guias}/`)) {
    const guia = guiaPorSlug(caminho.slice(PAGINAS.guias.length + 1))
    if (guia) return { tipo: 'guia', caminho, guia }
  }
  const texto = Object.keys(paginas).find((p) => PAGINAS[p] === caminho)
  if (texto) return { tipo: 'texto', caminho, pagina: texto }
  const ferramenta = ferramentaPorCaminho(caminho)
  if (ferramenta && caminhoDa(ferramenta) === caminho) return { tipo: 'ferramenta', caminho, ferramenta }
  const apelido = APELIDOS[caminho.slice(1)]
  if (apelido) return { tipo: 'redirecionar', caminho, para: `/${apelido}` }
  return { tipo: '404', caminho }
}

/** Todos os endereços (sem a língua) para pré-renderizar e para o sitemap; cada um existe nas três línguas. */
export function todasAsRotas() {
  return [PAGINAS.inicio, PAGINAS.ferramentas, PAGINAS.documentacao, ...ferramentas.map(caminhoDa), PAGINAS.guias, ...guias.map(caminhoDoGuia), ...Object.keys(paginas).map((p) => PAGINAS[p])]
}

const sufixo = ` · ${produto.nome}`

/** Endereço completo de um caminho numa língua (a da página, se não disser). */
const urlDe = (caminho, lingua = idioma()) => {
  const c = caminhoNoIdioma(caminho, lingua)
  return produto.url + (c === '/' ? '/' : c)
}

/** BreadcrumbList a partir de [nome, caminho]. */
const migalhasDe = (itens) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: itens.map(([name, caminho], i) => ({ '@type': 'ListItem', position: i + 1, name, item: urlDe(caminho) })),
})

/** Quem publica o site (página inicial e artigos). Só dados reais: nome, endereço, logo e contato. */
const ORGANIZACAO = {
  '@type': 'Organization',
  '@id': `${produto.url}/#organizacao`,
  name: produto.nome,
  url: `${produto.url}/`,
  logo: `${produto.url}/icone-512.png`,
  email: produto.email,
  sameAs: [produto.organizacao.site],
  parentOrganization: { '@type': 'Organization', name: produto.organizacao.nome, url: produto.organizacao.site },
}

/**
 * Metadados da página: <title>, description, canonical, Open Graph e dados
 * estruturados (JSON-LD). Usados no build (HTML estático) e na navegação.
 * `alternativas`: a mesma página nas outras línguas (hreflang); x-default é o
 * inglês, para quem usa uma língua que o site não tem.
 */
export function metadadosDa(rota) {
  const url = urlDe(rota.caminho)
  const alternativas = [...IDIOMAS.map((i) => ({ hreflang: i.tag, url: urlDe(rota.caminho, i.codigo) })), { hreflang: 'x-default', url: urlDe(rota.caminho, IDIOMA_RESERVA) }]
  const base = { url, indexar: true, alternativas, idioma: tagIdioma() }

  if (rota.tipo === 'inicio') {
    return {
      ...base,
      titulo: `${produto.nome} · ${produto.slogan}`,
      descricao: produto.descricao,
      jsonld: {
        '@context': 'https://schema.org',
        // Nome do site no Google (ao lado do favicon): se ele não aceitar o
        // nome, usa o alternativo em vez do domínio pai (lzdev.com.br). O url
        // é sempre a página inicial principal, também em /en e /es, porque o
        // Google lê um só nome por subdomínio.
        '@graph': [ORGANIZACAO, { '@type': 'WebSite', '@id': `${produto.url}/#site`, name: produto.nome, alternateName: [new URL(produto.url).host], url: `${produto.url}/`, description: produto.descricao, inLanguage: tagIdioma(), publisher: { '@id': ORGANIZACAO['@id'] } }],
      },
    }
  }

  if (rota.tipo === 'ferramentas') {
    return {
      ...base,
      titulo: `${t('Todas as ferramentas')}${sufixo}`,
      descricao: t('{n} ferramentas grátis para vídeo, áudio, imagens, PDF, documentos e arquivos compactados. Sem cadastro e, quase sempre, sem enviar nada.', { n: ferramentas.length }),
    }
  }

  if (rota.tipo === 'ferramenta') {
    const f = rota.ferramenta
    const c = categoriaDa(f)
    const migalhas = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: tc('navegação', 'Início'), item: urlDe('/') },
        ...(c ? [{ '@type': 'ListItem', position: 2, name: c.nome, item: urlDe(caminhoDaCategoria(c)) }] : []),
        { '@type': 'ListItem', position: c ? 3 : 2, name: f.nome, item: url },
      ],
    }
    const app = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: f.titulo,
      description: f.descricao,
      url,
      applicationCategory: ['video', 'audio', 'imagem'].includes(c?.id) ? 'MultimediaApplication' : 'UtilitiesApplication',
      operatingSystem: t('Qualquer (navegador)'),
      browserRequirements: t('Requer JavaScript e um navegador atual.'),
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      inLanguage: tagIdioma(),
    }
    // Perguntas frequentes: as mesmas que aparecem na página (SobreFerramenta).
    // No build o conteúdo já está carregado; na navegação o JSON-LD não muda.
    const perguntas = conteudoDa(f)?.perguntas ?? []
    const faq = perguntas.length
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: perguntas.map(({ p, r }) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })),
        }
      : null
    return { ...base, titulo: `${f.titulo}${sufixo}`, descricao: f.descricao, jsonld: [migalhas, app, faq].filter(Boolean) }
  }

  if (rota.tipo === 'guias') {
    return {
      ...base,
      titulo: `${t('Guias: formatos, tamanho e qualidade de arquivos')}${sufixo}`,
      descricao: t('Guias práticos sobre arquivos: qual formato de imagem usar, como reduzir um PDF, converter áudio, recortar fotos e preparar vídeos para as redes.'),
      jsonld: migalhasDe([[tc('navegação', 'Início'), '/'], [t('Guias'), PAGINAS.guias]]),
    }
  }

  if (rota.tipo === 'guia') {
    const g = rota.guia
    return {
      ...base,
      titulo: `${g.titulo}${sufixo}`,
      descricao: g.descricao,
      tipoOg: 'article',
      jsonld: [
        migalhasDe([[tc('navegação', 'Início'), '/'], [t('Guias'), PAGINAS.guias], [g.titulo, rota.caminho]]),
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: g.titulo,
          description: g.descricao,
          url,
          mainEntityOfPage: url,
          image: `${produto.url}/og.png`,
          datePublished: g.publicado,
          dateModified: g.atualizado,
          inLanguage: tagIdioma(),
          author: { '@type': 'Organization', name: produto.nome, url: urlDe('/') },
          publisher: { '@type': 'Organization', name: produto.nome, url: urlDe('/'), logo: { '@type': 'ImageObject', url: `${produto.url}/icone-512.png` } },
        },
      ],
    }
  }

  if (rota.tipo === 'documentacao') {
    return {
      ...base,
      titulo: `${t('Documentação')}${sufixo}`,
      descricao: t('Como o site funciona, onde os arquivos são processados, o que cada ferramenta faz, atalhos de teclado, limites e dúvidas comuns.'),
    }
  }

  if (rota.tipo === 'texto') {
    const p = paginas[rota.pagina]
    return { ...base, titulo: `${p.titulo}${sufixo}`, descricao: p.descricao }
  }

  if (rota.tipo === 'redirecionar') return { ...base, indexar: false, titulo: produto.nome, descricao: produto.descricao }

  return { ...base, indexar: false, titulo: `${t('Página não encontrada')}${sufixo}`, descricao: produto.descricao }
}

export { categorias }
