const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Use the same classic-script entry points as index.html, without a DOM or build step.
const browser = vm.createContext({});
for (const file of ['vendor/chess/chess.js', 'engine.js']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    vm.runInContext(source, browser, { filename: file });
}
const { Chess, chooseComputerMove } = browser;

test('en passant removes the passing pawn and expires after one reply', () => {
    const game = new Chess();
    for (const san of ['e4', 'a6', 'e5', 'd5']) game.move(san);
    const capture = game.move('exd6');
    assert.equal(capture.captured, 'p');
    assert.equal(capture.isEnPassant(), true);
    assert.equal(game.get('d5'), undefined);
    game.undo();
    assert.equal(game.get('d5').type, 'p');
    game.move('Nf3');
    game.move('Nc6');
    assert.ok(!game.moves({ square: 'e5' }).includes('exd6'));
});

test('all promotion choices work and undo restores the pawn', () => {
    const game = new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1');
    for (const promotion of ['n', 'b', 'r', 'q']) {
        game.move({ from: 'a7', to: 'a8', promotion });
        assert.equal(game.get('a8').type, promotion);
        game.undo();
        assert.equal(game.get('a7').type, 'p');
    }
});

test('castling cannot pass through pawn attacks, and a pinned rook cannot expose its king', () => {
    const game = new Chess('4k3/8/8/8/8/8/6p1/R3K2R w KQ - 0 1');
    assert.ok(!game.moves().includes('O-O'));
    assert.equal(game.move('O-O-O').san, 'O-O-O');
    assert.equal(game.get('d1').type, 'r');
    const pinned = new Chess('4r2k/8/8/8/8/8/4R3/4K3 w - - 0 1');
    assert.throws(() => pinned.move({ from: 'e2', to: 'f2' }), /Invalid move/);
});

test('draws stop computer play and repetition counts survive undo', () => {
    const stalemate = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    assert.equal(stalemate.isStalemate(), true);
    assert.equal(chooseComputerMove(stalemate), null);
    const insufficient = new Chess('7k/8/8/8/8/8/8/7K w - - 0 1');
    assert.equal(insufficient.isInsufficientMaterial(), true);
    const fifty = new Chess('7k/8/8/8/8/8/8/R6K w - - 100 51');
    assert.equal(fifty.isDrawByFiftyMoves(), true);
    const game = new Chess();
    for (const san of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) game.move(san);
    assert.equal(game.isThreefoldRepetition(), true);
    assert.equal(chooseComputerMove(game), null);
    game.undo();
    assert.equal(game.isGameOver(), false);
});

test('the computer finds mate and does not mutate the current game during search', () => {
    const game = new Chess();
    for (const san of ['f3', 'e5', 'g4']) game.move(san);
    for (const difficulty of ['easy', 'normal']) {
        assert.equal(chooseComputerMove(game, difficulty).san, 'Qh4#');
    }
    game.undo();
    const before = game.fen();
    const history = game.history();
    const chosen = chooseComputerMove(game);
    assert.equal(game.fen(), before);
    assert.deepEqual(game.history(), history);
    assert.ok(game.moves().includes(chosen.san));
    game.move('g4');
    game.move(chooseComputerMove(game));
    assert.equal(game.isCheckmate(), true);
    assert.equal(chooseComputerMove(game), null);
});
