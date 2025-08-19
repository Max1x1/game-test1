import { King, Unit, Archer, Knight } from '../../shared/Figure.js';
import { getLegalMoves, getLegalAttacks } from '../../shared/gameLogic.js';
import { gameState } from './gameState.js';
import { renderBoard, updateBoard, showHints, dimMap, selectPiece } from './ui.js';
import { setupNetwork } from './network.js';

//const socket = io('http://192.168.88.161:3000');
const socket = io();
const urlParams = new URLSearchParams(window.location.search);
const nick = urlParams.get('nick');
const isBot = urlParams.get('bot') === 'true';


// Ustawienia kolorów sklepu dla gracza
//document.querySelectorAll('.purchase-button').forEach(button => {
//  const type = button.dataset.type;
//  const imageDiv = button.querySelector('.unit-image');
//  imageDiv.style.backgroundImage = `url('/images/${myColor}_${type}.png')`;
//});
//-------------------------------------------

function reviveFigure(data) {
  //console.log(data, typeof data)
  const common = {
    x: data.x,
    y: data.y,
    color: data.color,
    img: data.img,
    type: data.type
  };

  switch (data.type) {
    case 'unit':
      return new Unit({ color: common.color, x: common.x, y: common.y });
    case 'archer':
      return new Archer({ color: common.color, x: common.x, y: common.y });
    case 'knight':
      return new Knight({ color: common.color, x: common.x, y: common.y });
    case 'king':
      return new King({ color: common.color, x: common.x, y: common.y });
    default:
      throw new Error(`Unknown figure type: ${data.type}`);
  }
}


function buyFigure(type) {
  // Jeśli kliknięto "Cofnij kupowanie"
  if (type === null) {
    gameState.purchaseMode = null;
    gameState.selectedPurchaseType = null; // Wyczyszczenie zaznaczenia zakupu
    document.querySelectorAll('.purchase-button').forEach(btn => {
      btn.classList.remove('active');
    });
    return;
  }
  gameState.selectedFigure = null;
  gameState.possibleMoves = [];
  gameState.possibleAttacks = [];
  document.querySelectorAll('.selected, .move-dot, .attack-dot').forEach(el => {
    el.classList.remove('selected', 'move-dot', 'attack-dot');
  });
  //gameState.purchaseMode = type;
  gameState.selectedPurchaseType = type;
  console.log(`Wybrano do kupienia: ${type}`);
}
window.buyFigure = buyFigure;


//------------------------------------------

setupNetwork(socket, gameState, handleCellClick, reviveFigure);



function handleCellClick(i, j, clickedFigure) {
  if (gameState.selectedFigure) {
    const isSame = clickedFigure &&
      clickedFigure.x === gameState.selectedFigure.x &&
      clickedFigure.y === gameState.selectedFigure.y;

    const move = gameState.possibleMoves.find(m => m.x === i && m.y === j);
    const attack = gameState.possibleAttacks.find(a => a.x === i && a.y === j);

    if (isSame) {
      gameState.selectedFigure = null;
      gameState.possibleMoves = [];
      gameState.possibleAttacks = [];
      //renderBoard(gameState, handleCellClick);
      selectPiece(gameState, false);
      showHints(gameState, false);
    } else if (clickedFigure && clickedFigure.color === gameState.selectedFigure.color) {
      gameState.selectedFigure = clickedFigure;
      gameState.possibleMoves = getLegalMoves(clickedFigure, gameState.figures, gameState.gameMap);
      gameState.possibleAttacks = getLegalAttacks(clickedFigure, gameState.figures, gameState.gameMap);
      //renderBoard(gameState, handleCellClick);
      selectPiece(gameState, true);
      showHints(gameState);
    } else if (move) {
      if (gameState.currentTurn === socket.id) {
        socket.emit('moveFigure', {
          fromX: gameState.selectedFigure.x,
          fromY: gameState.selectedFigure.y,
          toX: i,
          toY: j
        });
        gameState.selectedFigure = null;
        gameState.possibleMoves = [];
        gameState.possibleAttacks = [];
      } else {
        console.log("Nie twoja tura");
      }
    } else if (attack) {
      if (gameState.currentTurn === socket.id) {
        socket.emit('attackFigure', {
          fromX: gameState.selectedFigure.x,
          fromY: gameState.selectedFigure.y,
          toX: i,
          toY: j
        });
        gameState.selectedFigure = null;
        gameState.possibleMoves = [];
        gameState.possibleAttacks = [];
        //renderBoard(gameState, handleCellClick);
        selectPiece(gameState, false);
        showHints(gameState);
      }
    } else {
      gameState.selectedFigure = null;
      gameState.possibleMoves = [];
      gameState.possibleAttacks = [];
      //renderBoard(gameState, handleCellClick);
      selectPiece(gameState, false);
      showHints(gameState);
    }
  } else {
    if (clickedFigure) {
      if (clickedFigure.color === gameState.myColor) {
        gameState.purchaseMode = null;
        document.querySelectorAll('.purchase-button').forEach(btn => {
          btn.classList.remove('active');
        });
        gameState.selectedFigure = clickedFigure;
        gameState.possibleMoves = getLegalMoves(clickedFigure, gameState.figures, gameState.gameMap);
        gameState.possibleAttacks = getLegalAttacks(clickedFigure, gameState.figures, gameState.gameMap);
        //renderBoard(gameState, handleCellClick);
        //Oszczędzanie zasobów
        selectPiece(gameState, true);
        showHints(gameState);
      }
    } else {
      if (gameState.currentTurn === socket.id) {
        if (gameState.selectedPurchaseType && gameState.cennik[gameState.selectedPurchaseType] <= gameState.coins) {
          socket.emit('placeFigure', {
            x: i,
            y: j,
            type: gameState.selectedPurchaseType
          });
          gameState.selectedPurchaseType = null;

          //Wyłącz tryb zakupu po postawieniu
          gameState.purchaseMode = null;
          //renderBoard(gameState, handleCellClick);
          dimMap(gameState, false);
          document.querySelectorAll('.purchase-button').forEach(btn => {
            btn.classList.remove('active');
          });
        } else {
          console.log("Nie wybrano żadnej figury do kupienia.");
        }
      } else {
        console.log("Nie twoja tura");
      }
    }
  }
}


document.querySelectorAll('.purchase-button').forEach(button => {
  button.addEventListener('click', () => {
    const type = button.dataset.type;
    if (gameState.purchaseMode === type) {
      gameState.purchaseMode = null;
      gameState.selectedPurchaseType = null; // Wyczyszczenie zaznaczenia zakupu
      //renderBoard(gameState, handleCellClick);
      dimMap(gameState, false);
    } else {
      gameState.purchaseMode = type;
      //gameState.selectedPurchaseType = type; // Ustawienie zaznaczenia zakupu
    }

    document.querySelectorAll('.purchase-button').forEach(btn => {
      btn.classList.remove('active');
    });
    if (gameState.purchaseMode) {
      button.classList.add('active');
    }

    //renderBoard(gameState, handleCellClick);
    dimMap(gameState, true);
  });
});
