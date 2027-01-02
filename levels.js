'use strict';

// Stockfish's lowest UCI_Elo is 1320. Below that, vary how often the
// opponent overlooks tactics or plays a simple one-ply move. These four
// strength estimates are design targets, not measured ratings.
const levels = [
    { name: 'First steps', elo: 400, casual: .72, simple: .28 },
    { name: 'Beginner', elo: 650, casual: .48, simple: .42 },
    { name: 'Developing', elo: 900, casual: .26, simple: .39 },
    { name: 'Improver', elo: 1150, casual: .10, simple: .20 },
    { name: 'Intermediate', elo: 1320 },
    { name: 'Club player', elo: 1500 },
    { name: 'Advanced', elo: 1800 },
    { name: 'Expert', elo: 2150 },
    { name: 'Master', elo: 2550 },
    { name: 'Elite', elo: 3190 }
];

function startingLevel(saved, oldRating) {
    const index = Number(saved) - 1;
    if (Number.isInteger(index) && levels[index]) return index;
    if (!oldRating || !Number.isFinite(Number(oldRating))) return 0;
    return levels.reduce((best, level, i) =>
        Math.abs(level.elo - oldRating) < Math.abs(levels[best].elo - oldRating) ? i : best, 0);
}

// A null response hands the turn to Stockfish. Keep legal move generation
// with chess.js so all ten levels support promotion, castling and check.
function beginnerMove(position, level, random = Math.random) {
    if (!level.casual || position.isGameOver()) return null;
    const roll = random();
    if (roll < level.casual) {
        const moves = position.moves({ verbose: true }).filter(m => !m.promotion || m.promotion === 'q');
        return moves[Math.floor(random() * moves.length)];
    }
    if (roll < level.casual + level.simple) return chooseComputerMove(position, 'easy');
    return null;
}
