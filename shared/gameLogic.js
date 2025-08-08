

// export function getLegalMoves(figure, figures, gameMap = null, boardWidth = 8, boardHeight = 11) {
//     const possibleMoves = figure.getPossibleMoves() || [];
//     function isInsideBoard(x, y) {
//         return x >= 0 && y >= 0 && y < boardHeight && x < boardWidth;
//     }

//     return possibleMoves
//         .map(({ dx, dy }) => {
//             const toX = figure.x + dx;
//             const toY = figure.y + dy;
//             if (!isInsideBoard(toX, toY)) return null;
//             const isBlocked = figures.some(f => f.x === toX && f.y === toY);
//             if (isBlocked) return null;
//             return { x: toX, y: toY };
//         })
//         .filter(Boolean);
// }
export function getLegalMoves(figure, figures, gameMap, boardWidth = 11, boardHeight = 14) {
    const possibleMoves = figure.getPossibleMoves() || [];

    function isInsideBoard(x, y) {
        return x >= 0 && y >= 0 && y < boardHeight && x < boardWidth;
    }

    return possibleMoves
        .map(({ dx, dy }) => {
            const toX = figure.x + dx;
            const toY = figure.y + dy;

            if (!isInsideBoard(toX, toY)) return null;

            const isBlocked = figures.some(f => f.x === toX && f.y === toY);
            if (isBlocked) return null;

            const fromType = gameMap[figure.y][figure.x].type;
            const toType = gameMap[toY][toX].type;

            const isLegalTransition = (
                (toType === 'grass' && (fromType === 'grass' || fromType === 'stairs')) ||
                (toType === 'hill' && (fromType === 'hill' || fromType === 'stairs')) ||
                toType === 'stairs'
            );

            if (!isLegalTransition) return null;

            return { x: toX, y: toY };
        })
        .filter(Boolean);
}




// export function getLegalAttacks(figure, figures, board = null, boardWidth = 8, boardHeight = 11) {
//     const possibleAttacks = figure.getPossibleAttacks() || [];

//     function isInsideBoard(x, y) {
//         return x >= 0 && y >= 0 && y < boardHeight && x < boardWidth;
//     }

//     return possibleAttacks
//         .map(({ dx, dy }) => {
//             const toX = figure.x + dx;
//             const toY = figure.y + dy;
//             if (!isInsideBoard(toX, toY)) return null;
//             const target = figures.find(f => f.x === toX && f.y === toY);
//             if (!target || target.color === figure.color) return null;
//             return { x: toX, y: toY };
//         })
//         .filter(Boolean);
// }
export function getLegalAttacks(figure, figures, gameMap, boardWidth = 11, boardHeight = 14) {
    const possibleAttacks = figure.getPossibleAttacks() || [];

    function isInsideBoard(x, y) {
        return x >= 0 && y >= 0 && y < boardHeight && x < boardWidth;
    }

    function terrainLevel(type) {
        switch (type) {
            case 'grass': return 1;
            case 'stairs': return 2;
            case 'hill': return 3;
            default: return 1;
        }
    }

    function terrainAt(x, y) {
        return gameMap[y]?.[x]?.type || 'grass';
    }

    const fromType = terrainAt(figure.x, figure.y);
    const fromLevel = terrainLevel(fromType);

    if (figure.type === 'archer') {
        const directions = [
            { dx: 1, dy: 0 }, // prawo
            { dx: -1, dy: 0 }, // lewo
            { dx: 0, dy: 1 }, // dół
            { dx: 0, dy: -1 }, // góra
        ];

        const result = [];

        for (const { dx, dy } of directions) {
            for (let step = 1; step <= 3; step++) {
                const toX = figure.x + dx * step;
                const toY = figure.y + dy * step;

                if (!isInsideBoard(toX, toY)) break;

                const target = figures.find(f => f.x === toX && f.y === toY);
                if (!target || target.color === figure.color) continue;

                const toType = terrainAt(toX, toY);
                const toLevel = terrainLevel(toType);

                const heightDelta = toLevel - fromLevel;
                const baseRange = 2;
                const actualRange = Math.max(1, Math.min(3, baseRange - heightDelta));

                if (step <= actualRange) {
                    result.push({ x: toX, y: toY });
                }

                break; // nie szukamy dalej po trafieniu
            }
        }

        return result;
    }

    // Reszta jednostek – standardowe zasady
    return possibleAttacks
        .map(({ dx, dy }) => {
            const toX = figure.x + dx;
            const toY = figure.y + dy;

            if (!isInsideBoard(toX, toY)) return null;

            const target = figures.find(f => f.x === toX && f.y === toY);
            if (!target || target.color === figure.color) return null;

            const fromType = terrainAt(figure.x, figure.y);
            const toType = terrainAt(toX, toY);

            const isLegalTransition = (
                toType === 'grass' && fromType !== 'hill' ||
                toType === 'stairs' ||
                (toType === 'hill' && (fromType === 'stairs' || fromType === 'hill'))
            );

            if (!isLegalTransition) return null;

            return { x: toX, y: toY };
        })
        .filter(Boolean);
}


export function getLegalSpawns(color, gameMap, boardWidth = 11, boardHeight = 14) {

}
