
# Chess-Game
♟️
Play on one device, challenge Stockfish, or practice openings, defenses and mating patterns. The browser runs [chess.js](vendor/chess/) for rules and [Stockfish 19 Lite](vendor/stockfish/README.md) for computer play and game review.

## Multiplayer and agents

Run `node server.js` with Node 22 or later, then open [the multiplayer game](http://127.0.0.1:8080/). No dependencies to install. Choose **Multiplayer → Create**, pick a color and copy the invitation. The second player can use the link in another tab or enter the code under **Join**. Once seated, share the watch link with spectators. Refreshing the same tab restores the seat when session storage is available. Export a PGN or review a finished game with Stockfish.

The default server listens only on this computer. On a trusted private network, stop the local server and run `node server.js --lan=192.168.1.20`, replacing the example address with this computer’s LAN IPv4 address. It also listens on that address and uses it in copied invitations. Both devices must reach the same server. Rooms are untimed and expire after 24 hours without a room change or when the server restarts. Anyone with a code can watch or take an open seat. The LAN option uses plain HTTP.

Static hosting still supports local play, the computer and lessons. Shared rooms require the Node process. For an internet release, host the app and its API together behind HTTPS, add rate limits and persistent storage, and isolate agent runs. The local service is a prototype.

See the [agent quickstart and HTTP protocol](agents/README.md) to play a bot or run a color-swapped match. Read [Gambit’s Mark](GAMBITS-MARK.md) for the benchmark research, proposed scoring and rollout.

## Computer play and review

Choose **Play vs computer**, select a color and pick level 1–10. The first four levels target roughly 400, 650, 900 and 1150 Elo. They mix casual legal moves and simple one-move decisions, with occasional Stockfish moves at levels 2–4. These are uncalibrated estimates. Levels 5–10 use Stockfish’s native strength settings from 1320 to 3190 and up to 800 ms per move. Actual strength varies with hardware and time. The basic computer is available as an explicit fallback if the worker fails.

Select **Review game** after checkmate, a draw or resignation. The review runs in a separate worker with no Elo limit and searches each position to depth 12 or 700 ms, whichever comes first. Compare the position before a move, the played move, and Stockfish’s top choice. Scores are from White’s perspective.

The app labels the engine’s first choice or a checkmating move **Best**. A loss of 100–199 centipawns is a **Mistake**. A loss of at least 200 centipawns, missing a forced mate, or allowing one is a **Blunder**. Other moves are marked **Good**. These grades are estimates from a short search. The last game remains available until you start another one or reload the page.

After analysis finishes, **Practice blunders** appears if a human player blundered. Retry each position from the original side, ask for hints or preview a reply to a different move. The drill accepts Stockfish’s top choice from the review or any immediate checkmate. Returning to review restores the original move and game.

## Learning path

**Learn chess → Path** offers 15 stages and 319 exercises. Each stage ends with three fresh checkpoint positions. Start anywhere, or continue from your saved lesson. **Review misses** collects mistakes, timed-out challenges and hinted exercises. Solve them unaided to remove them from the queue. Your progress stays in this browser.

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
