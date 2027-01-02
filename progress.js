'use strict';

const playerStore = (() => {
    const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2, '0')).join('');
    let actor = uid();
    const key = id => 'chess-profile-v1-' + id;
    let scope = 'guest', stored = true, data;
    function read(id) {
        try {
            const raw = localStorage.getItem(key(id));
            if (raw) return PlayerData.merge(JSON.parse(raw));
            if (id === 'guest') return PlayerData.migrate(localStorage, actor);
        } catch { stored = false; }
        return {};
    }
    function save() {
        try {
            localStorage.setItem(key(scope), JSON.stringify(data));
            stored = true;
        } catch { stored = false; }
    }
    data = read(scope);
    if (stored) save();
    function put(k, v) {
        data = PlayerData.merge(data, read(scope));
        PlayerData.put(data, k, v, actor);
        save();
        window.dispatchEvent(new Event('chess-progress'));
    }
    function use(id, progress, importGuest = false) {
        data = PlayerData.merge(read(id), progress, id === scope || importGuest && scope === 'guest' ? data : {});
        if (scope !== id) actor = uid();
        scope = id;
        save();
    }
    function clearGuest(original) {
        // Mark the old guest store migrated only after the server acknowledged it.
        if (scope === 'guest' || JSON.stringify(read('guest')) !== original) return;
        try { localStorage.setItem(key('guest'), '{}'); } catch { stored = false; }
    }
    function game(level, side, score) {
        put('solo-' + uid(), [level, side, score]);
    }
    window.addEventListener('storage', e => {
        if (e.key !== key(scope) || !e.newValue) return;
        data = scope === 'guest' && e.newValue === '{}' ? {} : PlayerData.merge(data, read(scope));
        window.dispatchEvent(new Event('chess-refresh'));
    });
    return {
        get data() { return data; }, get stored() { return stored; }, get scope() { return scope; },
        uid, get: (k, fallback) => PlayerData.get(data, k, fallback), put, game, use, clearGuest
    };
})();
