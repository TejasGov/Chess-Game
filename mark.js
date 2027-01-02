'use strict';

const el = id => document.getElementById(id);
const tag = (name, text, cls) => {
    const node = document.createElement(name);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
};
const pct = n => n == null ? '—' : (n * 100).toFixed(1) + '%';
const cost = n => n ? '$' + n.toFixed(4) : '$0';
const time = n => n == null ? '—' : n < 1000 ? n + ' ms' : (n / 1000).toFixed(1) + ' s';
const cn = { w: 'White', b: 'Black' };
const root = document.documentElement;
let report, game, frames, index, mode, view, challenge, selected, promotion;
let design = 'classic';
try {
    if (localStorage.getItem('chess-theme') === 'dark') root.classList.add('dark');
    const saved = localStorage.getItem('chess-design');
    if (Object.hasOwn(pieceMaterials, saved)) design = saved;
} catch {}
root.dataset.design = design;
el('theme').onclick = () => root.classList.toggle('dark');
function download(filename, text) {
    const anchor = tag('a');
    anchor.download = filename;
    anchor.href = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }));
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}
el('import').onclick = () => el('file').click();
el('save').onclick = () => download('gambit-run.json', JSON.stringify(report, null, 2));
el('pgn').onclick = () => download('game-' + (report.games.indexOf(game) + 1) + '.pgn', game.pgn);
function fillRow(row, values, header = false) {
    for (const value of values) row.append(tag(header ? 'th' : 'td', value ?? '—'));
    return row;
}
function table(headers, rows) {
    const wrap = tag('div', undefined, 'table-wrap');
    const grid = tag('table');
    grid.append(fillRow(tag('tr'), headers, true));
    for (const row of rows) grid.append(fillRow(tag('tr'), row));
    wrap.append(grid);
    return wrap;
}

function renderAudit() {
    const { manifest: m, summary: { table: standings, headToHead } } = report;
    const audit = el('audit');
    audit.replaceChildren(tag('h2', 'Paired results'), tag('p', 'Each opening counts once, with colors reversed. Only complete pairs enter the interval. Small samples are provisional.'),
        table(['First agent', 'Opponent', 'Pairs', 'First agent score', '95% interval'], headToHead.map(h =>
            [h.a, h.b, h.pairs, pct(h.score), h.interval?.map(pct).join(' – ')])),
        tag('h2', 'Decision quality'), tag('p', 'Loss is the change in Stockfish’s estimated score for the mover, in percentage points. A loss of 20 points, a missed forced mate or allowing forced mate is flagged as a blunder.'),
        table(['Agent', 'Median loss', 'P90 loss', 'Missed mates', 'Forfeits', 'Excluded', 'Chess points'], standings.map(a =>
            [a.name, a.medianLoss, a.p90Loss, a.missedMates, a.forfeits, a.excluded, a.chessPoints + ' / ' + a.chessGames])),
        tag('h2', 'Results by color and position'),
        tag('p', 'Color columns show match points / scored games. Conversion counts wins after reaching at least 90% expected score. Saves count wins or draws after falling to 10% or less. These two measures exclude forfeits.'),
        table(['Agent', 'White', 'Black', 'Converted', 'Saved'], standings.map(a =>
            [a.name, ...[a.white, a.black].map(side => side ? side.points + ' / ' + side.games : '—'),
                a.ahead ? a.converted + ' / ' + a.ahead : '—', a.behind ? a.saved + ' / ' + a.behind : '—'])),
        tag('h2', 'Second chance'), tag('p', 'Net rescues count blunders corrected minus good decisions spoiled. Compare a fresh sample with reconsidering a move, then with seeing the opponent’s reply. Each column shows net rescues / valid comparisons.'),
        table(['Agent', 'Fresh sample', 'Reconsider', 'With reply'], standings.map(a =>
            [a.name, ...[a.resample, a.retry, a.feedback].map(s => s.net + ' / ' + s.n)])),
        tag('h2', 'Resources'), table(['Agent', 'Median', 'P95', 'Input tokens', 'Output tokens', 'Est. cost'], standings.map(a =>
            [a.name, time(a.medianMs), time(a.p95Ms), a.tokensIn, a.tokensOut, cost(a.usd)])),
        tag('p', 'Timing covers game decisions. Token and cost totals also include recovery and famous game decisions.'),
        tag('h2', 'Run manifest'), tag('p', [report.protocol, m.created, m.runtime, 'Seed ' + m.seed, m.track + ' track'].join(' · ')),
        tag('p', [m.evaluator.engine, m.nodes + ' nodes per search', m.evaluator.hashMB + ' MB hash', m.maxPlies + ' plies after the opening', time(m.timeoutMs) + ' per decision'].join(' · ')));
    for (const row of standings) {
        const a = m.agents.find(item => item.name === row.name);
        audit.append(tag('p', row.name + ' · ' + (a.model || 'Local adapter') + ' · ' +
            (Object.entries(row.failures).map(([k,v]) => k + ' × ' + v).join(', ') || 'No decision failures') +
            (m.track === 'tracking' ? ' · ' + row.stateCorrect + ' / ' + row.decisions + ' correct states' : '')));
    }
    audit.append(tag('p', 'Save JSON for the complete move log, budgets, evaluator settings and file fingerprints.'));
}

function showReport(data, sample) {
    if (data?.protocol !== 'gambit-mark-v1' || !data.games?.length || !data.summary?.table?.length ||
        !data.manifest?.openings?.length || !Array.isArray(data.recovery)) throw Error('Invalid run');
    if (!Array.isArray(data.summary.headToHead) || !data.manifest.evaluator || !Array.isArray(data.manifest.agents) ||
        data.summary.table.some(a => !a.retry || !a.resample || !a.feedback || !a.failures || !data.manifest.agents.some(p => p.name === a.name)) ||
        data.recovery.some(r => !data.games[r.game]?.decisions?.[r.index]?.grade || !Array.isArray(r.results))) throw Error('Invalid metadata');
    for (const g of data.games) {
        if (!g.decisions?.length || typeof g.pgn !== 'string') throw Error('Invalid game');
        const chess = new Chess();
        chess.loadPgn(g.pgn);
        const moves = chess.history({ verbose: true }).slice(g.start);
        if (moves.length !== g.decisions.filter(d => d.move).length ||
            moves.some((m, i) => m.lan !== g.decisions[i].move)) throw Error('PGN does not match decisions');
        for (const [i, d] of g.decisions.entries()) {
            if (d.grade) apply(new Chess(moves[i].before), d.grade.top.move);
        }
    }
    if (data.classics != null && (!Array.isArray(data.classics) ||
        data.classics.some(p => !Array.isArray(p?.results) || p.results.some(r => typeof r?.name !== 'string')))) {
        throw Error('Invalid famous games data');
    }
    report = data;
    el('results').hidden = el('save').disabled = false;
    el('notice').textContent = report.complete ? '' : 'Partial report · ' + (report.stopped || 'Run in progress');
    el('origin').textContent = (sample ? 'Baseline demo' : 'Imported evaluation') + '  /  ' +
        ({ legal: 'Legal choice', tracking: 'State tracking', unaided: 'Unaided play', tools: 'Tool-enabled' })[data.manifest.track];
    el('ranking').replaceChildren(...data.summary.table.map(a => fillRow(tag('tr'),
        [a.name, pct(a.score), [a.wins, a.draws, a.losses].join(' / '), a.legal + ' / ' + a.decisions,
            a.blunders, time(a.medianMs), cost(a.usd)])));
    const excluded = data.games.filter(g => g.winner === undefined).length;
    el('summary').textContent = data.games.length + ' games across ' + new Set(data.games.map(g => g.opening)).size +
        ' openings · ' + excluded + ' unfinished games excluded · ' + data.manifest.evaluator.engine + ' · ' +
        data.manifest.nodes.toLocaleString() + ' nodes per search';
    el('second').disabled = !data.recovery.length;
    renderAudit();
    setMode('games');
}
function setMode(tab) {
    mode = tab;
    for (const button of document.querySelectorAll('.tabs button')) button.setAttribute('aria-pressed', String(button.id === tab));
    el('audit').hidden = tab !== 'details';
    el('explore').hidden = tab === 'details' || tab === 'famous';
    el('famous-report').hidden = tab !== 'famous';
    if (tab === 'famous') return mountClassics(el('famous-report'), { report });
    if (tab === 'details') return;
    const test = tab === 'second';
    for (const id of ['transport', 'log', 'jump']) el(id).hidden = test;
    el('recovery').hidden = !test;
    const options = test ? report.recovery.map(r => report.games[r.game]) : report.games;
    el('pick').replaceChildren(...options.map((g, i) => new Option((test ? 'Position ' : 'Game ') +
        String(i + 1).padStart(2, '0') + '   ·   ' + g.opening, String(i))));
    chooseGame(0);
}
for (const button of document.querySelectorAll('.tabs button')) button.onclick = () => setMode(button.id);
el('pick').onchange = () => chooseGame(Number(el('pick').value));
function chooseGame(i) {
    const probe = mode === 'second' ? report.recovery[i] : null;
    game = report.games[probe ? probe.game : i];
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    frames = chess.history({ verbose: true }).slice(game.start);
    if (frames.length < game.decisions.length) frames.push({ before: chess.fen(), color: chess.turn() });
    for (const [side, id] of [['w','white'], ['b','black']]) {
        el(id).textContent = game[side];
        el(id + '-score').textContent = game.winner === undefined ? 'Unscored' : game.winner === side ? 'Win · 1' : game.winner ? 'Loss · 0' : 'Draw · ½';
    }
    el('match-result').textContent = (game.winner ? game[game.winner] + ' wins' : game.winner === null ? 'Draw' : 'Unscored') +
        ' · ' + game.reason + ' · ' + game.start + ' opening plies';
    el('log').replaceChildren();
    let row;
    for (const [j, m] of frames.entries()) {
        if (!row || m.color === 'w') {
            row = tag('div');
            row.append(tag('span', m.before.split(' ')[5] + '.'));
            if (m.color === 'b') row.append(tag('span'));
            el('log').append(row);
        }
        const d = game.decisions[j];
        const btn = tag('button', (m.san || d.failure) + (d.grade?.blunder ? ' ??' : ''), d.grade?.blunder ? 'bad' : '');
        btn.onclick = () => go(j);
        row.append(btn);
    }
    const flagged = game.decisions.findIndex(d => d.grade?.blunder);
    el('jump').disabled = flagged < 0;
    go(probe ? probe.index : Math.max(flagged, 0));
    if (probe) {
        const grid = table(['Agent', 'First', 'Fresh', 'Retry', 'Reply'], probe.results.map(r =>
            [r.name, ...['first','resample','retry','feedback'].map(k => {
                const d = r.attempts[k];
                return d?.move ? d.move + (d.grade.blunder ? ' ??' : '') : d?.failure;
            })]));
        for (const cell of grid.querySelectorAll('td')) if (cell.textContent.endsWith('??')) cell.className = 'bad';
        el('recovery').replaceChildren(tag('p', 'Same position, fresh sessions. Reply gives the agent its opponent’s response. ?? marks a blunder.'), grid);
    }
}
function go(n, v = 'played') {
    index = Math.max(0, Math.min(n, frames.length - 1));
    view = v;
    selected = null;
    promotion = null;
    el('promotion-pick').hidden = true;
    const d = game.decisions[index];
    const m = frames[index];
    const prefix = m.before.split(' ')[5] + (m.color === 'w' ? '. ' : '… ');
    const g = d.grade;
    const trying = view === 'try';
    challenge = trying ? new Chess(m.before) : null;
    const best = g && apply(new Chess(m.before), g.top.move);
    const shown = v === 'best' ? best : v === 'played' && m.after ? m : null;
    el('san').textContent = trying ? cn[m.color] + ' to move' : prefix + (m.san || d.attempted || 'No move');
    el('grade').textContent = trying ? 'Your turn' : d.failure || (!g ? 'Unscored' :
        g.missedMate ? 'Missed mate' : g.allowsMate ? 'Allows mate' : g.blunder ? 'Blunder' : g.top.move === d.move ? 'Best' : 'Played');
    el('grade').className = trying ? '' : g?.blunder || d.failure ? 'bad' : g && g.top.move === d.move ? 'good' : '';
    el('explanation').textContent = trying ? 'Find the top engine move or deliver checkmate.' :
        !g ? game.reason : game[d.color] + ' played ' + m.san + '. ' +
        (g.loss ? 'Expected score fell by ' + g.loss + ' percentage points. ' : 'No measured loss in expected score. ') +
        (view === 'best' ? 'Showing ' + best.san + '.' : '');
    el('best').textContent = trying || !best ? 'Best' : 'Best · ' + best.san;
    el('best').disabled = el('try').disabled = !g;
    el('try').textContent = trying ? 'End practice' : 'Try position';
    el('views').hidden = trying;
    for (const button of el('views').children) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    el('counter').textContent = (index + 1) + ' of ' + frames.length;
    el('prev').disabled = el('start').disabled = !index;
    el('next').disabled = el('end').disabled = index === frames.length - 1;
    const list = el('log');
    list.hidden = trying || mode === 'second';
    el('recovery').hidden = trying || mode !== 'second';
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const active = list.querySelectorAll('button')[index];
    active.setAttribute('aria-current','true');
    if (!list.hidden) list.scrollTop = active.offsetTop - list.clientHeight / 2;
    paint(challenge || new Chess(shown?.after || m.before), shown);
}
function apply(board, move) {
    return board.move({ from: move.slice(0,2), to: move.slice(2,4), promotion: move[4] });
}
function paint(board, move) {
    const grid = el('replay');
    grid.classList.toggle('interactive', !!challenge);
    grid.replaceChildren();
    const targets = selected ? board.moves({ square: selected, verbose: true }) : [];
    for (let i = 0; i < 64; i++) {
        const file = 'abcdefgh'[i % 8], rank = 8 - Math.floor(i / 8);
        const sq = file + rank;
        const piece = board.get(sq);
        const cell = tag('button');
        if ((i % 8 + rank) % 2) cell.classList.add('dark-square');
        if (move && [move.from, move.to].includes(sq)) cell.classList.add('marked');
        if (sq === selected) cell.classList.add('picked');
        if (targets.some(m => m.to === sq)) cell.classList.add('target');
        cell.setAttribute('aria-label', sq + (piece ? ', ' + cn[piece.color] + ' ' + ({p:'pawn',b:'bishop',n:'knight',q:'queen',r:'rook',k:'king'})[piece.type] : ', empty'));
        if (piece) {
            const img = tag('img');
            img.src = pieceSource(design, piece.color, piece.type);
            img.alt = '';
            img.draggable = false;
            cell.append(img);
        }
        if (!(i % 8)) cell.append(tag('small',rank));
        if (rank === 1) cell.append(tag('small',file,'file'));
        if (challenge) cell.onclick = () => {
            const options = targets.filter(m => m.to === sq);
            el('promotion-pick').hidden = true;
            if (options.length > 1) {
                promotion = options;
                el('promotion-pick').hidden = false;
            } else if (options.length) attempt(options[0]);
            else {
                selected = piece?.color === challenge.turn() && selected !== sq ? sq : null;
                paint(challenge);
            }
        };
        else cell.tabIndex = -1;
        grid.append(cell);
    }
}
function attempt(move) {
    el('promotion-pick').hidden = true;
    selected = null;
    if (move.lan === game.decisions[index].grade.top.move || move.san.endsWith('#')) {
        go(index, 'best');
        paint(new Chess(move.after), move);
        el('explanation').textContent = 'Correct. You played ' + move.san + ' in place of ' + frames[index].san + '.';
    } else {
        el('explanation').textContent = move.san + ' is legal. Try another move to match the offline judge.';
        paint(challenge);
    }
}
for (const btn of el('promotion-pick').children) btn.onclick = () => attempt(promotion.find(m => m.promotion === btn.textContent.toLowerCase()));
for (const btn of el('views').children) btn.onclick = () => go(index, btn.dataset.view);
el('start').onclick = () => go(0);
el('prev').onclick = () => go(index - 1);
el('next').onclick = () => go(index + 1);
el('end').onclick = () => go(frames.length - 1);
el('jump').onclick = () => {
    const flagged = game.decisions.map((d,i) => d.grade?.blunder ? i : -1).filter(i => i >= 0);
    go(flagged.find(i => i > index) ?? flagged[0]);
};
el('try').onclick = () => {
    go(index, challenge ? 'played' : 'try');
    if (challenge && matchMedia('(max-width: 820px)').matches) el('replay').scrollIntoView();
};
let imported = false;
el('file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
        if (file.size > 25e6) throw Error();
        showReport(JSON.parse(await file.text()), false);
        imported = true;
    } catch {
        el('notice').textContent = 'Open a valid Gambit’s Mark v1 JSON report under 25 MB.';
    } finally { event.target.value = ''; }
};
fetch('sample-run.json').then(response => response.json()).then(data => {
    if (!imported) showReport(data, true);
}).catch(() => {
    if (!imported) el('notice').textContent = 'Sample unavailable. Open a local JSON report to begin.';
});
