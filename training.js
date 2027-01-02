'use strict';

let repertoireVersion, trainingGame, samples;
const toolsNav = document.getElementById('lab-shortcuts');
const labButtons = Array.from(toolsNav.children);
const labChoices = new Map();
const analyzing = new Set();
const countText = (n, word, plural = word + 's') => n + ' ' + (n === 1 ? word : plural);
const make = studyElement;
const buttonFor = studyButton;
const linesFor = chapter => chapter.lessons.map(l => l.exercises[0]);
const trainingMode = side => modes.find(m => m.id === (side === 'w' ? 'openings' : 'defenses'));
const readRecords = prefix => Object.entries(playerStore.data)
    .filter(([k, [,v]]) => k.startsWith(prefix + '-') && v)
    .sort((a,b) => b[1][0] - a[1][0])
    .flatMap(([key, [time, json]]) => {
        try { return [{ ...JSON.parse(json), key, time }]; } catch { return []; }
    });

function reloadRepertoire() {
    const saved = readRecords('book');
    const version = JSON.stringify(saved);
    if (version === repertoireVersion) return;
    repertoireVersion = version;
    for (const side of ['w', 'b']) {
        const mode = trainingMode(side);
        mode.chapters = mode.chapters.filter(c => !c.custom);
        mode.steps = mode.steps.filter(s => !s.lesson.custom);
        for (const record of saved.filter(r => r.side === side)) {
            try {
                if (!Array.isArray(record.lines) || record.lines.length > 32 || !record.lines.length ||
                    typeof record.name !== 'string' || record.name.length > 64) continue;
                const title = record.name;
                const lessons = record.lines.map((raw, i) => {
                    if (typeof raw.moves !== 'string' || raw.moves.split(' ').length > 120) throw Error();
                    const line = Training.lessonLine(raw, side, i + 1);
                    return { id: record.key + '-' + i, title: line.title, family: title, custom: true, exercises: [line] };
                });
                mode.chapters.push({ title, lessons, icon: 'n', custom: record.key });
                for (const lesson of lessons) {
                    const key = lesson.id + '-0';
                    mode.steps.push({ lesson, exercise: lesson.exercises[0], index: 0, key });
                    if (preference('solved-' + key) === 'yes') mode.completed.add(key);
                }
            } catch { /* An invalid backup line must not interfere with the standard courses. */ }
        }
        mode.lessons = mode.chapters.flatMap(c => c.lessons);
        mode.completed = new Set(mode.steps.filter(s => preference('solved-' + s.key) === 'yes').map(s => s.key));
    }
}

function newTrainingGame(roomCode, color) {
    let id = playerStore.uid();
    // Reconnecting in the same tab must not duplicate a game or sync its invite code.
    if (roomCode && color) {
        try {
            const slot = 'opening-history-' + roomCode + color;
            id = sessionStorage.getItem(slot) || id;
            sessionStorage.setItem(slot, id);
        } catch { /* Guest storage may be disabled. */ }
    }
    trainingGame = { key: 'encounter-' + id, owner: playerStore.scope };
}
function encounterRows(side) {
    return readRecords('encounter').filter(r => r.side === side && typeof r.moves === 'string');
}
function storeEncounter(key, value) {
    const { key: ignored, time, ...payload } = value;
    playerStore.put(key, JSON.stringify(payload));
}
function saveOpeningGame(history, side, source, arena = null) {
    const record = arena || trainingGame;
    if (!record || record.owner !== playerStore.scope || playerStore.data[record.key] || !history.length) return;
    const sample = history.slice(0, 24);
    const mode = trainingMode(side);
    const index = Training.repertoireIndex(mode.steps.map(s => s.exercise));
    const ply = Training.departure(sample, side, index);
    const entry = { source, side, moves: sample.map(m => m.san).join(' '), ply };
    if (arena) Object.assign(entry, { family: arena.family, score: arena.score, band: arena.band });
    storeEncounter(record.key, entry);
    if (ply < 0) return;
    const message = byId('opening-report');
    if (!arena) {
        message.hidden = false;
        message.textContent = 'Checking your opening with Stockfish…';
    }
    gradeOpening(record.key, entry).then(() => {
        if (record !== trainingGame || playerStore.scope !== record.owner) return;
        message.textContent = entry.best ? 'Opening puzzle saved in Learn chess → ' + mode.title + ' → My mistakes.'
            : entry.checked ? 'Your first off-book decision passed the opening check.' : 'Opening saved. Retry analysis in My mistakes.';
    });
}

async function gradeOpening(key, entry) {
    const scope = playerStore.scope;
    if (analyzing.has(key)) return;
    analyzing.add(key);
    const engine = new StockfishSession();
    try {
        const history = Training.branch(entry).slice(0, entry.ply + 1);
        const move = history.at(-1);
        const line = history.map(m => m.lan);
        const before = await engine.search(line.slice(0, -1));
        const next = new Chess(move.after).isGameOver() ? null : await engine.search(line);
        const score = next ? whiteScore(next, opposite(move.color)) : move.san.endsWith('#') ?
            { unit: 'won', value: move.color === 'w' ? 1 : -1 } : { unit: 'cp', value: 0 };
        const grade = reviewMove(move, before, score, next?.best);
        if (scope !== playerStore.scope || !playerStore.data[key]) return;
        entry.checked = true;
        if (['Blunder', 'Mistake'].includes(grade.label)) {
            Object.assign(entry, { best: grade.best.san, reason: grade.reason, label: grade.label, variation: grade.variation });
        }
        storeEncounter(key, entry);
    } catch { /* Preserve the position for a manual retry when the worker is available. */ }
    finally {
        engine.stop();
        analyzing.delete(key);
        const panel = studyRoom.querySelector('.mistake-list');
        if (panel && scope === playerStore.scope) {
            panel.replaceChildren();
            mistakePanel(panel);
        }
    }
}

function labPage(tab) {
    enterStudyRoom();
    const top = make('div', null, 'lab-heading');
    top.append(buttonFor('← ' + activeMode.title, showPath), make('h2', activeMode.title + ' · ' + (Training.sideOf(activeMode) === 'w' ? 'White' : 'Black')));
    const nav = make('nav', null, 'lab-tabs');
    for (const b of labButtons) {
        const item = buttonFor(b.textContent, () => labPage(b.dataset.tool));
        item.setAttribute('aria-pressed', String(tab === b.dataset.tool));
        nav.append(item);
    }
    const area = make('section', null, 'lab-content');
    studyRoom.append(top, nav, area);
    if (tab === 'import') return importPanel(area);
    if (tab === 'timed') return trialPanel(area);
    if (tab === 'mistakes') return mistakePanel(area);
    area.textContent = 'Loading reply counts…';
    samples ??= fetch('replies.json').then(r => r.json());
    samples.then(sample => {
        if (!area.isConnected) return;
        if (tab === 'arena') arenaPanel(area, sample);
        else coveragePanel(area, sample);
    }).catch(() => {
        samples = null;
        area.textContent = 'Could not load the opening sample. Reopen this tab to retry.';
    });
}
for (const b of labButtons) b.onclick = () => labPage(b.dataset.tool);

function importPanel(area) {
    const title = make('input');
    title.placeholder = 'Repertoire name';
    title.maxLength = 48;
    title.setAttribute('aria-label', 'Repertoire name');
    const side = studySelect('Practice color', ['White', 'Black'], activeMode.id === 'openings' ? 0 : 1, () => preview());
    const pgn = make('textarea');
    pgn.placeholder = '1. e4 e5 (1... c5 {Fight for d4}) 2. Nf3 Nc6 3. Bc4 *';
    pgn.setAttribute('aria-label', 'PGN moves');
    pgn.spellcheck = false;
    const file = make('input');
    file.type = 'file';
    file.accept = '.pgn,.txt';
    file.setAttribute('aria-label', 'PGN file');
    const output = make('div', null, 'import-preview');
    const status = make('p');
    status.setAttribute('role', 'status');
    const fields = make('div', null, 'study-tools');
    fields.append(title, side);
    area.append(make('h2', 'Import a repertoire'), make('p', 'Paste one standard-start game with comments and variations, or open a PGN file. Only the selected lines and notes are saved.'), fields, pgn, file,
        buttonFor('Preview lines', preview, 'lab-primary'), status, output);
    pgn.oninput = () => { status.textContent = ''; output.replaceChildren(); };
    file.onchange = async () => {
        const input = file.files[0];
        if (!input) return;
        if (input.size > 120000) { status.textContent = 'Choose a smaller opening PGN.'; return; }
        pgn.value = await input.text();
        if (!title.value) title.value = input.name.replace(/\.pgn$/i, '').slice(0, 48);
        preview();
    };
    function preview() {
        output.replaceChildren();
        if (!pgn.value.trim()) { status.textContent = 'Paste moves or choose a file.'; return; }
        try {
            const lines = Training.parsePgn(pgn.value);
            const color = side.selectedIndex ? 'b' : 'w';
            const checks = [];
            for (const [i, raw] of lines.entries()) {
                const row = make('label');
                const box = make('input');
                box.type = 'checkbox';
                box.disabled = color === 'b' && raw.moves.split(' ').length < 2;
                box.checked = !box.disabled;
                checks.push(box);
                const details = make('div');
                details.append(make('strong', 'Line ' + (i + 1) + ' · ' + raw.moves));
                for (const [j, note] of raw.notes.entries()) if (note) details.append(make('small', raw.moves.split(' ')[j] + ' · ' + note));
                row.append(box, details);
                output.append(row);
            }
            status.textContent = 'Choose lines for ' + colors[color] + '. Drills stop after your last move.';
            output.append(buttonFor('Save selected lines', () => {
                const target = trainingMode(color);
                const name = title.value.trim() || 'My repertoire ' + (target.chapters.length - 5);
                if (target.chapters.some(c => c.title.toLowerCase() === name.toLowerCase())) {
                    status.textContent = 'Choose a different repertoire name.';
                    return;
                }
                const selected = lines.filter((_, i) => checks[i].checked);
                if (!selected.length) { status.textContent = 'Select at least one line.'; return; }
                const value = JSON.stringify({ side: color, name, lines: selected });
                if (value.length > 48000 || new TextEncoder().encode(JSON.stringify({ ...playerStore.data, pending: [Date.now(), value] })).length > 500000) {
                    status.textContent = 'Select fewer lines or remove an old import first.';
                    return;
                }
                const key = 'book-' + playerStore.uid();
                playerStore.put(key, value);
                reloadRepertoire();
                activeMode = target;
                remember('curriculum', target.id);
                showPath();
                const added = target.chapters.find(c => c.custom === key);
                if (added) openExercise(lessonStart(added.lessons[0]));
            }, 'lab-primary'));
        } catch (error) { status.textContent = error.message; }
    }
    for (const item of readRecords('book')) {
        const row = make('div', null, 'lab-row');
        const remove = buttonFor('Remove', () => {
            remove.textContent = 'Confirm removal';
            remove.onclick = () => {
                playerStore.put(item.key, '');
                reloadRepertoire();
                labPage('import');
            };
        });
        row.append(make('span', item.name + ' · ' + colors[item.side]), remove);
        area.append(row);
    }
}

function bandPicker(index, change, personal = false) {
    return studySelect('Opponent rating range', [...Training.bands.map(s => 'Lichess · ' + s),
        ...(personal ? ['My games'] : [])], index, change);
}
function showSource(area, sample) {
    const link = make('a', sample.source + ' · ' + sample.games.toLocaleString() + ' rated games ↗');
    link.href = 'https://database.lichess.org/';
    link.target = '_blank';
    link.rel = 'noopener';
    area.append(link, make('small', 'Counts use the moving player’s rating in the first 80,000 eligible games of the month.'));
}
function coveragePanel(area, sample) {
    const side = Training.sideOf(activeMode);
    const chapters = activeMode.chapters;
    const slot = playerStore.scope + side + 'coverage';
    const last = labChoices.get(slot);
    let family = Math.max(0, chapters.findIndex(c => c.title === last?.title)), band = last?.band ?? 1;
    const games = encounterRows(side).filter(r => r.source !== 'Arena').flatMap(row => {
        try { return [Training.branch(row)]; } catch { return []; }
    });
    function render() {
        labChoices.set(slot, { title: chapters[family].title, band });
        const tools = make('div', null, 'study-tools');
        tools.append(studySelect('Opening family', chapters.map(c => c.title), family, i => { family = i; render(); }),
            bandPicker(band, i => { band = i; render(); }, true));
        area.replaceChildren(make('h2', 'Which replies are missing?'), tools);
        const personal = band === 3;
        const index = Training.repertoireIndex(linesFor(chapters[family]));
        const rows = Training.coverage(index, side, personal ? null : sample, band, games);
        if (personal) area.append(make('small', 'Your recent solo and multiplayer games as ' + colors[side] + ' · ' + countText(games.length, 'game') + ' · first 12 moves'));
        else showSource(area, sample);
        area.append(make('p', rows.length ? 'Coverage is the share of replies at that position included in this family. Choose a move to play the position against the computer.' :
            'No matching positions yet. Try another source or play this opening in a game.'));
        for (const entry of rows) {
            const row = make('section', null, 'coverage-row');
            const percentage = Math.round(100 * (entry.total - entry.missing) / entry.total);
            row.append(make('strong', entry.path.join(' ')), make('small', percentage + '% covered · ' +
                countText(entry.total, 'reply', 'replies') + (entry.total < 12 ? ' · Small sample' : '')));
            const moves = make('div', null, 'study-actions');
            const visible = [...entry.gaps, ...entry.rows.filter(r => entry.moves.has(r.san))];
            const addMove = r => {
                const covered = entry.moves.has(r.san);
                moves.append(buttonFor(r.san + ' · ' + r.count + (covered ? ' ✓' : ' gap'), () => {
                    const s = activeMode.steps.find(s => chapters[family].lessons.includes(s.lesson) &&
                        Training.branch({ moves: s.exercise.fullMoves || s.exercise.moves })
                            .some(m => Training.key(m.before) === Training.key(entry.move.before)));
                    launchGame(s, { path: [...entry.path, r.san], note: 'Explore ' + r.san + ' · ' + r.count + ' of ' + entry.total + ' replies',
                        returnTo: 'coverage' });
                }, covered ? '' : 'gap'));
            };
            visible.slice(0, 5).forEach(addMove);
            if (visible.length > 5) {
                const more = buttonFor('All replies', () => { more.remove(); visible.slice(5).forEach(addMove); });
                moves.append(more);
            }
            row.append(moves);
            area.append(row);
        }
    }
    render();
}

function launchGame(step, options) {
    enterStudyRoom();
    closePractice = openingPractice(studyRoom, step, true, null, options);
}

function arenaPanel(area, sample) {
    const side = Training.sideOf(activeMode);
    const chapters = activeMode.chapters;
    const slot = playerStore.scope + side + 'arena';
    const last = labChoices.get(slot);
    let family = Math.max(0, chapters.findIndex(c => c.title === last?.title)), band = last?.band ?? 1;
    let variation = Math.max(0, chapters[family].lessons.findIndex(l => l.id === last?.lesson));
    function render() {
        const chapter = chapters[family];
        const lesson = chapter.lessons[variation];
        labChoices.set(slot, { title: chapter.title, lesson: lesson.id, band });
        const step = activeMode.steps.find(s => s.lesson === lesson);
        const spots = Training.arenaSpots(step.exercise, sample, band, side);
        const picks = make('div', null, 'study-tools');
        picks.append(studySelect('Opening family', chapters.map(c => c.title), family, i => {
            family = i; variation = 0; render();
        }), studySelect('Variation', chapter.lessons.map(l => l.title), variation, i => { variation = i; render(); }));
        const controls = make('div', null, 'arena-controls');
        area.replaceChildren(controls);
        controls.append(make('h2', 'Opening Arena'), make('p', 'Face one reply from a human game, then play the computer. Arena games are unrated.'),
            picks, bandPicker(band, i => { band = i; render(); }));
        const results = encounterRows(side).filter(r => r.source === 'Arena' && r.family === chapter.title && r.band === band);
        const record = [1, .5, 0].map(score => results.filter(r => r.score === score).length);
        controls.append(make('p', 'Recent results · ' + countText(record[0], 'win') + ' · ' + countText(record[1], 'draw') + ' · ' + countText(record[2], 'loss', 'losses')));
        if (spots.length) {
            const spot = spots.at(-1);
            const b = make('div', null, 'study-board');
            studyBoard(b, new Chess(spot.fen), side);
            const info = make('div', null, 'arena-preview');
            info.append(make('strong', spot.path.join(' ')), make('p', spot.total + ' replies · ' + spot.rows.length + ' different moves'),
                buttonFor('Start Arena game', () => {
                    const picked = Training.pick(spot.rows);
                    launchGame(step, { path: [...spot.path, picked.san], band, family: chapter.title, returnTo: 'arena',
                        note: 'Human reply · ' + picked.san + ' · ' + picked.count + ' of ' + spot.total + ' in ' + Training.bands[band] });
                }, 'lab-primary'));
            controls.append(info);
            area.prepend(b);
        } else area.append(make('p', 'This line needs at least 12 observed replies and two different moves. Choose another line or rating range.'));
        showSource(area, sample);
    }
    render();
}

function mistakePanel(area) {
    area.classList.add('mistake-list');
    const rows = encounterRows(Training.sideOf(activeMode));
    const puzzles = [];
    area.append(make('h2', 'My opening mistakes'), make('p', 'After a solo, Arena or multiplayer game, Stockfish checks your first off-book choice or response to a surprise. Only mistakes and blunders become puzzles.'));
    for (const entry of rows) {
        try {
            const history = Training.branch(entry);
            const move = history[entry.ply];
            if (!move) continue;
            if (analyzing.has(entry.key)) {
                area.append(make('small', 'Stockfish is checking ' + numberedMove(move) + '…'));
            } else if (!entry.checked) {
                const retry = buttonFor('Analyze ' + numberedMove(move), async () => {
                    retry.disabled = true;
                    await gradeOpening(entry.key, entry);
                });
                area.append(retry);
            } else if (entry.best && Array.isArray(entry.variation) && typeof entry.reason === 'string') {
                const best = new Chess(move.before).move(entry.best);
                puzzles.push({ ...entry, move, best });
            }
        } catch { /* Ignore unsupported historical entries. */ }
    }
    area.append(make('small', countText(rows.length, 'recent game') + ' · ' + countText(puzzles.length, 'puzzle')));
    if (puzzles.length) {
        const review = puzzles.filter(p => !p.solved || p.due <= Date.now());
        if (review.length) area.append(buttonFor('Practice due · ' + review.length, () => start(review), 'lab-primary'));
    }
    function start(errors) {
        leaveStudyRoom();
        pathScreen.hidden = true;
        match.hidden = false;
        openRematch({ errors, index: 0, opening: true, assisted: false });
    }
    for (const p of puzzles) {
        const row = make('div', null, 'lab-row');
        const desc = make('div');
        const when = p.solved && p.due > Date.now() ? 'Review ' + new Date(p.due).toLocaleDateString() : 'Due now';
        desc.append(make('strong', p.source + ' · ' + numberedMove(p.move) + ' · ' + p.label),
            make('small', when + (p.retained ? ' · Recalled after a week' : '')));
        row.append(desc, buttonFor('Retry', () => start([p])));
        area.append(row);
    }
}

function completeOpeningRetry(entry, assisted) {
    const row = encounterRows(entry.side).find(r => r.key === entry.key);
    if (!row) return;
    const now = Date.now();
    if (!assisted && row.solved && row.due <= now) row.retained = true;
    row.solved = !assisted;
    row.due = now + (assisted ? 0 : 7 * 86400000);
    storeEncounter(entry.key, row);
}

function trialPanel(area) {
    const { id, steps, completed, chapters } = activeMode;
    const key = 'trial-' + id + '-';
    const learned = steps.filter(s => completed.has(s.key));
    const best = kind => Number(playerStore.get(key + kind, '0'));
    const pool = studySelect('Trial repertoire', ['All variations', 'Completed variations', ...chapters.map(c => c.title)],
        learned.length ? 1 : 0, () => { start.disabled = pool.selectedIndex === 1 && !learned.length; });
    const start = buttonFor('Start 60 seconds', () => {
        const group = pool.selectedIndex - 2;
        const source = group < 0 ? group === -1 ? learned : steps : steps.filter(s => chapters[group].lessons.includes(s.lesson));
        runTrial(source, key);
    }, 'lab-primary');
    area.append(make('h2', '60-second trial'), make('p', 'Play your side from memory. Each correct move earns one point. A miss breaks your streak and gives you a new line. Review mistakes when time runs out.'),
        make('strong', 'Personal best · ' + countText(best('score'), 'move') + ' · ' + best('streak') + ' in a row'), pool, start);
}

function runTrial(source, key) {
    const side = Training.sideOf(activeMode);
    const owner = playerStore.scope;
    enterStudyRoom();
    const { board, panel, tools, trail } = studyLayout(studyRoom);
    const time = make('strong'), score = make('strong');
    const missed = [];
    let total = 0, streak = 0, peak = 0, index = 0, position, step, line, deck = [];
    let end, timer, closed = false;
    function close() { closed = true; clearInterval(timer); }
    closePractice = close;
    function recap(i = 0) {
        const item = missed[i];
        panel.replaceChildren();
        const block = make('div', null, 'study-block');
        block.append(make('h2', 'Time’s up'), make('p', total + ' correct · ' + missed.length + ' missed · Best streak ' + peak));
        const controls = make('div', null, 'study-actions');
        controls.append(buttonFor('Try again', () => runTrial(source, key), 'study-primary'),
            buttonFor('Choose lines', () => labPage('timed')));
        block.append(controls);
        panel.append(block);
        if (!item) return;
        const { tried, target, exercise } = item;
        studyBoard(board, new Chess(target.before), side, null, target.lan);
        const detail = make('div', null, 'study-block');
        detail.append(make('strong', 'Miss ' + (i + 1) + ' of ' + missed.length + ' · ' + exercise.lesson.family),
            make('p', 'You played ' + tried.san + '. This line uses ' + target.san + '.'),
            make('p', exercise.exercise.tips[Math.floor((Number(target.before.split(' ')[5]) - 1))]));
        const actions = make('div', null, 'study-actions');
        actions.append(buttonFor('Practice line', () => openExercise(exercise)));
        if (missed.length > 1) actions.append(buttonFor('Next miss', () => recap((i + 1) % missed.length)));
        detail.append(actions);
        panel.append(detail);
        trail.replaceChildren(make('span', exercise.lesson.title));
    }
    function finish() {
        if (closed) return;
        close();
        time.textContent = '0s';
        if (owner === playerStore.scope) {
            for (const [metric, value] of [['score', total], ['streak', peak]]) {
                if (value > Number(playerStore.get(key + metric, 0))) playerStore.put(key + metric, String(value));
            }
        }
        studyBoard(board, position, side);
        recap();
    }
    function tick() {
        const left = Math.ceil((end - performance.now()) / 1000);
        if (left <= 0) { finish(); return false; }
        time.textContent = left + 's left';
        return true;
    }
    function nextLine() {
        if (!deck.length) deck = [...source];
        step = deck.splice(Math.floor(Math.random() * deck.length), 1)[0];
        line = Training.branch(step.exercise);
        position = new Chess();
        index = 0;
        if (side === 'b') position.move(line[index++]);
    }
    function draw(feedback) {
        score.textContent = countText(total, 'point') + ' · Streak ' + streak;
        const info = make('div', null, 'study-block');
        info.append(make('small', colors[side] + ' to move'), make('h2', step.lesson.family),
            make('p', step.lesson.title), make('strong', feedback));
        panel.replaceChildren(info);
        trail.replaceChildren(...position.history().map(san => make('span', san)));
        studyBoard(board, position, side, line[index - 1], '', move => {
            if (closed || !tick()) return;
            const target = line[index];
            if (move.lan !== target.lan) {
                missed.push({ tried: move, target, exercise: step });
                streak = 0;
                nextLine();
                draw('Miss · Expected ' + target.san);
                return;
            }
            total++;
            peak = Math.max(peak, ++streak);
            position.move(line[index++]);
            if (index >= line.length) nextLine();
            else position.move(line[index++]);
            draw('+1 · ' + move.san);
        });
    }
    tools.append(buttonFor('← End trial', () => labPage('timed')), time, score);
    nextLine();
    draw('Follow the named variation.');
    end = performance.now() + 60000;
    tick();
    timer = setInterval(tick, 150);
}
