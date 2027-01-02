'use strict';

function studyElement(tagName, text, className) {
    const el = document.createElement(tagName);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    return el;
}

function studyButton(label, action, style = '') {
    const button = studyElement('button', label, style);
    button.onclick = action;
    return button;
}

function studySelect(label, titles, index, change) {
    const select = studyElement('select');
    select.setAttribute('aria-label', label);
    titles.forEach((title, i) => select.add(new Option(title, i)));
    select.selectedIndex = index;
    select.onchange = () => change(select.selectedIndex);
    return select;
}

function studyLayout(root) {
    root.innerHTML = `
        <div class="study-tools"></div>
        <div class="study-grid">
            <div class="study-play">
                <div class="study-board" aria-label="Practice board"></div>
                <div class="study-trail" aria-label="Moves"></div>
            </div>
            <div class="study-panel"></div>
        </div>`;
    const get = name => root.querySelector('.study-' + name);
    return { tools: get('tools'), board: get('board'), trail: get('trail'), panel: get('panel') };
}

function numberedMove(move) {
    return move.before.split(' ')[5] + (move.color === 'w' ? '. ' : '… ') + move.san;
}

function studyBoard(container, position, side, last, arrows, play) {
    container.replaceChildren();
    const files = side === 'w' ? 'abcdefgh' : 'hgfedcba';
    const ranks = side === 'w' ? '87654321' : '12345678';
    const names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
    const squares = new Map();
    let targets = [], selected, dragStart;
    function select(from) {
        selected = from;
        targets = from ? position.moves({ square: from, verbose: true }) : [];
        for (const [name, square] of squares) {
            const target = targets.find(m => m.to === name);
            square.classList.toggle('selected', name === from);
            square.classList.toggle('target', !!target);
            square.classList.toggle('capture', !!target?.captured);
            square.querySelector('span')?.remove();
            if (target) square.append(studyElement('span'));
        }
        const overlay = container.querySelector('svg');
        if (overlay) overlay.style.display = from ? 'none' : '';
    }
    function choose(name) {
        if (!play) return;
        const moves = targets.filter(m => m.to === name);
        if (!moves.length) {
            select(selected !== name && position.get(name)?.color === side ? name : null);
            return;
        }
        select(null);
        if (moves.length === 1) return play(moves[0]);
        const picker = studyElement('div', null, 'study-promote');
        for (const move of moves) {
            picker.append(studyButton(names[move.promotion], () => { picker.remove(); play(move); }));
        }
        picker.append(studyButton('Cancel', () => picker.remove()));
        container.append(picker);
    }
    for (const rank of ranks) for (const file of files) {
        const name = file + rank;
        const piece = position.get(name);
        const cell = studyButton('', () => choose(name), 'square');
        squares.set(name, cell);
        cell.dataset.square = name;
        if (file === files[0]) cell.dataset.rank = rank;
        if (rank === ranks[7]) cell.dataset.file = file;
        if ((files.indexOf(file) + ranks.indexOf(rank)) % 2) cell.classList.add('deep');
        if (last && [last.from, last.to].includes(name)) cell.classList.add('last');
        if (piece) {
            const img = studyElement('img');
            img.src = pieceSource(document.documentElement.dataset.design, piece.color, piece.type);
            img.alt = '';
            img.draggable = false;
            img.dataset.piece = piece.color + piece.type;
            cell.append(img);
            if (piece.type === 'k' && piece.color === position.turn() && position.isCheck()) cell.classList.add('in-check');
            if (play && piece.color === side) {
                cell.classList.add('movable');
                cell.onpointerdown = event => {
                    if (event.button !== 0) return;
                    dragStart = name;
                    cell.setPointerCapture(event.pointerId);
                };
                cell.onpointercancel = () => { dragStart = null; };
                cell.onpointerup = event => {
                    const to = document.elementFromPoint(event.clientX, event.clientY)?.closest('.square')?.dataset.square;
                    if (dragStart === name && to && to !== name) {
                        select(name);
                        choose(to);
                        // The synthetic click after dropping must not reselect the source.
                        cell.onclick = e => { e.preventDefault(); cell.onclick = () => choose(name); };
                        setTimeout(() => { cell.onclick = () => choose(name); }, 0);
                    }
                    dragStart = null;
                };
            }
        }
        cell.tabIndex = play ? 0 : -1;
        cell.setAttribute('aria-label', name + (piece ? (piece.color === 'w' ? ' white ' : ' black ') + names[piece.type] : ''));
        container.append(cell);
    }
    if (!arrows) return;
    const point = square => [files.indexOf(square[0]) * 100 + 50, ranks.indexOf(square[1]) * 100 + 50];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 800 800');
    svg.setAttribute('aria-hidden', 'true');
    for (const arrow of arrows.split(' ')) {
        const [x, y] = point(arrow);
        const [u, v] = point(arrow.slice(2));
        const angle = Math.atan2(v - y, u - x) * 180 / Math.PI;
        const len = Math.hypot(v - y, u - x) - 14;
        const shape = document.createElementNS(svg.namespaceURI, 'path');
        shape.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + angle + ')');
        shape.setAttribute('d', 'M22 -7 H' + (len - 29) + 'v-13 l32 20 -32 20 v-13 H22 Z');
        svg.append(shape);
    }
    container.append(svg);
}
