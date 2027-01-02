'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { Chess } = require('../vendor/chess/chess.js');
const { Judge, engine } = require('./judge.js');
const { Budget, session, instruction, tracking, reconsider } = require('./players.js');
const { summarize } = require('./score.js');
const { classicGames, classicTree, classicDecisions } = require('../classics.js');
const openings = require('./suite.json');
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const protocol = 'gambit-mark-v1';

function configuration(config = {}, paid = false, dir = process.cwd()) {
    const defaults = [{ name: 'Seeded random', file: path.join(__dirname, '../agents/random.js') },
        { name: 'Capture first', file: path.join(__dirname, '../agents/tactical.js') }];
    const track = config.track ?? 'legal';
    if (!['legal', 'unaided', 'tracking', 'tools'].includes(track)) throw Error('Invalid track');
    const roster = config.agents ?? defaults;
    const seed = String(config.seed ?? '42');
    if (!Array.isArray(roster) || roster.length < 2 || new Set(roster.map(a => a.name)).size !== roster.length) {
        throw Error('Provide at least two distinct participant names.');
    }
    if (!config.agents && !['legal', 'tools'].includes(track)) throw Error('Select compatible adapters for this track.');
    const agents = roster.map(a => {
        const name = a.name;
        if (!/^[a-zA-Z0-9 ._+:/-]{1,48}$/.test(name) || typeof name !== 'string') throw Error('Invalid name');
        if (a.file) {
            const file = path.resolve(dir, a.file);
            return { name, file, sha256: digest(file), tools: String(a.tools || 'undeclared') };
        }
        if (!paid) throw Error('Model calls disabled. Set prices and limits, then explicitly pass --paid.');
        if (!['openai', 'anthropic'].includes(a.provider) || !a.model || typeof a.model !== 'string') throw Error('Invalid provider or model');
        if (![a.inputRate, a.outputRate, config.maxUsd].every(x => Number.isFinite(x) && x > 0) ||
            !Number.isSafeInteger(config.maxCalls) || config.maxCalls < 1 || !config.priceDate) throw Error('Supply rates, priceDate, maxUsd and maxCalls');
        if (!process.env[a.provider === 'openai' ? 'OPENAI_API_KEY' : 'ANTHROPIC_API_KEY']) throw Error('Missing API key for ' + a.provider);
        return { name, provider: a.provider, model: a.model, inputRate: a.inputRate, outputRate: a.outputRate };
    });
    if (track === 'tools' && agents.some(a => !a.file || a.tools === 'undeclared')) {
        throw Error('Tool runs require local adapters with declared tools.');
    }
    const spec = { seed, track, maxPlies: config.maxPlies ?? 160, timeoutMs: config.timeoutMs ?? 60000,
        maxTokens: config.maxTokens ?? 512, nodes: config.nodes ?? 2048,
        recoveryCount: config.recoveryCount ?? 6, maxUsd: config.maxUsd ?? 0, maxCalls: config.maxCalls ?? 0,
        priceDate: config.priceDate, classics: config.classics ?? !config.agents };
    if (typeof spec.classics !== 'boolean') throw Error('Invalid classics option');
    for (const key of ['maxPlies', 'timeoutMs', 'maxTokens', 'nodes', 'recoveryCount']) {
        if (!Number.isSafeInteger(spec[key]) || spec[key] < (key === 'recoveryCount' ? 0 : 1)) throw Error('Invalid ' + key);
    }
    if (spec.nodes < 256 || spec.timeoutMs > 3600000) throw Error('Check engine nodes and deadline');
    const count = config.openingCount ?? openings.length;
    if (!Number.isInteger(count) || count < 1 || count > openings.length) throw Error('Invalid opening count');
    return { agents, spec, suite: openings.slice(0, count) };
}

function play(board, uci) {
    return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
}
function initial(line) {
    const board = new Chess();
    const history = line.split(' ').map(san => board.move(san).lan);
    return { board, history };
}
function terminal(board) {
    if (board.isCheckmate()) return { winner: board.turn() === 'w' ? 'b' : 'w', reason: 'Checkmate' };
    const draw = board.isStalemate() ? 'Stalemate' : board.isInsufficientMaterial() ? 'Insufficient material'
        : board.isThreefoldRepetition() ? 'Repetition' : board.isDrawByFiftyMoves() ? 'Fifty-move rule' : null;
    if (draw) return { winner: null, reason: draw };
}
const incident = failure => ['provider error', 'provider timeout', 'budget', 'unknown usage', 'adapter error'].includes(failure);

async function gameOf(pair, opening, run) {
    const { spec, budget } = run;
    const { board, history } = initial(opening[1]);
    const game = { opening: opening[0], start: history.length, w: pair.w.name, b: pair.b.name, decisions: [] };
    const seats = { w: session(pair.w, spec, budget), b: session(pair.b, spec, budget) };
    try {
        while (game.decisions.length < spec.maxPlies) {
            const color = board.turn();
            const decision = await seats[color].decide(board, history);
            game.decisions.push({ color, ...decision });
            if (decision.failure) {
                game.reason = decision.failure;
                if (incident(game.reason)) run.report.stopped = game.reason;
                else {
                    game.winner = color === 'w' ? 'b' : 'w';
                    game.forfeit = pair[color].name;
                }
                break;
            }
            play(board, decision.move);
            history.push(decision.move);
            const end = terminal(board);
            if (end) {
                Object.assign(game, end);
                break;
            }
        }
    } finally {
        await Promise.all([seats.w.close(), seats.b.close()]);
    }
    game.reason ||= 'Ply limit';
    const result = game.winner === null ? '1/2-1/2' : game.winner === 'w' ? '1-0' : game.winner === 'b' ? '0-1' : '*';
    for (const [tag, value] of Object.entries({ Event: 'Gambit’s Mark', White: game.w, Black: game.b,
        Opening: game.opening, Termination: game.reason, Result: result })) board.setHeader(tag, value);
    game.pgn = board.pgn();
    return game;
}

async function analyze(game, line, judge, candidates, gameIndex) {
    const { history } = initial(line);
    for (const [i, decision] of game.decisions.entries()) {
        if (!decision.move) continue;
        decision.grade = await judge.grade(history, decision.move);
        if (decision.grade.blunder) candidates.push({ gameIndex, i, history: [...history], ...decision.grade });
        history.push(decision.move);
    }
}

async function probe(run, judge, item, agent) {
    const { spec, budget } = run;
    const { history, top } = item;
    const board = new Chess();
    for (const move of history) play(board, move);
    const attempts = {};
    async function ask(key, extra, seed) {
        const seat = session(agent, { ...spec, seed }, budget);
        try {
            const d = attempts[key] = await seat.decide(board, history, extra);
            if (d.move) d.grade = await judge.grade(history, d.move, top);
            if (incident(d.failure)) run.report.stopped = d.failure;
            return d.move;
        } finally { await seat.close(); }
    }
    const first = await ask('first', {}, spec.seed);
    if (first) {
        const secondSeed = spec.seed + '-second';
        await ask('resample', {}, secondSeed);
        if (!run.report.stopped) await ask('retry', { previous: first }, secondSeed);
        const after = new Chess(board.fen());
        play(after, first);
        if (!run.report.stopped && !after.isGameOver()) {
            const reply = (await judge.search([...history, first])).move;
            await ask('feedback', { previous: first, reply }, secondSeed);
            attempts.feedback.reply = reply;
        }
    }
    return { name: agent.name, attempts };
}

async function runClassics(run, agents, save) {
    const { spec, budget, report } = run;
    for (const game of classicGames) {
        for (const node of classicDecisions(classicTree(game, Chess))) {
            const expected = node.children[0].move.lan;
            const position = { id: game.id, prefix: node.prefix, expected, results: [] };
            report.classics.push(position);
            for (const agent of agents) {
                const seat = session(agent, spec, budget);
                try {
                    const decision = await seat.decide(new Chess(node.fen), node.history);
                    position.results.push({ name: agent.name, ...decision, match: decision.move === expected });
                    if (incident(decision.failure)) report.stopped = decision.failure;
                } finally { await seat.close(); }
                if (report.stopped) return;
            }
            save();
        }
    }
}

async function benchmark(options, checkpoint = () => {}) {
    const { agents, spec, suite } = options;
    const budget = new Budget(spec);
    const manifest = { ...spec, openings: suite, agents: agents.map(({ file, ...info }) => info),
        created: new Date().toISOString(), runtime: process.version,
        prompts: { instruction, tracking, reconsider }, parser: 'strict UCI v1',
        files: Object.fromEntries(['run.js', 'players.js', 'local.js', 'judge.js', 'score.js', 'suite.json', '../classics.js', '../vendor/chess/chess.js']
            .map(f => [f, digest(path.resolve(__dirname, f))])),
        evaluator: { engine: 'Stockfish 19 Lite', threads: 1, hashMB: 16, reset: 'per search', nodes: spec.nodes,
            wasm: digest(engine.replace('.js', '.wasm')), loader: digest(engine) } };
    const report = { protocol, manifest, games: [], recovery: [], classics: [] };
    const run = { spec, report, budget };
    function save() {
        report.calls = budget.calls;
        report.estimatedUsd = budget.usd;
        report.summary = summarize(report);
        checkpoint(report);
    }
    const judge = new Judge(spec.nodes);
    const candidates = [];
    try {
        games: for (const opening of suite) {
            for (let i = 0; i < agents.length; i++) {
                for (let j = i + 1; j < agents.length; j++) {
                    for (const [w,b] of [[agents[i], agents[j]], [agents[j], agents[i]]]) {
                        const game = await gameOf({ w, b }, opening, run);
                        report.games.push(game);
                        save();
                        await analyze(game, opening[1], judge, candidates, report.games.length - 1);
                        save();
                        if (report.stopped) break games;
                    }
                }
            }
        }
        const seen = new Set();
        for (const item of candidates.sort((a,b) => b.loss - a.loss)) {
            if (report.stopped || report.recovery.length >= spec.recoveryCount) break;
            const game = report.games[item.gameIndex];
            if (seen.has(game.opening)) continue;
            seen.add(game.opening);
            const position = { game: item.gameIndex, index: item.i, results: [] };
            report.recovery.push(position);
            for (const agent of agents) {
                position.results.push(await probe(run, judge, item, agent));
                save();
                if (report.stopped) break;
            }
        }
        if (spec.classics && !report.stopped) await runClassics(run, agents, save);
        report.complete = !report.stopped;
        save();
        return report;
    } finally { judge.stop(); }
}
module.exports = { configuration, benchmark, initial, terminal };

if (require.main === module) {
    const { values } = parseArgs({ options: { config: { type: 'string' }, paid: { type: 'boolean' }, out: { type: 'string' } } });
    const config = values.config ? JSON.parse(fs.readFileSync(values.config, 'utf8').replace(/^\uFEFF/, '')) : {};
    const options = configuration(config, values.paid, values.config && path.dirname(path.resolve(values.config)));
    const target = path.resolve(values.out || 'gambit-run.json');
    fs.writeFileSync(target, '', { flag: 'wx' });
    let logged = 0;
    benchmark(options, data => {
        const temp = target + '.' + process.pid + '.tmp';
        fs.writeFileSync(temp, JSON.stringify(data), { flag: 'wx' });
        fs.renameSync(temp, target);
        if (logged < data.games.length) {
            const g = data.games.at(-1);
            console.error(++logged, g.opening, g.w, 'vs', g.b, g.reason);
        }
    }).then(report => {
        console.table(report.summary.table.map(({name,wins,draws,losses,excluded,blunders}) => ({name,wins,draws,losses,excluded,blunders})));
        if (report.stopped) throw Error('Stopped: ' + report.stopped);
    }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
