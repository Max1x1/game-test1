const { Figure, King, Unit, Archer, Knight } = require('../shared/Figure');
const { diamonds, gameMap, basesZones } = require('../shared/gameConfig');
const { getLegalMoves, getLegalAttacks } = require('../shared/gameLogic');
const GameRoom = require('./GameRoom');
const GameController = require('./GameController');

const rooms = {}; // { roomId: GameRoom }

const socketToRoom = {};
const reservedRematchRooms = {}; // <-- PRZENIEŚ TUTAJ!

function findAvailableRoom() {
    for (const [roomName, room] of Object.entries(rooms)) {
        if (!room.players) continue;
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

    socket.on('joinGame', ({ nick, roomId, bot }) => {
        let roomName = roomId || findAvailableRoom();

        if (bot) {
            // Tryb z botem: twórz pokój tylko dla jednego gracza
            const botId = 'BOT_' + Math.random().toString(36).substr(2, 6);
            const botNick = 'Bot';
            rooms[roomName] = new GameController(io, [socket.id, botId], [nick, botNick], true); // true = isBot
            socket.join(roomName);
            socket.roomName = roomName;
            socketToRoom[socket.id] = roomName;

            // Wyślij info do gracza
            socket.emit('joined', {
                nick,
                roomName,
                opponent: botNick
            });

            // Start gry od razu
            rooms[roomName].handleStart();
            rooms[roomName].startClock();
            return;
        }


        /*-----------*/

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

        // socket.emit('joined', {
        //     nick,
        //     roomName,
        //     opponent: room.players.length === 2 ? room.nicks[room.players.find(id => id !== socket.id)] : null
        // });

        if (room.players.length === 2) {
            const [id1, id2] = room.players;
            const nick1 = room.nicks[id1];
            const nick2 = room.nicks[id2];

            // Zamieniamy tymczasowy obiekt na instancję GameController
            // const isBot = false; // lub true, jeśli tryb bot

            // LOSOWANIE KOLEJNOŚCI!
            const order = Math.random() < 0.5
                ? [[id1, id2], [nick1, nick2]]
                : [[id2, id1], [nick2, nick1]];

            rooms[roomName] = new GameController(io, order[0], order[1], false);

            // Dalej możesz wysyłać startGame jak wcześniej, tylko pobieraj dane z rooms[roomName]
            io.to(order[0][0]).emit('joined', {
                nick: order[1][0],
                roomName,
                opponent: order[1][1]
            });
            io.to(order[0][1]).emit('joined', {
                nick: order[1][1],
                roomName,
                opponent: order[1][0]
            });

            rooms[roomName].handleStart();
            rooms[roomName].startClock();
        }
    });


    socket.on('moveFigure', ({ fromX, fromY, toX, toY }) => {
        const roomName = socketToRoom[socket.id];
        rooms[roomName]?.handleMove(socket.id, fromX, fromY, toX, toY);
    });

    socket.on('attackFigure', ({ fromX, fromY, toX, toY }) => {
        const roomName = socketToRoom[socket.id];
        rooms[roomName]?.handleAttack(socket.id, fromX, fromY, toX, toY);
    });

    socket.on('placeFigure', ({ x, y, type }) => {
        const roomName = socketToRoom[socket.id];
        rooms[roomName]?.handlePlaceFigure(socket.id, type, x, y);
    });


    socket.on('disconnect', () => {
        const roomName = socketToRoom[socket.id];
        const room = rooms[roomName];
        if (room) {
            io.to(roomName).emit('playerLeft');
            delete rooms[roomName];
        }
        delete socketToRoom[socket.id];
    });



    socket.on('rematch_offer', () => {
        const oldRoomId = socketToRoom[socket.id];
        const oldController = rooms[oldRoomId];
        if (!oldController) return;
        if (typeof oldController.stopClock === 'function') oldController.stopClock();

        // Pobierz players i nicks z GameRoom przez GameController
        const players = oldController.room ? oldController.room.players : oldController.players;
        const opponentId = players.find(id => id !== socket.id);
        if (!opponentId) return;

        const newRoomId = `rematch_${Math.random().toString(36).substr(2, 6)}`;
        reservedRematchRooms[newRoomId] = [socket.id, opponentId];

        io.to(opponentId).emit('rematch_offer', { newRoomId });
    });

    socket.on('rematch_accept', ({ newRoomId }) => {
        const pair = reservedRematchRooms[newRoomId];
        if (!pair || !pair.includes(socket.id)) return;

        // Pobierz starego GameController
        const oldController = rooms[socketToRoom[pair[0]]];
        const oldRoom = oldController.room ? oldController.room : oldController;

        // Ustal, które id było białe, a które czarne
        let whiteId, blackId, whiteNick, blackNick;
        for (const id of pair) {
            if (oldRoom.symbols[id] === 'white') {
                whiteId = id;
                whiteNick = oldRoom.nicks[id];
            } else if (oldRoom.symbols[id] === 'black') {
                blackId = id;
                blackNick = oldRoom.nicks[id];
            }
        }

        // Zamień kolory: teraz biały staje się czarnym i odwrotnie!
        const newController = new GameController(io, [blackId, whiteId], [blackNick, whiteNick]);
        rooms[newRoomId] = newController;
        socketToRoom[whiteId] = newRoomId;
        socketToRoom[blackId] = newRoomId;

        io.sockets.sockets.get(whiteId)?.join(newRoomId);
        io.sockets.sockets.get(blackId)?.join(newRoomId);

        newController.handleStart();
        newController.startClock();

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
