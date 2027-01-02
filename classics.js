'use strict';

// The first "played" plies of the first line are from the game score.
// Other moves are illustrative analysis. Shared prefixes inherit the same notes.
const classicGames = [
    {
        "id": "gukesh",
        "white": "Gukesh",
        "black": "Ding Liren",
        "event": "World Championship · Singapore 2024",
        "history": "Nf3 d5 c4 d4 b4 c5 e3 Nf6 a3 Bg4 exd4 cxd4 h3 Bxf3 Qxf3 Qc7 d3 a5 b5 Nbd7 g3 Nc5 Bg2 Nfd7 O-O Ne5 Qf4 Rd8 Rd1 g6 a4 h5 b6 Qd6 Ba3 Bh6 Bxc5 Qxc5 Qe4 Nc6 Na3 Rd7 Nc2 Qxb6 Rab1 Qc7 Rb5 O-O Na1 Rb8 Nb3 e6 Nc5 Re7 Rdb1 Qc8",
        "lines": [
            "Qxc6 Qxc6 Bxc6 bxc6 Rxb8+",
            "Qxc6 bxc6 Rxb8 Qxb8 Rxb8+",
            "Qxc6 bxc6 Rxb8 Re8 Rxc8 Rxc8",
            "Qxc6 Qd8 Qf3"
        ],
        "source": "https://www.fide.com/fide-world-championship-game-11-ding-collapses-under-pressure-as-gukesh-takes-the-lead/",
        "stage": 9,
        "played": 1,
        "theme": "The overloaded b-pawn",
        "intro": "Ding just played 28…Qc8. Can you win the knight on c6 even though two pieces appear to guard it?",
        "hint": "Look from g2 to c6. Then imagine the b7-pawn leaving the file in front of both white rooks.",
        "cue": "g2c6 b5b8 b1b5",
        "notes": [
            [
                "Ding resigned here. The queen took a knight. Moving it off e4 also uncovered the g2-bishop, while the b7-pawn screens Black’s rook. Try both recaptures.",
                "Black’s queen has taken yours on c6. Which piece can recapture along the newly opened diagonal?",
                "The bishop travelled g2–f3–e4–d5–c6. If Black takes it, the b-file opens.",
                "The b7-pawn has left its post. Which rook can take on b8 with check?",
                "The b5-rook takes the undefended rook. The queens are gone, the bishop traded for a knight, and White has an extra rook for a pawn."
            ],
            [
                null,
                "The pawn took the queen, but it cleared the b-file. Use the front rook to attack the queen on c8.",
                "The rook on b8 attacks the queen on c8. Look down the b-file to see why the rook is protected.",
                "White’s second rook now has an open file. How do you recover the queen?",
                "The second rook takes the queen with check. Each side lost a queen and a rook, but Black also lost the c6-knight. White has a knight for a pawn."
            ],
            [
                null,
                null,
                null,
                "Black brings the e7-rook to e8 to cover c8. The black queen still stands beside your rook.",
                "The front rook takes the queen. Even if Black recaptures, the knight won on move 29 stays off the board.",
                "After the exchange White still has a rook, bishop and knight against a rook and bishop. Black’s extra pawn does not replace the knight."
            ],
            [
                null,
                "The queen steps away and leaves the knight behind. Find the retreat along the g2-bishop’s diagonal that also eyes f7.",
                "On f3 the queen is safe, supported by the bishop on g2. The b7-pawn still shields the rook, but the knight is gone."
            ]
        ],
        "cues": [
            [
                "g2c6 b5b8",
                "g2c6",
                "b5b8",
                "b5b8",
                "b8g8"
            ],
            [
                null,
                "b5b8",
                "b8c8 b1b8",
                "b1b8",
                "b8g8"
            ],
            [
                null,
                null,
                null,
                "b8c8 e8c8",
                "e8c8",
                ""
            ],
            [
                null,
                "c6f3",
                "g2f3 f3f7"
            ]
        ]
    },
    {
        "id": "opera",
        "white": "Paul Morphy",
        "black": "Brunswick & Isouard",
        "event": "The Opera Game · Paris 1858",
        "history": "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6",
        "lines": [
            "Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#",
            "Bxd7+ Qxd7 Qb8+ Ke7 Qxe5+",
            "Bxd7+ Ke7 Qa3+ Kd8 Bxe6+"
        ],
        "source": "https://chesshistory.com/winter/extra/morphy.html",
        "stage": 7,
        "played": 5,
        "theme": "A rook on the back rank",
        "intro": "The king is still on e8. Which capture removes the rook blocking the d-file and forces a response?",
        "hint": "Use the bishop on b5. The rook on d1 needs a clear path to d8.",
        "cue": "b5d7 d1d8",
        "notes": [
            [
                "The bishop removes a rook and checks the king. The choice of recapture changes where the king can escape.",
                "The knight on d7 blocks the rook. Offer a check on the eighth rank that only this knight can answer.",
                "The queen drags the knight off d7. The bishop on g5 will protect the rook when it lands on d8.",
                "The knight took the queen and cleared the entire d-file. Deliver mate.",
                "The rook checks from d8. The g5-bishop covers d8 and e7, and Black’s own bishop blocks f8."
            ],
            [
                null,
                "The queen recaptures instead. Use the same check on b8, but count the king’s exits this time.",
                "This time the knight is on f6, blocking the g5-bishop’s diagonal. The king can slip to e7.",
                "The king on e7 stands on the same file as the e5-pawn. Take that pawn with check.",
                "White wins another pawn with check. The black king is exposed, but the knight on f6 prevented the immediate Opera mate."
            ],
            [
                null,
                "The king runs to e7 without taking the bishop. Check it from the a3–e7 diagonal.",
                "The queen on a3 forces the king away from e7. Watch the bishop on d7 and the black queen on e6.",
                "The king has stepped onto the d-file. Move the bishop out of the rook’s way with a capture.",
                "The bishop takes the queen on e6 and uncovers a rook check from d1."
            ]
        ],
        "cues": [
            [
                "d7e8 d1d7",
                "b3b8",
                "d7b8 g5d8",
                "d1d8",
                "g5d8 d8e8"
            ],
            [
                null,
                "b3b8",
                "g5f6 e8e7",
                "b8e5",
                "e5e7"
            ],
            [
                null,
                "b3a3",
                "a3e7",
                "d7e6",
                "d1d8"
            ]
        ]
    },
    {
        "id": "reti",
        "white": "Richard Réti",
        "black": "Savielly Tartakower",
        "event": "Vienna 1910",
        "history": "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4",
        "lines": [
            "Qd8+ Kxd8 Bg5+ Kc7 Bd8#",
            "Qd8+ Kxd8 Bg5+ Ke8 Rd8#"
        ],
        "source": "https://www.chesshistory.com/winter/extra/retitartakower.html",
        "stage": 6,
        "played": 5,
        "theme": "Double check",
        "intro": "Tartakower has taken the knight on e4. Can you lure his king onto the d-file and deliver mate in three?",
        "hint": "A queen check on d8 draws the king in front of the d1-rook. The bishop on d2 is the last obstruction.",
        "cue": "d3d8 d1d2",
        "notes": [
            [
                "The queen goes to d8 with check. Capturing her brings the king onto the same file as the rook.",
                "The bishop on d2 blocks the rook. Move it to give a second check of its own.",
                "The rook checks up the d-file and the bishop checks along g5–d8. Only a king move can answer both checks.",
                "The king went to c7. Which piece can return to d8 with support from the rook?",
                "The bishop mates on d8. The rook protects it and cuts off the d-file, while Black’s own pieces box in the king."
            ],
            [
                null,
                null,
                null,
                "The king returned to e8. This time the bishop guards d8. Which piece should occupy it?",
                "The rook mates on d8. The bishop on g5 guards the landing square and covers e7."
            ]
        ],
        "cues": [
            [
                "d8e8",
                "d2g5",
                "d1d8 g5d8",
                "g5d8",
                "d1d8 d8c7"
            ],
            [
                null,
                null,
                null,
                "d1d8",
                "g5d8 d8e8"
            ]
        ]
    },
    {
        "id": "marshall",
        "white": "Stepan Levitsky",
        "black": "Frank Marshall",
        "event": "The Gold Coins Game · Breslau 1912",
        "history": "d4 e6 e4 d5 Nc3 c5 Nf3 Nc6 exd5 exd5 Be2 Nf6 O-O Be7 Bg5 O-O dxc5 Be6 Nd4 Bxc5 Nxe6 fxe6 Bg4 Qd6 Bh3 Rae8 Qd2 Bb4 Bxf6 Rxf6 Rad1 Qc5 Qe2 Bxc3 bxc3 Qxc3 Rxd5 Nd4 Qh5 Ref8 Re5 Rh6 Qg5 Rxh3 Rc5",
        "lines": [
            "Qg3 hxg3 Ne2#",
            "Qg3 fxg3 Ne2+ Kh1 Rxf1#",
            "Qg3 Qxg3 Ne2+ Kh1 Nxg3+ Kg1 Nxf1"
        ],
        "source": "https://www.optichess.com/learn/levitsky-marshall/",
        "stage": 11,
        "played": 1,
        "theme": "Three ways to take a queen",
        "intro": "Marshall’s queen is attacked by the rook on c5. Find the queen offer next to the white king that threatens mate on h2.",
        "hint": "Try the square both white pawns can capture on. The knight on d4 is ready to check from e2.",
        "cue": "c3g3 d4e2",
        "notes": [
            [
                "Levitsky resigned here. The queen threatens Qxh2 mate, backed by the rook on h3. Three pieces can take the queen, each with a different consequence.",
                "The h-pawn moved off the h-file. The rook now controls h1 and h2. Give a knight check.",
                "The knight checks on e2. White’s king cannot use h1 or h2, and its own rook and pawns occupy the other exits."
            ],
            [
                null,
                "The f-pawn moved instead. The king still has h1, but Black’s rook can now see all the way down the f-file. Give a knight check.",
                "The knight drives the king to h1 and controls g1. Look at the rook on f1.",
                "The f-file is clear. Which capture gives mate along the first rank?",
                "The rook on f1 checks along the first rank. The knight controls g1, and the white pawns block the king’s escape."
            ],
            [
                null,
                "White’s queen now occupies g3. Find a knight check that attacks her too.",
                "The e2-knight forks king and queen. A check buys the time to get the queen back.",
                "The king has moved off g1. Take the queen with check.",
                "The knight now attacks both h1 and the rook on f1. It has another capture coming.",
                "Take the rook on f1 before White can save it.",
                "The knight has won the rook on f1. Even if White plays gxh3, Black can save the knight and stay a piece ahead."
            ]
        ],
        "cues": [
            [
                "g3h2 h3h2",
                "h3h1 d4e2",
                "e2g1 h3h1"
            ],
            [
                null,
                "f8f1",
                "e2g1",
                "f8f1",
                "f1h1"
            ],
            [
                null,
                "d4e2",
                "e2g1 e2g3",
                "e2g3",
                "g3h1 g3f1",
                "g3f1",
                "g2h3"
            ]
        ]
    },
    {
        "id": "evergreen",
        "white": "Adolf Anderssen",
        "black": "Jean Dufresne",
        "event": "The Evergreen Game · Berlin 1852",
        "history": "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7",
        "lines": [
            "Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#",
            "Qxd7+ Kxd7 Bf5+ Kc6 Bd7#"
        ],
        "source": "https://en.wikipedia.org/wiki/Evergreen_Game",
        "stage": 10,
        "played": 7,
        "theme": "A king on the d-file",
        "intro": "Black threatens mate on g2. How can White force the king onto the d-file before Black gets a turn to attack?",
        "hint": "Offer the queen on d7. Then find a bishop move that opens the d-file with double check.",
        "cue": "a4d7 d1d3",
        "notes": [
            [
                "The queen gives check on d7. Taking her puts the king directly in front of the d1-rook.",
                "The bishop on d3 blocks the rook. Can it move to a square where it will also check the king?",
                "The bishop on f5 and rook on d1 both give check. Black must move the king, even with mate so close on g2.",
                "The king retreats to e8. Bring the bishop back along the diagonal to a square the rook guards.",
                "The rook protects the bishop on d7. White’s other bishop on a3 is poised to join the attack.",
                "The king is on f8. Which capture on the a3–f8 diagonal gives mate?",
                "The bishop takes the knight with mate. The f6-pawn guards e7 and g7, the d7-bishop guards e8, and Black’s own rook blocks g8."
            ],
            [
                null,
                null,
                null,
                "The king runs to c6 instead. Find a bishop check that controls both c6 and b5.",
                "The bishop on d7 mates immediately. The rook guards the bishop and shuts off the d-file, while the a3-bishop covers b4 and c5."
            ]
        ],
        "cues": [
            [
                "d7e8",
                "d3f5",
                "f5d7 d1d7",
                "f5d7",
                "d1d7 a3e7",
                "a3e7",
                "e7f8 f6e7 d7e8"
            ],
            [
                null,
                null,
                null,
                "f5d7",
                "d7c6 d1d7 a3c5"
            ]
        ]
    },
    {
        "id": "fischer",
        "white": "Donald Byrne",
        "black": "Bobby Fischer",
        "event": "Game of the Century · New York 1956",
        "history": "Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1",
        "lines": [
            "Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1",
            "Be6 Bxe6 Qb5+ Kg1 Ne2+ Kf1 Ng3+ Kg1 Qf1+ Rxf1 Ne2#",
            "Be6 Qxc3 Qxc5 dxc5 Bxc3"
        ],
        "source": "https://en.wikipedia.org/wiki/Game_of_the_Century_(chess)",
        "stage": 14,
        "played": 17,
        "theme": "The windmill",
        "intro": "Byrne’s bishop attacks the queen on b6. Can you leave her there and set up a series of checks against the king on f1?",
        "hint": "Move the g4-bishop so it can take the bishop on c4 with check. Watch the c3-knight and the c4–f1 diagonal.",
        "cue": "g4e6 e6c4",
        "notes": [
            [
                "Fischer offers his queen. The bishop on e6 attacks c4. If White takes the queen, a series of checks keeps White too busy to save the bishop on b6.",
                "White takes the queen. Start with a capture that checks along the c4–f1 diagonal.",
                "The bishop checks from c4. The knight on c3 can use e2 to drive the king back.",
                "The king is on g1. Find a knight check that also attacks the d4-pawn.",
                "The knight checks on e2. It temporarily blocks the bishop, which is exactly what makes the next check possible.",
                "White returns to f1. Take a pawn with the knight and uncover the bishop’s check.",
                "The knight wins a pawn while the bishop checks. This repeated sequence of direct and discovered checks is called a windmill.",
                "Repeat the knight check from e2 to send the king back.",
                "The bishop is masked again. This time the knight will return to its starting square.",
                "Uncover another check while placing the knight where it attacks the rook on d1.",
                "The knight on c3 attacks d1. The bishop checks along the same diagonal again.",
                "Now collect the bishop that took the queen. Which pawn can also open a rook attack on a3?",
                "The a-pawn takes the bishop and uncovers the a8-rook’s attack on the queen.",
                "The queen moved to b4. Chase it with the rook to a square guarded by the c3-knight.",
                "The protected rook attacks the queen and helps guard the bishop on c4.",
                "The queen takes on b6. Finish by collecting the rook the knight has been attacking.",
                "Fischer has taken two bishops, a rook and a pawn for his queen and a pawn in this sequence. The game continued, and he won."
            ],
            [
                null,
                "White leaves the queen on b6 and takes the bishop instead. Give a queen check along the b5–f1 diagonal.",
                "The queen checks along b5–c4–d3–e2–f1. Get ready to use e2 again.",
                "The king is on g1. Find the knight check.",
                "The knight forces the king back to f1. It can now give a double check.",
                "Move the knight to a square where it checks f1 and uncovers the queen’s diagonal.",
                "Both queen and knight check. White’s own pieces leave very little space.",
                "Force a rook onto f1 to block the king’s last escape.",
                "The queen sacrifice forces a rook to occupy f1.",
                "The king is boxed in by friendly pieces. Which knight move gives mate?",
                "Smothered mate. The knight checks on e2 and the king’s own pieces occupy every adjacent square."
            ],
            [
                null,
                "White takes the knight. Remove the bishop on c5, inviting the d4-pawn to leave the long diagonal.",
                "If the pawn recaptures, the bishop on g7 will see all the way to c3.",
                "The pawn moved off d4. Which bishop can now take the queen?",
                "The g7-bishop takes the queen on c3. Material is level, but Black has both bishops and threatens to take on c4 with check."
            ]
        ],
        "cues": [
            [
                "e6c4 c5b6",
                "e6c4",
                "c4f1",
                "c3e2",
                "e2g1 e2d4",
                "e2d4",
                "c4f1",
                "d4e2",
                "e2g1",
                "e2c3",
                "c4f1 c3d1",
                "a7b6",
                "a8a3",
                "a8a4",
                "a4b4 c3a4",
                "c3d1",
                ""
            ],
            [
                null,
                "b6b5",
                "b5f1",
                "c3e2",
                "e2g1",
                "e2g3",
                "b5f1 g3f1",
                "b5f1",
                "d1f1",
                "g3e2",
                "e2g1"
            ],
            [
                null,
                "b6c5",
                "g7d4",
                "g7c3",
                "e6c4"
            ]
        ]
    }
];

function classicTree(item, ChessClass) {
    const start = new ChessClass();
    const history = item.history.split(' ').map(san => start.move(san, { strict: true }).lan);
    const root = { history, fen: start.fen(), depth: 0, prefix: '', children: [], branches: [] };
    item.lines.forEach((line, index) => {
        const board = new ChessClass(root.fen);
        let parent = root;
        parent.branches.push(index);
        line.split(' ').forEach((san, ply) => {
            const move = board.move(san, { strict: true });
            let child = parent.children.find(c => c.move.lan === move.lan);
            if (!child) {
                child = { parent, move, depth: ply + 1, children: [], branches: [], fen: board.fen(),
                    history: [...parent.history, move.lan], prefix: (parent.prefix + ' ' + move.lan).trim(),
                    historical: index === 0 && ply < item.played,
                    note: item.notes[index][ply], cues: item.cues[index][ply] };
                parent.children.push(child);
            }
            child.branches.push(index);
            parent = child;
        });
    });
    return root;
}

// Shared prefixes count once, regardless of how many replies follow them.
function* classicDecisions(node) {
    if (!node.children.length) return;
    if (node.depth % 2 === 0) yield node;
    for (const child of node.children) yield* classicDecisions(child);
}

if (typeof module !== 'undefined') module.exports = { classicGames, classicTree, classicDecisions };
