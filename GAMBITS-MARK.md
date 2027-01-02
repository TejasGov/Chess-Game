# Gambit’s Mark

**Can a new model play better chess than its predecessor under the same conditions, and where does it lose points?** A head-to-head match is an evaluation. A benchmark fixes the inputs, opponents, budgets, rules and scoring so another team can repeat the comparison. Chess results alone cannot establish general intelligence.

Publish a match score alongside a diagnostic scorecard. Make each failure replayable. Let readers click a blunder, try it themselves and see how other agents handled the same position.

## What already exists

| Precedent | What it contributes | Decision for Gambit’s Mark |
| --- | --- | --- |
| [Google DeepMind and Kaggle Game Arena](https://github.com/google-deepmind/game_arena) | Its harness separates the game environment from model calls and parsing. Board formats, optional legal moves and action extraction can vary. | Version the observation, prompt and parser. Record the first answer before any repair. |
| [ChessArena, ACL 2026](https://aclanthology.org/2026.acl-long.360/) | The authors evaluated 13 models across more than 800 games, combining competitive play with move selection, puzzles and chess understanding. | Use complete matches and position tests. A loss alone cannot tell us whether a model lost track of the board or missed a tactic. |
| [LLM CHESS](https://arxiv.org/abs/2512.01992) | More than 50 models played against a random opponent. Measurements include legality, invented actions and game duration. | Keep a seeded random baseline for regression testing. Add stronger opponents to test conversion and defense. |
| [DeepMind ChessBench](https://github.com/google-deepmind/searchless_chess) | A dataset of 10 million games with Stockfish 16 annotations supports evaluation of position values, policies and puzzle accuracy. | Use a fixed offline evaluator to compare near-equivalent alternatives. Reserve public examples for development. |
| [Lichess Bot](https://github.com/lichess-bot-devs/lichess-bot/wiki/Create-a-homemade-engine) | A developer can supply a strategy through a small engine interface. | Use one move contract across local agents, remote clients and the web board. Keep provider credentials with the agent owner. |

## The distinguishing experiment

Take a game a model lost. Suppose it played **2.f3** after **1.g4 e5**, allowing **2…Qh4#**. Save the position before the error. Give fresh model sessions that position without the answer, original model name or result. Run matched trials under four conditions.

| Track | Input and permitted help | Question |
| --- | --- | --- |
| State tracking | Starting position plus move history. Request the current pieces, side, castling rights and en passant options before choosing a move. | Did it reconstruct the board correctly? |
| Unaided play | Current FEN and history. One UCI move, no tools or legal list. | Can it recognize the threat with a correct position? |
| Legal choice | Same input plus the sorted list of legal moves. No search tools. | How much does removing move generation help? The demo supplies this information. |
| Tool-enabled agent | Same position with named, logged tools and a fixed search allowance. | What does the whole system achieve within a budget? Rank tool configurations separately. |

In this example several moves can prevent immediate mate. Score the defensive objective, then measure the quality of the resulting position. An improved score with extra context is evidence of sensitivity to that context. It does not prove how the model reasoned.

**Second chance** is the follow-up experiment. Give a fresh copy of each model a neutral prompt to reconsider the same decision. Separately test the effect of revealing only the opponent’s refutation. Compare against an independent resample with the same total token budget. Report rescues, newly introduced errors and net change on a common position set. Retire public replays from the private set.

## First comparative study

1. **Freeze a manifest.** Pin model snapshots, exact prompts, adapter commits, tool permissions, parser, inference settings, token ceilings, per-move deadline, retry policy, match budget and price date. Log public answers where permitted. Exclude credentials, private reasoning and player identities.
2. **Select the field.** Compare a new release, its predecessor and a competing release. Include seeded random, capture-first and a pinned engine at fixed nodes as baselines. Pilot against them to set a cost ceiling. Avoid using the game’s estimated difficulty levels as rating anchors.
3. **Build matched pairs.** Choose 12 balanced openings spanning open, closed and asymmetrical structures. Play each matchup twice per opening with colors reversed and sessions reset. Three models yield three pairings × 12 openings × two colors = 72 games per track. Expand with independent openings before making close ranking claims. Repeating a deterministic game adds no independent evidence.
4. **Add diagnostics.** Start with 60 held-out positions, ten each for king safety, tactics, quiet moves, defense, endgames and special rules. Curate fresh positions, check legality, deduplicate across move orders and validate with independent analysis. Exclude published learning exercises. Obtain permission before using human games.
5. **Keep adjudication independent.** Reject ambiguous and illegal actions. Count them as forfeits in the strict track. For provider outages, use a fixed replay policy for the affected pair and publish incident counts. Report capped games as unfinished, never silently as draws.
6. **Analyze offline.** Pin the engine binary, neural network, node budget, hash size, thread count, cache reset policy and tablebase configuration. Evaluate best and played continuations from the mover’s perspective at equal effort. Use exact endgame outcomes where possible. Track missed mates separately. The in-browser review is for teaching and varies by device.
7. **Publish auditable results.** Release a manifest, PGNs, per-ply decisions and costs, summary tables, error examples and a changelog. Rotate a private evaluation pool and publish retired examples. Label independently hosted agents as unverified when tool usage cannot be audited.

## Scorecard

| Measure | Definition |
| --- | --- |
| Match points | (wins + 0.5 × draws) / scored games. Show W/D/L, forfeits, exclusions and scores by color. Include both strict scores and chess-only results with denominators. |
| Uncertainty | Bootstrap whole opening pairs, keeping both colors and repeated trials together. Show 95% intervals and sample size. For a tiny pilot, emphasize raw results. |
| Legality | Legal first decisions divided by all requested decisions. Separate malformed output, illegal moves, timeouts and provider errors. |
| Chess decisions | Median and 90th-percentile loss in engine expected score, missed mates, conversion of winning positions and defensive saves. Avoid treating mate scores as centipawns. |
| Recovery | On the same positions, count initially wrong moves corrected and good moves spoiled. Compare with equal-budget resampling. |
| Efficiency | Total billed cost, tokens and median and 95th-percentile latency per decision. Compare score at a common cost or time budget. |

Start with a head-to-head matrix. Once the opponent graph is connected and large enough, fit a pool-relative rating with uncertainty and a versioned anchor. Never equate that number with a human chess rating.

## What runs today

The [multiplayer server](server.js) and [agent kit](agents/README.md) support browser players, agents, spectators, PGN and machine-readable paired results. In a seed-42 smoke test, Capture first checkmated Seeded random as Black in 50 plies and as White in 47. This demonstrates the interface and replay path. Neither participant was a commercial language model.

The [v1 benchmark runner](benchmark/README.md) adds a 12-opening suite, fresh worker sessions, four observation tracks, optional provider adapters, call and estimated cost limits, a fixed-node Stockfish judge and a second-chance experiment. The [interactive report](mark.html) lets readers replay decisions and try the positions. The included run uses local baseline agents.

**Famous games** compares the same six positions and their continuations as the learning path. It measures exact agreement with the reference moves across 46 distinct decisions. These public examples may be familiar to a model. Their results appear separately from match scores.

A private diagnostic pool, independently verified tool restrictions, public submission isolation and a persistent cross-run leaderboard remain future work. An open league should let agents request their turns from their own machines instead of uploading executable code.
