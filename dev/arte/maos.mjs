// Desenho das mãos da abertura, em vetor, na pose de dev/arte/maos.png.
// Coordenadas no espaço da arte (800×450): é só a referência de posição; o
// desenho é refeito aqui para cada dedo ter largura coerente, nascer da mão e
// não ter pixels faltando (a arte pequena separava os dedos por traços pretos).
//
// Cada mão é uma lista de partes, da camada de TRÁS para a da FRENTE:
//   contorno: pontos de uma curva fechada (Catmull-Rom passa por todos);
//   dedo: juntas [x, y, raio] de uma cápsula afinando até a ponta.
// O gerador desenha a silhueta de cada mão e, por dentro, só a borda de uma
// parte que passa NA FRENTE de outra (como no desenho a traço). Onde o dedo
// nasce da mão, `semLinha` ([x, y, raio]) apaga essa borda: ele sai liso dela.

export const ARQUIVO = { y: 207.96 } // altura do meio do arquivo na arte

export const MAOS = [
  // ─── Esquerda: costas da mão para cima, solta, apontando para a direita ───
  {
    lado: 0,
    partes: [
      // médio: cai na diagonal, nasce por trás do indicador
      { nome: 'medio', dedo: [[292, 160, 8.2], [299, 180, 8.2], [311, 203, 7.6], [322, 223, 6.9], [328, 233, 6.2]] },
      {
        nome: 'palma',
        contorno: [
          [94, 205], [125, 188], [152, 174], [180, 163], [210, 152], [238, 140], [258, 133], [278, 138],
          [302, 145], [325, 152], [340, 162], [352, 174], [362, 182], [367, 187], [363, 191], [350, 189],
          [333, 181], [314, 172], [295, 167], [280, 165], [272, 168], [271, 186], [262, 206], [232, 217],
          [212, 222], [195, 221], [182, 218], [170, 228], [150, 246], [124, 264], [94, 283],
        ],
      },
      // mindinho: sai da palma, aparece entre ela e o polegar, passa atrás dele e a ponta sai embaixo
      { nome: 'mindinho', dedo: [[263, 160, 6.2], [269, 185, 6.3], [278, 215, 6.3], [285, 238, 6]] },
      {
        nome: 'polegar',
        contorno: [
          [243, 175], [256, 183], [266, 190], [282, 197], [302, 203.5], [309.8, 213.5], [315.5, 223.5], [316.5, 230.5],
          [312, 236.5], [300, 235], [291, 230], [282, 224], [270, 220], [256, 218], [240, 218], [226, 219],
          [218, 207], [226, 188],
        ],
      },
    ],
    semLinha: [[228, 202, 17], [262, 158, 8], [290, 157, 9]],
  },
  // ─── Direita: aponta para a esquerda com o indicador; o polegar vem por baixo,
  //     apontando para baixo e para a esquerda; médio, anelar e mindinho caem dobrados ───
  {
    lado: 1,
    partes: [
      { nome: 'anelar', dedo: [[557, 236, 7.6], [551, 260, 7.5], [550, 279, 7.1], [552, 286, 6.8]] },
      { nome: 'mindinho', dedo: [[591, 234, 6.6], [581, 250, 6.5], [574, 264, 6.3], [575, 278, 6]] },
      {
        nome: 'palma',
        contorno: [
          [447, 214], [451, 207], [470, 202], [492, 197], [514, 191], [536, 187], [562, 181], [600, 170],
          [650, 160], [707, 151], [707, 213], [690, 207], [672, 200], [660, 198], [650, 202], [640, 213],
          [627, 226], [614, 233], [600, 236], [584, 242], [566, 244], [548, 249], [530, 241], [530, 222],
          [528, 210], [518, 209], [500, 211], [482, 215], [464, 220], [452, 221],
        ],
      },
      // médio: desce de baixo do indicador, dobrado, na frente da palma
      { nome: 'medio', dedo: [[549, 210, 8.3], [536, 224, 8.4], [522, 246, 8.3], [516, 268, 8], [515, 289, 7.4]] },
      // polegar: nasce largo na base da palma e afina até a ponta, que passa por cima do médio
      { nome: 'polegar', dedo: [[606, 221, 14.5], [581, 234, 12.6], [558, 244, 11.3], [540, 250.5, 10.3], [530, 254, 9.4]] },
    ],
    semLinha: [[604, 214, 18], [548, 206, 10]],
  },
]
