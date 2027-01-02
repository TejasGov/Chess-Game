'use strict';

// This CLI runs trusted local adapters. No model code or provider key is sent to the room server.
const path = require('node:path');
const { setTimeout: sleep } = require('node:timers/promises');
const origin = new URL(process.env.GAMBIT_SERVER || 'http://127.0.0.1:8080').origin;
const deadlineMs = 60000;
const maxPlies = 300;

async function request(suffix, data, player) {
    const headers = { 'Content-Type': 'application/json' };
    if (player) headers.Authorization = 'Bearer ' + player.token;
    const response = await fetch(origin + '/api/v1/rooms' + suffix, {
        method: data ? 'POST' : 'GET', headers, body: JSON.stringify(data), signal: AbortSignal.timeout(10000)
    });
    if (response.status === 204) return null;
    const result = await response.json();
    if (!response.ok) throw Error(result.error || 'Room server error');
    return result;
}

function loadAdapter(file) {
    const agent = require(path.resolve(file));
    if (typeof agent.chooseMove !== 'function' || typeof agent.name !== 'string') throw Error('Invalid adapter: ' + file);
    return agent;
}

async function decide(agent, room, seed, timeout = deadlineMs) {
    const start = performance.now();
    const controller = new AbortController();
    const observation = {
        fen: room.fen, color: room.turn, ply: room.ply, history: [...room.moves],
        legalMoves: [...room.legal], seed, signal: controller.signal
    };
    let timer;
    let move;
    let failure;
    try {
        const expired = new Promise((_, reject) => {
            timer = setTimeout(() => { controller.abort(); reject(Error('Timeout')); }, timeout);
        });
        move = await Promise.race([agent.chooseMove(observation), expired]);
        if (!room.legal.includes(move)) failure = 'illegal';
    } catch {
        failure = controller.signal.aborted ? 'timeout' : 'adapter error';
    } finally {
        clearTimeout(timer);
    }
    const ms = Math.round(performance.now() - start);
    if (ms > timeout) failure = 'timeout';
    return { ply: room.ply, color: room.turn, ms, move: failure ? null : move, failure };
}

async function runGame(white, black, seed, code) {
    const players = {};
    let room;
    if (code) {
        if (!/^[A-F0-9]{12}$/.test(code)) throw Error('Enter the 12-character room code without spaces.');
        const guest = await request('/' + code + '/join', { name: white.name });
        players[guest.color] = { token: guest.token, agent: white };
        room = guest.room;
    } else {
        const host = await request('', { color: 'w', name: white.name });
        const guest = await request('/' + host.room.code + '/join', { name: black.name });
        players.w = { token: host.token, agent: white };
        players.b = { token: guest.token, agent: black };
        room = guest.room;
    }
    const base = '/' + room.code;
    const watch = origin + '/#watch=' + room.code;
    console.error(room.players.w + ' vs ' + room.players.b + ' · ' + watch);
    const decisions = [];
    let stop;
    while (!room.result) {
        const player = players[room.turn];
        if (!player) {
            await sleep(900);
            room = await request(base + '?since=' + room.version) || room;
            continue;
        }
        if (!code && room.ply >= maxPlies) {
            stop = 'ply limit';
            break;
        }
        const decision = await decide(player.agent, room, seed);
        decisions.push(decision);
        if (decision.failure) stop = decision.failure;
        const action = stop ? 'resign' : 'move';
        try {
            room = await request(base + '/' + action, { move: decision.move, ply: room.ply }, player);
        } catch (error) {
            // An opponent can resign while an adapter is thinking.
            room = await request(base);
            if (!room.result) throw error;
        }
    }
    return { watch, seed, players: room.players, moves: room.moves, result: room.result, stop,
        pgn: room.pgn, decisions };
}

async function main([mode, a, b, seed = '1']) {
    let games;
    if (mode === 'join' && a && b) {
        games = [await runGame(loadAdapter(b), null, seed, a.toUpperCase())];
    } else if (mode === 'pair' && a && b) {
        games = [await runGame(loadAdapter(a), loadAdapter(b), seed),
            await runGame(loadAdapter(b), loadAdapter(a), seed)];
    } else throw Error('Usage: node agents/arena.js pair AGENT_A.js AGENT_B.js [SEED] or join ROOM_CODE AGENT.js [SEED]');
    console.log(JSON.stringify({ protocol: 'gambit-mark-demo-v1', mode, deadlineMs, maxPlies: mode === 'pair' ? maxPlies : null, games }, null, 2));
}

module.exports = { decide, runGame };
if (require.main === module) main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
