# Conteúdo das páginas de ferramenta

O catálogo (`../catalogo.js`) guarda o que toda página precisa sempre (nome,
título, descrição, rota, ícone). Aqui fica o texto mais longo que aparece
**abaixo** da ferramenta — para que serve, como usar, formatos, perguntas e
ferramentas relacionadas. Ele é o que explica a página para quem chega pela
busca e para os buscadores, e some quando a pessoa abre um arquivo (só o
editor fica na tela).

Um arquivo por categoria (`video.js`, `audio.js`, `imagem.js`, `pdf.js`,
`documentos.js`, `compactados.js`, `utilitarios.js`; o conversor, que não tem
categoria, fica em `geral.js`). Cada arquivo vira um pedaço separado no build
e só é baixado junto com a ferramenta: não pesa no JavaScript inicial.

**Toda ferramenta do catálogo precisa de uma entrada aqui** — o build e o
`npm test` falham sem ela. Ferramenta nova = texto revisado por alguém, nunca
gerado em massa.

## Formato

```js
export default {
  'pdf/comprimir': {
    // A busca principal que a página atende. Precisa aparecer, com naturalidade,
    // no título ou na descrição do catálogo (o teste confere).
    palavraChave: 'comprimir pdf',
    // Outras formas reais de procurar a mesma coisa (2 a 5): facilidade,
    // problema, formato. Guiam o texto; não são repetidas em lista na página.
    intencoes: ['diminuir o tamanho de um pdf', 'reduzir pdf para enviar por e-mail'],
    // 1 ou 2 parágrafos (30 a 90 palavras cada): o que faz, para quem, e onde
    // o arquivo é processado.
    sobre: ['…'],
    // 3 ou 4 passos curtos, no imperativo, com os nomes que aparecem na tela.
    passos: ['…', '…', '…'],
    // Formatos reais de entrada e saída (como a ferramenta aceita e gera).
    // null quando não se aplica (ex.: gerar QR Code a partir de texto).
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    // 3 a 5 perguntas reais, respostas de 1 a 3 frases (até ~60 palavras).
    perguntas: [{ p: '…?', r: '…' }],
    // 3 a 6 slugs de outras ferramentas: os próximos passos mais úteis.
    relacionadas: ['pdf/unir', 'pdf/dividir', 'imagem/comprimir'],
  },
}
```

## Outras línguas

`en/<categoria>.js` e `es/<categoria>.js` têm as mesmas ferramentas, com a
mesma estrutura (mesmo número de parágrafos, passos e perguntas, mesmas
`relacionadas` e `formatos`). A `palavraChave` e as `intencoes` são as
buscas reais naquela língua, e a palavra-chave aparece no título ou na
descrição de `../traducoes/<língua>.js`. Os nomes de botões citados batem com
a interface traduzida. Sem o arquivo da língua, a página mostra o português
(o `npm test` falha). Estilo: `src/i18n/README.md`.

## Regras do texto

- Português do Brasil, "você", direto e simples, como o resto do site. Sem
  emojis, sem superlativos ("o melhor", "o mais rápido"), sem prometer posição
  ou resultado que não dá para garantir.
- **Só o que a ferramenta faz de verdade.** Formatos, limites, opções e nomes
  de botões conferidos no código da ferramenta e do motor que ela usa.
- Nada de repetir a palavra-chave à força. Cada página responde às dúvidas de
  quem usa aquela ferramenta, com as palavras que essa pessoa usaria.
- Privacidade dita com precisão: no navegador, "o arquivo não sai do seu
  aparelho"; quando passa pelo servidor (download por link), dizer o que passa
  e que nada fica guardado.
- Páginas de editor (`/image/crop`, `/pdf/merge`…) abrem o editor já na função:
  o texto fala da função e lembra que as outras edições estão à mão.
- As perguntas viram dados estruturados (FAQPage): precisam ser exatamente as
  que aparecem na página, sem respostas promocionais.
