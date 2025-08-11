const { King, Unit, Archer, Knight } = require('../shared/Figure');
const { getLegalMoves, getLegalAttacks } = require('../shared/gameLogic');
const gameConfig = require('../shared/gameConfig');
//import { gameConfig } from '../shared/gameConfig';

class GameRoom {
    constructor(io, id1, id2, nick1, nick2) {
        this.io = io;
        this.players = [id1, id2];
        this.nicks = { [id1]: nick1, [id2]: nick2 };
        this.symbols = { [id1]: 'white', [id2]: 'black' };
        this.turn = id1;
        this.coins = { [id1]: gameConfig.startingCoins, [id2]: gameConfig.startingCoins };
        this.cennik = gameConfig.cennik;
        this.spawnZones = gameConfig.spawnZones;
        this.basesZones = JSON.parse(JSON.stringify(gameConfig.basesZones));;

        this.coinsPerTurn = gameConfig.coinsPerTurn;
        this.coinsPerMine = gameConfig.coinsPerMine;
        this.ended = false;
        this.diamonds = gameConfig.diamonds.map(d => ({ ...d }));
        this.mines = gameConfig.mines.map(m => ({ ...m }));

        //Odczyt mapy z gameConfig
        this.gameMap = gameConfig.gameMap.map(row => row.map(cell => ({ ...cell })));
        this.gameMapWidth = gameConfig.gameMapWidth;
        this.gameMapHeight = gameConfig.gameMapHeight;
        this.clockTime = { ...gameConfig.clockTime };
        this.lastMove = { from: null, to: null };

        // Tworzenie początkowych figur na podstawie configa:
        this.figures = gameConfig.initialFigures.map(fig => {
            switch (fig.type) {
                case 'king': return new King(fig);
                case 'unit': return new Unit(fig);
                case 'archer': return new Archer(fig);
                case 'knight': return new Knight(fig);
                default: return null;
            }
        }).filter(Boolean);
    }

    startClock() {
        clearInterval(this.clockTime.interval); // zatrzymaj stary jeśli istnieje
        this.clockTime.white = gameConfig.clockTime.white; // resetuj czas
        this.clockTime.black = gameConfig.clockTime.black; // resetuj czas
        this.clockTime.interval = null; // upewnij się, że nie ma aktywnego interwału

        this.clockTime.interval = setInterval(() => {
            const currentColor = this.symbols[this.turn];
            this.clockTime[currentColor]--;

            //console.log(`Czas gracza ${currentColor}: ${this.clockTime[currentColor]} sekund`);

            // Wysłanie aktualnego czasu do obu graczy
            this.players.forEach(playerId => {
                this.io.to(playerId).emit('clockUpdate', {
                    white: this.clockTime.white,
                    black: this.clockTime.black,
                    active: currentColor
                });
            });

            if (this.clockTime[currentColor] <= 0) {
                clearInterval(this.clockTime.interval);
                this.endGameDueToTimeout(currentColor);
            }
        }, 1000);
    }

    stopClock() {
        console.log("Zatrzymywanie zegara");
        if (this.clockTime) {
            clearInterval(this.clockTime.interval);
            this.clockTime.interval = null;
            this.clockTime.white = gameConfig.clockTime.white; // resetuj czas
            this.clockTime.black = gameConfig.clockTime.black; // resetuj czas
        }
    }



    endGameDueToTimeout(loserColor) {
        const loserId = this.players.find(id => this.symbols[id] === loserColor);
        const winnerId = this.getOpponentId(loserId);
        const winnerNick = this.nicks[winnerId];

        this.io.to(this.players[0]).emit('victory', {
            winner: winnerNick,
            message: `${winnerNick} wygrał przez upływ czasu przeciwnika.`
        });

        this.io.to(this.players[1]).emit('victory', {
            winner: winnerNick,
            message: `${winnerNick} wygrał przez upływ czasu przeciwnika.`
        });

        this.ended = true;
        this.stopClock();
        return 'victory';
    }




    getOpponentId(playerId) {
        return this.players.find(id => id !== playerId);
    }


    collectFromMines() {
        let playerColor = this.symbols[this.turn]; // np. "white" lub "black"
        let ownedMines = this.mines.filter(m => m.owner === playerColor).length;
        this.coins[this.turn] += (ownedMines * this.coinsPerMine);
        //console.log(`${playerColor} posiada ${ownedMines} kopalni`);
    }

    calculateExpectedIncome(id) {
        let playerColor = this.symbols[id]; // np. "white" lub "black"
        let ownedMines = this.mines.filter(m => m.owner === playerColor).length;
        return (this.coinsPerTurn + (ownedMines * this.coinsPerMine));
    }

    checkAllZonesForConquest() {
        for (const zone of this.basesZones) {
            const playersPresent = new Set();

            for (const tile of zone.tiles) {
                for (const fig of this.figures) {
                    if (fig.x === tile.x && fig.y === tile.y) {
                        playersPresent.add(fig.color);
                    }
                }
            }

            if (playersPresent.size === 1) {
                const solePlayer = [...playersPresent][0];
                if (zone.owner !== solePlayer) {
                    zone.owner = solePlayer;
                    console.log(`Strefa zdobyta przez ${solePlayer}`);
                }
            }
        }
    }



    // Dodaj tu metody do obsługi ruchów, ataków, kupowania itd.
    moveFigure(socketId, fromX, fromY, toX, toY) {
        if (this.turn !== socketId) return false;
        const figure = this.figures.find(f => f.x === fromX && f.y === fromY);
        if (!figure || this.symbols[socketId] !== figure.color) return false;
        const legalMoves = getLegalMoves(figure, this.figures, this.gameMap);
        //console.log("MoveFigure mapa: ", this.gameMap);
        const isLegal = legalMoves.some(move => move.x === toX && move.y === toY);
        if (!isLegal) return false;
        figure.x = toX;
        figure.y = toY;


        //Sprawdź, czy pionek stanął na kopalni
        const mineIndex = this.mines.findIndex(m => m.x === toX && m.y === toY);
        if (mineIndex !== -1) {
            this.mines[mineIndex].owner = figure.color;
        }

        // Sprawdź, czy pionek stanął na diamencie
        const diamondIndex = this.diamonds.findIndex(d => d.x === toX && d.y === toY);
        if (diamondIndex !== -1) {
            // Usuń diament i dodaj 10 monet graczowi
            this.diamonds.splice(diamondIndex, 1);
            this.coins[socketId] += 10;
        }

        this.checkAllZonesForConquest();

        this.turn = this.getOpponentId(socketId);
        this.coins[this.turn] += this.coinsPerTurn;
        this.collectFromMines();
        return true;
    }

    attackFigure(socketId, fromX, fromY, toX, toY) {
        if (this.turn !== socketId) return false;
        const attacker = this.figures.find(f => f.x === fromX && f.y === fromY);
        if (!attacker || this.symbols[socketId] !== attacker.color) return false;
        const legalAttacks = getLegalAttacks(attacker, this.figures, this.gameMap);
        const isLegal = legalAttacks.some(a => a.x === toX && a.y === toY);
        if (!isLegal) return false;
        const target = this.figures.find(f => f.x === toX && f.y === toY);
        if (!target || target.color === attacker.color) return false;
        this.figures = this.figures.filter(f => !(f.x === toX && f.y === toY));
        if (attacker.type !== 'archer') {
            attacker.x = toX;
            attacker.y = toY;
        }

        //Sprawdź, czy pionek stanął na kopalni
        const mineIndex = this.mines.findIndex(m => m.x === toX && m.y === toY);
        if (mineIndex !== -1 && attacker.type !== 'archer') {
            this.mines[mineIndex].owner = attacker.color;
        }

        this.checkAllZonesForConquest();

        this.turn = this.getOpponentId(socketId);
        this.coins[this.turn] += this.coinsPerTurn;
        this.collectFromMines();
        return target.type === 'king' ? 'victory' : true;
    }

    // Dodaj kolejne metody np. placeFigure, buyFigure, sprawdzanie zwycięstwa itd.
    placeFigure(socketId, x, y, type) {
        if (this.turn !== socketId) return { success: false, error: 'notYourTurn' };

        const fieldOccupied = this.figures.some(f => f.x === x && f.y === y);
        if (fieldOccupied) return { success: false, error: 'occupied' };

        if (this.coins[this.turn] < this.cennik[type]) return { success: false, error: 'noMoney' };

        const color = this.symbols[socketId];
        const playerSpawnZone = this.spawnZones[color];
        //const isInSpawnZone = playerSpawnZone.some(cell => cell.x === x && cell.y === y);
        const isInSpawnZone =
            playerSpawnZone.some(cell => cell.x === x && cell.y === y) ||
            this.basesZones.some(zone =>
                zone.owner === color &&
                zone.tiles.some(tile => tile.x === x && tile.y === y)
            );
        if (!isInSpawnZone) return { success: false, error: 'notInSpawnZone' };

        this.coins[this.turn] -= this.cennik[type];

        switch (type) {
            case 'unit':
                this.figures.push(new Unit({ type, color, x, y }));
                break;
            case 'knight':
                this.figures.push(new Knight({ type, color, x, y }));
                break;
            case 'archer':
                this.figures.push(new Archer({ type, color, x, y }));
                break;
            default:
                return { success: false, error: 'unknownType' };
        }

        // Sprawdź, czy pionek stanął na diamencie
        const diamondIndex = this.diamonds.findIndex(d => d.x === x && d.y === y);
        if (diamondIndex !== -1) {
            // Usuń diament i dodaj 10 monet graczowi
            this.diamonds.splice(diamondIndex, 1);
            this.coins[socketId] += 10;
        }

        // Zmień turę
        const [id1, id2] = this.players;
        this.turn = (socketId === id1) ? id2 : id1;
        this.coins[this.turn] += this.coinsPerTurn;
        this.collectFromMines();
        return { success: true };
    }
}

module.exports = GameRoom;