'use strict';

function playerBlunders(entries, bot) {
    return entries.filter(entry => entry.label === 'Blunder' && entry.move.color !== bot);
}

function prepareBlunders() {
    const errors = playerBlunders(reviewedMoves, onlineRoom?.color ? opposite(onlineRoom.color) : computer);
    const button = byId('practice-blunders');
    button.hidden = !errors.length;
    button.textContent = 'Practice blunders · ' + errors.length;
    button.onclick = () => {
        const returnIndex = review.index;
        reviewMode(false);
        review = null;
        openRematch({ errors, index: 0, returnIndex });
    };
}

function openRematch(rematch) {
    cancelPreview();
    const { errors, index } = rematch;
    const { move, best } = errors[index];
    stopClock();
    setLessonView(true);
    game = new Chess(move.before);
    selected = null;
    targets = [];
    const hint = 'Look for a move with the ' + pieces[best.piece] + ' on ' + best.from + '.';
    practice = { rematch, task: { answer: best.lan, hint }, side: move.color };
    byId('lesson-heading').textContent = rematch.opening ? 'Opening practice' : 'Blunder practice';
    byId('to-path').lastChild.textContent = rematch.opening ? 'Mistakes' : 'Review';
    byId('lesson-chapter').textContent = (rematch.opening ? 'Puzzle ' : 'Blunder ') + (index + 1) + ' of ' + errors.length;
    byId('lesson-title').textContent = 'Try move ' + move.before.split(' ')[5] + ' again';
    byId('concept').textContent = colors[move.color] + ' played ' + move.san + ' in the game. What could you play instead?';
    byId('exercise-label').textContent = colors[move.color] + ' to move';
    byId('goal').textContent = 'Find Stockfish’s top move or give checkmate.';
    for (const id of ['candidates', 'variation', 'advance', 'notation']) byId(id).hidden = true;
    byId('retry').hidden = byId('hint').hidden = false;
    byId('hint').textContent = 'Get a hint';
    giveFeedback('');
    drawBoard();
    window.scrollTo(0, 0);
}

function attemptRematch(move) {
    const { errors, index, returnIndex } = practice.rematch;
    const entry = errors[index];
    select(null);
    if (!matchesGoal(practice.task, move) && !move.san.endsWith('#')) {
        practice.rematch.assisted = true;
        const detail = move.lan === entry.move.lan ? entry.reason : 'Stockfish preferred a different move in this review.';
        giveFeedback(move.san + ' · ' + detail + ' Try again.', 'retry');
        offerReply(move);
        return;
    }
    const opening = practice.rematch.opening;
    if (opening) completeOpeningRetry(entry, practice.rematch.assisted);
    practice.suggestion = null;
    practice.solved = game.move(move);
    drawBoard();
    byId('exercise-label').textContent = 'Solved · ' + move.san;
    byId('goal').textContent = move.san.endsWith('#') ? 'Checkmate.' : 'Best line  ' + entry.variation.join('  ');
    giveFeedback('Your original move ' + entry.move.san + ' ' + entry.reason[0].toLowerCase() + entry.reason.slice(1), 'success');
    byId('hint').hidden = true;
    const next = index + 1 < errors.length;
    const advance = byId('advance');
    advance.hidden = false;
    advance.textContent = opening ? (next ? 'Next puzzle' : 'Back to mistakes') : next ? 'Next blunder' : 'Back to review';
    advance.onclick = next ? () => openRematch({ errors, index: index + 1, returnIndex, opening }) : leaveRematch;
    advance.scrollIntoView({ block: 'nearest' });
}

function leaveRematch() {
    cancelPreview();
    const { returnIndex, opening } = practice.rematch;
    practice = null;
    selected = null;
    targets = [];
    game = matchGame;
    setLessonView(false);
    if (opening) return labPage('mistakes');
    openReview();
    selectReviewMove(returnIndex, false);
}

// A counterfactual lives on a separate board. Leaving, retrying, or closing
// the preview cancels the worker without touching the puzzle or game history.
function cancelPreview() {
    const preview = practice?.preview;
    if (!preview) return;
    practice.preview = null;
    practice.blocked = false;
    preview.session.stop();
    byId('exercise-label').textContent = preview.label;
    byId('goal').textContent = preview.goal;
    byId('hint').hidden = false;
    giveFeedback('');
}

function offerReply(move) {
    const position = new Chess(move.after);
    if (position.isGameOver()) {
        giveFeedback(move.san + (position.isCheckmate() ? ' gives checkmate.' : ' ends the game in a draw.'), 'retry');
        return;
    }
    const button = byId('preview-reply');
    button.hidden = false;
    button.textContent = 'See the reply to ' + move.san;
    button.onclick = () => previewReply(move, position);
}

async function previewReply(move, position) {
    const session = new StockfishSession();
    const label = byId('exercise-label');
    const goal = byId('goal');
    const preview = practice.preview = { session, position, last: move, label: label.textContent, goal: goal.textContent };
    practice.blocked = true;
    practice.suggestion = null;
    select(null);
    byId('hint').hidden = true;
    label.textContent = 'Stockfish preview';
    goal.textContent = 'After ' + move.san;
    const button = byId('preview-reply');
    function showPreview(message) {
        giveFeedback(message);
        button.textContent = 'Return to position';
        button.hidden = false;
        button.onclick = () => {
            cancelPreview();
            drawBoard();
        };
        drawBoard();
    }
    showPreview('Finding a reply…');
    try {
        const info = await session.search([], position.fen());
        if (practice?.preview !== preview) return;
        const reply = position.move(coordinateMove(info.best));
        preview.last = reply;
        goal.textContent = move.san + '  →  ' + reply.san;
        let detail = colors[reply.color] + ' replies with ' + reply.san + '.';
        if (position.isCheckmate()) detail = reply.san + ' is checkmate. Which square did your move leave open?';
        else if (reply.captured) detail = reply.san + ' captures your ' + pieces[reply.captured] + ' on ' + reply.to + '.';
        else if (position.isCheck()) detail += ' Your king is in check.';
        else if (info.unit === 'mate' && info.value > 0) detail += ' This starts a forced mate.';
        else if (info.line[0] === info.best && info.line.length > 1) {
            const line = new Chess(position.fen());
            const continuation = info.line.slice(1, 4).map(lan => line.move(coordinateMove(lan)).san);
            detail += ' One continuation is ' + continuation.join(' ') + '.';
        }
        showPreview(detail);
    } catch (error) {
        if (practice?.preview === preview) {
            console.warn('Stockfish preview failed', error.message);
            showPreview('The engine could not load a reply. You can still retry this position.');
        }
    } finally {
        session.stop();
    }
}
