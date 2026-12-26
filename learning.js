'use strict';

const pathScreen = byId('path');
const lessons = course.flatMap(chapter => chapter.lessons);
const steps = lessons.flatMap(lesson => lesson.exercises.map((exercise, index) => ({
    lesson, exercise, index, key: lesson.id + '-' + index
})));
const completed = new Set(steps.filter(step => preference('solved-' + step.key, '') === 'yes').map(step => step.key));
let bookmark = preference('lesson', '');

function firstUnfinished(lesson) {
    return steps.find(step => (!lesson || step.lesson === lesson) && !completed.has(step.key));
}

function lessonStart(lesson) {
    return firstUnfinished(lesson) || steps.find(step => step.lesson === lesson);
}

function showPath() {
    stopClock();
    game = matchGame;
    practice = null;
    selected = null;
    targets = [];
    match.hidden = true;
    menu.hidden = true;
    window.chessScene?.setActive(false);
    pathScreen.hidden = false;
    const next = steps.find(step => step.key === bookmark && !completed.has(step.key)) || firstUnfinished();
    const progress = byId('course-progress');
    progress.max = steps.length;
    progress.value = completed.size;
    byId('course-summary').textContent = next
        ? completed.size + ' of ' + steps.length + ' exercises complete'
        : 'Path complete. Revisit any lesson to practice again.';
    const resume = byId('continue');
    resume.textContent = next ? (completed.size ? 'Continue' : 'Start') + ' · ' + next.lesson.title : 'Practice mixed calculation';
    resume.onclick = () => openExercise(next || lessonStart(lessons.at(-1)));
    const chapters = byId('chapters');
    chapters.replaceChildren();
    for (const chapter of course) {
        const group = document.createElement('details');
        group.open = chapter.lessons.includes(next?.lesson || lessons.at(-1));
        const summary = document.createElement('summary');
        const icon = imageFor('w', chapter.icon);
        icon.alt = '';
        const count = document.createElement('small');
        const done = chapter.lessons.filter(lesson => !firstUnfinished(lesson)).length;
        count.textContent = done + ' / ' + chapter.lessons.length;
        count.setAttribute('aria-label', done + ' of ' + chapter.lessons.length + ' lessons complete');
        summary.append(icon, chapter.title, count);
        group.append(summary);
        for (const lesson of chapter.lessons) {
            const button = document.createElement('button');
            const state = document.createElement('span');
            const remaining = firstUnfinished(lesson);
            if (!remaining) {
                state.textContent = '✓';
                state.setAttribute('aria-label', 'Complete');
            } else if (next?.lesson === lesson) {
                button.setAttribute('aria-current', 'step');
            }
            const length = document.createElement('small');
            length.textContent = lesson.seconds ? lesson.exercises.length + ' × ' + lesson.seconds + 's' : lesson.exercises.length + ' exercises';
            button.append(state, lesson.title, length);
            button.onclick = () => openExercise(lessonStart(lesson));
            group.append(button);
        }
        chapters.append(group);
    }
    window.scrollTo(0, 0);
}

function setLessonView(active) {
    for (const id of ['mode-title', 'menu-btn', 'game-panel']) byId(id).hidden = active;
    for (const id of ['lesson-heading', 'to-path', 'lesson-panel']) byId(id).hidden = !active;
    match.classList.toggle('learning', active);
}

byId('learn').onclick = showPath;
byId('to-path').onclick = showPath;
byId('path-menu').onclick = () => {
    pathScreen.hidden = true;
    setLessonView(false);
    showHome();
};

function giveFeedback(text, type = '') {
    const feedback = byId('feedback');
    feedback.textContent = text;
    feedback.className = type;
}

function openExercise(step) {
    stopClock();
    const { lesson, exercise, index } = step;
    game = lessonPosition(exercise);
    practice = { step, task: exercise, side: game.turn(), solved: null, suggestion: null, hinted: false };
    selected = null;
    targets = [];
    if (!completed.has(step.key)) {
        bookmark = step.key;
        remember('lesson', bookmark);
    }
    pathScreen.hidden = true;
    setLessonView(true);
    match.hidden = false;
    byId('lesson-chapter').textContent = course.find(chapter => chapter.lessons.includes(lesson)).title;
    byId('lesson-title').textContent = lesson.title;
    byId('concept').textContent = lesson.concept;
    byId('exercise-label').textContent = colors[practice.side] + ' to move · ' + (index + 1) + ' of ' + lesson.exercises.length;
    byId('goal').textContent = exercise.goal;
    byId('retry').hidden = false;
    byId('hint').hidden = false;
    byId('hint').textContent = 'Get a hint';
    byId('advance').hidden = true;
    giveFeedback('');
    byId('candidates').hidden = true;
    if (exercise.mistake) presentCandidates(exercise);
    if (lesson.seconds) prepareClock(lesson.seconds);
    drawBoard();
    window.scrollTo(0, 0);
}

function explainIllegalMove(name) {
    if (practice.deadline) {
        practice.missed = true;
        giveFeedback('Illegal move. Try again.', 'retry');
        return;
    }
    if (!selected) {
        giveFeedback('Select a ' + colors[game.turn()].toLowerCase() + ' piece first.');
        return;
    }
    const piece = pieces[game.get(selected).type];
    const message = game.isCheck() ? 'Your king must be safe after this move.'
        : 'The ' + piece + ' on ' + selected + ' cannot legally move to ' + name + '.';
    giveFeedback(message + ' ' + practice.task.hint, 'retry');
}

function attemptExercise(move) {
    if (practice.blocked || (practice.deadline && !updateClock())) return;
    const { step, task: exercise } = practice;
    const { lesson } = step;
    select(null);
    if (!matchesGoal(exercise, move)) {
        if (practice.deadline) {
            practice.missed = true;
            giveFeedback('Try again. The clock is still running.', 'retry');
            return;
        }
        const example = game.moves({ verbose: true }).find(candidate => matchesGoal(exercise, candidate));
        let reason = move.piece !== example.piece
            ? 'Try using the ' + pieces[example.piece] + ' for this exercise.'
            : 'Moving to ' + move.to + ' is legal. Try another square.';
        if (exercise.answer === '#') {
            const after = new Chess(move.after);
            if (after.isStalemate()) reason = 'That is stalemate. The king has no moves but is not in check.';
            else if (after.isCheck()) reason = 'That gives check, but the opponent can still reply.';
            else reason = 'That leaves the king out of check.';
        } else if (move.promotion) {
            reason = 'Try promoting to another piece.';
        } else if (move.captured && lesson.id === 'defense') {
            reason = 'The opponent can recapture on ' + move.to + '.';
        }
        giveFeedback(reason + ' ' + exercise.hint, 'retry');
        return;
    }
    practice.suggestion = null;
    const played = game.move(move);
    if (exercise.follow) {
        practice.reply = game.move(exercise.reply);
        practice.task = exercise.follow;
        practice.hinted = false;
        byId('hint').textContent = 'Get a hint';
        byId('goal').textContent = exercise.follow.goal;
        giveFeedback('You played ' + played.san + '. ' + colors[practice.reply.color] + ' replied ' + practice.reply.san + '.');
        drawBoard();
        return;
    }
    practice.solved = played;
    if (practice.deadline) finishClock();
    const counts = !lesson.seconds || !practice.untimed;
    if (counts) {
        completed.add(step.key);
        remember('solved-' + step.key, 'yes');
    }
    drawBoard();
    byId('exercise-label').textContent = 'Solved · ' + (step.index + 1) + ' of ' + lesson.exercises.length;
    giveFeedback('Correct. ' + exercise.explanation + (counts ? '' : ' Beat the clock to earn timed credit.'), 'success');
    byId('hint').hidden = true;
    if (!counts) {
        byId('start-clock').hidden = false;
        byId('start-clock').textContent = 'Try timed';
        byId('start-clock').onclick = () => openExercise(step);
        return;
    }
    const next = steps[steps.indexOf(step) + 1];
    const advance = byId('advance');
    advance.hidden = false;
    advance.textContent = next ? (next.lesson === lesson ? 'Next exercise' : 'Next lesson · ' + next.lesson.title) : 'View progress';
    advance.onclick = () => next ? openExercise(next) : showPath();
    if (bookmark === step.key) {
        bookmark = next?.key || '';
        remember('lesson', bookmark);
    }
    advance.scrollIntoView({ block: 'nearest' });
}

byId('retry').onclick = () => openExercise(practice.step);
byId('hint').onclick = () => {
    const exercise = practice.task;
    if (!practice.hinted) {
        giveFeedback(exercise.hint);
        byId('hint').textContent = 'Show move';
        practice.hinted = true;
        return;
    }
    const answer = game.moves({ verbose: true }).find(move => matchesGoal(exercise, move));
    practice.suggestion = answer;
    select(answer.from);
    const promotion = answer.promotion ? ' and promote to a ' + pieces[answer.promotion] : '';
    giveFeedback('The ' + pieces[answer.piece] + ' on ' + answer.from + ' is selected. Choose ' + answer.to + promotion + '.');
};

function presentCandidates(exercise) {
    const options = byId('candidates');
    options.replaceChildren();
    options.hidden = false;
    practice.blocked = true;
    byId('goal').textContent = 'Which move is a blunder?';
    byId('hint').hidden = true;
    const candidates = [exercise.mistake, exercise.alternative];
    if (Math.random() < .5) candidates.reverse();
    for (const san of candidates) {
        const move = game.moves({ verbose: true }).find(candidate => candidate.san === san);
        const button = document.createElement('button');
        button.append(imageFor(move.color, move.piece), move.from + ' → ' + move.to + (move.promotion ? '=Q' : ''));
        button.onclick = () => {
            if (san !== exercise.mistake) {
                giveFeedback(san + ' avoids the immediate threat. Compare the opponent’s strongest reply to the other move.', 'retry');
                return;
            }
            practice.reply = game.move(san);
            practice.blocked = false;
            options.hidden = true;
            byId('hint').hidden = false;
            byId('exercise-label').textContent = colors[game.turn()] + ' to move';
            byId('goal').textContent = exercise.goal;
            giveFeedback('You spotted ' + san + '. Now play the other side’s reply.');
            drawBoard();
        };
        options.append(button);
    }
}

let clockInterval;
function stopClock() {
    clearInterval(clockInterval);
    board.classList.remove('covered');
    for (const id of ['clock', 'start-clock', 'untimed']) byId(id).hidden = true;
}

function prepareClock(seconds) {
    const start = byId('start-clock');
    const untimed = byId('untimed');
    const bar = byId('time-bar');
    const best = preference('best-' + practice.step.key, '');
    byId('best').textContent = best ? 'Best ' + best + 's' : '';
    byId('remaining').textContent = seconds + 's';
    byId('clock').hidden = false;
    byId('hint').hidden = true;
    byId('retry').hidden = true;
    bar.max = seconds;
    bar.value = seconds;
    start.hidden = false;
    start.textContent = 'Start ' + seconds + 's challenge';
    untimed.hidden = false;
    practice.blocked = true;
    board.classList.add('covered');
    function reveal() {
        practice.blocked = false;
        board.classList.remove('covered');
        start.hidden = true;
        untimed.hidden = true;
        byId('retry').hidden = false;
        giveFeedback('');
        drawBoard();
        window.scrollTo(0, 0);
    }
    start.onclick = () => {
        if (practice.expired) openExercise(practice.step);
        practice.deadline = performance.now() + seconds * 1000;
        reveal();
        clockInterval = setInterval(updateClock, 100);
    };
    untimed.onclick = () => {
        if (practice.expired) openExercise(practice.step);
        practice.untimed = true;
        byId('clock').hidden = true;
        byId('hint').hidden = false;
        reveal();
    };
}

function updateClock() {
    const left = Math.max(0, (practice.deadline - performance.now()) / 1000);
    byId('remaining').textContent = Math.ceil(left) + 's';
    byId('time-bar').value = left;
    if (left > 0) return true;
    clearInterval(clockInterval);
    practice.blocked = true;
    practice.expired = true;
    select(null);
    if (byId('promotion').open) byId('promotion').close();
    byId('start-clock').hidden = false;
    byId('start-clock').textContent = 'Try again';
    byId('untimed').hidden = false;
    byId('retry').hidden = true;
    giveFeedback('Time’s up. Try another run or work through the position with hints.', 'retry');
    drawBoard();
    return false;
}

function finishClock() {
    clearInterval(clockInterval);
    const seconds = practice.step.lesson.seconds;
    const elapsed = (seconds - (practice.deadline - performance.now()) / 1000).toFixed(1);
    byId('remaining').textContent = elapsed + 's elapsed';
    const key = 'best-' + practice.step.key;
    if (!practice.missed && Number(elapsed) < Number(preference(key, 'Infinity'))) {
        remember(key, elapsed);
        byId('best').textContent = 'Personal best';
    }
}
