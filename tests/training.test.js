'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { Chess } = require('../vendor/chess/chess.js');
const T = require('../training-core.js');
const P = require('../profile-data.js');
const sample = require('../replies.json');
const repertoire = require('node:vm').runInNewContext(
    readFileSync(path.join(__dirname, '../repertoire.js'), 'utf8') + '\nrepertoire');
const history = moves => T.branch({ moves });

test('PGN import restores the correct board after nested alternatives and keeps notes', () => {
    const lines = T.parsePgn('[Event "Study"]\n1.e4! {Center} e5 (1... c5 $1 {Sicilian} 2.Nf3 (2.Nc3)) 2.Nf3 Nc6 *');
    assert.deepEqual(lines.map(r => r.moves), ['e4 e5 Nf3 Nc6', 'e4 c5 Nc3', 'e4 c5 Nf3']);
    assert.deepEqual(lines[2].notes, ['Center', 'Sicilian', '']);
    const black = T.lessonLine(lines[2], 'b', 1);
    assert.equal(black.moves, 'e4 c5');
    assert.deepEqual(black.tips, ['Center Sicilian']);
    assert.equal(T.lessonLine(lines[2], 'w', 1).tips[1], 'Sicilian');
    assert.throws(() => T.lessonLine(T.parsePgn('1.e4')[0], 'b', 1), /no moves/);
});

test('invalid PGN and excessive branches fail before saving any drills', () => {
    for (const pgn of ['1.e5', '1.e4 e5 (c5', '1.-- e5', '1.e4 ()', '1.e4 {', '1.e4 * 1.d4 *',
        '[SetUp "1"]\n1.e4', '1.e4 e5 ' + '(1... c5) '.repeat(32)]) assert.throws(() => T.parsePgn(pgn), pgn);
    assert.throws(() => T.parsePgn('1.e4 e5 2.Bb9'), /2\. Bb9/);
});

test('reply coverage includes the opponent’s final move after the last drill prompt', () => {
    const line = T.lessonLine(T.parsePgn('1.e4 e5 2.Nf3 Nc6')[0], 'w', 1);
    assert.equal(line.moves, 'e4 e5 Nf3');
    const [row] = T.coverage(T.repertoireIndex([line]), 'w', null, 0, [history('e4 e5 Nf3 Nc6')]);
    assert.equal(row.total, 1);
    assert.equal(row.missing, 0);
});

test('transpositions share reply counts and distinguish castling, turn and en passant', () => {
    const index = T.repertoireIndex([{ moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5' }]);
    const [row] = T.coverage(index, 'w', null, 0, [
        history('Nf3 Nc6 e4 e5 Bc4 Nf6'), history('e4 e5 Nf3 Nc6 Bc4 Nf6'), history('e4 e5 Nf3 Nc6 Bc4 Bc5')
    ]);
    assert.equal(row.total, 3);
    assert.equal(row.missing, 2);
    assert.deepEqual(row.gaps, [{ san: 'Nf6', count: 2 }]);
    const key = T.key(new Chess().fen());
    for (const altered of [' b KQkq -', ' w KQ -', ' w KQkq c6']) {
        assert.notEqual(T.key(key.split(' ')[0] + altered), key);
    }
    assert.equal(T.key(key + ' 9 14'), key);
});

test('off-book review targets the player, including a reply to an early surprise', () => {
    const index = T.repertoireIndex([{ moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5' }]);
    assert.equal(T.departure(history('e4 e5 Ba6'), 'w', index), 2);
    assert.equal(T.departure(history('e4 e5 Nf3 d6 d4'), 'w', index), 4);
    assert.equal(T.departure(history('e4 e5 Nf3 d6'), 'w', index), -1);
    assert.equal(T.departure(history('e4 c6 d4'), 'w', index), 2);
    assert.equal(T.departure(history('d4 d5'), 'b', index), 1);
    assert.equal(T.departure(history('e4 e5 Nf3 Nc6 Bc4 Bc5'), 'w', index), -1);
});

test('reply sampling follows counts and excludes sparse or one-reply positions', () => {
    const line = { moves: 'e4 e5 Nf3 Nc6' };
    const id = T.key(history(line.moves).at(-1).before);
    const data = { positions: { [id]: { Nc6: [7,9,20], d6: [4,3,0] } } };
    const rows = T.choices(data, id, 1);
    assert.equal(T.pick(rows, () => .749).san, 'Nc6');
    assert.equal(T.pick(rows, () => .75).san, 'd6');
    assert.deepEqual([0,1,2].map(b => T.arenaSpots(line, data, b, 'w').length), [0,1,0]);
});

test('every published reply is legal and each built-in line can play every rating band', () => {
    assert.equal(sample.games, 80000);
    for (const [fen, replies] of Object.entries(sample.positions)) {
        const legal = new Chess(fen + ' 0 1').moves();
        for (const [move, counts] of Object.entries(replies)) {
            assert.ok(legal.includes(move), fen + ' ' + move);
            assert.equal(counts.length, T.bands.length);
            assert.ok(counts.every(n => Number.isInteger(n) && n >= 0));
        }
    }
    for (const [id, side] of [['openings','w'], ['defenses','b']]) {
        for (const group of repertoire[id]) for (const line of group.lines) {
            for (const band of T.bands.keys()) {
                const spot = T.arenaSpots(line, sample, band, side).at(-1);
                assert.ok(spot, line.title + ' ' + band);
                assert.equal(history([...spot.path, spot.rows[0].san].join(' ')).at(-1).color !== side, true);
            }
        }
    }
});

test('progress merges preserve highs, deleted books and the 160 latest game records', () => {
    const old = {}, current = {};
    const book = 'book-' + 'a'.repeat(24);
    P.put(old, book, JSON.stringify({ side: 'w', lines: T.parsePgn('1.e4') }), null, 1);
    P.put(current, book, '', null, 2);
    P.put(old, 'trial-openings-score', '32', null, 1);
    P.put(current, 'trial-openings-score', '7', null, 2);
    const id = i => 'encounter-' + i.toString(16).padStart(24, '0');
    for (let i = 1; i <= 161; i++) P.put(old, id(i), '{"moves":"e4"}', null, i);
    const merged = P.merge(current, old);
    assert.equal(merged[book][1], '');
    assert.equal(merged['trial-openings-score'][1], '32');
    assert.equal(merged[id(1)], undefined);
    assert.ok(merged[id(2)] && merged[id(161)]);
    assert.deepEqual(P.merge(old, merged), merged);
});
