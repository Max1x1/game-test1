//import { reviveFigure } from './client.js'; // lub z utils.js
import { renderBoard } from './ui.js';
import { gameState } from './gameState.js';

export function setupNetwork(socket, gameState, handleCellClick, reviveFigure) {
  const urlParams = new URLSearchParams(window.location.search);
  gameState.nick = urlParams.get('nick');
  gameState.myRoom = urlParams.get('room') || null;

  const isBot = urlParams.get('bot') === 'true';
  console.log('Connecting to room:', gameState.myRoom);
  socket.emit('joinGame', { nick: gameState.nick, roomId: gameState.myRoom, bot: isBot });

  socket.on('joined', ({ nick, roomName, opponent }) => {
    document.getElementById('nick').innerText = `${nick}`;
    document.getElementById('roomName').innerText = `${roomName}`;
    gameState.myRoom = roomName;
    gameState.opponent = opponent;
  });

  socket.on('startGame', (data) => {
    console.log('Game started:', data.myId);

    gameState.myId = socket.id;
    gameState.symbol = data.symbols[gameState.myId];
    gameState.myTurn = data.turnId === gameState.myId;
    gameState.opponent = data.opponent;
    gameState.figures = data.figures.map(reviveFigure);
    gameState.currentTurn = data.turnId;
    gameState.coins = data.coins;
    gameState.spawnZone = data.spawnZone;
    gameState.enemySpawnZone = data.enemySpawnZone;
    gameState.basesZones = data.basesZones;

    //gameState.myColor = gameState.symbol;
    gameState.myColor = data.symbols[socket.id];

    gameState.cennik = data.cennik || {};
    gameState.diamonds = data.diamonds || [];
    gameState.mines = data.mines || [];
    gameState.expectedIncome = data.expectedIncome || 0;
    gameState.gameMap = data.gameMap || [];
    gameState.gameMapWidth = data.gameMapWidth;
    gameState.gameMapHeight = data.gameMapHeight;

    gameState.selectedFigure = null;
    gameState.selectedPurchaseType = null;
    gameState.purchaseMode = null;
    gameState.possibleMoves = [];
    gameState.possibleAttacks = [];
    gameState.lastMove = { from: null, to: null };
    console.log('Game map initialized:', gameState.gameMap);

    document.getElementById('status').innerText = gameState.myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
    document.getElementById('opponent').innerText = `${gameState.opponent}`;
    document.getElementById('coin-count').textContent = gameState.coins;
    document.getElementById('expected-income').textContent = `+${gameState.expectedIncome}`;

    //Reset UI
    document.getElementById('victoryDialog').close(); //Zamknij okno modalne

    const btns = document.getElementById('victoryButtons');
    btns.innerHTML = '<button onclick="requestRematch()">Zaproponuj rewanż</button>';

    document.querySelectorAll('.purchase-button').forEach(btn => {
      btn.classList.remove('active');
    });

    //-------------------------------------------
    renderBoard(gameState, handleCellClick);
    updateClocks(gameState.myTurn);
  });
  //{ figures, turnId, coins, diamonds, mines, basesZones, lastMove }
  socket.on('updateGame', (data) => {
    gameState.figures = data.figures.map(reviveFigure);
    gameState.currentTurn = data.turnId;
    gameState.myTurn = data.turnId === gameState.myId;
    gameState.coins = data.coins;
    gameState.diamonds = data.diamonds;
    gameState.mines = data.mines;
    gameState.expectedIncome = data.expectedIncome || 0;
    gameState.basesZones = data.basesZones;
    gameState.lastMove = data.lastMove;

    document.getElementById('status').innerText = gameState.myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
    document.getElementById('coin-count').textContent = gameState.coins;
    document.getElementById('expected-income').textContent = `+${gameState.expectedIncome}`;

    console.log('Ostatni ruch:', gameState.lastMove)

    renderBoard(gameState, handleCellClick);
    updateClocks(gameState.myTurn);
  });

  socket.on('victory', ({ winner, message }) => {
    // Ustaw treść w oknie modalnym
    document.getElementById('victoryTitle').textContent = (gameState.nick === winner)
      ? '🎉 Wygrałeś!'
      : '😢 Przegrałeś!';

    document.getElementById('victoryMessage').textContent = message;

    // Pokaż okno
    document.getElementById('victoryDialog').showModal();
  });

  //-----------Zegar---------------------
  function formatSeconds(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  socket.on('clockUpdate', ({ white, black }) => {
    const myColor = gameState.myColor;

    const myTime = (myColor === 'white') ? white : black;
    const opponentTime = (myColor === 'white') ? black : white;

    document.getElementById('player-clock').textContent = formatSeconds(myTime);
    document.getElementById('opponent-clock').textContent = formatSeconds(opponentTime);
  });


  function updateClocks(isMyTurn) {
    const playerClock = document.getElementById('player-clock');
    const opponentClock = document.getElementById('opponent-clock');
    console.log("Kolor tury:" + isMyTurn);
    if (isMyTurn) {
      playerClock.classList.add('active');
      playerClock.classList.remove('inactive');
      opponentClock.classList.add('inactive');
      opponentClock.classList.remove('active');
    } else {
      playerClock.classList.add('inactive');
      playerClock.classList.remove('active');
      opponentClock.classList.add('active');
      opponentClock.classList.remove('inactive');
    }
  }




  //------------------------------------------
  function requestRematch() {
    socket.emit('rematch_offer');
    const buttonsDiv = document.getElementById('victoryButtons');
    buttonsDiv.innerHTML = "<p>Oczekiwanie na przeciwnika...</p>";
  }
  window.requestRematch = requestRematch;

  function closeVictoryDialog() {
    document.getElementById('victoryDialog').close();
  }
  window.closeVictoryDialog = closeVictoryDialog;

  function restartGame() {
    document.getElementById('victoryDialog').close();
    location.reload(); // tymczasowe rozwiązanie, możesz wysłać emit do serwera jeśli masz logikę nowej gry
  }
  window.restartGame = restartGame;



  socket.on('rematch_offer', ({ newRoomId }) => {
    document.getElementById('rematchDialog').data = newRoomId;
    document.getElementById('rematchDialog').showModal();
    // const accept = confirm('Przeciwnik proponuje rewanż. Chcesz zagrać ponownie?');
    // if (accept) {
    //   console.log(`Accepting rematch in room: ${newRoomId}`);
    //   socket.emit('rematch_accept', { newRoomId });
    // } else {
    //   console.log(`Declining rematch in room: ${newRoomId}`);
    //   socket.emit('rematch_decline', { newRoomId });
    // }
  });

  function acceptRematch() {
    let newRoomId = document.getElementById('rematchDialog').data; // Pobierz ID z dialogu
    socket.emit('rematch_accept', { newRoomId });
    document.getElementById('rematchDialog').close();
  }
  window.acceptRematch = acceptRematch;

  function declineRematch() {
    let newRoomId = document.getElementById('rematchDialog').data; // Pobierz ID z dialogu
    socket.emit('rematch_decline', { newRoomId });
    document.getElementById('rematchDialog').close();
    //closeVictoryDialog();
  }
  window.declineRematch = declineRematch;



  // socket.on('rematch_declined', () => {
  //   document.getElementById('victoryDialog').close();
  //   alert('Przeciwnik odrzucił rewanż.');
  // });
  socket.on('rematch_declined', () => {
    const btns = document.getElementById('victoryButtons');
    btns.innerHTML = '<p>Przeciwnik odrzucił rewanż.</p>';
  });

  socket.on('playerLeft', () => {
    alert('Przeciwnik opuścił grę.');
    location.href = '/';
  });
}