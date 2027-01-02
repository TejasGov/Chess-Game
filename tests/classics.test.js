'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { classicGames, classicTree, classicDecisions } = require('../classics.js');
const { Chess } = require('../vendor/chess/chess.js');
const { configuration } = require('../benchmark/run.js');
const { summarize } = require('../benchmark/score.js');
const sample = require('../sample-run.json');

test('every historic and alternate line has a legal annotated path and one distinct finish', () => {
    assert.equal(classicGames.length, 6);
    let finishes = 0;
    for (const item of classicGames) {
        const tree = classicTree(item, Chess);
        const visited = new Set();
        for (const [index, line] of item.lines.entries()) {
            let node = tree;
            const moves = line.split(' ');
            for (const [i, san] of moves.entries()) {
                if (!(i % 2)) assert.equal(node.children.length, 1);
                node = node.children.find(c => c.branches.includes(index));
                assert.equal(node.move.san, san);
                assert.ok(node.note && typeof node.cues === 'string');
                if (node.cues) assert.match(node.cues, /^[a-h][1-8][a-h][1-8]( [a-h][1-8][a-h][1-8])*$/);
                assert.equal(node.historical, i < item.played && node.branches.includes(0));
                assert.equal(node.fen, node.move.after);
                if (san.endsWith('#')) assert.ok(new Chess(node.fen).isCheckmate());
            }
            assert.equal(node.children.length, 0);
            assert.deepEqual(node.branches, [index]);
            visited.add(node.prefix);
        }
        assert.equal(visited.size, item.lines.length);
        finishes += visited.size;
    }
    assert.equal(finishes, 17);
});

test('Gukesh captures a defended knight and the b-pawn branch splits again', () => {
    const root = classicTree(classicGames[0], Chess);
    const key = root.children[0];
    assert.equal(key.move.lan, 'e4c6');
    assert.equal(key.move.captured, 'n');
    assert.equal(key.fen.split(' ')[0], '1rq3k1/1p2rp2/2Q1p1pb/pRN4p/P1Pp4/3P2PP/5PB1/1R4K1');
    assert.deepEqual(key.children.map(c => c.move.san), ['Qxc6', 'bxc6', 'Qd8']);
    assert.ok(key.children.every(c => !c.historical));
    assert.deepEqual(key.children[1].children[0].children.map(c => c.move.san), ['Qxb8','Re8']);
});

test('each unique learner decision is tested once per agent and carries no match points', () => {
    const expected = classicGames.flatMap(g => Array.from(classicDecisions(classicTree(g, Chess)), node =>
        [g.id, node.prefix, node.children[0].move.lan]));
    assert.equal(expected.length, 46);
    assert.deepEqual(sample.classics.map(p => [p.id, p.prefix, p.expected]), expected);
    for (const p of sample.classics) {
        assert.equal(p.results.length, sample.manifest.agents.length);
        for (const r of p.results) assert.equal(r.match, r.move === p.expected);
    }
    assert.deepEqual(summarize({ ...sample, classics: [] }), sample.summary);
    const agents = sample.manifest.agents.map(a => ({ name: a.name, file: __filename }));
    assert.equal(configuration({ agents }).spec.classics, false);
    assert.equal(configuration({ agents, classics: true }).spec.classics, true);
    assert.throws(() => configuration({ classics: 'yes' }), /classics/);
});
