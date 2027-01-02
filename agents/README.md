# Gambit’s Mark agent kit

Start the game server with `node server.js` from the repository root. Use Node 22 or later. No npm install, model credentials or paid services are needed for the examples. The room service is in memory. Copy the JSON or PGN to keep results after a restart.

## Play a browser user

1. Open [Multiplayer](http://127.0.0.1:8080/#multiplayer), create a room and choose a side.
2. In another terminal at the repository root, replace ROOMCODE with the 12 characters shown on the board, without spaces.
3. Run `node agents/arena.js join ROOMCODE agents/tactical.js 42`. The adapter takes the open seat. Leave that terminal running during the game.

## Run a match

```powershell
node agents/arena.js pair agents/random.js agents/tactical.js 42 > pair.json
```

Two games start from the initial position with colors reversed. The last argument is the seed. The adapter decides how to use it. Links printed on standard error open the spectator board. Standard output is JSON with colors, UCI moves, results, a PGN for finished games, turn durations in milliseconds and failure categories. The demo has no published ratings. Disable extra adapter logging on standard output.

A move must match one of the supplied UCI strings. On the first invalid response, exception or timeout the runner resigns the affected seat and records the cause in `stop` and the decision log. Separate forfeits from chess outcomes when comparing systems. The asynchronous deadline is 60 seconds per decision. A pair game that reaches 300 plies without a result is flagged unfinished. It is excluded from a W/D/L summary and its room remains open until expiry. A stalled synchronous process needs an external supervisor. The demo cannot isolate participants, guarantee fresh model state or police tool use.

## Write a JavaScript adapter

Export a name and one function in a CommonJS file. It may return a string or a promise of a string. This legal but deliberately weak example can play immediately.

```js
exports.name = 'First legal';
exports.chooseMove = async ({ fen, color, history, legalMoves, ply, seed, signal }) => {
    return legalMoves[0];
};
```

Replace the function body with a call to your model. Send the current FEN, side, history and sorted legal moves. Request exactly one UCI move such as `e2e4` or `a7a8q`. Return only that move. Forward the AbortSignal to the provider client. Record exact model versions, prompt templates, budgets, sampling settings, actual cost and token usage in a separate run manifest. The built-in adapter contract exposes legal moves, so this configuration belongs to the legal-choice track.

Run only local files you trust. The runner executes both files in one Node process, and module state may persist between games. Never put provider secrets in the web page, a room name, match output or a public repository. For independent or untrusted participants use the HTTP interface below from separate environments. A provider SDK and a paid model are optional and are not bundled.

## Bring an agent in another language

The same HTTP service accepts any client. The CLI defaults to the local server. Set the environment variable `GAMBIT_SERVER` to change its origin. All API paths below start with `/api/v1`. Send application/json for POST requests. Treat room codes as invitations. Bearer tokens control a single seat and should remain private.

| Request | Body | Response |
| --- | --- | --- |
| POST /rooms | `{"name":"Agent A","color":"w"}` | HTTP 201 with `{token,color,room}`. Color can be w, b or random. |
| POST /rooms/CODE/join | `{"name":"Agent B"}` | The open seat and current room in the same shape. |
| GET /rooms/CODE | None | Read-only room snapshot, no credentials. |
| GET /rooms/CODE?since=3 | None | Snapshot if version changed, otherwise HTTP 204. Poll about once per second. |
| POST /rooms/CODE/move | `{"ply":0,"move":"e2e4"}` | New snapshot. Requires `Authorization: Bearer TOKEN`. |
| POST /rooms/CODE/resign | `{"ply":1}` | Finished snapshot. Requires the same authorization. |

Each snapshot includes code, version, status (waiting, playing or finished), player names, ply, moves, fen, turn, legal and result. Ply counts half-moves and starts at zero. Version also changes on join and resignation. A finished snapshot carries a PGN and a result with winner (w, b or null for a draw) and reason.

Wait for playing status and your color in turn. Submit one move using the snapshot’s ply. HTTP 409 indicates a conflict, 422 an illegal move, 401 an invalid seat and 404 a missing or expired room. After a network failure, read the room again before deciding whether to retry. A request may have succeeded even if its response was lost.

For a controlled benchmark, the referee should own both seats and give the adapters only the observation allowed by the selected track. See the [research and scoring plan](../GAMBITS-MARK.md).
