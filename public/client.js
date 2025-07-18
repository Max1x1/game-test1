import { King, Unit, Archer, Knight } from '../shared/Figure.js';
import { getLegalMoves } from '../shared/gameLogic.js';

//const socket = io('http://192.168.88.161:3000');
const socket = io();
const urlParams = new URLSearchParams(window.location.search);
const nick = urlParams.get('nick');
let myId, myTurn = false, symbol;
let myRoom;
let opponent = null; // Nick przeciwnika
let figures = []; // Tablica figur
let coins = 0; // Liczba monet gracza, domyślnie 0

let selectedFigure = null; // null lub { x, y, type, color }
let myColor = null; //'white' albo 'black' – ustawiane dynamicznie

let currentTurn = null; // ID gracza, którego jest tura
let possibleMoves = [];
let possibleAttacks = [];

let selectedPurchaseType = null;

let spawnZone = null; // Strefa zakupu dla gracza

let purchaseMode = null; // np. 'archer', 'knight', itp.


const cennik = {
  "unit": 3,
  "archer": 7,
  "knight": 10
}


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
      return new Unit({color: common.color, x: common.x, y: common.y});
    case 'archer':
      return new Archer({color: common.color, x: common.x, y: common.y});
    case 'knight':
      return new Knight({color: common.color, x: common.x, y: common.y});
    case 'king':
      return new King({color: common.color, x: common.x, y: common.y});
    default:
      throw new Error(`Unknown figure type: ${data.type}`);
  }
}


function buyFigure(type) {

  // Jeśli kliknięto "Cofnij kupowanie"
  if (type === null) {
    purchaseMode = null;
    selectedPurchaseType = null; // Wyczyszczenie zaznaczenia zakupu
    // Usuń podświetlenie z przycisków
    document.querySelectorAll('.purchase-button').forEach(btn => {
      btn.classList.remove('active');
    });

    //renderBoard();
    return;
  }

  selectedFigure = null; // Wyczyszczenie zaznaczenia figury
  possibleMoves = [];
  possibleAttacks = [];



  // Usunięcie poprzedniego zaznaczenia oraz znaczników ruchu i ataku
  document.querySelectorAll('.selected, .move-dot, .attack-dot').forEach(el  => {
    el.classList.remove('selected', 'move-dot', 'attack-dot');
  });


  selectedPurchaseType = type;
  console.log(`Wybrano do kupienia: ${type}`);
}
window.buyFigure = buyFigure;

/*function getPossibleMoves(figure, figures) {
  console.log("Pobieram możliwe ruchy dla figury:", figure, typeof figure);
  //const rules = movementRules[figure.type] || [];
  const rules = figure.getPossibleMoves() || [];
  //const rules = movementRulesMap[figure.type] || [];
  console.log("Ruchy dla figury:", figure.type, rules);

  return rules.map(rule => {
    const toX = figure.x + rule.dx;
    const toY = figure.y + rule.dy;
    const blocked = figures.some(f => f.x === toX && f.y === toY);
    return !blocked ? { x: toX, y: toY } : null;
  }).filter(Boolean);
}*/

function getPossibleAttacks(figure, figures) {
  //const rules = attackRules[figure.type] || [];
  const rules = figure.getPossibleAttacks() || [];
  //const rules = attackRulesMap[figure.type] || [];

  return rules.map(rule => {
    const toX = figure.x + rule.dx;
    const toY = figure.y + rule.dy;

    const target = figures.find(f => f.x === toX && f.y === toY);
    const isEnemy = target && target.color !== figure.color;

    return isEnemy ? { x: toX, y: toY } : null;
  }).filter(Boolean);
}



socket.emit('joinGame', nick);

socket.on('joined', ({ nick, roomName, opponent }) => {
  document.getElementById('nick').innerText = `${nick}`;
  document.getElementById('roomName').innerText = `${roomName}`;
  myRoom = roomName;
  /*if (opponent) {
    document.getElementById('opponent').innerText = `Nick przeciwnika: ${opponent}`;
  }*/
});

socket.on('startGame', (data) => {
  console.log("Rozpoczynam grę:", data);
  console.log("Figury: ", data.figures);

  myId = socket.id;
  symbol = data.symbols[myId];
  myTurn = data.turnId === myId;
  opponent = data.opponent;
  figures = data.figures;
  currentTurn = data.turnId;
  coins = data.coins; // Pobierz liczbę monet lub ustaw na 0 jeśli nie ma
  spawnZone = data.spawnZone; // Pobierz strefę zakupu dla gracza

  myColor = symbol; // ustaw kolor gracza na podstawie symbolu


  document.getElementById('status').innerText = myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
  document.getElementById('opponent').innerText = `${opponent}`;
  document.getElementById('coin-count').textContent = coins; // <-- aktualizacja monet

  console.log("Start: ", reviveFigure(figures[0]))
  figures = figures.map(reviveFigure);
  console.log("Pionki po przepisaniu:", figures);

  renderBoard(figures);
});

socket.on('moveMade', ({ index, symbol }) => {
  const cell = document.querySelector(`.cell[data-index="${index}"]`);
  if (cell) {
    cell.textContent = symbol;
    cell.classList.add('disabled');
  }
});

socket.on('nextTurn', ({ turnId, coins }) => {
  myTurn = turnId === socket.id;
  document.getElementById('status').innerText = myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
  document.getElementById('coin-count').textContent = coins; // <-- aktualizacja monet
});

socket.on('victory', ({ winner }) => {
  const statusEl = document.getElementById('status');
  if (statusEl) {
    statusEl.innerText = `Zwycięzca: ${winner}!`;
  }
  alert(`Zwycięzca: ${winner}!`);
});

socket.on('updateGame', ({ figures, turnId, coins }) => {
  console.log("Otrzymano updateGame:", figures, "Tura:", turnId);
  currentTurn = turnId;
  myTurn = turnId === myId;
  document.getElementById('status').innerText = myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
  document.getElementById('coin-count').textContent = coins; // <-- aktualizacja monet

  figures = figures.map(reviveFigure);
  console.log("Pionki po przepisaniu:", figures);
  renderBoard(figures);
});


socket.on('playerLeft', () => {
  alert('Przeciwnik opuścił grę.');
  location.href = '/';
});


function renderBoard(figures = []) {
  const board = document.getElementById('board');
  board.innerHTML = '';

  const rows = 8;
  const cols = 8;

  // Ustaw iterację zależnie od koloru gracza
  const xRange = myColor === 'black' ? [...Array(cols).keys()].reverse() : [...Array(cols).keys()];
  const yRange = myColor === 'black' ? [...Array(rows).keys()].reverse() : [...Array(rows).keys()];

  
  for (let j of yRange) {
    for (let i of xRange) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = i;
      cell.dataset.col = j;

      // Przykładowe tło - wszystkie na trawę
      cell.style.backgroundImage = 'url(/images/grass.png)';

      // Podświetl pole, jeśli jest w strefie spawnZone
      const isSpawnCell = spawnZone.some(pos => pos.x === i && pos.y === j);
      if (isSpawnCell) {
        cell.classList.add('spawn-cell');
      }

      // Umieść pionek w określonym miejscu
      // Sprawdź, czy w tej kratce jest figura
      const figure = figures.find(f => f.x === i && f.y === j);
      console.log("Render pozniej:", figure instanceof Figure || figure === undefined);
      if (figure) {
        const img = document.createElement('img');
        //img.src = `/images/${figure.color}_${figure.type}.png`;
        img.src = figure.img; // Użyj dynamicznego źródła obrazka
        img.alt = `${figure.color} ${figure.type}`;
        img.style.width = '90%';
        img.style.height = '90%';

        if (selectedFigure && selectedFigure.x === i && selectedFigure.y === j) {
          img.classList.add('selected');
        }

        cell.appendChild(img);
      }

      // Dodaj podpowiedź ruchu jeśli trzeba
      const isMoveHint = possibleMoves.some(move => move.x === i && move.y === j);
      if (isMoveHint) {
        const dot = document.createElement('div');
        dot.className = 'move-dot';
        cell.appendChild(dot);
      }

      // Czerwona kropka – atak
      const isAttackHint = possibleAttacks.some(pos => pos.x === i && pos.y === j);
      if (isAttackHint) {
        const dot = document.createElement('div');
        dot.className = 'attack-dot';
        //dot.style.backgroundColor = 'red';
        cell.appendChild(dot);
      }

      // Kliknięcie pokazujące współrzędne
      cell.addEventListener('click', () => {
        const clickedX = i;
        const clickedY = j;
        const clickedFigure = figures.find(f => f.x === clickedX && f.y === clickedY);

        if (selectedFigure) {
          const isSame = clickedFigure &&
                        clickedFigure.x === selectedFigure.x &&
                        clickedFigure.y === selectedFigure.y;

          const move = possibleMoves.find(m => m.x === clickedX && m.y === clickedY);
          const attack = possibleAttacks.find(a => a.x === clickedX && a.y === clickedY);

          if (isSame) {
            // Kliknięto ponownie zaznaczoną figurę
            selectedFigure = null;
            possibleMoves = [];
            possibleAttacks = [];
            renderBoard(figures);
          } else if (clickedFigure && clickedFigure.color === selectedFigure.color) {
            // Zaznacz inną figurę swojego koloru
            selectedFigure = clickedFigure;
            //possibleMoves = getPossibleMoves(selectedFigure, figures);
            possibleMoves = getLegalMoves(selectedFigure, figures, board);
            possibleAttacks = getPossibleAttacks(selectedFigure, figures);
            renderBoard(figures);
          } else if (move) {
            // Wykonanie ruchu
            if (currentTurn === socket.id) {
              socket.emit('moveFigure', {
                fromX: selectedFigure.x,
                fromY: selectedFigure.y,
                toX: clickedX,
                toY: clickedY
              });
              selectedFigure = null;
              possibleMoves = [];
              possibleAttacks = [];


            } else {
              console.log("Nie twoja tura");
            }
          }
          else if (attack) {
            if (currentTurn === socket.id) {
              socket.emit('attackFigure', {
                fromX: selectedFigure.x,
                fromY: selectedFigure.y,
                toX: clickedX,
                toY: clickedY
              });
              selectedFigure = null;
              possibleMoves = [];
              possibleAttacks = [];
              renderBoard(figures);
            }
          } else {
            // Kliknięto coś innego → reset
            selectedFigure = null;
            possibleMoves = [];
            possibleAttacks = [];
            renderBoard(figures);
          }

        } else {
          if (clickedFigure) {
            if (clickedFigure.color === myColor) {
              // 🔽 WYŁĄCZ tryb zakupu po kliknięciu
              purchaseMode = null;
              document.querySelectorAll('.purchase-button').forEach(btn => {
                btn.classList.remove('active');
              });

              // Zaznacz figurę swojego koloru
              selectedFigure = clickedFigure;
              //possibleMoves = getPossibleMoves(selectedFigure, figures);
              possibleMoves = getLegalMoves(selectedFigure, figures, board);
              possibleAttacks = getPossibleAttacks(selectedFigure, figures);
              renderBoard(figures);
            }
          } else {
            // Kliknięto puste pole → dodaj nową figurę
            if (currentTurn === socket.id) {
              if (selectedPurchaseType && cennik[selectedPurchaseType] <= coins) {
                console.log(`Kupuję i stawiam ${selectedPurchaseType} na (${i}, ${j})`);
                socket.emit('placeFigure', {
                  x: i,
                  y: j,
                  type: selectedPurchaseType
                });
                selectedPurchaseType = null; // Wyczyszcz po kupnie

                // 🔽 WYŁĄCZ tryb zakupu po postawieniu
                purchaseMode = null;
                document.querySelectorAll('.purchase-button').forEach(btn => {
                  btn.classList.remove('active');
                });

              } else {
                console.log("Nie wybrano żadnej figury do kupienia.");
              }
            } 
            else {
              console.log("Nie twoja tura");
            }
          }
        }
      });



      //console.log(`Kliknięto pole: wiersz=${j}, kolumna=${i}`);

      board.appendChild(cell);
    }
  }
}


document.querySelectorAll('.purchase-button').forEach(button => {
  button.addEventListener('click', () => {
    // Pobierz typ pionka z data-atrybutu
    const type = button.dataset.type;

    // Zaktualizuj tryb zakupu
    if (purchaseMode === type) {
      purchaseMode = null; // Wyłącz jeśli kliknięty ponownie
    } else {
      purchaseMode = type;
    }

    // Podświetl aktywny przycisk
    document.querySelectorAll('.purchase-button').forEach(btn => {
      btn.classList.remove('active');
    });
    if (purchaseMode) {
      button.classList.add('active');
    }

    //renderBoard(); // Przeładuj planszę z aktualnym trybem
  });
});
