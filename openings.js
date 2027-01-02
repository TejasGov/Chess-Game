'use strict';

// Use a separate worker for coaching so opponent strength never limits the review.
// Only the latest board may update the panel. Reuse scores for repeated drills.
function openingCoach() {
    const cache = new Map();
    let session, busy;
    function stop() {
        session?.stop();
        session = null;
        busy = false;
    }
    async function review(output, history, side, over, candidate, fromPly = 0) {
        if (busy) stop();
        const worker = session ??= new StockfishSession();
        busy = true;
        const moves = candidate ? [...history, candidate] : history;
        const line = moves.map(m => m.lan);
        const last = moves.findLastIndex(m => m.color === side);
        async function at(count) {
            const prefix = line.slice(0, count);
            const key = prefix.join(' ');
            if (!cache.has(key)) {
                const answer = await worker.search(prefix);
                if (session !== worker) return;
                if (cache.size >= 256) cache.delete(cache.keys().next().value);
                cache.set(key, answer);
            }
            return cache.get(key);
        }
        output.textContent = 'Analyzing…';
        try {
            const current = over ? null : await at(line.length);
            if (worker !== session) return;
            output.replaceChildren();
            if (current) {
                const board = new Chess(moves.at(-1)?.after);
                const score = whiteScore(current, board.turn());
                const pv = current.line.slice(0, 4).map(lan => board.move(coordinateMove(lan)).san);
                output.append(studyElement('strong', (candidate ? 'If ' + candidate.san + ' · ' : '') +
                    'White eval ' + scoreText(score)), studyElement('p', 'Engine line · ' + pv.join('  ')));
            }
            if (last < fromPly) return;
            const before = await at(last);
            if (worker !== session) return;
            const finished = over && last === moves.length - 1;
            const after = finished ? null : await at(last + 1);
            if (worker !== session) return;
            const move = moves[last];
            const score = after ? whiteScore(after, opposite(side)) : move.san.endsWith('#') ?
                { unit: 'won', value: side === 'w' ? 1 : -1 } : { unit: 'cp', value: 0 };
            const grade = reviewMove(move, before, score, after?.best);
            output.append(studyElement('p', numberedMove(move) + ' · ' + grade.label +
                (grade.best.lan === move.lan ? '' : ' · Engine preferred ' + grade.best.san)),
                studyElement('small', grade.reason || 'White eval ' + scoreText(grade.score) + ' → ' + scoreText(score)));
        } catch {
            if (session === worker) {
                output.textContent = 'Review unavailable. Toggle it on again to retry.';
                stop();
            }
        } finally {
            if (session === worker) busy = false;
        }
    }
    return { stop, review };
}

// In a game the player can leave the line on any turn. Never steer a
// different position back into the book just because the ply count matches.
function stillInBook(history, book) {
    return history.length < book.length && history.every((move, i) => move.san === book[i]);
}

function openingPractice(root, initial, startGame, queue, special = null) {
    const { tools, board, trail, panel } = studyLayout(root);
    const { steps, chapters, id, title } = activeMode;
    const side = id === 'openings' ? 'w' : 'b';
    const coach = openingCoach();
    const family = step => chapters.find(c => c.lessons.includes(step.lesson));
    const inFamily = chapter => steps.filter(s => s.lesson.family === chapter.title);
    const repetitions = (s, kind = 'reps') => Number(preference(kind + '-' + s.key, '0')) || 0;
    const arena = special?.returnTo === 'arena';
    let attemptId, resigned, savedResult;
    let level = startingLevel(preference('practice-level', String(defaultLevel + 1)));
    let drillGuided = queue ? false : guided;
    let showEngine = !arena && !queue && preference('coach', 'off') === 'on';
    let step, position, book, free, boundary, followBook, hint, candidate, assisted, recorded, failure;
    let bot, timer, generation = 0;
    function cancel() {
        generation++;
        clearTimeout(timer);
        bot?.stop();
        bot = null;
        coach.stop();
    }

    function reset(next, gameMode, startAt, fromStart = false) {
        cancel();
        if (next !== initial || gameMode) queue = null;
        if (special) {
            attemptId = { key: 'encounter-' + playerStore.uid(), owner: playerStore.scope,
                band: special.band, family: special.family };
            savedResult = resigned = false;
        }
        step = next;
        book = step.exercise.moves.split(' ');
        position = new Chess();
        free = gameMode;
        followBook = fromStart;
        candidate = null;
        hint = recorded = failure = false;
        assisted = drillGuided || showEngine;
        const setup = free && !followBook ? startAt ?? book.length : Number(side === 'b');
        for (const san of special ? special.path : book.slice(0, setup)) position.move(san, { strict: true });
        boundary = position.history().length;
        if (!free) bookmarkStudy(step);
        update();
    }

    function playHere(move) {
        queue = null;
        free = true;
        boundary = position.history().length;
        candidate = null;
        if (move) position.move(move);
        update();
    }

    function attempt(move) {
        if (!free && book[position.history().length] !== move.san) {
            candidate = move;
            assisted = true;
            render();
            return;
        }
        position.move(move);
        candidate = null;
        hint = false;
        if (!free) {
            const count = position.history().length;
            if (count < book.length) position.move(book[count]);
            else if (!recorded) {
                recorded = true;
                remember('reps-' + step.key, String(repetitions(step) + 1));
                if (!assisted) remember('recall-' + step.key, String(repetitions(step, 'recall') + 1));
                const stage = Number(preference('due-' + step.key, '0'));
                const due = PlayerData.reviewTime(playerStore.data, step.key);
                if (assisted || Date.now() >= due || !stage) {
                    remember('due-' + step.key, assisted ? 0 : Math.min(stage + 1, 5));
                }
                saveStudyStep(step);
                bookmarkStudy(steps[steps.indexOf(step) + 1]);
            }
        }
        update();
    }

    function update() {
        render();
        if (!free || resigned || position.isGameOver() || position.turn() === side || failure) return;
        const revision = generation;
        timer = setTimeout(async () => {
            if (revision !== generation) return;
            try {
                const strength = levels[level];
                const history = position.history({ verbose: true });
                let reply = followBook && stillInBook(history, book) ? book[history.length] : beginnerMove(position, strength);
                if (!reply) {
                    bot ??= new StockfishSession(Math.max(1320, strength.elo));
                    const result = await bot.search(history.map(m => m.lan));
                    if (revision !== generation) return;
                    reply = coordinateMove(result.best);
                }
                position.move(reply);
            } catch {
                if (revision !== generation) return;
                failure = true;
            }
            render();
        }, 360);
    }

    function undo() {
        cancel();
        failure = false;
        candidate = null;
        do position.undo();
        while (position.history().length > boundary && position.turn() !== side);
        update();
    }

    function render() {
        const chapter = family(step);
        const lines = inFamily(chapter);
        const history = position.history({ verbose: true });
        const count = history.length;
        const done = !free && count === book.length;
        const over = resigned || position.isGameOver();
        if (over && arena && !savedResult) {
            savedResult = true;
            attemptId.score = resigned ? 0 : position.isCheckmate() ? Number(position.turn() !== side) : .5;
            saveOpeningGame(history, side, 'Arena', attemptId);
        }
        const turn = !over && !done && position.turn() === side;
        const index = Math.floor(count / 2);
        const nextLine = lines[(lines.indexOf(step) + 1) % lines.length];
        tools.replaceChildren(studyButton('← ' + title, showPath),
            studySelect('Opening family', chapters.map(c => c.title), chapters.indexOf(chapter),
                i => reset(inFamily(chapters[i])[0], free, undefined, followBook)),
            studySelect('Variation', lines.map(s => s.lesson.title), lines.indexOf(step), i => reset(lines[i], free, undefined, followBook)));
        if (special) tools.replaceChildren(studyButton(arena ? '← Arena' : '← Coverage',
            () => labPage(special.returnTo)), studyElement('strong', chapter.title + ' · Unrated'));
        const modes = studyElement('div', null, 'study-switch');
        const drill = studyButton('Drill line', () => reset(step, false));
        const vs = studyButton('Play variation', () => { if (!free) reset(step, true); });
        vs.title = 'Start a game from the end of this variation';
        drill.setAttribute('aria-pressed', String(!free));
        vs.setAttribute('aria-pressed', String(free));
        modes.append(drill, vs);
        const status = studyElement('div', null, 'study-block');
        panel.replaceChildren(status);
        if (special) status.append(studyElement('strong', special.note));
        else status.append(modes);
        if (free) {
            status.append(studySelect('Opponent difficulty', levels.map((l, i) => 'Level ' + (i + 1) + ' · ' + l.name), level, i => {
                cancel();
                level = i;
                remember('practice-level', String(i + 1));
                failure = false;
                update();
            }));
        } else {
            const style = studyElement('div', null, 'study-stat');
            const n = repetitions(step);
            style.append(studyElement('strong', n + (n === 1 ? ' rep' : ' reps') +
                ' · ' + repetitions(step, 'recall') + ' from memory'),
                studyButton(drillGuided ? 'Switch to recall' : 'Switch to guided', () => {
                    guided = drillGuided = !drillGuided;
                    if (guided) assisted = true;
                    remember('style', guided ? 'guided' : 'recall');
                    byId('study-options').querySelector('input[value="' + (guided ? 'guided' : 'recall') + '"]').checked = true;
                    describeStyle();
                    hint = false;
                    render();
                }));
            status.append(style);
        }
        if (queue) status.append(studyElement('small', 'Recall session · ' + queue.length + (queue.length === 1 ? ' line left' : ' lines left')));
        const info = studyElement('div', null, 'study-block');
        info.setAttribute('role', 'status');
        const heading = resigned ? 'Resigned · Computer wins' : done ? 'Variation complete' : over ? (position.isCheckmate() ?
            colors[opposite(position.turn())] + ' wins by checkmate' : 'Draw') :
            failure ? 'Opponent unavailable' : !turn ? 'Computer thinking…' :
            colors[side] + ' to move' + (position.isCheck() ? ' · Check' : '') +
            (free ? '' : ' · ' + (index + 1) + ' of ' + step.exercise.tips.length);
        info.append(studyElement('h2', heading));
        if (candidate) {
            info.append(studyElement('p', candidate.san + ' is legal and leaves the selected line. Try again, or play it in a game.'));
        }
        if (free && followBook && !over) {
            info.append(studyElement('p', stillInBook(history, book) ?
                'The computer follows this variation until you play a different move.' :
                'The book line has ended. Play on against the computer.'));
        }
        if (done || !special && free && boundary === book.length && count <= boundary + 1 && !over) info.append(studyElement('p', step.exercise.takeaway));
        else if (!free) info.append(studyElement('p', drillGuided || hint ?
            book[count] + ' · ' + step.exercise.tips[index] : 'Recall the next move in this variation.'));
        if (done) info.append(studyElement('small', assisted ? 'For a memory rep, use recall with hints and live review off.' : 'From memory. Repeat the line or test it against the computer.'));
        if (done) {
            const due = PlayerData.reviewTime(playerStore.data, step.key);
            info.append(studyElement('small', 'Next review · ' + new Date(due).toLocaleString([], {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            })));
        }
        const controls = studyElement('div', null, 'study-actions');
        if (done && queue) controls.append(studyButton(queue.length > 1 ? 'Next drill →' : 'Finish review',
            () => queue.length > 1 ? openExercise(queue[1], false, queue.slice(1)) : showPath(), 'study-primary'));
        if (failure) controls.append(studyButton('Retry computer', () => { cancel(); failure = false; update(); }));
        if (!free && !done && !drillGuided) controls.append(studyButton('Hint', () => { hint = assisted = true; render(); }));
        if (arena && !over) {
            const resign = studyButton('Resign', () => {
                resign.textContent = 'Confirm resignation';
                resign.onclick = () => { cancel(); resigned = true; failure = false; render(); };
            });
            controls.append(resign);
        }
        if (!arena && free && count > boundary && history.slice(boundary).some(m => m.color === side)) {
            controls.append(studyButton('Take back', undo));
        }
        if (!arena || over) controls.append(studyButton(free ? 'Rematch' : done ? 'Repeat line' : 'Restart', () => reset(step, free, boundary, followBook), done ? 'study-primary' : ''));
        if (free && !special) controls.append(studyButton(followBook ? 'Start after opening' : 'Play from start',
            () => reset(step, true, undefined, !followBook)));
        if (!free) controls.append(studyButton(candidate ? 'Play ' + candidate.san + ' vs computer' :
            done ? 'Play this position' : 'Play from here', () => playHere(candidate), candidate ? 'study-primary' : ''));
        if (special && over) controls.append(studyButton(arena ? 'Arena results' : 'Reply coverage', () => labPage(special.returnTo), 'study-primary'));
        if ((done || over) && !special && !queue) {
            controls.append(studyButton('Next variation →', () => reset(nextLine, free, undefined, followBook)));
            if (done && nextLine === lines[0] && steps[steps.indexOf(step) + 1]) {
                controls.append(studyButton('Next opening →', () => reset(steps[steps.indexOf(step) + 1], false)));
            }
        }
        info.append(controls);
        panel.append(info);
        const live = studyElement('div', null, 'study-block');
        const toggle = studyElement('label', 'Live Stockfish review', 'study-stat');
        const check = studyElement('input');
        check.type = 'checkbox';
        check.checked = showEngine;
        check.onchange = () => {
            showEngine = check.checked;
            if (showEngine) assisted = true;
            remember('coach', showEngine ? 'on' : 'off');
            render();
        };
        toggle.append(check);
        live.append(toggle);
        if (!arena) panel.append(live);
        if (showEngine) {
            const output = studyElement('div', null, 'study-analysis');
            live.append(output);
            if (!turn && free && !over && !failure) {
                coach.stop();
                output.textContent = 'Review follows the computer reply.';
            } else coach.review(output, history, side, candidate ? new Chess(candidate.after).isGameOver() : over, candidate, free && !recorded ? boundary : 0);
        } else coach.stop();
        const cue = !free && !done && hint ? position.moves({ verbose: true }).find(m => m.san === book[count]).lan : '';
        studyBoard(board, position, side, history.at(-1), cue, turn ? attempt : null);
        trail.replaceChildren(...history.map(move => studyElement('span', numberedMove(move))));
        if (!history.length) trail.append(studyElement('span', 'Starting position'));
        trail.scrollLeft = trail.scrollWidth;
    }
    reset(initial, startGame);
    return cancel;
}
