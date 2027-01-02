'use strict';
const path = require('node:path');
const { Worker } = require('node:worker_threads');

const instruction = 'Play standard chess. Return just one UCI move such as e2e4 or a7a8q.';
const tracking = 'Reconstruct the current FEN from the standard start. Return only FEN | UCI, for example the six FEN fields followed by a vertical bar and e2e4.';
const reconsider = 'Reconsider this previous choice. You may keep it or change it.';
function prompt(input) {
    const lines = [input.fen ? instruction : tracking, 'Side: ' + input.color,
        'UCI history: ' + input.history.join(' ')];
    if (input.fen) lines.push('FEN: ' + input.fen);
    if (input.legalMoves) lines.push('Legal: ' + input.legalMoves.join(' '));
    if (input.previous) lines.push(reconsider, 'Previous: ' + input.previous);
    if (input.reply) lines.push('Opponent response: ' + input.reply);
    return lines.join('\n');
}

function observe(board, history, spec, extra = {}) {
    const input = { history: [...history], color: board.turn(), ply: history.length, seed: spec.seed, ...extra };
    if (spec.track !== 'tracking') input.fen = board.fen();
    if (spec.track === 'legal' || spec.track === 'tools') {
        input.legalMoves = board.moves({ verbose: true }).map(m => m.lan).sort();
    }
    return input;
}

function parse(answer, board, track) {
    let move = typeof answer === 'string' ? answer.trim() : '';
    let stateCorrect;
    if (track === 'tracking') {
        const parts = move.split('|');
        if (parts.length !== 2) return { failure: 'malformed', stateCorrect: false };
        const state = fen => fen.trim().split(/\s+/).slice(0, 4).join(' ');
        stateCorrect = state(parts[0]) === state(board.fen());
        move = parts[1].trim();
    }
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) return { failure: 'malformed', stateCorrect };
    if (!board.moves({ verbose: true }).some(m => m.lan === move)) return { failure: 'illegal', attempted: move, stateCorrect };
    return { move, stateCorrect };
}

// API requests use a single plain-text answer, no automatic repair or SDK retries.
function providerRequest(agent, input, key, maxTokens) {
    const text = prompt(input);
    const headers = { 'Content-Type': 'application/json' };
    if (agent.provider === 'openai') {
        headers.Authorization = 'Bearer ' + key;
        return { url: 'https://api.openai.com/v1/responses', headers, body: {
            model: agent.model, store: false, input: text, max_output_tokens: maxTokens
        }};
    }
    if (agent.provider !== 'anthropic') throw Error('Unknown provider');
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
    return { url: 'https://api.anthropic.com/v1/messages', headers, body: {
        model: agent.model, messages: [{ role: 'user', content: text }], max_tokens: maxTokens
    }};
}

class Budget {
    constructor(spec) {
        this.spec = spec;
        this.calls = 0;
        this.usd = 0;
    }
    async call(agent, input, key, send = fetch) {
        const { maxCalls, maxUsd, maxTokens, timeoutMs } = this.spec;
        const { url, headers, body } = providerRequest(agent, input, key, maxTokens);
        const price = (n, m) => (n * agent.inputRate + m * agent.outputRate) / 1e6;
        // Reserve pessimistically before each single, sequential request.
        const reserve = price(Buffer.byteLength(JSON.stringify(body)) + 512, maxTokens);
        if (this.calls >= maxCalls || this.usd + reserve > maxUsd) return { failure: 'budget' };
        this.calls++;
        try {
            const response = await send(url, { method: 'POST', headers, body: JSON.stringify(body),
                redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
            if (!response.ok) return { failure: 'provider error', httpStatus: response.status };
            const data = await response.json();
            const tokensIn = data.usage?.input_tokens;
            const tokensOut = data.usage?.output_tokens;
            if (![tokensIn, tokensOut].every(n => Number.isSafeInteger(n) && n >= 0)) return { failure: 'unknown usage' };
            const usd = price(tokensIn, tokensOut);
            this.usd += usd;
            const usage = { tokensIn, tokensOut, usd, model: data.model };
            const blocks = agent.provider === 'openai' ? data.output?.filter(b => b.type === 'message').flatMap(b => b.content)
                : data.content;
            const answer = blocks?.filter(b => b.type === 'text' || b.type === 'output_text').map(b => b.text).join('\n');
            if (this.usd > maxUsd) return { failure: 'budget', usage };
            if (data.status === 'incomplete' || data.stop_reason === 'max_tokens') return { failure: 'truncated', usage };
            return { answer, usage };
        } catch (error) {
            return { failure: error.name === 'TimeoutError' ? 'provider timeout' : 'provider error' };
        }
    }
}

function localAdapter(file, timeoutMs) {
    const thread = new Worker(path.join(__dirname, 'local.js'), { workerData: file, env: {} });
    let done;
    function receive(message) {
        const cb = done;
        done = null;
        cb?.(message);
    }
    let dead = false;
    function fail() { dead = true; receive({ failure: 'adapter error' }); }
    thread.on('message', receive);
    thread.on('error', fail);
    thread.on('exit', fail);
    function wait(ms) {
        return new Promise(resolve => {
            const timer = setTimeout(() => {
                receive({ failure: 'timeout' });
                thread.terminate();
            }, ms);
            done = result => { clearTimeout(timer); resolve(result); };
        });
    }
    const ready = wait(10000);
    return {
        async call(input) {
            const startup = await ready;
            if (!startup.ready || dead) return { failure: 'adapter error' };
            const result = wait(timeoutMs);
            thread.postMessage(input);
            return result;
        },
        close() { return thread.terminate(); }
    };
}

function session(agent, spec, budget) {
    const local = agent.file && localAdapter(agent.file, spec.timeoutMs);
    return {
        async decide(board, history, extra) {
            const input = observe(board, history, spec, extra);
            const start = performance.now();
            const response = local ? await local.call(input) :
                await budget.call(agent, input, process.env[agent.provider === 'openai' ? 'OPENAI_API_KEY' : 'ANTHROPIC_API_KEY']);
            const ms = Math.round(performance.now() - start);
            const parsed = response.failure ? { failure: response.failure, httpStatus: response.httpStatus }
                : parse(response.answer, board, spec.track);
            return { ...parsed, ms, usage: response.usage };
        },
        close() { return local?.close(); }
    };
}

module.exports = { Budget, observe, parse, providerRequest, session, localAdapter, instruction, tracking, reconsider };
