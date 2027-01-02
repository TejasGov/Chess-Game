'use strict';

const byId = id => document.getElementById(id);
const menu = byId('menu');
const home = byId('home');
const setup = byId('setup');
const match = byId('match');
const board = byId('chessboard');
const playerNames = { w: byId('white-name'), b: byId('black-name') };
const colors = { w: 'White', b: 'Black' };
const pieces = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const opposite = color => color === 'w' ? 'b' : 'w';
const matchGame = new Chess();
let game = matchGame;
let practice = null;
let hasMatch = false;
const moves = [];
let computer = null;
let onlineRoom = null;
let computerLevel;
let botSession = null;
let basicBot = false;
let soloOwner, usedUndo = false, counted = false;
let review = null;
let reviewedMoves = [];
let botTimer;
let flipped = false;
let selected = null;
let targets = [];
let drag = null;
let result = null;

function preference(key, fallback) {
    if (PlayerData.supports(key)) return playerStore.get(key, fallback);
    try {
        return localStorage.getItem('chess-' + key) ?? fallback;
    } catch {
        return fallback;
    }
}

function remember(key, value) {
    if (PlayerData.supports(key)) return playerStore.put(key, String(value));
    try {
        localStorage.setItem('chess-' + key, value);
    } catch {
        // Preferences still apply to this tab if browser storage is unavailable.
    }
}

function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    const toggle = byId('theme-toggle-btn');
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
    byId('settings').querySelector('form').elements.theme.value = dark ? 'dark' : 'light';
}

const designs = Object.keys(pieceMaterials);
function applyDesign(design) {
    document.documentElement.dataset.design = design;
    byId('settings').querySelector('form').elements.design.value = design;
    for (const image of document.querySelectorAll('img[data-piece]')) {
        const [color, type] = image.dataset.piece;
        image.src = pieceSource(design, color, type);
    }
    board.style.setProperty('--cover-piece', 'url("' + pieceSource(design, 'w', 'n') + '")');
}

for (const design of designs) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'design';
    input.value = design;
    const title = design[0].toUpperCase() + design.slice(1);
    input.setAttribute('aria-label', title);
    input.onchange = () => {
        applyDesign(design);
        remember('design', design);
    };
    const preview = document.createElement('span');
    preview.dataset.design = design;
    for (const [color, type] of ['wn', 'bk']) {
        const piece = document.createElement('img');
        piece.src = pieceSource(design, color, type);
        piece.alt = '';
        preview.append(piece);
    }
    const finish = document.createElement('small');
    finish.textContent = pieceMaterials[design];
    finish.id = 'material-' + design;
    input.setAttribute('aria-describedby', finish.id);
    label.append(input, preview, title, finish);
    byId('designs').append(label);
}
applyTheme(preference('theme', 'light'));
const savedDesign = preference('design', 'classic');
applyDesign(designs.includes(savedDesign) ? savedDesign : 'classic');
byId('theme-toggle-btn').onclick = () => {
    const theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    applyTheme(theme);
    remember('theme', theme);
};
document.querySelectorAll('.settings').forEach(button => {
    button.onclick = () => {
        pauseComputer();
        byId('settings').showModal();
    };
});
byId('settings').onclose = scheduleComputer;
document.querySelectorAll('input[name="theme"]').forEach(radio => {
    radio.onchange = () => {
        applyTheme(radio.value);
        remember('theme', radio.value);
    };
});
for (const key of ['coords', 'hints']) {
    const input = byId(key);
    input.checked = preference(key, 'true') === 'true';
    input.onchange = () => {
        remember(key, input.checked);
        if (!match.hidden) drawBoard();
    };
}
document.querySelectorAll('dialog .cancel').forEach(button => {
    button.onclick = () => button.closest('dialog').close();
});

const defaultLevel = startingLevel(preference('level', ''), preference('elo', ''));
function showLevel(level) {
    byId('level-summary').textContent = level.name + ' · ≈' + level.elo + ' Elo';
    byId('level-note').textContent = level.casual
        ? 'Simulated strength. Expect missed tactics and loose pieces.'
        : 'Stockfish 19 Lite · Strength varies by device.';
}
levels.forEach((level, index) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.name = 'level';
    radio.type = 'radio';
    radio.value = String(index + 1);
    radio.checked = index === defaultLevel;
    radio.setAttribute('aria-label', 'Level ' + radio.value + ', ' + level.name);
    radio.onchange = () => showLevel(level);
    label.append(radio, radio.value);
    byId('levels').append(label);
});
showLevel(levels[defaultLevel]);

function showSetup(versusComputer) {
    home.hidden = true;
    setup.hidden = false;
    byId('first-name').value = displayName();
    byId('solo-info').textContent = 'Solo rating ' + PlayerData.solo(playerStore.data, levels).rating +
        ' · Finish without takebacks for a rated result.';
    byId('setup-title').textContent = versusComputer ? 'Solo game' : 'Local game';
    byId('bot-options').hidden = !versusComputer;
    byId('first-label').textContent = versusComputer ? 'Your name' : 'White';
    byId('second-label').hidden = versusComputer;
    byId('back').focus({ preventScroll: true });
}

function showHome() {
    renderProfile();
    pauseComputer();
    match.hidden = true;
    pauseRoom();
    byId('lobby').hidden = true;
    home.hidden = false;
    setup.hidden = true;
    byId('resume').hidden = !hasMatch;
    byId('resume').firstChild.textContent = result ? 'Last game' : 'Resume game';
    menu.hidden = false;
    window.chessScene?.setActive(true);
    window.scrollTo(0, 0);
}

byId('local').onclick = () => showSetup(false);
byId('computer').onclick = () => showSetup(true);
byId('back').onclick = showHome;
byId('menu-btn').onclick = showHome;
byId('resume').onclick = showMatch;
setup.onsubmit = event => {
    event.preventDefault();
    detachRoom();
    const versusComputer = !byId('bot-options').hidden;
    let side = setup.elements.side.value;
    if (side === 'random') side = Math.random() < .5 ? 'w' : 'b';
    computer = versusComputer ? opposite(side) : null;
    computerLevel = Number(setup.elements.level.value);
    if (versusComputer) remember('level', computerLevel);
    const human = versusComputer ? side : 'w';
    playerNames[human].value = byId('first-name').value.trim() || 'Player 1';
    playerNames[opposite(human)].value = versusComputer ? 'Computer' : byId('second-name').value.trim() || 'Player 2';
    for (const color of ['w', 'b']) playerNames[color].disabled = color === computer;
    resetGame();
};

for (const [color, input] of Object.entries(playerNames)) {
    input.onblur = () => {
        input.value = input.value.trim() || colors[color];
        const isFirst = computer !== null || color === 'w';
        byId(isFirst ? 'first-name' : 'second-name').value = input.value;
    };
    input.onkeydown = event => {
        if (event.key === 'Enter') input.blur();
    };
}

function showMatch() {
    window.chessScene?.setActive(false);
    menu.hidden = true;
    match.hidden = false;
    window.scrollTo(0, 0);
    renderMatch();
    if (onlineRoom) resumeRoom();
}

function resetGame() {
    hasMatch = true;
    pauseComputer();
    basicBot = false;
    soloOwner = playerStore.scope;
    newTrainingGame();
    usedUndo = counted = false;
    reviewedMoves = [];
    byId('mode-title').textContent = computer ? 'Level ' + computerLevel + ' · ≈' + levels[computerLevel - 1].elo : 'Local game';
    if (computer) playerNames[computer].value = levels[computerLevel - 1].casual ? 'Computer' : 'Stockfish';
    game.reset();
    moves.length = 0;
    result = null;
    flipped = computer === 'w';
    showMatch();
}

byId('new-game-btn').onclick = () => {
    if (moves.length && !result) {
        pauseComputer();
        byId('restart-game').showModal();
    } else {
        resetGame();
    }
};
byId('restart-game').onclose = scheduleComputer;
byId('confirm-restart').onclick = () => {
    byId('restart-game').close();
    resetGame();
};
byId('play-again').onclick = () => {
    byId('result').close();
    resetGame();
};
byId('flip-btn').onclick = () => {
    flipped = !flipped;
    drawBoard();
};
byId('undo-btn').onclick = () => {
    usedUndo = true;
    pauseComputer();
    reviewedMoves = [];
    // In solo play return to the last position where the human chose a move.
    do {
        game.undo();
        moves.pop();
    } while (moves.length && game.turn() === computer);
    result = null;
    renderMatch();
};

function pauseComputer() {
    clearTimeout(botTimer);
    botSession?.stop();
    botSession = null;
}

function computerTurn() {
    return !practice && !result && !match.hidden && game.turn() === computer && !document.querySelector('dialog[open]');
}

function scheduleComputer() {
    clearTimeout(botTimer);
    if (!computerTurn()) return;
    byId('bot-error').hidden = true;
    byId('message').textContent = playerNames[computer].value + ' thinking…';
    botTimer = setTimeout(playComputer, basicBot || levels[computerLevel - 1].casual ? 480 : 80);
}

async function playComputer() {
    if (!computerTurn()) return;
    if (basicBot) {
        const move = chooseComputerMove(game, 'normal');
        if (move) commit(move);
        return;
    }
    const level = levels[computerLevel - 1];
    const simpleMove = beginnerMove(game, level);
    if (simpleMove) return commit(simpleMove);
    const session = botSession ??= new StockfishSession(Math.max(1320, level.elo));
    const position = game.fen();
    let move;
    try {
        const { best } = await session.search(moves.map(m => m.lan));
        if (botSession !== session || !computerTurn() || game.fen() !== position) return;
        move = game.moves({ verbose: true }).find(m => m.lan === best);
        if (!move) throw new Error('Illegal computer move');
    } catch (error) {
        if (botSession !== session) return;
        pauseComputer();
        byId('message').textContent = 'Engine unavailable';
        byId('bot-error').hidden = false;
        return;
    }
    commit(move);
}

byId('retry-bot').onclick = scheduleComputer;
byId('basic-bot').onclick = () => {
    basicBot = true;
    byId('mode-title').textContent = 'Basic computer';
    playerNames[computer].value = 'Computer';
    scheduleComputer();
};
byId('resign').onclick = () => {
    pauseComputer();
    byId('resign-detail').textContent = onlineRoom ? 'Your opponent will win this game.' : 'The computer wins. You can still review your moves.';
    byId('resign-game').showModal();
};
byId('resign-game').onclose = scheduleComputer;
byId('confirm-resign').onclick = () => {
    byId('resign-game').close();
    if (onlineRoom) return sendRoomAction('resign');
    result = { title: playerNames[computer].value + ' wins', reason: 'Resignation' };
    renderMatch();
    showResult();
};

function imageFor(color, type) {
    const image = document.createElement('img');
    image.dataset.piece = color + type;
    image.src = pieceSource(document.documentElement.dataset.design, color, type);
    image.alt = colors[color] + ' ' + pieces[type];
    image.draggable = false;
    return image;
}

function gameResult() {
    if (game.isCheckmate()) {
        const winner = opposite(game.turn());
        return { title: (playerNames[winner].value.trim() || colors[winner]) + ' wins', reason: 'Checkmate' };
    }
    if (game.isStalemate()) return { title: 'Draw', reason: 'Stalemate' };
    if (game.isInsufficientMaterial()) return { title: 'Draw', reason: 'Insufficient material' };
    if (game.isThreefoldRepetition()) return { title: 'Draw', reason: 'Threefold repetition' };
    if (game.isDrawByFiftyMoves()) return { title: 'Draw', reason: 'Fifty-move rule' };
    return null;
}

function commit(move) {
    if (practice?.rematch) return attemptRematch(move);
    if (practice) return attemptExercise(move);
    if (onlineRoom) return sendRoomAction('move', move.lan);
    moves.push(game.move(move));
    result = gameResult();
    renderMatch();
    if (result) showResult();
}

function showResult() {
    pauseComputer();
    byId('opening-report').hidden = true;
    const learner = onlineRoom?.color || (computer && opposite(computer));
    if (learner) saveOpeningGame(moves, learner, onlineRoom ? 'Room' : 'Solo');
    byId('analyze').hidden = !moves.length;
    byId('play-again').hidden = !!onlineRoom;
    byId('result-title').textContent = result.title;
    byId('result-detail').textContent = result.reason;
    let note = '';
    if (computer && !onlineRoom && !counted) {
        counted = true;
        if (!usedUndo && !basicBot && playerStore.scope === soloOwner) {
            const score = result.reason === 'Resignation' ? 0 : game.isCheckmate() ? Number(game.turn() === computer) : .5;
            playerStore.game(computerLevel, opposite(computer), score);
            const stats = PlayerData.solo(playerStore.data, levels);
            note = ratingText('Solo', stats.games.at(-1));
        } else note = 'Unrated · ' + (usedUndo ? 'Takeback used' : basicBot ? 'Basic computer' : 'Player changed');
    }
    if (onlineRoom?.state.ratings && onlineRoom.color) {
        note = ratingText('Multiplayer', onlineRoom.state.ratings[onlineRoom.color]);
        syncPlayer();
    }
    byId('rating-result').hidden = !note;
    byId('rating-result').textContent = note;
    byId('result').showModal();
}

function renderMatch() {
    selected = null;
    targets = [];
    drawBoard();
    const turn = game.turn();
    const inCheck = game.isCheck();
    const message = colors[turn] + (inCheck ? ' in check' : ' to move');
    byId('bot-error').hidden = true;
    byId('resign').hidden = !computer || !!result || !moves.length;
    byId('review-game').hidden = !result;
    byId('message').textContent = result ? result.reason : message;
    document.querySelector('.turn-dot').classList.toggle('black', turn === 'b');
    document.querySelector('.turn-dot').hidden = !!result;
    byId('undo-btn').disabled = moves.length === 0 || (computer === 'w' && moves.length === 1);
    drawHistory();
    renderRoom();
    scheduleComputer();
}

function drawHistory() {
    const log = byId('move-log');
    log.replaceChildren();
    const captures = { w: byId('white-captures'), b: byId('black-captures') };
    captures.w.replaceChildren();
    captures.b.replaceChildren();
    if (!moves.length) {
        const empty = document.createElement('p');
        empty.textContent = 'No moves yet';
        log.append(empty);
    }
    for (const [index, move] of moves.entries()) {
        if (move.captured) captures[move.color].append(imageFor(opposite(move.color), move.captured));
        if (index % 2 === 0) {
            const row = document.createElement('div');
            row.className = 'move-row';
            for (const text of [index / 2 + 1, move.san, moves[index + 1]?.san || '']) {
                const cell = document.createElement('span');
                cell.textContent = text;
                row.append(cell);
            }
            log.append(row);
        }
    }
    for (const list of Object.values(captures)) {
        if (!list.children.length) list.textContent = '—';
    }
    log.scrollTop = log.scrollHeight;
}

function canPlay() {
    if (practice) return !practice.solved && !practice.blocked && !match.hidden;
    if (onlineRoom) return !match.hidden && !review && roomCanMove();
    return !result && !match.hidden && game.turn() !== computer;
}

function drawBoard() {
    const player = document.querySelector(flipped ? '[data-color="w"]' : '[data-color="b"]');
    if (player.nextElementSibling !== board) {
        const previousTop = board.previousElementSibling;
        board.before(player);
        board.after(previousTop);
    }
    // Keep buttons mounted so focus and pointer capture survive piece moves.
    const position = review?.position || practice?.preview?.position || game;
    const last = review ? review.highlight : practice ? practice.preview?.last || practice.solved || practice.reply : moves.at(-1);
    const reversed = practice ? practice.side === 'b' : flipped;
    const checked = position.isCheck();
    const showCoords = byId('coords').checked;
    for (let index = 0; index < 64; index++) {
        const cell = reversed ? 63 - index : index;
        const name = 'abcdefgh'[cell % 8] + (8 - Math.floor(cell / 8));
        const piece = position.get(name);
        let square = board.children[index];
        if (!square) {
            square = document.createElement('button');
            board.append(square);
        }
        square.dataset.square = name;
        square.className = 'square';
        if ((index % 8 + Math.floor(index / 8)) % 2) square.classList.add('deep');
        if (last && (last.from === name || last.to === name)) square.classList.add('last');
        if (showCoords && index % 8 === 0) square.dataset.rank = name[1];
        else delete square.dataset.rank;
        if (showCoords && index >= 56) square.dataset.file = name[0];
        else delete square.dataset.file;
        if (piece) {
            if (piece.color === game.turn() && canPlay()) square.classList.add('movable');
            if (checked && piece.color === position.turn() && piece.type === 'k') square.classList.add('in-check');
            const description = colors[piece.color] + ' ' + pieces[piece.type];
            if (square.firstElementChild?.alt !== description) square.replaceChildren(imageFor(piece.color, piece.type));
            square.setAttribute('aria-label', name + ', ' + description.toLowerCase());
        } else {
            square.replaceChildren();
            square.setAttribute('aria-label', name + ', empty');
        }
    }
    paintTargets();
}

function paintTargets() {
    for (const square of board.children) {
        const name = square.dataset.square;
        square.classList.toggle('selected', name === selected);
        square.classList.toggle('suggested', practice?.suggestion?.to === name);
        square.setAttribute('aria-pressed', String(name === selected));
        square.querySelector('span')?.remove();
        const target = !practice?.deadline && byId('hints').checked && targets.find(move => move.to === name);
        square.classList.toggle('target', !!target);
        square.classList.toggle('capture', !!target?.captured);
        if (target) square.append(document.createElement('span'));
    }
}

function select(name) {
    selected = name;
    targets = name ? game.moves({ square: name, verbose: true }) : [];
    paintTargets();
}

function chooseSquare(name) {
    if (!canPlay()) return;
    if (game.get(name)?.color === game.turn()) {
        select(selected === name ? null : name);
        return;
    }
    const destination = targets.filter(move => move.to === name);
    if (!destination.length) {
        if (practice) explainIllegalMove(name);
        select(null);
    } else if (destination[0].promotion) {
        const choices = document.querySelector('.promotions');
        choices.replaceChildren();
        // Put the queen first, including for keyboard focus.
        for (const move of destination.sort((a, b) => 'qrbn'.indexOf(a.promotion) - 'qrbn'.indexOf(b.promotion))) {
            const button = document.createElement('button');
            button.append(imageFor(move.color, move.promotion));
            button.setAttribute('aria-label', 'Promote to ' + pieces[move.promotion]);
            button.onclick = () => {
                byId('promotion').close();
                commit(move);
            };
            choices.append(button);
        }
        byId('promotion').showModal();
    } else {
        commit(destination[0]);
    }
}

board.onclick = event => {
    const square = event.target.closest('.square');
    if (square) chooseSquare(square.dataset.square);
};

board.onkeydown = event => {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[event.key];
    if (offset) {
        event.preventDefault();
        const index = Array.prototype.indexOf.call(board.children, event.target);
        if ((offset === -1 && index % 8 === 0) || (offset === 1 && index % 8 === 7)) return;
        board.children[index + offset]?.focus();
    }
    if (event.key === 'Escape') select(null);
};

board.onpointerdown = event => {
    const square = event.target.closest('.movable');
    if (!square || !event.isPrimary || event.button !== 0) return;
    square.setPointerCapture(event.pointerId);
    drag = { square, x: event.clientX, y: event.clientY, id: event.pointerId, moving: false };
};
board.onpointermove = event => {
    if (!drag || drag.id !== event.pointerId) return;
    const { square, x, y } = drag;
    if (!drag.moving) {
        if (Math.hypot(event.clientX - x, event.clientY - y) < 6) return;
        drag.moving = true;
        board.setPointerCapture(event.pointerId);
        select(square.dataset.square);
        square.classList.add('dragging');
    }
    const rect = square.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    square.querySelector('img').style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    board.querySelector('.drop')?.classList.remove('drop');
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.square');
    if (target && targets.some(move => move.to === target.dataset.square)) target.classList.add('drop');
};

function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const { square, moving } = drag;
    drag = null;
    if (!moving) return;
    square.querySelector('img')?.style.removeProperty('transform');
    square.classList.remove('dragging');
    board.querySelector('.drop')?.classList.remove('drop');
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.square');
    if (event.type === 'pointerup' && target && targets.some(move => move.to === target.dataset.square)) {
        chooseSquare(target.dataset.square);
    } else {
        if (practice && target && event.type === 'pointerup') explainIllegalMove(target.dataset.square);
        select(null);
    }
}
window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
