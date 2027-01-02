'use strict';

// Shared between the browser and the account service. A snapshot is a map of
// progress key -> [timestamp, value]. It never contains credentials or room data.
const PlayerData = (() => {
    const pref = /^(?:lesson(?:-openings|-defenses|-mates)?|nickname|curriculum|style|level|practice-level|coach)$/;
    const lesson = /^(solved|best|miss|due|reps|recall)-[\w-]{1,110}$/;
    const counter = /^(?:reps|recall)-[\w-]{1,110}@[a-f0-9]{24}$/;
    const game = /^solo-[a-f0-9]{24}$/;
    const supports = key => key === 'revisit' || pref.test(key) || lesson.test(key);
    const validTime = t => Number.isSafeInteger(t) && t >= 0;
    const count = v => /^\d{1,8}$/.test(v);
    function valid(key, pair) {
        if (!Array.isArray(pair) || pair.length !== 2 || !validTime(pair[0])) return false;
        const value = pair[1];
        if (game.test(key)) return Array.isArray(value) && value.length === 3 &&
            Number.isInteger(value[0]) && value[0] >= 1 && value[0] <= 10 &&
            ['w', 'b'].includes(value[1]) && [0, .5, 1].includes(value[2]);
        if (typeof value !== 'string') return false;
        if (/^book-[a-f0-9]{24}$/.test(key)) return value.length <= 48000;
        if (/^encounter-[a-f0-9]{24}$/.test(key)) return value.length <= 3000;
        if (/^trial-(openings|defenses)-(score|streak)$/.test(key)) return count(value);
        if (value.length > 128) return false;
        if (pref.test(key)) return key !== 'nickname' || value.length <= 24;
        if (counter.test(key)) return count(value);
        switch (lesson.exec(key)?.[1]) {
            case 'solved': return value === 'yes';
            case 'best': return Number.isFinite(Number(value)) && Number(value) > 0;
            case 'miss': return ['yes', 'no'].includes(value);
            case 'due': return /^[0-5]$/.test(value);
            default: return false;
        }
    }

    function merge(...sources) {
        const out = {};
        for (const source of sources) {
            if (!source || typeof source !== 'object' || Array.isArray(source)) throw Error('Invalid profile');
            for (const [key, entry] of Object.entries(source)) {
                if (!valid(key, entry)) throw Error('Invalid progress entry');
                const old = out[key];
                if (!old || ((counter.test(key) || key.startsWith('trial-')) ? +entry[1] > +old[1] :
                    key.startsWith('best-') ? +entry[1] < +old[1] :
                    entry[0] > old[0] || entry[0] === old[0] && String(entry[1]) > String(old[1]))) {
                    out[key] = entry;
                }
            }
        }
        // Keep a rolling window of first departures and Arena outcomes.
        const records = Object.keys(out).filter(k => k.startsWith('encounter-'));
        if (records.length > 160) {
            records.sort((a,b) => out[b][0] - out[a][0] || a.localeCompare(b));
            for (const k of records.slice(160)) delete out[k];
        }
        return out;
    }

    function get(data, key, fallback) {
        if (key === 'revisit') return Object.keys(data).filter(k => k.startsWith('miss-') && data[k][1] === 'yes')
            .map(k => k.slice(5)).join(',');
        if (/^(reps|recall)-/.test(key)) {
            let n = 0;
            for (const k in data) if (k.startsWith(key + '@')) n += +data[k][1];
            return String(n);
        }
        return data[key]?.[1] ?? fallback;
    }

    function put(data, key, value, actor, time = Date.now()) {
        function write(k, v) {
            const pair = [Math.max(time, (data[k]?.[0] ?? -1) + 1), v];
            if (valid(k, pair)) data[k] = pair;
        }
        if (key === 'revisit') {
            const pending = new Set(value.split(',').filter(Boolean));
            for (const k of get(data, key).split(',').filter(Boolean)) if (!pending.has(k)) write('miss-' + k, 'no');
            for (const k of pending) if (data['miss-' + k]?.[1] !== 'yes') write('miss-' + k, 'yes');
        } else if (/^(reps|recall)-/.test(key)) {
            const k = key + '@' + actor;
            const delta = Number(value) - Number(get(data, key));
            if (delta > 0) write(k, String(Number(data[k]?.[1] || 0) + delta));
        } else write(key, value);
    }

    function migrate(storage, actor) {
        const data = {};
        for (let i = 0; i < storage.length; i++) {
            const name = storage.key(i);
            if (!name?.startsWith('chess-')) continue;
            const key = name.slice(6);
            if (supports(key)) put(data, key, storage.getItem(name), actor, 1);
        }
        return data;
    }

    function change(rating, opponent, score, k = 32) {
        const expected = 1 / (1 + 10 ** ((opponent - rating) / 400));
        return Math.round(k * (score - expected));
    }
    function solo(data, levels) {
        const results = { rating: 800, peak: 800, wins: 0, losses: 0, draws: 0, games: [] };
        const keys = Object.keys(data).filter(k => game.test(k)).sort((a, b) => data[a][0] - data[b][0] || a.localeCompare(b));
        for (const key of keys) {
            const [time, [level, side, score]] = data[key];
            const start = results.rating;
            const delta = change(start, levels[level - 1].elo, score, results.games.length < 10 ? 64 : 32);
            results.rating = Math.max(100, start + delta);
            results.peak = Math.max(results.peak, results.rating);
            results[score === .5 ? 'draws' : score ? 'wins' : 'losses']++;
            results.games.push({ level, time, side, score, delta: results.rating - start, rating: results.rating });
        }
        return results;
    }

    // A clean retrieval advances one interval. Assistance brings the line back soon.
    const intervals = [10 / 1440, 1, 3, 7, 14, 30];
    function reviewTime(data, key) {
        const due = data['due-' + key];
        return due ? due[0] + intervals[Number(due[1])] * 86400000 : data['solved-' + key] ? 0 : Infinity;
    }
    return { supports, merge, get, put, migrate, change, solo, reviewTime };
})();
if (typeof module !== 'undefined') module.exports = PlayerData;
