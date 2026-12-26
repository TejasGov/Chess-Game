'use strict';

// One ply for Easy, one move and the opponent's strongest immediate reply for Normal.
function chooseComputerMove(game, difficulty = 'normal') {
    if (game.isGameOver()) return null;

    const value = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    const candidates = game.moves({ verbose: true });
    const mate = candidates.find(move => move.san.endsWith('#'));
    if (mate) return mate;

    function material(move) {
        const promotion = move.promotion ? value[move.promotion] - value.p : 0;
        return (value[move.captured] || 0) + promotion;
    }

    function positionalBonus(move) {
        if (move.isKingsideCastle() || move.isQueensideCastle()) return 55;
        const file = move.to.charCodeAt(0) - 97;
        const rank = Number(move.to[1]) - 1;
        const centrality = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
        const check = move.san.endsWith('+') ? 12 : 0;
        const homeRank = move.color === 'w' ? '1' : '8';
        if (move.piece === 'k') return -15;
        if (move.piece === 'p') {
            const advance = move.color === 'w' ? rank : 7 - rank;
            return check + centrality * 3 + advance * advance;
        }
        if (move.piece === 'n' || move.piece === 'b') {
            return check + centrality * 4 + (move.from[1] === homeRank ? 12 : 0);
        }
        return check + centrality;
    }

    function replyCost(move) {
        // Search a separate position so the live game, repetition counts and undo stay intact.
        const position = new Chess(move.after);
        let cost = 0;
        for (const reply of position.moves({ verbose: true })) {
            if (reply.san.endsWith('#')) return 100000;
            const gain = material(reply);
            if (gain <= cost) continue;
            const defended = position.isAttacked(reply.to, move.color);
            const recapture = defended ? value[reply.promotion || reply.piece] : 0;
            cost = Math.max(cost, gain - recapture);
        }
        return cost;
    }

    let best = null;
    let bestScore = -Infinity;
    for (const move of candidates) {
        const easy = difficulty === 'easy';
        const noise = Math.random() * (easy ? 150 : 12);
        const score = material(move) + positionalBonus(move) + noise - (easy ? 0 : replyCost(move));
        if (score > bestScore) {
            bestScore = score;
            best = move;
        }
    }
    return best;
}
