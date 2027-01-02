'use strict';

// The single-threaded build runs inside a dedicated worker on ordinary static hosts.
// One session belongs to one game or one review. Searches are strictly sequential.
class StockfishSession {
    constructor(elo = null) {
        this.elo = elo;
        this.worker = null;
        this.pending = null;
        this.closed = false;
    }

    stop(error = new Error('Stockfish stopped')) {
        this.closed = true;
        this.worker?.terminate();
        this.worker = null;
        this.pending?.reject(error);
    }

    waitFor(command, accept) {
        if (this.closed || this.pending) throw new Error('Stockfish session unavailable');
        return new Promise((resolve, reject) => {
            const watchdog = setTimeout(() => this.stop(new Error('Stockfish timed out')), 18000);
            const finish = (callback, value) => {
                clearTimeout(watchdog);
                this.pending = null;
                callback(value);
            };
            this.pending = {
                reject: error => finish(reject, error),
                receive: line => {
                    const value = accept(line);
                    if (value !== undefined) finish(resolve, value);
                }
            };
            this.worker.postMessage(command);
        });
    }

    async connect() {
        this.worker = new Worker('vendor/stockfish/stockfish-19-lite-single.js');
        this.worker.onerror = () => this.stop(new Error('Could not load Stockfish'));
        this.worker.onmessage = event => {
            for (const line of event.data.split(/\r?\n/)) this.pending?.receive(line.trim());
        };
        await this.waitFor('uci', line => line === 'uciok' ? true : undefined);
        const send = line => this.worker.postMessage(line);
        send('setoption name UCI_LimitStrength value ' + (this.elo !== null));
        if (this.elo !== null) send('setoption name UCI_Elo value ' + this.elo);
        send('ucinewgame');
        await this.waitFor('isready', line => line === 'readyok' ? true : undefined);
    }

    async search(history, fen = null) {
        if (this.closed) throw new Error('Session closed');
        if (!this.worker) await this.connect();
        // Preserve castling rights, en passant and repetitions by sending the game history.
        const initial = fen ? 'fen ' + fen : 'startpos';
        this.worker.postMessage('position ' + initial + (history.length ? ' moves ' + history.join(' ') : ''));
        let info;
        const command = this.elo === null ? 'go depth 12 movetime 700' : 'go movetime 800';
        const answer = await this.waitFor(command, line => {
            if (line.startsWith('info depth ')) {
                const score = line.match(/\bscore (cp|mate) (-?\d+)\b/);
                const pv = line.split(' pv ')[1];
                if (score && pv && !/upperbound|lowerbound/.test(line)) {
                    info = { unit: score[1], value: Number(score[2]), line: pv.split(' ') };
                }
            }
            if (line.startsWith('bestmove ')) return { ...info, best: line.split(' ')[1] };
        });
        if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(answer.best) || (this.elo === null && !info)) {
            throw new Error('Incomplete Stockfish search');
        }
        return answer;
    }
}

function coordinateMove(lan) {
    return { from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] };
}

// Stockfish scores belong to the side to move. Convert them to White's perspective
// before comparing successive searches. Mate distance is not a centipawn loss.
function whiteScore(info, turn) {
    return { unit: info.unit, value: info.value * (turn === 'w' ? 1 : -1) };
}

function reviewMove(move, before, after, reply) {
    const sign = move.color === 'w' ? 1 : -1;
    const score = whiteScore(before, move.color);
    const best = new Chess(move.before).move(coordinateMove(before.best));
    const mating = move.san.endsWith('#');
    const exact = move.lan === before.best || mating;
    const mateBefore = score.unit === 'mate' ? Math.sign(score.value) * sign : 0;
    const mateAfter = after.unit === 'mate' ? Math.sign(after.value) * sign : 0;
    const loss = score.unit === 'cp' && after.unit === 'cp'
        ? Math.max(0, sign * (score.value - after.value)) : null;
    let label = 'Good';
    let reason = '';
    if (exact) label = 'Best';
    else if (mateAfter < 0 && mateBefore >= 0) {
        label = 'Blunder';
        reason = 'Allows a forced mate.';
    } else if (mateBefore > 0 && mateAfter <= 0) {
        label = 'Blunder';
        reason = 'Misses a forced mate.';
    } else if (loss >= 200) label = 'Blunder';
    else if (loss >= 100) label = 'Mistake';
    if (mating && move.lan !== best.lan) reason = 'Also gives checkmate.';
    if (label === 'Blunder' || label === 'Mistake') {
        if (!reason) reason = 'Loses ' + (loss / 100).toFixed(2) + (loss === 100 ? ' pawn' : ' pawns') + ' in evaluation.';
        if (reply && mateBefore <= 0) {
            const response = new Chess(move.after).move(coordinateMove(reply));
            reason += ' The strongest reply is ' + response.san + '.';
        }
    }
    const position = new Chess(move.before);
    const line = before.line[0] === best.lan ? before.line : [best.lan];
    const variation = line.slice(0, 4).map(lan => position.move(coordinateMove(lan)).san);
    return { move, best, label, reason, score, after, variation };
}

// Each position is evaluated once and reused as the next move's starting score.
async function analyzeGame(session, history, onMove) {
    const line = [];
    let before = await session.search(line);
    for (const [i, move] of history.entries()) {
        line.push(move.lan);
        let next, after;
        if (i === history.length - 1 && move.san.endsWith('#')) {
            after = { unit: 'won', value: move.color === 'w' ? 1 : -1 };
        } else if (i === history.length - 1 && matchEndsInDraw(history)) {
            after = { unit: 'cp', value: 0 };
        } else {
            next = await session.search(line);
            after = whiteScore(next, move.color === 'w' ? 'b' : 'w');
        }
        onMove(reviewMove(move, before, after, next?.best));
        before = next;
    }
}

function matchEndsInDraw(history) {
    // Only replay the final position once, including repetitions.
    const position = new Chess();
    for (const move of history) position.move(move);
    return position.isDraw();
}
