# What to bring from ChessReps

The most useful question for a returning player is **which line should I practice today?** The next question is **what happens when my opponent surprises me?** Our existing drills, engine and blunder review give us a way to address both.

## What shipped in this build

| Practice idea | Our version |
| --- | --- |
| [Spaced practice and shuffled drills](https://www.chessreps.com/about) | Openings and Defenses now have **Review due** and **Mix lines**. The latter shuffles the lines a player has finished. Both begin in recall with review off. Hints and Stockfish remain available on demand. |
| [Guest access and progress across devices](https://www.chessreps.com/) | The player can train immediately, then merge browser progress at registration or sign-in. An exported backup can move progress between different hosts. |
| [Separate feedback for game performance](https://www.chessreps.com/about) | The profile tracks solo performance and server-rated multiplayer separately. A repetition counter measures practice volume. Only a completed game changes a game rating. |

ChessReps describes FSRS scheduling. This build uses fixed intervals. An assisted finish schedules another attempt in ten minutes. Clean recall moves through 1, 3, 7, 14 and 30 days. Repeating a line early cannot advance it through several intervals in one sitting. Previously completed lines with no schedule are due immediately.

## Opening training experiments

The five tools below are available under Openings and Defenses. The [training guide](README.md#opening-training) documents the implementation and sample limits. Arena chooses the deepest qualifying position along the requested line. It can play a familiar reply or a surprise. The one-minute trial remains optional. Comparing next-day recall across training formats is still an open experiment.

1. **Turn deviations into drills.** ChessReps builds [puzzles from off-book mistakes](https://www.chessreps.com/about). For our game, save the first departure from a known line in each completed match. Compare the played move with Stockfish's best continuation, then ask the player to find the response. Treat sound alternatives as exploration. Send actual mistakes to the existing retry queue. Measure whether the player solves the same position unaided a week later.
2. **Show missing branches.** ChessReps [checks its repertoire against real replies](https://www.chessreps.com/about). For each named opening, group positions by board, side, castling and en passant rights. Count which replies players actually encounter. Rank missing replies by the number of games affected. Start with the player's own games, then evaluate importing a licensed, versioned sample of games for each rating band. Display the sample size and source with every percentage.
3. **Let players import a repertoire.** The [ChessReps course creator](https://www.chessreps.com/) accepts PGN and studies. Start with a local annotated PGN import. Preview branches, flag illegal moves and preserve the player’s notes. Let the player select which color and branches to drill before saving.
4. **Test opening transfer.** ChessReps [Arena](https://www.chessreps.com/about) uses rating-specific human moves. A useful experiment here would play a sampled common reply at the first unfamiliar branch, then hand control to the normal opponent. Track results by family with sample counts. Keep these training games separate from competitive Elo.
5. **Add a short timed round.** Adapt [Time Trials](https://www.chessreps.com/about) into a one-minute recall session with a personal best and a recap of missed positions. Compare next-day accuracy with untimed sessions before making it the default.

## Gambit’s Mark

Use the same starting positions with both colors and a fixed budget. Compare how often agents handle the familiar continuation, a common deviation, and an unusual but sound reply. Hold out the evaluation branches from the published drills, and keep public examples separate from scored matches. This separates reproducing a known sequence from adapting to a surprise.
