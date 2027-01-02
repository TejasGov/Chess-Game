'use strict';

const path = require('node:path');
const { createInterface } = require('node:readline');
const { spawn } = require('node:child_process');
const engine = path.resolve(__dirname, '../vendor/stockfish/stockfish-19-lite-single.js');

// One sequential UCI session. A fresh hash and fixed node limit per search
// keep the offline judge independent of the browser and match clocks.
class Judge {
    constructor(nodes) {
        this.nodes = nodes;
        this.proc = spawn(process.execPath, [engine], { windowsHide: true, env: {} });
        this.proc.on('error', () => this.stop());
        this.proc.stdin.on('error', () => this.stop());
        this.proc.once('exit', () => this.stop());
        const lines = createInterface({ input: this.proc.stdout });
        lines.on('line', line => this.pending?.onLine(line));
    }

    stop() {
        this.closed = true;
        this.pending?.reject(new Error('Offline evaluator stopped'));
        if (!this.proc.killed) this.proc.kill();
    }

    command(text, accept) {
        if (this.pending || this.closed) throw Error('Evaluator unavailable');
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => this.stop(), 30000);
            this.pending = { reject, onLine(line) {
                const result = accept(line);
                if (result) resolve(result);
            }};
            this.pending.timer = timer;
            this.proc.stdin.write(text + '\n');
        }).finally(() => {
            clearTimeout(this.pending.timer);
            this.pending = null;
        });
    }

    async search(history, force) {
        if (!this.ready) {
            await this.command('uci', s => s === 'uciok');
            this.proc.stdin.write('setoption name Hash value 16\nsetoption name UCI_ShowWDL value true\n');
            this.ready = true;
        }
        await this.command('ucinewgame\nisready', s => s === 'readyok');
        const position = 'position startpos' + (history.length ? ' moves ' + history.join(' ') : '');
        const go = 'go nodes ' + this.nodes + (force ? ' searchmoves ' + force : '');
        let score;
        const best = await this.command(position + '\n' + go, line => {
            const m = line.match(/\bscore (cp|mate) (-?\d+) wdl (\d+) (\d+) (\d+) .* pv (\S+)/);
            if (m && !/upperbound|lowerbound/.test(line)) {
                score = { [m[1]]: +m[2], expected: (+m[3] * 2 + +m[4]) / 2000, move: m[6] };
            }
            return line.startsWith('bestmove ') && line.split(' ')[1];
        });
        // The final iteration can be a bound with a different bestmove at cutoff.
        // Keep the last fully scored principal variation and its own move together.
        if (!score || !best || force && score.move !== force) throw Error('Incomplete engine score at ' + history.join(' '));
        return score;
    }

    async grade(history, move, top) {
        top ||= await this.search(history);
        const played = move === top.move ? top : await this.search(history, move);
        const missedMate = top.mate > 0 && !(played.mate > 0);
        const allowsMate = !(top.mate < 0) && played.mate < 0;
        const loss = Math.max(0, Math.round((top.expected - played.expected) * 10000) / 100);
        return { top, played, loss, missedMate, allowsMate, blunder: missedMate || allowsMate || loss >= 20 };
    }
}
module.exports = { Judge, engine };
