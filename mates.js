'use strict';

// Constructed practice positions; the move sequence begins with the learner.
const namedMates = [
  { id: 'back-rank', title: 'Back-rank mate', concept: 'A rook or queen invades the back rank while the king is hemmed in by its own pieces.', lines: [
    { title: 'A closed kingside', position: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', moves: 'Ra8#', tips: ['The pawns seal the king in. Which rank can your rook reach?'], takeaway: 'An open back rank can be fatal when the king has no flight square.' },
    { title: 'A pawn blocks the escape', position: '7k/8/8/7r/8/3p4/PP6/1K6 b - - 0 1', moves: 'Rh1#', tips: ['Use the open first rank. The pawn on d3 covers c2.'], takeaway: 'A supporting piece can close the one flight square the pawns leave open.' }
  ] },
  { id: 'smothered', title: 'Smothered mate', concept: 'A knight checks a king trapped by its own surrounding pieces.', lines: [
    { title: 'Trapped behind a rook', position: '6rk/6pp/8/4N3/8/8/8/4K3 w - - 0 1', moves: 'Nf7#', tips: ['A knight can give check even when the king is surrounded.'], takeaway: 'The defender’s own rook and pawns deprive the king of every escape.' },
    { title: 'Trapped on the queenside', position: '7k/8/8/8/1n6/8/PP6/KR6 b - - 0 1', moves: 'Nc2#', tips: ['Find the knight jump that attacks a1.'], takeaway: 'A knight does not need an open line to reach a boxed-in king.' }
  ] },
  { id: 'arabian', title: 'Arabian mate', concept: 'A rook mates a king in the corner while a knight protects the rook and covers the adjacent escape square.', lines: [
    { title: 'Rook and knight on the kingside', position: '7k/R7/5N2/8/8/8/8/4K3 w - - 0 1', moves: 'Rh7#', tips: ['Put the rook beside the king, protected by the knight.'], takeaway: 'The knight both guards h7 and takes away g8.' },
    { title: 'Black attacks the opposite corner', position: '4k3/8/8/8/8/2n5/4r3/K7 b - - 0 1', moves: 'Ra2#', tips: ['Bring the rook next to the corner king, where your knight can defend it.'], takeaway: 'The rook and knight can deliver the same net in any corner.' }
  ] },
  { id: 'opera', title: 'Opera mate', concept: 'A rook checks along the back rank, protected by a bishop, while the king’s own pieces restrict its escape.', lines: [
    { title: 'A diagonal into Black’s camp', position: '4k3/4pp2/1B1R4/8/8/8/8/7K w - - 0 1', moves: 'Rd8#', tips: ['The bishop on b6 protects a square on the back rank.'], takeaway: 'A protected rook can land right next to the enemy king.' },
    { title: 'The exposed white king', position: '7k/8/8/8/3r4/1b6/4PP2/4K3 b - - 0 1', moves: 'Rd1#', tips: ['The bishop on b3 guards the rook’s landing square.'], takeaway: 'The bishop’s diagonal protection makes the back-rank invasion decisive.' }
  ] },
  { id: 'boden', title: 'Boden’s mate', concept: 'Two bishops cross their diagonals around a king, often with the defender’s own pieces blocking the remaining exits.', lines: [
    { title: 'Crossing diagonals against c8', position: '1bkr4/3p4/8/1B6/5B2/8/8/7K w - - 0 1', moves: 'Ba6#', tips: ['Aim a bishop along the a6–c8 diagonal while the other covers c7.'], takeaway: 'The bishops cover the king from two directions while its army blocks the back rank.' },
    { title: 'Crossing diagonals against f1', position: 'k7/8/8/2b2b2/8/8/4P3/4RKB1 b - - 0 1', moves: 'Bh3#', tips: ['Move the bishop on f5 to check along the diagonal toward f1.'], takeaway: 'The bishop on c5 covers f2. White’s own pieces block e1, e2 and g1.' }
  ] },
  { id: 'ladder', title: 'Ladder mate', concept: 'Two rooks work on neighboring ranks or files. One checks while the other cuts off the king’s escape.', lines: [
    { title: 'Rooks climb the board', position: '7k/1R6/R7/8/8/8/8/4K3 w - - 0 1', moves: 'Ra8#', tips: ['Put one rook on the king’s rank while the other controls the rank below.'], takeaway: 'A rook on the seventh rank fences the king in as its partner gives check.' },
    { title: 'Black rooks finish on the first rank', position: '4k3/8/8/8/8/4r3/6r1/K7 b - - 0 1', moves: 'Re1#', tips: ['The rook on g2 already controls the king’s escape rank.'], takeaway: 'The two rooks divide the work between checking and cutting off.' }
  ] },
  { id: 'scholars', title: 'Scholar’s mate', concept: 'Queen and bishop cooperate against the vulnerable f-pawn near the start of the game.', lines: [
    { title: 'Build the battery', position: 'e4 e5 Qh5 Nc6', moves: 'Bc4 Nf6 Qxf7#', tips: ['Develop the bishop onto the diagonal aimed at f7.', 'The queen can capture the pawn because the bishop protects her.'], takeaway: 'Queen and bishop can combine quickly on f7 when Black ignores the threat.' },
    { title: 'Black switches to the f-file', position: 'e4 e5 Nc3 Bc5 Bc4 Qh4 g3', moves: 'Qf6 a3 Qxf2#', tips: ['Move the queen onto the f-file to keep attacking f2.', 'Capture the f-pawn with the bishop protecting your queen.'], takeaway: 'The queen attacks down the f-file while the bishop on c5 guards f2.' }
  ] },
  { id: 'fools', title: 'Fool’s mate', concept: 'A queen checks on the exposed diagonal to a king after the f- and g-pawns have moved.', lines: [
    { title: 'Black opens the diagonal', position: 'f3', moves: 'e5 g4 Qh4#', tips: ['Free the queen’s diagonal by advancing the e-pawn.', 'The weakened diagonal now leads directly to h4.'], takeaway: 'Moving both pawns in front of the king can expose a very fast mate.' },
    { title: 'White punishes a weakened kingside', position: 'e4 f6', moves: 'd4 g5 Qh5#', tips: ['Develop the center while keeping the queen’s diagonal open.', 'Follow the open diagonal to h5.'], takeaway: 'The same diagonal weakness can appear in either color’s camp.' }
  ] }
];
