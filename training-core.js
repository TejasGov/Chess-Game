'use strict';

// Position identity ignores move counters but includes castling and en passant.
const Training = (Chess => {
    const key = fen => fen.split(' ').slice(0, 4).join(' ');
    const bands = ['Under 1300', '1300–1699', '1700 and up'];
    const sideOf = mode => mode.id === 'openings' ? 'w' : 'b';
    function branch(line) {
        const board = new Chess();
        if (typeof line.moves !== 'string' || line.moves.length > 1500) throw Error('Invalid moves.');
        return line.moves.split(' ').map(san => play(board, san));
    }
    function play(board, san) {
        if (!/^[a-hKQRBNO]/.test(san) || san.length > 12) throw Error('Invalid move.');
        return board.move(san, { strict: true });
    }
    function repertoireIndex(lines) {
        const positions = new Map();
        for (const line of lines) {
            const path = [];
            for (const move of branch({ moves: line.fullMoves || line.moves })) {
                const id = key(move.before);
                if (!positions.has(id)) positions.set(id, { moves: new Set(), path: path.slice(), move });
                positions.get(id).moves.add(move.san);
                path.push(move.san);
            }
        }
        return positions;
    }

    function choices(sample, fen, band) {
        const counts = sample.positions[key(fen)] || {};
        return Object.entries(counts).map(([san, n]) => ({ san, count: n[band] }))
            .filter(row => row.count > 0).sort((a, b) => b.count - a.count);
    }
    function pick(rows, random = Math.random) {
        let x = random() * rows.reduce((sum, row) => sum + row.count, 0);
        for (const row of rows) {
            x -= row.count;
            if (x < 0) return row;
        }
    }
    function arenaSpots(line, sample, band, side) {
        const spots = [];
        const path = [];
        for (const move of branch({ moves: line.fullMoves || line.moves })) {
            if (move.color !== side && path.length >= 3) {
                const rows = choices(sample, move.before, band);
                const total = rows.reduce((sum, r) => sum + r.count, 0);
                if (total >= 12 && rows.length >= 2) spots.push({ path: path.slice(), rows, total, fen: move.before });
            }
            path.push(move.san);
        }
        return spots;
    }
    function coverage(index, side, sample, band, games) {
        const byPosition = new Map();
        for (const history of games) {
            const visited = new Set();
            for (const move of history) {
                const id = key(move.before);
                if (move.color === side || !index.has(id) || visited.has(id)) continue;
                visited.add(id);
                if (!byPosition.has(id)) byPosition.set(id, new Map());
                const group = byPosition.get(id);
                group.set(move.san, (group.get(move.san) || 0) + 1);
            }
        }
        const result = [];
        for (const [id, position] of index) {
            if (position.move.color === side || position.path.length < 2) continue;
            const rows = sample ? choices(sample, id, band) :
                Array.from(byPosition.get(id) || [], ([san, count]) => ({ san, count })).sort((a, b) => b.count - a.count);
            const total = rows.reduce((n, row) => n + row.count, 0);
            if (!total) continue;
            const gaps = rows.filter(r => !position.moves.has(r.san));
            const missing = gaps.reduce((n, r) => n + r.count, 0);
            result.push({ ...position, total, rows, gaps, missing });
        }
        return result.sort((a,b) => (b.gaps[0]?.count || 0) - (a.gaps[0]?.count || 0) || b.total - a.total);
    }

    // Grade the player's first choice outside their repertoire, including the
    // first response to an opponent surprise. An unfamiliar move is not a grade.
    function departure(history, side, index) {
        for (const [i, move] of history.entries()) {
            const known = index.get(key(move.before));
            if (!known || known.moves.has(move.san)) continue;
            // Ignore a player's choice of an unrelated first move as White.
            if (i === 0 && side === 'w') continue;
            const target = move.color === side ? i : i + 1;
            if (history[target]?.color === side) return target;
        }
        return -1;
    }

    // Parse one standard-start game. A recursive annotation variation (RAV)
    // begins BEFORE the move immediately preceding the opening parenthesis.
    function parsePgn(source) {
        if (!source.trim() || source.length > 60000) throw Error('Choose one PGN up to 60,000 characters.');
        if (/^\s*\[(?:FEN|SetUp\s+"1")/mi.test(source)) throw Error('Use an opening from the standard starting position.');
        const text = source.replace(/^\s*\[\w+\s+"(?:[^"\\]|\\.)*"\s*\]\s*$/gm, '');
        const tokens = text.match(/\{[^}]*\}|;[^\n]*|\(|\)|\$\d+|\d+\.+|[^\s(){};$]+|[{}$]/g) || [];
        const lines = [], stack = [];
        let moves = [], board = new Chess(), finished = false, start = 0, note = '', count = 0;
        function finish() {
            if (moves.length <= start) throw Error('Empty variation. Check the parentheses.');
            if (lines.length >= 32) throw Error('Import up to 32 variations at a time.');
            lines.push(moves);
        }
        for (const token of tokens) {
            if (/^[{;]/.test(token)) {
                if (token[0] === '{' && !token.endsWith('}')) throw Error('Close the PGN comment with }.');
                const comment = (token[0] === ';' ? token.slice(1) : token.slice(1, -1)).trim();
                if (moves.length > start) {
                    const last = moves.at(-1);
                    last.note = [last.note, comment].filter(Boolean).join(' ');
                } else note = [note, comment].filter(Boolean).join(' ');
                continue;
            }
            if (finished) throw Error('Import one game at a time.');
            if (token === '(') {
                if (moves.length <= start || stack.length >= 12) throw Error('Variation needs a preceding move and at most 12 levels.');
                stack.push({ moves, board, start });
                moves = moves.slice(0, -1);
                start = moves.length;
                board = new Chess(moves.at(-1)?.after);
                continue;
            }
            if (token === ')') {
                if (!stack.length) throw Error('Unexpected closing parenthesis.');
                finish();
                ({ moves, board, start } = stack.pop());
                continue;
            }
            if (/^(?:1-0|0-1|1\/2-1\/2|\*)$/.test(token)) { finished = true; continue; }
            if (/^(?:\$\d+|\d+\.+|\.{3}|[!?]+)$/.test(token)) continue;
            if (++count > 640 || moves.length >= 120) throw Error('Limit the PGN to 640 moves total and 60 move pairs per line.');
            const san = token.replace(/[!?]+$/, '').replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O');
            let move;
            try { move = play(board, san); }
            catch { throw Error('Illegal move at ' + (Math.floor(moves.length / 2) + 1) + (board.turn() === 'w' ? '. ' : '… ') + token); }
            moves.push({ san: move.san, after: move.after, note });
            note = '';
        }
        if (stack.length) throw Error('Close the open variation with ).');
        finish();
        return [lines.at(-1), ...lines.slice(0, -1)].map(line => ({
            moves: line.map(m => m.san).join(' '), notes: line.map(m => m.note)
        }));
    }
    function lessonLine(raw, side, number) {
        const moves = branch(raw);
        if (moves.at(-1)?.color !== side) moves.pop();
        if (!moves.length) throw Error('This line has no moves for your color.');
        const notes = raw.notes;
        if (!Array.isArray(notes) || notes.some(n => typeof n !== 'string')) throw Error('Invalid PGN notes.');
        const tips = [];
        for (const [i, move] of moves.entries()) {
            if (move.color !== side) continue;
            const text = [notes[i - 1], notes[i]].filter(Boolean).join(' ');
            tips.push(text || 'Play the next move in your saved line.');
        }
        return { title: 'Line ' + number + ' · ' + moves.slice(-3).map(m => m.san).join(' '),
            fullMoves: raw.moves, moves: moves.map(m => m.san).join(' '), tips, takeaway: notes.filter(Boolean).at(-1) || 'Try this line from memory.' };
    }

    return { key, bands, sideOf, branch, repertoireIndex, choices, pick, arenaSpots, coverage, departure, parsePgn, lessonLine };
})(typeof module !== 'undefined' ? require('./vendor/chess/chess.js').Chess : Chess);
if (typeof module !== 'undefined') module.exports = Training;
