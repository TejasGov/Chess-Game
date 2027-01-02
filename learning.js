'use strict';

const pathScreen = byId('path');
const modes = Object.entries(curricula).map(([id, curriculum]) => {
    const lessons = curriculum.chapters.flatMap(chapter => chapter.lessons);
    const steps = lessons.flatMap(lesson => lesson.exercises.map((exercise, index) => ({
        lesson, exercise, index, key: lesson.id + '-' + index
    })));
    const completed = new Set(steps.filter(step => preference('solved-' + step.key, '') === 'yes').map(step => step.key));
    const storageKey = id === 'path' ? 'lesson' : 'lesson-' + id;
    return { ...curriculum, id, lessons, steps, completed, storageKey, bookmark: preference(storageKey, '') };
});
let activeMode = modes.find(mode => mode.id === preference('curriculum', 'path')) || modes[0];
let guided = preference('style', 'guided') !== 'recall';

for (const button of byId('modes').children) {
    button.onclick = () => {
        activeMode = modes.find(mode => mode.id === button.dataset.mode);
        remember('curriculum', activeMode.id);
        showPath();
    };
}
function describeStyle() {
    byId('style-help').textContent = guided
        ? 'See each move and why it works.'
        : 'Play from memory. Ask for a hint if needed.';
}
for (const radio of document.querySelectorAll('#study-options input')) {
    radio.checked = radio.value === (guided ? 'guided' : 'recall');
    radio.onchange = () => {
        guided = radio.value === 'guided';
        remember('style', radio.value);
        describeStyle();
    };
}
describeStyle();

function firstUnfinished(lesson) {
    const { steps, completed } = activeMode;
    return steps.find(step => (!lesson || step.lesson === lesson) && !completed.has(step.key));
}

function lessonStart(lesson) {
    return firstUnfinished(lesson) || activeMode.steps.find(step => step.lesson === lesson);
}

const revisit = new Set(preference('revisit', '').split(',').filter(Boolean));
let reviewQueue;

function queueForReview() {
    if (practice.rematch) practice.rematch.assisted = true;
    if (practice.rematch || activeMode.id !== 'path') return;
    practice.assisted = true;
    revisit.add(practice.step.key);
    remember('revisit', [...revisit].join(','));
}

const studyRoom = byId('study-room');
let closePractice;
function leaveStudyRoom() {
    closePractice?.();
    closePractice = null;
    studyRoom.hidden = true;
    studyRoom.replaceChildren();
    pathScreen.querySelector('.course-layout').hidden = false;
}

function enterStudyRoom() {
    leaveStudyRoom();
    game = matchGame;
    practice = null;
    match.hidden = true;
    pathScreen.hidden = false;
    pathScreen.querySelector('.course-layout').hidden = true;
    studyRoom.hidden = false;
    window.scrollTo(0, 0);
}

function saveStudyStep(step, assisted = false) {
    activeMode.completed.add(step.key);
    remember('solved-' + step.key, 'yes');
    if (step.lesson.classic) {
        if (assisted) revisit.add(step.key);
        else revisit.delete(step.key);
        remember('revisit', [...revisit].join(','));
    }
}

function bookmarkStudy(step) {
    if (reviewQueue) return;
    activeMode.bookmark = step?.key || '';
    remember(activeMode.storageKey, activeMode.bookmark);
}

function openClassicLesson(step) {
    enterStudyRoom();
    const { steps, completed } = activeMode;
    const find = (item, branch) => steps.find(s => s.lesson.classic === item && s.index === branch);
    const nextStep = item => {
        const last = find(item, item.lines.length - 1);
        return steps[steps.indexOf(last) + 1];
    };
    mountClassics(studyRoom, {
        item: step.lesson.classic, branch: step.index, back: showPath,
        completed: (item, branch) => completed.has(find(item, branch).key),
        onChoose(item, branch) {
            chosenStage = item.stage;
            if (!completed.has(find(item, branch).key)) bookmarkStudy(find(item, branch));
        },
        onFinish(item, branch, assisted) {
            const done = find(item, branch);
            saveStudyStep(done, assisted);
            bookmarkStudy(firstUnfinished(done.lesson) || nextStep(item));
        },
        nextLabel: reviewQueue ? 'Next review →' : 'Next lesson →',
        onNext(item) {
            const next = reviewQueue ? reviewQueue[reviewQueue.indexOf(step) + 1] : nextStep(item);
            if (next) openExercise(next);
            else showPath();
        }
    });
}

function showPath() {
    leaveStudyRoom();
    reloadRepertoire();
    cancelPreview();
    reviewQueue = null;
    stopClock();
    game = matchGame;
    practice = null;
    selected = null;
    targets = [];
    match.hidden = true;
    menu.hidden = true;
    window.chessScene?.setActive(false);
    pathScreen.hidden = false;
    const { id, title, description, steps, completed, bookmark, lessons } = activeMode;
    const isPath = id === 'path';
    for (const button of byId('modes').children) {
        if (button.dataset.mode === id) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    }
    byId('course-title').textContent = title;
    byId('course-description').textContent = description;
    byId('study-options').hidden = isPath;
    byId('lesson-heading').textContent = isPath ? 'Learn chess' : title;
    byId('to-path').lastChild.textContent = isPath ? 'Path' : 'Back';
    const next = steps.find(step => step.key === bookmark && !completed.has(step.key)) || firstUnfinished();
    byId('game-practice').hidden = !['openings', 'defenses'].includes(id);
    if (id === 'openings' || id === 'defenses') {
        const learned = steps.filter(s => completed.has(s.key));
        const when = s => PlayerData.reviewTime(playerStore.data, s.key);
        const due = learned.filter(s => when(s) <= Date.now()).sort((a, b) => when(a) - when(b));
        const review = byId('daily-review');
        review.textContent = 'Review due · ' + due.length;
        review.disabled = !due.length;
        review.onclick = () => openExercise(due[0], false, due);
        const mix = byId('shuffle-lines');
        mix.disabled = learned.length < 2;
        mix.title = 'Finish two lines to practice them in random order from memory.';
        mix.onclick = () => {
            const queue = [...learned];
            for (let i = queue.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [queue[i], queue[j]] = [queue[j], queue[i]];
            }
            openExercise(queue[0], false, queue);
        };
    }
    byId('opening-game').onclick = () => openExercise(next || steps[0], true);
    const progress = byId('course-progress');
    progress.setAttribute('aria-label', title + ' progress');
    progress.max = steps.length;
    progress.value = completed.size;
    byId('course-summary').textContent = next
        ? completed.size + ' of ' + steps.length + (isPath ? ' exercises complete' : ' scenarios complete')
        : 'Complete. Choose a lesson to practice again.';
    const resume = byId('continue');
    resume.textContent = next ? (completed.size ? 'Continue' : 'Start') + ' · ' + (next.lesson.family || next.lesson.title) : 'Practice again';
    resume.onclick = () => openExercise(next || steps[0]);
    const chapters = byId('chapters');
    chapters.replaceChildren();
    pathScreen.classList.toggle('ladder-mode', isPath);
    chapters.hidden = isPath;
    byId('ladder').hidden = !isPath;
    if (isPath) {
        renderLadder(next);
        window.scrollTo(0, 0);
        return;
    }
    for (const chapter of activeMode.chapters) {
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
            if (!isPath) {
                const total = lesson.exercises[0].tips.length;
                length.textContent = total + (total === 1 ? ' move' : ' moves');
            }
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
byId('to-path').onclick = () => practice?.rematch ? leaveRematch() : showPath();
byId('path-menu').onclick = () => {
    leaveStudyRoom();
    pathScreen.hidden = true;
    setLessonView(false);
    showHome();
};

function giveFeedback(text, type = '') {
    byId('preview-reply').hidden = true;
    const feedback = byId('feedback');
    feedback.textContent = text;
    feedback.className = type;
}

function openExercise(step, playGame = false, queue = null) {
    leaveStudyRoom();
    cancelPreview();
    stopClock();
    const { lesson, exercise, index } = step;
    if (lesson.classic) return openClassicLesson(step);
    if (['openings', 'defenses'].includes(activeMode.id)) {
        enterStudyRoom();
        closePractice = openingPractice(studyRoom, step, playGame, queue);
        return;
    }
    const study = lesson.family ? startStudy(activeMode.id, exercise, guided) : null;
    game = study ? study.position : lessonPosition(exercise);
    const reply = exercise.setupMove ? game.move(coordinateMove(exercise.setupMove)) : study?.reply;
    practice = {
        step, task: study?.task || exercise, side: game.turn(), reply,
        solved: null, suggestion: null, hinted: false
    };
    selected = null;
    targets = [];
    if (!reviewQueue && !activeMode.completed.has(step.key)) {
        activeMode.bookmark = step.key;
        remember(activeMode.storageKey, step.key);
    }
    pathScreen.hidden = true;
    setLessonView(true);
    match.hidden = false;
    const chapter = activeMode.chapters.find(group => group.lessons.includes(lesson));
    if (!study && !reviewQueue) chosenStage = chapter.stage;
    byId('lesson-chapter').textContent = study ? (guided ? 'Guided practice' : 'Recall practice')
        : reviewQueue ? 'Review · ' + (reviewQueue.indexOf(step) + 1) + ' of ' + reviewQueue.length
        : 'Stage ' + chapter.stage + ' · ' + chapter.title;
    byId('lesson-title').textContent = lesson.family || lesson.title;
    byId('variation').hidden = !study;
    byId('variation').textContent = study ? lesson.title : '';
    byId('notation').hidden = true;
    byId('concept').textContent = lesson.concept;
    byId('exercise-label').textContent = colors[practice.side] + ' to move · ' + (index + 1) + ' of ' + lesson.exercises.length;
    byId('goal').textContent = exercise.goal;
    byId('retry').hidden = false;
    byId('hint').hidden = false;
    byId('hint').textContent = 'Get a hint';
    byId('advance').hidden = true;
    giveFeedback('');
    byId('candidates').hidden = true;
    if (study) renderStudy();
    if (exercise.puzzle) renderChallenge();
    if (exercise.mistake) presentCandidates(exercise);
    if (lesson.seconds) prepareClock(lesson.seconds);
    drawBoard();
    window.scrollTo(0, 0);
}

function renderChallenge() {
    const { task, step, solved } = practice;
    const { exercise, lesson, index } = step;
    byId('exercise-label').textContent = 'Position ' + (index + 1) + ' of ' + lesson.exercises.length +
        (solved ? ' · Solved' : ' · ' + colors[game.turn()] + ' to move');
    byId('goal').textContent = solved ? (game.isCheckmate() ? 'Checkmate' : 'Line complete')
        : task.goal;
    byId('notation').hidden = false;
    byId('notation').textContent = moveNotation();
}

function moveNotation() {
    return game.history({ verbose: true }).map((move, i) => {
        const number = move.before.split(' ')[5];
        const prefix = move.color === 'w' ? number + '. ' : i === 0 ? number + '… ' : '';
        return prefix + move.san;
    }).join(' ');
}

function renderStudy() {
    const { task, step, side, solved } = practice;
    const total = step.exercise.tips.length;
    byId('exercise-label').textContent = solved ? total + (total === 1 ? ' move played' : ' moves played')
        : colors[side] + ' to move · ' + task.number + ' of ' + total;
    byId('goal').textContent = solved ? (game.isCheckmate() ? 'Checkmate' : 'Variation complete') : task.goal;
    const notation = byId('notation');
    notation.textContent = moveNotation();
    notation.hidden = !notation.textContent;
    practice.hinted = guided;
    byId('hint').textContent = guided ? 'Show move' : 'Get a hint';
}

function explainIllegalMove(name) {
    if (selected) queueForReview();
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
    giveFeedback(practice.rematch || practice.step.lesson.family ? message : message + ' ' + practice.task.hint, 'retry');
}

function attemptExercise(move) {
    if (practice.blocked || (practice.deadline && !updateClock())) return;
    const { step, task: exercise } = practice;
    const { lesson } = step;
    const { completed, steps } = activeMode;
    select(null);
    if (!matchesGoal(exercise, move)) {
        queueForReview();
        if (practice.deadline) {
            practice.missed = true;
            giveFeedback('Try again. The clock is still running.', 'retry');
            return;
        }
        if (lesson.family && !guided && !practice.hinted) {
            giveFeedback(move.san + ' is legal. Try another move to follow this line.', 'retry');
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
        } else if (move.to === example.to) {
            reason = 'Right square. Use the ' + pieces[example.piece] + ' on ' + example.from + '.';
        } else if (move.captured && lesson.id === 'defense') {
            reason = 'The opponent can recapture on ' + move.to + '.';
        }
        if (step.exercise.puzzle) {
            giveFeedback(exercise.answer === '#' ? reason : move.san + ' differs from the puzzle line. Try another move.', 'retry');
            offerReply(move);
        } else {
            giveFeedback(lesson.family && guided ? reason : reason + ' ' + exercise.hint, 'retry');
        }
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
        if (lesson.family) renderStudy();
        if (step.exercise.puzzle) renderChallenge();
        giveFeedback(lesson.family ? '' : 'You played ' + played.san + '. ' + colors[practice.reply.color] + ' replied ' + practice.reply.san + '.');
        drawBoard();
        return;
    }
    practice.solved = played;
    if (practice.deadline) finishClock();
    const counts = !lesson.seconds || !practice.untimed;
    if (counts) {
        if (!practice.assisted && revisit.delete(step.key)) remember('revisit', [...revisit].join(','));
        completed.add(step.key);
        remember('solved-' + step.key, 'yes');
    }
    drawBoard();
    byId('exercise-label').textContent = 'Solved · ' + (step.index + 1) + ' of ' + lesson.exercises.length;
    if (lesson.family) renderStudy();
    if (step.exercise.puzzle) renderChallenge();
    const explanation = step.exercise.puzzle ? explainLine(game, step.exercise) : exercise.explanation;
    const note = !counts ? ' Beat the clock to earn timed credit.'
        : practice.assisted ? ' Saved for another try without help.' : reviewQueue ? ' Cleared from review.' : '';
    giveFeedback('Correct. ' + explanation + note, 'success');
    byId('hint').hidden = true;
    if (!counts) {
        byId('start-clock').hidden = false;
        byId('start-clock').textContent = 'Try timed';
        byId('start-clock').onclick = () => openExercise(step);
        return;
    }
    const advance = byId('advance');
    advance.hidden = false;
    if (reviewQueue) {
        const next = reviewQueue[reviewQueue.indexOf(step) + 1];
        advance.textContent = next ? 'Next review' : 'View progress';
        advance.onclick = () => next ? openExercise(next) : showPath();
        advance.scrollIntoView({ block: 'nearest' });
        return;
    }
    const next = steps[steps.indexOf(step) + 1];
    advance.textContent = next ? (next.lesson === lesson ? 'Next exercise' : 'Next lesson · ' + next.lesson.title) : 'View progress';
    if (lesson.family && next) advance.textContent = next.lesson.family === lesson.family
        ? 'Next scenario' : 'Next · ' + next.lesson.family;
    advance.onclick = () => next ? openExercise(next) : showPath();
    let bookmark = next?.key || '';
    if (lesson.checkpoint && next?.lesson !== lesson) {
        const stage = ladder[chosenStage - 1];
        const pending = stage.lessons.map(firstUnfinished).find(Boolean);
        const finished = !pending;
        if (pending) bookmark = pending.key;
        const checkpoint = steps.filter(item => item.lesson === lesson);
        const clean = checkpoint.filter(item => completed.has(item.key) && !revisit.has(item.key)).length;
        byId('exercise-label').textContent = 'Checkpoint · ' + clean + ' of ' + checkpoint.length + ' solved unaided';
        const misses = steps.filter(item => stage.lessons.includes(item.lesson) && revisit.has(item.key));
        if (misses.length) {
            const reviewButton = byId('preview-reply');
            reviewButton.hidden = false;
            reviewButton.textContent = 'Review stage misses · ' + misses.length;
            reviewButton.onclick = () => {
                reviewQueue = misses;
                openExercise(misses[0]);
            };
        }
        advance.textContent = finished && next ? 'Continue to stage ' + (chosenStage + 1) : 'View progress';
        advance.onclick = () => {
            if (finished && next) chosenStage++;
            showPath();
        };
    }
    if (activeMode.bookmark === step.key) {
        activeMode.bookmark = bookmark;
        remember(activeMode.storageKey, activeMode.bookmark);
    }
    advance.scrollIntoView({ block: 'nearest' });
}

byId('retry').onclick = () => practice.rematch ? openRematch(practice.rematch) : openExercise(practice.step);
byId('hint').onclick = () => {
    queueForReview();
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
                queueForReview();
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
    queueForReview();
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
