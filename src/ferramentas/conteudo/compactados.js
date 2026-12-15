/** Conteúdo das páginas de arquivos compactados (ver README.md nesta pasta). */
export default {
  'compactados/compactar': {
    palavraChave: 'compactar arquivos',
    intencoes: ['criar arquivo zip online', 'zipar uma pasta', 'colocar senha em arquivo zip', 'compactar em 7z', 'juntar vários arquivos para enviar'],
    sobre: [
      'Junte arquivos soltos ou pastas inteiras num único ZIP, 7Z, TAR.GZ ou TAR, mantendo a estrutura de pastas. O ZIP abre em qualquer computador e celular; o 7Z comprime mais, mas pede o 7-Zip ou um programa parecido; o TAR.GZ é o comum em Linux e servidores. No ZIP e no 7Z você pode pôr senha, com criptografia AES-256.',
      'A compactação usa o 7-Zip compilado para WebAssembly e acontece no seu aparelho: nenhum arquivo é enviado. Cabem até 5.000 arquivos por vez, cada um com até 1 GB e 1,5 GB no total.',
    ],
    passos: [
      'Clique em “Escolher arquivos” ou “Escolher pasta”, ou arraste tudo para a página.',
      'Escolha o formato (ZIP, 7Z, TAR.GZ ou TAR) e o nível de compressão.',
      'Se quiser, digite uma senha e o nome do arquivo final.',
      'Clique em “Compactar” e baixe o resultado.',
    ],
    formatos: { entrada: ['Qualquer tipo de arquivo', 'pastas inteiras'], saida: ['ZIP', '7Z', 'TAR.GZ', 'TAR'] },
    perguntas: [
      {
        p: 'Posso criar RAR?',
        r: 'Não. RAR é proprietário: só o WinRAR cria. Use ZIP (abre em tudo) ou 7Z (compressão maior).',
      },
      {
        p: 'A senha esconde os nomes dos arquivos?',
        r: 'No 7Z, sim: sem a senha, nem a lista de arquivos aparece. No ZIP, o conteúdo fica cifrado, mas os nomes continuam visíveis. Alguns programas antigos, como o compactador do Windows, não abrem ZIP com AES; nesse caso, use o 7-Zip.',
      },
      {
        p: 'Por que o tamanho quase não diminuiu?',
        r: 'Fotos, vídeos, músicas e PDFs já vêm comprimidos, então compactar muda pouco o tamanho deles. Textos, planilhas e programas costumam diminuir bastante. Para reduzir mídia, use as ferramentas de comprimir vídeo, imagem ou PDF.',
      },
      {
        p: 'Qual nível de compressão escolher?',
        r: 'O nível vai de 0, que só guarda os arquivos, a 9, o máximo. O padrão, 5, equilibra tempo e tamanho; níveis mais altos demoram mais e ganham pouco em arquivos que já são comprimidos.',
      },
    ],
    relacionadas: ['compactados/extrair', 'imagem/comprimir', 'video/comprimir', 'pdf/comprimir', 'utilitarios/hash'],
  },

  'compactados/extrair': {
    palavraChave: 'extrair zip',
    intencoes: ['abrir arquivo rar sem winrar', 'descompactar arquivo online', 'abrir zip com senha', 'extrair 7z no celular', 'converter rar para zip'],
    sobre: [
      'Abra um ZIP, RAR, 7Z, TAR, GZ, BZ2, XZ, ISO ou outro compactado e veja a lista do que tem dentro antes de extrair: nomes, pastas e tamanhos. Você baixa um arquivo só, alguns marcados ou tudo de uma vez, sem instalar WinRAR nem 7-Zip. Arquivos protegidos também abrem, desde que você tenha a senha.',
      'A extração usa o 7-Zip em WebAssembly, no seu aparelho; o compactado não é enviado. Antes de extrair, o arquivo é conferido: compactados que se expandem a um tamanho absurdo (as “bombas de descompactação”) são bloqueados, e caminhos que tentariam sair da pasta de extração são corrigidos.',
    ],
    passos: [
      'Clique em “Escolher arquivo” ou arraste o compactado para a página.',
      'Se ele tiver senha, digite-a e clique em “Abrir”.',
      'Marque os arquivos que quer. Com muitos itens, use o campo “Filtrar” para achar pelo nome.',
      'Clique em “Baixar o selecionado” ou, com vários marcados, em “Baixar selecionados (.zip)”, que mostra quantos são.',
    ],
    formatos: { entrada: ['ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'TGZ', 'BZ2', 'XZ', 'ISO', 'CAB', 'JAR', 'APK', 'EPUB'], saida: ['Arquivos originais', 'ZIP (vários de uma vez)'] },
    perguntas: [
      {
        p: 'Por que vários arquivos são baixados num ZIP?',
        r: 'O navegador não consegue criar pastas no seu computador. Por isso, quando você extrai mais de um arquivo, eles vêm juntos num ZIP, que abre em qualquer sistema sem instalar nada. Um arquivo sozinho é baixado direto.',
      },
      {
        p: 'Dá para transformar RAR em ZIP?',
        r: 'Sim. Marque tudo e baixe: o resultado já é um ZIP com o conteúdo do RAR. O Conversor de arquivos também converte compactados para ZIP, 7Z, TAR e TAR.GZ.',
      },
      {
        p: 'Qual o tamanho máximo?',
        r: 'O compactado pode ter até 1 GB e, descompactado, até 2 GB, com no máximo 20.000 arquivos. Acima disso o navegador costuma ficar sem memória.',
      },
    ],
    relacionadas: ['compactados/compactar', 'converter', 'utilitarios/identificar', 'utilitarios/hash', 'documentos/visualizar'],
  },
}
