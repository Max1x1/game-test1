export function getLegalMoves(figure, figures, board = null, boardWidth = 8, boardHeight = 8) {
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
            return { x: toX, y: toY };
        })
        .filter(Boolean);
}


export function getLegalAttacks(figure, figures, board = null, boardWidth = 8, boardHeight = 8) {
    const possibleAttacks = figure.getPossibleAttacks() || [];

    function isInsideBoard(x, y) {
        return x >= 0 && y >= 0 && y < boardHeight && x < boardWidth;
    }

    return possibleAttacks
        .map(({ dx, dy }) => {
            const toX = figure.x + dx;
            const toY = figure.y + dy;
            if (!isInsideBoard(toX, toY)) return null;
            const target = figures.find(f => f.x === toX && f.y === toY);
            if (!target || target.color === figure.color) return null;
            return { x: toX, y: toY };
        })
        .filter(Boolean);
}