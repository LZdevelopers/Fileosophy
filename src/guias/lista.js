/**
 * Lista dos guias (endereço /guides/<slug>): o que a página /guides, o sitemap,
 * os metadados (Article) e as páginas de ferramenta precisam. Sem nada de Vite,
 * para os testes e scripts em Node também lerem. O texto de cada guia está em
 * artigos/<slug>.js (carregado por index.js). Formato e regras em README.md.
 *
 * Guia novo: entrada aqui + arquivo em artigos/ (o build e o npm test
 * conferem). `atualizado` muda quando o conteúdo muda de verdade.
 */
import { PAGINAS } from '../ferramentas/catalogo.js'
import { traduzido } from '../i18n/index.js'
import en from './traducoes/en.js'
import es from './traducoes/es.js'

// Títulos e descrições em outras línguas (traducoes/<língua>.js); aqui, o português.
const TRADUCOES = { en, es }

const CATEGORIAS = [
  { id: 'imagem', nome: 'Imagens' },
  { id: 'pdf', nome: 'PDF e documentos' },
  { id: 'audio', nome: 'Áudio' },
  { id: 'video', nome: 'Vídeo' },
]

export const CATEGORIAS_DE_GUIAS = CATEGORIAS.map((c) => traduzido(c, (l) => TRADUCOES[l]?.categorias?.[c.id], ['nome']))

const GUIAS = [
  {
    slug: 'crop-images-without-losing-quality',
    titulo: 'Como recortar imagens sem perder qualidade',
    descricao: 'O que faz uma foto perder qualidade ao recortar, qual proporção usar em cada rede social e como recortar, redimensionar e salvar sem estragar a imagem.',
    categoria: 'imagem',
    ferramentas: ['imagem/recortar', 'imagem/redimensionar', 'imagem/comprimir', 'imagem/editor'],
    publicado: '2026-12-14',
    atualizado: '2026-12-14',
  },
  {
    slug: 'png-vs-jpg-vs-webp',
    titulo: 'PNG, JPG ou WebP: qual formato de imagem usar',
    descricao: 'As diferenças entre PNG, JPG, WebP e AVIF na prática: transparência, tamanho do arquivo, qualidade e compatibilidade, e quando converter de um para o outro.',
    categoria: 'imagem',
    ferramentas: ['converter', 'imagem/comprimir', 'imagem/remover-fundo', 'imagem/editor'],
    publicado: '2026-12-14',
    atualizado: '2026-12-14',
  },
  {
    slug: 'reduce-pdf-file-size',
    titulo: 'Como reduzir o tamanho de um arquivo PDF',
    descricao: 'Por que um PDF fica pesado, o que a compressão faz com as imagens e o texto, e o que fazer quando o arquivo ainda passa do limite do e-mail ou de um formulário.',
    categoria: 'pdf',
    ferramentas: ['pdf/comprimir', 'pdf/dividir', 'pdf/organizar', 'imagem/comprimir'],
    publicado: '2026-12-14',
    atualizado: '2026-12-14',
  },
  {
    slug: 'turn-documents-into-presentations',
    titulo: 'Como transformar um PDF ou documento em apresentação',
    descricao: 'Como levar um PDF ou documento para o PowerPoint: o que cada modo de conversão preserva, quando o texto continua editável e como preparar o arquivo antes.',
    categoria: 'pdf',
    ferramentas: ['converter', 'pdf/organizar', 'documentos/editor', 'pdf/dividir'],
    publicado: '2026-12-14',
    atualizado: '2026-12-14',
  },
  {
    slug: 'convert-audio-files',
    titulo: 'Como converter arquivos de áudio (MP3, WAV, M4A e outros)',
    descricao: 'Qual formato de áudio usar para cada situação, o que acontece com a qualidade ao converter WAV para MP3 e como cortar, ajustar o volume e converter no navegador.',
    categoria: 'audio',
    ferramentas: ['converter', 'audio/cortar', 'audio/volume', 'audio/editor'],
    publicado: '2026-12-14',
    atualizado: '2026-12-14',
  },
  {
    slug: 'prepare-videos-for-social-media',
    titulo: 'Como preparar vídeos para Instagram, TikTok, YouTube e WhatsApp',
    descricao: 'Proporção, duração, tamanho e formato que cada plataforma aceita, e como cortar, recortar, comprimir e converter o vídeo antes de publicar.',
    categoria: 'video',
    ferramentas: ['video/cortar', 'video/recortar', 'video/comprimir', 'converter'],
    publicado: '2026-12-14',
    atualizado: '2026-12-14',
  },
]

export const guias = GUIAS.map((g) => traduzido(g, (l) => TRADUCOES[l]?.guias?.[g.slug], ['titulo', 'descricao']))

export const caminhoDoGuia = (guia) => `${PAGINAS.guias}/${guia.slug}`

export const guiaPorSlug = (slug) => guias.find((g) => g.slug === slug) ?? null

/** Guias que citam uma ferramenta (para a seção "Guias" na página dela). */
export const guiasDaFerramenta = (slugFerramenta) => guias.filter((g) => g.ferramentas.includes(slugFerramenta))
