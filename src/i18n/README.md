# Línguas do site

O Fileosophy existe em português (raiz: `/pdf/merge`), inglês (`/en/pdf/merge`)
e espanhol neutro latino-americano (`/es/pdf/merge`). Os caminhos depois do
prefixo são os mesmos nas três línguas.

- `idiomas.js`: as línguas, a escolha pela língua do navegador e os endereços.
- `index.js`: a língua da página, `t()`, `tn()`, `m()`, `porIdioma()` e `traduzido()`.
- `carregar.js`: baixa os dicionários sob demanda.
- `en/<parte>.js`, `es/<parte>.js`: os dicionários da interface.
- `Trad.jsx`: frases com links ou destaques no meio.

A língua é uma só por documento: vem do endereço, e trocar de língua
recarrega a página. A Vercel leva quem chega sem língua no endereço para a
sua (cookie `idioma` da escolha no seletor; senão, a língua do navegador;
outra língua vai para o inglês). Ver `dev/vercel-rotas.mjs`.

## O que traduz o quê

| Texto | Onde fica | Como |
|---|---|---|
| Interface (botões, avisos, painéis, erros) | no código, em português | `t('…')` + dicionários `en/`, `es/` |
| Textos globais (menu, início, rodapé, páginas Sobre/Privacidade…) | `src/textos/pt.js`, `en.js`, `es.js` | mesma forma nos três |
| Nome, título e descrição de ferramentas, categorias e grupos | `src/ferramentas/catalogo.js` (pt) e `src/ferramentas/traducoes/<língua>.js` | `traduzido()` no catálogo |
| Texto abaixo das ferramentas | `src/ferramentas/conteudo/` (pt) e `conteudo/en/`, `conteudo/es/` | um arquivo por categoria |
| Guias | `src/guias/artigos/` (pt) e `artigos/en/`, `artigos/es/`; títulos em `src/guias/traducoes/` | um arquivo por guia |
| Documentação | `src/paginas/documentacao/` | uma versão por língua |

## Marcando textos da interface

O texto em português é a chave. Ele fica no código como está, dentro de `t()`:

```jsx
import { t, tn } from '../../i18n'

<button aria-label={t('Fechar')}>…</button>
<p>{t('Escolha um arquivo para começar.')}</p>
{t('{n} de {total} prontos', { n, total })}
{tn(arquivos.length, '1 arquivo', '{n} arquivos')}
```

Regras:

1. **Todo texto que a pessoa lê** passa por `t()`: texto em JSX, `aria-label`,
   `title`, `placeholder`, `alt`, avisos, mensagens de erro mostradas na
   tela, nomes de arquivo sugeridos ("projeto", "comprimido"), rótulos em
   canvas.
2. **Uma frase, uma chave, um literal.** Nada de juntar pedaços
   (`t('Baixar') + ' ' + n`) nem `t(variavel)`, com uma exceção: textos marcados com
   `m()` (regra 5). Variáveis entram com marcas `{nome}`. Ex.:
   `t('Página {n} de {total}', { n, total })`.
3. **Plural** com `tn(n, singular, plural)`. O `{n}` já vem preenchido.
4. **Elementos no meio da frase** (link, `<strong>`, `<code>`):
   `<Trad texto="Veja na {link}." link={<Link para="/docs">{t('documentação')}</Link>} />`.
5. **Nada traduzido no escopo do módulo.** O build gera as três línguas no
   mesmo processo: uma constante calculada fora de uma função fica na língua
   da primeira página. Listas de opções no topo do arquivo marcam o texto com
   `m()` e quem desenha traduz:
   ```js
   const NIVEIS = [{ id: 'leve', rotulo: m('Leve') }]
   // …
   <option>{t(nivel.rotulo)}</option>
   ```
   Uma constante que monta textos (`const LINKS = [...]`) vira função.
6. **Workers e motores** (`src/motores/`): a mensagem que vai para a tela é
   marcada com `m()` onde nasce; quem mostra chama `t(mensagem)`. Se a
   mensagem precisa de variável, mande `{ texto: m('… {nome}'), vars }` e
   mostre `t(erro.texto, erro.vars)`.
7. **Não traduza:** nomes de formatos e codecs (PDF, MP4, H.264), atalhos
   (Ctrl+Z), logs de console e erros só para desenvolvedores, chaves de
   `localStorage`, classes CSS, ids, e **qualquer texto usado na lógica**
   (`if (modo === 'Leve')`, chaves de objetos, `value` de `<option>`). Se um
   texto é rótulo E valor, separe: valor fixo, rótulo traduzido.
8. Valores de `textos.*` (de `src/textos.js`) e campos do catálogo
   (`ferramenta.nome`, `categoria.nome`) já vêm traduzidos: não ponha em `t()`.
9. **Números e datas** com `Intl` e a língua da página: `tagIdioma()` no lugar
   de `'pt-BR'` fixo (`toLocaleString(tagIdioma())`, `Intl.NumberFormat(tagIdioma())`).

10. **Mesmo texto, sentidos diferentes:** os dicionários das partes se juntam
   na página, então uma chave tem uma tradução só. Se o mesmo português pede
   traduções diferentes ("Simples" no espaçamento de linha e num estilo de
   letra), use contexto: `tc('espaçamento', 'Simples')` (chave
   `espaçamento::Simples`; em português mostra só "Simples"). Em listas no
   escopo do módulo, `mc('peso', 'Normal')` e `t(x)` na hora de desenhar;
   plural, `tnc('planilha', n, '1 linha', '{n} linhas')`.

Depois de marcar, rode `node dev/i18n.mjs`: ele acha os textos novos e
coloca nos dicionários (`null` = falta traduzir) e tira os que saíram do
código. O `npm test` falha enquanto houver `null` ou chave sobrando.

## Traduzindo

- **Inglês:** americano, direto, "you"; termos que a pessoa conhece dos
  aplicativos (Upload, Download, Crop, Trim, Merge, Split).
- **Espanhol:** neutro latino-americano, "tú"; *archivo*, *computadora*,
  *celular*, *descargar*, *subir*; nada de *vosotros*, *ordenador*, *móvil*.
- Mesmo tom do português: simples, sem superlativos, sem emojis.
- Marcas `{nome}` iguais às do original (o teste confere). Pontuação e
  maiúsculas no padrão da língua de chegada.
- Nomes de botões citados em textos (ex.: "clique em Baixar") precisam
  bater com a tradução do botão.
- Nome do site e da LZdev não se traduzem.
