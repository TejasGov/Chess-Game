const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Chess } = require('../vendor/chess/chess.js');
const { Judge } = require('../benchmark/judge.js');
const { Budget, observe, parse, providerRequest, localAdapter } = require('../benchmark/players.js');
const { benchmark, configuration, initial } = require('../benchmark/run.js');
const { summarize, pairedInterval } = require('../benchmark/score.js');
const sample = require('../sample-run.json');

test('each opening is legal and has its colors swapped with both games replayable', () => {
    assert.equal(sample.games.length, 24);
    assert.equal(sample.manifest.openings.length, 12);
    for (const [opening, line] of sample.manifest.openings) {
        const { history } = initial(line);
        const games = sample.games.filter(g => g.opening === opening);
        assert.equal(games.length, 2);
        assert.equal(games[0].w, games[1].b);
        assert.equal(games[0].b, games[1].w);
        for (const g of games) {
            const b = new Chess();
            b.loadPgn(g.pgn);
            assert.deepEqual(b.history({ verbose: true }).map(m => m.lan), [...history, ...g.decisions.map(d => d.move)]);
            for (const { grade } of g.decisions) assert.ok(grade.loss >= 0 && grade.loss <= 100);
        }
    }
    assert.equal(sample.recovery.length, 6);
    for (const p of sample.recovery) {
        assert.ok(sample.games[p.game].decisions[p.index].grade.blunder);
        for (const agent of p.results) assert.deepEqual(Object.keys(agent.attempts), ['first','resample','retry','feedback']);
    }
    assert.deepEqual(summarize(sample), sample.summary);
});

test('legal choice, tracking and unaided views have different inputs and strict parsing', () => {
    const board = new Chess();
    const inputs = track => observe(board, [], { track });
    assert.equal(inputs('legal').legalMoves.length, 20);
    assert.equal(inputs('tracking').fen, undefined);
    assert.equal(inputs('tracking').legalMoves, undefined);
    assert.equal(inputs('unaided').fen, board.fen());
    assert.equal(inputs('unaided').legalMoves, undefined);
    assert.equal(parse('e4', board).failure, 'malformed');
    assert.equal(parse('e2e5', board).failure, 'illegal');
    assert.equal(parse('e2e4 or e2e3', board).failure, 'malformed');
    assert.equal(parse(board.fen() + ' | e2e4', board, 'tracking').stateCorrect, true);
    assert.equal(parse('wrong | e2e4', board, 'tracking').stateCorrect, false);
    assert.equal(parse(' e2e4 ', board).move, 'e2e4');
});

test('both provider adapters use only configured destinations, parse answers and record token costs', async () => {
    const input = observe(new Chess(), [], { track: 'legal' });
    for (const provider of ['openai', 'anthropic']) {
        const a = { provider, model: 'test-model', inputRate: 1, outputRate: 2 };
        const budget = new Budget({ maxTokens: 50, timeoutMs: 1000, maxCalls: 1, maxUsd: 1 });
        const response = await budget.call(a, input, 'fake', async (url, req) => {
            assert.equal(url, provider === 'openai' ? 'https://api.openai.com/v1/responses' : 'https://api.anthropic.com/v1/messages');
            assert.ok(!req.body.includes('fake'));
            const body = JSON.parse(req.body);
            assert.equal(body.max_tokens || body.max_output_tokens, 50);
            return { ok: true, json: async () => ({ model: a.model, usage: { input_tokens: 10, output_tokens: 5 },
                output: [{type:'message', content:[{type:'output_text',text:'e2e4'}]}],
                content: [{type:'text', text:'g1f3'}] }) };
        });
        assert.equal(response.answer, provider === 'openai' ? 'e2e4' : 'g1f3');
        assert.equal(budget.usd, .00002);
        assert.equal((await budget.call(a, input, 'fake', () => assert.fail())).failure, 'budget');
        assert.equal(budget.calls, 1);
        const capped = new Budget({ maxTokens: 50, maxCalls: 1, maxUsd: .00001 });
        assert.equal((await capped.call(a, input, 'fake', () => assert.fail())).failure, 'budget');
        assert.equal(capped.calls, 0);
    }
    assert.throws(() => configuration({ agents: [{name:'A', provider:'openai'}, {name:'B'}] }), /disabled/);
    assert.throws(() => providerRequest({provider:'unknown'}, input, 'fake', 64), /Unknown/);
    assert.throws(() => configuration({ track:'tools' }), /declared/);
});

test('real Stockfish detects the missed defense and outputs a comparable fixed-node score', async t => {
    const judge = new Judge(2048);
    t.after(() => judge.stop());
    const history = ['g2g4', 'e7e5'];
    const grade = await judge.grade(history, 'f2f3');
    assert.ok(grade.blunder && grade.allowsMate);
    assert.equal(grade.played.mate, -1);
    assert.deepEqual(await judge.grade(history, grade.top.move).then(g => g.top), grade.top);
});

test('cutoff with a bound uses the last fully scored principal variation', async t => {
    const judge = new Judge(2048);
    t.after(() => judge.stop());
    const history = 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 f2f4 b4d6 d4d5 f6e4 c3e4 a7a6 e4d6 e8f8 d6c8 g7g5 d5e6 f8e8 e6d7 b8d7 d1d7 d8d7 f4g5'.split(' ');
    const score = await judge.search(history);
    assert.equal(score.move, 'd7c6');
    assert.equal(score.cp, -289);
});

test('a real worker pair with a ply cap produces unfinished games, never draws', async () => {
    const report = await benchmark(configuration({ maxPlies: 2, openingCount: 1, nodes: 512, recoveryCount: 0 }));
    assert.equal(report.games.length, 2);
    assert.equal(report.summary.table[0].score, null);
    assert.equal(report.summary.table[0].excluded, 2);
    assert.equal(report.summary.table[0].draws, 0);
    assert.equal(report.summary.headToHead[0].pairs, 0);
    assert.equal(JSON.stringify(report).includes(path.resolve(__dirname,'..')), false);
});

test('worker failures and protocol forfeits are distinct from on-board outcomes', async () => {
    const missing = localAdapter(path.join(__dirname, 'absent.js'), 1000);
    assert.equal((await missing.call({})).failure, 'adapter error');
    await missing.close();
    const stats = summarize({ manifest: { agents: [{name:'A'},{name:'B'}], openings: [['start']] }, recovery: [],
        games: [{ w: 'A', b: 'B', winner: 'b', forfeit: 'A', opening: 'start', decisions: [{ color: 'w', failure: 'illegal', ms: 2 }] }] });
    assert.equal(stats.table[1].losses, 1);
    assert.equal(stats.table[1].failures.illegal, 1);
    assert.equal(stats.table[0].chessGames, 0);
    assert.equal(stats.headToHead[0].pairs, 0);
    assert.equal(pairedInterval([1]), null);
    assert.deepEqual(pairedInterval([1,1,1]), [1,1]);
});
