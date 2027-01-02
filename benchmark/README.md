# Gambit’s Mark v1

Use Node 22 or later. Run these commands from the repository root. The benchmark runs independently of the multiplayer server. Its only network requests are explicitly enabled provider calls or requests that your own local adapters make.

## Run the baseline

```powershell
node benchmark/run.js --out gambit-run.json
```

This runs the two bundled agents with both colors at each of [12 openings](suite.json), then reuses up to six positions for the recovery experiment. The runner writes a checkpoint after each game and each recovery participant. It refuses to overwrite an existing report. Use a new output name for a new run.

Start `node server.js`, open [Gambit’s Mark](http://127.0.0.1:8080/mark.html) and select **Open report** to read your file locally. The included example is [sample-run.json](../sample-run.json). **Games** lets you inspect a decision or play the position yourself. **Second chance** compares four independent attempts. **Run details** shows head-to-head results, costs, color splits and analysis settings. The viewer checks PGN move histories against the decisions but does not authenticate submissions or rejudge imported scores.

## Famous games

The default baseline also plays six [public games](../classics.js) as independent decisions. Enable this for a custom roster with `"classics": true` at the top level of the config. Leave it out to avoid extra calls with a custom roster. Set it to false to skip this section in the default run.

Each agent gets up to 46 extra requests, one per distinct learner decision in 17 branches. Each request uses a fresh session with the run’s normal observation track, history and budget. Agents receive no annotation, game label or reference answer. The report stores the game ID, UCI prefix after the initial position, expected move, and each agent’s response. **Famous games** reveals decisions after you play or reveal a move. The totals count exact reference matches. Other good moves are possible, and models may know these games from training. Keep this diagnostic separate from match points, recovery and estimates of generalization. Older reports still support interactive practice.

## Compare model providers

Copy [providers.example.json](providers.example.json) to a private path outside the repository. Fill in the exact model snapshot IDs, your maximum estimated USD spend, the price date, and the applicable input and output prices in USD **per million tokens**. The empty and zero values deliberately prevent the example from making calls. Configure OPENAI_API_KEY and ANTHROPIC_API_KEY through the process environment, only for providers included in your roster. Never put keys in a report, config or source file.

```powershell
node benchmark/run.js --config ../my-models.json --paid --out ../my-report.json
```

This example uses the [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) and the [Anthropic Messages API](https://platform.claude.com/docs/en/api/messages/create). Each decision is a single stateless text request. For comparable results choose models compatible with the same output token cap. Hidden reasoning tokens can exhaust an output cap. Each run records requested model IDs, returned model IDs when reported, token counts and estimated prices. No complete model responses or provider keys are stored.

The call cap is enforced before dispatch. The USD stop estimates input from serialized request bytes plus a margin and reserves the maximum output at the supplied rates. Reported usage replaces the reserve between requests. This is an estimate, not a billing guarantee. Caching, account pricing, provider overhead and billed requests that time out can change the actual total. Set provider-side spending controls as well. A provider incident, missing usage or budget stop ends the run without scoring the interrupted game. The partial report remains on disk. Rerun the whole affected pair before publishing comparisons.

## Custom agents and tracks

Use `--config` with a JSON file. All custom agent paths resolve relative to the config. The default local agents implement the [same chooseMove interface as the multiplayer kit](../agents/README.md). This example assumes a config in the benchmark directory.

```json
{
    "track": "legal",
    "openingCount": 2,
    "seed": "42",
    "maxPlies": 160,
    "recoveryCount": 2,
    "agents": [
        { "name": "Random", "file": "../agents/random.js" },
        { "name": "Tactical", "file": "../agents/tactical.js" }
    ]
}
```

| Track | Adapter inputs in addition to UCI history, color, ply, seed and signal | Required answer |
| --- | --- | --- |
| legal | FEN and sorted legalMoves | One UCI move |
| unaided | FEN only | One UCI move |
| tracking | No current FEN or legal list | Current FEN, a vertical bar, then a UCI move |
| tools | FEN and legalMoves, with tools supplied by the local adapter | One UCI move |

State accuracy compares piece placement, side, castling and en passant against chess.js, ignoring move counters. A wrong reconstruction is recorded separately from move legality. For the tools track each local adapter must declare a `tools` string describing the allowed resources and limits. Model-only provider calls have no tools. The local seed is for adapters that use it. It cannot guarantee repeatable hosted model output.

Use trusted adapters. Each seat gets a fresh Node worker per game and each probe gets a fresh worker per attempt. Workers start with an empty environment and the runner can terminate a stalled worker. This separates module state but cannot restrict file access, network access or verify the declared tool policy. Never load an unknown submission into the runner. A public league still needs a sandbox and independent auditing.

## Scoring and reproducibility

- The opening is forced and unscored. After it, a game stops at a chess result, a protocol forfeit or the configured ply limit. Invalid format, illegal moves, truncation and local move timeouts forfeit. Adapter errors and provider outages interrupt the evaluation. A capped game stays unscored. A draw is worth half a point.
- Standings include scored individual games. Paired scores include only openings completed with both colors. The 95% percentile interval resamples those opening pairs 2,000 times. Small samples and the chosen openings limit what the interval says.
- The offline judge runs the bundled single-threaded Stockfish 19 Lite with a 16 MB hash cleared per search. It compares the unrestricted line and a search restricted to the actual move, using the same node target and full game history. The final complete principal variation supplies a consistent score and move even if the last partial iteration reports only a bound. The default 2,048 nodes are for quick experiments. Increase the budget and verify critical positions before claiming a ranking.
- Expected score is the Stockfish win probability plus half the draw probability, from the mover’s perspective. The loss is the nonnegative difference in percentage points. A loss of 20 points, allowing forced mate or missing forced mate counts as a blunder. This differs from the quick post-game review in the main game. Conversion and saves use the first occurrence of at least 90% or at most 10% expected score on the player’s own turn. Each finished chess game can count once for each measure.
- Recovery chooses the largest flagged losses, at most one per opening. Every participant faces each position. A fresh choice is followed by an independent resample, reconsideration with the first move, and reconsideration with that move and Stockfish’s reply. The last three use the same alternative seed and per-call token cap. An invalid first move or terminal position can prevent follow-ups. Only valid comparisons contribute to net rescues. Local strategies that ignore the additional context act as controls.
- Fingerprints in the manifest cover runner modules, the opening file, local adapter entry files and the evaluator. Pin dependencies and record your own code revision separately. The public example is a development set. Do not use it as a hidden test of new models.
