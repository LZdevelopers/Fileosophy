# Guias

Artigos que respondem dúvidas reais sobre arquivos e levam, quando faz
sentido, à ferramenta certa. Endereço: `/guides/<slug>` (inglês, como o resto
do site); texto em português.

- `lista.js` — lista dos guias: slug, título, descrição, categoria,
  ferramentas citadas, datas. É o que a página `/guides`, o sitemap, os
  metadados (Article) e as páginas de ferramenta ("Guias relacionados") usam.
- `index.js` — reexporta a lista e carrega o texto de cada guia.
- `artigos/<slug>.js` — o texto de cada guia, baixado só na página dele.
- `artigos/en/<slug>.js`, `artigos/es/<slug>.js` — o mesmo guia em inglês e
  espanhol (mesmas seções); `traducoes/<língua>.js` — título, descrição e
  categorias. Sem a tradução, vale o português (o `npm test` falha).

## Formato do artigo

```js
export default {
  // 1 ou 2 parágrafos de abertura: a dúvida e a resposta curta.
  intro: ['…'],
  secoes: [
    {
      titulo: 'Por que o PDF fica pesado', // vira <h2>
      blocos: [
        { p: 'Parágrafo. Links internos assim: [comprimir o PDF](/pdf/compress).' },
        { h3: 'Subtítulo' },
        { lista: ['item', 'item'] },
        { passos: ['primeiro', 'segundo'] },     // lista numerada
        { tabela: { colunas: ['Formato', 'Transparência'], linhas: [['PNG', 'Sim']] } },
        { dica: 'Observação curta em destaque.' },
        { ferramenta: 'pdf/comprimir', texto: 'Por que usar aqui (uma frase).' }, // cartão com link
      ],
    },
  ],
}
```

Links no texto: `[rótulo](/caminho)` para páginas do site (o caminho público,
como `/pdf/compress`) ou `[rótulo](https://…)` para fora (abre em outra aba).
Nada de HTML no texto.

## Regras

- Resolver a dúvida de verdade, mesmo para quem não vai usar a ferramenta.
  Conteúdo genérico só para encher a página não entra.
- Só afirmar o que é verdade sobre as ferramentas do site (conferir em
  `src/ferramentas/conteudo/` e no código). Números de plataformas (limites
  do WhatsApp, do Instagram…) mudam: dizer "na época desta publicação" ou
  falar em termos gerais, e preferir o que é estável.
- Português do Brasil, "você", direto, sem emojis, sem superlativos, sem
  repetir a palavra-chave à força. 900 a 1.500 palavras.
- Mudou o conteúdo de verdade: atualizar `atualizado` em `lista.js`.
