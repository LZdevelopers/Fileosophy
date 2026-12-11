import { APELIDOS, PAGINAS, caminhoDa, caminhoDaCategoria, categoriaDa, categorias, ferramentaPorCaminho, ferramentas } from '../ferramentas/catalogo'
import { paginas, produto } from '../textos'
import { normalizarCaminho } from './roteador'

/**
 * Resolve um caminho em uma rota:
 *   /                     → início
 *   /pdf/merge            → ferramenta (ou página de editor)
 *   /privacy, /terms      → páginas de texto
 *   /pdf/unir (antigo)    → redirecionar para o endereço atual
 *   resto                 → 404
 */
export function resolverRota(caminhoBruto) {
  const caminho = normalizarCaminho(caminhoBruto)
  if (caminho === PAGINAS.inicio) return { tipo: 'inicio', caminho }
  if (caminho === PAGINAS.ferramentas) return { tipo: 'ferramentas', caminho }
  if (caminho === PAGINAS.documentacao) return { tipo: 'documentacao', caminho }
  const texto = Object.keys(paginas).find((p) => PAGINAS[p] === caminho)
  if (texto) return { tipo: 'texto', caminho, pagina: texto }
  const ferramenta = ferramentaPorCaminho(caminho)
  if (ferramenta && caminhoDa(ferramenta) === caminho) return { tipo: 'ferramenta', caminho, ferramenta }
  const apelido = APELIDOS[caminho.slice(1)]
  if (apelido) return { tipo: 'redirecionar', caminho, para: `/${apelido}` }
  return { tipo: '404', caminho }
}

/** Todos os endereços para pré-renderizar e para o sitemap. */
export function todasAsRotas() {
  return [PAGINAS.inicio, PAGINAS.ferramentas, PAGINAS.documentacao, ...ferramentas.map(caminhoDa), ...Object.keys(paginas).map((p) => PAGINAS[p])]
}

const sufixo = ` · ${produto.nome}`

/**
 * Metadados da página: <title>, description, canonical, Open Graph e dados
 * estruturados (JSON-LD). Usados no build (HTML estático) e na navegação.
 */
export function metadadosDa(rota) {
  const url = produto.url + (rota.caminho === '/' ? '/' : rota.caminho)
  const base = { url, indexar: true }

  if (rota.tipo === 'inicio') {
    return {
      ...base,
      titulo: `${produto.nome} · ${produto.slogan}`,
      descricao: produto.descricao,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: produto.nome,
        url: `${produto.url}/`,
        description: produto.descricao,
        inLanguage: produto.idioma,
      },
    }
  }

  if (rota.tipo === 'ferramentas') {
    return {
      ...base,
      titulo: `Todas as ferramentas${sufixo}`,
      descricao: `${ferramentas.length} ferramentas grátis para vídeo, áudio, imagens, PDF, documentos e arquivos compactados. Sem cadastro e, quase sempre, sem enviar nada.`,
    }
  }

  if (rota.tipo === 'ferramenta') {
    const f = rota.ferramenta
    const c = categoriaDa(f)
    const migalhas = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${produto.url}/` },
        ...(c ? [{ '@type': 'ListItem', position: 2, name: c.nome, item: `${produto.url}${caminhoDaCategoria(c)}` }] : []),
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
      operatingSystem: 'Qualquer (navegador)',
      browserRequirements: 'Requer JavaScript e um navegador atual.',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      inLanguage: produto.idioma,
    }
    // Perguntas frequentes: só onde elas aparecem na página (os editores de tela cheia não mostram).
    const faq = f.perguntas?.length && !f.telaCheia
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: f.perguntas.map(({ p, r }) => ({ '@type': 'Question', name: p, acceptedAnswer: { '@type': 'Answer', text: r } })),
        }
      : null
    return { ...base, titulo: `${f.titulo}${sufixo}`, descricao: f.descricao, jsonld: [migalhas, app, faq].filter(Boolean) }
  }

  if (rota.tipo === 'documentacao') {
    return {
      ...base,
      titulo: `Documentação${sufixo}`,
      descricao: 'Como o site funciona, onde os arquivos são processados, o que cada ferramenta faz, atalhos de teclado, limites e dúvidas comuns.',
    }
  }

  if (rota.tipo === 'texto') {
    const p = paginas[rota.pagina]
    return { ...base, titulo: `${p.titulo}${sufixo}`, descricao: p.descricao }
  }

  if (rota.tipo === 'redirecionar') return { ...base, indexar: false, titulo: produto.nome, descricao: produto.descricao }

  return { ...base, indexar: false, titulo: `Página não encontrada${sufixo}`, descricao: produto.descricao }
}

export { categorias }
