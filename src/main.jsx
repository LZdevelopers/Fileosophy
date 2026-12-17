import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'

// Fontes auto-hospedadas (variáveis): sem pedido externo, um arquivo por família.
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/inter'
import './estilos/app.css'
import './estilos/criacao.css'
import './estilos/harpocrates.css'
import './estilos/cosmos.css'
import './estilos/planetario.css'

import App from './App'
import { precarregar } from './ferramentas/carregador'
import { precarregarConteudo } from './ferramentas/conteudo'
import { precarregarGuia } from './guias'
import { precarregarDocumentacao } from './paginas/documentacao/index.js'
import { tagIdioma } from './i18n/index.js'
import { carregarTraducoes } from './i18n/carregar.js'
import { normalizarCaminho } from './nucleo/roteador'
import { resolverRota } from './nucleo/rotas'

async function iniciar() {
  const caminho = normalizarCaminho(location.pathname)
  const rota = resolverRota(caminho)
  // A página veio pré-renderizada COM a ferramenta: o código dela precisa
  // estar pronto antes de hidratar, senão o React descartaria o HTML.
  // O texto da página (conteudo/) também veio no HTML: mesmo cuidado.
  // Os textos da interface na língua da página (português não baixa nada).
  await Promise.all([
    carregarTraducoes(['base']),
    rota.tipo === 'ferramenta' ? Promise.all([precarregar(rota.ferramenta), precarregarConteudo(rota.ferramenta)]) : null,
    rota.tipo === 'guia' ? precarregarGuia(rota.guia.slug) : null,
    rota.tipo === 'documentacao' ? precarregarDocumentacao() : null,
  ]).catch(() => {})

  const raiz = document.getElementById('raiz')
  const app = (
    <StrictMode>
      <App caminho={caminho} />
    </StrictMode>
  )
  // A 404 é uma só (em português) para as três línguas: em /en/… ou /es/…,
  // desenha de novo em vez de aproveitar o HTML.
  const mesmaLingua = document.documentElement.lang === tagIdioma()
  if (raiz.firstElementChild && mesmaLingua) hydrateRoot(raiz, app)
  else {
    document.documentElement.lang = tagIdioma()
    createRoot(raiz).render(app)
  }
}

iniciar()
