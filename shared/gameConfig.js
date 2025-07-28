const gameConfig = {
    gameMap: [
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "stairs"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "hill"}, {type: "hill"}, {type: "hill"}, {type: "hill"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "hill"}, {type: "hill"}, {type: "hill"}, {type: "hill"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "hill"}, {type: "hill"}, {type: "hill"}, {type: "hill"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "stairs"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
        [{type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}, {type: "grass"}],
    ],
    gameMapWidth: 8,
    gameMapHeight: 11,


    startingCoins: 10,
    coinsPerTurn: 2,
    cennik: {
        unit: 3,
        archer: 7,
        knight: 10
    },
    diamonds: [
        { x: 2, y: 5, value: 10 },
        { x: 5, y: 5, value: 10 },
    ],
    spawnZones: {
        white: [
            { x: 2, y: 9 }, { x: 3, y: 9 }, { x: 4, y: 9 },
            { x: 2, y: 10 }, { x: 3, y: 10 }, { x: 4, y: 10 },
        ],
        black: [
            { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 },
            { x: 2, y: 1 }, { x: 3, y: 1 }, { x: 4, y: 1 },
        ]
    },
    initialFigures: [
        { type: 'king', color: 'white', x: 2, y: 10 },
        { type: 'king', color: 'black', x: 2, y: 0 },
        //{ type: 'king', color: 'white', x: 2, y: 6 },
        //{ type: 'king', color: 'black', x: 2, y: 5 },
        { type: 'unit', color: 'white', x: 3, y: 10 },
        { type: 'unit', color: 'black', x: 3, y: 0 },
        { type: 'archer', color: 'white', x: 4, y: 10 },
        { type: 'archer', color: 'black', x: 4, y: 0 }
    ],
    clockTime: {
        white: 300, // 5 min = 300 sekund
        black: 300,
        interval: null
    }
};

module.exports = gameConfig;