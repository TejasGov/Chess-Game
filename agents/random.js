'use strict';
const { createHash } = require('node:crypto');

// A stable baseline. Identical position and seed produce the same choice.
exports.name = 'Seeded random';
exports.chooseMove = ({ fen, legalMoves, seed }) => {
    const bytes = createHash('sha256').update(seed + '|' + fen).digest();
    return legalMoves[bytes.readUInt32LE() % legalMoves.length];
};
