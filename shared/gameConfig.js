const gameConfig = {
    gameMap: [
        [{ type: "hill" }, { type: "hill" }, { type: "stairs" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "stairs" }, { type: "hill" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "hill" }, { type: "hill" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }],
        [{ type: "hill" }, { type: "stairs" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "hill" }, { type: "hill" }],
        [{ type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "stairs" }, { type: "hill" }],
        [{ type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }],
        [{ type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }, { type: "grass" }],
    ],
    gameMapWidth: 11,
    gameMapHeight: 14,


    startingCoins: 2,
    coinsPerTurn: 1,
    coinsPerMine: 1,
    cennik: {
        unit: 2,
        archer: 4,
        knight: 7
    },
    diamonds: [
        { x: 1, y: 3, value: 5 },
        { x: 9, y: 8, value: 5 },
    ],
    mines: [
        // { x: 2, y: 0, owner: null },
        { x: 1, y: 0, owner: null },
        { x: 1, y: 8, owner: null },
        { x: 9, y: 4, owner: null },
        { x: 9, y: 9, owner: null }
    ],
    spawnZones: {
        white: [
            { x: 4, y: 12 }, { x: 5, y: 12 }, { x: 6, y: 12 },
            { x: 4, y: 13 }, { x: 5, y: 13 }, { x: 6, y: 13 },
        ],
        black: [
            { x: 4, y: 0 }, { x: 5, y: 0 }, { x: 6, y: 0 },
            { x: 4, y: 1 }, { x: 5, y: 1 }, { x: 6, y: 1 },
        ]
    },
    basesZones: [
        {
            owner: null,
            tiles: [
                { x: 4, y: 6 },
                { x: 5, y: 6 },
                { x: 4, y: 7 },
                { x: 5, y: 7 }
                // { x: 4, y: 10 },
                // { x: 5, y: 10 }
            ]
        }
    ],
    initialFigures: [
        { type: 'king', color: 'white', x: 4, y: 13 },
        { type: 'king', color: 'black', x: 4, y: 0 },
        // { type: 'king', color: 'white', x: 2, y: 6 },
        // { type: 'king', color: 'black', x: 2, y: 5 },
        { type: 'unit', color: 'white', x: 5, y: 13 },
        { type: 'unit', color: 'black', x: 5, y: 0 },
        // { type: 'archer', color: 'white', x: 6, y: 13 },
        // { type: 'archer', color: 'black', x: 6, y: 0 },

        //{ type: 'knight', color: 'white', x: 3, y: 3 },

        // { type: 'knight', color: 'black', x: 4, y: 4 },
        // { type: 'knight', color: 'white', x: 4, y: 8 },
        // { type: 'archer', color: 'white', x: 5, y: 8 }
    ],
    clockTime: {
        white: 300, // 5 min = 300 sekund
        black: 300,
        interval: null
    }
};

module.exports = gameConfig;