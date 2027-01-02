'use strict';

const profile = byId('player-profile');
const auth = byId('player-auth');
let currentPlayer = null;
let available = false, registering = false, busyAccount = false;
let syncStatus = 'Saved on this browser';
let syncTimer, pendingSync, importing = false;

function displayName() {
    return currentPlayer?.name || preference('nickname', '');
}
const signedDelta = n => n > 0 ? '+' + n : String(n);
function ratingText(type, game) {
    return type + ' rating · ' + game.rating + ' (' + signedDelta(game.delta) + ')';
}
function refreshProgress(switching = false) {
    reloadRepertoire();
    for (const mode of modes) {
        mode.completed.clear();
        for (const step of mode.steps) if (preference('solved-' + step.key) === 'yes') mode.completed.add(step.key);
        mode.bookmark = preference(mode.storageKey, '');
    }
    revisit.clear();
    for (const id of preference('revisit', '').split(',').filter(Boolean)) revisit.add(id);
    if (switching && !menu.hidden) {
        activeMode = modes.find(m => m.id === preference('curriculum')) || modes[0];
        chosenStage = undefined;
        guided = preference('style', 'guided') !== 'recall';
        byId('study-options').querySelector('input[value="' + (guided ? 'guided' : 'recall') + '"]').checked = true;
        describeStyle();
        const index = startingLevel(preference('level', ''), preference('elo', ''));
        setup.elements.level.value = String(index + 1);
        showLevel(levels[index]);
    }
    renderProfile();
}

function renderProfile() {
    const data = playerStore.data;
    const solo = PlayerData.solo(data, levels);
    const name = displayName() || 'Guest';
    byId('mini-name').textContent = name;
    byId('profile-name').textContent = name;
    byId('mini-rating').textContent = 'Solo ' + solo.rating;
    for (const id of ['mini-avatar', 'large-avatar']) byId(id).textContent = Array.from(name)[0]?.toUpperCase();
    byId('profile-status').textContent = !playerStore.stored ? 'Browser storage unavailable' : syncStatus;
    byId('profile-signin').hidden = !!currentPlayer || !available;
    byId('signed-actions').hidden = !currentPlayer;
    byId('guest-form').hidden = !!currentPlayer;
    byId('guest-auth').hidden = !!currentPlayer || !available;
    byId('local-only').hidden = available;
    byId('merge-progress').parentElement.hidden = !Object.keys(data).length;
    const ratings = byId('player-ratings');
    ratings.replaceChildren();
    function card(title, stats, subtitle) {
        const wrap = studyElement('div');
        wrap.append(studyElement('small', title), studyElement('strong', stats?.rating ?? '—'));
        const n = stats && stats.wins + stats.losses + stats.draws;
        wrap.append(studyElement('small', n ? stats.wins + 'W · ' + stats.draws + 'D · ' + stats.losses + 'L' : subtitle));
        ratings.append(wrap);
    }
    card('Solo rating', solo, 'Play vs computer');
    card('Multiplayer Elo', currentPlayer, currentPlayer ? 'Play a rated room' : 'Sign in to play rated');
    const chart = byId('rating-chart');
    chart.replaceChildren();
    if (solo.games.length) {
        const scores = [800, ...solo.games.map(g => g.rating)].slice(-31);
        const low = Math.min(...scores) - 4, high = Math.max(...scores) + 4;
        const points = scores.map((v, i) => [2 + i * 396 / (scores.length - 1), 53 - (v - low) * 50 / (high - low)].join(','));
        chart.innerHTML = '<svg viewBox="0 0 400 56" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" points="' + points.join(' ') + '"/></svg>';
        chart.append(studyElement('small', 'Solo · ' + (scores.length === 2 ? '1 game' : 'Last ' + (scores.length - 1) + ' games') + ' · Peak ' + solo.peak +
            (solo.games.length < 10 ? ' · Provisional' : '')));
    }
    const progress = byId('training-progress');
    progress.replaceChildren();
    for (const mode of modes) {
        const mark = studyElement('progress');
        mark.max = mode.steps.length;
        mark.value = mode.completed.size;
        mark.setAttribute('aria-label', mode.title);
        const row = studyElement('div');
        row.append(studyElement('span', mode.title), mark, studyElement('span', mark.value + ' / ' + mark.max));
        progress.append(row);
    }
    const lines = modes.filter(m => ['openings', 'defenses'].includes(m.id)).flatMap(m => m.steps);
    const sum = prefix => lines.reduce((n, s) => n + Number(preference(prefix + s.key, '0')), 0);
    const due = lines.filter(s => PlayerData.reviewTime(data, s.key) <= Date.now()).length;
    progress.append(studyElement('small', sum('reps-') + ' reps · ' + sum('recall-') + ' from memory · ' + due + ' due for review'));
    const recent = byId('recent-results');
    recent.replaceChildren();
    byId('recent-section').hidden = !solo.games.length;
    for (const g of solo.games.slice(-4).reverse()) {
        const row = studyElement('div');
        row.append(studyElement('span', colors[g.side] + ' · Level ' + g.level),
            studyElement('strong', g.score === 1 ? 'Win' : g.score ? 'Draw' : 'Loss'),
            studyElement('span', g.rating + ' (' + signedDelta(g.delta) + ')'));
        recent.append(row);
    }
}

async function accountRequest(action, body) {
    const res = await fetch('api/v1/account/' + action, {
        method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin', redirect: 'error',
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(12000)
    });
    if (!res.headers.get('content-type')?.includes('application/json')) throw Error('Profile service unavailable.');
    const reply = await res.json();
    if (!res.ok) throw Object.assign(Error(reply.error), { status: res.status });
    return reply;
}

function scheduleSync(delay = 650) {
    clearTimeout(syncTimer);
    if (!currentPlayer) return;
    syncStatus = 'Changes saved here · Sync pending';
    syncTimer = setTimeout(syncPlayer, delay);
}
async function syncPlayer() {
    clearTimeout(syncTimer);
    if (!currentPlayer) return;
    if (pendingSync) {
        await pendingSync;
        if (!currentPlayer) return;
        return syncPlayer();
    }
    const id = currentPlayer.id;
    const sent = playerStore.data;
    pendingSync = (async () => {
        try {
            const reply = await accountRequest('sync', { id, progress: sent });
            if (id !== currentPlayer?.id) return;
            const changed = sent !== playerStore.data;
            currentPlayer = reply.player;
            playerStore.use(id, reply.progress);
            if (importing) playerStore.clearGuest(importing);
            importing = false;
            syncStatus = 'Synced · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            if (changed) scheduleSync();
            refreshProgress();
        } catch (error) {
            if (id !== currentPlayer?.id) return;
            if (error.status === 401) {
                signOutLocally('Session ended. Sign in to resume sync.');
            } else {
                scheduleSync(30000);
                syncStatus = error.status ? error.message : 'Saved here · Will retry sync';
                renderProfile();
            }
        }
    })().finally(() => { pendingSync = null; });
    return pendingSync;
}

function signOutLocally(message = 'Saved on this browser') {
    clearTimeout(syncTimer);
    importing = false;
    currentPlayer = null;
    playerStore.use('guest', {});
    syncStatus = message;
    byId('guest-name').value = displayName();
    byId('first-name').value = displayName();
    auth.reset();
    refreshProgress(true);
}

async function connectPlayer(reply, transfer) {
    currentPlayer = reply.player;
    importing = transfer ? JSON.stringify(playerStore.data) : false;
    playerStore.use(currentPlayer.id, reply.progress, transfer);
    syncStatus = 'Syncing…';
    refreshProgress(true);
    await syncPlayer();
}

function accountView(show) {
    byId('profile-account').hidden = !show;
    byId('profile-overview').hidden = show;
    byId('overview-tab').setAttribute('aria-pressed', String(!show));
    byId('account-tab').setAttribute('aria-pressed', String(show));
    byId('auth-message').textContent = '';
}
function authView(create) {
    registering = create;
    byId('login-tab').setAttribute('aria-pressed', String(!create));
    byId('register-tab').setAttribute('aria-pressed', String(create));
    auth.elements.password.autocomplete = create ? 'new-password' : 'current-password';
    byId('auth-submit').textContent = create ? 'Create account' : 'Sign in';
    byId('auth-message').textContent = '';
}
byId('profile-open').onclick = () => {
    accountView(false);
    byId('guest-name').value = displayName();
    renderProfile();
    profile.showModal();
    if (currentPlayer) syncPlayer();
    else if (!available) restoreAccount();
};
byId('profile-close').onclick = () => profile.close();
profile.onclose = () => { auth.elements.password.value = ''; };
byId('account-tab').onclick = byId('profile-signin').onclick = () => accountView(true);
byId('overview-tab').onclick = () => accountView(false);
byId('login-tab').onclick = () => authView(false);
byId('register-tab').onclick = () => authView(true);
byId('profile-sync').onclick = syncPlayer;
byId('guest-form').onsubmit = event => {
    event.preventDefault();
    remember('nickname', byId('guest-name').value.trim());
    renderProfile();
    accountView(false);
};

async function accountAction(action) {
    if (busyAccount) return;
    busyAccount = true;
    const message = byId('auth-message');
    message.textContent = 'Please wait…';
    const buttons = profile.querySelectorAll('button');
    for (const button of buttons) button.disabled = true;
    try {
        await action();
        accountView(false);
    } catch (error) {
        message.textContent = error.status ? error.message : 'Could not reach the account server. Try again.';
    } finally {
        busyAccount = false;
        for (const button of buttons) button.disabled = false;
        auth.elements.password.value = '';
    }
}
auth.onsubmit = event => {
    event.preventDefault();
    accountAction(async () => {
        const transfer = byId('merge-progress').checked;
        const reply = await accountRequest(registering ? 'register' : 'login', {
            name: auth.elements.username.value.trim(), password: auth.elements.password.value
        });
        auth.reset();
        await connectPlayer(reply, transfer);
    });
};
byId('profile-logout').onclick = () => accountAction(async () => {
    await syncPlayer();
    if (!currentPlayer) return;
    await accountRequest('logout', {});
    signOutLocally();
    authView(false);
});
async function restoreAccount() {
    if (location.hostname.endsWith('.github.io') || !window.isSecureContext || busyAccount) return;
    try {
        const reply = await accountRequest('session');
        if (busyAccount || currentPlayer || !Object.hasOwn(reply, 'player')) return;
        available = true;
        if (reply.player) await connectPlayer(reply, false);
        else renderProfile();
    } catch { /* Static hosts and offline play retain the browser profile. */ }
}
byId('export-progress').onclick = () => {
    const payload = JSON.stringify({ format: 'chess-progress-v1', progress: playerStore.data });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    link.download = 'chess-progress.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
byId('import-progress').onclick = () => byId('profile-file').click();
byId('profile-file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    const id = playerStore.scope;
    const status = byId('auth-message');
    try {
        if (file.size > 768 * 1024) throw Error();
        const backup = JSON.parse(await file.text());
        if (id !== playerStore.scope || backup?.format !== 'chess-progress-v1') throw Error();
        const merged = PlayerData.merge(playerStore.data, backup.progress);
        if (JSON.stringify(merged).length > 720 * 1024) throw Error();
        playerStore.use(id, merged);
        refreshProgress(true);
        scheduleSync();
        status.textContent = 'Backup merged. Your overview is up to date.';
    } catch { status.textContent = 'Choose a valid chess progress backup under 768 KB.'; }
};

window.addEventListener('chess-progress', () => {
    scheduleSync();
    if (profile.open || !menu.hidden) renderProfile();
});
window.addEventListener('chess-refresh', () => refreshProgress());
window.addEventListener('online', () => currentPlayer ? syncPlayer() : restoreAccount());
window.addEventListener('focus', () => { if (currentPlayer && !busyAccount) syncPlayer(); });
reloadRepertoire();
renderProfile();
const accountReady = restoreAccount();
