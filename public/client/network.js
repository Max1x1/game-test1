//import { reviveFigure } from './client.js'; // lub z utils.js
import { renderBoard } from './ui.js';
import { gameState } from './gameState.js';

export function setupNetwork(socket, gameState, handleCellClick, reviveFigure) {
  socket.emit('joinGame', gameState.nick);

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
    gameState.myColor = gameState.symbol;
    gameState.cennik = data.cennik || {};
    gameState.diamonds = data.diamonds || [];
    gameState.gameMap = data.gameMap || [];
    gameState.gameMapWidth = data.gameMapWidth;
    gameState.gameMapHeight = data.gameMapHeight;
    console.log('Game map initialized:', gameState.gameMap);

    document.getElementById('status').innerText = gameState.myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
    document.getElementById('opponent').innerText = `${gameState.opponent}`;
    document.getElementById('coin-count').textContent = gameState.coins;

    //Reset UI
    document.getElementById('victoryDialog').close(); //Zamknij okno modalne

    const btns = document.getElementById('victoryButtons');
    btns.innerHTML = '<button onclick="requestRematch()">Zaproponuj rewanż</button>';

    //=-------------------------------------------
    renderBoard(gameState, handleCellClick);
  });

  socket.on('updateGame', ({ figures, turnId, coins, diamonds }) => {
    gameState.figures = figures.map(reviveFigure);
    gameState.currentTurn = turnId;
    gameState.myTurn = turnId === gameState.myId;
    gameState.coins = coins;
    gameState.diamonds = diamonds;

    document.getElementById('status').innerText = gameState.myTurn ? 'Twoja tura!' : 'Tura przeciwnika';
    document.getElementById('coin-count').textContent = gameState.coins;

    renderBoard(gameState, handleCellClick);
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