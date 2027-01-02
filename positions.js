'use strict';

// Selected from the Lichess open puzzle database (CC0), https://database.lichess.org/#puzzles
// [puzzle ID, FEN before the opponent move, UCI line including that move, puzzle rating, theme, mating line]
const ladderPositions = {
    '2-mateIn1': [
        ["0EZ9q", "r1b2k1r/pppq1ppp/1bn2n2/1B2N3/3P4/1Q6/PP3PPP/RNB1R1K1 b - - 6 11", "d7d4 b3f7", 519, "mateIn1", true],
        ["0cbQr", "r1b1k1nr/pppp1ppp/3b4/4q3/8/3BP3/PPP2PPP/RNBQK2R w KQkq - 2 7", "e1g1 e5h2", 562, "mateIn1", true],
        ["02LWp", "rr6/Q4Rp1/k3p2q/2Bp4/P6p/7P/2P3P1/6K1 b - - 0 27", "a8a7 f7a7", 622, "mateIn1", true],
        ["0nuCM", "2kr1b1r/pp2p1pp/1nb1Rp2/3q4/P1p5/N1P4P/1PBP1PP1/R1B1Q1K1 w - - 2 17", "a4a5 d5g2", 672, "mateIn1", true],
        ["0RuZh", "1r4rk/2R3p1/p4R1Q/4q3/7P/1P6/P5P1/7K b - - 0 38", "g7h6 f6h6", 730, "mateIn1", true],
        ["0dDHX", "7k/1p4pp/p7/8/2Q2b2/7P/PPP1Nq2/4K3 w - - 10 34", "e1d1 f2f1", 785, "mateIn1", true]
    ],
    '2-test': [
        ["0HdHI", "2n3kr/1bq2rp1/p2NQ3/1p3p2/8/3B1PP1/PPP5/3R1RK1 w - - 2 29", "d6f7 c7g3", 659, "mateIn1", true],
        ["0iZ7L", "r3k1nQ/ppp2p1p/3p4/2bNp3/2BnP3/8/PPPPbqPP/R1BK3R w q - 0 10", "c4e2 f2e2", 709, "mateIn1", true],
        ["0sHLm", "6k1/1p3p1p/6p1/1q1P4/2nQ4/5P2/r5PP/4R1K1 b - - 0 29", "b5b2 e1e8", 758, "mateIn1", true]
    ],
    '3-promotion': [
        ["0JlxL", "8/p4p1p/2P2r2/3K2k1/5R2/2P5/7P/8 b - - 0 47", "g5f4 c6c7 f6g6 c7c8q", 666, "promotion", false],
        ["0lmvW", "3Q1nk1/pp1b2p1/7p/8/2P1N3/1P1p2P1/P4P1P/6K1 w - - 0 34", "e4d6 d3d2 g1g2 d2d1q", 777, "promotion", false],
        ["0XgE1", "1Q3qk1/3P1ppp/1p6/2p5/8/8/5PPP/4R1K1 b - - 0 33", "f8b8 e1e8 b8e8 d7e8q", 785, "promotion", true],
        ["0tUZz", "2r5/2P5/2R5/2K5/1P5p/6pk/8/8 w - - 0 56", "b4b5 g3g2 c5b6 g2g1q", 810, "promotion", false],
        ["02wKw", "6R1/ppp3P1/3k4/2qp4/8/1P6/PK6/8 b - - 0 44", "d6e6 g8e8 e6d7 g7g8q", 889, "promotion", false],
        ["0TEcg", "8/4k3/R6P/P5P1/3p4/3Kp3/3r4/8 w - - 4 50", "d3e4 e3e2 e4d5 e2e1q", 935, "promotion", false]
    ],
    '3-test': [
        ["0U5p6", "3r3k/p2P2p1/3r3p/2p2B1q/2P3P1/8/P3R2P/5RK1 b - - 0 43", "h5g5 e2e8 d8e8 d7e8q", 818, "promotion", true],
        ["0x4sA", "r3k2B/5p2/2p4p/3p3P/2B1nqp1/b4P2/PpP1Q1P1/1K1R4 w q - 1 25", "f3e4 f4c1 d1c1 b2c1q", 878, "promotion", true],
        ["0A2V0", "6k1/5ppp/r4n2/2b5/5P2/2P1p1P1/PP2Q2P/6K1 w - - 0 33", "e2a6 e3e2 g1g2 e2e1q", 916, "promotion", false]
    ],
    '4-opening': [
        ["0gcpH", "rnb1k2r/pp3ppp/1qpp1n2/2b1p1B1/4P3/2PP1N2/PP1N1PPP/R2QKB1R w KQkq - 1 7", "g5f6 c5f2 e1e2 b6e3", 765, "opening", true],
        ["0AvSR", "rqb1r1k1/1p2Np1p/p5pB/4b2n/7P/4Q3/PPP3P1/2KR1B1R b - - 0 18", "e8e7 d1d8 e7e8 d8e8", 827, "opening", true],
        ["0yldQ", "r1b1k2r/pp1nppbp/6pB/2p5/4N3/5N2/qPPQ1PPP/2KR1B1R w kq - 0 11", "e4c3 a2a1 c3b1 a1b2", 866, "opening", true],
        ["0wpYV", "rn1q2nr/ppp1k1p1/3bb3/6QB/2P4p/4P2P/PP3PP1/RNB2RK1 b - - 5 13", "g8f6 g5g7 e6f7 g7f7", 925, "opening", true],
        ["0OwmM", "r1bqkb1r/1p1n1ppp/p3p3/4N3/3p1P2/2N5/PPP3PP/R1BQ1RK1 w kq - 0 11", "d1d4 f8c5 d4c5 d7c5", 979, "opening", false],
        ["0mGbP", "2k2bnr/ppp3pp/2P5/4pp1q/6b1/2P2N2/PP2BPPP/RNBR2K1 b - - 0 10", "b7c6 e2a6 c8b8 d1d8", 1028, "opening", true]
    ],
    '4-fork': [
        ["0TwIx", "2r3k1/6pp/p3R3/8/2pB1P2/6P1/P2n3P/6K1 w - - 1 30", "e6e7 d2f3 g1f1 f3d4", 756, "fork", false],
        ["0oZIY", "2b2rk1/rp3pp1/p1ppn1q1/5N1p/PP2P3/3P1Q2/2P3PN/R6K b - - 3 23", "a7a8 f5e7 g8h7 e7g6", 815, "fork", false],
        ["0VKAE", "7r/1bb2pk1/2p2qpp/2P1p3/3pPn2/1B1P3P/3B1PPN/2Q2RK1 w - - 8 30", "h2g4 f4e2 g1h1 e2c1", 867, "fork", false],
        ["0eRUQ", "8/8/2Pkp3/K3Np2/3PpPp1/4P1Pp/7P/1r6 b - - 4 60", "b1b2 e5c4 d6c7 c4b2", 919, "fork", false],
        ["0XV15", "8/p3bk1p/3p4/3P1p2/N3Rpq1/2R5/PP1B1PPP/6K1 w - - 0 29", "e4f4 g4d1 d2e1 d1e1", 980, "fork", true],
        ["0WOU4", "6k1/p4p2/2N2q2/5Q1p/1PP2np1/P7/3R1P1P/6K1 b - - 0 37", "f6f5 c6e7 g8g7 e7f5", 1037, "fork", false]
    ],
    '4-pin': [
        ["0xLcM", "8/8/8/p1p5/b4RK1/PkP5/8/8 w - - 5 48", "f4f5 a4d7 g4f4 d7f5", 758, "pin", false],
        ["07046", "r5k1/1p3p1p/3Pp1p1/3p4/3b4/6P1/R4PKP/R7 b - - 0 32", "a8d8 a2a8 d4a1 a8d8", 816, "pin", false],
        ["0KkDC", "2q2r1k/pp3p1p/5Pp1/2n1P3/5Q2/8/PPP4P/2K2R1R w - - 0 24", "h2h4 c5d3 c1b1 d3f4", 869, "pin", false],
        ["0xRjt", "1r3rk1/p5pp/8/7q/4R3/3B2PP/P1PQ1PK1/b7 b - - 1 23", "h5d5 d3c4 d5c4 e4c4", 931, "pin", false],
        ["0HC4g", "6R1/1P3p2/N4k2/4n1p1/7p/5P1P/3r2PK/8 w - - 4 43", "b7b8q e5f3 h2h1 d2d1", 983, "pin", true],
        ["0gaaz", "r1bqr1k1/1p4pp/p4n2/3P4/8/1P1BPN2/1Q3PPP/5RK1 b - - 0 20", "d8d5 d3c4 c8e6 c4d5", 1033, "pin", false]
    ],
    '4-test': [
        ["0yYSm", "r1b1kbnr/pp1pqppp/2p5/4P1B1/2Bp4/3P1Q2/PPP2PPP/RN2K2R b KQkq - 4 9", "e7g5 f3f7 e8d8 f7f8", 910, "opening", false],
        ["07EIF", "rnb1qrnk/ppp2pbp/3pp1p1/1N4B1/2PP4/4PN2/PPQ1BPPP/R4RK1 b - - 8 10", "a7a6 b5c7 e8c6 c7a8", 960, "fork", false],
        ["039vE", "rn2k3/pp3p2/2pp4/4p1r1/2P1P1b1/2NP2Pq/PP1Q1P1N/R4R1K w q - 0 20", "d2g5 g4f3 h1g1 h3g2", 1007, "pin", true]
    ],
    '5-hangingPiece': [
        ["08dpJ", "5k2/4n1p1/p1p2pP1/N1Pp3P/1P1K4/8/1P6/8 w - - 4 54", "a5c6 e7c6 d4d5 c6b4", 840, "hangingPiece", false],
        ["09vi3", "1k3r2/1p2Q3/p1q4b/3p4/3P1P2/2P1N3/1P1K4/8 b - - 2 37", "h6f4 e7f8 b8a7 f8f4", 889, "hangingPiece", false],
        ["0SJP3", "r3r3/4Rpkp/p3pq2/1pp5/2P5/P3PQ2/5PPP/R5K1 w - - 0 22", "e7e8 f6a1 f3d1 a1d1", 957, "hangingPiece", true],
        ["0u3BY", "2r3k1/5ppp/1p2r3/pPb4P/P3Pq2/2R2P2/2KN3P/5QR1 b - - 1 34", "c5g1 c3c8 e6e8 c8e8", 989, "hangingPiece", true],
        ["04CtU", "rn2k2r/pp1q1ppp/3bbn2/2pp2N1/8/6P1/PPPP1PBP/RNBQR1K1 w kq - 8 9", "g2d5 f6d5 g5e6 f7e6", 1062, "hangingPiece", false],
        ["0GIjw", "3r2k1/1p3pp1/1Q2p2p/p4q2/8/P2r2RP/5PP1/2R3K1 b - - 12 36", "d3g3 b6d8 g8h7 f2g3", 1114, "hangingPiece", false]
    ],
    '5-defensiveMove': [
        ["0oMM6", "8/8/3k2p1/3P1p2/1p3P1P/1P6/6K1/8 w - - 0 48", "g2g3 d6d5 g3f3 d5d4", 845, "defensiveMove", false],
        ["0zut3", "8/5k2/5p2/5P2/7K/8/8/8 b - - 2 74", "f7e7 h4h5 e7f7 h5h6", 913, "defensiveMove", false],
        ["0QywW", "8/8/8/b5p1/6Pp/2k1NP1P/3pK3/8 w - - 4 57", "e3d1 c3c2 d1e3 c2c1", 969, "defensiveMove", false],
        ["0ahcl", "8/4n3/1p2p1k1/p1p1P1Bp/2PpK2P/PP1P4/8/8 b - - 2 46", "g6f7 g5e7 f7e7 e4f4", 1009, "defensiveMove", false],
        ["0v9Vt", "6k1/2q2pp1/3r3p/2P5/3Q4/6PP/7K/8 w - - 0 55", "d4d6 c7d6 c5d6 g8f8", 1072, "defensiveMove", false],
        ["09cHt", "8/2p2k2/1p1p4/1P1P4/3BB3/p2P1K2/r7/8 b - - 1 54", "a2b2 d4b2 a3b2 d3d4", 1126, "defensiveMove", false]
    ],
    '5-test': [
        ["0QTfA", "r1bqk2r/1p3ppp/1np5/4N3/p1BPP3/P7/3Q1PPP/R3K2R w KQkq - 1 16", "e5f7 b6c4 f7d8 c4d2", 986, "hangingPiece", false],
        ["0r2vA", "1R6/8/8/8/P3p3/1Pk5/1r6/3K4 b - - 11 59", "b2b3 b8b3 c3b3 a4a5", 1043, "defensiveMove", false],
        ["0Hxu5", "r1bkr3/1p1p2pp/p7/5p2/2Q2b2/7P/PPPn2P1/1K1RR3 w - - 3 30", "d1d2 e8e1 d2d1 e1d1", 1087, "hangingPiece", true]
    ],
    '6-skewer': [
        ["0Rx6L", "4R3/3R4/p1k5/8/1p4p1/1P4b1/4K3/r7 w - - 4 48", "d7d4 a1e1 e2d3 e1e8", 921, "skewer", false],
        ["0bMEv", "R7/8/8/8/3k4/4p3/6r1/4K3 b - - 1 66", "g2g4 a8a4 d4c3 a4g4", 981, "skewer", false],
        ["0AXKk", "8/1p3pk1/1p2b1p1/4P2p/1P2NP1P/7r/4B3/2R2K2 w - - 1 38", "e4g5 h3h1 f1f2 h1c1 g5e6 f7e6", 1029, "skewer", false],
        ["0Nk0B", "5R2/3P4/4K3/6k1/8/6p1/8/3r4 b - - 0 61", "g3g2 f8g8 g5f4 g8g2", 1083, "skewer", false],
        ["0IE5U", "8/2RPk3/6p1/5p1p/1p1K3P/1P4r1/6P1/8 w - - 1 42", "d4c4 g3c3 c4b4 c3c7 d7d8q e7d8", 1142, "skewer", false],
        ["0WSgB", "1n3b1r/1bN4p/pB1p1k2/4p1p1/3N4/2P3P1/P1P2P1P/2KR4 b - - 2 23", "e5d4 b6d4 f6f7 d4h8", 1197, "skewer", false]
    ],
    '6-discoveredAttack': [
        ["0EAGu", "r4rk1/1ppnq1p1/p7/3pp2P/P4PP1/2P3Q1/1P1N1P2/R3K2R w KQ - 0 22", "h5h6 e5f4 e1d1 f4g3", 919, "discoveredAttack", false],
        ["0ht4G", "3rr1k1/1p1R1ppp/p1p3q1/2Q5/2P1N3/1P3P2/P5PP/4R1K1 b - - 0 22", "d8d7 e4f6 g7f6 e1e8 g8g7 c5f8", 979, "discoveredAttack", true],
        ["0wgHt", "r2q1rk1/pp1n1pp1/1b5p/8/2BpR1b1/2P3B1/PPQN2PP/5RK1 w - - 0 17", "e4g4 d4d3 g1h1 d3c2", 1028, "discoveredAttack", false],
        ["0FDfH", "2r2rk1/pp3pp1/4p2N/3qP1P1/7P/1P3R2/P1p3Q1/7K b - - 1 31", "g7h6 g5h6 g8h7 g2g7", 1089, "discoveredAttack", true],
        ["0VqUS", "r1bqr1k1/p4pbp/1p4p1/2BPn3/2P1P1n1/2NB1N2/PP4PP/R2Q1RK1 w - - 0 14", "c5d4 e5f3 d1f3 g7d4", 1141, "discoveredAttack", false],
        ["0dTAu", "r1b2rk1/ppb2ppp/2p5/3pP3/1P1q1Pn1/P1NBB3/2P3PP/R2Q1R1K b - - 2 15", "g4e3 d3h7 g8h7 d1d4", 1198, "discoveredAttack", false]
    ],
    '6-capturingDefender': [
        ["0cqb0", "6k1/6bp/4p1p1/p2pP3/q2r2P1/P3Q2P/1P1R3K/8 w - - 0 36", "e3d4 a4d4 d2d4 g7e5 h2g2 e5d4", 944, "capturingDefender", false],
        ["0Gj4x", "6k1/pp2qppp/4p3/4P3/b2PpN2/6P1/nP1Q1P1P/2rB1RK1 b - - 5 20", "e7b4 d2b4 a2b4 d1a4", 988, "capturingDefender", false],
        ["0zFZ5", "8/3kq3/p2pNnnp/1p1b4/P7/1BQ2N2/2P3PP/6K1 w - - 0 34", "b3d5 f6d5 c3d4 e7e6", 1007, "capturingDefender", false],
        ["0yHWG", "r3k2r/pp1b1ppp/2n1p3/1B1pP3/Qb1q4/1N6/PP3PPP/R1B2RK1 b kq - 5 13", "d4e5 b5c6 b7c6 a4b4", 1077, "capturingDefender", false],
        ["0Pmj8", "rnb1k1r1/pp2np1p/2pp1q1b/5N2/2B1PBQ1/2NP4/PPP3PP/R4K1R w q - 1 12", "g4h4 f6h4 f5h4 h6f4", 1143, "capturingDefender", false],
        ["0Zm3M", "6k1/3q4/p6p/1p1p2p1/1PpP1p2/P1Pn1Q1P/5PPK/RB2r3 b - - 2 31", "d7f5 b1d3 c4d3 a1e1", 1200, "capturingDefender", false]
    ],
    '6-test': [
        ["0Skva", "8/R5pp/2pBk3/1rP5/3b4/3p1P2/7P/4K3 b - - 3 36", "d4e3 a7e7 e6f5 e7e3", 1069, "skewer", false],
        ["02ejp", "8/8/1kN3R1/6Bp/b3pp1P/2K2P2/6r1/8 b - - 0 37", "a4c6 g5d8 b6b7 g6g2", 1121, "discoveredAttack", false],
        ["0iLMS", "r4rk1/ppp1nppp/1bnp2q1/6B1/3P2b1/2P2NP1/PP1NPPBP/R2Q1RK1 w - - 7 11", "d2c4 g4f3 g2f3 g6g5", 1175, "capturingDefender", false]
    ],
    '7-backRankMate': [
        ["0pPMf", "5rk1/ppp3pp/3p4/3Pp3/2PnNP2/8/PP4PP/5RK1 w - - 1 22", "f4e5 d4e2 g1h1 f8f1", 966, "backRankMate", true],
        ["02QKd", "2r3k1/1p1p1ppp/1P2p3/8/6n1/7q/1PPPPP1P/R1BQ1nK1 b - - 0 18", "c8c5 a1a8 c5c8 a8c8", 1022, "backRankMate", true],
        ["0m8gu", "1r5k/3R3p/p5p1/8/2BPp3/r1n5/5PPP/R5K1 w - - 0 28", "a1a3 b8b1 c4f1 c3e2 g1h1 b1f1", 1070, "backRankMate", true],
        ["0uOen", "r1b1r1k1/pppp1ppp/8/8/2Q5/2P1q3/P1P3PP/R4R1K b - - 1 15", "d7d6 c4f7 g8h8 f7f8 e8f8 f1f8", 1115, "backRankMate", true],
        ["0WRIs", "4r1k1/1Qp2ppp/8/8/8/P7/2q2PPP/1R2K2R w - - 3 23", "e1f1 c2e2 f1g1 e2e1 b1e1 e8e1", 1180, "backRankMate", true],
        ["0zGDV", "2k4r/ppp1Qp1p/6b1/4P3/8/2P2N1P/P4qP1/K2R4 b - - 1 22", "f2c2 e7d7 c8b8 d7d8 h8d8 d1d8", 1246, "backRankMate", true]
    ],
    '7-mateIn2': [
        ["0T05x", "Q1R5/5ppk/p3p2p/1p5r/7B/7K/4q2P/8 b - - 13 47", "f7f5 c8h8 h7g6 a8e8", 961, "mateIn2", true],
        ["062su", "8/8/4k3/2p3R1/3bBp2/4rP1P/2P1K1P1/8 w - - 3 39", "e2d2 d4c3 d2c1 e3e1", 1023, "mateIn2", true],
        ["0SLq4", "2rr3k/p3q1pp/b4p2/3Bp3/4Q2N/2p3P1/P3P2P/3R2K1 b - - 1 28", "c3c2 h4g6 h7g6 e4h4", 1070, "mateIn2", true],
        ["0pbLj", "r5k1/p2p1ppp/bq2r3/4p2n/2p1P3/P1B2P2/1PP3PP/1R1QRB1K w - - 4 18", "d1d5 h5g3 h2g3 e6h6", 1125, "mateIn2", true],
        ["06skk", "4k3/r1p5/5Kpp/2N2b2/2BR4/1Pr4P/8/8 b - - 2 32", "c3f3 c4f7 e8f8 d4d8", 1183, "mateIn2", true],
        ["0bcXo", "4r3/6pp/5pk1/8/6b1/B7/1PPR1P1P/4K3 w - - 13 43", "e1f1 g4h3 f1g1 e8e1", 1232, "mateIn2", true]
    ],
    '7-test': [
        ["0XcmN", "r5k1/p3Q1pp/1p2p2r/8/1P1P4/4B3/5RK1/1RN1q3 b - - 0 33", "e1e3 e7f7 g8h8 f7f8 a8f8 f2f8", 1110, "backRankMate", true],
        ["02wWR", "rn2r3/pbppk1pp/1p6/2b1N3/3p1B2/5N2/PPP2PPP/4RRK1 b - - 13 17", "e7d8 e5f7 d8c8 e1e8", 1160, "mateIn2", true],
        ["05HoS", "r3k1nr/pp2npp1/2p4p/4q2P/6b1/2N1B3/PPPQB1P1/3R2KR b kq - 1 15", "g4e2 d2d7 e8f8 d7d8 a8d8 d1d8", 1208, "backRankMate", true]
    ],
    '8-advancedPawn': [
        ["0ZxtS", "3r3k/pp3Ppp/8/4QP2/4K3/P7/5P1q/8 b - - 1 31", "h2f2 e5e8 d8e8 f7e8q", 1048, "advancedPawn", true],
        ["0SHW0", "6rk/2Q5/7b/8/3P4/5p2/PP4bP/6RK w - - 1 29", "g1g2 f3g2 h1g1 h6e3", 1105, "advancedPawn", true],
        ["0lZ57", "4b1rk/4b2n/p2p1pPp/4pP1N/2PpP2P/3P2Q1/1q4BK/3R4 b - - 0 31", "b2e2 g6g7 g8g7 g3g7", 1162, "advancedPawn", true],
        ["0C7xb", "6k1/5ppp/N3p3/P3P3/8/3pB2P/2r2PP1/6K1 w - - 2 35", "a6b4 d3d2 e3d2 c2d2", 1220, "advancedPawn", false],
        ["018Iz", "8/3P4/8/1kP2pbP/8/5K2/8/8 b - - 0 51", "b5c5 h5h6 c5c6 h6h7 c6d7 h7h8q", 1265, "advancedPawn", false],
        ["08mJ2", "1r4k1/5pp1/4p3/3p2pP/3P4/r1p5/P3RP2/K2B3R w - - 0 30", "d1c2 b8b2 c2h7 g8h7 e2b2 c3b2", 1323, "advancedPawn", false]
    ],
    '8-pawnEndgame': [
        ["0hKLQ", "8/4k3/pK6/1p6/2p5/8/PP6/8 w - - 0 56", "b6a6 b5b4 a6b5 c4c3 b2c3 b4c3", 1051, "pawnEndgame", false],
        ["0ydMv", "8/8/p7/3pK3/8/2P4k/8/8 b - - 1 45", "a6a5 e5d5 a5a4 d5c4 a4a3 c4b3", 1103, "pawnEndgame", false],
        ["05yZP", "1k6/8/2K1p1p1/3pPp1p/2p2P1P/P1P3P1/8/8 w - - 10 51", "c6d6 d5d4 c3d4 c4c3 d6e6 c3c2", 1159, "pawnEndgame", false],
        ["0imJx", "8/8/8/5pKP/6p1/5kP1/8/8 b - - 0 58", "f3g3 h5h6 g3f2 h6h7 g4g3 h7h8q", 1211, "pawnEndgame", false],
        ["0UkcL", "8/7p/p5p1/1p3kP1/3K1P2/P1P5/8/8 w - - 2 36", "d4c5 f5f4 a3a4 b5a4", 1271, "pawnEndgame", false],
        ["0ZZdT", "8/8/3k3p/8/4KpP1/7P/8/8 b - - 1 58", "d6e6 e4f4 e6f6 h3h4", 1323, "pawnEndgame", false]
    ],
    '8-test': [
        ["08G86", "8/p5p1/4p3/3pP2p/5PkP/K1P3P1/8/8 b - - 0 42", "g4g3 f4f5 e6f5 e5e6 f5f4 e6e7", 1199, "advancedPawn", false],
        ["0VMPr", "8/1kp5/p7/P3K2p/7P/8/8/8 b - - 10 55", "c7c6 e5d6 c6c5 d6c5", 1250, "pawnEndgame", false],
        ["0umCE", "8/5R2/5Rp1/1Pr3k1/8/1K6/5p2/8 w - - 4 56", "b3b4 c5f5 f6f5 g6f5 f7c7 f2f1q", 1302, "advancedPawn", false]
    ],
    '9-trappedPiece': [
        ["0oxex", "r1bqk1nr/2ppb1pp/p1n2p2/1p2p2Q/B3P2N/8/PPPP1PPP/RNB2RK1 b kq - 1 7", "g7g6 h4g6 h7g6 h5h8", 1148, "trappedPiece", false],
        ["0ge7X", "r6r/p1p1qpk1/1p1p4/3P1pPn/2P2P1R/4PP2/PP3K1Q/2R5 w - - 0 31", "h4h5 h8h5 h2h5 a8h8 h5h8 g7h8", 1195, "trappedPiece", false],
        ["0A4iH", "8/7k/1p4p1/p1p2p1p/P7/1P1r1P1P/4K1P1/1R6 b - - 1 42", "d3c3 e2d2 c3f3 g2f3", 1247, "trappedPiece", false],
        ["0pWlP", "3qkb1r/pQ3ppp/4pn2/2np1b2/2r5/5NP1/PP1PPPBP/RNB2RK1 w k - 2 10", "b7a7 c4a4 a7a4 c5a4", 1321, "trappedPiece", false],
        ["0WLsN", "2kr3r/ppp1nppp/4p3/3pPq2/5P2/2P1P3/PP4PP/R2QKB1R b KQ - 0 13", "g7g5 f1d3 g5f4 d3f5", 1355, "trappedPiece", false],
        ["0lPjz", "r2qkb1r/1pp3pp/p1n1pn2/3pp3/4P3/1QPP1N1P/PP3PP1/RNB1K2R w KQkq - 0 9", "b3b7 c6a5 b7a8 d8a8", 1416, "trappedPiece", false]
    ],
    '9-xRayAttack': [
        ["0BAKu", "4r1k1/5ppp/p3rn2/1p3q2/1P1B1P2/P5Q1/6PP/1R2R2K w - - 1 25", "e1e6 f5b1 g3e1 b1e1 e6e1 e8e1", 1128, "xRayAttack", false],
        ["0vYnJ", "1nk5/p5q1/1p1p4/1PpPp3/2P1P3/P1Q5/4KBPr/6R1 b - - 0 28", "h2g2 c3h3 g7g4 h3g4 g2g4 g1g4", 1185, "xRayAttack", false],
        ["0QOgy", "4r1k1/ppp3p1/7r/3pB2p/5Pb1/2P1Q3/PP1N3q/R3KR2 w Q - 0 21", "e3f2 e8e5 f4e5 h2e5", 1248, "xRayAttack", false],
        ["0suc4", "2Rr3k/6pp/p3Q3/1p4q1/4P3/PP4P1/5n1P/6K1 b - - 1 33", "f2d1 e6e8 d8e8 c8e8", 1294, "xRayAttack", true],
        ["0MkUM", "5rk1/Q4pbp/P7/5R2/2qP4/2P1n3/6PP/5R1K w - - 1 30", "f5f7 c4f1 f7f1 f8f1", 1350, "xRayAttack", true],
        ["0PBT3", "rn3rk1/pp3p1p/2pq2P1/5b2/1b2Q3/3B4/PB3PP1/RN3KNR b - - 0 14", "f5e4 g6h7 e4h7 d3h7", 1396, "xRayAttack", true]
    ],
    '9-deflection': [
        ["0P0no", "r2q4/pp3B1k/2p3pp/7N/5pQ1/3P3P/PPP3PK/8 b - - 0 21", "g6h5 g4g6 h7h8 g6h6", 1141, "deflection", true],
        ["0foh9", "8/6kp/1R4p1/5p2/2N1pKP1/5r1P/8/8 w - - 1 41", "f4g5 h7h6 g5h4 g6g5 h4h5 f3h3", 1197, "deflection", true],
        ["0ZwgH", "2r1r2k/5Rp1/2p3Pp/pp1q4/8/1P4QP/P3p2K/4R3 b - - 5 41", "d5e5 f7f8 e8f8 g3e5", 1249, "deflection", false],
        ["0vnyH", "4r1k1/pp1n1p2/1q3n1p/3p2p1/3P4/6PP/PP1NBQP1/R5K1 w - - 1 21", "b2b3 e8e2 f2e2 b6d4 g1h2 d4a1", 1305, "deflection", false],
        ["0GTbb", "6r1/PQ2bk2/1p2b2p/1P6/3pNq2/5pP1/5R1K/8 b - - 0 48", "f4e5 f2f3 f7g7 b7e7", 1358, "deflection", false],
        ["05swu", "4r1k1/ppq3pp/1npb1n2/3p4/3P4/1PNB3P/P1P1QPP1/R1B3K1 w - - 0 16", "e2f3 e8e1 d3f1 d6h2 g1h1 e1f1", 1416, "deflection", true]
    ],
    '9-test': [
        ["0nnNb", "8/8/4k3/p2r1ppp/PpKB4/1P2PPPP/8/8 b - - 2 36", "e6d6 e3e4 f5e4 f3e4 d6e6 e4d5", 1295, "trappedPiece", false],
        ["0fuBB", "3r1rk1/R4pp1/1p2p2p/2n5/3R1P2/P3nBP1/PB2P2P/6K1 w - - 0 24", "g1f2 e3d1 d4d1 d8d1", 1340, "xRayAttack", false],
        ["0SGdo", "Q2r1b1r/1ppk2pp/8/3N1q2/2P5/4BP2/PP2K1Pn/R3R3 w - - 3 19", "a8b7 f5c2 e3d2 d8e8 e2f2 c2d2", 1390, "deflection", false]
    ],
    '10-clearance': [
        ["04Az3", "4r1k1/1p3pp1/p5r1/2P4p/4P3/P2PQNq1/8/R3RK2 w - - 2 32", "e3f2 g3h3 f1e2 g6g2 e2e3 g2f2", 1208, "clearance", false],
        ["04kz9", "r1b3k1/2p3pp/1p1b3r/p2pN3/1n1PP3/1P4qP/PB2BRP1/R4QK1 b - - 3 21", "h6h3 f2f8 d6f8 f1f7 g8h8 f7f8", 1268, "clearance", true],
        ["0KlBf", "8/kppR4/pq5p/8/2B2Q2/7P/PPP2bP1/2K5 w - - 0 23", "f4c7 b6e3 d7d2 e3e1 d2d1 f2e3 c1b1 e1d1", 1318, "clearance", true],
        ["0wkc8", "r1b2n1Q/ppq2kp1/2p1pr1p/8/4BPP1/2P5/PP5P/3R1RK1 b - - 2 20", "f6f4 f1f4 c7f4 d1f1", 1364, "clearance", false],
        ["0fpEo", "8/4k3/8/pP5P/3p4/1rpP4/5R2/5BK1 w - - 2 58", "f2f5 c3c2 f5c5 b3c3", 1434, "clearance", false],
        ["0Ii0m", "rn1qr1k1/pbp2pp1/1p1p1n1p/1P2p3/2P1P3/P2B1N2/1BP2PPP/R2Q1RK1 b - - 2 11", "b7e4 d3e4 f6e4 d1d5 b8d7 d5e4", 1477, "clearance", false]
    ],
    '10-intermezzo': [
        ["0bRwC", "2r4r/3qbp2/k1R4p/Pp2pp2/1P1Nn3/8/4Q1PP/R5K1 b - - 1 27", "c8c6 e2b5 a6a7 d4c6 d7c6 b5c6", 1213, "intermezzo", false],
        ["04G9v", "8/p1r3pk/8/3R4/2pp4/3r1P2/P1R1K1PP/8 w - - 4 36", "c2c4 d3e3 e2d2 c7c4", 1255, "intermezzo", false],
        ["0mIaA", "r1r3k1/2Q1pp2/4b1p1/p3P2p/1qp1P3/P4P2/4B1PP/R4RK1 b - - 0 24", "b4a3 c7c8 a8c8 a1a3", 1319, "intermezzo", false],
        ["0155R", "4r1k1/pp2qp2/3p2pB/2nP4/P1P5/2P2R2/5QPP/4rRK1 w - - 7 24", "f3f7 e1f1 g1f1 e7f7 f2f7 g8f7", 1376, "intermezzo", false],
        ["06Asm", "5rk1/4b1pp/p1N1p3/2n5/r7/4B1PK/7P/3R1R2 b - - 1 26", "f8f1 c6e7 g8f7 d1f1 f7e7 e3c5", 1425, "intermezzo", false],
        ["0oq0F", "8/8/4R1p1/5p1k/7r/5PK1/8/8 w - - 0 59", "e6g6 f5f4 g3f2 h5g6", 1494, "intermezzo", false]
    ],
    '10-interference': [
        ["0y9oO", "3rrk2/3q1ppQ/b2Np1N1/p3P3/3P4/P1p3n1/2B2PPK/2n5 b - - 3 35", "f7g6 h7h8 f8e7 h8g7", 1201, "interference", true],
        ["0Ejy9", "2kr1br1/1bp2p1p/pp1q1n2/2npN3/1BPN1P2/Q7/PP4PP/2KR1B1R w - - 4 21", "e5f7 d6f4 b4d2 f4d4", 1284, "interference", false],
        ["0SWiD", "4r1k1/bb3pp1/p2q3p/3P3n/1PP1r3/P2Q1N1P/2B2PP1/4RRK1 b - - 2 24", "e4e1 d3h7 g8f8 h7h8 f8e7 f1e1", 1321, "interference", false],
        ["07fcs", "6k1/p1q2pb1/4p1p1/4P2p/2bPB2P/2P2Q2/Pr1B1PP1/3R2K1 w - - 0 23", "d2g5 c4e2 f3f4 e2d1", 1369, "interference", false],
        ["0kzam", "r2q1r2/2ppbkpQ/pp2p3/4P3/8/2P5/PPB2PPP/R1B3K1 b - - 0 18", "f8h8 c2g6 f7f8 h7h8", 1430, "interference", true],
        ["0Ue00", "1r3rk1/1b4pp/p1pNp3/2p2p2/2Pq4/3P2Q1/PP3PPP/R4RK1 w - - 1 19", "f1e1 f5f4 g3g4 d4d6 g4e6 d6e6", 1488, "interference", false]
    ],
    '10-test': [
        ["0ApyM", "1k2r1n1/pp1Q4/2p2p2/4b3/2q5/8/P1P3PP/3R1R1K b - - 6 24", "c4e6 d7e6 e8e6 d1d8 b8c7 d8g8", 1364, "clearance", false],
        ["08QKN", "2kr2r1/1pp1bp1p/p1n5/3pP2q/3PnPp1/2N1B1R1/PPB1QP1P/R6K w - - 1 19", "c3d5 e4g3 f2g3 d8d5", 1415, "intermezzo", false],
        ["0VX5s", "r4rk1/pq3ppp/1pp1p3/2b5/8/2PR1Q2/P4PPP/2BR2K1 b - - 0 18", "c5e7 d3d7 b7a6 d7e7", 1468, "interference", false]
    ],
    '11-attackingF2F7': [
        ["09FtK", "r3k2r/1pQ2p2/p1b1pPp1/Bq3nNp/3p1P2/1P1P4/P5PP/R4RK1 b kq - 6 23", "b5d5 c7f7", 1290, "attackingF2F7", true],
        ["0iCoW", "r1b2q1r/ppp1k1pp/2p5/2b1p1N1/4P1n1/3P4/PPP2PPP/RNBQK2R w KQ - 1 9", "g5f3 g4f2 d1e2 f2h1", 1349, "attackingF2F7", false],
        ["0Tzuc", "r3kb2/5p2/p2pBQ2/q7/8/2P2b2/P2K1P1P/RN4n1 b q - 0 23", "a5e5 f6f7 e8d8 f7d7", 1402, "attackingF2F7", true],
        ["0uans", "rn3rk1/ppp2ppp/5n2/3q4/P5P1/2P1b1P1/1P1NPP2/R1BQKB1R w KQ - 1 13", "d2f3 e3f2 e1f2 d5d1", 1422, "attackingF2F7", false],
        ["08Ya8", "rn2kb1r/ppp1qppp/8/4N3/3P4/6P1/PPP1Q2P/R4RK1 b kq - 2 13", "b8d7 f1f7 e7e6 f7d7", 1534, "attackingF2F7", false],
        ["0zdNp", "rn2kbnr/pQp2qpp/8/5b2/8/2N1p3/PP1P1PPP/R1B1K1NR w KQkq - 0 9", "b7a8 e3f2 e1f2 f5e4", 1544, "attackingF2F7", false]
    ],
    '11-exposedKing': [
        ["0cvDR", "5k1r/pp3rpp/1q6/3pP3/3P1NPP/1pP1B3/1Q6/5RK1 w - - 0 27", "f4d5 f7f1 g1f1 b6b5 c3c4 b5c4", 1290, "exposedKing", false],
        ["0rHLP", "r3nrk1/p5B1/2p3P1/6Q1/2pP4/bpP2P2/1q2N3/3K3R b - - 1 27", "e8g7 h1h8 g8h8 g5h6 h8g8 h6h7", 1342, "exposedKing", true],
        ["0SHht", "6rk/1p1P4/p2bP2p/3N2pq/P1p1b3/4Q2P/1P6/3RR2K w - - 4 40", "e3e4 h5h3 h1g1 h3h2 g1f1 g8f8", 1402, "exposedKing", false],
        ["0Ck4z", "7r/4k3/p1n1q2p/1p2p1p1/2pPN3/P1P1P3/1PK2R1Q/8 b - - 0 32", "e5d4 h2c7 e6d7 f2f7 e7f7 c7d7", 1455, "exposedKing", false],
        ["0fqum", "3r1k2/1pp2p2/1p1q3p/4p3/1PB1PpQ1/P1P2N1P/5P2/2K5 w - - 5 27", "g4h5 d6d1 c1b2 d8d2 f3d2 d1h5", 1514, "exposedKing", false],
        ["0tskd", "4rrk1/2pbR3/pp4pb/3PQ2p/1q6/5PP1/1BP4P/1R4K1 b - - 1 31", "b4e7 e5h8 g8f7 h8h7 h6g7 h7g7", 1566, "exposedKing", true]
    ],
    '11-kingsideAttack': [
        ["0osUb", "4r1k1/5pp1/2pq3p/1p1nN3/pP1P4/P5RP/2P2QP1/6K1 b - - 2 32", "f7f6 g3g7 g8g7 f2g3 g7f8 e5g6 f8f7 g3d6", 1289, "kingsideAttack", false],
        ["0k2Ip", "4rr1k/pp1R2pp/6p1/4q1B1/6Q1/2P3bP/PP4P1/3R3K w - - 4 26", "g5d2 e5e1 d1e1 e8e1 d2e1 f8f1", 1346, "kingsideAttack", true],
        ["0mKLS", "r3r1k1/ppp2p1p/6p1/8/2B5/1Pb1PQ1P/q1PRKPP1/7R b - - 3 19", "c3d2 f3f7 g8h8 f7f6", 1396, "kingsideAttack", true],
        ["071B1", "7k/pp4pp/6r1/1PPpn3/4pq2/7P/P4PP1/2RQ1RK1 w - - 2 26", "c1c3 e5f3 c3f3 e4f3 d1f3 f4f3", 1455, "kingsideAttack", false],
        ["0tNOe", "2r1q1k1/1b2b1pp/p3N1P1/Pp2p3/1P2p1Q1/2nB2P1/6P1/5RK1 b - - 0 29", "e4d3 g6h7 g8h8 g4g7", 1508, "kingsideAttack", true],
        ["0FBUL", "r2q1rk1/ppp2pp1/3b4/7p/2B2n2/1QPP3b/PP1N1PP1/R1B1R1K1 w - - 0 15", "g2h3 d8g5 g1f1 g5g2", 1561, "kingsideAttack", true]
    ],
    '11-sacrifice': [
        ["0JmhO", "r2qr1k1/1p1bb3/1n2pppB/p2n4/P2PN1Q1/8/1P3PPP/RB3RK1 b - - 1 20", "g8f7 e4d6 e7d6 g4g6 f7e7 g6g7", 1290, "sacrifice", true],
        ["0yDzy", "8/3B4/3K4/8/2k2B2/1p6/4r3/8 w - - 0 80", "d7e6 e2e6 d6e6 b3b2", 1347, "sacrifice", false],
        ["0qHKL", "r4rk1/4bppp/pq2p3/4Pn2/3PN1P1/2B4R/P1Q4P/R5K1 b - - 0 22", "f5d4 e4f6 g7f6 c2h7", 1406, "sacrifice", true],
        ["0JUat", "4Q3/pp3p1p/5Ppk/5p2/5P2/1P3NPK/P1r3qP/4R3 w - - 3 29", "h3h4 g2h2 f3h2 c2h2", 1456, "sacrifice", true],
        ["0K5pu", "r7/1p2q1pk/p5p1/2n5/P1Q4P/4PN2/6P1/5RK1 b - - 0 30", "c5e4 c4e4 e7e4 f3g5 h7h6 g5e4", 1509, "sacrifice", false],
        ["0gnZN", "3r1k2/p4p1Q/4p1p1/2p5/2P5/1P5R/r3qPPP/5RK1 w - - 1 27", "h3f3 e2f1 g1f1 d8d1", 1563, "sacrifice", true]
    ],
    '11-test': [
        ["0rEgR", "rn1qkbnr/pp3ppp/3p4/2p1N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R b KQkq - 0 5", "g4d1 c4f7 e8e7 c3d5", 1431, "attackingF2F7", true],
        ["0jAjh", "6K1/6P1/5k2/7q/8/8/R7/8 b - - 4 56", "f6g6 a2a6 g6g5 a6a5 g5g4 a5h5", 1485, "exposedKing", false],
        ["0rPOy", "5r1k/pp4p1/1q4np/4r3/Q7/4N3/PPP2PPP/4RRK1 w - - 2 22", "e3c4 b6f2 f1f2 e5e1 f2f1 e1f1", 1539, "kingsideAttack", true]
    ],
    '12-zugzwang': [
        ["0uJLV", "8/7p/6p1/pk3pP1/5P1P/P7/1K6/8 w - - 3 48", "b2b3 a5a4 b3c3 b5c5 c3d3 c5d5 h4h5 g6h5", 1333, "zugzwang", false],
        ["0tVWZ", "8/1p6/k1p4p/2P1p1pP/P3P1P1/1K6/8/8 b - - 6 54", "a6a5 b3a3 a5a6 a3b4 a6a7 b4a5", 1390, "zugzwang", false],
        ["0zp6A", "8/8/1p4k1/p1p2p2/P1P2K2/1P3P2/8/8 w - - 0 47", "f4e5 g6g5 e5d5 g5f4 d5e6 f4f3", 1444, "zugzwang", false],
        ["0H6RT", "8/8/1p5K/p1p1k1p1/2P2p2/1P5P/1P4P1/8 b - - 0 47", "e5f5 h6h5 f4f3 g2f3", 1490, "zugzwang", false],
        ["0TikG", "8/4k1p1/7p/4KP1P/8/8/8/8 w - - 1 44", "e5f4 e7f6 f4e4 f6g5 e4e5 g5h5 e5f4 h5h4", 1549, "zugzwang", false],
        ["0f0uh", "8/8/5k2/4p1pK/1r2B2p/5P1P/8/8 b - - 2 46", "b4e4 f3e4 g5g4 h5g4", 1598, "zugzwang", false]
    ],
    '12-bishopEndgame': [
        ["0yD7f", "7b/5B1P/4pkPK/p1p5/PpPp4/1P6/4P3/8 w - - 1 55", "f7e6 h8g7 h6h5 f6e6", 1339, "bishopEndgame", false],
        ["0QkCM", "5b2/8/3P4/1p2Pk2/1Pp3p1/2B3K1/8/8 b - - 0 42", "f5e6 g3g4 f8h6 g4h5 h6e3 h5g6", 1386, "bishopEndgame", false],
        ["0sPo4", "4B3/8/3k1p1p/K1p1p1p1/P3P1P1/1b3P2/7P/8 w - - 0 35", "a5b6 c5c4 a4a5 c4c3 a5a6 c3c2 a6a7 c2c1q", 1428, "bishopEndgame", false],
        ["0lvCV", "8/8/1p1b1k2/p1pK2p1/P1P2pP1/1P5P/8/3B4 b - - 1 49", "f6e7 d5c6 d6e5 c6b6 e5c3 b6c5", 1499, "bishopEndgame", false],
        ["0gLnj", "8/5Bb1/4K1P1/8/Pkp5/1P2P3/8/8 w - - 0 54", "e6e7 c4c3 f7d5 c3c2", 1555, "bishopEndgame", false],
        ["0P2Jq", "8/1p4p1/pB1Pk1p1/3bPp2/6P1/P2B2KP/1P1b4/8 b - - 4 34", "e6e5 d6d7 d2e1 g3h2", 1606, "bishopEndgame", false]
    ],
    '12-knightEndgame': [
        ["0AJNI", "2N5/8/4P1pp/p1k2p2/1n3P2/1PK1p1P1/7P/8 b - - 0 48", "b4c6 e6e7 c6e7 c8e7 e3e2 c3d2 e2e1q d2e1", 1328, "knightEndgame", false],
        ["05R52", "2K5/7p/3Pk1p1/1N2np2/p7/2P3P1/5PP1/8 w - - 0 40", "c3c4 e5c4 d6d7 c4b6 c8b7 b6d7", 1368, "knightEndgame", false],
        ["08gaI", "8/8/n6p/1p1kPppP/1p1P4/1P2K1PN/8/8 b - - 4 46", "a6c7 h3g5 h6g5 h5h6", 1458, "knightEndgame", false],
        ["0Leuo", "1N6/6k1/p4ppp/2p5/3p4/P1P3nP/1P4P1/6K1 w - - 0 42", "b8a6 d4d3 g1f2 d3d2", 1491, "knightEndgame", false],
        ["07jKX", "6k1/5pp1/N3p3/1p1p4/PP4P1/8/6K1/1n6 b - - 0 34", "b5a4 b4b5 a4a3 a6b4 b1d2 b5b6 d2c4 b6b7", 1548, "knightEndgame", false],
        ["0F4TI", "8/8/8/6p1/6Pp/4k3/6KN/8 w - - 3 70", "g2h3 e3f2 h2f1 f2f1", 1601, "knightEndgame", false]
    ],
    '12-test': [
        ["0Ziho", "8/8/3k2p1/pp1pp1P1/3PP3/PP2K3/8/8 b - - 0 40", "d5e4 e3e4 e5d4 e4d4 d6e6 d4c5 e6f5 c5b5", 1480, "zugzwang", false],
        ["0roKp", "8/8/p4P2/2K5/2b5/2B4p/1P2p1kP/8 b - - 2 50", "g2h2 c5c4 h2g2 f6f7 h3h2 f7f8q", 1533, "bishopEndgame", false],
        ["0uKCC", "8/2n4p/3p1kp1/1ppP4/P1N1Pp2/5P2/5KPP/8 w - - 0 35", "c4d6 b5a4 d6c4 c7b5 f2e2 a4a3", 1582, "knightEndgame", false]
    ],
    '13-rookEndgame': [
        ["0P03z", "8/5rkp/3KR1p1/6P1/4P3/8/8/8 b - - 6 51", "f7b7 e6e7 b7e7 d6e7 h7h5 g5h6", 1427, "rookEndgame", false],
        ["0qVFY", "5r2/8/8/1p6/p2kp3/P7/1PK2P1R/8 w - - 0 44", "c2d2 f8f2 h2f2 e4e3 d2e1 e3f2", 1480, "rookEndgame", false],
        ["0eX2g", "8/1p2KP2/8/2p4p/7P/2kr2P1/3p4/3R4 b - - 0 49", "c3c2 d1d2 c2d2 f7f8q", 1540, "rookEndgame", false],
        ["04SXy", "8/R4pp1/pr6/7k/5K1P/5P2/8/8 w - - 0 44", "a7f7 b6f6 f7f6 g7f6 f4f5 a6a5", 1596, "rookEndgame", false],
        ["0FL7K", "8/5R2/4pPpk/3pP3/3K2P1/2p3R1/1r2r3/8 b - - 0 39", "c3c2 g4g5 h6h5 f7h7", 1650, "rookEndgame", true],
        ["0Z3KE", "7k/2p2R1p/p3P3/8/1P2K3/P4P2/2pr3P/8 w - - 0 29", "e6e7 d2e2 e4d3 e2e7 f7e7 c2c1q", 1705, "rookEndgame", false]
    ],
    '13-queenEndgame': [
        ["0RbuN", "8/6pk/5p1p/8/1Qp5/P5P1/5P1P/1q4K1 w - - 6 37", "g1g2 b1b4 a3b4 c4c3 g2f3 c3c2", 1437, "queenEndgame", false],
        ["0fkVZ", "4Q3/8/5p1k/6qp/8/6P1/5PK1/8 b - - 23 77", "g5g6 e8h8 g6h7 h8f6", 1496, "queenEndgame", false],
        ["0q7jM", "6k1/1p4p1/2p4p/3pPQ2/P2P2K1/1P4P1/4q2P/8 w - - 7 36", "f5f3 h6h5 g4h5 e2f3", 1531, "queenEndgame", false],
        ["0Da5v", "1k6/1p6/p6p/2Q5/8/5KP1/P2q2P1/8 b - - 4 40", "d2g5 c5g5 h6g5 f3g4 a6a5 g4g5", 1589, "queenEndgame", false],
        ["03VxU", "7Q/pp3k2/8/3pn1p1/3P4/6PK/PP2q2P/8 w - - 2 27", "d4e5 g5g4 h3h4 e2h2 h4g4 h2h8", 1645, "queenEndgame", false],
        ["0FFpI", "7k/6pp/3p4/1Q6/1P1p4/7P/6PK/4q3 b - - 1 39", "h7h5 b5h5 h8g8 h5d5", 1710, "queenEndgame", false]
    ],
    '13-defensiveMove': [
        ["0CMNQ", "1k4r1/8/p7/1p6/1Pp1Q3/P1P1RBqP/r5P1/3K4 b - - 12 44", "g8d8 d1c1 a2a1 c1b2", 1431, "defensiveMove", false],
        ["00G81", "3r4/5k2/p4Pp1/2pK2Pp/2R5/P7/8/8 w - - 7 51", "d5c5 d8c8 c5d4 c8c4 d4c4 h5h4", 1488, "defensiveMove", false],
        ["03Myn", "4r1k1/5pp1/p2p3p/2bN4/2p1PP2/P6K/1P1Q2R1/5q2 b - - 7 45", "e8e4 d5f6 g8f8 f6e4 f1f3 e4g3", 1541, "defensiveMove", false],
        ["0lymn", "5rk1/1p4p1/p6r/4Pp1p/4Q1n1/2PB1N1q/PP3P2/R4RK1 w - f6 0 29", "e4d5 g8h8 d3f5 f8f5 d5d8 h8h7", 1606, "defensiveMove", false],
        ["0NMn8", "3nr2k/5q2/pp4rp/4R3/P6Q/2P4P/1P3PP1/4R1K1 b - - 0 37", "e8e5 h4d8 g6g8 d8d4 g8g2 g1g2 f7g7 g2f1", 1649, "defensiveMove", false],
        ["0OFQr", "r1bqk2r/p1pnbpp1/1p2p2p/3n4/3P3B/2N1PN2/PP3PPP/R2QKB1R w KQkq - 0 9", "f1b5 e7h4 c3d5 e6d5 b5c6 a8b8", 1707, "defensiveMove", false]
    ],
    '13-test': [
        ["0WvAb", "2r5/p3k2p/3R2p1/2P5/2p1P3/4K2P/P5P1/8 w - - 1 32", "e3d4 c4c3 d4c3 c8c5 c3b3 e7d6", 1579, "rookEndgame", false],
        ["0Bq6o", "6k1/pQ3p1p/2p2pp1/2q5/1P6/5P1P/P4P2/6K1 b - - 0 26", "c5b6 b7b6 a7b6 a2a4 g8f8 a4a5 f8e7 a5a6", 1637, "queenEndgame", false],
        ["0FxIr", "8/8/7p/p2k4/P1pp1P2/5K1P/2P5/8 b - - 2 43", "d5e6 f3e4 d4d3 c2d3 c4c3 e4e3", 1689, "defensiveMove", false]
    ],
    '14-quietMove': [
        ["0iNN3", "2r3k1/p1r2p2/1p4p1/3B2b1/4P1R1/P7/1P6/1K1R4 b - - 1 29", "g5f6 g4g6 f6g7 d1g1 g8f8 g6g7", 1518, "quietMove", false],
        ["0nLys", "1k1q2r1/1p4P1/p2p4/2pB4/3p2Qb/1P1P3P/P7/R4K2 w - - 5 33", "d5g8 d8f6 f1g1 f6f2 g1h1 h4g3 g4g3 f2g3", 1576, "quietMove", false],
        ["0LR7F", "8/1p1k2Bp/pKp4P/8/2P3P1/6n1/8/8 b - - 12 50", "d7c8 g4g5 g3f5 g5g6", 1631, "quietMove", false],
        ["0uGw7", "2b5/6k1/6p1/1p1p2p1/p1p1p2n/P1P1b1N1/1P4QP/1B5K w - - 6 52", "g2f1 c8g4 g3e4 g4f3 f1f3 h4f3", 1689, "quietMove", false],
        ["0GWXo", "8/8/pp6/5k2/P1PK2p1/8/5P2/8 b - - 0 37", "f5f4 a4a5 b6a5 c4c5 f4f3 c5c6 f3f2 c6c7 g4g3 c7c8q", 1741, "quietMove", false],
        ["0tEef", "5k2/5p2/pp1rp2p/4q3/2P5/P4R1P/2Q2PP1/6K1 w - - 0 37", "g2g3 e5e1 g1g2 d6d1 c2d1 e1d1", 1794, "quietMove", false]
    ],
    '14-attraction': [
        ["0gmkO", "r1b2r1k/pp3pp1/4p2p/4q3/2pnB1Q1/3P3R/PPP2PPP/R1B3K1 w - - 2 19", "c1f4 e5f4 g4f4 d4e2 g1f1 e2f4", 1520, "attraction", false],
        ["0pjBT", "r4r1k/2q2pbp/b3p2B/n1p4p/2P5/Pp1P1N1P/1P1Q1PP1/1R2R1K1 b - - 1 26", "a8d8 h6g7 h8g7 d2g5 g7h8 g5f6", 1575, "attraction", false],
        ["0njUf", "1kr3r1/1bp1N1b1/1p2P2p/1p1p1Pp1/1PnP2p1/q1Q5/4B1PP/2R2RK1 w - - 0 30", "e7g8 a3c3 c1c3 g7d4 g1h1 d4c3", 1626, "attraction", false],
        ["0xfST", "r4qk1/pp1Q3R/3b4/2p5/2n2N2/4P2P/P5P1/7K b - - 2 33", "c4e3 h7h8 g8h8 f4g6 h8g8 g6f8", 1685, "attraction", false],
        ["0AM03", "5rk1/1p4pp/p1p1p3/2P5/1P1PN2q/P3Q2n/5P1P/6RK w - - 1 41", "g1g3 h4e4 e3e4 h3f2 h1g2 f2e4", 1740, "attraction", false],
        ["0kSVc", "5rk1/r4ppp/q4n1b/1pQ1N3/8/7P/PP3PP1/3RR1K1 b - - 0 24", "h6f4 c5f8 g8f8 d1d8 f6e8 e5d7 a7d7 e1e8", 1792, "attraction", true]
    ],
    '14-mateIn3': [
        ["0VLNl", "4r1k1/ppp4p/2b2pp1/6q1/8/1PQ2P2/PB4PP/R5K1 w - - 0 21", "c3f6 g5e3 g1h1 e3e1 a1e1 e8e1", 1524, "mateIn3", true],
        ["0X3Wp", "1rb1kb1r/1p3ppp/p7/1N6/8/2P2N2/P4PPP/2KRR3 b k - 1 17", "f8e7 b5c7 e8f8 d1d8 e7d8 e1e8", 1568, "mateIn3", true],
        ["0gS1Q", "r3r1k1/ppQ2p1p/3P2p1/8/5P2/2N2R2/PPqb2PP/3R3K w - - 1 27", "d6d7 c2d1 c3d1 e8e1 f3f1 e1f1", 1627, "mateIn3", true],
        ["0EuJS", "8/R5p1/2pk1p2/8/2P1PP1p/1r2BKb1/6P1/8 b - - 1 33", "g7g5 c4c5 d6e6 f4f5 e6e5 a7e7", 1684, "mateIn3", true],
        ["0au7E", "3k2r1/pp4q1/5n1p/3p1P2/2p2B2/2P2nrP/PPB1QRP1/4R1K1 w - - 2 28", "g1h1 g3h3 g2h3 g7g1 e1g1 g8g1", 1739, "mateIn3", true],
        ["0onf0", "r1b2r2/pp2N1pk/3R3p/5p1Q/8/6P1/Pq3P1P/5BK1 b - - 0 25", "b2b4 d6h6 g7h6 h5g6 h7h8 g6h6", 1797, "mateIn3", true]
    ],
    '14-test': [
        ["0JkVG", "8/6p1/7p/1Kp4P/1p4P1/1Bk5/8/8 w - - 6 51", "b3a4 c5c4 b5c5 b4b3 a4b5 b3b2", 1670, "quietMove", false],
        ["0BQPu", "r1b2rk1/6p1/4p1P1/1p2n3/1PpBP3/5Pq1/2PQ2B1/3K3R b - - 6 30", "e5f3 h1h8 g8h8 d2h6 h8g8 h6g7", 1723, "attraction", true],
        ["00rw0", "r2q3k/5Pb1/2n3Bp/3p2pP/pp1P2Q1/6B1/1PP5/6K1 b - - 0 39", "g7d4 g4d4 c6d4 g3e5 d8f6 e5f6", 1767, "mateIn3", true]
    ],
    '15-master': [
        ["0OZjz", "8/2b1qp2/4p1p1/5k1p/3P3P/4QBP1/6K1/8 b - - 6 46", "e7d6 e3g5", 1591, "master", true],
        ["0nLpq", "8/3r4/1r2knp1/R2p4/5R2/3B1P2/5P2/6K1 w - - 13 46", "d3g6 d7g7 g1f1 g7g6", 1644, "master", false],
        ["0FBwc", "1rbq1rk1/p4pbp/3p2pB/2p1nP1n/1p2P3/3P3P/PPPQN1B1/R2N1RK1 b - - 3 15", "d8h4 h6g5 h4g5 d2g5", 1700, "master", false],
        ["0CB1k", "8/8/8/6B1/4p1P1/pkP4P/4K3/8 w - - 0 48", "g5f6 b3c4 e2e3 a3a2 h3h4 a2a1q", 1757, "master", false],
        ["080T4", "r3r1k1/pp3pbp/2pR2p1/2n1q3/2PNpQb1/1P4P1/PB2PPBP/5RK1 b - - 3 18", "g6g5 f4g4 e5d6 d4f5", 1808, "master", false],
        ["0VvLk", "5rk1/4b1pp/p1Qp2n1/2P1pq2/1P2n3/P3B1PP/5P1K/3RR1N1 w - - 1 31", "c5d6 f5f2 e3f2 f8f2 h2h1 e4g3", 1861, "master", true]
    ],
    '15-masterVsMaster': [
        ["0oA8q", "rr4k1/5Rbp/3p2p1/2p3N1/2q5/2P4P/2Q2PP1/4R1K1 b - - 0 27", "c4c3 f7g7 c3g7 c2c4 g8h8 g5f7 g7f7 c4f7", 1591, "masterVsMaster", false],
        ["0zqEF", "1q2r1k1/5pbp/R5p1/2pnP3/8/4BB1P/1r4PK/2Q2R2 w - - 0 26", "f3d5 b8e5 h2h1 e5d5", 1638, "masterVsMaster", false],
        ["0AKRo", "8/3k3p/3p1p2/3P1p2/N1p5/Pr1n1P2/2K3PP/1R6 b - - 1 30", "b3a3 a4b6 d7d8 b6c4", 1698, "masterVsMaster", false],
        ["0S8mw", "r5k1/pp2R2p/2p2p2/3n4/2QP4/8/PP1B1PPP/1q4K1 w - - 1 29", "d2c1 b7b5 c4c6 d5e7", 1773, "masterVsMaster", false],
        ["0tm5K", "4r3/5NkP/1p4P1/2p2b2/2Pp4/P5R1/5r2/K1B5 b - - 6 42", "f5g6 h7h8q e8h8 f7h8", 1814, "masterVsMaster", false],
        ["0FVwI", "8/4b2p/1p1k2p1/1P1P4/4KPP1/1npB4/2N5/8 w - - 4 45", "c2e3 b3d2 e4d4 e7f6", 1873, "masterVsMaster", true]
    ],
    '15-test': [
        ["0vyQC", "3r4/pp1bkp1p/4p3/8/3Qn3/P7/1P2NqPP/R1BK1B1R w - - 7 17", "d4f2 d7a4 d1e1 d8d1", 1742, "master", true],
        ["0EItq", "8/4rpk1/2p3p1/p1n1qp1p/P1P4P/4N1P1/2Q1RPK1/8 b - - 5 42", "f5f4 e3f5 e5f5 c2f5 g6f5 e2e7", 1784, "masterVsMaster", false],
        ["0uSTj", "r5k1/5pqp/3p2p1/2pPn1B1/4P3/1PQ2P1P/2P1B1PK/8 w - - 9 27", "g5f4 e5g4 f3g4 g7c3", 1843, "master", false]
    ],
};
