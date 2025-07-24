const gameConfig = {
    startingCoins: 10,
    coinsPerTurn: 2,
    cennik: {
        unit: 3,
        archer: 7,
        knight: 10
    },
    diamonds: [
        { x: 6, y: 4, value: 10 },
        { x: 1, y: 3, value: 10 },
    ],
    spawnZones: {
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
    },
    initialFigures: [
        { type: 'king', color: 'white', x: 2, y: 7 },
        { type: 'king', color: 'black', x: 2, y: 0 },
        { type: 'unit', color: 'white', x: 3, y: 7 },
        { type: 'unit', color: 'black', x: 3, y: 0 },
        { type: 'archer', color: 'white', x: 4, y: 6 },
        { type: 'archer', color: 'black', x: 4, y: 1 }
    ]
};

module.exports = gameConfig;