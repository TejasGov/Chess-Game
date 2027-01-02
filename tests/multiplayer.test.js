const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createHandler } = require('../server.js');
const { Chess } = require('../vendor/chess/chess.js');

async function service(t, options) {
    const server = http.createServer(createHandler(options));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => server.close());
    const base = 'http://127.0.0.1:' + server.address().port;
    async function request(path, body, token, status = 200) {
        const response = await fetch(base + '/api/v1/rooms' + path, {
            method: body ? 'POST' : 'GET',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify(body)
        });
        const data = response.status === 204 ? null : await response.json();
        assert.equal(response.status, status, JSON.stringify(data));
        return data;
    }
    const w = await request('', { color: 'w', name: 'Alice' }, null, 201);
    const path = '/' + w.room.code;
    const room = (...args) => request(path + args.shift(), ...args);
    return { base, w, room, request };
}

test('rooms are private by code, spectators never receive seat tokens, first join wins', async t => {
    const { w, room, base } = await service(t);
    assert.equal(w.room.status, 'waiting');
    await room('/move', { ply: 0, move: 'e2e4' }, w.token, 409);
    const join = () => fetch(base + '/api/v1/rooms/' + w.room.code + '/join', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}'
    });
    const responses = await Promise.all([join(), join()]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    const b = await responses.find(r => r.ok).json();
    assert.equal(b.color, 'b');
    const state = await room('');
    assert.equal(state.status, 'playing');
    assert.equal(state.legal.length, 20);
    for (const token of [w.token, b.token]) assert.ok(!JSON.stringify(state).includes(token));
    await room('/move', { ply: 0, move: 'e2e4' }, null, 401);
    await room('/move', { ply: 0, move: 'e2e4' }, b.token, 409);
    await room('/move', { ply: 0, move: 'e2e5' }, w.token, 422);
    await room('?since=' + state.version, undefined, undefined, 204);
    const next = await room('/move', { ply: 0, move: 'e2e4' }, w.token);
    await room('/move', { ply: 0, move: 'e2e4' }, w.token, 409);
    await room('/move', { ply: 0, move: 'e7e5' }, b.token, 409);
    assert.deepEqual(await room(''), next);
    const end = await room('/resign', { ply: 1 }, w.token);
    assert.equal(end.result.winner, 'b');
    assert.match(end.pgn, /0-1/);
    await room('/move', { ply: 1, move: 'e7e5' }, b.token, 409);
});

async function play(t, moves) {
    const { room, w } = await service(t);
    const b = await room('/join', { name: 'Black' });
    const reference = new Chess();
    let state = b.room;
    for (const [ply, san] of moves.entries()) {
        const move = reference.move(san).lan;
        assert.ok(state.legal.includes(move));
        state = await room('/move', { ply, move }, ply % 2 ? b.token : w.token);
        assert.equal(state.fen, reference.fen());
    }
    assert.deepEqual(await room(''), state);
    return state;
}

test('an agent and human see the same checkmate and PGN can be replayed', async t => {
    const state = await play(t, ['g4', 'e5', 'f3', 'Qh4#']);
    assert.equal(state.status, 'finished');
    assert.deepEqual(state.result, { winner: 'b', reason: 'Checkmate' });
    assert.deepEqual(state.legal, []);
    const board = new Chess();
    board.loadPgn(state.pgn);
    assert.equal(board.fen(), state.fen);
});

test('repetition is detected using the complete move sequence', async t => {
    const state = await play(t, ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']);
    assert.equal(state.result.reason, 'Threefold repetition');
    assert.equal(state.result.winner, null);
});

test('en passant, castling and promotion use the same move protocol', async t => {
    await play(t, ['e4', 'a6', 'e5', 'd5', 'exd6']);
    await play(t, ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'O-O']);
    await play(t, ['a4', 'h5', 'a5', 'h4', 'a6', 'h3', 'axb7', 'hxg2', 'bxa8=N']);
});

test('static assets are served, private files and cross-origin moves are blocked', async t => {
    const { base, request } = await service(t, { maxRooms: 1 });
    for (const file of ['/', '/multiplayer.js', '/vendor/chess/chess.js', '/pieces/classic/wk.webp']) {
        assert.equal((await fetch(base + file)).status, 200);
    }
    for (const file of ['/server.js', '/.git/config', '/.env', '/tests/ladder.test.js']) {
        assert.equal((await fetch(base + file)).status, 404);
    }
    assert.equal((await fetch(base + '/api/v1/rooms', { method: 'POST', headers: { origin: 'http://other.example' } })).status, 403);
    await request('', {}, null, 503);
});

test('expired rooms cannot be reopened', async t => {
    const { room } = await service(t, { ttl: 0 });
    await room('', undefined, null, 404);
});
