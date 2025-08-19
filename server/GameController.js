const GameRoom = require('./GameRoom');
const { getLegalMoves, getLegalAttacks, getLegalPlacement } = require('../shared/gameLogic');

class GameController {
    static reservedRematchRooms = {}; // Przeniesione tutaj!

    constructor(io, playerSockets, nicks, isBot = false) {
        this.io = io;
        this.playerSockets = playerSockets; // Tablica z socketami graczy
        this.nicks = nicks; // Tablica z nickami graczy
        this.isBot = isBot;

        // Tworzymy instancję GameRoom dla tego kontrolera
        this.room = new GameRoom(
            this.io,
            this.playerSockets[0],
            this.playerSockets[1],
            this.nicks[0],
            this.nicks[1]
        );

        // Wygodne aliasy dla graczy
        this.id1 = this.playerSockets[0];
        this.id2 = this.playerSockets[1];
        this.nick1 = this.nicks[0];
        this.nick2 = this.nicks[1];
    }

    handleStart() {
        [this.id1, this.id2].forEach((id, idx) => {
            this.io.to(id).emit('startGame', {
                players: [this.nick1, this.nick2],
                opponent: idx === 0 ? this.nick2 : this.nick1,
                symbols: this.room.symbols,
                turnId: this.room.turn,
                figures: this.room.figures,
                coins: this.room.coins[id],
                spawnZone: idx === 0 ? this.room.spawnZones.white : this.room.spawnZones.black,
                enemySpawnZone: idx === 0 ? this.room.spawnZones.black : this.room.spawnZones.white,
                basesZones: this.room.basesZones,
                cennik: this.room.cennik || {},
                diamonds: this.room.diamonds || [],
                mines: this.room.mines || [],
                expectedIncome: this.room.calculateExpectedIncome(id),
                gameMap: this.room.gameMap,
                gameMapWidth: this.room.gameMapWidth,
                gameMapHeight: this.room.gameMapHeight
            });
        });
    }


    handleMove(playerId, fromX, fromY, toX, toY) {
        // Sprawdź czy gra trwa
        if (this.room.ended) {
            this.io.to(playerId).emit('error', { message: 'Gra już się zakończyła. Nie możesz wykonać ruchu.' });
            return;
        }

        // Wykonaj ruch
        const ok = this.room.moveFigure(playerId, fromX, fromY, toX, toY);
        if (!ok) return;

        // Zapisz ostatni ruch
        this.room.lastMove = { from: { x: fromX, y: fromY }, to: { x: toX, y: toY } };

        // Aktualizacja stanu gry dla obu graczy
        [this.id1, this.id2].forEach(id => {
            this.io.to(id).emit('updateGame', {
                figures: this.room.figures,
                turnId: this.room.turn,
                coins: this.room.coins[id],
                diamonds: this.room.diamonds || [],
                mines: this.room.mines || [],
                expectedIncome: this.room.calculateExpectedIncome(id),
                basesZones: this.room.basesZones,
                lastMove: this.room.lastMove
            });
        });

        // Jeśli jest bot i teraz jego tura:
        if (this.isBot && this.room.turn === this.playerSockets[1]) {
            setTimeout(() => this.handleBotMove(), 500); // np. po 0.5 sekundy
        }
    }

    // ...

    handleAttack(playerId, fromX, fromY, toX, toY) {
        if (this.room.ended) {
            this.io.to(playerId).emit('error', { message: 'Gra już się zakończyła. Nie możesz wykonać ruchu.' });
            return;
        }

        const result = this.room.attackFigure(playerId, fromX, fromY, toX, toY);
        if (!result) return;

        // Zapis ostatniego ruchu
        this.room.lastMove = { from: { x: fromX, y: fromY }, to: { x: toX, y: toY } };

        // Aktualizacja stanu gry dla obu graczy
        [this.id1, this.id2].forEach(id => {
            this.io.to(id).emit('updateGame', {
                figures: this.room.figures,
                turnId: this.room.turn,
                coins: this.room.coins[id],
                diamonds: this.room.diamonds || [],
                mines: this.room.mines || [],
                expectedIncome: this.room.calculateExpectedIncome(id) || 0,
                basesZones: this.room.basesZones,
                lastMove: this.room.lastMove
            });
        });

        // Sprawdzenie zwycięstwa
        if (result === 'victory') {
            [this.id1, this.id2].forEach(id => {
                this.io.to(id).emit('victory', {
                    winner: this.nicks[this.room.players.indexOf(playerId)],
                    message: `${this.nicks[this.room.players.indexOf(playerId)]} won, defeating opponent's king!`,
                });
            });
            this.room.ended = true;
            this.room.stopClock();
        }

        // Jeśli jest bot i teraz jego tura:
        if (this.isBot && this.room.turn === this.playerSockets[1] && !this.room.ended) {
            setTimeout(() => this.handleBotMove(), 500); // np. po 0.5 sekundy
        }
    }


    handlePlaceFigure(playerId, type, x, y) {
        if (this.room.ended) {
            this.io.to(playerId).emit('error', { message: 'Game has ended. You cannot make a move' });
            return;
        }

        const result = this.room.placeFigure(playerId, x, y, type);
        if (!result.success) {
            const msg = result.error === 'noMoney'
                ? 'Nie masz wystarczającej ilości monet!'
                : 'Nie udało się wykonać ruchu.';
            this.io.to(playerId).emit('error', { message: msg });
            return;
        }

        // Aktualizacja ostatniego ruchu
        this.room.lastMove = { from: null, to: { x, y } };

        // Emit update do obu graczy
        [this.id1, this.id2].forEach(id => {
            this.io.to(id).emit('updateGame', {
                figures: this.room.figures,
                turnId: this.room.turn,
                coins: this.room.coins[id],
                diamonds: this.room.diamonds || [],
                mines: this.room.mines || [],
                expectedIncome: this.room.calculateExpectedIncome(id) || 0,
                basesZones: this.room.basesZones,
                lastMove: this.room.lastMove
            });
        });

        // Jeśli jest bot i teraz jego tura:
        if (this.isBot && this.room.turn === this.playerSockets[1]) {
            setTimeout(() => this.handleBotMove(), 500); // np. po 0.5 sekundy
        }
    }

    /*Zegarki*/

    startClock() {
        this.room.startClock();
    }

    stopClock() {
        this.room.stopClock();
    }

    handleBotMove() {
        const botId = this.playerSockets[1];
        const legalMoves = [];

        const figures = this.room.figures.filter(f => f && f.color === "black");
        //console.log("Figury bota:", figures);

        for (const figure of figures) {
            const moves = getLegalMoves(figure, this.room.figures, this.room.gameMap);
            for (const move of moves) {
                legalMoves.push({
                    type: "move",
                    fromX: figure.x,
                    fromY: figure.y,
                    toX: move.x,
                    toY: move.y
                });
            }

            const attacks = getLegalAttacks(figure, this.room.figures, this.room.gameMap);
            for (const attack of attacks) {
                legalMoves.push({
                    type: "attack",
                    fromX: figure.x,
                    fromY: figure.y,
                    toX: attack.x,
                    toY: attack.y
                });
            }
        }

        // Sprawdź, czy bot może kupić nową figurę
        const legalPlacements = getLegalPlacement("black", this.room.gameMap, this.room.spawnZones.black, this.room.basesZones, this.room.figures);
        console.log("Legal placements for bot:", legalPlacements);

        let possibleTypes = [];
        if (this.room.coins[botId] >= this.room.cennik.unit) {
            possibleTypes.push("unit");
        }
        if (this.room.coins[botId] >= this.room.cennik.archer) {
            possibleTypes.push("archer");
        }
        if (this.room.coins[botId] >= this.room.cennik.knight) {
            possibleTypes.push("knight");
        }

        // Dodaj do legalMoves wszystkie możliwe "place"
        for (const type of possibleTypes) {
            for (const pos of legalPlacements) {
                legalMoves.push({
                    type: "place",
                    unitType: type,
                    toX: pos.x,
                    toY: pos.y
                });
            }
        }

        //Jeśli nie ma żadnych ruchów, bot nic nie robi
        if (legalMoves.length === 0) {
            console.log('Bot nie ma dostępnych ruchów.');
            return;
        }

        // Wylosuj jeden ruch
        const chosenMove = legalMoves[Math.floor(Math.random() * legalMoves.length)];

        // Wykonaj ruch
        switch (chosenMove.type) {
            case "move":
                this.handleMove(botId, chosenMove.fromX, chosenMove.fromY, chosenMove.toX, chosenMove.toY);
                break;
            case "attack":
                this.handleAttack(botId, chosenMove.fromX, chosenMove.fromY, chosenMove.toX, chosenMove.toY);
                break;
            case "place":
                this.handlePlaceFigure(botId, chosenMove.unitType, chosenMove.toX, chosenMove.toY);
                break;
        }
    }

}
module.exports = GameController;