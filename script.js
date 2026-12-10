/* ======================================================================
   SCRIPT.JS
   ======================================================================
   Este arquivo cuida de tudo que NÃO é "para onde a peça pode
   andar" (isso está em movimentos.js, carregado antes deste arquivo
   no index.html). Aqui temos:

     1. Representação do tabuleiro (a matriz)
     2. Estado global do jogo
     3. Funções auxiliares de matriz
     4. Xeque, jogadas legais e fim de jogo
     5. Executar uma jogada (escrever na matriz)
     6. Interface: desenhar tudo na tela
     7. Interação do jogador (cliques)
     8. Reiniciar / inicializar
   ====================================================================== */


/* ----------------------------------------------------------------------
   1. REPRESENTAÇÃO DO TABULEIRO
   ------------------------------------------------------------------- */

// Símbolos Unicode usados para desenhar cada peça na tela.
const SIMBOLOS = {
  branco: { rei: '♔', rainha: '♕', torre: '♖', bispo: '♗', cavalo: '♘', peao: '♙' },
  preto:  { rei: '♚', rainha: '♛', torre: '♜', bispo: '♝', cavalo: '♞', peao: '♟' }
};

// Monta a posição inicial padrão do xadrez como uma matriz 8x8.
// Linha 0 = topo (peças pretas). Linha 7 = base (peças brancas).
function criarTabuleiroInicial() {
  const tabuleiro = Array.from({ length: 8 }, () => Array(8).fill(null));

  const ordemFundo = ['torre', 'cavalo', 'bispo', 'rainha', 'rei', 'bispo', 'cavalo', 'torre'];

  for (let coluna = 0; coluna < 8; coluna++) {
    tabuleiro[0][coluna] = { tipo: ordemFundo[coluna], cor: 'preto' };
    tabuleiro[1][coluna] = { tipo: 'peao', cor: 'preto' };
    tabuleiro[6][coluna] = { tipo: 'peao', cor: 'branco' };
    tabuleiro[7][coluna] = { tipo: ordemFundo[coluna], cor: 'branco' };
  }

  return tabuleiro;
}


/* ----------------------------------------------------------------------
   2. ESTADO GLOBAL DO JOGO
   ------------------------------------------------------------------- */

let tabuleiro = criarTabuleiroInicial();  // a matriz 8x8 que guarda o jogo
let turnoAtual = 'branco';                // de quem é a vez
let casaSelecionada = null;               // [linha, coluna] da peça clicada, ou null
let jogadasPossiveisAtuais = [];          // destinos válidos da peça selecionada
let jogoTerminado = false;                // trava o tabuleiro quando acaba a partida


/* ----------------------------------------------------------------------
   3. FUNÇÕES AUXILIARES DE MATRIZ
   ------------------------------------------------------------------- */

// Faz uma cópia "profunda" da matriz — copia também os objetos de
// peça de dentro dela, não só os arrays de linha. Usamos isso para
// simular uma jogada sem alterar o tabuleiro real (seção 4).
function copiarTabuleiro(matriz) {
  const copia = [];

  for (let linha = 0; linha < 8; linha++) {
    const linhaCopiada = [];
    for (let coluna = 0; coluna < 8; coluna++) {
      const casa = matriz[linha][coluna];
      if (casa === null) {
        linhaCopiada.push(null);
      } else {
        linhaCopiada.push({ tipo: casa.tipo, cor: casa.cor });
      }
    }
    copia.push(linhaCopiada);
  }

  return copia;
}


/* ----------------------------------------------------------------------
   4. ROTEADOR DE MOVIMENTOS E VERIFICAÇÃO DE XEQUE
   ------------------------------------------------------------------- */

// Esta função é a "ponte" entre este arquivo e o movimentos.js: ela
// recebe uma posição, olha o tipo da peça que está lá e decide qual
// das seis funções de movimentos.js deve ser chamada. O restante do
// jogo (verificação de xeque, jogadas legais etc.) chama sempre esta
// função — nunca as funções de peça diretamente.
function movimentosPseudoLegais(matriz, linha, coluna) {
  const peca = matriz[linha][coluna];

  if (peca === null) {
    return [];
  }

  if (peca.tipo === 'peao') {
    return movimentosPeao(matriz, linha, coluna, peca.cor);
  } else if (peca.tipo === 'torre') {
    return movimentosTorre(matriz, linha, coluna, peca.cor);
  } else if (peca.tipo === 'bispo') {
    return movimentosBispo(matriz, linha, coluna, peca.cor);
  } else if (peca.tipo === 'rainha') {
    return movimentosRainha(matriz, linha, coluna, peca.cor);
  } else if (peca.tipo === 'cavalo') {
    return movimentosCavalo(matriz, linha, coluna, peca.cor);
  } else if (peca.tipo === 'rei') {
    return movimentosRei(matriz, linha, coluna, peca.cor);
  } else {
    return [];
  }
}

// Varre a matriz inteira procurando o rei de uma cor.
function encontrarRei(matriz, cor) {
  for (let linha = 0; linha < 8; linha++) {
    for (let coluna = 0; coluna < 8; coluna++) {
      const peca = matriz[linha][coluna];
      if (peca !== null && peca.tipo === 'rei' && peca.cor === cor) {
        return [linha, coluna];
      }
    }
  }
  return null; // não deveria acontecer numa partida normal
}

// Uma cor está em xeque se alguma peça adversária consegue, entre
// seus movimentos pseudo-legais (definidos em movimentos.js),
// alcançar a casa onde está o rei dessa cor.
function estaEmXeque(matriz, cor) {
  const posicaoRei = encontrarRei(matriz, cor);
  if (posicaoRei === null) return false;

  let corAdversaria;
  if (cor === 'branco') {
    corAdversaria = 'preto';
  } else {
    corAdversaria = 'branco';
  }

  for (let linha = 0; linha < 8; linha++) {
    for (let coluna = 0; coluna < 8; coluna++) {
      const peca = matriz[linha][coluna];
      if (peca !== null && peca.cor === corAdversaria) {
        const ataques = movimentosPseudoLegais(matriz, linha, coluna);
        for (let i = 0; i < ataques.length; i++) {
          const destino = ataques[i];
          if (destino[0] === posicaoRei[0] && destino[1] === posicaoRei[1]) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

// Simula "e se eu movesse essa peça para lá?" numa cópia da matriz,
// e verifica se, depois dessa jogada, o próprio jogador ficaria em
// xeque. Se ficasse, a jogada não é legal.
function jogadaDeixaEmXeque(matriz, origem, destino, cor) {
  const copia = copiarTabuleiro(matriz);
  const linhaOrigem = origem[0];
  const colunaOrigem = origem[1];
  const linhaDestino = destino[0];
  const colunaDestino = destino[1];

  copia[linhaDestino][colunaDestino] = copia[linhaOrigem][colunaOrigem];
  copia[linhaOrigem][colunaOrigem] = null;

  return estaEmXeque(copia, cor);
}

// Filtra os movimentos pseudo-legais de uma peça, removendo aqueles
// que deixariam o próprio rei em xeque.
function jogadasLegais(matriz, linha, coluna) {
  const peca = matriz[linha][coluna];
  if (peca === null) return [];

  const candidatos = movimentosPseudoLegais(matriz, linha, coluna);
  const legais = [];

  for (let i = 0; i < candidatos.length; i++) {
    const destino = candidatos[i];
    if (jogadaDeixaEmXeque(matriz, [linha, coluna], destino, peca.cor) === false) {
      legais.push(destino);
    }
  }

  return legais;
}

// Verifica se uma cor tem pelo menos uma jogada legal disponível.
// Se não tiver nenhuma: em xeque = xeque-mate; sem xeque = afogamento.
function existeJogadaLegal(matriz, cor) {
  for (let linha = 0; linha < 8; linha++) {
    for (let coluna = 0; coluna < 8; coluna++) {
      const peca = matriz[linha][coluna];
      if (peca !== null && peca.cor === cor) {
        if (jogadasLegais(matriz, linha, coluna).length > 0) {
          return true;
        }
      }
    }
  }
  return false;
}


/* ----------------------------------------------------------------------
   5. EXECUTAR UMA JOGADA (ESCREVER NA MATRIZ)
   ------------------------------------------------------------------- */

function moverPeca(origem, destino) {
  const linhaOrigem = origem[0];
  const colunaOrigem = origem[1];
  const linhaDestino = destino[0];
  const colunaDestino = destino[1];

  const peca = tabuleiro[linhaOrigem][colunaOrigem];

  // Escrever a peça na casa de destino e apagar a casa de origem.
  // Se havia uma peça adversária no destino, ela é simplesmente
  // sobrescrita aqui — ou seja, capturada.
  tabuleiro[linhaDestino][colunaDestino] = peca;
  tabuleiro[linhaOrigem][colunaOrigem] = null;

  // Promoção simples de peão: se um peão chega na última linha do
  // lado adversário, ele automaticamente vira rainha.
  let chegouAoFim = false;
  if (peca.cor === 'branco' && linhaDestino === 0) {
    chegouAoFim = true;
  } else if (peca.cor === 'preto' && linhaDestino === 7) {
    chegouAoFim = true;
  }

  if (peca.tipo === 'peao' && chegouAoFim === true) {
    tabuleiro[linhaDestino][colunaDestino] = { tipo: 'rainha', cor: peca.cor };
  }
}


/* ----------------------------------------------------------------------
   6. INTERFACE: DESENHAR TUDO NA TELA
   ------------------------------------------------------------------- */

const elementoTabuleiro = document.getElementById('tabuleiro');
const elementoNumerosColuna = document.getElementById('numeros-coluna');
const elementoNumerosLinha = document.getElementById('numeros-linha');
const elementoMensagemStatus = document.getElementById('mensagem-status');
const elementoTextoTurno = document.getElementById('texto-turno');
const elementoBolinhaTurno = document.getElementById('bolinha-turno');

// Desenha os índices 0 a 7 no topo (colunas) e na lateral esquerda
// (linhas) do tabuleiro. São exatamente os mesmos números usados
// para acessar a matriz: tabuleiro[linha][coluna].
function montarNumerosDeCoordenada() {
  let htmlColunas = '';
  for (let coluna = 0; coluna < 8; coluna++) {
    htmlColunas = htmlColunas + '<span>' + coluna + '</span>';
  }
  elementoNumerosColuna.innerHTML = htmlColunas;

  let htmlLinhas = '';
  for (let linha = 0; linha < 8; linha++) {
    htmlLinhas = htmlLinhas + '<span>' + linha + '</span>';
  }
  elementoNumerosLinha.innerHTML = htmlLinhas;
}

function desenharTabuleiro() {
  elementoTabuleiro.innerHTML = '';

  for (let linha = 0; linha < 8; linha++) {
    for (let coluna = 0; coluna < 8; coluna++) {
      const casaEl = document.createElement('div');

      let corCasa;
      if ((linha + coluna) % 2 === 0) {
        corCasa = 'clara';
      } else {
        corCasa = 'escura';
      }
      casaEl.className = 'casa ' + corCasa;
      casaEl.dataset.linha = linha;
      casaEl.dataset.coluna = coluna;
      casaEl.tabIndex = 0;
      casaEl.setAttribute('role', 'button');

      const peca = tabuleiro[linha][coluna];
      if (peca !== null) {
        const spanPeca = document.createElement('span');
        spanPeca.className = 'peca ' + peca.cor;
        spanPeca.textContent = SIMBOLOS[peca.cor][peca.tipo];
        casaEl.appendChild(spanPeca);
      }

      if (casaSelecionada !== null && casaSelecionada[0] === linha && casaSelecionada[1] === coluna) {
        casaEl.classList.add('selecionada');
      }

      let ehDestinoPossivel = false;
      for (let i = 0; i < jogadasPossiveisAtuais.length; i++) {
        const destino = jogadasPossiveisAtuais[i];
        if (destino[0] === linha && destino[1] === coluna) {
          ehDestinoPossivel = true;
        }
      }
      if (ehDestinoPossivel === true) {
        if (peca !== null) {
          casaEl.classList.add('jogada-captura');
        } else {
          casaEl.classList.add('jogada-possivel');
        }
      }

      if (peca !== null && peca.tipo === 'rei' && estaEmXeque(tabuleiro, peca.cor) === true) {
        casaEl.classList.add('rei-em-xeque');
      }

      casaEl.addEventListener('click', function () {
        aoClicarNaCasa(linha, coluna);
      });

      elementoTabuleiro.appendChild(casaEl);
    }
  }
}

function atualizarPainelStatus() {
  if (turnoAtual === 'branco') {
    elementoTextoTurno.textContent = 'Vez das Brancas';
    elementoBolinhaTurno.className = 'bolinha-turno';
  } else {
    elementoTextoTurno.textContent = 'Vez das Pretas';
    elementoBolinhaTurno.className = 'bolinha-turno preto';
  }

  if (jogoTerminado === true) return;

  if (estaEmXeque(tabuleiro, turnoAtual) === true) {
    elementoMensagemStatus.textContent = 'Xeque!';
    elementoMensagemStatus.classList.add('xeque');
  } else {
    elementoMensagemStatus.textContent = '';
    elementoMensagemStatus.classList.remove('xeque');
  }
}

function verificarFimDeJogo() {
  if (existeJogadaLegal(tabuleiro, turnoAtual) === true) return;

  jogoTerminado = true;
  elementoMensagemStatus.classList.add('xeque');

  if (estaEmXeque(tabuleiro, turnoAtual) === true) {
    let vencedor;
    if (turnoAtual === 'branco') {
      vencedor = 'Pretas';
    } else {
      vencedor = 'Brancas';
    }
    elementoMensagemStatus.textContent = 'Xeque-mate! ' + vencedor + ' vencem.';
  } else {
    elementoMensagemStatus.textContent = 'Empate por afogamento (stalemate).';
  }
}

function renderizarTudo() {
  desenharTabuleiro();
  atualizarPainelStatus();
}


/* ----------------------------------------------------------------------
   7. INTERAÇÃO DO JOGADOR (CLIQUES)
   ------------------------------------------------------------------- */

function aoClicarNaCasa(linha, coluna) {
  if (jogoTerminado === true) return;

  const pecaClicada = tabuleiro[linha][coluna];

  if (casaSelecionada !== null) {
    let ehDestinoValido = false;
    for (let i = 0; i < jogadasPossiveisAtuais.length; i++) {
      const destino = jogadasPossiveisAtuais[i];
      if (destino[0] === linha && destino[1] === coluna) {
        ehDestinoValido = true;
      }
    }

    if (ehDestinoValido === true) {
      moverPeca(casaSelecionada, [linha, coluna]);

      if (turnoAtual === 'branco') {
        turnoAtual = 'preto';
      } else {
        turnoAtual = 'branco';
      }

      casaSelecionada = null;
      jogadasPossiveisAtuais = [];
      renderizarTudo();
      verificarFimDeJogo();
      atualizarPainelStatus();
      return;
    }

    if (pecaClicada !== null && pecaClicada.cor === turnoAtual) {
      casaSelecionada = [linha, coluna];
      jogadasPossiveisAtuais = jogadasLegais(tabuleiro, linha, coluna);
      desenharTabuleiro();
      return;
    }

    casaSelecionada = null;
    jogadasPossiveisAtuais = [];
    desenharTabuleiro();
    return;
  }

  if (pecaClicada !== null && pecaClicada.cor === turnoAtual) {
    casaSelecionada = [linha, coluna];
    jogadasPossiveisAtuais = jogadasLegais(tabuleiro, linha, coluna);
    desenharTabuleiro();
  }
}


/* ----------------------------------------------------------------------
   8. REINICIAR E INICIALIZAR
   ------------------------------------------------------------------- */

function reiniciarJogo() {
  tabuleiro = criarTabuleiroInicial();
  turnoAtual = 'branco';
  casaSelecionada = null;
  jogadasPossiveisAtuais = [];
  jogoTerminado = false;
  renderizarTudo();
}

document.getElementById('btn-reiniciar').addEventListener('click', reiniciarJogo);

montarNumerosDeCoordenada();
renderizarTudo();
