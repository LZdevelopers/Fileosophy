/**
 * O que é igual nas três línguas: nome, endereço, quem mantém o site e se há
 * anúncios. Cada língua (pt.js, en.js, es.js) junta isto aos próprios textos.
 *
 * O nome é Fileosophy (antes "hipotetic", provisório). O endereço é
 * fileosophy.lzdev.com.br (CNAME no Cloudflare apontando para a Vercel). Para
 * trocar, configure VITE_SITE_URL (painel da Vercel ou .env) e publique de
 * novo; canonical, sitemap, Open Graph e dados estruturados usam estes valores.
 * Identificadores internos (chaves salvas no navegador, banco IndexedDB)
 * continuam com o nome antigo para não perder o que já foi salvo. Projetos
 * compartilhados são .fileosophy; os .hipotetic antigos continuam abrindo.
 */
import { anunciosLigados } from '../anuncios/config.js'

const ambiente = import.meta.env ?? {}

// Enquanto não há anúncios, o site diz isso; quando forem ligados (anuncios/config.js), deixa de dizer.
export const SEM_ANUNCIOS = !anunciosLigados()

export const comum = {
  nome: ambiente.VITE_SITE_NOME || 'Fileosophy',
  // Endereço canônico (SEO, Open Graph, sitemap), sem a barra final.
  url: (ambiente.VITE_SITE_URL || 'https://fileosophy.lzdev.com.br').replace(/\/+$/, ''),
  // Quem mantém o site e como falar com a gente (páginas Sobre e Contato, dados estruturados).
  organizacao: { nome: 'LZdev', site: 'https://lzdev.com.br' },
  email: 'suporte@lzdev.com.br',
  semAnuncios: SEM_ANUNCIOS,
}
