'use strict';

// Each continuation starts after one automatic opponent reply.
function combination(position, goal, hint, answer, reply, finish, clue, solution, explanation) {
    return {
        position, goal, hint, answer, reply,
        follow: { goal: finish, hint: clue, answer: solution, explanation }
    };
}

// Show the position before the mistake, then let the learner punish it.
function blunder(position, mistake, alternative, goal, hint, answer, explanation) {
    return { ...exercise(position, goal, hint, answer, explanation), mistake, alternative };
}

course.push(
    {
        title: 'Calculate combinations', icon: 'b',
        lessons: [
            {
                id: 'skewer', title: 'Skewers',
                concept: 'A skewer attacks the more valuable piece in front. Force the king to move, then take the piece behind it. Calculate both moves before playing.',
                exercises: [
                    combination('7q/8/7k/8/8/8/6K1/R7 w - - 0 1',
                        'Check along the h-file to win the queen.', 'Line up the king and queen with a rook on h1.', 'a1h1', 'Kg5',
                        'Finish the skewer.', 'Look up the newly opened file.', 'h1h8',
                        'The king had to leave the file. Your rook now takes the queen.'),
                    combination('r7/8/2k5/8/8/8/8/1B4K1 w - - 0 1',
                        'Check from e4 to force the king off the long diagonal.', 'Trace the line from a8 through c6.', 'b1e4', 'Kd6',
                        'Win the exposed rook.', 'Follow the diagonal to its end.', 'e4a8',
                        'The same skewer works on a diagonal. The check forced the king to leave the rook exposed.')
                ]
            },
            {
                id: 'discovery', title: 'Discovered checks',
                concept: 'Move one piece to uncover a check from another. The moving piece can attack a second target while the king must respond.',
                exercises: [
                    combination('4k3/8/8/7q/8/8/4B3/4R1K1 w - - 0 1',
                        'Uncover the rook’s check and attack the queen from g4.', 'Move the bishop to g4.', 'e2g4', 'Kd8',
                        'Take the queen.', 'The bishop needs a diagonal to the target.', 'g4h5',
                        'The discovered check bought a free move for the bishop.'),
                    combination('4k3/8/q7/8/4N3/8/8/4R1K1 w - - 0 1',
                        'Uncover check and attack the queen from c5.', 'The e4 knight blocks the rook.', 'e4c5', 'Kf8',
                        'Collect the queen.', 'The knight attacks a6.', 'c5a6',
                        'The rook gave check while the knight created the second threat.')
                ]
            },
            {
                id: 'decoy', title: 'Remove the guard',
                concept: 'Count defenders before you attack. If one piece guards a critical square, trade it away or lure it onto a square where you can capture it.',
                exercises: [
                    combination('r5k1/5ppp/8/8/8/8/3Q4/3R2K1 w - - 0 1',
                        'Sacrifice the queen to draw the rook onto d8.', 'Look up the d-file.', 'd2d8', 'Rxd8',
                        'Finish with mate.', 'Use the second attacker on the d-file.', '#',
                        'The defender was pulled onto d8. The follow-up rook check leaves no escape.'),
                    combination('r5k1/5ppp/8/8/8/8/2R5/2Q3K1 w - - 0 1',
                        'Sacrifice the rook to bring the defender onto c8.', 'Your queen can follow up the c-file.', 'c2c8', 'Rxc8',
                        'Checkmate with the queen.', 'Recapture on the back rank.', '#',
                        'Two attackers beat one defender because the king has no flight square.')
                ]
            }
        ]
    },
    {
        title: 'Spot the blunder', icon: 'q',
        lessons: [
            {
                id: 'loose', title: 'Hanging pieces',
                concept: 'Compare the two candidate moves. Picture the destination and count its attackers and defenders. Choose the mistake, then play the opponent’s best punishment.',
                exercises: [
                    blunder('6k1/8/8/4p3/8/2Q5/8/6K1 w - - 0 1', 'Qd4', 'Qc4+',
                        'Punish the loose queen.', 'A pawn on e5 attacks d4.', 'e5d4',
                        'Qd4 put the queen on a pawn’s diagonal. Qc4+ would have kept her safe with check.'),
                    blunder('6k1/8/3r4/8/2P5/8/8/6K1 b - - 0 1', 'Rd5', 'Rd8',
                        'Take the rook.', 'Check what the c4 pawn attacks.', 'c4d5',
                        'The rook walked into a pawn attack. Retreating to d8 avoids it.'),
                    blunder('6k1/8/8/5n2/8/2Q5/8/K7 w - - 0 1', 'Qd4', 'Qc2',
                        'Find the knight capture.', 'Count two files left and one rank down from f5.', 'f5d4',
                        'The knight controls d4 even from two files away. A queen on c2 avoids that attack.')
                ]
            },
            {
                id: 'mate-threat', title: 'Ignoring mate',
                concept: 'Before chasing material, ask what check your opponent would play next. A pawn move can open an escape square or expose a fatal diagonal.',
                exercises: [
                    blunder('f3 e5', 'g4', 'e4',
                        'Give checkmate for Black.', 'The g-pawn can no longer block the queen on h4.', '#',
                        'Moving the g-pawn two squares left the e1–h4 diagonal open.'),
                    blunder('6k1/5ppp/8/8/8/8/1p4K1/3R4 b - - 0 1', 'b1=Q', 'h6',
                        'Find mate on the back rank.', 'Slide the rook to the eighth rank.', '#',
                        'A new queen is useless if the next move is mate. Moving the h-pawn would have made room for the king.'),
                    blunder('e4 e5 Bc4 Nc6 Qh5', 'Nf6', 'g6',
                        'Finish the attack on f7.', 'Use the queen with support from the bishop.', '#',
                        'The knight attacked the queen but missed the threat. The bishop protects the queen on f7.')
                ]
            },
            {
                id: 'fork-alert', title: 'Fork warnings',
                concept: 'Before placing a heavy piece, look for a knight square that attacks both that piece and your king. Find the blunder, then play the fork.',
                exercises: [
                    blunder('1r2k3/8/8/1N6/8/8/8/6K1 b - - 0 1', 'Ra8', 'Rc8',
                        'Check the king and attack the rook.', 'The targets share a rank four files apart.', 'b5c7',
                        'The knight checks from c7. A rook on c8 could instead capture that knight.'),
                    blunder('6k1/8/8/8/1n6/8/8/1R2K3 w - - 0 1', 'Ra1', 'Rc1',
                        'Fork both targets as Black.', 'Look for a check on the second rank.', 'b4c2',
                        'The fork on c2 wins the rook on a1. Rc1 would have guarded the forking square.')
                ]
            }
        ]
    },
    {
        title: 'Material handicaps', icon: 'p',
        lessons: [
            {
                id: 'behind', title: 'Against a queen',
                concept: 'When you are behind, trading everything often favors the stronger side. Look for forcing checks that win material back or end the game immediately.',
                exercises: [
                    combination('q3k3/8/8/1N6/8/8/8/6K1 w - - 0 1',
                        'Knight against queen. Fork the king and queen.', 'Check from c7.', 'b5c7', 'Kd7',
                        'Save the draw.', 'Take the queen and leave just a knight against a bare king.', 'c7a8',
                        'Neither side can checkmate with these pieces. The fork rescued a draw.'),
                    exercise('6k1/5ppp/q7/8/8/8/8/3R2K1 w - - 0 1',
                        'You have only a rook against a queen and three pawns. Find mate.', 'Look for a back-rank check that the queen cannot block.', '#',
                        'The queen was too far from the action to defend. King safety decided the game.')
                ]
            },
            {
                id: 'stalemate-save', title: 'Trade down to a draw',
                concept: 'Counting material is only a starting point. Look for a trade that removes every piece capable of delivering checkmate.',
                exercises: [
                    exercise('7k/5K2/6Q1/8/8/8/8/6r1 b - - 0 1',
                        'Your rook is outmatched. Take the queen and invite the king to recapture.', 'Look along the g-file.', 'g1g6',
                        'The white king can take your rook, leaving just two kings. If it retreats, you keep the rook.'),
                    exercise('7k/8/8/8/3q4/2B5/8/K7 w - - 0 1',
                        'Bishop against queen. Force an immediate draw.', 'The queen is on the same diagonal as your bishop.', 'c3d4',
                        'After the capture, king and bishop cannot mate a bare king.')
                ]
            },
            {
                id: 'race', title: 'Race to promote',
                concept: 'Count moves to promotion for both sides. A promotion with check can gain a vital tempo because the opponent must respond.',
                exercises: [
                    combination('7k/1P6/8/8/8/8/6pp/K7 w - - 0 1',
                        'One pawn against two. Promote to a queen with check.', 'Use the b-pawn.', 'b7b8q', 'Kh7',
                        'Win the h-pawn with check.', 'Follow the diagonal from b8.', 'b8h2',
                        'Your check gave the queen time to stop the pawn race.'),
                    exercise('8/8/7k/8/8/8/p5PP/4K3 b - - 0 1',
                        'Black is a pawn down. Promote to a queen with check.', 'Your pawn is one step from a1.', 'a2a1q',
                        'The new queen checks along the first rank, so White cannot push a pawn immediately.')
                ]
            }
        ]
    }
);

course.push({
    title: 'Timed snippets', icon: 'n',
    lessons: [
        {
            id: 'sprint', title: 'Capture sprint', seconds: 15,
            concept: 'Scan the opponent’s queen, rooks and minor pieces. Find the free capture before the clock runs out.',
            exercises: [
                exercise('7k/8/1q6/8/2N5/8/8/6K1 w - - 0 1', 'Win the queen.', 'Look for a knight jump.', 'c4b6', 'The knight reached b6 without a defender nearby.'),
                exercise('7k/8/1b6/8/8/4R3/8/6K1 b - - 0 1', 'Win the rook.', 'Trace the bishop’s diagonal.', 'b6e3', 'The rook stood on the bishop’s diagonal.'),
                exercise('6k1/8/5n2/4P3/8/8/8/6K1 w - - 0 1', 'Win the knight.', 'Look for a pawn capture.', 'e5f6', 'A pawn can take a more valuable piece without support when no one can recapture.')
            ]
        },
        {
            id: 'mate-clock', title: 'One move to mate', seconds: 30,
            concept: 'Check the king’s escape squares first. Choose a check that closes every exit.',
            exercises: [
                exercise('2r3k1/8/8/8/8/8/5PPP/6K1 b - - 0 1', 'Mate in one.', 'Look along the first rank.', '#', 'White’s pawns trapped their own king.'),
                exercise('8/8/8/8/8/2K5/7Q/k7 w - - 0 1', 'Mate in one.', 'The king protects b2.', '#', 'The queen and king cover the corner together.'),
                exercise('e4 e5 Bc4 Nc6 Qf3 d6', 'Mate in one.', 'Count the attackers on f7.', '#', 'The bishop guards the queen on f7, so the king cannot take her.')
            ]
        },
        {
            id: 'calculation-clock', title: 'Mixed calculation', seconds: 60,
            concept: 'Calculate the full sequence. The clock covers both your moves and the reply. Check the final position before committing.',
            exercises: [
                combination('3k3r/8/8/6N1/8/8/8/6K1 w - - 0 1', 'Fork the king and rook.', 'Try a knight check on f7.', 'g5f7', 'Ke7', 'Win the rook.', 'Find the second target.', 'f7h8', 'The knight gained time by giving check.'),
                combination('1k5r/8/8/8/8/3K4/8/3Q4 b - - 0 1', 'Skewer the king and queen along the d-file.', 'Check with the rook from d8.', 'h8d8', 'Ke3', 'Take the queen.', 'Follow the open file.', 'd8d1', 'The king had to step out of the line of attack.'),
                combination('1r4k1/5ppp/8/8/8/8/4R3/4Q1K1 w - - 0 1', 'Force mate in two moves.', 'Draw the rook onto e8.', 'e2e8', 'Rxe8', 'Finish the attack.', 'Use the queen.', '#', 'The first check forced the exchange. The second ended the game.')
            ]
        }
    ]
});
