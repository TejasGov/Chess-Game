'use strict';

// Lesson text and coaching are local. The compact game positions are in positions.js.
const topics = {
    mateIn1: ['Seal every escape', 'Start at the enemy king. Mark the squares it could reach, then look for a check that leaves none open.'],
    promotion: ['The last rank', 'Count the moves to promotion for both sides. Look for a check or a capture that changes the order of the race.'],
    opening: ['Punish slow development', 'Check which king is still in the center. Open lines before the opponent can connect their rooks, and watch for exposed minor pieces.'],
    fork: ['Two targets, one move', 'Imagine a square from which one piece attacks two valuable targets. Can a check force your opponent to abandon one of them?'],
    pin: ['Exploit a pin', 'Follow each line through a defender to the piece behind it. Attack a pinned piece again or take something it can no longer safely defend.'],
    hangingPiece: ['Count the defenders', 'Look at the last move. Which piece did it stop protecting? Check for a stronger reply before taking anything.'],
    defensiveMove: ['Find the saving move', 'Pretend it is still your opponent’s turn. Identify their strongest threat, then look for a defense that creates a threat of your own.'],
    skewer: ['Line up two targets', 'Attack a valuable piece along a file, rank or diagonal. When it steps aside, follow the same line to the target behind it.'],
    discoveredAttack: ['Open the line', 'Look for your own piece blocking a long-range attack. Move it with a threat so your opponent has two problems to solve.'],
    capturingDefender: ['Trade away the guard', 'Identify what holds the position together. Remove the defender before taking the piece or square it guarded.'],
    backRankMate: ['Break the back rank', 'Pawns can fence in their own king. Count defenders on the back rank, then work out how to invade with a rook or queen.'],
    mateIn2: ['Build a mating net', 'Work backward from the final check. The first move may close a flight square or force the king onto a worse one.'],
    advancedPawn: ['Use a passed pawn', 'A pawn near promotion can tie down an entire rook. Count the moves needed to advance, then look for a way to distract the blocker.'],
    pawnEndgame: ['King activity and races', 'Count a route for each king. If a pawn runs, can the other king enter its square in time? Recount after every capture.'],
    trappedPiece: ['Close the exits', 'Find the least mobile enemy piece. Control its last safe square before you attack it.'],
    xRayAttack: ['Look through a piece', 'Trace the path of a bishop, rook or queen past the first blocker. Imagine the exchanges that would open that line.'],
    deflection: ['Overload a defender', 'Find a piece doing two jobs. A forcing move can pull it away from one duty long enough to exploit the other.'],
    clearance: ['Clear a critical square', 'Which of your own pieces is in the way? Move it with tempo to make room for a stronger piece.'],
    intermezzo: ['The in-between move', 'Before recapturing, look for a check or a stronger threat. The opponent may have to respond before the exchange resumes.'],
    interference: ['Cut communication', 'Follow a line between an enemy defender and its target. Can you put a piece between them with a threat?'],
    attackingF2F7: ['Pressure on f2 and f7', 'These squares start out guarded only by a king. Count attackers and defenders now, then see which checks open lines around the king.'],
    exposedKing: ['Chase an exposed king', 'Bring a second attacker into the chase. Compare the king’s escape squares after each candidate check.'],
    kingsideAttack: ['Break the pawn shield', 'Inspect the pawns near the castled king. A capture, check or quiet threat can open a file for the heavy pieces.'],
    sacrifice: ['Calculate a sacrifice', 'Imagine the opponent accepts your offer. Calculate the forcing continuation until you can see a concrete return.'],
    zugzwang: ['Pass the move', 'Sometimes every legal move weakens a position. Preserve your own waiting moves while taking away your opponent’s.'],
    bishopEndgame: ['Bishops and color complexes', 'Check which promotion squares the bishop controls. Use your king to cover the opposite color and keep both wings in view.'],
    knightEndgame: ['Knights against pawns', 'Calculate the knight’s route one jump at a time. A fork can interrupt a pawn race even when the knight seems far away.'],
    rookEndgame: ['Activate the rook', 'Compare checking from the side with getting behind a passed pawn. One active rook can cut off the king and support a runner.'],
    queenEndgame: ['Find shelter from checks', 'Look for a safe square for your king. Before committing, check for perpetual check and chances to trade into a winning pawn ending.'],
    quietMove: ['Win without a check', 'What would you play if your opponent passed? Improve one piece or restrict the king to create a threat that cannot be met.'],
    attraction: ['Draw the king out', 'Choose the square where you want an enemy piece to stand. Look for an offer that draws it there, then exploit its new position.'],
    mateIn3: ['Calculate mate in three', 'Map the escape routes before your first check. For each candidate, calculate the toughest defense and both of your follow-up moves.'],
    master: ['Find the turning point', 'Compare at least two candidates from a master game. Consider checks and captures, then look for the quiet move they might hide.'],
    masterVsMaster: ['Master game decisions', 'Both players are masters. Predict the strongest reply before committing. Reassess the balance after every exchange.']
};

const ladderStages = [
    // Title, piece, original lesson group, practical objective
    ['Meet the pieces', 'p', 0, 'Read the coordinates and move all six pieces.'],
    ['King safety', 'k', 1, 'Escape check, count defenders and deliver mate.'],
    ['Special moves', 'r', 2, 'Castle, capture en passant and choose a promotion.'],
    ['Opening tactics', 'n', 3, 'Develop with purpose and exploit forks and pins.'],
    ['Prevent blunders', 'q', 6, 'Read the opponent’s threat before you commit.'],
    ['Forcing combinations', 'b', 5, 'Win material with a sequence of threats.'],
    ['Mating nets', 'q', 4, 'Restrict a king and calculate mate in two.'],
    ['Material and pawns', 'p', 7, 'Save a draw or win a race when material is uneven.'],
    ['Piece coordination', 'r', -1, 'Trap pieces and exploit overloaded defenders.'],
    ['Move order', 'n', -1, 'Use clearance, interference and surprise replies.'],
    ['Attack the king', 'q', -1, 'Open lines, sacrifice and bring in reinforcements.'],
    ['Minor-piece endings', 'b', -1, 'Coordinate your king, pawns and last minor piece.'],
    ['Heavy-piece endings', 'r', -1, 'Balance active play against the danger of perpetual check.'],
    ['Deep calculation', 'k', -1, 'Visualize a sequence before touching a piece.'],
    ['Tournament practice', 'q', 8, 'Combine timed drills and decisions from master games.']
];

function buildChallenge([id, position, line, rating, theme, mating], checkpoint) {
    const [setupMove, ...moves] = line.split(' ');
    const total = moves.length / 2 + .5;
    let task;
    for (let i = moves.length - 1; i >= 0; i -= 2) {
        const lan = moves[i];
        const remaining = total - i / 2;
        const goal = mating ? (remaining === 1 ? 'Deliver checkmate.' : 'Find mate in ' + remaining + '.')
            : i ? 'Continue the line. Find the strongest move.' : 'Find the strongest move in this position.';
        const follow = task;
        task = {
            answer: !follow && mating ? '#' : lan,
            goal,
            hint: 'Look at the piece on ' + lan.slice(0, 2) + '. ' + (mating ? 'Count the king’s escape squares.' : 'Check what it can attack or defend.'),
            reply: follow ? coordinateMove(moves[i + 1]) : undefined,
            follow,
            explanation: topics[theme][0] + '. ' + topics[theme][1],
            number: i / 2 + 1
        };
    }
    return { ...task, position, setupMove, puzzle: id, rating, theme, total, checkpoint };
}

const firstCheckpoint = [
    exercise('7k/8/8/1r6/8/8/4B3/6K1 w - - 0 1', 'Take the rook.', 'Find the bishop’s diagonal.', 'e2b5', 'The bishop covers the entire diagonal from e2 to b5.'),
    exercise('6k1/8/4n3/8/3R4/8/8/6K1 b - - 0 1', 'Take the rook.', 'Count a knight jump from e6.', 'e6d4', 'The knight jumps two ranks and one file.'),
    exercise('7k/8/8/4q3/3P4/8/8/6K1 w - - 0 1', 'Win the queen.', 'Pawns capture diagonally.', 'd4e5', 'The pawn captures one square forward and diagonally.')
];

function makeLadder(original) {
    return ladderStages.map(([title, icon, source, objective], index) => {
        const stage = index + 1;
        const lessons = source >= 0 ? [...original[source].lessons] : [];
        for (const [key, rows] of Object.entries(ladderPositions)) {
            const [number, theme] = key.split('-');
            if (Number(number) !== stage || theme === 'test') continue;
            const [name, concept] = topics[theme];
            lessons.push({ id: 'games-' + key, title: name, concept, exercises: rows.map(row => buildChallenge(row, false)) });
        }
        for (const classic of classicGames.filter(item => item.stage === stage)) {
            lessons.push({ id: 'classic-' + classic.id, title: 'Famous game · ' + classic.theme, classic,
                exercises: classic.lines.map((_, branch) => ({ branch })) });
        }
        const test = index ? ladderPositions[stage + '-test'].map(row => buildChallenge(row, true)) : firstCheckpoint;
        lessons.push({ id: 'test-' + stage, title: 'Stage checkpoint', checkpoint: true,
            concept: 'Three new positions. Try each without help. Any miss or hint goes into your practice queue.',
            exercises: test });
        return { stage, title, icon, objective, lessons };
    });
}

const ladder = makeLadder(course);

function explainLine(position, exercise) {
    // The setup move is part of the puzzle, but predates the player's decision.
    const moves = position.history({ verbose: true }).slice(1);
    const last = moves.at(-1);
    const theme = topics[exercise.theme][0];
    const values = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    const gain = moves.reduce((net, move) => {
        const delta = (values[move.captured] || 0) + (move.promotion ? values[move.promotion] - 1 : 0);
        return net + (move.color === last.color ? delta : -delta);
    }, 0);
    const start = moves[0].san;
    if (position.isCheckmate()) {
        return (exercise.checkpoint ? theme + '. ' : '') + (moves.length > 1 ? start + ' starts the mating sequence. ' : '') +
            last.san + ' leaves no legal reply.';
    }
    if (gain > 0) {
        return theme + '. Starting with ' + start + ', you finish this line up ' + gain +
            (gain === 1 ? ' point' : ' points') + ' in material compared with the starting position.';
    }
    if (exercise.checkpoint) return exercise.explanation;
    if (last.captured) return last.san + ' captures on ' + last.to + '.';
    return 'The key move was ' + start + '. Replay the position and predict each reply before moving.';
}
