'use strict';

function percentile(values, fraction) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.ceil(fraction * sorted.length) - 1];
}

function pairedInterval(pairs) {
    if (pairs.length < 2) return null;
    // Resample complete opening pairs, never individual moves or colors.
    let state = 173;
    const samples = Array.from({ length: 2000 }, () => {
        let score = 0;
        for (let i = 0; i < pairs.length; ++i) {
            state = Math.imul(1664525, state) + 1013904223 >>> 0;
            score += pairs[Math.floor(state / 4294967296 * pairs.length)];
        }
        return score / pairs.length;
    });
    return [percentile(samples, .025), percentile(samples, .975)];
}

const points = (game, name) => game.winner === null ? .5 : game[game.winner] === name ? 1 : 0;
function summarize(report) {
    const { games, recovery, manifest } = report;
    const scored = games.filter(game => game.winner !== undefined);
    const table = manifest.agents.map(({ name }) => {
        const played = scored.filter(g => [g.w, g.b].includes(name));
        const decisions = games.flatMap(g => g.decisions.filter(d => g[d.color] === name));
        const tests = recovery.flatMap(position => position.results.filter(r => r.name === name));
        const classics = (report.classics || []).flatMap(p => p.results.filter(r => r.name === name));
        const calls = decisions.concat(tests.flatMap(r => Object.values(r.attempts)), classics);
        const usage = calls.map(d => d.usage).filter(Boolean);
        const losses = decisions.filter(d => d.grade).map(d => d.grade.loss);
        const count = field => decisions.filter(d => d.grade?.[field]).length;
        const legal = decisions.filter(d => d.move).length;
        const pts = played.reduce((n, g) => n + points(g, name), 0);
        const wins = played.filter(g => points(g, name) === 1).length;
        const draws = played.filter(g => !g.winner).length;
        const chess = played.filter(g => !g.forfeit);
        const bySide = color => {
            const side = played.filter(g => g[color] === name);
            return { games: side.length, points: side.reduce((sum, g) => sum + points(g, name), 0) };
        };
        const reached = condition => chess.filter(g => g.decisions.some(d =>
            g[d.color] === name && d.grade && condition(d.grade.top.expected)));
        const ahead = reached(x => x >= .9);
        const behind = reached(x => x <= .1);
        const attempts = tests.map(r => r.attempts);
        const changes = key => {
            const valid = attempts.filter(t => t.first.grade && t[key]?.grade);
            const rescues = valid.filter(t => t.first.grade.blunder && !t[key].grade.blunder).length;
            const spoiled = valid.filter(t => !t.first.grade.blunder && t[key].grade.blunder).length;
            return { n: valid.length, rescues, spoiled, net: rescues - spoiled };
        };
        return { name, points: pts, games: played.length, wins, draws, losses: played.length - wins - draws,
            score: played.length ? pts / played.length : null, white: bySide('w'), black: bySide('b'),
            converted: ahead.filter(g => points(g, name) === 1).length, ahead: ahead.length,
            saved: behind.filter(g => points(g, name) > 0).length, behind: behind.length,
            chessGames: chess.length, chessPoints: chess.reduce((n, g) => n + points(g, name), 0),
            forfeits: played.filter(g => g.forfeit === name).length,
            excluded: games.filter(g => g.winner === undefined && [g.w,g.b].includes(name)).length,
            decisions: decisions.length, legal, stateCorrect: decisions.filter(d => d.stateCorrect).length,
            failures: decisions.reduce((counts, d) => {
                if (d.failure) counts[d.failure] = (counts[d.failure] || 0) + 1;
                return counts;
            }, {}),
            blunders: count('blunder'), missedMates: count('missedMate'),
            medianLoss: percentile(losses, .5), p90Loss: percentile(losses, .9),
            medianMs: percentile(decisions.map(d => d.ms), .5), p95Ms: percentile(decisions.map(d => d.ms), .95),
            tokensIn: usage.reduce((n, u) => n + u.tokensIn, 0), tokensOut: usage.reduce((n, u) => n + u.tokensOut, 0),
            usd: usage.reduce((n, u) => n + u.usd, 0),
            retry: changes('retry'), resample: changes('resample'), feedback: changes('feedback') };
    }).sort((a,b) => (b.score ?? -1) - (a.score ?? -1));
    const headToHead = [];
    for (const [i, a] of table.entries()) {
        for (const b of table.slice(i + 1)) {
            const pairs = [];
            for (const [opening] of manifest.openings) {
                const pair = scored.filter(g => g.opening === opening &&
                    [g.w, g.b].includes(a.name) && [g.w, g.b].includes(b.name));
                if (pair.length === 2) pairs.push((points(pair[0], a.name) + points(pair[1], a.name)) / 2);
            }
            headToHead.push({ a: a.name, b: b.name, pairs: pairs.length,
                score: pairs.length ? pairs.reduce((n, p) => n + p, 0) / pairs.length : null,
                interval: pairedInterval(pairs) });
        }
    }
    return { table, headToHead };
}
module.exports = { summarize, pairedInterval };
