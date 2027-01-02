'use strict';

// Same-origin room service for the board, spectators and external players.
// Only the referee owns the game. Clients submit a single move at a known ply.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomInt } = require('node:crypto');
const { accounts } = require('./accounts.js');
const { Chess } = require('./vendor/chess/chess.js');

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.wasm': 'application/wasm' };
const assets = new Set(['index.html', 'cinematic.webp', 'cinematic.js', 'style.css', 'script.js', 'profile-data.js', 'progress.js', 'player.js', 'profile.css', 'training.css', 'training-core.js', 'training.js', 'replies.json',
    'engine.js', 'levels.js', 'stockfish.js', 'piece-styles.js', 'review.css', 'review.js',
    'lessons.js', 'advanced.js', 'positions.js', 'course.js', 'classics.js', 'classic-view.js', 'study-board.js', 'practice.css', 'openings.js', 'repertoire.js', 'mates.js',
    'studies.js', 'ladder.js', 'ladder.css', 'drills.js', 'learning.css', 'learning.js',
    'multiplayer.js', 'multiplayer.css', 'mark.html', 'mark.js', 'mark.css', 'sample-run.json']);
function fail(status, message) { throw Object.assign(new Error(message), { status }); }
function json(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
}
function serve(req, res, pathname) {
    const name = pathname === '/' ? 'index.html' : pathname.slice(1);
    const type = types[path.extname(name)];
    if (!type || (!assets.has(name) && !/^(vendor|pieces)\/[\w.-]+(?:\/[\w.-]+)*$/.test(name)) ||
        name.includes('..')) fail(404, 'File not found.');
    const file = path.join(__dirname, name);
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile()) fail(404, 'File not found.');
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size,
        'Cache-Control': name.startsWith('vendor/') || name.startsWith('pieces/') ? 'public, max-age=3600' : 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}
async function readBody(req, limit = 2048) {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') fail(415, 'Send JSON.');
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
        body += chunk;
        if (body.length > limit) fail(413, 'Request too large.');
    }
    let data;
    try { data = JSON.parse(body); } catch { fail(400, 'Invalid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail(400, 'Expected a JSON object.');
    return data;
}

function outcome(game) {
    if (game.isCheckmate()) return { winner: game.turn() === 'w' ? 'b' : 'w', reason: 'Checkmate' };
    const reason = game.isStalemate() ? 'Stalemate'
        : game.isInsufficientMaterial() ? 'Insufficient material'
        : game.isThreefoldRepetition() ? 'Threefold repetition'
        : game.isDrawByFiftyMoves() ? 'Fifty-move rule' : null;
    return reason && { winner: null, reason };
}

function update(room) {
    const { code, game, players, moves, result } = room;
    const status = result ? 'finished' : players.w && players.b ? 'playing' : 'waiting';
    const legal = status === 'playing' ? game.moves({ verbose: true }).map(m => m.lan).sort() : [];
    room.changed = Date.now();
    room.state = { code, version: ++room.version, status, players, rated: !!room.rated, ratings: room.ratings, ply: moves.length, moves,
        fen: game.fen(), turn: game.turn(), legal, result };
    if (result) {
        const score = result.winner === 'w' ? '1-0' : result.winner === 'b' ? '0-1' : '1/2-1/2';
        game.setHeader('Result', score);
        game.setHeader('Termination', result.reason);
        room.state.pgn = game.pgn();
    }
    return room.state;
}

function seat(room, color, name) {
    if (name != null && typeof name !== 'string') fail(400, 'Invalid name.');
    const clean = (name || '').replace(/[\x00-\x1f\x7f"\\\[\]{}<>\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 24);
    room.players[color] = clean || (color === 'w' ? 'White' : 'Black');
    room.game.setHeader(color === 'w' ? 'White' : 'Black', room.players[color]);
    const token = randomBytes(32).toString('base64url');
    room.seats.set(token, color);
    return { token, color, room: update(room) };
}

function createHandler({ lan, ttl = 24 * 60 * 60 * 1000, maxRooms = 500, accountOptions } = {}) {
    const users = accounts(accountOptions);
    function ratedUser(req, body) {
        const id = users.current(req);
        if (!id || !body.rated) fail(403, 'This is a rated room. Sign in and select Rated to play.');
        return users.player(id);
    }
    const rooms = new Map();
    function prune() {
        const cutoff = Date.now() - ttl;
        for (const [id, room] of rooms) if (room.changed < cutoff) rooms.delete(id);
    }
    const handle = async (req, res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('X-Frame-Options', 'DENY');
        try {
            const url = new URL(req.url, 'http://localhost');
            if (!url.pathname.startsWith('/api/')) {
                if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'Method not allowed.');
                return serve(req, res, url.pathname);
            }
            if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) fail(403, 'Origin mismatch.');
            const account = url.pathname.match(/^\/api\/v1\/account\/(session|register|login|sync|logout)$/);
            if (account) return json(res, 200, await users.handle(req, res, account[1], readBody));
            if (url.pathname === '/api/v1/info' && req.method === 'GET') {
                return json(res, 200, { version: 1, lan: lan || null });
            }
            const route = url.pathname.match(/^\/api\/v1\/rooms(?:\/([A-F0-9]{12})(?:\/(join|move|resign))?)?$/);
            if (!route) fail(404, 'Room not found. Check the code.');
            const [, id, action] = route;
            const post = req.method === 'POST';
            if (req.method !== (action || !id ? 'POST' : 'GET')) fail(405, 'Method not allowed.');
            // Complete all I/O before checking and applying a change atomically.
            const body = post ? await readBody(req) : null;
            if (!id) {
                prune();
                if (rooms.size >= maxRooms) fail(503, 'Room limit reached.');
                const color = body.color ?? 'random';
                if (!['w', 'b', 'random'].includes(color)) fail(400, 'Choose white, black or random.');
                let code;
                do { code = randomBytes(6).toString('hex').toUpperCase(); } while (rooms.has(code));
                const room = { code, game: new Chess(), version: 0, players: { w: null, b: null },
                    seats: new Map(), moves: [], result: null };
                room.game.setHeader('Event', 'Gambit’s Mark');
                const side = color === 'random' ? ['w', 'b'][randomInt(2)] : color;
                const user = body.rated ? ratedUser(req, body) : null;
                if (user) room.rated = { [side]: user.id };
                const reply = seat(room, side, user?.name ?? body.name);
                rooms.set(code, room);
                return json(res, 201, reply);
            }
            const room = rooms.get(id);
            if (!room || Date.now() - room.changed >= ttl) {
                rooms.delete(id);
                fail(404, 'Room missing or expired. Check the code.');
            }
            if (!post) {
                if (url.searchParams.get('since') === String(room.version)) return json(res, 204);
                return json(res, 200, room.state);
            }
            if (action === 'join') {
                if (room.state.status !== 'waiting') fail(409, 'Both seats are taken. Choose Watch to follow the game.');
                const side = room.players.w ? 'b' : 'w';
                if (!room.rated && body.rated) fail(409, 'This room is casual. Uncheck Rated to join.');
                const user = room.rated ? ratedUser(req, body) : null;
                if (user) {
                    if (Object.values(room.rated).includes(user.id)) fail(409, 'A rated game needs two different accounts.');
                    room.rated[side] = user.id;
                }
                return json(res, 200, seat(room, side, user?.name ?? body.name));
            }
            const color = room.seats.get(req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]);
            if (!color) fail(401, 'A valid player seat is required.');
            if (room.rated && users.current(req) !== room.rated[color]) fail(403, 'Sign in with the original rated account.');
            if (room.state.status !== 'playing') fail(409, 'The game is not active.');
            if (body.ply !== room.moves.length) fail(409, 'Position changed. Refresh the room.');
            if (action === 'resign') {
                room.result = { winner: color === 'w' ? 'b' : 'w', reason: 'Resignation' };
            } else {
                if (color !== room.game.turn()) fail(409, 'It is your opponent’s turn.');
                if (!room.state.legal.includes(body.move)) fail(422, 'Illegal move. Use UCI notation.');
                const uci = body.move;
                room.game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
                room.moves.push(uci);
                room.result = outcome(room.game);
            }
            if (room.result && room.rated) {
                try { room.ratings = users.settle(room.rated, room.result.winner); }
                catch (error) {
                    if (action === 'move') { room.game.undo(); room.moves.pop(); }
                    room.result = null;
                    throw error;
                }
            }
            return json(res, 200, update(room));
        } catch (error) {
            if (!error.status) console.error(error.message);
            if (!res.headersSent) json(res, error.status || 500, { error: error.status ? error.message : 'Room server error.' });
        }
    };
    handle.close = users.close;
    return handle;
}
module.exports = { createHandler };

if (require.main === module) {
    const port = Number(process.env.PORT || 8080);
    const lan = process.argv.find(arg => arg.startsWith('--lan='))?.slice(6);
    const handler = createHandler({ accountOptions: { origin: process.env.CHESS_ORIGIN, database: process.env.CHESS_DATABASE }, lan: lan ? 'http://' + lan + ':' + port : null });
    for (const host of [process.env.HOST || '127.0.0.1', lan].filter(Boolean)) {
        const server = http.createServer(handler);
        server.on('error', err => {
            console.error('Could not listen on ' + host + ': ' + err.message);
            process.exitCode = 1;
        });
        server.listen(port, host, () => console.log('Chess running at http://' + host + ':' + port));
    }
}
