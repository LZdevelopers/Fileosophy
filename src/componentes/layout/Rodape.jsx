import { CAMINHO_CONVERSOR, CONVERSOR, PAGINAS } from '../../ferramentas/catalogo'
import { t } from '../../i18n/index.js'
import { Link } from '../../nucleo/roteador'
import { produto, rodape } from '../../textos'
import { AssinaturaLzdev, Marca } from './Marca'
import { precisaPerguntar, reabrirEscolha } from '../../anuncios/consentimento'

// Na hora de desenhar (os nomes mudam com a língua).
const links = () => [{ rotulo: CONVERSOR.nome, para: CAMINHO_CONVERSOR }, { rotulo: t('Todas as ferramentas'), para: PAGINAS.ferramentas }, ...rodape.links.map((l) => ({ rotulo: l.rotulo, para: PAGINAS[l.pagina] }))]

/**
 * Rodapé compacto: marca e assinatura de um lado, links do outro. Some enquanto
 * um editor de tela cheia está com um arquivo aberto (Ferramenta.jsx marca o <html>).
 */
export function Rodape() {
  return (
    <footer className="mt-20 border-t border-borda bg-fundo-suave [html[data-editando]_&]:hidden">
      <div className="container-pagina flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Marca />
          <AssinaturaLzdev />
        </div>
        <nav aria-label={t('Rodapé')}>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {links().map((l) => (
              <li key={l.para}>
                <Link para={l.para} className="text-suave transition-colors hover:text-tinta">
                  {l.rotulo}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-borda">
        <div className="container-pagina flex flex-col gap-2 py-3 text-xs text-fraca md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} LZdev · {rodape.frase} {produto.semAnuncios ? t('Grátis, sem anúncios e sem cadastro.') : t('Grátis e sem cadastro.')}
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {rodape.institucionais.map((l) => (
              <li key={l.pagina}>
                <Link para={PAGINAS[l.pagina]} className="transition-colors hover:text-tinta">
                  {l.rotulo}
                </Link>
              </li>
            ))}
            {precisaPerguntar() ? (
              <li>
                <button type="button" onClick={reabrirEscolha} className="transition-colors hover:text-tinta">
                  {t('Preferências de anúncios')}
                </button>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </footer>
  )
}
