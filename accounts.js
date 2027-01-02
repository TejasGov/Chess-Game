'use strict';

const { randomBytes, scrypt, timingSafeEqual, createHash } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { homedir } = require('node:os');
const PlayerData = require('./profile-data.js');
const lifetime = 30 * 86400;
const token = () => randomBytes(32).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const passwordHash = (password, salt) => derive(password, salt, 64,
    { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 });
const fail = (status, message) => { throw Object.assign(Error(message), { status }); };

function accounts({ database = path.join(homedir(), '.chess-game', 'players.sqlite'), origin } = {}) {
    let db, hashing = 0;
    const attempts = new Map();
    const secure = !!origin;
    if (secure && (!origin.startsWith('https://') || new URL(origin).origin !== origin)) {
        throw Error('CHESS_ORIGIN must be the exact HTTPS origin.');
    }
    function open() {
        if (db) return db;
        if (database !== ':memory:') mkdirSync(path.dirname(database), { recursive: true, mode: 0o700 });
        const { DatabaseSync } = require('node:sqlite');
        db = new DatabaseSync(database);
        db.exec(`CREATE TABLE IF NOT EXISTS players (
            id TEXT PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, salt TEXT, verifier BLOB,
            progress TEXT DEFAULT '{}', rating INTEGER DEFAULT 1000,
            wins INTEGER DEFAULT 0, draws INTEGER DEFAULT 0, losses INTEGER DEFAULT 0);
            CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, player TEXT, expires INTEGER);
            CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);`);
        return db;
    }
    function allowed(req) {
        if (origin) return req.headers.host === new URL(origin).host &&
            (!req.headers.origin || req.headers.origin === origin);
        return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '') &&
            ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    }
    function sessionId(req) {
        const value = req.headers.cookie?.match(/(?:^|;\s*)chess_session=([a-f0-9]{64})(?:;|$)/)?.[1];
        return value && digest(value);
    }
    function cookie(res, value) {
        res.setHeader('Set-Cookie', 'chess_session=' + value + '; Path=/api/v1; HttpOnly; SameSite=Strict; Max-Age=' +
            (value ? lifetime : 0) + (secure ? '; Secure' : ''));
    }
    function current(req) {
        const key = sessionId(req);
        if (!key || !allowed(req)) return null;
        return open().prepare('SELECT player FROM sessions WHERE digest=? AND expires>?').get(key, Date.now())?.player;
    }
    function player(id) {
        const row = open().prepare('SELECT id,name,rating,wins,draws,losses FROM players WHERE id=?').get(id);
        if (!row) fail(401, 'Sign in again to sync.');
        return row;
    }
    function snapshot(id) {
        return { player: player(id), progress: JSON.parse(db.prepare('SELECT progress FROM players WHERE id=?').get(id).progress) };
    }
    function limits(req) {
        const address = req.socket.remoteAddress;
        const now = Date.now();
        for (const [key, value] of attempts) if (value.until < now) attempts.delete(key);
        if (!attempts.has(address)) attempts.set(address, { n: 0, until: now + 60000 });
        if (++attempts.get(address).n > 12 || hashing >= 2) fail(429, 'Too many attempts. Try again in a minute.');
    }

    async function handle(req, res, action, readBody) {
        if (!allowed(req)) fail(403, 'Sign-in needs localhost or a configured HTTPS server.');
        if (action === 'session' && req.method === 'GET') {
            const id = current(req);
            return id ? snapshot(id) : { player: null };
        }
        if (req.method !== 'POST') fail(405, 'Use POST.');
        const body = await readBody(req, action === 'sync' ? 768 * 1024 : 2048);
        const previous = sessionId(req);
        if (action === 'logout') {
            if (previous) open().prepare('DELETE FROM sessions WHERE digest=?').run(previous);
            cookie(res, '');
            return { player: null };
        }
        if (action === 'sync') {
            const id = current(req);
            if (!id || id !== body.id) fail(401, 'Sign in again to sync.');
            const data = snapshot(id);
            try { data.progress = PlayerData.merge(data.progress, body.progress); }
            catch { fail(400, 'Invalid progress.'); }
            const json = JSON.stringify(data.progress);
            if (json.length > 720 * 1024) fail(413, 'This profile exceeds the server storage limit.');
            db.prepare('UPDATE players SET progress=? WHERE id=?').run(json, id);
            return data;
        }
        if (!['register', 'login'].includes(action)) fail(404, 'Unknown account action.');
        const { name, password } = body;
        if (typeof name !== 'string' || !/^[a-zA-Z0-9_-]{3,24}$/.test(name)) fail(400, 'Use 3–24 letters, numbers, dashes or underscores.');
        if (typeof password !== 'string' || password.length < 15 || password.length > 128) fail(400, 'Use a passphrase of 15–128 characters.');
        limits(req);
        const reg = action === 'register';
        const found = open().prepare('SELECT id,salt,verifier FROM players WHERE name=?').get(name);
        const salt = found?.salt || token();
        let verifier;
        hashing++;
        try { verifier = await passwordHash(password, salt); }
        finally { hashing--; }
        const id = reg ? token() : found?.id;
        if (reg) {
            const result = db.prepare('INSERT OR IGNORE INTO players(id,name,salt,verifier) VALUES(?,?,?,?)')
                .run(id, name, salt, verifier);
            if (!result.changes) fail(409, 'Choose another username.');
        } else if (!found || !timingSafeEqual(found.verifier, verifier)) {
            fail(401, 'Check your username and passphrase.');
        }
        const value = token();
        db.prepare('DELETE FROM sessions WHERE digest=? OR expires<=?').run(previous || '', Date.now());
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(value), id, Date.now() + lifetime * 1000);
        cookie(res, value);
        return snapshot(id);
    }

    // Rated room results never come from a browser profile upload.
    function settle(ids, winner) {
        open().exec('BEGIN IMMEDIATE');
        try {
            const w = player(ids.w), b = player(ids.b);
            const score = winner === null ? .5 : winner === 'w' ? 1 : 0;
            const change = PlayerData.change(w.rating, b.rating, score);
            const deltas = { w: change, b: -change };
            const ratings = {};
            const update = db.prepare('UPDATE players SET rating=rating+?,wins=wins+?,draws=draws+?,losses=losses+? WHERE id=?');
            for (const side of ['w', 'b']) {
                const won = winner === side;
                update.run(deltas[side], +won, +(winner === null), +(!won && winner !== null), ids[side]);
                ratings[side] = { rating: player(ids[side]).rating, delta: deltas[side] };
            }
            db.exec('COMMIT');
            return ratings;
        } catch (error) {
            db.exec('ROLLBACK');
            throw error;
        }
    }
    return { handle, current, allowed, settle, player, close: () => db?.close() };
}
module.exports = { accounts };
