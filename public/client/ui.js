export function renderBoard(gameState, onCellClick) {
  const board = document.getElementById('board');
  board.innerHTML = '';

  const rows = gameState.gameMapHeight;
  const cols = gameState.gameMapWidth;

  // Iteracja zależna od koloru gracza
  const xRange = gameState.myColor === 'black' ? [...Array(cols).keys()].reverse() : [...Array(cols).keys()];
  const yRange = gameState.myColor === 'black' ? [...Array(rows).keys()].reverse() : [...Array(rows).keys()];

  const notSpawnableFields = getNotSpawnableFields(gameState);
  const notSpawnableKeys = notSpawnableFields.map(pos => `${pos.x},${pos.y}`);
  console.log("Not spawnable:", notSpawnableKeys);

  for (let j of yRange) {
    for (let i of xRange) {
      //console.log(gameState.gameMapHeight);
      //console.log(gameState.gameMapWidth);
      //console.log(gameState.gameMap)

      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = i;
      cell.dataset.col = j;

      // Tło planszy

      //cell.style.backgroundImage = 'url(/images/grass.png)';
      cell.style.backgroundImage = `url(/images/${gameState.gameMap[j][i].type}.png)`;


      //Diamenty
      const diamond = gameState.diamonds.find(d => d.x === i && d.y === j);
      if (diamond) {
        console.log(`Diament na (${diamond.x}, ${diamond.y}) o wartości ${diamond.value}`);
        const diamondImg = document.createElement('img');
        diamondImg.src = '/images/diamond.png';
        diamondImg.alt = `Diament (${diamond.x}, ${diamond.y})`;
        diamondImg.style.width = '90%';
        diamondImg.style.height = '90%';
        cell.appendChild(diamondImg);
      }

      // Kopalnie
      const terrainType = gameState.gameMap[j][i].type;
      let backgroundImages = [];

      const mine = gameState.mines.find(m => m.x === i && m.y === j);
      if (mine) {
        backgroundImages.push('url(/images/mine.png)');
        backgroundImages.push(`url(/images/${terrainType}.png)`);
        cell.classList.add('mine-cell');
        switch (mine.owner) {
          case gameState.myColor:
            cell.classList.add('spawn-cell');
            //cell.classList.add('mine-white');
            break;
          // case "black":
          //   cell.classList.add('mine-black');
          //   break;
          case null:
            cell.classList.add('mine-grey');
            break;
          default:
            cell.classList.add('spawn-enemy-cell');
            break;
        }
        cell.style.backgroundImage = backgroundImages.join(', ');
        cell.style.backgroundSize = '70%, cover'; // kopalnia, potem teren
        cell.style.backgroundPosition = 'center, center';
        cell.style.backgroundRepeat = 'no-repeat, no-repeat';
      }





      // Podświetlenie strefy spawnu
      const isSpawnCell = Array.isArray(gameState.spawnZone) && gameState.spawnZone.some(pos => pos.x === i && pos.y === j);
      if (isSpawnCell) {
        cell.classList.add('spawn-cell');
      }

      const isEnemySpawnCell = Array.isArray(gameState.enemySpawnZone) && gameState.enemySpawnZone.some(pos => pos.x === i && pos.y === j);
      if (isEnemySpawnCell) {
        cell.classList.add('spawn-enemy-cell');
      }

      //Podświetlanie bazy spawnu
      const spawnBasesCell = Array.isArray(gameState.basesZones) &&
        gameState.basesZones.find(zone =>
          Array.isArray(zone.tiles) && zone.tiles.some(tile => tile.x === i && tile.y === j)
        );
      if (spawnBasesCell) {
        //cell.classList.add('spawn-bases-cell');
        switch (spawnBasesCell.owner) {
          case gameState.myColor:
            //cell.classList.add('spawn-bases-cell-white');
            cell.classList.add('spawn-cell');
            break;
          // case "black":
          //   cell.classList.add('spawn-bases-cell-black');
          //   break;
          case null:
            cell.classList.add('spawn-bases-cell-grey');
            break;
          default:
            cell.classList.add('spawn-enemy-cell');
            break;
        }
      }

      // Figura na polu
      //console.log(gameState.figures);
      const figure = Array.isArray(gameState.figures) && gameState.figures.find(f => f.x === i && f.y === j);
      if (figure) {
        const img = document.createElement('img');
        img.src = figure.img;
        img.alt = `${figure.color} ${figure.type}`;
        // img.style.width = '80%';
        // img.style.height = '80%';

        if (
          gameState.selectedFigure &&
          gameState.selectedFigure.x === i &&
          gameState.selectedFigure.y === j
        ) {
          img.classList.add('selected');
        }

        if (gameState.myTurn && figure.color === gameState.myColor) {
          cell.classList.add('my-figure-glow');
        }

        cell.appendChild(img);
      }

      // Podpowiedź ruchu
      const isMoveHint = Array.isArray(gameState.possibleMoves) && gameState.possibleMoves.some(move => move.x === i && move.y === j);
      if (isMoveHint) {
        const dot = document.createElement('div');
        dot.className = 'move-dot';
        cell.appendChild(dot);
      }

      // Podpowiedź ataku
      const isAttackHint = Array.isArray(gameState.possibleAttacks) && gameState.possibleAttacks.some(pos => pos.x === i && pos.y === j);
      if (isAttackHint) {
        const dot = document.createElement('div');
        dot.className = 'attack-dot';
        cell.appendChild(dot);
      }

      //Podpowiedź spawnu
      //console.log("Selected purchase type:", gameState.selectedPurchaseType);
      if (gameState.purchaseMode) {
        const isNotSpawnable = notSpawnableFields.some(pos => pos.x === i && pos.y === j);
        if (isNotSpawnable) {
          cell.classList.add('not-spawnable-cell');
        }
      }
      if (gameState.selectedPurchaseType == null) {
        cell.classList.remove('not-spawnable-cell');
      }

      // Obsługa kliknięcia na polu
      cell.addEventListener('click', () => {
        if (typeof onCellClick === 'function') {
          onCellClick(i, j, figure);
        }
      });

      // Sprawdź, czy to pole było ostatnim ruchem
      if (gameState.lastMove) {
        const { from, to } = gameState.lastMove;
        //console.log('Ostatni ruch sdvgsdfgdsdfg:', from, to);
        if (from && from.x === i && from.y === j) {
          cell.classList.add('last-move-from');
          console.log('Ostatni ruch z:', from);
        }
        if (to && to.x === i && to.y === j) {
          cell.classList.add('last-move-to');
          console.log('Ostatni ruch z:', from);
        }
      }

      board.appendChild(cell);
    }
  }
}



function getNotSpawnableFields(gameState) {
  const color = gameState.myColor;

  // Wszystkie pola planszy
  const allFields = [];
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 11; x++) {
      allFields.push({ x, y });
    }
  }

  // Zajęte pola
  const occupiedFields = new Set(
    gameState.figures.map(f => `${f.x},${f.y}`)
  );

  // Pola spawnu gracza
  const spawnZone = gameState.spawnZone || [];

  // Pola baz należących do gracza
  const baseTiles = gameState.basesZones
    .filter(zone => zone.owner === color)
    .flatMap(zone => zone.tiles);

  // Połączone pola dozwolone do spawnu
  const allowed = [...spawnZone, ...baseTiles].map(pos => `${pos.x},${pos.y}`);

  // Finalna lista niedozwolonych pól (czyli: wszystko co nie w allowed albo zajęte)
  const notSpawnable = allFields.filter(({ x, y }) => {
    const key = `${x},${y}`;
    return !allowed.includes(key) || occupiedFields.has(key);
  });

  return notSpawnable;
}



// function getSpawnableFields(gameState, socketId) {
//   const color = gameState.symbols[socketId];
//   const occupiedFields = gameState.figures.map(f => `${f.x},${f.y}`);

//   // Pola spawnu
//   const spawnZone = gameState.spawnZone;

//   // Pola baz, których właścicielem jest gracz
//   const baseTiles = gameState.basesZones
//     .filter(zone => zone.owner === color)
//     .flatMap(zone => zone.tiles);

//   // Połącz i odfiltruj zajęte
//   const allPossible = [...spawnZone, ...baseTiles];
//   const spawnable = allPossible.filter(({ x, y }) => {
//     return !occupiedFields.includes(`${x},${y}`);
//   });

//   return spawnable;
// }