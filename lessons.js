'use strict';

// Positions use FEN or a sequence from the starting position. Answers use
// origin + destination (+ promotion), or accept any legal checkmate.
function exercise(position, goal, hint, answer, explanation) {
    return { position, goal, hint, answer, explanation };
}

const course = [
    {
        title: 'Meet the pieces', icon: 'p',
        lessons: [
            {
                id: 'rook', title: 'The rook',
                concept: 'A rook slides along a row or column until something blocks it. Read a square by its column letter and row number. Select a piece, then its destination.',
                exercises: [
                    exercise('7k/8/8/8/8/8/8/R5K1 w - - 0 1',
                        'Move the rook from a1 to a5.', 'Look up the left edge of the board. Stay in column a.', 'a1a5',
                        'You moved four squares up the a-file. A file is a vertical column.'),
                    exercise('7k/8/8/R4p2/8/8/8/6K1 w - - 0 1',
                        'Capture the black pawn with the rook.', 'Move across row 5 until you reach the pawn.', 'a5f5',
                        'Your rook took the pawn’s place. A horizontal row is called a rank.')
                ]
            },
            {
                id: 'bishop', title: 'The bishop',
                concept: 'A bishop slides diagonally. It always lands on a square of the same color it started on.',
                exercises: [
                    exercise('6k1/p7/8/8/8/8/8/2B3K1 w - - 0 1',
                        'Move the bishop from c1 to g5.', 'Go up one square and right one square at each step.', 'c1g5',
                        'The diagonal runs through d2, e3 and f4. Any piece on those squares would block you.'),
                    exercise('6k1/8/1r6/8/8/4B3/8/6K1 w - - 0 1',
                        'Take the rook with your bishop.', 'Trace a diagonal up and left from e3.', 'e3b6',
                        'The bishop reaches b6 in one move, even from three rows away.')
                ]
            },
            {
                id: 'queen', title: 'The queen',
                concept: 'The queen can slide like a rook or a bishop. Pick one straight line or diagonal per move.',
                exercises: [
                    exercise('7k/8/2r5/8/8/5Q2/8/6K1 w - - 0 1',
                        'Capture the rook on c6.', 'Look for the diagonal from f3.', 'f3c6',
                        'The queen followed the same diagonal a bishop could use.'),
                    exercise('7k/8/8/1Q3n2/8/8/8/6K1 w - - 0 1',
                        'Capture the knight on f5.', 'The queen and knight share a row.', 'b5f5',
                        'This time the queen moved like a rook, straight across the fifth rank.')
                ]
            },
            {
                id: 'knight', title: 'The knight',
                concept: 'A knight moves two squares in one direction and one sideways, making an L. It can jump over other pieces.',
                exercises: [
                    exercise('', 'Jump the knight from g1 to f3.', 'Go two rows forward and one file left.', 'g1f3',
                        'The pawns stayed in place. The knight jumped over them and now attacks the center.'),
                    exercise('6k1/8/3q4/8/4N3/8/8/7K w - - 0 1',
                        'Capture the queen with the knight.', 'Count two rows up from e4, then one file left.', 'e4d6',
                        'A knight always changes square color when it moves.')
                ]
            },
            {
                id: 'king', title: 'The king',
                concept: 'The king moves one square in any direction. It may never land on a square the opponent attacks.',
                exercises: [
                    exercise('7k/8/8/8/8/8/4p3/4K3 w - - 0 1',
                        'Capture the undefended pawn.', 'A pawn attacks diagonally. This one does not attack the king directly in front of it.', 'e1e2',
                        'The king can capture safely because no black piece protects e2.'),
                    exercise('3r3k/8/8/8/8/8/2pp4/2K5 w - - 0 1',
                        'Take the pawn that the rook does not protect.', 'Look down the d-file. The rook protects d2.', 'c1c2',
                        'On c2 the king is safe. The pawn on d2 attacks c1 and e1, and its rook protects it.')
                ]
            },
            {
                id: 'pawn', title: 'The pawn',
                concept: 'A pawn advances one square, or two from its starting rank if the way is clear. It captures one square diagonally forward.',
                exercises: [
                    exercise('', 'Push the pawn on d2 forward two squares.', 'White moves toward the higher ranks.', 'd2d4',
                        'On d4 the pawn attacks c5 and e5. It cannot move backward.'),
                    exercise('6k1/8/8/3pp3/4P3/8/8/6K1 w - - 0 1',
                        'Capture a pawn with the white pawn.', 'The pawn straight ahead blocks you. Look diagonally left.', 'e4d5',
                        'You captured on d5. A pawn can never capture straight ahead.')
                ]
            }
        ]
    },
    {
        title: 'Safety and checkmate', icon: 'k',
        lessons: [
            {
                id: 'defense', title: 'Safe captures',
                concept: 'Before capturing, imagine your piece on its new square. Look for an enemy piece that could take it back.',
                exercises: [
                    exercise('3r3k/8/8/3p4/8/3R2p1/8/7K w - - 0 1',
                        'Use your rook to capture a pawn without losing the rook.', 'The black rook protects the pawn on its file.', 'd3g3',
                        'The pawn on g3 was undefended. On d5 the black rook could have captured yours.'),
                    exercise('6k1/8/5p2/2p1p3/3P4/8/8/6K1 w - - 0 1',
                        'Choose the pawn capture that avoids a recapture.', 'The pawn on f6 protects e5.', 'd4c5',
                        'On c5 your pawn is beyond the reach of both remaining pawns.')
                ]
            },
            {
                id: 'check', title: 'Escape check',
                concept: 'Check means your king is under attack. You must move it to safety, capture the attacker or block the attack.',
                exercises: [
                    exercise('4r2k/8/8/8/8/8/8/2B1K3 w - - 0 1',
                        'Block the rook’s check with your bishop.', 'Find where the c1 diagonal crosses the e-file.', 'c1e3',
                        'The bishop on e3 interrupts the line between the rook and your king.'),
                    exercise('6k1/8/8/8/8/5n2/6P1/4K3 w - - 0 1',
                        'Remove the checking knight with your pawn.', 'You cannot block a knight. The pawn on g2 attacks it.', 'g2f3',
                        'Taking the knight ends the check immediately.')
                ]
            },
            {
                id: 'mate', title: 'Mate in one',
                concept: 'Checkmate ends the game. Give check while leaving the opponent no safe escape, block or capture.',
                exercises: [
                    exercise('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',
                        'Checkmate Black in one move.', 'The pawns trap the king. Attack across the back rank.', '#',
                        'The rook covers the entire back rank. Black’s own pawns close every exit.'),
                    exercise('7k/8/5K2/8/8/8/6Q1/8 w - - 0 1',
                        'Deliver checkmate with the queen.', 'Place the queen beside the enemy king where your king protects her.', '#',
                        'The queen covers every escape and the white king prevents her capture.')
                ]
            }
        ]
    },
    {
        title: 'Special moves', icon: 'r',
        lessons: [
            {
                id: 'castle', title: 'Castling',
                concept: 'Move the king two squares toward a rook and the rook crosses over. Both must be unmoved, the path clear and the king safe before, during and after.',
                exercises: [
                    exercise('e4 e5 Nf3 Nc6 Bc4 Nf6', 'Castle on the kingside.', 'Move the king toward the rook on h1.', 'e1g1',
                        'The king moved to g1 and the rook to f1. Kingside castling is written O-O.'),
                    exercise('4k3/ppp2ppp/8/8/8/8/PPP2PPP/R3K3 w Q - 0 1',
                        'Castle on the queenside.', 'Slide the king two squares toward a1.', 'e1c1',
                        'The king lands on c1 and the rook on d1. Queenside castling is written O-O-O.')
                ]
            },
            {
                id: 'passant', title: 'En passant',
                concept: 'When an enemy pawn moves two squares and lands beside yours, you can capture it as if it had moved only one square. You have exactly one turn to do it.',
                exercises: [
                    exercise('e4 a6 e5 d5', 'Black just played d7 to d5. Capture en passant.', 'Aim for the square the pawn crossed.', 'e5d6',
                        'Your pawn lands on d6 and the pawn on d5 disappears.'),
                    exercise('a3 e5 a4 e4 d4', 'White just advanced two squares. Capture en passant as Black.', 'Black moves toward smaller rank numbers. Look at d3.', 'e4d3',
                        'Black captures on d3. Waiting a turn would have lost this opportunity.')
                ]
            },
            {
                id: 'promotion', title: 'Pawn promotion',
                concept: 'A pawn reaching the last rank becomes a queen, rook, bishop or knight. You can choose a piece even if you already have one.',
                exercises: [
                    exercise('7k/2P5/8/8/8/8/8/6K1 w - - 0 1',
                        'Promote the pawn to a queen.', 'Move to the eighth rank and choose the crown with several points.', 'c7c8q',
                        'The new queen attacks along the eighth rank immediately.'),
                    exercise('8/1P1k4/8/8/8/8/8/6K1 w - - 0 1',
                        'Promote with check. Which piece attacks d7 from b8?', 'Count two files and one rank.', 'b7b8n',
                        'Only the knight checks from b8. Choosing a piece other than a queen is called underpromotion.')
                ]
            }
        ]
    },
    {
        title: 'Openings and tactics', icon: 'n',
        lessons: [
            {
                id: 'opening', title: 'Control the center',
                concept: 'The central squares are d4, e4, d5 and e5. Occupy them with pawns, develop your pieces toward them, then look for a way to castle.',
                exercises: [
                    exercise('', 'Put a pawn on either central square you can reach.', 'Try a two-square advance from d2 or e2.', 'e2e4 d2d4',
                        'Your pawn claims space in the center and opens a diagonal for a bishop.'),
                    exercise('e4 e5', 'Develop a knight that attacks the pawn on e5.', 'Find a square where a knight points at e5 and d4.', 'g1f3',
                        'The knight develops with a threat and clears one of the squares needed for castling.')
                ]
            },
            {
                id: 'fork', title: 'Knight forks',
                concept: 'A fork attacks two targets at once. If one is the king, your opponent must answer check before saving the other piece.',
                exercises: [
                    exercise('r3k3/8/8/1N6/8/8/8/6K1 w - - 0 1',
                        'Fork the king and rook with the knight.', 'Find a square one rank below both targets and two files from each.', 'b5c7',
                        'From c7 the knight checks e8 and attacks a8. Once the king moves, the rook is yours.'),
                    exercise('r7/2Nk4/8/8/8/8/8/6K1 w - - 0 1',
                        'The king escaped to d7. Collect the rook you attacked.', 'Look back at a8 from c7.', 'c7a8',
                        'You turned the fork into a material advantage by taking the rook.')
                ]
            },
            {
                id: 'pin', title: 'Pin a defender',
                concept: 'An absolute pin traps a piece between an attacker and its own king. Moving off that line would expose the king to check.',
                exercises: [
                    exercise('4k3/8/2n5/8/8/8/8/5BK1 w - - 0 1',
                        'Move the bishop to b5 to pin the knight.', 'Follow the diagonal from f1 through e2.', 'f1b5',
                        'The knight on c6 now shields the king on e8. Any knight move would expose check.'),
                    exercise('6k1/8/6n1/8/8/8/K7/1R6 w - - 0 1',
                        'Pin the knight to the king with your rook.', 'Line up the rook below both targets on the g-file.', 'b1g1',
                        'The pinned knight cannot leave the g-file, so it has no legal move.')
                ]
            }
        ]
    },
    {
        title: 'Finish the game', icon: 'q',
        lessons: [
            {
                id: 'endgame', title: 'King and queen',
                concept: 'Use your king to support the queen near the edge. If the other side has no legal moves but is not in check, the game ends in stalemate, a draw.',
                exercises: [
                    exercise('k7/8/2K5/8/8/8/8/1Q6 w - - 0 1',
                        'Find mate in one. Avoid the stalemate on b6.', 'Your king protects b7. Can the queen give check from there?', '#',
                        'The queen gives check from a protected square. A queen on b6 would trap the king without checking it.'),
                    exercise('8/8/8/8/8/5k2/2q5/7K b - - 0 1',
                        'Play Black and checkmate in one.', 'Put the queen on a square that the black king guards, next to the white king.', '#',
                        'The two pieces work together. The king guards the queen and the queen controls the exits.')
                ]
            },
            {
                id: 'review', title: 'Mixed review',
                concept: 'Read each position before moving. Look for attacks on your king, then consider checks, captures and threats.',
                exercises: [
                    exercise('4k3/8/8/8/7b/8/5P2/4K2R w - - 0 1',
                        'Capture the bishop without exposing your king.', 'The f-pawn is pinned. Look along the h-file instead.', 'h1h4',
                        'Removing the attacking bishop lets the pinned pawn move again.'),
                    exercise('7r/4k3/8/8/5N2/8/8/6K1 w - - 0 1',
                        'Attack the king and rook in a single knight move.', 'The knight can fork both pieces from the sixth rank.', 'f4g6',
                        'The king must respond first, leaving the rook exposed.'),
                    exercise('f3 e5 g4', 'Find checkmate for Black.', 'White’s f-pawn has left the king’s diagonal open. Look along the diagonal from h4.', '#',
                        'The queen checks along h4–e1. White has no way to escape, block or capture.')
                ]
            }
        ]
    }
];

function lessonPosition(exercise) {
    if (exercise.position.includes('/')) return new Chess(exercise.position);
    const position = new Chess();
    if (exercise.position) {
        for (const san of exercise.position.split(' ')) position.move(san);
    }
    return position;
}

function matchesGoal(exercise, move) {
    if (exercise.answer === '#') return move.san.endsWith('#');
    return exercise.answer.split(' ').includes(move.lan);
}
