
# Chess-Game
♟️
Play on one device, challenge Stockfish, or practice openings, defenses and mating patterns. The browser runs [chess.js](vendor/chess/) for rules and [Stockfish 19 Lite](vendor/stockfish/README.md) for computer play and game review.

## Computer play and review

Choose **Play vs computer**, select a color, then set a target of 1320–3190 Elo. The engine uses its native UCI strength limit and up to 800 ms per move. Actual strength varies with hardware and time. The basic computer is available as an explicit fallback if the worker fails.

Select **Review game** after checkmate, a draw or resignation. The review runs in a separate worker with no Elo limit and searches each position to depth 12 or 700 ms, whichever comes first. Compare the position before a move, the played move, and Stockfish’s top choice. Scores are from White’s perspective.

The app labels the engine’s first choice or a checkmating move **Best**. A loss of 100–199 centipawns is a **Mistake**. A loss of at least 200 centipawns, missing a forced mate, or allowing one is a **Blunder**. Other moves are marked **Good**. These grades are estimates from a short search. The last game remains available until you start another one or reload the page.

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
