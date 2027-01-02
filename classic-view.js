'use strict';

function mountClassics(root, options) {
    const { tools, board, trail, panel } = studyLayout(root);
    const { report, onFinish, onChoose, onNext, back } = options;
    const seen = new Set();
    const solved = (g, i) => options.completed?.(g, i) || seen.has(g.id + i);
    const probes = report?.classics || [];
    let item, start, node, target, hint, assisted, feedback, arrows = true;

    function choose(g, branch) {
        item = g;
        start = classicTree(item, Chess);
        target = branch ?? start.branches.find(i => !solved(item, i)) ?? 0;
        onChoose?.(item, target);
        go(start);
    }

    function go(next) {
        node = next;
        hint = false;
        feedback = '';
        if (!node.depth) assisted = false;
        if (!node.children.length) {
            const index = node.branches[0];
            seen.add(item.id + index);
            onFinish?.(item, index, assisted);
        }
        render();
    }

    function comparison() {
        const block = studyElement('div', null, 'study-block');
        block.append(studyElement('strong', 'Agent comparison'));
        if (!probes.length) {
            block.append(studyElement('p', 'This report has no famous game decisions. You can still practice every line.'));
            return block;
        }
        const previous = node.depth % 2 ? node : node.parent;
        const current = previous && probes.find(p => p.id === item.id && p.prefix === previous.parent.prefix &&
            p.expected === previous.move.lan);
        if (current) {
            for (const result of current.results) {
                const move = new Chess(previous.parent.fen).moves({ verbose: true }).find(m => m.lan === result.move);
                const row = studyElement('div', null, 'study-stat');
                row.append(studyElement('span', result.name), studyElement('strong', move ?
                    move.san + (move.lan === current.expected ? ' · Match' : ' · Different') : result.failure || 'No move'));
                block.append(row);
            }
        } else block.append(studyElement('p', previous ? 'No matching decision for this position.' :
            'Play or reveal a move to compare it with the agents.'));
        const totals = report.manifest.agents.map(({ name }) => {
            const all = probes.flatMap(p => p.results.filter(r => r.name === name).map(r => r.move === p.expected));
            return name + ' ' + all.filter(Boolean).length + '/' + all.length;
        });
        block.append(studyElement('small', 'Reference matches across all games · ' + totals.join(' · ')),
            studyElement('small', 'These public positions are scored separately. A different move may also win.'));
        return block;
    }

    function render() {
        const side = start.children[0].move.color;
        const ended = !node.children.length;
        const turn = node.depth % 2 === 0 && !ended;
        const total = item.lines.length;
        const count = item.lines.filter((_, i) => solved(item, i)).length;
        const color = side === 'w' ? 'White' : 'Black';
        const label = g => g.white + ' vs ' + g.black;
        tools.replaceChildren();
        if (back) tools.append(studyButton('← Path', back));
        tools.append(studySelect('Famous game', classicGames.map(label), classicGames.indexOf(item), i => choose(classicGames[i])),
            studyElement('strong', count + ' / ' + total + ' lines'));
        const cues = hint ? node.cues || item.cue : !turn && arrows ? node.cues : '';
        studyBoard(board, new Chess(node.fen), side, node.move, cues, turn ? move => {
            if (move.lan === node.children[0].move.lan) return go(node.children[0]);
            assisted = true;
            feedback = move.san + (move.san.endsWith('#') ? ' also mates! Find the reference finish to follow this line.' :
                ' is legal. Try another move to follow this line.');
            render();
        } : null);
        const path = [];
        for (let n = node; n.parent; n = n.parent) path.unshift(n);
        trail.replaceChildren(studyButton('Start', () => go(start)));
        for (const step of path) {
            const button = studyButton(numberedMove(step.move), () => go(step));
            if (node === step) {
                button.setAttribute('aria-current', 'step');
                button.disabled = true;
            }
            trail.append(button);
        }
        trail.scrollLeft = trail.scrollWidth;
        const info = studyElement('div', null, 'study-block');
        const source = studyElement('a', item.event + ' ↗');
        source.href = item.source;
        source.target = '_blank';
        source.rel = 'noopener';
        info.append(source, studyElement('h2', item.theme));
        if (node.move) info.append(studyElement('strong', numberedMove(node.move) + ' · ' +
            (node.historical ? 'Played in the game' : 'Analysis')));
        const note = studyElement('p', node.note || item.intro);
        note.setAttribute('role', 'status');
        info.append(note);
        panel.replaceChildren(info);
        const actions = studyElement('div', null, 'study-block');
        const row = studyElement('div', null, 'study-actions');
        if (turn) {
            actions.append(studyElement('h3', color + ' to move · ' + (Math.floor(node.history.length / 2) + 1)));
            if (feedback) actions.append(studyElement('p', feedback));
            if (hint) actions.append(studyElement('p', node.depth ? 'Look at the ' +
                node.children[0].move.from + ' square.' : item.hint));
            row.append(studyButton(hint ? 'Hide hint' : 'Hint', () => { assisted = true; hint = !hint; render(); }),
                studyButton('Show move', () => { assisted = true; go(node.children[0]); }));
        } else if (!ended) {
            actions.append(studyElement('h3', node.children.length > 1 ? 'What if ' +
                (side === 'w' ? 'Black' : 'White') + ' plays…' : 'Opponent’s reply'));
            for (const child of node.children) {
                const done = child.branches.every(i => solved(item, i));
                const suggested = child.branches.includes(target);
                const button = studyButton((done ? '✓ ' : '') + child.move.san, () => go(child), suggested ? 'study-primary' : '');
                button.append(studyElement('small', child.historical ? 'Game' : 'Analysis'));
                row.append(button);
            }
        } else {
            actions.append(studyElement('h3', 'Line complete · ' + count + ' of ' + total));
            if (assisted && back) actions.append(studyElement('p', 'Saved for another try without help.'));
            let fork = node.parent;
            while (fork && (fork.children.length < 2 || fork.branches.every(i => solved(item, i)))) fork = fork.parent;
            if (fork) row.append(studyButton('Try another reply', () => {
                target = fork.branches.find(i => !solved(item, i));
                go(fork);
            }, 'study-primary'));
            if (onNext) row.append(studyButton(options.nextLabel, () => onNext(item, node.branches[0]), fork ? '' : 'study-primary'));
            else row.append(studyButton('Next game →', () => choose(classicGames[(classicGames.indexOf(item) + 1) % classicGames.length])));
        }
        actions.append(row);
        panel.append(actions);
        const nav = studyElement('div', null, 'study-actions study-block');
        if (node.parent) nav.append(studyButton('Back', () => go(node.parent)), studyButton('Restart', () => go(start)));
        if (!turn && node.cues) nav.append(studyButton(arrows ? 'Hide arrows' : 'Show arrows', () => { arrows = !arrows; render(); }));
        if (nav.children.length) panel.append(nav);
        if (report) panel.append(comparison());
    }
    choose(options.item || classicGames[0], options.branch);
}
