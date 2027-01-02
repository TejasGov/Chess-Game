'use strict';

const lobby = byId('lobby');
const roomsPath = 'api/v1/rooms';
let roomServer;
let lobbyRequest = 0;
let roomTimer;

async function roomRequest(path, data, token) {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (data) headers['Content-Type'] = 'application/json';
    const response = await fetch(path, {
        method: data ? 'POST' : 'GET', headers, body: JSON.stringify(data), cache: 'no-store',
        signal: AbortSignal.timeout(8000)
    });
    if (response.status === 204) return null;
    const payload = await response.json();
    if (!response.ok) throw Object.assign(new Error(payload.error), { status: response.status });
    return payload;
}

function roomFragment(hash) {
    history.replaceState(null, '', location.pathname + location.search + (hash ? '#' + hash : ''));
}
function localServerOnly() {
    return !roomServer?.lan && ['localhost', '127.0.0.1'].includes(location.hostname);
}
function showRoomOptions() {
    const intent = lobby.elements.intent.value;
    const creating = intent === 'create';
    const rated = byId('rated');
    byId('rated-label').hidden = intent === 'watch' || !currentPlayer;
    byId('room-rating').textContent = currentPlayer ? '· ' + currentPlayer.rating : '';
    byId('room-name-label').hidden = intent === 'watch' || rated.checked;
    byId('room-code-label').hidden = creating;
    byId('room-side').hidden = !creating;
    byId('room-error').textContent = '';
    byId('room-submit').firstElementChild.textContent = creating ? 'Create room' : intent === 'join' ? 'Join game' : 'Watch game';
    byId('room-explainer').textContent = rated.checked && intent !== 'watch'
        ? 'Both players must select Rated and sign in with different accounts. Your usernames will be shown in the room.'
        : creating ? (localServerOnly()
        ? 'This server is local. Invite another tab or a local agent. For other devices, start the server in LAN mode.'
        : 'Invite a friend or an agent to take the other side. No clock.')
        : intent === 'join' ? 'Take the open seat. Your side will appear at the bottom.'
        : 'Follow a game live or review a finished game.';
}
byId('rated').onchange = showRoomOptions;
for (const radio of lobby.elements.intent) radio.onchange = showRoomOptions;

async function openLobby(intent = 'create', code = '') {
    const id = ++lobbyRequest;
    home.hidden = true;
    lobby.hidden = false;
    byId('room-options').hidden = true;
    byId('server-link').hidden = true;
    byId('room-error').textContent = 'Connecting…';
    lobby.elements.intent.value = intent;
    byId('room-code').value = code;
    byId('room-submit').disabled = false;
    for (const radio of lobby.elements.intent) radio.disabled = false;
    byId('rated').checked = false;
    try {
        await accountReady;
        if (id !== lobbyRequest) return;
        byId('room-name').value = displayName() || preference('multiplayer-name', '');
        roomServer = await roomRequest('api/v1/info');
        if (id !== lobbyRequest) return;
        if (roomServer.version !== 1) throw new Error();
        showRoomOptions();
        byId('room-options').hidden = false;
        byId('room-back').focus({ preventScroll: true });
    } catch {
        if (id !== lobbyRequest) return;
        const local = ['localhost', '127.0.0.1'].includes(location.hostname);
        byId('server-link').hidden = !local;
        byId('room-error').textContent = local
            ? 'Rooms need the Node server. Start node server.js in the game folder and open the server below.'
            : 'This site needs a room server to play multiplayer. Open the game on the host’s multiplayer server.';
    }
}
byId('online').onclick = () => openLobby();
byId('room-back').onclick = () => {
    lobbyRequest++;
    roomFragment('');
    showHome();
};

function rememberedSeat(code) {
    try { return JSON.parse(sessionStorage.getItem('seat-' + code)); } catch { return null; }
}
lobby.onsubmit = async event => {
    event.preventDefault();
    const id = ++lobbyRequest;
    const intent = lobby.elements.intent.value;
    const rated = byId('rated').checked;
    const name = byId('room-name').value.trim();
    const code = byId('room-code').value.split('=').at(-1).replace(/[\s-]/g, '').toUpperCase();
    const error = byId('room-error');
    if (intent !== 'create' && !/^[A-F0-9]{12}$/.test(code)) {
        error.textContent = 'Enter the 12-character room code or paste the invite link.';
        return;
    }
    byId('room-submit').disabled = true;
    for (const radio of lobby.elements.intent) radio.disabled = true;
    error.textContent = 'Connecting…';
    try {
        let entry;
        const saved = rememberedSeat(code);
        if (intent === 'create') entry = await roomRequest(roomsPath, { name, rated, color: lobby.elements.color.value });
        else if (intent === 'watch' || saved) {
            entry = { ...(intent === 'join' ? saved : {}), room: await roomRequest(roomsPath + '/' + code) };
        } else entry = await roomRequest(roomsPath + '/' + code + '/join', { name, rated });
        if (id !== lobbyRequest) return;
        if (intent !== 'watch' && !currentPlayer) remember('multiplayer-name', name);
        enterRoom(entry);
    } catch (err) {
        if (id === lobbyRequest) error.textContent = err.status ? err.message : 'Could not connect. Please try again.';
    } finally {
        if (id === lobbyRequest) {
            byId('room-submit').disabled = false;
            for (const radio of lobby.elements.intent) radio.disabled = false;
        }
    }
};

function enterRoom({ room, token, color }) {
    detachRoom();
    pauseComputer();
    computer = null;
    newTrainingGame(room.code, color);
    hasMatch = true;
    reviewedMoves = [];
    flipped = color === 'b';
    result = null;
    moves.length = 0;
    game = matchGame;
    game.reset();
    onlineRoom = { code: room.code, token, color, connected: true, pending: false };
    if (token) {
        try { sessionStorage.setItem('seat-' + room.code, JSON.stringify({ token, color })); } catch {}
    }
    lobby.hidden = true;
    home.hidden = false;
    byId('manual-invite').hidden = true;
    byId('mode-title').textContent = (room.rated ? 'Rated · ' : '') + (color ? 'Multiplayer' : 'Watching');
    for (const input of Object.values(playerNames)) input.disabled = true;
    applyRoomState(room);
    showMatch();
}

function applyRoomState(state) {
    const room = onlineRoom;
    if (state.version <= (room.state?.version || 0)) return;
    room.state = state;
    byId('manual-invite').hidden = true;
    for (const color of ['w', 'b']) playerNames[color].value = state.players[color] || 'Waiting for player';
    for (const uci of state.moves.slice(moves.length)) moves.push(game.move(coordinateMove(uci)));
    if (state.result) {
        const { winner, reason } = state.result;
        result = { title: winner ? state.players[winner] + ' wins' : 'Draw', reason };
    }
}
function roomCanMove() {
    const r = onlineRoom;
    return r.connected && !r.pending && !result && r.state?.status === 'playing' && r.color === game.turn();
}
function renderRoom() {
    const r = onlineRoom;
    byId('room-panel').hidden = byId('download-game').hidden = !r;
    byId('undo-btn').hidden = byId('new-game-btn').hidden = !!r;
    if (!r) return;
    byId('download-game').hidden = !r.state.pgn;
    byId('review-game').hidden = !result || !moves.length;
    const waiting = r.state.status === 'waiting';
    byId('resign').hidden = !r.color || waiting || !!result;
    byId('resign').disabled = r.pending || !r.connected;
    byId('room-role').textContent = r.color ? 'Playing as ' + colors[r.color] : 'Spectator';
    byId('room-id').textContent = r.code.match(/.{4}/g).join(' ');
    byId('copy-room').textContent = waiting && r.color ? 'Copy invite' : 'Copy watch link';
    byId('connection').textContent = r.error || (waiting && r.color
        ? (localServerOnly() ? 'Open the invite in another tab or give the code to a local agent.' : 'Share the invite or room code with your opponent.') : '');
    if (!result) {
        if (!r.connected) byId('message').textContent = r.expired ? 'Room expired' : 'Reconnecting…';
        else if (waiting) byId('message').textContent = 'Waiting for opponent';
        else if (r.pending) byId('message').textContent = 'Sending…';
        else if (r.color && !game.isCheck()) byId('message').textContent = r.color === game.turn() ? 'Your turn' : 'Opponent’s turn';
    }
}
function pauseRoom() {
    clearTimeout(roomTimer);
    if (!onlineRoom) return;
    onlineRoom.paused = true;
    if (!result) onlineRoom.connected = false;
    roomFragment('');
}
function detachRoom() {
    if (!onlineRoom) return;
    pauseRoom();
    onlineRoom = null;
    for (const input of Object.values(playerNames)) input.disabled = false;
}
function resumeRoom() {
    const r = onlineRoom;
    r.paused = false;
    roomFragment((r.color ? 'room=' : 'watch=') + r.code);
    if (!r.pending) syncRoom(r);
}

// A player action supersedes any outstanding poll. Ignore delayed
// responses, and a lost POST is reconciled from the server instead of replayed.
async function syncRoom(r, action, move) {
    if (r !== onlineRoom || r.paused || r.expired || result || r.polling && !action) return;
    clearTimeout(roomTimer);
    const request = r.request = (r.request || 0) + 1;
    const wasConnected = r.connected;
    r.polling = true;
    const base = roomsPath + '/' + r.code;
    let finished = false;
    let repaint = !!action;
    try {
        const state = action ? await roomRequest(base + '/' + action, { ply: moves.length, move }, r.token)
            : await roomRequest(base + '?since=' + r.state.version);
        if (r !== onlineRoom || request !== r.request) return;
        r.connected = true;
        r.error = '';
        if (!r.paused && state && state.version > r.state.version) {
            applyRoomState(state);
            repaint = true;
            finished = !!state.result;
        }
    } catch (err) {
        if (r !== onlineRoom || request !== r.request) return;
        r.connected = false;
        r.expired = err.status === 404 || err.status === 401;
        r.error = err.status ? err.message : 'Connection lost. Retrying automatically.';
    } finally {
        if (r === onlineRoom && request === r.request) {
            r.pending = r.polling = false;
            if (r.paused) r.connected = false;
            else {
                if (repaint || wasConnected !== r.connected) renderMatch();
                if (finished) {
                    for (const id of ['promotion', 'resign-game', 'settings']) if (byId(id).open) byId(id).close();
                    showResult();
                }
                if (!result && !r.expired) roomTimer = setTimeout(() => syncRoom(r), r.connected ? 900 : 2000);
            }
        }
    }
}
function sendRoomAction(action, move) {
    const r = onlineRoom;
    if (r.pending || !r.connected || !r.color || result || action === 'move' && !roomCanMove()) return;
    r.pending = true;
    renderMatch();
    syncRoom(r, action, move);
}
byId('copy-room').onclick = async () => {
    const r = onlineRoom;
    const base = roomServer?.lan || location.origin;
    const url = base + location.pathname + (r.state.status === 'waiting' && r.color ? '#join=' : '#watch=') + r.code;
    try {
        await navigator.clipboard.writeText(url);
        byId('connection').textContent = 'Link copied.' + (localServerOnly() ? ' Local server only.' : '');
    } catch {
        const input = byId('manual-invite');
        input.value = url;
        input.hidden = false;
        input.select();
    }
};
byId('download-game').onclick = () => {
    const link = document.createElement('a');
    link.download = 'chess-' + onlineRoom.code + '.pgn';
    link.href = URL.createObjectURL(new Blob([onlineRoom.state.pgn], { type: 'application/x-chess-pgn' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

async function followRoomLink() {
    const fragment = location.hash.match(/^#(join|watch|room)=([A-F0-9]{12})$/i);
    if (!fragment) {
        if (location.hash === '#multiplayer') openLobby();
        return;
    }
    const code = fragment[2].toUpperCase();
    const seat = fragment[1] === 'room' && rememberedSeat(code);
    if (!seat && fragment[1] !== 'watch') return openLobby('join', code);
    try {
        home.hidden = true;
        roomServer = await roomRequest('api/v1/info');
        enterRoom({ ...seat, room: await roomRequest(roomsPath + '/' + code) });
    } catch {
        await openLobby('watch', code);
        byId('room-error').textContent = 'Could not reopen this room. Check the code or start a new room.';
    }
}
// Pasting a new fragment into an already open tab does not reload the page.
window.addEventListener('hashchange', () => {
    if (!/^#(?:(?:join|watch|room)=[A-F0-9]{12}|multiplayer)$/i.test(location.hash)) return;
    if (!menu.hidden && !home.hidden) followRoomLink();
    else location.reload();
});
followRoomLink();
