'use strict';

// Node 24 and Python 3.14. Pass the local January 2025 Lichess standard PGN.zst file or a
// sufficiently long prefix. Only aggregate counts enter the web build.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { Chess } = require('../vendor/chess/chess.js');
const root = path.join(__dirname, '..');
const repertoire = require('node:vm').runInNewContext(fs.readFileSync(path.join(root, 'repertoire.js'), 'utf8') + '\nrepertoire');
const size = 80000;
const positions = {};
const prefixes = new Map();
for (const family of [...repertoire.openings, ...repertoire.defenses]) {
    for (const line of family.lines) {
        const board = new Chess();
        const moves = [];
        for (const san of line.moves.split(' ')) {
            const key = board.fen().split(' ').slice(0, 4).join(' ');
            positions[key] ??= {};
            prefixes.set(moves.join(' '), key);
            moves.push(board.move(san, { strict: true }).san);
        }
    }
}

async function build() {
    let games = 0, ratings = {}, bot = false;
    const file = spawn('python', ['-c', `
from compression import zstd
import sys
with zstd.open(sys.argv[1], 'rb') as pgn:
    for line in pgn:
        if line.startswith((b'[Event ',b'[WhiteElo ',b'[BlackElo ',b'[WhiteTitle ',b'[BlackTitle ',b'1. ')):
            sys.stdout.buffer.write(line)
`, process.argv[2]], { stdio: ['ignore','pipe','inherit'] });
    const lines = createInterface({ input: file.stdout, crlfDelay: Infinity });
    for await (const line of lines) {
        if (line.startsWith('[Event ')) { ratings = {}; bot = false; }
        if (/^\[(White|Black)Title "BOT"/.test(line)) bot = true;
        const elo = line.match(/^\[(White|Black)Elo "(\d+)"/);
        if (elo) ratings[elo[1]] = Number(elo[2]);
        if (!line.startsWith('1. ') || bot || !ratings.White || !ratings.Black) continue;
        const moves = line.slice(0, 2400).replace(/\{[^}]*\}|\d+\.+/g, ' ').trim().split(/\s+/).map(m => m.replace(/[!?]+$/, ''));
        games++;
        const visited = new Set();
        for (const [i, san] of moves.entries()) {
            const key = prefixes.get(moves.slice(0, i).join(' '));
            if (!key || !/^[a-hKQRBNO]/.test(san) || visited.has(key)) break;
            visited.add(key);
            const rating = i % 2 ? ratings.Black : ratings.White;
            const counts = positions[key][san] ??= [0, 0, 0];
            counts[rating < 1300 ? 0 : rating < 1700 ? 1 : 2]++;
        }
        if (games === size) break;
    }
    file.kill();
    if (games !== size) throw Error('Only read ' + games + ' games');
    for (const [key, counts] of Object.entries(positions)) {
        const legal = new Chess(key + ' 0 1').moves();
        for (const san of Object.keys(counts)) if (!legal.includes(san)) throw Error(key + ' ' + san);
    }
    fs.writeFileSync(path.join(root, 'replies.json'), JSON.stringify({ source: 'Lichess · Jan 2025', games, positions }));
    console.log(games, 'games,', Object.keys(positions).length, 'positions');
}
build().catch(error => { console.error(error); process.exitCode = 1; });
