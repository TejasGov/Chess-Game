const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const browser = vm.createContext({});
for (const file of ['vendor/chess/chess.js', 'lessons.js', 'advanced.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), browser);
}

const ids = new Set();
for (const chapter of vm.runInContext('course', browser)) {
    for (const lesson of chapter.lessons) {
        test(lesson.title + ' has legal, solvable exercises', () => {
            assert.ok(!ids.has(lesson.id), 'Progress keys must be unique');
            ids.add(lesson.id);
            for (const exercise of lesson.exercises) {
                const position = browser.lessonPosition(exercise);
                const other = position.turn() === 'w' ? 'b' : 'w';
                const king = position.board().flat().find(piece => piece?.color === other && piece.type === 'k');
                assert.ok(!position.isAttacked(king.square, position.turn()), 'Opponent starts in check');
                assert.ok(!position.isGameOver(), 'Game already over');
                if (exercise.mistake) {
                    position.move(exercise.alternative, { strict: true });
                    position.undo();
                    position.move(exercise.mistake, { strict: true });
                }
                const answers = position.moves({ verbose: true }).filter(move => browser.matchesGoal(exercise, move));
                assert.ok(answers.length > 0, exercise.goal);
                if (exercise.answer !== '#') assert.equal(answers.length, exercise.answer.split(' ').length);
                for (const move of answers) {
                    position.move(move);
                    if (exercise.reply) {
                        position.move(exercise.reply, { strict: true });
                        const finish = position.moves({ verbose: true }).find(option => browser.matchesGoal(exercise.follow, option));
                        assert.ok(finish, exercise.follow.goal);
                        position.move(finish);
                        if (exercise.follow.answer === '#') assert.ok(position.isCheckmate());
                        position.undo();
                        position.undo();
                    }
                    if (exercise.answer === '#') assert.ok(position.isCheckmate());
                    position.undo();
                }
            }
        });
    }
}
