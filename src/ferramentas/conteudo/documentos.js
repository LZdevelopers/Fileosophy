/** Conteúdo das páginas de documentos (ver README.md nesta pasta). */
export default {
  'documentos/editor': {
    palavraChave: 'editor de documentos online',
    intencoes: ['editar docx online', 'editar documento do word sem ter o word', 'abrir e editar arquivo odt', 'salvar documento do word em pdf', 'formatar trabalho com margens da abnt'],
    sobre: [
      'O editor de documentos abre arquivos DOCX, DOC, ODT, RTF e TXT com o layout original: fontes, tabelas, imagens e quebras de página aparecem como no arquivo. Por baixo está o próprio LibreOffice, compilado para WebAssembly e rodando dentro do navegador, com uma barra mais simples por cima: Texto, Parágrafo, Inserir, Página, Buscar e Documento.',
      'Nada é enviado: da internet vem só o programa, cerca de 50 MB na primeira vez, e o documento é aberto, editado e gravado no seu aparelho. Quando terminar, baixe em DOCX, ODT, PDF, RTF, DOC, TXT ou HTML. Também dá para começar um documento em branco.',
    ],
    passos: [
      'Clique em “Escolher documento” ou arraste o arquivo para a área central. Para começar do zero, use “Começar um documento em branco”.',
      'Espere o LibreOffice carregar (só demora na primeira vez) e clique no documento para digitar.',
      'Use as ferramentas da esquerda: Texto para fonte e estilo, Parágrafo para alinhamento e listas, Inserir para imagem e tabela, Página para papel e margens.',
      'Clique em “Baixar” e escolha o formato: Word (DOCX), ODT, PDF ou outro.',
    ],
    formatos: { entrada: ['DOCX', 'DOC', 'ODT', 'RTF', 'TXT'], saida: ['DOCX', 'ODT', 'PDF', 'RTF', 'DOC', 'TXT', 'HTML'] },
    perguntas: [
      {
        p: 'O documento fica igual ao original?',
        r: 'Fica como no LibreOffice instalado no computador: é o próprio LibreOffice, rodando dentro do navegador. Documentos do Word muito elaborados podem ter pequenas diferenças, as mesmas que teriam no LibreOffice.',
      },
      {
        p: 'O arquivo é enviado para algum servidor?',
        r: 'Não. Da internet vem só o programa (cerca de 50 MB, na primeira vez); o documento é aberto, editado e gravado no seu aparelho.',
      },
      {
        p: 'Se eu fechar a página, perco o que fiz?',
        r: 'Não. Pouco depois de cada mudança o documento é guardado neste navegador e volta quando você abrir o projeto de novo em Meus projetos.',
      },
      {
        p: 'Dá para formatar um trabalho nas normas da ABNT?',
        r: 'Em Página há margens prontas no padrão ABNT (3 cm em cima e à esquerda, 2 cm embaixo e à direita), papel A4 e número da página no rodapé. Fonte, tamanho e espaço entre as linhas ficam em Texto e Parágrafo.',
      },
      {
        p: 'Dá para editar planilhas e apresentações?',
        r: 'O editor abre documentos de texto (DOCX, ODT, RTF, DOC e TXT). Planilhas (XLSX, ODS) e apresentações (PPTX, ODP) podem ser convertidas, inclusive para PDF, no Conversor de arquivos.',
      },
    ],
    relacionadas: ['converter', 'documentos/texto', 'documentos/metadados', 'pdf/editor', 'pdf/assinar', 'pdf/unir'],
  },

  'documentos/visualizar': {
    palavraChave: 'abrir docx',
    intencoes: ['abrir arquivo docx sem word', 'ler documento do word no celular', 'visualizar arquivo odt', 'abrir arquivo rtf online'],
    sobre: [
      'Recebeu um DOCX e não tem o Word? Aqui você abre e lê o documento no navegador com a formatação: páginas, fontes, tabelas e imagens aparecem como no arquivo. ODT, RTF, HTML, TXT e Markdown também abrem, mas mostrados como texto corrido, sem o layout.',
      'O arquivo é lido no seu aparelho e não é enviado para nenhum servidor. Esta página serve só para ler e abre na hora, sem o download do LibreOffice que o editor faz na primeira vez. Para mudar o texto, use o Editor de documentos.',
    ],
    passos: [
      'Clique em “Escolher arquivo” ou arraste o documento para a página.',
      'Espere a página montar: um DOCX aparece em folhas, como no Word; os outros formatos, como texto.',
      'Para abrir outro, clique em “Outro documento”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT', 'RTF', 'HTML', 'TXT', 'MD'], saida: null },
    perguntas: [
      {
        p: 'O DOCX aparece igual ao Word?',
        r: 'Fica bem parecido: páginas, fontes, tabelas e imagens são desenhadas no navegador. Recursos menos comuns, como caixas de texto e gráficos complexos, podem sair diferentes. Para ver com a fidelidade do LibreOffice e editar, use o Editor de documentos.',
      },
      {
        p: 'Por que o ODT aparece sem formatação?',
        r: 'Nesta página, só o DOCX é desenhado com o layout. ODT, RTF, HTML e TXT mostram o texto corrido, o suficiente para ler. Para ver um ODT com a formatação, abra no Editor de documentos.',
      },
      {
        p: 'Abre arquivos .doc do Word antigo?',
        r: 'Não aqui. O Editor de documentos abre .doc, e o Conversor de arquivos transforma .doc em DOCX ou PDF.',
      },
      {
        p: 'O documento é enviado para algum lugar?',
        r: 'Não. O arquivo é lido e desenhado no seu aparelho, até 100 MB, e nada fica guardado em servidor.',
      },
    ],
    relacionadas: ['documentos/editor', 'converter', 'documentos/texto', 'documentos/metadados', 'pdf/editor'],
  },

  'documentos/texto': {
    palavraChave: 'contar palavras',
    intencoes: ['contador de palavras de documento word', 'contar caracteres de um texto', 'extrair texto de pdf', 'quantas palavras tem meu tcc', 'tempo de leitura de um texto'],
    sobre: [
      'Esta ferramenta tira o texto de um documento DOCX, ODT, RTF, PDF, HTML, TXT ou Markdown e mostra as contagens: palavras, caracteres com e sem espaços, frases, parágrafos, linhas, tempo de leitura e de fala, além das palavras mais usadas. Serve para conferir o limite de uma redação, de um artigo ou de um TCC.',
      'Se o texto não está num arquivo, escolha “Colar texto” e as contagens aparecem enquanto você digita. O documento é lido no seu aparelho, sem envio, e o texto extraído pode ser baixado em TXT.',
    ],
    passos: [
      'Deixe “Documento” marcado e escolha o arquivo, ou clique em “Colar texto” para usar um texto copiado.',
      'Com o arquivo escolhido, clique em “Ler documento”.',
      'Confira as contagens e as palavras mais usadas.',
      'Se precisar do texto separado, baixe o .txt em “Baixar”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT', 'RTF', 'PDF', 'HTML', 'TXT', 'MD'], saida: ['TXT'] },
    perguntas: [
      {
        p: 'Como o tempo de leitura é calculado?',
        r: 'Pela média de 200 palavras por minuto, arredondada. O tempo de fala usa 130 palavras por minuto, um ritmo comum em apresentações.',
      },
      {
        p: 'A contagem de caracteres inclui os espaços?',
        r: 'São dois números: “Caracteres” conta tudo, com espaços, e “Sem espaços” desconta espaços, tabulações e quebras de linha.',
      },
      {
        p: 'Por que o PDF aparece sem texto?',
        r: 'Quando o PDF é digitalizado, as páginas são imagens e não há texto para extrair. Passe o arquivo antes pelo OCR em PDF, que reconhece o texto, e depois conte as palavras.',
      },
      {
        p: 'Funciona com arquivos .doc antigos?',
        r: 'Não diretamente. Converta o .doc para DOCX no Conversor de arquivos, ou abra no Editor de documentos, e depois conte as palavras.',
      },
    ],
    relacionadas: ['pdf/ocr', 'documentos/editor', 'utilitarios/texto', 'documentos/visualizar', 'converter'],
  },

  'documentos/metadados': {
    palavraChave: 'remover metadados de docx',
    intencoes: ['tirar o nome do autor de um documento word', 'ver quem criou um arquivo docx', 'apagar propriedades de um odt', 'limpar metadados antes de enviar um documento'],
    sobre: [
      'Todo DOCX e ODT guarda informações além do texto: quem criou e quem editou por último, empresa, datas, número de revisões, tempo de edição e o programa usado. Esta ferramenta mostra esses dados e avisa quando o arquivo identifica pessoas, o que vale conferir antes de mandar um currículo, uma proposta ou um trabalho anônimo.',
      '“Remover metadados” gera uma cópia sem essas propriedades, inclusive as personalizadas, com o texto e a formatação intactos. A leitura e a limpeza acontecem no seu aparelho: o documento não é enviado.',
    ],
    passos: [
      'Clique em “Escolher arquivo” e selecione um DOCX ou ODT.',
      'Confira a lista: autor, “Modificado por”, empresa, datas e tempo de edição.',
      'Clique em “Remover metadados” e baixe a cópia, que termina em “-sem-metadados”.',
    ],
    formatos: { entrada: ['DOCX', 'ODT'], saida: ['DOCX', 'ODT'] },
    perguntas: [
      {
        p: 'O conteúdo do documento muda?',
        r: 'Não. Só as propriedades do arquivo são apagadas: texto, imagens, tabelas e formatação continuam iguais.',
      },
      {
        p: 'Comentários e alterações controladas também saem?',
        r: 'Não. A ferramenta limpa as propriedades do arquivo, e os comentários e as alterações controladas guardam o nome de quem os fez dentro do próprio texto. Apague os comentários e aceite ou rejeite as alterações no Word ou no LibreOffice antes de limpar.',
      },
      {
        p: 'Funciona com PDF e fotos?',
        r: 'Esta página é para DOCX e ODT. Para PDF, use Metadados do PDF; para fotos, a ferramenta de metadados da imagem, que também tira a localização do GPS.',
      },
      {
        p: 'E arquivos .doc do Word antigo?',
        r: 'O .doc guarda os dados num formato que esta ferramenta não lê. Converta para DOCX no Conversor de arquivos e depois remova os metadados.',
      },
    ],
    relacionadas: ['pdf/metadados', 'imagem/metadados', 'documentos/editor', 'converter', 'utilitarios/identificar'],
  },

  'documentos/markdown': {
    palavraChave: 'converter markdown para html',
    intencoes: ['md para html', 'markdown para pdf', 'visualizar arquivo readme.md', 'editor de markdown com prévia'],
    sobre: [
      'Escreva Markdown à esquerda e veja o resultado à direita, atualizado enquanto você digita. A conversão segue o padrão do GitHub (GFM), com tabelas, listas, links e blocos de código. Você pode abrir um arquivo .md, como um README, e baixar o HTML só com o conteúdo ou como página completa, já com um estilo de leitura.',
      'Para PDF, “Salvar como PDF” usa a impressão do próprio navegador e transforma a prévia num documento pronto para enviar. Tudo roda na página: o texto fica salvo no seu navegador e não é enviado.',
    ],
    passos: [
      'Digite no campo Markdown ou clique em “Abrir arquivo .md”.',
      'Confira o resultado em “Prévia” ou o código em “HTML”.',
      'Marque “Página completa (com estilo)” se quiser um HTML que abre sozinho no navegador.',
      'Clique em “Baixar HTML”, ou em “Salvar como PDF” e escolha “Salvar como PDF” como destino da impressão.',
    ],
    formatos: { entrada: ['MD', 'MARKDOWN', 'TXT'], saida: ['HTML', 'PDF'] },
    perguntas: [
      {
        p: 'Qual a diferença entre a página completa e só o HTML?',
        r: 'A página completa é um arquivo .html com cabeçalho e estilo de leitura, que abre sozinho no navegador. Sem a opção, sai só o HTML do conteúdo, para colar num site ou sistema que já tem o próprio visual.',
      },
      {
        p: 'Como salvo em PDF?',
        r: 'Clique em “Salvar como PDF”: abre a janela de impressão do navegador com a prévia. Em destino, escolha “Salvar como PDF”. O botão só funciona com a aba “Prévia” aberta.',
      },
      {
        p: 'Scripts colados no Markdown são executados?',
        r: 'Não na prévia: ela roda isolada, sem permissão para scripts. O HTML baixado, porém, leva tudo o que estiver no texto, então revise antes de publicar.',
      },
      {
        p: 'Dá para converter Markdown para Word?',
        r: 'Sim, no Conversor de arquivos: solte o .md e escolha DOCX, ODT ou PDF. A conversão é feita no seu aparelho, com o LibreOffice que roda no navegador.',
      },
    ],
    relacionadas: ['converter', 'documentos/editor', 'utilitarios/texto', 'documentos/texto', 'pdf/unir'],
  },
}
