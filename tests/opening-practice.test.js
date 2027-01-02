'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Chess } = require('../vendor/chess/chess.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const app = vm.createContext({ Chess });
vm.runInContext(read('repertoire.js') + '\n' + read('openings.js'), app);
const families = vm.runInContext('[...repertoire.openings, ...repertoire.defenses]', app);

test('every practice game follows its variation and leaves the book on any deviation', () => {
    assert.equal(families.length, 12);
    for (const family of families) {
        assert.equal(new Set(family.lines.map(l => l.moves)).size, 3);
        for (const line of family.lines) {
            const book = line.moves.split(' ');
            const board = new Chess();
            const history = [];
            for (const san of book) {
                assert.equal(app.stillInBook(history, book), true);
                const other = board.moves({ verbose: true }).find(m => m.san !== san);
                if (other) assert.equal(app.stillInBook([...history, other], book), false);
                history.push(board.move(san, { strict: true }));
            }
            assert.equal(app.stillInBook(history, book), false);
            assert.equal(board.isGameOver(), false);
        }
    }
});

test('opening review discards a late search and reuses the completed score on repeat', async () => {
    const requests = [];
    const context = vm.createContext({
        Chess,
        StockfishSession: class {
            search(line) {
                return new Promise(resolve => requests.push({ line, resolve }));
            }
            stop() { this.stopped = true; }
        },
        studyElement: (_, text) => text,
        scoreText: score => String(score.value),
        opposite: side => side === 'w' ? 'b' : 'w'
    });
    vm.runInContext(read('stockfish.js').slice(read('stockfish.js').indexOf('function coordinateMove')) +
        '\n' + read('openings.js'), context);
    const panel = { items: [], replaceChildren() { this.items = []; }, append(...args) { this.items.push(...args); } };
    const coach = context.openingCoach();
    const stale = coach.review(panel, [], 'w', false);
    const moves = [new Chess().move('e4')];
    const active = coach.review(panel, moves, 'b', false);
    requests[1].resolve({ unit: 'cp', value: -31, best: 'c7c5', line: ['c7c5'] });
    await active;
    requests[0].resolve({ unit: 'cp', value: 12, best: 'd2d4', line: ['d2d4'] });
    await stale;
    assert.deepEqual(panel.items, ['White eval 31', 'Engine line · c5']);
    await coach.review(panel, moves, 'b', false);
    assert.equal(requests.length, 2);
    const cancelled = coach.review(panel, [], 'w', false);
    coach.stop();
    requests[2].resolve({ unit: 'cp', value: 12, best: 'd2d4', line: ['d2d4'] });
    await cancelled;
    assert.equal(panel.items.length, 2);
});
