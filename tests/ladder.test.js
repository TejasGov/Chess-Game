const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const app = vm.createContext({});
for (const file of ['vendor/chess/chess.js', 'engine.js', 'levels.js', 'stockfish.js',
    'lessons.js', 'advanced.js', 'positions.js', 'classics.js', 'course.js', 'drills.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), app);
}
const { levels, ladder, course, ladderPositions } = vm.runInContext('({levels, ladder, course, ladderPositions})', app);

test('difficulty settings migrate, default to beginner and select legal moves', () => {
    assert.equal(levels.length, 10);
    assert.equal(levels[0].elo, 400);
    assert.equal(app.startingLevel('', ''), 0);
    assert.equal(app.startingLevel('', '1510'), 5);
    assert.equal(app.startingLevel('4', '1510'), 3);
    const game = app.lessonPosition({ position: 'e4' });
    const before = game.fen();
    for (const [index, level] of levels.entries()) {
        assert.ok(index === 0 || level.elo > levels[index - 1].elo);
        const result = app.beginnerMove(game, level, () => 0);
        if (index < 4) {
            assert.ok(game.moves().includes(result.san));
            const simple = app.beginnerMove(game, level, () => level.casual + .01);
            assert.ok(game.moves().includes(simple.san));
        } else assert.equal(result, null);
        if (index) assert.equal(app.beginnerMove(game, level, () => .999), null);
        assert.equal(game.fen(), before);
    }
});

test('blunder drills skip computer moves, keep both players in local games and exclude mistakes', () => {
    const entries = ['w', 'b', 'w'].map((color, i) => ({ move: { color }, label: i === 2 ? 'Mistake' : 'Blunder' }));
    assert.deepEqual(app.playerBlunders(entries, null), entries.slice(0, 2));
    assert.deepEqual(app.playerBlunders(entries, 'w'), [entries[1]]);
    assert.deepEqual(app.playerBlunders(entries, 'b'), [entries[0]]);
});

test('the ladder preserves old lesson IDs, has one checkpoint per stage and uses unique puzzles', () => {
    assert.equal(ladder.length, 15);
    const lessons = ladder.flatMap(stage => stage.lessons);
    const ids = new Set(lessons.map(lesson => lesson.id));
    assert.equal(ids.size, lessons.length);
    for (const lesson of course.flatMap(stage => stage.lessons)) assert.ok(lessons.includes(lesson));
    for (const stage of ladder) {
        assert.equal(stage.lessons.at(-1).checkpoint, true);
        assert.equal(stage.lessons.at(-1).exercises.length, 3);
    }
    const exercises = lessons.flatMap(lesson => lesson.exercises);
    const puzzles = exercises.filter(ex => ex.puzzle);
    assert.equal(new Set(puzzles.map(ex => ex.puzzle)).size, puzzles.length);
    assert.equal(puzzles.length, 252);
    assert.equal(exercises.length, 336);
});

const lines = new Map(Object.values(ladderPositions).flat().map(row => [row[0], row[2].split(' ')]));
for (const stage of ladder) {
    test('stage ' + stage.stage + ' challenges have legal setups, answers and replies', () => {
        for (const lesson of stage.lessons) {
            if (!lesson.checkpoint && !lesson.id.startsWith('games-')) continue;
            for (const ex of lesson.exercises) {
                const pos = app.lessonPosition(ex);
                const line = lines.get(ex.puzzle);
                if (line) assert.equal(pos.move(app.coordinateMove(ex.setupMove)).lan, line[0]);
                let count = 0;
                for (let task = ex; task; task = task.follow) {
                    assert.ok(!pos.isGameOver(), ex.puzzle);
                    const lan = line ? line[2 * count + 1] : task.answer;
                    const answer = pos.move(app.coordinateMove(lan));
                    assert.ok(app.matchesGoal(task, answer), ex.puzzle);
                    count++;
                    if (task.follow) assert.equal(pos.move(task.reply).lan, line[2 * count]);
                }
                if (line) {
                    assert.equal(count, ex.total);
                    assert.ok(!app.explainLine(pos, ex).includes('undefined'));
                }
            }
        }
    });
}
