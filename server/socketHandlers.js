const { Figure, King, Unit, Archer, Knight } = require('../shared/Figure');


const rooms = {};
const socketToRoom = {};



// Każde pole jako { x, y }
const spawnZones = {
  white: [
    { x: 2, y: 5 }, { x: 3, y: 5 }, { x: 4, y: 5 },
    { x: 2, y: 6 }, { x: 3, y: 6 }, { x: 4, y: 6 },
    { x: 2, y: 7 }, { x: 3, y: 7 }, { x: 4, y: 7 },
  ],
  black: [
    { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 },
    { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 },
    { x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 },
  ]
};

const cennik = {
  "unit": 3,
  "archer": 7,
  "knight": 10
}


function findAvailableRoom() {
  for (const [roomName, room] of Object.entries(rooms)) {
    if (room.players.length < 2) return roomName;
  }
  return `room_${Math.random().toString(36).substr(2, 5)}`;
}

function isEnemy(figureA, figureB) {
  return figureA && figureB && figureA.player !== figureB.player;
}

function getValidMoves(fig, x, y, board) {
  const moves = [];
  const rules = fig.movementRules || [];

  for (const { dx, dy } of rules) {
    const newX = x + dx;
    const newY = y + dy;
    if (isOnBoard(newX, newY) && !board[newY][newX]) {
      moves.push({ x: newX, y: newY });
    }
  }

  return moves;
}

function getValidAttacks(fig, x, y, board) {
  const attacks = [];
  const rules = fig.attackRules || [];

  for (const { dx, dy } of rules) {
    const newX = x + dx;
    const newY = y + dy;
    if (
      isOnBoard(newX, newY) &&
      isEnemy(fig, board[newY][newX])
    ) {
      attacks.push({ x: newX, y: newY });
    }
  }

  return attacks;
}

function checkVictory(board, currentPlayer) {
    // Znajdź, czy przeciwnik ma króla
    const opponent = currentPlayer === 'player1' ? 'player2' : 'player1';
    const opponentKingStillExists = board.some(row =>
        row.some(cell => cell.piece && cell.piece.type === 'king' && cell.piece.player === opponent)
    );
    return !opponentKingStillExists;
}



function registerSocketHandlers(io, socket) {

    socket.on('joinGame', (nick) => {
        const roomName = findAvailableRoom();
        if (!rooms[roomName]) {
            rooms[roomName] = {
                players: [],
                nicks: {},
                symbols: {},
                figures: [],
                turn: null
            };
        }

        const room = rooms[roomName];
        room.players.push(socket.id);
        room.nicks[socket.id] = nick;
        socket.join(roomName);
        socket.roomName = roomName;
        socketToRoom[socket.id] = roomName;

        socket.emit('joined', {
            nick,
            roomName,
            opponent: room.players.length === 2 ? room.nicks[room.players.find(id => id !== socket.id)] : null
        });

        if (room.players.length === 2) {
            const [id1, id2] = room.players;
            room.turn = id1;
            room.symbols[id1] = 'white';
            room.symbols[id2] = 'black';

            room.coins = {
                [id1]: 10,
                [id2]: 10
            };

            room.figures = [
                new King({ type: 'king', color: 'white', x: 2, y: 7 }),
                new King({ type: 'king', color: 'black', x: 2, y: 0 }),
                new Unit({ type: 'unit', color: 'white', x: 3, y: 7 }),
                new Unit({ type: 'unit', color: 'black', x: 3, y: 0 }),
                new Archer({ type: 'archer', color: 'white', x: 4, y: 6 }),
                new Archer({ type: 'archer', color: 'black', x: 4, y: 1 })
            ];


            const nick1 = room.nicks[id1];
            const nick2 = room.nicks[id2];

            console.log(room.nicks);

            io.to(id1).emit('startGame', {
                players: [nick1, nick2],
                opponent: nick2,
                symbols: room.symbols,
                turnId: room.turn,
                figures: room.figures,
                coins: room.coins[id1],
                spawnZone: spawnZones.white
            });

            io.to(id2).emit('startGame', {
                players: [nick1, nick2],
                opponent: nick1,
                symbols: room.symbols,
                turnId: room.turn,
                figures: room.figures,
                coins: room.coins[id2],
                spawnZone: spawnZones.black
            });
        }
    });

    socket.on('placeFigure', ({ x, y, type }) => {
        const roomId = socketToRoom[socket.id];
        const room = rooms[roomId];
        if (!room || room.turn !== socket.id) return;

        const fieldOccupied = room.figures.some(f => f.x === x && f.y === y);
        if (fieldOccupied) return;

        if (room.coins[room.turn] < cennik[type]) {
            socket.emit('error', { message: 'Nie masz wystarczającej ilości monet!' });
            return;
        }

        const color = room.symbols[socket.id];

        //----------
        const playerSpawnZone = spawnZones[color];

        // Sprawdź, czy pole (x, y) znajduje się w strefie rozstawiania gracza
        const isInSpawnZone = playerSpawnZone.some(cell => cell.x === x && cell.y === y);
        if (!isInSpawnZone) return; // niedozwolone pole
        //---------

        room.coins[room.turn] -= cennik[type]; // Odejmij cenę jednostki

        switch (type) {
            case 'unit':
                room.figures.push(new Unit({ type, color, x, y }));
                //console.log(Unit.movementRules);
                break;
            case 'knight':
                room.figures.push(new Knight({ type, color, x, y }));
                break;
            case 'archer':
                room.figures.push(new Archer({ type, color, x, y }));
                break;
        }

        const [id1, id2] = room.players;
        room.turn = (socket.id === id1) ? id2 : id1;

        // Dodaj 2 monety danemu graczowi
        room.coins[room.turn] += 2;

        io.to(id1).emit('updateGame', {
            figures: room.figures,
            turnId: room.turn,
            coins: room.coins[id1]
        });
        io.to(id2).emit('updateGame', {
            figures: room.figures,
            turnId: room.turn,
            coins: room.coins[id2]
        });
    });

    socket.on('moveFigure', ({ fromX, fromY, toX, toY }) => {
        const roomId = socketToRoom[socket.id];
        const room = rooms[roomId];
        if (!room || room.turn !== socket.id) return;

        const figure = room.figures.find(f => f.x === fromX && f.y === fromY);
        if (!figure || room.symbols[socket.id] !== figure.color) return;

        //const rules = figure.constructor.movementRules || [];
        const rules = figure.getPossibleMoves() || [];
        const dx = toX - fromX;
        const dy = toY - fromY;
        const validMove = rules.some(rule => rule.dx === dx && rule.dy === dy);

        if (!validMove) return;

        const occupied = room.figures.some(f => f.x === toX && f.y === toY);
        if (occupied) return;

        // Ruch figury
        figure.x = toX;
        figure.y = toY;

        // Zmiana tury
        const [id1, id2] = room.players;
        room.turn = socket.id === id1 ? id2 : id1;

        // Dodaj 2 monety danemu graczowi
        room.coins[room.turn] += 2;

        io.to(id1).emit('updateGame', {
            figures: room.figures,
            turnId: room.turn,
            coins: room.coins[id1]
        });
        io.to(id2).emit('updateGame', {
            figures: room.figures,
            turnId: room.turn,
            coins: room.coins[id2]
        });
    });

    socket.on('attackFigure', ({ fromX, fromY, toX, toY }) => {
        const roomId = socketToRoom[socket.id];
        const room = rooms[roomId];
        if (!room || room.turn !== socket.id) return;

        const attacker = room.figures.find(f => f.x === fromX && f.y === fromY);
        if (!attacker || room.symbols[socket.id] !== attacker.color) return;

        const dx = toX - fromX;
        const dy = toY - fromY;

        //const rules = attacker.constructor.attackRules || [];
        const rules = attacker.getPossibleAttacks() || [];
        const validAttack = rules.some(rule => rule.dx === dx && rule.dy === dy);
        if (!validAttack) return;

        const target = room.figures.find(f => f.x === toX && f.y === toY);
        if (!target || target.color === attacker.color) return;

        // Usuń cel z planszy
        room.figures = room.figures.filter(f => !(f.x === toX && f.y === toY));

        // Przesuń atakującą figurę na miejsce celu (opcjonalnie — jak w szachach)
        if (attacker.type !== 'archer') {
            attacker.x = toX;
            attacker.y = toY;
        }

        // Zmiana tury
        const [id1, id2] = room.players;
        room.turn = socket.id === id1 ? id2 : id1;

        // Dodaj 2 monety danemu graczowi
        room.coins[room.turn] += 2;

        io.to(id1).emit('updateGame', {
            figures: room.figures,
            turnId: room.turn,
            coins: room.coins[id1]
        });
        io.to(id2).emit('updateGame', {
            figures: room.figures,
            turnId: room.turn,
            coins: room.coins[id2]
        });

        // Sprawdź warunek zwycięstwa
        if (target.type === 'king') {
            io.to(room.players[0]).emit('victory', {
                winner: room.nicks[socket.id],
                message: `${room.nicks[socket.id]} wygrał, pokonując króla przeciwnika!`
            });
            io.to(room.players[1]).emit('victory', {
                winner: room.nicks[socket.id],
                message: `${room.nicks[socket.id]} wygrał, pokonując króla przeciwnika!`
            });
            delete rooms[roomId];
            return;
        }
    });



    socket.on('disconnect', () => {
        const room = rooms[socket.roomName];
        if (room) {
            io.to(socket.roomName).emit('playerLeft');
            delete rooms[socket.roomName];
        }
    });



}

module.exports = registerSocketHandlers;