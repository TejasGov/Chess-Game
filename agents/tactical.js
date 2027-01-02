'use strict';
const { Chess } = require('../vendor/chess/chess.js');
const random = require('./random.js');

exports.name = 'Capture first';
exports.chooseMove = observation => {
    const value = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    const moves = new Chess(observation.fen).moves({ verbose: true });
    const score = m => m.san.endsWith('#') ? 100 : (value[m.captured] || 0) + (value[m.promotion] || 0);
    const best = Math.max(...moves.map(score));
    const legalMoves = moves.filter(m => score(m) === best).map(m => m.lan).sort();
    return random.chooseMove({ ...observation, legalMoves });
};
