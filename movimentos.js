/* ----------------------------------------------------------------------
   PEÃO
   ------------------------------------------------------------------- */
function movimentosPeao(matriz, linha, coluna, cor) {
  const destinos = [];

  // O peão branco anda "para cima" do tabuleiro (linha diminui) e
  // começa na linha 6. O peão preto anda "para baixo" (linha
  // aumenta) e começa na linha 1. Em vez de um ternário, usamos
  // if/else para deixar essa decisão bem explícita.
  let direcao;
  let linhaInicial;

  if (cor === 'branco') {
    direcao = -1;
    linhaInicial = 6;
  } else {
    direcao = 1;
    linhaInicial = 1;
  }

  const linhaFrente = linha + direcao;

  // --- Andar 1 casa para frente ---
  // Só é permitido se a casa da frente existir no tabuleiro e
  // estiver vazia (peão nunca captura andando reto).
  if (linhaFrente >= 0 && linhaFrente <= 7) {
    if (matriz[linhaFrente][coluna] === null) {
      destinos.push([linhaFrente, coluna]);

      // --- Andar 2 casas para frente ---
      // Só é permitido se o peão ainda não se moveu (está na sua
      // linha inicial) e as DUAS casas à frente estão vazias.
      if (linha === linhaInicial) {
        const duasCasasFrente = linha + direcao * 2;
        if (matriz[duasCasasFrente][coluna] === null) {
          destinos.push([duasCasasFrente, coluna]);
        }
      }
    }
  }

  // --- Captura na diagonal esquerda ---
  const colunaEsquerda = coluna - 1;
  if (linhaFrente >= 0 && linhaFrente <= 7 && colunaEsquerda >= 0 && colunaEsquerda <= 7) {
    const alvoEsquerda = matriz[linhaFrente][colunaEsquerda];
    // só pode ir para lá se houver uma peça ADVERSÁRIA nessa casa
    if (alvoEsquerda !== null && alvoEsquerda.cor !== cor) {
      destinos.push([linhaFrente, colunaEsquerda]);
    }
  }

  // --- Captura na diagonal direita ---
  const colunaDireita = coluna + 1;
  if (linhaFrente >= 0 && linhaFrente <= 7 && colunaDireita >= 0 && colunaDireita <= 7) {
    const alvoDireita = matriz[linhaFrente][colunaDireita];
    if (alvoDireita !== null && alvoDireita.cor !== cor) {
      destinos.push([linhaFrente, colunaDireita]);
    }
  }

  // Observação: "en passant" e a escolha manual da peça na promoção
  // não foram implementados aqui — ficam como exercício extra.

  return destinos;
}

function movimentosTorre(matriz ) {
  const destinos = [];

  return destinos;
}

function movimentosBispo() {
  const destinos = [];

  return destinos;
}

function movimentosRainha() {
  const destinos = [];

  return destinos;
}

function movimentosCavalo() {
  const destinos = [];

  return destinos;
}

function movimentosRei() {
  const destinos = [];

  return destinos;
}
