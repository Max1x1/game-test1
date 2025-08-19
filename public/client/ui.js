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

export function updateBoard(gameState, onCellClick, changedPositions = []) {
  const board = document.getElementById('board');
  if (!board) return;

  // 1. Usuń WSZYSTKIE podpowiedzi i podświetlenia z planszy
  board.querySelectorAll('.move-dot').forEach(dot => dot.remove());
  board.querySelectorAll('.attack-dot').forEach(dot => dot.remove());
  board.querySelectorAll('.selected').forEach(cell => cell.classList.remove());
  board.querySelectorAll('.last-move-from').forEach(cell => cell.classList.remove('last-move-from'));
  board.querySelectorAll('.last-move-to').forEach(cell => cell.classList.remove('last-move-to'));

  // 2. Jeśli nie podano changedPositions, wykryj je automatycznie
  if (!changedPositions || changedPositions.length === 0) {
    changedPositions = [];
    if (gameState.lastMove) {
      if (gameState.lastMove.from) changedPositions.push(gameState.lastMove.from);
      if (gameState.lastMove.to) changedPositions.push(gameState.lastMove.to);
    }
    if (gameState.lastAttack) {
      if (gameState.lastAttack.from) changedPositions.push(gameState.lastAttack.from);
      if (gameState.lastAttack.to) changedPositions.push(gameState.lastAttack.to);
    }
    if (gameState.lastPlace) {
      changedPositions.push(gameState.lastPlace);
    }
    if (Array.isArray(gameState.basesZones)) {
      for (const zone of gameState.basesZones) {
        for (const tile of zone.tiles) {
          changedPositions.push(tile);
        }
      }
    }
    if (Array.isArray(gameState.diamonds)) {
      for (const diamond of gameState.diamonds) {
        changedPositions.push({ x: diamond.x, y: diamond.y });
      }
    }
  }

  // Usuń duplikaty
  const uniquePositions = [];
  const seen = new Set();
  for (const pos of changedPositions) {
    const key = `${pos.x},${pos.y}`;
    if (!seen.has(key)) {
      uniquePositions.push(pos);
      seen.add(key);
    }
  }

  // 3. Zaktualizuj tylko wybrane kratki (figury, diamenty, podświetlenia)
  for (const pos of uniquePositions) {
    const { x, y } = pos;
    const cell = board.querySelector(`.cell[data-row="${x}"][data-col="${y}"]`);
    if (!cell) continue;

    // Usuń wszystko z komórki poza tłem
    [...cell.children].forEach(child => {
      if (child.tagName !== 'IMG' && !child.classList.contains('move-dot') && !child.classList.contains('attack-dot')) {
        child.remove();
      }
    });
    // Usuń figurę, diament
    const imgs = cell.querySelectorAll('img');
    imgs.forEach(img => img.remove());

    // Dodaj figurę jeśli jest
    const figure = Array.isArray(gameState.figures) && gameState.figures.find(f => f.x === x && f.y === y);
    if (figure) {
      const img = document.createElement('img');
      img.src = figure.img;
      img.alt = `${figure.color} ${figure.type}`;
      // if (
      //   gameState.selectedFigure &&
      //   gameState.selectedFigure.x === x &&
      //   gameState.selectedFigure.y === y
      // ) {
      //   img.classList.add('selected');
      // }
      if (gameState.myTurn && figure.color === gameState.myColor) {
        cell.classList.add('my-figure-glow');
      } else {
        cell.classList.remove('my-figure-glow');
      }
      cell.appendChild(img);
    } else {
      cell.classList.remove('my-figure-glow');
    }

    // Dodaj diament jeśli jest
    const diamond = Array.isArray(gameState.diamonds) && gameState.diamonds.find(d => d.x === x && d.y === y);
    if (diamond) {
      const diamondImg = document.createElement('img');
      diamondImg.src = '/images/diamond.png';
      diamondImg.alt = `Diament (${diamond.x}, ${diamond.y})`;
      diamondImg.style.width = '90%';
      diamondImg.style.height = '90%';
      cell.appendChild(diamondImg);
    }

    // Obsługa kliknięcia na polu
    cell.onclick = null;
    cell.addEventListener('click', () => {
      if (typeof onCellClick === 'function') {
        onCellClick(x, y, figure);
      }
    });
  }

  // 4. Dodaj aktualne podpowiedzi ruchu/ataku na planszy (dla wszystkich pól z hints)
  // if (Array.isArray(gameState.possibleMoves)) {
  //   gameState.possibleMoves.forEach(move => {
  //     const cell = board.querySelector(`.cell[data-row="${move.x}"][data-col="${move.y}"]`);
  //     if (cell) {
  //       const dot = document.createElement('div');
  //       dot.className = 'move-dot';
  //       cell.appendChild(dot);
  //     }
  //   });
  // }
  // if (Array.isArray(gameState.possibleAttacks)) {
  //   gameState.possibleAttacks.forEach(attack => {
  //     const cell = board.querySelector(`.cell[data-row="${attack.x}"][data.col="${attack.y}"]`);
  //     if (cell) {
  //       const dot = document.createElement('div');
  //       dot.className = 'attack-dot';
  //       cell.appendChild(dot);
  //     }
  //   });
  // }

  // 5. Dodaj podświetlenia ostatniego ruchu
  if (gameState.lastMove) {
    const { from, to } = gameState.lastMove;
    if (from) {
      const cellFrom = board.querySelector(`.cell[data-row="${from.x}"][data-col="${from.y}"]`);
      if (cellFrom) cellFrom.classList.add('last-move-from');
    }
    if (to) {
      const cellTo = board.querySelector(`.cell[data-row="${to.x}"][data-col="${to.y}"]`);
      if (cellTo) cellTo.classList.add('last-move-to');
    }
  }
}

export function showHints(gameState, isShowing = true) {
  const board = document.getElementById('board');
  const moveDots = board.querySelectorAll('.move-dot');
  const attackDots = board.querySelectorAll('.attack-dot');

  // Usunięcie wszystkich podpowiedzi
  moveDots.forEach(dot => dot.remove());
  attackDots.forEach(dot => dot.remove());

  const selectedFigure = gameState.selectedFigure;


  //cell.classList.remove('my-figure-glow');

  if (gameState.selectedFigure === null || !isShowing) {
    console.log("Nie ma zaznaczonej figury lub nie pokazujemy podpowiedzi");
    return; // Jeśli nie ma zaznaczonej figury, nie pokazuj podpowiedzi
  }

  //Żółta ramka dla zaznaczonej figury
  // if (gameState.myTurn && figure.color === gameState.myColor) {
  //   cell.classList.add('my-figure-glow');
  // }

  // Dodanie nowych podpowiedzi

  gameState.possibleMoves.forEach(move => {
    const cell = board.querySelector(`.cell[data-row="${move.x}"][data-col="${move.y}"]`);
    if (cell) {
      const dot = document.createElement('div');
      dot.className = 'move-dot';
      cell.appendChild(dot);
    }
  });

  gameState.possibleAttacks.forEach(attack => {
    const cell = board.querySelector(`.cell[data-row="${attack.x}"][data-col="${attack.y}"]`);
    if (cell) {
      const dot = document.createElement('div');
      dot.className = 'attack-dot';
      cell.appendChild(dot);
    }
  });
}


export function selectPiece(gameState, toSelect = true) {

  const xRange = gameState.myColor === 'black' ? [...Array(gameState.gameMapWidth).keys()].reverse() : [...Array(gameState.gameMapWidth).keys()];
  const yRange = gameState.myColor === 'black' ? [...Array(gameState.gameMapHeight).keys()].reverse() : [...Array(gameState.gameMapHeight).keys()];

  for (let j of yRange) {
    for (let i of xRange) {
      const cell = document.querySelector(`.cell[data-row="${i}"][data-col="${j}"]`);
      if (!cell) continue;
      cell.classList.remove('selected');
    }
  }
  if (!gameState.selectedFigure) {
    return;
  }
  const selectedCell = document.querySelector(`.cell[data-row="${gameState.selectedFigure.x}"][data-col="${gameState.selectedFigure.y}"]`);
  if (toSelect) {
    selectedCell.classList.add('selected');
    //gameState.selectedFigure = figure;
  }
  else {
    selectedCell.classList.remove('selected');
    //gameState.selectedFigure = null;
  }
}

export function dimMap(gameState, toDim = true) {
  //Podpowiedź spawnu
  //console.log("Selected purchase type:", gameState.selectedPurchaseType);
  const notSpawnableFields = getNotSpawnableFields(gameState);

  const xRange = gameState.myColor === 'black' ? [...Array(gameState.gameMapWidth).keys()].reverse() : [...Array(gameState.gameMapWidth).keys()];
  const yRange = gameState.myColor === 'black' ? [...Array(gameState.gameMapHeight).keys()].reverse() : [...Array(gameState.gameMapHeight).keys()];

  for (let j of yRange) {
    for (let i of xRange) {
      const cell = document.querySelector(`.cell[data-row="${i}"][data-col="${j}"]`);
      if (!cell) continue;

      console.log("Dim map for:", i, j);

      if (gameState.purchaseMode) {
        const isNotSpawnable = notSpawnableFields.some(pos => pos.x === i && pos.y === j);
        if (isNotSpawnable) {
          cell.classList.add('not-spawnable-cell');
        }
      }
      if (gameState.selectedPurchaseType == null) {
        cell.classList.remove('not-spawnable-cell');
      }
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