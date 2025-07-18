export function getLegalMoves(figure, figures, board) {
    console.log("Wywołano getLegalMoves dla figury:", figure);
    const possibleMoves = figure.getPossibleMoves() || [];
    console.log("Dostępne ruchy:", possibleMoves);
    const BOARD_WIDTH = 8;
    const BOARD_HEIGHT = 8;

    function isInsideBoard(x, y) {
        return x >= 0 && y >= 0 && y < BOARD_HEIGHT && x < BOARD_WIDTH;
    }

    const legalMoves = possibleMoves
        .map(({ dx, dy }) => {
            const toX = figure.x + dx;
            const toY = figure.y + dy;

            console.log('Sprawdzam ruch:', { toX, toY });

            if (!isInsideBoard(toX, toY)) {
                console.log('Poza planszą:', toX, toY);
                return null;
            }

            const isBlocked = figures.some(f => f.x === toX && f.y === toY);
            if (isBlocked) {
                console.log('Pole zajęte:', toX, toY);
                return null;
            }

            return { x: toX, y: toY };
        })
        .filter(Boolean);

    console.log('Legalne ruchy:', legalMoves);
    return legalMoves;
}
