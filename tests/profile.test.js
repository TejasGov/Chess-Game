'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHandler } = require('../server.js');
const data = require('../profile-data.js');
const actor = 'a'.repeat(24);
const other = 'b'.repeat(24);

test('old browser progress migrates without unrelated data and is idempotent on retry', () => {
    const items = { 'chess-solved-classic-opera-0': 'yes', 'chess-revisit': 'fork-0,classic-opera-0',
        'chess-best-fork-0': '7.1', 'chess-reps-test-0': '3', 'chess-recall-test-0': '2',
        'chess-lesson': 'fork-0', 'chess-design': 'modern', 'seat-secret': 'token',
        'chess-theme': 'dark', 'chess-profile-v1-other': 'private' };
    const guest = data.migrate({ length: Object.keys(items).length, key: i => Object.keys(items)[i], getItem: k => items[k] }, actor);
    assert.equal(data.get(guest, 'revisit'), items['chess-revisit']);
    assert.equal(data.get(guest, 'lesson'), 'fork-0');
    assert.equal(data.get(guest, 'reps-test-0'), '3');
    assert.doesNotMatch(JSON.stringify(guest), /token|dark|private|modern/);
    const remote = {};
    data.put(remote, 'reps-test-0', '2', other);
    data.put(remote, 'best-fork-0', '6.4', other);
    data.put(remote, 'solved-new-0', 'yes', other);
    const merged = data.merge(guest, remote);
    data.put(merged, 'revisit', 'fork-0', other);
    const twice = data.merge(merged, guest, remote, merged);
    assert.deepEqual(twice, merged);
    assert.equal(data.get(twice, 'revisit'), 'fork-0');
    assert.equal(data.get(twice, 'reps-test-0'), '5');
    assert.equal(data.get(twice, 'best-fork-0'), '6.4');
    assert.equal(data.get(twice, 'solved-new-0'), 'yes');
    assert.throws(() => data.merge({ rating: [1, '6000'] }));
});

test('solo game events count once in order, and reviews distinguish guided and clean reps', () => {
    const levels = [{ elo: 800 }];
    const solo = { ['solo-' + actor]: [12, [1, 'b', 1]], ['solo-' + other]: [16, [1, 'w', 0]] };
    const stats = data.solo(data.merge(solo, solo), levels);
    assert.equal(stats.wins, 1);
    assert.equal(stats.losses, 1);
    assert.equal(stats.games[0].rating, 832);
    assert.ok(stats.rating < stats.peak);
    assert.equal(data.change(1000, 1000, .5), 0);
    assert.ok(data.change(800, 1200, 1) > data.change(800, 400, 1));
    assert.equal(data.reviewTime({}, 'id'), Infinity);
    assert.equal(data.reviewTime({ 'solved-id': [1,'yes'] }, 'id'), 0);
    assert.equal(data.reviewTime({ 'due-id': [1,'0'] }, 'id'), 600001);
    assert.equal(data.reviewTime({ 'due-id': [1,'1'] }, 'id'), 86400001);
});

async function site(database = ':memory:') {
    const handler = createHandler({ accountOptions: { database } });
    const server = http.createServer(handler);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/api/v1/';
    async function call(route, body, cookie = '', status = 200, extra = {}) {
        const res = await fetch(url + route, {
            method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
            headers: { 'Content-Type': 'application/json', Cookie: cookie, ...extra }
        });
        const json = await res.json();
        assert.equal(res.status, status, JSON.stringify(json));
        const token = res.headers.get('set-cookie');
        if (token) {
            assert.match(token, /HttpOnly; SameSite=Strict/);
            json.cookie = token.split(';')[0];
        }
        return json;
    }
    return { call, close: () => { server.close(); handler.close(); } };
}
const creds = { name: 'TestPlayer', password: 'local testing phrase only' };

test('server preserves independent logins and progress across restart, rejects tampering and revokes sessions', async t => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chess-test-'));
    const database = path.join(dir, 'test.sqlite');
    let app = await site(database);
    t.after(() => { app.close(); fs.rmSync(dir, { recursive: true }); });
    const { call } = app;
    await call('account/register', creds, '', 403, { Origin: 'http://other.example' });
    await call('account/register', { ...creds, password: 'abc' }, '', 400);
    const one = await call('account/register', creds);
    const id = one.player.id;
    assert.equal(one.player.rating, 1000);
    assert.doesNotMatch(JSON.stringify(one.player), /password|verifier|salt/);
    await call('account/register', { ...creds, name: creds.name.toLowerCase() }, '', 409);
    await call('account/login', { ...creds, password: 'incorrect password' }, '', 401);
    const progress = { 'solved-lesson-1': [1, 'yes'] };
    await call('account/sync', { id, progress }, '', 401);
    await call('account/sync', { id: 'wrong', progress }, one.cookie, 401);
    await call('account/sync', { id, progress: { rating: [1, '1900'] } }, one.cookie, 400);
    await call('account/sync', { id, progress }, one.cookie);
    const two = await call('account/login', creds);
    assert.deepEqual(two.progress, progress);
    await call('account/logout', {}, one.cookie);
    assert.equal((await call('account/session', null, one.cookie)).player, null);
    app.close();
    app = await site(database);
    const reloaded = await app.call('account/session', null, two.cookie);
    assert.equal(reloaded.player.name, creds.name);
    assert.deepEqual(reloaded.progress, progress);
    assert.ok(!fs.readFileSync(database).includes(creds.password));
});

test('only distinct authenticated opponents can affect online ratings and settlement happens once', async t => {
    const app = await site();
    t.after(app.close);
    const { call } = app;
    const a = await call('account/register', creds);
    const b = await call('account/register', { ...creds, name: 'SecondPlayer' });
    await call('rooms', { rated: true }, '', 403);
    const w = await call('rooms', { rated: true, color: 'w', name: 'spoof' }, a.cookie, 201);
    const base = 'rooms/' + w.room.code;
    await call(base + '/join', { rated: true }, a.cookie, 409);
    await call(base + '/join', {}, b.cookie, 403);
    const black = await call(base + '/join', { rated: true }, b.cookie);
    assert.equal(black.room.players.w, creds.name);
    assert.equal(black.room.rated, true);
    assert.ok(!JSON.stringify(black.room).includes(a.player.id));
    const headers = { Authorization: 'Bearer ' + w.token };
    await call(base + '/resign', { ply: 0 }, b.cookie, 403, headers);
    const result = await call(base + '/resign', { ply: 0 }, a.cookie, 200, headers);
    assert.deepEqual(result.ratings, { w: { rating: 984, delta: -16 }, b: { rating: 1016, delta: 16 } });
    await call(base + '/resign', { ply: 0 }, a.cookie, 409, headers);
    assert.equal((await call('account/session', null, b.cookie)).player.wins, 1);
    assert.equal((await call('account/session', null, a.cookie)).player.losses, 1);
});

test('the browser keeps separate guest and account saves, deduplicates backups and merges new guest reps', () => {
    const vm = require('node:vm');
    const entries = new Map([['chess-reps-openings-a-0', '3'], ['chess-solved-openings-a-0', 'yes']]);
    const localStorage = {
        get length() { return entries.size; },
        key: n => [...entries.keys()][n],
        getItem: name => entries.get(name) ?? null,
        setItem: (name, value) => entries.set(name, value)
    };
    const context = vm.createContext({ localStorage, window: new EventTarget(), Event, crypto, PlayerData: data });
    const store = vm.runInContext(fs.readFileSync(path.join(__dirname, '../progress.js'), 'utf8') + '\nplayerStore', context);
    const reps = 'reps-openings-a-0';
    const guest = JSON.stringify(store.data);
    store.use('other-account', {}, false);
    assert.equal(store.get(reps), '0');
    store.use('guest', {});
    assert.equal(store.get(reps), '3');
    store.use('account', {}, true);
    store.clearGuest(guest);
    const first = store.data;
    store.use('guest', {});
    assert.equal(store.get(reps), '0');
    store.put(reps, '1');
    store.use('account', first, true);
    assert.equal(store.get(reps), '4');
    store.use('account', first);
    assert.equal(store.get(reps), '4');
    assert.equal(store.get('solved-openings-a-0'), 'yes');
    store.use('other-account', {});
    assert.equal(store.get('solved-openings-a-0'), undefined);
});
