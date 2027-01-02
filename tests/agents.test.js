const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');
const { createHandler } = require('../server.js');
const { decide } = require('../agents/arena.js');
const { Chess } = require('../vendor/chess/chess.js');

const room = { moves: [], fen: new Chess().fen(), turn: 'w', ply: 0, legal: ['e2e4'] };

test('an adapter receives a copy of the public observation and a strict legal move contract', async () => {
    const agent = { chooseMove(obs) {
        assert.equal(obs.color, 'w');
        assert.equal(obs.token, undefined);
        obs.legalMoves.push('h1h8');
        obs.history.push('e4');
        return 'h1h8';
    } };
    const result = await decide(agent, room, '1');
    assert.equal(result.failure, 'illegal');
    assert.equal(result.move, null);
    assert.deepEqual(room.legal, ['e2e4']);
    assert.deepEqual(room.moves, []);
});

test('adapter timeouts, exceptions and valid moves are classified separately', async () => {
    const never = { chooseMove: () => new Promise(() => {}) };
    assert.equal((await decide(never, room, '1', 5)).failure, 'timeout');
    const broken = { chooseMove: () => { throw Error('provider error'); } };
    assert.equal((await decide(broken, room, '1')).failure, 'adapter error');
    assert.equal((await decide({ chooseMove: async () => 'e2e4' }, room, '1')).move, 'e2e4');
});

test('the CLI plays a complete color-swapped pair against a real ephemeral server', async t => {
    const server = http.createServer(createHandler());
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => server.close());
    const child = spawn(process.execPath, ['agents/arena.js', 'pair', 'agents/random.js', 'agents/tactical.js', '42'], {
        cwd: path.resolve(__dirname, '..'), env: { ...process.env, GAMBIT_SERVER: 'http://127.0.0.1:' + server.address().port }
    });
    let output = '';
    child.stdout.on('data', data => { output += data; });
    const exit = await new Promise((resolve, reject) => {
        child.on('error', reject);
        child.on('close', resolve);
    });
    assert.equal(exit, 0);
    const { games } = JSON.parse(output);
    assert.equal(games.length, 2);
    assert.equal(games[0].players.w, games[1].players.b);
    assert.equal(games[1].players.w, games[0].players.b);
    for (const game of games) {
        assert.equal(game.decisions.length, game.moves.length);
        assert.ok(game.decisions.every(move => !move.failure));
        assert.equal(game.result.reason, 'Checkmate');
        const board = new Chess();
        board.loadPgn(game.pgn);
        assert.ok(board.isCheckmate());
        assert.deepEqual(board.history({ verbose: true }).map(move => move.lan), game.moves);
    }
});
