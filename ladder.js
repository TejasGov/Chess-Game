'use strict';

const units = ['Foundations', 'Tactics', 'Conversion', 'Calculation', 'Advanced'];
let chosenStage;

// One flat SVG and three existing piece sprites. The stairs share an
// isometric projection with their landings, even when the map scales.
function staircase() {
    const steps = Array.from({ length: 7 }, (_, i) =>
        `<g transform="translate(${79 + i * 8} ${94 + i * 16})">
            <path fill="var(--riser)" d="M-12 6l8 4v14l-8-4z"/>
            <path fill="var(--edge)" d="M-4 10l32-16v14l-32 16z"/>
            <path fill="url(#stone)" d="M-12 6l32-16 8 4-32 16z"/>
        </g>`).reverse().join('');
    return `<svg class="stair-art" aria-hidden="true" viewBox="0 0 218 420">
        <defs>
            <linearGradient id="stone" x2="0.95" y2="0.45">
                <stop stop-color="var(--stone-start)"/><stop offset="1" stop-color="var(--stone-end)"/>
            </linearGradient>
            <linearGradient id="brass" x2="1" y2="0.5">
                <stop stop-color="#ffebba"/><stop offset="1" stop-color="#dfa454"/>
            </linearGradient>
            <g id="flight">${steps}</g>
            <g id="landing">
                <path fill="var(--edge)" d="M-50 0v15L0 40V25z"/>
                <path fill="var(--riser)" d="M50 0v15L0 40V25z"/>
                <path fill="var(--tile)" d="M-50 0L0-25 50 0 0 25z"/>
                <path fill="none" stroke="#fff9" stroke-width="1.5" d="M-43 0L0-21.5 43 0 0 21.5z"/>
                <ellipse cy="1" rx="22" ry="8" fill="#180e0326"/>
            </g>
        </defs>
        <use href="#flight"/><use href="#flight" transform="translate(218 140) scale(-1 1)"/>
        <use href="#landing" x="54" y="81"/>
        <use href="#landing" x="164" y="221"/>
        <use href="#landing" x="54" y="361"/>
    </svg>`;
}

function renderLadder(next, focusUnit = false) {
    const root = byId('ladder');
    const { steps, completed } = activeMode;
    const queue = steps.filter(step => revisit.has(step.key));
    const current = ladder.find(stage => stage.lessons.includes(next?.lesson)) || ladder.at(-1);
    chosenStage ??= current.stage;
    const unit = Math.floor((chosenStage - 1) / 3);
    const group = ladder.slice(unit * 3, unit * 3 + 3);
    const stage = ladder[chosenStage - 1];
    const stageSteps = steps.filter(step => stage.lessons.includes(step.lesson));
    const resume = stage === current ? next : stageSteps.find(step => !completed.has(step.key));
    const number = n => String(n).padStart(2, '0');
    const arrow = '<svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>';
    // All titles and icons are from the bundled curriculum.
    root.innerHTML = `
        <div class="ladder-top">
            <h2>Learning path</h2>
            <div class="overall">
                <span>${completed.size} / ${steps.length} exercises</span>
                <progress aria-label="Path progress" value="${completed.size}" max="${steps.length}"></progress>
            </div>
            <button class="plain" id="famous-games">Famous games</button>
            <button class="plain" id="review-misses" ${queue.length ? '' : 'disabled'}
                title="Missed exercises and hints are saved here. Solve them unaided to clear them.">
                <svg class="icon"><use href="#restart"/></svg>Review misses · ${queue.length}
            </button>
        </div>
        <nav class="units" aria-label="Learning units">
            ${units.map((title, i) => `<button ${i === unit ? 'aria-current="page"' : ''}>
                <span>${i + 1}</span>${title}</button>`).join('')}
        </nav>
        <div class="ladder-layout">
            <div class="trail">
                <div class="scenery" aria-hidden="true">${staircase()}</div>
                <div class="landings"></div>
            </div>
            <section class="syllabus" aria-label="Stage lessons">
                <div class="stage-intro">
                    <small>Stage ${number(stage.stage)} of ${ladder.length}</small>
                    <h3>${stage.title}</h3>
                    <p>${stage.objective}</p>
                    <button class="action" id="stage-start">${resume ? (stageSteps.some(s => completed.has(s.key)) ? 'Continue' : 'Start stage') : 'Practice again'} ${arrow}</button>
                </div>
                <div class="stage-lessons"></div>
            </section>
        </div>
        <p class="puzzle-credit">Game positions from the <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noopener">Lichess puzzle database</a> · CC0</p>`;
    byId('famous-games').onclick = () => openExercise(lessonStart(steps.find(s => s.lesson.classic?.id === 'gukesh').lesson));
    byId('review-misses').onclick = () => {
        reviewQueue = queue;
        openExercise(queue[0]);
    };
    byId('stage-start').onclick = () => openExercise(resume || stageSteps[0]);
    const tabs = root.querySelector('.units').children;
    Array.from(tabs).forEach((button, i) => {
        button.onclick = () => {
            chosenStage = i === Math.floor((current.stage - 1) / 3) ? current.stage : i * 3 + 1;
            renderLadder(next, true);
        };
    });
    if (focusUnit) tabs[unit].focus({ preventScroll: true });
    const scene = root.querySelector('.scenery');
    const landings = scene.querySelectorAll('use[href="#landing"]');
    for (const [i, item] of group.entries()) {
        const selected = item === stage;
        const sprite = imageFor('w', item.icon);
        sprite.alt = '';
        scene.append(sprite);
        if (selected) landings[i].classList.add('gold');
        const tasks = steps.filter(step => item.lessons.includes(step.lesson));
        const done = tasks.filter(step => completed.has(step.key)).length;
        const misses = tasks.filter(step => revisit.has(step.key)).length;
        const progress = done < tasks.length ? done + ' / ' + tasks.length + ' exercises'
            : misses ? 'Complete · ' + misses + ' to review' : '✓ Mastered';
        const button = document.createElement('button');
        button.setAttribute('aria-pressed', String(selected));
        button.innerHTML = `<span><small>Stage ${number(item.stage)}</small>
            <strong>${item.title}</strong>
            <span>${progress}</span></span>${arrow}`;
        button.onclick = () => {
            chosenStage = item.stage;
            renderLadder(next);
            root.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
            if (window.matchMedia('(max-width: 760px)').matches) {
                root.querySelector('.syllabus').scrollIntoView({ block: 'start' });
            }
        };
        root.querySelector('.landings').append(button);
    }
    for (const [i, lesson] of stage.lessons.entries()) {
        const button = document.createElement('button');
        const done = stageSteps.filter(s => s.lesson === lesson && completed.has(s.key)).length;
        const total = lesson.exercises.length;
        if (lesson === resume?.lesson) button.setAttribute('aria-current', 'step');
        if (done === total) button.classList.add('passed');
        if (lesson.checkpoint) button.classList.add('checkpoint');
        button.innerHTML = `<span>${done === total ? '✓' : lesson.checkpoint ? '★' : i + 1}</span>
            ${lesson.title}<small>${lesson.seconds ? lesson.seconds + 's · ' : ''}${done} / ${total}</small>${arrow}`;
        button.onclick = () => openExercise(lessonStart(lesson));
        root.querySelector('.stage-lessons').append(button);
    }
}
