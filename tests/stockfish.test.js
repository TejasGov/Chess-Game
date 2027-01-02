const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

// Run the actual bundled WASM through the same UCI messages used by the browser.
class NodeWorker {
    constructor(file) {
        this.commands = [];
        this.proc = spawn(process.execPath, [path.join(root, file)]);
        this.proc.on('error', error => this.onerror(error));
        this.proc.on('exit', () => { if (!this.proc.killed) this.onerror(); });
        const output = createInterface({ input: this.proc.stdout });
        output.on('line', data => this.onmessage({ data }));
    }
    postMessage(command) {
        this.commands.push(command);
        this.proc.stdin.write(command + '\n');
    }
    terminate() { this.proc.kill(); }
}

const context = vm.createContext({ Worker: NodeWorker, setTimeout, clearTimeout });
for (const file of ['vendor/chess/chess.js', 'stockfish.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
const { Chess, StockfishSession, whiteScore, reviewMove, analyzeGame, coordinateMove } =
    vm.runInContext('({Chess, StockfishSession, whiteScore, reviewMove, analyzeGame, coordinateMove})', context);
const cp = value => ({ unit: 'cp', value });
const search = (value, best) => ({ ...cp(value), best, line: [best] });

test('move grades use losses for the mover, including Black and threshold boundaries', () => {
    const game = new Chess();
    const white = game.move('a3');
    const black = game.move('a6');
    assert.equal(whiteScore(cp(75), 'b').value, -75);
    for (const [loss, grade] of [[99, 'Good'], [100, 'Mistake'], [199, 'Mistake'], [200, 'Blunder']]) {
        assert.equal(reviewMove(white, search(30, 'e2e4'), cp(30 - loss)).label, grade);
        assert.equal(reviewMove(black, search(-30, 'e7e5'), cp(30 + loss)).label, grade);
    }
    assert.equal(reviewMove(black, search(0, 'a7a6'), cp(300)).label, 'Best');
    assert.equal(reviewMove(black, search(15, 'd7d5'), cp(-300)).label, 'Good');
});

test('Stockfish comparison supports castling and promotion', () => {
    const castle = new Chess('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    const entry = reviewMove(castle.move('O-O-O'), search(50, 'e1g1'), cp(-70));
    assert.equal(entry.best.san, 'O-O');
    const pawn = new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1');
    assert.equal(pawn.move(coordinateMove('a7a8q')).san, 'a8=Q+');
});

test('canceling engine startup releases a pending request', async () => {
    const session = new StockfishSession(1320);
    const pending = session.search([]);
    session.stop();
    await assert.rejects(pending, /stopped/);
    assert.equal(session.worker, null);
    await assert.rejects(session.search([]), /closed/);
});

test('limited engine sends the chosen Elo and returns a legal move', async t => {
    const session = new StockfishSession(1750);
    t.after(() => session.stop());
    const game = new Chess();
    game.move('e4');
    const answer = await session.search(['e2e4']);
    assert.ok(game.moves({ verbose: true }).some(move => move.lan === answer.best));
    const sent = session.worker.commands;
    assert.ok(sent.includes('setoption name UCI_LimitStrength value true'));
    assert.ok(sent.includes('setoption name UCI_Elo value 1750'));
    assert.ok(sent.includes('position startpos moves e2e4'));
});

test('unlimited review catches a missed mate, shows the winning line and preserves the board', async t => {
    const session = new StockfishSession();
    t.after(() => session.stop());
    const game = new Chess();
    const history = ['f3', 'e5', 'g4', 'Nc6', 'a3', 'Qh4#'].map(san => game.move(san));
    const final = game.fen();
    const entries = [];
    await analyzeGame(session, history, row => entries.push(row));
    assert.equal(entries.length, history.length);
    assert.equal(entries[2].label, 'Blunder');
    assert.match(entries[2].reason, /Allows/);
    assert.equal(entries[3].best.san, 'Qh4#');
    assert.equal(entries[3].label, 'Blunder');
    assert.match(entries[3].reason, /Misses/);
    assert.equal(entries.at(-1).label, 'Best');
    assert.equal(entries.at(-1).after.value, -1);
    assert.equal(game.fen(), final);
    const sent = session.worker.commands;
    assert.ok(sent.includes('setoption name UCI_LimitStrength value false'));
    assert.equal(sent.filter(c => c.startsWith('go ')).length, history.length);
});

test('repetition is a terminal draw, including when the repeated FEN alone looks playable', async () => {
    const game = new Chess();
    const history = ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'].map(san => game.move(san));
    const session = { search: async line => search(60, history[line.length].lan) };
    const entries = [];
    await analyzeGame(session, history, entry => entries.push(entry));
    assert.equal(entries.length, 8);
    assert.equal(entries.at(-1).after.value, 0);
});

test('a puzzle preview searches the supplied position and finds the mating reply', async t => {
    const session = new StockfishSession();
    t.after(() => session.stop());
    const board = new Chess();
    for (const san of ['g4', 'e5', 'f3']) board.move(san);
    const answer = await session.search([], board.fen());
    assert.ok(session.worker.commands.includes('position fen ' + board.fen()));
    assert.equal(board.move(coordinateMove(answer.best)).san, 'Qh4#');
});
