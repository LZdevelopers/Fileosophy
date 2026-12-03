/*
 * Recursos prontos do favicon: fundo do ícone (forma, cor, degradê, borda),
 * camadas de ícone (lucide, viram imagem nítida de 1024 px e guardam o
 * desenho para recolorir e para o SVG), modelos, símbolos e paletas.
 */
import { larguraDoTexto, novaCamadaImagem, novaCamadaTexto, novaId } from '../_editor/documento'
import { PADRAO_FORMA } from '../_editor/formas'
import { CATEGORIAS_ICONES } from './icones'
import { LADO_DOC, rasterizarSvgTexto, svgDoIcone } from './motor'

export const ICONES = Object.fromEntries(CATEGORIAS_ICONES.flatMap((c) => c.icones.map((i) => [i.id, i.dados])))

/* ─── Fundo do ícone ────────────────────────────────────────────────────── */

export const PADRAO_FUNDO_ICONE = { tipo: 'cor', forma: 'arredondado', cor1: '#4f46e5', cor2: '#ec4899', angulo: 135, raio: 45, borda: false, corBorda: '#ffffff', espBorda: 16 }

/** A camada (forma) que desenha o fundo do ícone, a partir das escolhas. */
export function camadaDoFundo(cfg0, id) {
  const cfg = { ...PADRAO_FUNDO_ICONE, ...cfg0 }
  const forma = cfg.forma === 'circulo' ? 'elipse' : cfg.forma === 'quadrado' ? 'retangulo' : 'arredondado'
  const borda = cfg.borda
  // Com borda, a forma encolhe meia espessura (a borda inteira fica dentro do quadro)
  const m = borda ? cfg.espBorda / 2 / LADO_DOC : 0
  return {
    ...PADRAO_FORMA,
    id: id ?? novaId(),
    tipo: 'forma',
    nome: 'Fundo do ícone',
    fundoIcone: cfg,
    forma,
    estilo: borda ? 'ambos' : 'preenchido',
    cor: borda ? cfg.corBorda : cfg.cor1,
    corPreenchimento: cfg.cor1,
    espessura: cfg.espBorda,
    raio: cfg.raio,
    gradiente: cfg.tipo === 'degrade',
    corGradiente: cfg.cor2,
    anguloGradiente: cfg.angulo,
    x: m,
    y: m,
    w: 1 - m * 2,
    h: 1 - m * 2,
    girar: 0,
    opacidade: 1,
    mistura: 'normal',
    visivel: true,
  }
}

export const DEGRADES = [
  ['#4f46e5', '#ec4899'],
  ['#f97316', '#db2777'],
  ['#06b6d4', '#3b82f6'],
  ['#22c55e', '#0ea5e9'],
  ['#facc15', '#f97316'],
  ['#a855f7', '#6366f1'],
  ['#0f172a', '#334155'],
  ['#f43f5e', '#fb923c'],
]

export const PALETAS = [
  { nome: 'Vibrante', cores: ['#4f46e5', '#ec4899', '#f97316', '#facc15', '#22c55e'] },
  { nome: 'Oceano', cores: ['#0c4a6e', '#0369a1', '#0ea5e9', '#7dd3fc', '#f0f9ff'] },
  { nome: 'Terra', cores: ['#78350f', '#b45309', '#d97706', '#fcd34d', '#fef3c7'] },
  { nome: 'Floresta', cores: ['#14532d', '#15803d', '#22c55e', '#86efac', '#f0fdf4'] },
  { nome: 'Pastel', cores: ['#fbcfe8', '#c7d2fe', '#bae6fd', '#bbf7d0', '#fef08a'] },
  { nome: 'Neutra', cores: ['#0f172a', '#334155', '#94a3b8', '#e2e8f0', '#ffffff'] },
  { nome: 'Neon', cores: ['#22d3ee', '#a3e635', '#f472b6', '#facc15', '#111827'] },
]

/* ─── Ícones ────────────────────────────────────────────────────────────── */

export const PADRAO_ICONE = { cor: '#ffffff', espessura: 2, preenchido: false }

/** Uma camada de ícone (imagem de 1024 px desenhada do SVG, com o desenho guardado para recolorir). */
export async function camadaDeIcone(id, opcoes, caixa = { x: 0.2, y: 0.2, w: 0.6 }) {
  const icone = { id, ...PADRAO_ICONE, ...opcoes }
  const blob = await rasterizarSvgTexto(svgDoIcone(ICONES[id], icone), 1024)
  const base = novaCamadaImagem(blob, 1024, 1024, LADO_DOC, LADO_DOC, `Ícone · ${id}`)
  return { ...base, x: caixa.x, y: caixa.y, w: caixa.w, h: caixa.w, icone }
}

/** Recolore um ícone já na composição (mesma posição, tamanho e giro). */
export async function recolorirIcone(c, opcoes) {
  const icone = { ...c.icone, ...opcoes }
  const arquivo = await rasterizarSvgTexto(svgDoIcone(ICONES[icone.id], icone), 1024)
  return { arquivo, icone }
}

/* ─── Símbolos (texto) ──────────────────────────────────────────────────── */

export const SIMBOLOS = ['★', '♥', '✓', '⚡', '☀', '♪', '✿', '∞', '#', '@', '&', '$', '€', '©', '→', '✦', '🚀', '🔥', '⭐', '💡', '🎯', '☕', '🎮', '📷', '🎵', '💬', '🍕', '🌿', '💎', '👑', '🐾', '🏠']

/** Texto centrado ocupando o quadro (letra, monograma, símbolo). */
export function camadaDeTexto(texto, { cor = '#ffffff', tamanho = 0.6, fonte = 'jakarta', negrito = true } = {}) {
  const linhas = 1
  const respiro = 0.04
  const altura = (linhas * 1.2 + respiro * 2) * tamanho // a caixa do texto (linha + a folga em cima e embaixo)
  const c = {
    ...novaCamadaTexto(0, 0.5 - altura / 2 + tamanho * 0.02),
    nome: texto,
    texto,
    w: 1,
    tamanho,
    cor,
    fonte,
    negrito,
    contorno: false,
    alinhar: 'centro',
    autoLargura: true, // a caixa abraça o texto e o centro fica onde está ao escrever mais
    respiro, // caixa do tamanho da letra: clicar perto não pega o texto sem querer
    encaixarNoQuadro: true, // escrevendo mais, a letra diminui para caber no ícone (e volta ao apagar)
  }
  const w = larguraDoTexto(c, LADO_DOC, LADO_DOC).linha
  return { ...c, w, x: 0.5 - w / 2 }
}

/* ─── Modelos ───────────────────────────────────────────────────────────── */

const fundo = (cfg) => camadaDoFundo(cfg)

export const MODELOS = [
  { id: 'letra-circulo', nome: 'Letra no círculo', criar: async () => [fundo({ tipo: 'cor', forma: 'circulo', cor1: '#4f46e5' }), camadaDeTexto('A')] },
  { id: 'letra-degrade', nome: 'Letra em degradê', criar: async () => [fundo({ tipo: 'degrade', forma: 'arredondado', cor1: '#f97316', cor2: '#db2777', raio: 45 }), camadaDeTexto('B')] },
  { id: 'monograma', nome: 'Monograma', criar: async () => [fundo({ tipo: 'cor', forma: 'quadrado', cor1: '#0f172a' }), camadaDeTexto('AB', { tamanho: 0.42, fonte: 'georgia' })] },
  { id: 'icone-degrade', nome: 'Ícone em degradê', criar: async () => [fundo({ tipo: 'degrade', forma: 'arredondado', cor1: '#06b6d4', cor2: '#3b82f6', raio: 45 }), await camadaDeIcone('rocket', { cor: '#ffffff', espessura: 2 })] },
  { id: 'icone-circulo', nome: 'Ícone no círculo', criar: async () => [fundo({ tipo: 'cor', forma: 'circulo', cor1: '#16a34a' }), await camadaDeIcone('leaf', { cor: '#ffffff', espessura: 2.2 }, { x: 0.22, y: 0.22, w: 0.56 })] },
  { id: 'contorno', nome: 'Com borda', criar: async () => [fundo({ tipo: 'cor', forma: 'circulo', cor1: '#ffffff', borda: true, corBorda: '#e11d48', espBorda: 28 }), await camadaDeIcone('heart', { cor: '#e11d48', preenchido: true }, { x: 0.24, y: 0.25, w: 0.52 })] },
  { id: 'escuro', nome: 'Código escuro', criar: async () => [fundo({ tipo: 'cor', forma: 'arredondado', cor1: '#0f172a', raio: 30 }), await camadaDeIcone('code', { cor: '#22d3ee', espessura: 2.4 })] },
  { id: 'emoji', nome: 'Emoji', criar: async () => [camadaDeTexto('🚀', { tamanho: 0.62 })] },
]
