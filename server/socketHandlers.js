const { Figure, King, Unit, Archer, Knight } = require('../shared/Figure');
const { diamonds, gameMap, basesZones } = require('../shared/gameConfig');
const { getLegalMoves, getLegalAttacks } = require('../shared/gameLogic');
const GameRoom = require('./GameRoom');

const rooms = {}; // { roomId: GameRoom }

const socketToRoom = {};
const reservedRematchRooms = {}; // <-- PRZENIEŚ TUTAJ!

function findAvailableRoom() {
    for (const [roomName, room] of Object.entries(rooms)) {
        if (!room.isPrivate && room.players.length < 2) {
            return roomName;
        }
    }
    return `room_${Math.random().toString(36).substr(2, 5)}`;
}

function findRoomOfPlayer(socketId) {
    return socketToRoom[socketId];
}



function registerSocketHandlers(io, socket) {

    socket.on('joinGame', ({ nick, roomId }) => {
        let roomName;

        if (roomId) {
            // Tryb prywatny – korzystamy z podanego roomId
            roomName = roomId;
        } else {
            console.log("Nie podano roomId, szukam dostępnego pokoju...");
            // Tryb szybki – dobieramy wolny pokój
            roomName = findAvailableRoom();
        }

        if (!rooms[roomName]) {
            // Nowy pokój
            rooms[roomName] = {
                players: [],
                nicks: {},
                isPrivate: !!roomId
            };
        }

        const room = rooms[roomName];

        // Jeśli pokój prywatny i jest już pełny – odrzucamy
        if (room.isPrivate && room.players.length >= 2) {
            socket.emit('roomFull');
            return;
        }

        //const room = rooms[roomName];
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
            const nick1 = room.nicks[id1];
            const nick2 = room.nicks[id2];

            // Zamieniamy tymczasowy obiekt na instancję GameRoom
            rooms[roomName] = new GameRoom(io, id1, id2, nick1, nick2);

            // Dalej możesz wysyłać startGame jak wcześniej, tylko pobieraj dane z rooms[roomName]
            const gameRoom = rooms[roomName];

            io.to(id1).emit('startGame', {
                players: [nick1, nick2],
                opponent: nick2,
                symbols: gameRoom.symbols,
                turnId: gameRoom.turn,
                figures: gameRoom.figures,
                coins: gameRoom.coins[id1],
                spawnZone: gameRoom.spawnZones.white,
                enemySpawnZone: gameRoom.spawnZones.black,
                basesZones: gameRoom.basesZones,
                cennik: gameRoom.cennik || {},
                diamonds: gameRoom.diamonds || [],
                mines: gameRoom.mines || [],
                expectedIncome: gameRoom.calculateExpectedIncome(id1),
                gameMap: gameRoom.gameMap,
                gameMapWidth: gameRoom.gameMapWidth,
                gameMapHeight: gameRoom.gameMapHeight
            });

            io.to(id2).emit('startGame', {
                players: [nick1, nick2],
                opponent: nick1,
                symbols: gameRoom.symbols,
                turnId: gameRoom.turn,
                figures: gameRoom.figures,
                coins: gameRoom.coins[id2],
                spawnZone: gameRoom.spawnZones.black,
                enemySpawnZone: gameRoom.spawnZones.white,
                basesZones: gameRoom.basesZones,
                cennik: gameRoom.cennik || {},
                diamonds: gameRoom.diamonds || [],
                mines: gameRoom.mines || [],
                expectedIncome: gameRoom.calculateExpectedIncome(id2),
                gameMap: gameRoom.gameMap,
                gameMapWidth: gameRoom.gameMapWidth,
                gameMapHeight: gameRoom.gameMapHeight
            });

            //Rozpoczęcie zegara:
            gameRoom.startClock();
        }
    });

    socket.on('placeFigure', ({ x, y, type }) => {
        const roomId = socketToRoom[socket.id];
        const gameRoom = rooms[roomId];
        if (!gameRoom) return;

        if (gameRoom.ended) {
            socket.emit('error', { message: 'Gra już się zakończyła. Nie możesz wykonać ruchu.' });
            return;
        }

        const result = gameRoom.placeFigure(socket.id, x, y, type);
        if (!result.success) {
            if (result.error === 'noMoney') {
                socket.emit('error', { message: 'Nie masz wystarczającej ilości monet!' });
            }
            // Możesz dodać obsługę innych błędów
            return;
        }
        //LastMove update
        gameRoom.lastMove = { from: null, to: { x, y } };

        const [id1, id2] = gameRoom.players;
        io.to(id1).emit('updateGame', {
            figures: gameRoom.figures,
            turnId: gameRoom.turn,
            coins: gameRoom.coins[id1],
            diamonds: gameRoom.diamonds || [],
            mines: gameRoom.mines || [],
            expectedIncome: gameRoom.calculateExpectedIncome(id1),
            basesZones: gameRoom.basesZones,
            lastMove: gameRoom.lastMove
        });
        io.to(id2).emit('updateGame', {
            figures: gameRoom.figures,
            turnId: gameRoom.turn,
            coins: gameRoom.coins[id2],
            diamonds: gameRoom.diamonds || [],
            mines: gameRoom.mines || [],
            expectedIncome: gameRoom.calculateExpectedIncome(id2),
            basesZones: gameRoom.basesZones,
            lastMove: gameRoom.lastMove
        });
    });

    socket.on('moveFigure', ({ fromX, fromY, toX, toY }) => {
        const roomId = socketToRoom[socket.id];
        const gameRoom = rooms[roomId];
        if (!gameRoom) return;

        if (gameRoom.ended) {
            socket.emit('error', { message: 'Gra już się zakończyła. Nie możesz wykonać ruchu.' });
            return;
        }

        const ok = gameRoom.moveFigure(socket.id, fromX, fromY, toX, toY);
        if (!ok) return;

        //LastMove update
        gameRoom.lastMove = { from: { x: fromX, y: fromY }, to: { x: toX, y: toY } };

        // Teraz updateGame:
        const [id1, id2] = gameRoom.players;
        io.to(id1).emit('updateGame', {
            figures: gameRoom.figures,
            turnId: gameRoom.turn,
            coins: gameRoom.coins[id1],
            diamonds: gameRoom.diamonds || [],
            mines: gameRoom.mines || [],
            expectedIncome: gameRoom.calculateExpectedIncome(id1),
            basesZones: gameRoom.basesZones,
            lastMove: gameRoom.lastMove
        });
        io.to(id2).emit('updateGame', {
            figures: gameRoom.figures,
            turnId: gameRoom.turn,
            coins: gameRoom.coins[id2],
            diamonds: gameRoom.diamonds || [],
            mines: gameRoom.mines || [],
            expectedIncome: gameRoom.calculateExpectedIncome(id2),
            basesZones: gameRoom.basesZones,
            lastMove: gameRoom.lastMove
        });
    });

    socket.on('attackFigure', ({ fromX, fromY, toX, toY }) => {
        const roomId = socketToRoom[socket.id];
        const gameRoom = rooms[roomId];
        if (!gameRoom) return;

        if (gameRoom.ended) {
            socket.emit('error', { message: 'Gra już się zakończyła. Nie możesz wykonać ruchu.' });
            return;
        }

        const result = gameRoom.attackFigure(socket.id, fromX, fromY, toX, toY);
        if (!result) return;

        //LastMove update
        gameRoom.lastMove = { from: { x: fromX, y: fromY }, to: { x: toX, y: toY } };

        const [id1, id2] = gameRoom.players;
        io.to(id1).emit('updateGame', {
            figures: gameRoom.figures,
            turnId: gameRoom.turn,
            coins: gameRoom.coins[id1],
            diamonds: gameRoom.diamonds || [],
            mines: gameRoom.mines || [],
            expectedIncome: gameRoom.calculateExpectedIncome(id1) || 0,
            basesZones: gameRoom.basesZones,
            lastMove: gameRoom.lastMove
        });
        io.to(id2).emit('updateGame', {
            figures: gameRoom.figures,
            turnId: gameRoom.turn,
            coins: gameRoom.coins[id2],
            diamonds: gameRoom.diamonds || [],
            mines: gameRoom.mines || [],
            expectedIncome: gameRoom.calculateExpectedIncome(id2) || 0,
            basesZones: gameRoom.basesZones,
            lastMove: gameRoom.lastMove
        });

        // Sprawdzenie zwycięstwa
        if (result === 'victory') {
            io.to(id1).emit('victory', {
                winner: gameRoom.nicks[socket.id],
                message: `${gameRoom.nicks[socket.id]} wygrał, pokonując króla przeciwnika!`
            });
            io.to(id2).emit('victory', {
                winner: gameRoom.nicks[socket.id],
                message: `${gameRoom.nicks[socket.id]} wygrał, pokonując króla przeciwnika!`
            });
            //delete rooms[roomId];
            gameRoom.ended = true;
            gameRoom.stopClock();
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


    socket.on('rematch_offer', () => {
        const oldRoomId = socketToRoom[socket.id];
        const oldRoom = rooms[oldRoomId];
        if (oldRoom && typeof oldRoom.stopClock === 'function') {
            oldRoom.stopClock(); // ZATRZYMAJ POPRZEDNI ZEGAR
        }
        if (!oldRoom) return;

        const opponentId = oldRoom.players.find(id => id !== socket.id);
        if (!opponentId) return;

        const newRoomId = `rematch_${Math.random().toString(36).substr(2, 6)}`;
        console.log("Id nowego pokoju: " + newRoomId)
        reservedRematchRooms[newRoomId] = [socket.id, opponentId];

        //socket.emit('rematch_offer_sent');
        console.log("Wysyłam ofertę rewanżu do przeciwnika: " + opponentId);
        io.to(opponentId).emit('rematch_offer', { newRoomId });
    });

    socket.on('rematch_accept', ({ newRoomId }) => {

        console.log("Odbieram akceptację rewanżu w pokoju: " + newRoomId);
        // Sprawdź, czy nowy pokój istnieje i czy socket jest w parze
        //console.log("Zarezerwowany pokoj: " + newRoomId)
        //const room = rooms[newRoomId];
        //console.log(room); //wypisuje undefined, bo nie ma takiego pokoju
        //----------------------------------------

        // Sprawdź, czy para graczy jest zarezerwowana
        const pair = reservedRematchRooms[newRoomId];
        if (!pair || !pair.includes(socket.id)) return;

        const [id1, id2] = pair;
        const nick1 = rooms[socketToRoom[id1]].nicks[id1];
        const nick2 = rooms[socketToRoom[id2]].nicks[id2];

        console.log("Tworzymy nowy pokój rewanżowy: " + newRoomId);
        // Tworzymy nowy pokój rewanżowy
        const newRoom = new GameRoom(io, id1, id2, nick1, nick2);
        rooms[newRoomId] = newRoom;

        // Zaktualizuj przypisanie socketów do nowego pokoju
        socketToRoom[id1] = newRoomId;
        socketToRoom[id2] = newRoomId;

        io.sockets.sockets.get(id1)?.join(newRoomId);
        io.sockets.sockets.get(id2)?.join(newRoomId);

        io.to(id1).emit('startGame', {
            players: [nick1, nick2],
            opponent: nick2,
            symbols: newRoom.symbols,
            turnId: newRoom.turn,
            figures: newRoom.figures,
            coins: newRoom.coins[id1],
            spawnZone: newRoom.spawnZones.white,
            enemySpawnZone: newRoom.spawnZones.black,
            basesZones: newRoom.basesZones,
            cennik: newRoom.cennik || {},
            diamonds: newRoom.diamonds || [],
            mines: newRoom.mines || [],
            expectedIncome: newRoom.calculateExpectedIncome(id1) || 0,
            gameMap: newRoom.gameMap,
            gameMapWidth: newRoom.gameMapWidth,
            gameMapHeight: newRoom.gameMapHeight
        });

        io.to(id2).emit('startGame', {
            players: [nick1, nick2],
            opponent: nick1,
            symbols: newRoom.symbols,
            turnId: newRoom.turn,
            figures: newRoom.figures,
            coins: newRoom.coins[id2],
            spawnZone: newRoom.spawnZones.black,
            enemySpawnZone: newRoom.spawnZones.white,
            basesZones: newRoom.basesZones,
            cennik: newRoom.cennik || {},
            diamonds: newRoom.diamonds || [],
            mines: newRoom.mines || [],
            expectedIncome: newRoom.calculateExpectedIncome(id2) || 0,
            gameMap: newRoom.gameMap,
            gameMapWidth: newRoom.gameMapWidth,
            gameMapHeight: newRoom.gameMapHeight
        });

        //Rozpoczęcie zegara w nowym pokoju

        newRoom.startClock();

        delete reservedRematchRooms[newRoomId];
    });

    socket.on('rematch_decline', ({ newRoomId }) => {
        const pair = reservedRematchRooms[newRoomId];
        if (!pair || !pair.includes(socket.id)) return;

        const opponentId = pair.find(id => id !== socket.id);
        if (opponentId) {
            io.to(opponentId).emit('rematch_declined');
        }

        delete reservedRematchRooms[newRoomId];
    });


}

module.exports = registerSocketHandlers;