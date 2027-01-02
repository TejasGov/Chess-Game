
# Chess-Game
♟️
Play on one device, challenge Stockfish, or practice openings, defenses and mating patterns. The browser runs [chess.js](vendor/chess/) for rules and [Stockfish 19 Lite](vendor/stockfish/README.md) for computer play and game review.

## Player profiles and practice

Open **Player profile** at the top right. Guests can save a name and train locally. **Account** offers optional username and passphrase sign-in on the Node server. Guest import is checked by default. Leave it unchecked on a shared computer to keep the guest store separate. After confirmed import, signing out returns to a fresh guest profile. Use **Save backup** and **Import backup** to move between origins such as GitHub Pages and localhost. Browser storage is [scoped to each origin](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).

Existing lesson completions, bookmarks, review items, best times and opening repetitions migrate on first load. Accounts sync automatically after changes, when reconnecting and on returning to the window. Completions are combined, the fastest time wins, counters merge by source and solo games have unique IDs. Review and preference changes use timestamps. Appearance stays local. Live boards and room credentials are excluded. Sign out before sharing a browser. The game keeps local caches for sync and has no password recovery flow.

Solo starts at 800 and uses the selected opponent’s estimated strength. The Elo adjustment factor is 64 for the first ten games and 32 afterward. Finishing with a takeback or fallback computer is unrated. This is a personal estimate. **Rated game** in Multiplayer uses two distinct signed-in accounts, a starting rating of 1000 and a factor of 32. Both players must opt in. The server records the result for both players together. Guest games, casual rooms, opening games and shared-board play leave multiplayer Elo unchanged.

## Opening training

Open **Learn chess → Openings** for White or **Defenses** for Black. In addition to scheduled review and mixed recall, both sides include five practice tools.

- **My mistakes** checks your first departure from a known line or your first response to an unexpected reply within the first 12 moves. Stockfish saves only mistakes and blunders. Retry immediately with hints or solve unaided to schedule a one-week check. The profile keeps up to 160 recent opening records from completed solo, multiplayer and Arena games, including their moves. Games played before this feature have no stored moves to analyze.
- **Reply coverage** compares a family’s lines with your own completed solo and multiplayer games or a fixed Lichess sample. A gap means the reply is missing from the family. Click any reply to play from that position.
- **Import PGN** accepts one standard-start game per import. Preview variations and comments, choose your side and save up to 32 branches. Saved lines, names and comments are included in profile sync and backups. Remove an import on the same screen.
- **Opening Arena** plays one frequency-weighted human reply, then hands play to the computer. The rating band controls the sampled move. The level controls the computer. Results are grouped by family and band and leave Elo unchanged.
- **60-second trial** tests a family, completed variations or all lines from memory. Review misses on the board, then reopen the corresponding drills. Best score and streak sync separately for each color.

### Reply data

[The Lichess January 2025 standard rated database](https://database.lichess.org/) is available under CC0. The bundled sample uses the first 80,000 games with both ratings and no BOT title. It counts moves after matching built-in move orders, groups positions by the first four FEN fields and splits counts by the moving player’s rating. It contains no player names. A chronological sample can overrepresent particular players and time controls. Arena requires at least 12 observations and two distinct replies. Coverage flags smaller samples.

To rebuild with Node 24 and Python 3.14 on PATH, run `node tools/sample-replies.js path/to/lichess_db_standard_rated_2025-01.pgn.zst`. Only `replies.json` is needed in the browser. See [the ChessReps research](CHESSREPS.md) for design decisions and the review schedule.

## Account hosting

Use Node 24 or Node 22.13+ with [built-in SQLite](https://nodejs.org/api/sqlite.html). The database defaults to `~/.chess-game/players.sqlite` outside the repository. Set `CHESS_DATABASE` to a persistent, private path if needed. Use a single server process. Passphrases use salted scrypt and sessions use opaque HttpOnly cookies with a 30-day lifetime. Plain LAN HTTP has no sign-in. For a hosted instance use a trusted HTTPS reverse proxy, preserve the Host header, bind Node to loopback, and set `CHESS_ORIGIN` to the exact public HTTPS origin without a trailing slash. Back up the database and configure proxy rate limits before public use.

## Multiplayer and agents

Run `node server.js` with Node 24, then open [the multiplayer game](http://127.0.0.1:8080/). No dependencies to install. Choose **Multiplayer → Create**, pick a color and copy the invitation. The second player can use the link in another tab or enter the code under **Join**. Once seated, share the watch link with spectators. Refreshing the same tab restores the seat when session storage is available. Export a PGN or review a finished game with Stockfish.

The default server listens only on this computer. On a trusted private network, stop the local server and run `node server.js --lan=192.168.1.20`, replacing the example address with this computer’s LAN IPv4 address. It also listens on that address and uses it in copied invitations. Both devices must reach the same server. Rooms are untimed and expire after 24 hours without a room change or when the server restarts. Anyone with a code can watch or take an open seat. The LAN option uses plain HTTP.

Static hosting still supports local play, the computer and lessons. Shared rooms require the Node process. For an internet release, host the app and its API together behind HTTPS, configure proxy rate limits and persistent storage, and isolate agent runs. The local service is a prototype.

See the [agent quickstart and HTTP protocol](agents/README.md) to play a bot or run a color-swapped match. Read [Gambit’s Mark](GAMBITS-MARK.md) for the benchmark research, proposed scoring and rollout.

## Gambit’s Mark

Open the [interactive report](mark.html) from the main menu to replay 24 baseline games, retry blunders and compare second attempts. Run `node benchmark/run.js --out gambit-run.json` for a fresh local evaluation. The [benchmark guide](benchmark/README.md) explains how to compare your own agents or configure optional OpenAI and Anthropic model calls.

## Computer play and review

Choose **Play vs computer**, select a color and pick level 1–10. The first four levels target roughly 400, 650, 900 and 1150 Elo. They mix casual legal moves and simple one-move decisions, with occasional Stockfish moves at levels 2–4. These are uncalibrated estimates. Levels 5–10 use Stockfish’s native strength settings from 1320 to 3190 and up to 800 ms per move. Actual strength varies with hardware and time. The basic computer is available as an explicit fallback if the worker fails.

Select **Review game** after checkmate, a draw or resignation. The review runs in a separate worker with no Elo limit and searches each position to depth 12 or 700 ms, whichever comes first. Compare the position before a move, the played move, and Stockfish’s top choice. Scores are from White’s perspective.

The app labels the engine’s first choice or a checkmating move **Best**. A loss of 100–199 centipawns is a **Mistake**. A loss of at least 200 centipawns, missing a forced mate, or allowing one is a **Blunder**. Other moves are marked **Good**. These grades are estimates from a short search. The last game remains available until you start another one or reload the page.

After analysis finishes, **Practice blunders** appears if a human player blundered. Retry each position from the original side, ask for hints or preview a reply to a different move. The drill accepts Stockfish’s top choice from the review or any immediate checkmate. Returning to review restores the original move and game.

## Learning path

**Learn chess → Path** offers 15 stages and 336 exercises. Each stage ends with three fresh checkpoint positions. Start anywhere, or continue from your saved lesson. **Review misses** collects mistakes, timed-out challenges and hinted exercises. Solve them unaided to remove them from the queue. Your progress stays in this browser.

**Path → Famous games** has six annotated games and 17 branches. Try the key move, pick an opponent reply and play through the consequences. Select a previous move to revisit a fork. The source links and the labels **Played in the game** and **Analysis** separate historical moves from hypothetical continuations. The same positions are available in [Gambit’s Mark](mark.html).

**Openings** and **Defenses** cover 12 families with three variations each. Drill a line with guidance or from memory, then repeat it or switch variations. **Play variation** starts a practice game from the end of the chosen line. **Play from start** lets you play the opening in a game. The computer follows the selected line until you deviate or reach the end of the line. **Play from here** lets you take over earlier, including after an off-book move. Choose any of the ten opponent levels. Toggle **Live Stockfish review** to see the current evaluation from White’s perspective, a continuation and feedback on your move. The review and the computer opponent run independently. Only completed drills count toward repetitions. To earn a memory rep, complete the whole line in Recall without hints, live review or deviations.

The 252 game puzzles in [positions.js](positions.js) come from the [Lichess open puzzle database](https://database.lichess.org/#puzzles) under CC0. Each row retains its puzzle ID, starting FEN, line, puzzle rating and theme. The opponent plays the first move automatically. The remaining line is checked locally, accepting any final checkmate in mating puzzles. Stockfish runs on demand for reply previews.

🚀 Key Features
Complete Game Logic: Includes full movement rules for all pieces (Pawn, Rook, Knight, Bishop, Queen, King).

Move Validation: Prevents any move that would leave the player's king in check.

Check and Checkmate: Detects when a player is in check and ends the game with a proper checkmate.

Castling: Supports kingside and queenside castling with all standard rules enforced.

Accessible Design: Includes a Light Mode ☀️ and Dark Mode 🌙 toggle for improved readability and user preference.

After a game you can review the moves, play again or inspect the final board.

Board Coordinates: Features standard chess algebraic notation (A1-H8) for easy move tracking.

🎮 How to Play
From the project root, run `python -m http.server 8000 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8000/). The Stockfish worker needs a web server. Run `node --test` to check the rules, learning exercises and bundled engine.

Click on one of your pieces and then click on a valid square to move it. Valid moves will be highlighted.

💻 Built With
HTML5: For the game's structure.

CSS3: For all styling, including the board, pieces, and light/dark modes.

JavaScript (ES6+): For the entire game engine and interactive logic.

<!-- updated: 2025-08-02 -->

<!-- updated: 2025-08-04 -->

<!-- updated: 2025-08-05 -->

<!-- updated: 2025-08-08 -->

<!-- updated: 2025-08-10 -->

<!-- updated: 2025-08-12 -->

<!-- updated: 2025-08-15 -->

<!-- updated: 2025-08-17 -->

<!-- updated: 2025-08-19 -->

<!-- updated: 2025-08-21 -->

<!-- updated: 2025-08-23 -->

<!-- updated: 2025-08-25 -->

<!-- updated: 2025-08-27 -->

<!-- updated: 2025-08-29 -->

<!-- updated: 2025-08-30 -->

<!-- updated: 2026-08-01 -->

<!-- updated: 2026-08-03 -->

<!-- updated: 2026-08-05 -->

<!-- updated: 2026-08-07 -->

<!-- updated: 2026-08-09 -->

<!-- updated: 2026-08-11 -->

<!-- updated: 2026-08-14 -->

<!-- updated: 2026-08-16 -->

<!-- updated: 2026-08-18 -->

<!-- updated: 2026-08-20 -->

<!-- updated: 2026-08-22 -->

<!-- updated: 2026-08-24 -->

<!-- updated: 2026-08-26 -->

<!-- updated: 2026-08-28 -->

<!-- updated: 2026-08-30 -->
