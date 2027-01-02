'use strict';

function reviewMode(active) {
    for (const id of ['game-panel', 'mode-title', 'menu-btn']) byId(id).hidden = active;
    for (const id of ['review-panel', 'review-title', 'close-review']) byId(id).hidden = !active;
    for (const input of Object.values(playerNames)) input.readOnly = active;
    match.classList.toggle('reviewing', active);
}

function scoreText(score) {
    if (score.unit === 'won') return score.value > 0 ? '1–0' : '0–1';
    if (score.unit === 'mate') return (score.value < 0 ? '−' : '+') + 'M' + Math.abs(score.value);
    return (score.value > 0 ? '+' : '') + (score.value / 100).toFixed(2);
}

function moveTitle(index, move) {
    return (Math.floor(index / 2) + 1) + (move.color === 'w' ? '. ' : '… ') + move.san;
}

function displayFrame(frame) {
    const { move, best } = reviewedMoves[review.index];
    const shown = frame === 'best' ? best : frame === 'played' ? move : null;
    review.position = new Chess(shown ? shown.after : move.before);
    review.highlight = shown;
    for (const button of byId('compare').children) {
        button.setAttribute('aria-pressed', String(button.dataset.frame === frame));
    }
    drawBoard();
}

function updateReviewNav() {
    byId('prev-review').disabled = review.index === 0;
    byId('next-review').disabled = review.index >= reviewedMoves.length - 1;
    byId('review-index').textContent = 'Move ' + (review.index + 1) + ' of ' + moves.length;
}

function selectReviewMove(index, manual = true) {
    if (!reviewedMoves[index]) return;
    if (manual) review.interacted = true;
    review.index = index;
    const { move, best, label, score, after, reason, variation } = reviewedMoves[index];
    byId('review-detail').hidden = false;
    byId('played-move').textContent = moveTitle(index, move);
    byId('move-grade').className = label.toLowerCase();
    byId('move-grade').textContent = label;
    byId('eval-change').textContent = 'White eval after play  ' + scoreText(score) + ' → ' + scoreText(after);
    byId('review-reason').hidden = !reason;
    byId('review-reason').textContent = reason;
    byId('show-best').textContent = 'Best · ' + best.san;
    byId('best-line').textContent = 'Best line  ' + variation.join('  ');
    const list = byId('review-list');
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const row = list.children[index];
    row.setAttribute('aria-current', 'step');
    if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
        list.scrollTop = row.offsetTop - list.clientHeight / 2;
    }
    updateReviewNav();
    displayFrame('played');
    if (manual && board.getBoundingClientRect().top < 0) {
        board.scrollIntoView({ block: 'start' });
    }
}

function addReviewRow(entry, index) {
    const { move, best, label } = entry;
    const count = byId(move.color + '-' + label);
    if (count) count.textContent = Number(count.textContent) + 1;
    const row = document.createElement('button');
    const grade = document.createElement('span');
    grade.textContent = label;
    grade.className = label.toLowerCase();
    const idea = document.createElement('span');
    idea.textContent = move.lan === best.lan ? '—' : best.san;
    row.append(moveTitle(index, move), grade, idea);
    row.onclick = () => selectReviewMove(index);
    byId('review-list').append(row);
    const done = index + 1;
    byId('analysis-bar').value = done;
    byId('analysis-progress').textContent = done === moves.length ? 'Complete' : done + ' / ' + moves.length;
    if (index === 0) selectReviewMove(0, false);
    else updateReviewNav();
}

async function openReview() {
    if (!result || !moves.length) return;
    if (byId('result').open) byId('result').close();
    reviewMode(true);
    byId('practice-blunders').hidden = true;
    const state = review = { position: matchGame, highlight: moves.at(-1), index: 0, interacted: false };
    byId('analysis-error').hidden = true;
    byId('review-detail').hidden = true;
    byId('review-list').replaceChildren();
    byId('review-panel').scrollTop = 0;
    byId('grading').open = false;
    byId('analysis-progress').textContent = 'Analyzing…';
    byId('analysis-bar').max = moves.length;
    byId('analysis-bar').value = 0;
    for (const count of document.querySelectorAll('#review-stats [id]')) count.textContent = '0';
    window.scrollTo(0, 0);
    drawBoard();
    if (reviewedMoves.length === moves.length) {
        reviewedMoves.forEach(addReviewRow);
    } else {
        reviewedMoves = [];
        const session = state.session = new StockfishSession();
        try {
            await analyzeGame(session, moves.slice(), entry => {
                if (review !== state) return;
                reviewedMoves.push(entry);
                addReviewRow(entry, reviewedMoves.length - 1);
            });
        } catch (error) {
            if (review === state) {
                byId('analysis-progress').textContent = 'Interrupted';
                byId('analysis-error').hidden = false;
            }
            return;
        } finally {
            session.stop();
        }
    }
    if (review !== state) return;
    prepareBlunders();
    if (state.interacted) return;
    // Jump to a teachable moment once, unless the player is already browsing.
    const firstBlunder = reviewedMoves.findIndex(entry => entry.label === 'Blunder');
    const firstMistake = reviewedMoves.findIndex(entry => entry.label === 'Mistake');
    selectReviewMove(firstBlunder >= 0 ? firstBlunder : Math.max(0, firstMistake), false);
}

byId('analyze').onclick = byId('review-game').onclick = byId('retry-review').onclick = openReview;
byId('close-review').onclick = () => {
    review.session?.stop();
    review = null;
    reviewMode(false);
    renderMatch();
    window.scrollTo(0, 0);
};
byId('prev-review').onclick = () => selectReviewMove(review.index - 1);
byId('next-review').onclick = () => selectReviewMove(review.index + 1);
for (const button of byId('compare').children) {
    button.onclick = () => {
        review.interacted = true;
        displayFrame(button.dataset.frame);
    };
}
document.addEventListener('keydown', event => {
    if (!review || !reviewedMoves.length || document.querySelector('dialog[open]') ||
        event.target.closest('input, .square') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        selectReviewMove(review.index + (event.key === 'ArrowRight' ? 1 : -1));
    }
});
