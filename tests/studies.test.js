const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const browser = vm.createContext({ window: {} });
for (const file of ['vendor/chess/chess.js', 'lessons.js', 'advanced.js', 'stockfish.js', 'positions.js', 'classics.js', 'course.js', 'repertoire.js', 'mates.js', 'studies.js', 'piece-styles.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), browser);
}
const curricula = vm.runInContext('curricula', browser);
const ids = new Set(curricula.path.chapters.flatMap(chapter => chapter.lessons.map(lesson => lesson.id)));

for (const mode of ['openings', 'defenses', 'mates']) {
    const chapters = curricula[mode].chapters;
    test(mode + ' has multiple variations for each family', () => {
        assert.ok(chapters.length >= (mode === 'mates' ? 8 : 6));
        for (const chapter of chapters) {
            assert.ok(chapter.lessons.length >= 2);
            for (const lesson of chapter.lessons) {
                assert.ok(!ids.has(lesson.id), 'Duplicate progress key ' + lesson.id);
                ids.add(lesson.id);
            }
        }
    });
    for (const chapter of chapters) {
        test(chapter.title + ' can be played through in guided and recall practice', () => {
            for (const lesson of chapter.lessons) {
                const [line] = lesson.exercises;
                const reference = browser.lessonPosition({ position: line.position || '' });
                for (const san of line.moves.split(' ')) {
                    assert.equal(reference.move(san, { strict: true }).san, san);
                }
                for (const guided of [false, true]) {
                    const { position, task, reply } = browser.startStudy(mode, line, guided);
                    const learner = position.turn();
                    if (mode !== 'mates') assert.equal(learner, mode === 'openings' ? 'w' : 'b');
                    assert.equal(Boolean(reply), mode === 'defenses');
                    const enemyKing = position.board().flat().find(p => p?.type === 'k' && p.color !== learner);
                    assert.ok(!position.isAttacked(enemyKing.square, learner));
                    let count = 0;
                    for (let current = task; current; current = current.follow) {
                        assert.equal(position.turn(), learner);
                        assert.equal(current.number, ++count);
                        assert.ok(current.hint && current.explanation);
                        assert.equal(current.goal.includes(current.hint), guided);
                        const options = position.moves({ verbose: true });
                        const answers = options.filter(move => browser.matchesGoal(current, move));
                        assert.equal(answers.length, 1);
                        if (mode === 'mates' && !current.follow) {
                            assert.equal(options.filter(move => move.san.endsWith('#')).length, 1);
                        }
                        position.move(answers[0]);
                        assert.equal(Boolean(current.reply), Boolean(current.follow));
                        if (current.follow) position.move(current.reply, { strict: true });
                    }
                    assert.equal(count, line.tips.length);
                    assert.equal(position.fen(), reference.fen());
                    assert.equal(position.isCheckmate(), mode === 'mates');
                }
            }
        });
    }
}

test('all six designs have distinct square, transparent WebP sprites for both sides', () => {
    const files = new Set();
    const designs = vm.runInContext('Object.keys(pieceMaterials)', browser);
    assert.deepEqual([...designs].sort(), ['classic', 'gothic', 'indian', 'italian', 'modern', 'soviet']);
    for (const design of designs) {
        for (const color of 'wb') {
            for (const type of 'kqrbnp') {
                const src = browser.pieceSource(design, color, type);
                const data = fs.readFileSync(path.join(__dirname, '..', src));
                assert.equal(data.toString('ascii', 0, 4), 'RIFF', src);
                assert.equal(data.toString('ascii', 8, 16), 'WEBPVP8X', src);
                assert.ok(data[20] & 0x10, 'Missing alpha channel in ' + src);
                assert.equal(data.readUIntLE(24, 3) + 1, 256, src);
                assert.equal(data.readUIntLE(27, 3) + 1, 256, src);
                files.add(data.toString('base64'));
            }
        }
    }
    assert.equal(files.size, 72);
});
