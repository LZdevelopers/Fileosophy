import arquivoClaro from './claro-arquivo.webp'
import { FolhaVidro } from './Criacao'
import estatua from './harpocrates.webp'
import { Faisca, useInclinacao } from './Objetos3D'

/*
 * Seção da privacidade: Harpócrates, o deus do silêncio, com o dedo nos lábios
 * e a mão sobre uma redoma de vidro que guarda um arquivo (o mesmo da
 * abertura: de vidro no escuro, o da arte no claro). O segredo dos seus
 * arquivos fica com você.
 *
 * Camadas, de trás para a frente (como a cena de Prometeu): luz radial,
 * pedestal redondo de dois andares com um anel de luz, a estátua (imagem
 * recortada, feita por dev/gerar-harpocrates.mjs), a redoma (brilho, o
 * arquivo e o vidro) e uma faísca. Em volta da redoma, nada (o usuário pediu
 * só o círculo). A redoma fica na frente do manto, como na arte, com a mão
 * da estátua pousada no topo dela. Tudo em % e cqw de um palco quadrado: no
 * celular a cena só encolhe. Sem painel de fundo: no tema claro a cena fica
 * direto na página branca.
 */

/** A redoma, em % do palco: o centro e o diâmetro (casam com a mão da estátua). */
const REDOMA = { x: 61, y: 49.4, d: 23 }

/** Pedestal redondo de dois andares; o anel de luz contorna a base do andar de cima. */
function Pedestal() {
  return (
    <span aria-hidden="true" className="harpo-pedestal">
      <span className="cilindro" style={{ '--x': '13%', '--w': '60%', '--y': '86.8%', '--h': '10.5cqw', '--lado': '3.6cqw' }} />
      <span className="harpo-anel" />
      <span className="cilindro" style={{ '--x': '20%', '--w': '46%', '--y': '81.5%', '--h': '7.8cqw', '--lado': '3cqw' }} />
    </span>
  )
}

/** A redoma de vidro com o arquivo dentro, flutuando. */
function Redoma() {
  return (
    <span
      aria-hidden="true"
      className="harpo-redoma"
      style={{ left: `${REDOMA.x}%`, top: `${REDOMA.y}%`, width: `${REDOMA.d}%` }}
    >
      <span className="redoma-brilho" />
      <span className="redoma-arquivo">
        <span className="redoma-arquivo-corpo">
          <FolhaVidro className="redoma-arquivo-vidro" />
          <img src={arquivoClaro} alt="" draggable={false} className="redoma-arquivo-claro" />
        </span>
      </span>
      <span className="redoma-vidro" />
    </span>
  )
}

/** A cena inteira (lado esquerdo da seção da privacidade). */
export function CenaHarpocrates() {
  const ref = useInclinacao()
  return (
    <div ref={ref} className="palco-harpo relative mx-auto aspect-square w-full max-w-[36rem]">
      <span aria-hidden="true" className="harpo-luz" />
      <Pedestal />
      <img src={estatua} alt="" aria-hidden="true" draggable={false} width="301" height="599" className="harpo-estatua" />
      <Redoma />
      <Faisca className="top-[14%] left-[22%]" atraso={2.8} tamanho={9} />
    </div>
  )
}
