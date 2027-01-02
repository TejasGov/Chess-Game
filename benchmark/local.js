'use strict';

// One fresh worker per player per game. These are trusted local modules, not a sandbox.
const { parentPort, workerData } = require('node:worker_threads');
const adapter = require(workerData);
parentPort.on('message', async input => {
    try {
        const answer = await adapter.chooseMove({ ...input, signal: new AbortController().signal });
        parentPort.postMessage({ answer: typeof answer === 'string' ? answer : '' });
    } catch {
        parentPort.postMessage({ failure: 'adapter error' });
    }
});
parentPort.postMessage({ ready: true });
