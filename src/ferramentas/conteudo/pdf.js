/**
 * Texto das páginas de PDF (abaixo da ferramenta). Formato e regras em
 * README.md desta pasta.
 */
export default {
  'pdf/editor': {
    palavraChave: 'editor de pdf',
    intencoes: ['editar texto de pdf online', 'alterar um pdf sem instalar programa', 'corrigir um erro num pdf', 'trocar uma imagem do pdf', 'escrever em cima de um pdf'],
    sobre: [
      'O Editor de PDF mostra o documento como um leitor de PDF e deixa você mexer nele: corrigir o texto que já está no arquivo, mover, trocar e recortar imagens, escrever textos novos, desenhar formas, destacar trechos, deixar comentários e pôr carimbos ou a sua assinatura. Ao editar um texto do PDF, o antigo sai do arquivo e o novo entra no mesmo lugar, sem tarja branca por cima.',
      'Na mesma tela você organiza as páginas, junta outros PDFs, numera, coloca marca d’água, preenche formulários e faz OCR de páginas digitalizadas. Tudo roda no navegador: o arquivo não sai do seu aparelho, e o projeto fica guardado neste navegador até você baixar o PDF pronto.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra um ou mais arquivos (até 300 MB cada).',
      'Escolha a ferramenta na barra da esquerda: Texto, Imagens, Formas, Anotar, Carimbos, Assinar, Páginas, Campos, OCR ou Dados.',
      'Clique no que quer mudar na página e ajuste no painel da direita. Ctrl+Z desfaz.',
      'Clique em “Baixar”, escolha as páginas, se quer reduzir o tamanho ou pôr senha, e baixe o PDF.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Dá para editar o texto que já está no PDF?', r: 'Sim, na ferramenta Texto: o texto antigo sai do arquivo e o novo entra no mesmo lugar, com uma fonte de medidas iguais (ou a mais parecida, quando a original não pode ser reaproveitada; o painel avisa). Texto inclinado, dentro de grupos ou com fontes sem medidas aparece travado, com o motivo.' },
      { p: 'É uma assinatura digital com certificado?', r: 'Não. No editor, é a imagem da sua assinatura no documento, como assinar no papel. Para assinar com o seu certificado digital A1 (ICP-Brasil, .pfx), use a ferramenta Assinatura digital.' },
      { p: 'Se eu fechar a página, perco o que fiz?', r: 'Não. O projeto (os PDFs e tudo o que você fez) fica salvo só neste navegador e volta quando você abrir o editor de novo.' },
      { p: 'O editor abre PDF com senha?', r: 'Só depois de tirar a senha. Use “Remover senha” na ferramenta Senha do PDF, com a senha que você tem, e abra o arquivo desbloqueado no editor. Na hora de baixar, dá para pôr uma senha nova.' },
      { p: 'Consigo transformar o PDF em Word?', r: 'O editor salva sempre em PDF. Para levar o conteúdo para Word (DOCX), ODT, PowerPoint, Excel ou imagens, use o Conversor.' },
    ],
    relacionadas: ['pdf/comprimir', 'pdf/assinatura-digital', 'converter', 'pdf/senha', 'documentos/editor'],
  },

  'pdf/unir': {
    palavraChave: 'unir pdfs',
    intencoes: ['juntar pdf', 'mesclar arquivos pdf', 'juntar vários pdfs em um só', 'combinar pdf em um arquivo'],
    sobre: [
      'Esta página abre o Editor de PDF já na organização das páginas, para você juntar vários PDFs num arquivo só. As páginas de todos os arquivos aparecem em miniaturas, uma coluna só, e você arrasta para pôr na ordem certa. Antes de baixar, dá para girar páginas deitadas, tirar as que sobram e inserir páginas em branco.',
      'Os PDFs são lidos e juntados no navegador: nenhum arquivo sai do seu aparelho. Se precisar, as outras ferramentas do editor (texto, numeração, marca d’água, assinatura) continuam à mão no mesmo projeto.',
    ],
    passos: [
      'Clique em “Escolher PDF” e selecione todos os arquivos de uma vez.',
      'Para trazer mais um depois, use “Páginas de outro PDF no fim”, no painel Páginas.',
      'Arraste as miniaturas para acertar a ordem; gire ou exclua o que precisar.',
      'Clique em “Baixar”, deixe “Um PDF” em “Como salvar” e baixe o arquivo unido.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Os arquivos entram na ordem em que escolhi?', r: 'Eles entram um depois do outro, mas a ordem final é a das miniaturas. Arraste as páginas para onde quiser; Ctrl+clique seleciona várias para mover ou excluir juntas.' },
      { p: 'Dá para juntar só algumas páginas de cada PDF?', r: 'Sim. Abra todos, exclua as páginas que não quer e baixe. Outra forma: em “Baixar”, escolha “Digitar” e informe as páginas, como 1-3, 7, 10-.' },
      { p: 'Os campos de formulário continuam funcionando?', r: 'Sim. Os campos dos PDFs juntados vão para o arquivo final e continuam preenchíveis.' },
      { p: 'E se um dos PDFs tiver assinatura digital?', r: 'A assinatura com certificado vale para o arquivo exato que foi assinado. Ao juntar, nasce um arquivo novo e ela deixa de valer. Junte primeiro e assine o resultado com a ferramenta Assinatura digital.' },
    ],
    relacionadas: ['pdf/organizar', 'pdf/dividir', 'pdf/numerar', 'pdf/comprimir', 'compactados/compactar'],
  },

  'pdf/dividir': {
    palavraChave: 'dividir pdf',
    intencoes: ['separar páginas do pdf', 'extrair páginas de um pdf', 'um pdf por página', 'quebrar pdf grande em partes'],
    sobre: [
      'Esta página abre o Editor de PDF com a opção de separar já escolhida na janela de baixar. Você pode gerar um PDF por página, partes com o mesmo número de páginas (a cada 2, 5, 10…) ou um arquivo só com as páginas que escolher, marcando nas miniaturas ou digitando os números.',
      'A separação acontece no navegador, sem enviar o PDF para lugar nenhum. Cada parte sai como um arquivo e dá para baixar um por um ou todos num ZIP. Se quiser, antes de separar você ainda gira, exclui ou edita páginas no mesmo editor.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra o arquivo.',
      'Clique em “Baixar” e, em “Como salvar”, escolha “Um PDF por página” ou “A cada N páginas”.',
      'Em “Quais páginas”, deixe “Todas” ou use “Selecionadas” e “Digitar” para separar só uma parte.',
      'Clique em “Baixar” e salve os arquivos, um a um ou num ZIP.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF', 'ZIP'] },
    perguntas: [
      { p: 'Como tiro só algumas páginas para um arquivo novo?', r: 'Marque as páginas nas miniaturas (Ctrl+clique) e use “Extrair” no painel Páginas, ou, em “Baixar”, escolha “Digitar” e informe algo como 1-3, 5, 8-. Com “Um PDF” em “Como salvar”, elas saem juntas num arquivo só.' },
      { p: 'O que quer dizer “8-” no campo de páginas?', r: 'Da página 8 até o fim. As páginas saem na ordem em que você digitar, então “5, 1-4” coloca a página 5 na frente.' },
      { p: 'Como ficam os nomes dos arquivos separados?', r: 'Com “Um PDF por página”, cada arquivo leva o nome do documento e o número da página. Com “A cada N páginas”, o final é “parte-1”, “parte-2” e assim por diante.' },
      { p: 'O PDF original muda?', r: 'Não. O arquivo que você abriu fica como estava; as partes são arquivos novos.' },
    ],
    relacionadas: ['pdf/unir', 'pdf/organizar', 'pdf/extrair-imagens', 'pdf/comprimir', 'compactados/extrair'],
  },

  'pdf/organizar': {
    palavraChave: 'organizar páginas do pdf',
    intencoes: ['mudar a ordem das páginas do pdf', 'girar página de pdf', 'excluir página de pdf', 'inserir página em branco no pdf', 'trocar uma página do pdf'],
    sobre: [
      'Esta página abre o Editor de PDF no painel Páginas, para arrumar o documento: arrastar as miniaturas para mudar a ordem, girar páginas que vieram deitadas ou de cabeça para baixo, duplicar, excluir e trocar páginas por outras de outro PDF. Também dá para inserir páginas em branco ou as páginas de outro arquivo no meio do documento.',
      'Tudo acontece no navegador e o arquivo não sai do seu aparelho. Cada mudança pode ser desfeita com Ctrl+Z, e as outras ferramentas do editor ficam à mão para corrigir texto, numerar ou assinar antes de baixar.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra o arquivo.',
      'Arraste as miniaturas para reordenar; Ctrl+clique seleciona várias páginas.',
      'Com as páginas selecionadas, use “90° esquerda”, “90° direita”, “Duplicar”, “Substituir” ou “Excluir”; em “Inserir”, adicione “Página em branco” ou páginas de outro PDF.',
      'Clique em “Baixar” para salvar o PDF organizado.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Girar a página deixa o conteúdo torto ou cortado?', r: 'Não. A página inteira gira de 90 em 90 graus, com o texto e as imagens junto, e sai assim no arquivo.' },
      { p: 'Como coloco páginas de outro PDF no meio do documento?', r: 'Selecione a página que vem antes e clique em “Páginas de outro PDF depois da seleção”. Sem nada selecionado, as páginas novas entram no fim.' },
      { p: 'Para que serve o botão “Substituir”?', r: 'Ele troca as páginas selecionadas pelas de outro PDF, no mesmo lugar. É útil para pôr uma página corrigida ou assinada no lugar da antiga.' },
      { p: 'Excluí a página errada. Tem volta?', r: 'Tem. Ctrl+Z desfaz a última ação, e o PDF original não muda até você baixar um arquivo novo.' },
    ],
    relacionadas: ['pdf/unir', 'pdf/dividir', 'pdf/numerar', 'pdf/editor', 'pdf/comprimir'],
  },

  'pdf/assinar': {
    palavraChave: 'assinar pdf',
    intencoes: ['assinar documento pdf online', 'colocar assinatura em pdf', 'assinar contrato pelo celular', 'pôr rubrica no pdf', 'inserir imagem da assinatura no pdf'],
    sobre: [
      'Esta página abre o Editor de PDF na ferramenta Assinar. Você cria a sua assinatura desenhando com o mouse ou o dedo, digitando o nome em letra cursiva ou enviando uma foto da assinatura feita no papel, com o fundo branco removido. Depois é só clicar onde ela deve ficar, ajustar o tamanho e repetir em outras páginas, como numa rubrica.',
      'É uma assinatura visual, como assinar no papel: a imagem vai para o documento. A assinatura e o PDF ficam só no seu navegador. Para assinar com certificado digital A1, use a ferramenta Assinatura digital.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra o documento.',
      'Clique em “Criar assinatura” e escolha “Desenhar”, “Digitar” ou “Imagem”; depois, “Usar assinatura”.',
      'Clique na página onde a assinatura deve ficar e ajuste a posição e o tamanho.',
      'Clique em “Baixar” para salvar o PDF assinado.',
    ],
    formatos: { entrada: ['PDF', 'PNG, JPG ou WEBP (imagem da assinatura)'], saida: ['PDF'] },
    perguntas: [
      { p: 'Essa assinatura tem validade jurídica?', r: 'É a imagem da sua assinatura no documento, como assinar no papel e digitalizar, sem certificado: vale se quem recebe aceita esse tipo de assinatura. Quando for exigida assinatura com certificado digital, use a ferramenta Assinatura digital, com um certificado A1.' },
      { p: 'Posso usar uma foto da assinatura feita no papel?', r: 'Sim. Em “Imagem”, envie a foto e deixe marcado “Remover o fundo branco”: o papel fica transparente e só o traço vai para o documento.' },
      { p: 'Preciso criar a assinatura toda vez?', r: 'Não. Ela fica salva só neste navegador e aparece no painel na próxima vez. Para mudar, use “Trocar a assinatura”.' },
      { p: 'Dá para escolher a cor da tinta?', r: 'Sim. Ao desenhar ou digitar, há três cores: azul-escuro, preto e azul.' },
    ],
    relacionadas: ['pdf/assinatura-digital', 'pdf/preencher', 'pdf/editor', 'imagem/remover-fundo', 'pdf/senha'],
  },

  'pdf/numerar': {
    palavraChave: 'numerar páginas do pdf',
    intencoes: ['colocar número de página no pdf', 'paginar pdf', 'adicionar rodapé em pdf', 'página 1 de 10 no pdf', 'cabeçalho em todas as páginas do pdf'],
    sobre: [
      'Esta página abre o Editor de PDF em Cabeçalho e rodapé. Com um clique você numera as páginas no pé, no formato “1 / 10” ou “Página 1 de 10”, e pode escrever o que quiser em seis posições: topo e pé, à esquerda, no centro ou à direita. Códigos como {n}, {total}, {data} e {titulo} viram o número, o total, a data de hoje e o título do documento.',
      'Fonte, tamanho, cor e distância da borda são ajustáveis, e a prévia mostra o resultado na página. Tudo é feito no navegador, sem enviar o arquivo.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra o arquivo.',
      'Marque “Cabeçalho e rodapé em todas as páginas” e clique em “Numerar no pé” ou em “Página 1 de N”.',
      'Se quiser, escreva nas outras posições e ajuste “Começar em”, tamanho, distância da borda, fonte e cor.',
      'Clique em “Baixar” para salvar o PDF numerado.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Dá para começar a numeração em outro número?', r: 'Sim, em “Começar em”. Se o arquivo continua outro documento, comece em 21, por exemplo. O {total} acompanha a mudança.' },
      { p: 'Posso pôr texto junto com o número?', r: 'Pode. Cada posição aceita texto livre com os códigos, como “Contrato de locação · {n}/{total}” no pé ou “{titulo}” no topo.' },
      { p: 'Se eu baixar só algumas páginas, a numeração muda?', r: 'Sim. A contagem é feita sobre as páginas que você baixa: se baixar 5 páginas, elas saem numeradas de 1 a 5 (ou a partir do número em “Começar em”).' },
      { p: 'O número pode ficar em cima do texto da página?', r: 'Pode, se a página tiver conteúdo perto da margem. A prévia mostra onde ele cai; ajuste a “Distância da borda” ou o tamanho até ficar num espaço livre.' },
    ],
    relacionadas: ['pdf/marca-dagua', 'pdf/organizar', 'pdf/unir', 'pdf/metadados', 'pdf/editor'],
  },

  'pdf/marca-dagua': {
    palavraChave: 'marca d’água em pdf',
    intencoes: ['colocar marca d’água no pdf', 'escrever confidencial em todas as páginas', 'watermark em pdf', 'marcar pdf como cópia'],
    sobre: [
      'Esta página abre o Editor de PDF no tópico Marca d’água. Você escreve um texto, como “CONFIDENCIAL”, “CÓPIA” ou o nome da empresa, e ele aparece no centro de todas as páginas, com a transparência, o tamanho, a inclinação, a fonte e a cor que escolher. A prévia mostra como fica antes de baixar.',
      'A marca d’água é escrita no navegador, sem enviar o documento. No mesmo editor você pode numerar as páginas, pôr carimbos em páginas específicas ou proteger o arquivo com senha na hora de baixar.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra o arquivo.',
      'Marque “Escrever em todas as páginas” e digite o texto.',
      'Ajuste “Transparência”, “Tamanho”, “Inclinação”, fonte e cor olhando a prévia.',
      'Clique em “Baixar” para salvar o PDF com a marca d’água.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Dá para usar o logotipo como marca d’água?', r: 'A marca d’água automática é de texto. Para um logotipo, use a ferramenta Imagens, ponha a imagem na página e baixe a opacidade; isso é feito página por página.' },
      { p: 'A marca d’água atrapalha a leitura do texto?', r: 'Depende da transparência. Entre 10% e 20% ela fica visível sem cobrir o conteúdo; acima disso, o texto por baixo fica mais difícil de ler.' },
      { p: 'Alguém consegue remover a marca d’água depois?', r: 'Ela vai para o conteúdo da página, mas quem tem um editor de PDF ainda consegue apagá-la. Serve para identificar e desestimular cópias, não para impedir.' },
      { p: 'Posso pôr a marca só em algumas páginas?', r: 'A marca d’água vale para todas as páginas que você baixar. Para marcar páginas avulsas, use Carimbos, que tem “CONFIDENCIAL” e outros prontos.' },
    ],
    relacionadas: ['pdf/numerar', 'pdf/senha', 'pdf/assinar', 'imagem/texto', 'pdf/editor'],
  },

  'pdf/preencher': {
    palavraChave: 'preencher formulário pdf',
    intencoes: ['preencher pdf online', 'preencher ficha de inscrição em pdf', 'digitar nos campos do pdf', 'preencher requerimento pdf'],
    sobre: [
      'Esta página abre o Editor de PDF na ferramenta Campos. Os campos do formulário aparecem em azul na página: você clica e preenche textos, escolhe opções em listas, marca caixas e seleciona alternativas. Ao baixar, os valores ficam gravados nos campos, e o leitor de PDF de quem abrir mostra o que você digitou.',
      'O formulário é preenchido no navegador, então os seus dados não saem do aparelho. Se o PDF não tiver campos, ou se ainda faltar assinar, as ferramentas Texto e Assinar estão no mesmo editor.',
    ],
    passos: [
      'Clique em “Escolher PDF” e abra o formulário.',
      'Clique nos campos em azul e preencha.',
      'Para recomeçar, use “Voltar aos valores originais”.',
      'Clique em “Baixar” para salvar o PDF preenchido.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'O painel diz que o PDF não tem campos. E agora?', r: 'Alguns formulários são só desenhos de linhas e caixas, sem campos de verdade, como os digitalizados. Use a ferramenta Texto: clique num espaço vazio da página e escreva por cima.' },
      { p: 'Que tipos de campo dá para preencher?', r: 'Caixas de texto, listas de opções, caixas de marcar e botões de opção (alternativas). Botões de ação e campos ocultos ficam de fora.' },
      { p: 'Os campos continuam editáveis depois de baixar?', r: 'Sim. Os valores ficam gravados nos próprios campos, então quem receber ainda pode ver e mudar o que está preenchido num leitor de PDF.' },
      { p: 'Como assino o formulário?', r: 'Depois de preencher, abra a ferramenta Assinar no mesmo editor, crie a sua assinatura e clique onde ela deve ficar.' },
    ],
    relacionadas: ['pdf/assinar', 'pdf/assinatura-digital', 'pdf/editor', 'pdf/ocr', 'pdf/unir'],
  },

  'pdf/comprimir': {
    palavraChave: 'comprimir pdf',
    intencoes: ['diminuir o tamanho de um pdf', 'reduzir pdf para enviar por e-mail', 'pdf muito pesado', 'compactar pdf sem perder qualidade'],
    sobre: [
      'Esta ferramenta deixa o PDF menor recomprimindo as fotos em JPEG, que costumam ser a maior parte do peso, e otimizando a estrutura do arquivo. Texto, desenhos e fontes não mudam, e o texto continua selecionável. Você escolhe entre quatro níveis prontos ou o modo “Sob medida”, em que define a resolução e a qualidade das fotos e o que mais sai do arquivo.',
      'A compressão roda no seu navegador, com arquivos de até 300 MB: o PDF não é enviado para nenhum servidor. Se o resultado não ficar menor, a ferramenta avisa e mantém o original.',
    ],
    passos: [
      'Escolha o PDF.',
      'Em “Compressão”, escolha “Sem perdas”, “Leve”, “Recomendada”, “Forte” ou “Sob medida”.',
      'No “Sob medida”, ajuste “Resolução máxima”, “Qualidade” e o que remover (anexos, metadados, miniaturas…).',
      'Clique em “Comprimir PDF” e baixe o arquivo menor.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Qual nível devo escolher?', r: '“Recomendada” serve para e-mail e mensagens. “Leve” quase não muda as fotos, “Forte” deixa o arquivo bem menor, mas as fotos podem perder nitidez ao ampliar, e “Sem perdas” só reorganiza a estrutura, sem mexer na aparência.' },
      { p: 'Por que o meu PDF quase não diminuiu?', r: 'Só as fotos em JPEG (coloridas ou em tons de cinza) são recomprimidas. PDFs só de texto já costumam ser leves, e imagens em CMYK ou em outros formatos ficam como estão.' },
      { p: 'Que resolução usar no “Sob medida”?', r: 'A resolução vale para o tamanho em que cada foto aparece na página. 150 DPI fica bom na tela e na impressão comum; 300 DPI é qualidade de gráfica. Qualidade abaixo de 60% pode mostrar borrões quadriculados.' },
      { p: 'Comprimir tira a senha ou a assinatura do PDF?', r: 'PDFs com senha precisam ser desbloqueados antes. Uma assinatura digital deixa de valer em qualquer arquivo regravado, então comprima primeiro e assine depois.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/dividir', 'pdf/senha', 'imagem/comprimir', 'compactados/compactar'],
  },

  'pdf/ocr': {
    palavraChave: 'pdf digitalizado',
    intencoes: ['ocr em pdf', 'transformar pdf escaneado em texto', 'deixar pdf pesquisável', 'copiar texto de pdf digitalizado', 'extrair texto de foto de documento'],
    sobre: [
      'Quando o PDF é uma digitalização, cada página é uma imagem e não dá para buscar nem copiar o texto. O OCR reconhece as letras e gera um PDF pesquisável, com o texto invisível por trás de cada página, sem mudar a aparência. Também pode entregar só um arquivo .txt. Aceita PDFs de até 200 páginas e fotos de documentos.',
      'O reconhecimento roda no seu aparelho: o arquivo não é enviado. Na primeira vez, o navegador baixa o modelo do idioma escolhido e o guarda para as próximas. Cada página leva de alguns segundos a meio minuto.',
    ],
    passos: [
      'Escolha o PDF digitalizado ou a foto do documento (JPG, PNG ou WEBP).',
      'Em “Idioma do documento”, escolha o idioma do texto.',
      'Em “Resultado”, escolha “PDF pesquisável”, “Só o texto” ou “Os dois”.',
      'Clique em “Reconhecer texto” e baixe o resultado.',
    ],
    formatos: { entrada: ['PDF', 'JPG', 'PNG', 'WEBP'], saida: ['PDF', 'TXT'] },
    perguntas: [
      { p: 'Quais idiomas o OCR reconhece?', r: 'Português, inglês, espanhol, francês, alemão e italiano, além de “Português + Inglês” para documentos que misturam os dois.' },
      { p: 'O texto reconhecido sai sem erros?', r: 'Depende da imagem. Digitalizações nítidas e retas dão bons resultados; fotos tortas, borradas ou com pouca luz geram mais erros. O OCR é feito para texto impresso, e letra à mão costuma sair com muitos erros.' },
      { p: 'O PDF pesquisável fica diferente do original?', r: 'Não na aparência. O texto reconhecido fica invisível por trás de cada página: dá para buscar, selecionar e copiar, mas a página continua com a mesma imagem.' },
      { p: 'Meu PDF tem mais de 200 páginas. O que faço?', r: 'Divida o arquivo em partes com a ferramenta Dividir PDF, faça o OCR de cada uma e depois junte com Unir PDFs.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/comprimir', 'pdf/dividir', 'pdf/comparar', 'utilitarios/texto'],
  },

  'pdf/senha': {
    palavraChave: 'senha de pdf',
    intencoes: ['proteger pdf com senha', 'tirar senha de pdf', 'desbloquear pdf', 'criptografar pdf', 'impedir cópia e impressão de pdf'],
    sobre: [
      'Esta ferramenta tem dois modos. Em “Colocar senha”, o PDF passa a pedir uma senha para abrir, com criptografia AES-256, e você decide se quem abrir pode imprimir, copiar o texto e as imagens ou modificar o documento. Em “Remover senha”, você informa a senha que já tem e baixa uma cópia que abre sem ela.',
      'Tudo acontece no navegador: o PDF e a senha não saem do seu aparelho. A ferramenta não descobre senhas: sem a senha correta, não há como desbloquear.',
    ],
    passos: [
      'Escolha o modo: “Colocar senha” ou “Remover senha”.',
      'Escolha o PDF.',
      'Para proteger, preencha “Senha para abrir”, “Repita a senha” e as permissões; para remover, digite a senha do PDF.',
      'Clique em “Proteger PDF” ou “Desbloquear” e baixe o arquivo.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'Esqueci a senha do PDF. Vocês conseguem abrir?', r: 'Não. A ferramenta só tira a senha de quem a tem. Sem a senha correta, o arquivo continua protegido.' },
      { p: 'O PDF abre sem senha, mas não deixa imprimir nem copiar. Dá para liberar?', r: 'Só com a senha do dono do arquivo (a de permissões), que é diferente da senha de abrir. Sem ela, as restrições continuam.' },
      { p: 'As permissões impedem mesmo a cópia?', r: 'Os leitores de PDF respeitam as permissões, mas elas não são uma proteção absoluta. A proteção forte é a senha para abrir: sem ela, o conteúdo não é lido.' },
      { p: 'Como troco a senha de um PDF?', r: 'Primeiro use “Remover senha” com a senha atual. Depois, abra o arquivo desbloqueado em “Colocar senha” e escolha a nova, com pelo menos 4 caracteres.' },
    ],
    relacionadas: ['pdf/assinatura-digital', 'pdf/metadados', 'pdf/editor', 'compactados/compactar', 'utilitarios/hash'],
  },

  'pdf/comparar': {
    palavraChave: 'comparar dois pdfs',
    intencoes: ['diferença entre dois pdfs', 'ver o que mudou num contrato em pdf', 'comparar versões de pdf', 'achar alterações num documento revisado'],
    sobre: [
      'Para conferir uma nova versão de um contrato, edital ou relatório, escolha o PDF original e a nova versão. A comparação mostra, página a página, as palavras que entraram (em verde) e as que saíram (em vermelho), quantas páginas mudaram e quantas palavras foram adicionadas ou removidas. No modo Visual, os pontos da página que mudaram aparecem em vermelho sobre a nova versão.',
      'Os dois arquivos são lidos no seu navegador e não são enviados. Nada é alterado nos PDFs: a ferramenta só mostra as diferenças.',
    ],
    passos: [
      'Em “PDF A (original)”, escolha a versão antiga.',
      'Em “PDF B (nova versão)”, escolha a versão nova e clique em “Comparar”.',
      'Use os números das páginas para navegar; as que têm diferenças ficam destacadas.',
      'Alterne entre “Texto” e “Visual” para ver as mudanças de cada jeito.',
    ],
    formatos: { entrada: ['PDF'], saida: null },
    perguntas: [
      { p: 'Qual a diferença entre os modos Texto e Visual?', r: 'Texto compara as palavras de cada página e mostra o que entrou e saiu. Visual compara a imagem das páginas e marca em vermelho qualquer mudança, como uma figura trocada, uma assinatura ou um ajuste de layout.' },
      { p: 'Funciona com PDF digitalizado?', r: 'O modo Visual funciona. O modo Texto precisa de texto selecionável; para documentos digitalizados, passe os dois pelo OCR antes de comparar.' },
      { p: 'Se uma página foi inserida no meio, o que acontece?', r: 'A comparação é feita página com página do mesmo número. Com uma página a mais no meio, as seguintes aparecem como diferentes, mesmo que o texto só tenha mudado de lugar.' },
      { p: 'Dá para baixar o resultado?', r: 'Não há arquivo de saída: as diferenças aparecem na tela, para você conferir página por página.' },
    ],
    relacionadas: ['pdf/ocr', 'utilitarios/comparar', 'pdf/editor', 'pdf/metadados', 'utilitarios/hash'],
  },

  'pdf/assinatura-digital': {
    palavraChave: 'certificado digital a1',
    intencoes: ['assinar pdf com certificado digital', 'assinar com e-cpf', 'assinar pdf com e-cnpj', 'assinatura digital icp-brasil', 'assinar pdf com arquivo pfx'],
    sobre: [
      'Esta ferramenta assina PDFs com o seu certificado digital A1 (e-CPF ou e-CNPJ, em arquivo .pfx ou .p12), no padrão PAdES, que o Adobe Acrobat Reader e outros leitores verificam. A assinatura pode ter um selo visível, com o seu nome e a data, num canto da primeira ou da última página, ou ser invisível. Dá para informar motivo e local e assinar vários PDFs de uma vez.',
      'O certificado e a senha são lidos só no seu navegador, ficam na memória desta página e somem quando você sai dela. A data da assinatura é a do relógio do seu aparelho, sem carimbo de tempo de uma autoridade.',
    ],
    passos: [
      'Clique em “Escolher o certificado (.pfx ou .p12)”, digite a “Senha do certificado” e clique em “Abrir certificado”.',
      'Confira o nome, o CPF ou CNPJ e a validade que aparecem.',
      'Escolha o selo (“Visível” ou “Invisível”), a página, o canto e, se quiser, motivo e local.',
      'Escolha os PDFs, clique em “Assinar PDF” e baixe os arquivos assinados.',
    ],
    formatos: { entrada: ['PDF', 'PFX ou P12 (certificado A1)'], saida: ['PDF'] },
    perguntas: [
      { p: 'O meu certificado é enviado para algum lugar?', r: 'Não. O .pfx e a senha são lidos só no seu navegador, ficam na memória desta página e somem quando você sai dela. Nada é guardado.' },
      { p: 'Funciona com certificado A3 (token ou cartão)?', r: 'Não. O navegador não tem acesso ao token nem ao cartão. Só certificados A1, que são um arquivo .pfx ou .p12.' },
      { p: 'Quem recebe consegue conferir a assinatura?', r: 'Sim. A assinatura segue o padrão PAdES e aparece no painel de assinaturas do Adobe Acrobat Reader e de outros leitores, com o certificado de quem assinou.' },
      { p: 'Se o PDF já estiver assinado, a assinatura antiga quebra?', r: 'Não. A nova assinatura é acrescentada no fim do arquivo, sem mexer no que já estava assinado.' },
      { p: 'A assinatura tem validade jurídica?', r: 'Com certificado ICP-Brasil, ela se apoia na MP 2.200-2/2001. A data vem do relógio do aparelho, sem carimbo de tempo; se quem vai receber exige carimbo do tempo ou um assinador específico, confirme antes. Certificados de fora da ICP-Brasil assinam, mas só são confiáveis para quem confia no emissor.' },
    ],
    relacionadas: ['pdf/assinar', 'pdf/senha', 'pdf/unir', 'pdf/comprimir', 'utilitarios/hash'],
  },

  'pdf/extrair-imagens': {
    palavraChave: 'extrair imagens do pdf',
    intencoes: ['salvar fotos de um pdf', 'tirar imagens de um pdf', 'baixar as imagens de um pdf', 'pdf para png sem perder qualidade'],
    sobre: [
      'Esta ferramenta tira as fotos e figuras guardadas dentro do PDF no tamanho em que estão no arquivo, e não uma captura da página. Fotos em JPEG saem com os bytes originais, sem perder qualidade; as outras saem em PNG, sem perdas e com a transparência. Uma imagem repetida em várias páginas sai uma vez só, e ícones pequenos podem ficar de fora.',
      'A extração roda no navegador, sem enviar o PDF. Os arquivos levam o número da página de onde vieram e podem ser baixados um por um ou todos num ZIP.',
    ],
    passos: [
      'Escolha um ou mais PDFs.',
      'Deixe marcado “Ignorar imagens pequenas” para pular ícones e enfeites com menos de 48 px.',
      'Clique em “Extrair imagens”.',
      'Baixe as imagens uma a uma ou todas num ZIP.',
    ],
    formatos: { entrada: ['PDF'], saida: ['JPG', 'PNG', 'ZIP'] },
    perguntas: [
      { p: 'Por que um gráfico do PDF não apareceu entre as imagens?', r: 'Gráficos, tabelas e logotipos muitas vezes são desenhos vetoriais, não imagens guardadas. Para ter a página inteira como imagem, converta o PDF para PNG ou JPG no Conversor.' },
      { p: 'A imagem sai com a mesma qualidade do original?', r: 'Sai no tamanho em que está guardada no PDF. JPEG sai com os bytes originais; os outros formatos viram PNG, sem perdas. Se o PDF guardou uma versão reduzida da foto, é essa que sai.' },
      { p: 'Num PDF digitalizado, o que vem?', r: 'Em geral, uma imagem por página, porque cada página digitalizada é uma foto inteira do papel.' },
    ],
    relacionadas: ['converter', 'imagem/comprimir', 'imagem/editor', 'pdf/comprimir', 'imagem/metadados'],
  },

  'pdf/metadados': {
    palavraChave: 'metadados do pdf',
    intencoes: ['ver propriedades do pdf', 'mudar o autor do pdf', 'trocar o título do pdf', 'remover metadados de pdf', 'apagar informações ocultas do pdf'],
    sobre: [
      'Esta ferramenta mostra as informações de um PDF: número de páginas, tamanho do papel (A4, Carta, Ofício…), versão do PDF, datas de criação e modificação e se ele tem formulário ou metadados XMP. Também lista título, autor, assunto, palavras-chave e os programas que criaram o arquivo, que você pode editar ou apagar de uma vez.',
      'Tudo é lido e gravado no navegador, sem enviar o arquivo. Vale conferir antes de publicar ou enviar um documento: o campo de autor e o nome do programa costumam revelar mais do que parece.',
    ],
    passos: [
      'Escolha o PDF.',
      'Confira as informações em “Documento” e os campos de metadados ao lado.',
      'Edite título, autor e os outros campos e clique em “Salvar alterações”, ou clique em “Remover todos os metadados”.',
      'Baixe o PDF atualizado.',
    ],
    formatos: { entrada: ['PDF'], saida: ['PDF'] },
    perguntas: [
      { p: 'O que sai em “Remover todos os metadados”?', r: 'Título, autor, assunto, palavras-chave, programas, datas de criação e modificação, os metadados XMP e os dados privados que programas como o Illustrator guardam no arquivo. O conteúdo das páginas não muda.' },
      { p: 'Ao salvar as alterações, as datas continuam?', r: 'Não. O arquivo é regravado só com os campos que estão preenchidos no painel: título, autor, assunto, palavras-chave e os dois campos de programa. As datas de criação e modificação saem.' },
      { p: 'Remover os metadados apaga meu nome do documento?', r: 'Apaga dos campos de propriedades. Um nome escrito nas páginas, num cabeçalho ou numa assinatura continua lá; para mudar isso, use o Editor de PDF.' },
      { p: 'Mexer nos metadados invalida uma assinatura digital?', r: 'Sim. Qualquer mudança no arquivo faz a assinatura deixar de valer. Ajuste os metadados antes de assinar.' },
    ],
    relacionadas: ['pdf/editor', 'pdf/senha', 'imagem/metadados', 'documentos/metadados', 'audio/tags'],
  },
}
