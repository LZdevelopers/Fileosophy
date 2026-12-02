/*
 * Gerador de favicon: o editor de imagem no modo favicon — camadas (imagem,
 * texto, formas, ícones, desenho), fundo do ícone, biblioteca, prévia ao vivo
 * (abas, favoritos, busca, celular, tamanhos) e a exportação completa (ICO,
 * PNG, SVG quando é vetorial, Apple Touch, Android, manifesto, ZIP e código).
 * Ver _favicon/ (motor, prévia, biblioteca, painéis).
 */
import EditorImagem from './editor'

export default function Favicon() {
  return <EditorImagem modo="favicon" />
}
