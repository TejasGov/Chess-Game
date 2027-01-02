// Study variations follow the documented opening names and move orders in
// https://github.com/lichess-org/chess-openings (ECO collections A–E).
// Explanations and takeaways are original instructional text.
const repertoire = {
    openings: [
        {
            id: "italian-game",
            title: "Italian Game",
            concept: "Develop the bishop toward f7 and choose between steady development and an early tactical attack.",
            lines: [
                {
                    title: "Giuoco Pianissimo – Canal Variation",
                    moves: "e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 Nc3 d6 Bg5",
                    tips: [
                        "Take central space and open the paths for your bishop and queen.",
                        "Develop toward the center while attacking the e5 pawn.",
                        "Aim your bishop at f7, which is defended only by the black king.",
                        "Support e4 and open your queen's bishop for a slower buildup.",
                        "Develop another piece and reinforce both e4 and d5.",
                        "Pin the f6 knight to the queen and make Black consider how to release the pressure."
                    ],
                    takeaway: "Keep the center supported, develop naturally, then castle and look for a well-timed central break."
                },
                {
                    title: "Two Knights Defense – Knight Attack",
                    moves: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5",
                    tips: [
                        "Occupy the center and prepare rapid kingside development.",
                        "Attack e5 and clear g1 for castling.",
                        "Point your bishop at the vulnerable f7 pawn.",
                        "Coordinate the knight and bishop against f7, threatening a dangerous fork.",
                        "Take the d5 pawn. Your knight still attacks f7, but your own pawn now blocks the bishop."
                    ],
                    takeaway: "The early f7 threat forces concrete calculation. Black's central counterattack can be very dangerous."
                },
                {
                    "title": "Evans Gambit",
                    "moves": "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4",
                    "tips": [
                        "Claim the center.",
                        "Attack e5 and develop.",
                        "Aim at f7.",
                        "Offer the b-pawn to gain time.",
                        "Chase the bishop while supporting d4.",
                        "Open the center before Black castles."
                    ],
                    "takeaway": "Use the time gained to develop quickly. The pawn was an investment in activity."
                }
            ]
        },
        {
            id: "ruy-lopez",
            title: "Ruy Lopez (Spanish Game)",
            concept: "Pressure the knight protecting e5, develop with tempo and prepare a strong center.",
            lines: [
                {
                    title: "Closed Spanish",
                    moves: "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3",
                    tips: [
                        "Claim space and free both your queen and kingside bishop.",
                        "Develop the knight while attacking e5.",
                        "Pressure the knight that protects Black's central e5 pawn.",
                        "Preserve the bishop and maintain pressure along the diagonal.",
                        "Secure your king before resolving the tension around e4.",
                        "Defend e4 with a rook so your pieces can develop freely.",
                        "Keep the bishop on a useful diagonal aimed toward f7."
                    ],
                    takeaway: "The Spanish builds pressure gradually. Develop the queenside and prepare c3 followed by d4."
                },
                {
                    title: "Exchange Variation – Alekhine Line",
                    moves: "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 d4 exd4 Qxd4 Qxd4 Nxd4",
                    tips: [
                        "Establish a central pawn and open development lines.",
                        "Challenge Black's e5 pawn while developing a knight.",
                        "Target the defender of the e5 pawn.",
                        "Trade the bishop for that knight to damage Black's queenside pawn structure.",
                        "Challenge the e5 pawn immediately and open the center.",
                        "Restore material and offer a queen exchange that leads toward an endgame.",
                        "Recapture with the knight, keeping it active and centralized."
                    ],
                    takeaway: "The doubled c-pawns can become long-term targets, while Black's bishop pair provides compensation."
                },
                {
                    "title": "Berlin Defense – Castling line",
                    "moves": "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6",
                    "tips": [
                        "Occupy the center.",
                        "Attack e5.",
                        "Put pressure on the c6-knight.",
                        "Castle and let the e-pawn go for now.",
                        "Open the center before Black secures the king.",
                        "Remove the defender of e5."
                    ],
                    "takeaway": "Look for dxe5 after Black recaptures, and decide whether the queen trade suits you."
                }
            ]
        },
        {
            id: "queens-gambit",
            title: "Queen's Gambit",
            concept: "Offer the c-pawn to challenge Black's central d-pawn and build an active position.",
            lines: [
                {
                    title: "Accepted – Classical Defense",
                    moves: "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6 Nc3",
                    tips: [
                        "Occupy d4 and control e5 and c5.",
                        "Pressure d5 and tempt Black away from the center.",
                        "Develop and watch e5 while preparing to recover the c4 pawn.",
                        "Open the bishop's path to c4 and strengthen d4.",
                        "Recover the offered pawn while developing your bishop actively.",
                        "Get your king safe as Black challenges your center.",
                        "Develop toward d5 and add support for e4 if you later expand."
                    ],
                    takeaway: "The offered pawn produces development opportunities and a central foothold, which Black will challenge with pawn breaks."
                },
                {
                    title: "Declined – Exchange Variation",
                    moves: "d4 Nf6 c4 e6 Nc3 d5 cxd5 exd5 Bg5 Be7 e3 O-O Bd3",
                    tips: [
                        "Take d4 and create room for your queenside pieces.",
                        "Challenge d5 and prepare a central pawn exchange.",
                        "Develop the knight and add control over e4 and d5.",
                        "Exchange on d5 to fix the central pawn structure.",
                        "Develop your bishop with pressure on the knight defending d5.",
                        "Support the d4 pawn and free the remaining bishop.",
                        "Place the bishop on an active diagonal toward the kingside."
                    ],
                    takeaway: "With the Carlsbad pawn structure, White can plan a queenside minority attack or prepare a central advance with e4."
                },
                {
                    "title": "Declined – Orthodox setup",
                    "moves": "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3",
                    "tips": [
                        "Control e5.",
                        "Challenge d5 from the side.",
                        "Add pressure to d5.",
                        "Pin the knight while the queen is on d8.",
                        "Support d4 and free the bishop on f1.",
                        "Develop before castling."
                    ],
                    "takeaway": "Develop the light-squared bishop and watch for Black’s central break with c5."
                }
            ]
        },
        {
            id: "scotch-game",
            title: "Scotch Game",
            concept: "Open the center early and bring your pieces into active play.",
            lines: [
                {
                    title: "Classical Variation – Blackburne Attack",
                    moves: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Qd2",
                    tips: [
                        "Seize central space and free the kingside bishop.",
                        "Attack e5 and bring the knight toward the center.",
                        "Challenge Black's central pawn immediately.",
                        "Recapture with development and centralize the knight.",
                        "Develop your bishop while adding a defender to d4.",
                        "Defend your d4 knight with a pawn against Black's queen and bishop.",
                        "Add support to e3 and prepare a possible queenside castle."
                    ],
                    takeaway: "In an open center, make each developing move count and watch the concentrated pressure on d4."
                },
                {
                    title: "Mieses Variation",
                    moves: "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5",
                    tips: [
                        "Take the center and make room for development.",
                        "Challenge e5 while bringing your knight into play.",
                        "Break open the center to get active piece play.",
                        "Restore the pawn with a centralized knight.",
                        "Trade knights, leaving Black with doubled c-pawns.",
                        "Advance with tempo by attacking the f6 knight."
                    ],
                    takeaway: "The advanced e5 pawn gains space and restricts Black, but it also becomes a target."
                },
                {
                    "title": "Scotch Gambit",
                    "moves": "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 e5",
                    "tips": [
                        "Open a diagonal for the bishop.",
                        "Attack e5.",
                        "Challenge the center at once.",
                        "Develop instead of taking the pawn back.",
                        "Attack the knight and gain space."
                    ],
                    "takeaway": "Expect a counterattack with d5. Compare development before grabbing a pawn."
                }
            ]
        },
        {
            id: "english-opening",
            title: "English Opening",
            concept: "Influence d5 with the flank pawn and choose a flexible development plan based on Black's response.",
            lines: [
                {
                    title: "King's English – Four Knights Fianchetto",
                    moves: "c4 e5 Nc3 Nf6 Nf3 Nc6 g3 Bc5 d3 d6 Bg2 O-O O-O",
                    tips: [
                        "Control d5 from the flank and keep your d-pawn flexible.",
                        "Develop and reinforce your influence over d5.",
                        "Attack the e5 pawn as you build central control and prepare castling.",
                        "Prepare to develop your bishop on the long diagonal.",
                        "Support c4 and open a path for the other bishop.",
                        "Develop the bishop to influence the long diagonal once the knight moves.",
                        "Secure your king and connect the kingside rook to the center."
                    ],
                    takeaway: "Use flexible development and pressure along the long diagonal before choosing a central or queenside break."
                },
                {
                    title: "Symmetrical – Double Fianchetto",
                    moves: "c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O b3",
                    tips: [
                        "Claim d5 from the flank and leave your central pawns flexible.",
                        "Develop while increasing control over d5.",
                        "Prepare a fianchetto to pressure the center.",
                        "Place the bishop on the long diagonal.",
                        "Develop the knight, control e5 and prepare to castle.",
                        "Put your king behind its pawn shield.",
                        "Prepare a second fianchetto on b2 to pressure the opposite long diagonal."
                    ],
                    takeaway: "The symmetrical opening gives both sides similar options. Well-timed pawn breaks and piece placement matter."
                },
                {
                    "title": "Reversed Sicilian – Early fianchetto",
                    "moves": "c4 e5 g3 Nf6 Bg2 d5 cxd5 Nxd5 Nc3",
                    "tips": [
                        "Fight for d5.",
                        "Prepare a bishop on the long diagonal.",
                        "Aim at d5 and b7.",
                        "Remove the pawn on d5.",
                        "Challenge the centralized knight."
                    ],
                    "takeaway": "Finish development and castle. The bishop on g2 adds pressure to the long diagonal."
                }
            ]
        },
        {
            id: "london-system",
            title: "London System",
            concept: "Build a solid pawn and bishop setup while developing your pieces efficiently.",
            lines: [
                {
                    title: "London with Bd3",
                    moves: "d4 Nf6 Nf3 g6 Bf4 Bg7 e3 d6 Bd3",
                    tips: [
                        "Occupy the center and prepare to develop the queen's bishop.",
                        "Develop the knight to influence e5 and support d4.",
                        "Bring your bishop outside the pawn chain before playing e3.",
                        "Reinforce d4 and open a diagonal for the kingside bishop.",
                        "Develop the bishop toward the kingside, getting ready to castle."
                    ],
                    takeaway: "A well-supported center and active bishops give you a flexible middlegame. Watch Black's central breaks."
                },
                {
                    title: "Poisoned Pawn Variation",
                    moves: "d4 Nf6 Nf3 d5 Bf4 c5 e3 Qb6 Nc3",
                    tips: [
                        "Establish a central pawn and prepare development.",
                        "Develop and reinforce control of e5.",
                        "Develop the queen's bishop before closing the pawn chain.",
                        "Support d4 while freeing the kingside bishop.",
                        "Develop to challenge Black's center. If the queen captures b2, you must calculate the tactical complications."
                    ],
                    takeaway: "The London structure can lead to tactics when Black attacks b2. Active development is important in this particular variation."
                },
                {
                    "title": "London against an early c5",
                    "moves": "d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2",
                    "tips": [
                        "Take space in the center.",
                        "Get the bishop outside the pawn chain.",
                        "Support d4.",
                        "Reinforce d4 and prepare a recapture.",
                        "Develop while keeping the c-pawn free."
                    ],
                    "takeaway": "Meet pressure on b2 carefully and prepare Ngf3 and Bd3."
                }
            ]
        }
    ],
    defenses: [
        {
            id: "sicilian-defense",
            title: "Sicilian Defense",
            concept: "Use an early c-pawn challenge to create an unbalanced center and seek active counterplay.",
            lines: [
                {
                    title: "Najdorf Variation",
                    moves: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7",
                    tips: [
                        "Challenge d4 from the flank and create a different pawn structure from White's.",
                        "Control e5 and free the queen's bishop for later development.",
                        "Exchange your c-pawn for White's d-pawn to get a semi-open c-file.",
                        "Develop your knight and attack e4.",
                        "Control b5 and prepare queenside expansion with b5.",
                        "Control d5 and clear e7 for the dark-squared bishop.",
                        "Develop the bishop and unpin the f6 knight while preparing to castle."
                    ],
                    takeaway: "The Najdorf combines flexible center play with queenside counterplay. Plan carefully against White's kingside activity."
                },
                {
                    title: "Dragon Variation – Classical Setup",
                    moves: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O",
                    tips: [
                        "Put central pressure on d4 with the c-pawn.",
                        "Keep e5 controlled and prepare kingside development.",
                        "Trade for the d-pawn so your rook can later use the semi-open c-file.",
                        "Develop toward the center while threatening the e4 pawn.",
                        "Prepare to develop the bishop on the h8–a1 diagonal.",
                        "Fianchetto the bishop to create long-term pressure on the center and queenside.",
                        "Secure your king before developing the remaining queenside pieces."
                    ],
                    takeaway: "The Dragon bishop and semi-open c-file give you counterplay, but keep an eye on attacks against your king."
                },
                {
                    "title": "Sicilian – Sveshnikov setup",
                    "moves": "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5",
                    "tips": [
                        "Contest d4 from the flank.",
                        "Develop toward d4.",
                        "Exchange the c-pawn for a central pawn.",
                        "Attack e4.",
                        "Drive the knight away from d4."
                    ],
                    "takeaway": "The price of space is the d5 outpost. Plan active play before White can settle there."
                }
            ]
        },
        {
            id: "french-defense",
            title: "French Defense",
            concept: "Establish a strong d5 pawn and challenge White's central pawn chain with timely breaks.",
            lines: [
                {
                    title: "Advance Variation",
                    moves: "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6",
                    tips: [
                        "Prepare d5 while leaving the f8 bishop available for development.",
                        "Challenge White's central e4 pawn directly.",
                        "Attack the base of White's advanced pawn chain on d4.",
                        "Develop and increase pressure on d4.",
                        "Attack b2 and line up the queen against d4 for a possible exchange on c5 or d4."
                    ],
                    takeaway: "Attack d4 and look for a later f6 break when the position permits. The light-squared bishop needs a development plan."
                },
                {
                    title: "Winawer Variation",
                    moves: "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Bd3 Qc7",
                    tips: [
                        "Prepare to challenge White's center with d5.",
                        "Attack e4 and establish your central pawn.",
                        "Pin the c3 knight, increasing pressure on e4.",
                        "Strike at d4 after White advances.",
                        "Trade the pinned knight to create doubled c-pawns and weaken White's queenside structure.",
                        "Develop the knight through e7 and keep f6 free for a future pawn break.",
                        "Place your queen on the c-file, preparing pressure against the c3 pawn and central pawn chain."
                    ],
                    takeaway: "The bishop pair gives White attacking chances, while Black targets the doubled pawns and White's center."
                },
                {
                    "title": "Exchange Variation",
                    "moves": "e4 e6 d4 d5 exd5 exd5 Nf3 Bd6 Bd3 Nf6",
                    "tips": [
                        "Prepare d5.",
                        "Challenge e4.",
                        "Restore the pawn in the center.",
                        "Develop toward h2.",
                        "Cover h5 and prepare castling."
                    ],
                    "takeaway": "The pawn structure is symmetrical. Active development can still create chances."
                }
            ]
        },
        {
            id: "caro-kann-defense",
            title: "Caro-Kann Defense",
            concept: "Build a dependable d5 center and develop the light-squared bishop before blocking it with e6.",
            lines: [
                {
                    title: "Advance Variation – Short System",
                    moves: "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5",
                    tips: [
                        "Prepare to support d5 with the c-pawn.",
                        "Challenge e4 while maintaining a supported central pawn.",
                        "Bring the bishop outside the pawn chain before playing e6.",
                        "Strengthen d5 and free the dark-squared bishop.",
                        "Attack the base of White's pawn chain and create counterplay in the center."
                    ],
                    takeaway: "Your bishop stays active outside the pawn chain. Challenge the e5–d4 chain with c5."
                },
                {
                    title: "Classical Variation",
                    moves: "e4 c6 d4 d5 Nd2 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7",
                    tips: [
                        "Prepare a reliable central pawn challenge.",
                        "Attack e4 with your supported d-pawn.",
                        "Resolve the central tension and clear the diagonal for your bishop.",
                        "Develop the bishop outside the pawn chain while attacking the knight.",
                        "Preserve the bishop on its diagonal when attacked.",
                        "Create a retreat square for the bishop on h7 against h5.",
                        "Develop the queenside knight and prepare to develop the other pieces."
                    ],
                    takeaway: "Develop the light-squared bishop actively and preserve it before completing the rest of your setup."
                },
                {
                    "title": "Exchange Variation – Panov Attack",
                    "moves": "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6",
                    "tips": [
                        "Prepare d5.",
                        "Challenge the center.",
                        "Recapture toward the center.",
                        "Defend d5 with a developing move.",
                        "Reinforce d5 and open the bishop’s diagonal."
                    ],
                    "takeaway": "If White is left with an isolated d-pawn, watch for its advance to d5."
                }
            ]
        },
        {
            id: "slav-defense",
            title: "Slav Defense",
            concept: "Support d5 with the c-pawn while keeping the queen's bishop free to develop.",
            lines: [
                {
                    title: "Czech Variation – Classical System",
                    moves: "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4",
                    tips: [
                        "Meet White's central pawn with one of your own.",
                        "Reinforce d5 and leave the light-squared bishop's diagonal open.",
                        "Develop the knight and reinforce d5.",
                        "Capture on c4 to resolve the central tension and make White spend time recovering the pawn.",
                        "Develop the queen's bishop to an active square outside the pawn chain.",
                        "Reinforce f5 and open a path for the other bishop.",
                        "Develop the bishop with a pin on the c3 knight."
                    ],
                    takeaway: "Yield the temporary extra pawn if needed and use active development while your center stays solid."
                },
                {
                    title: "Exchange Variation – Symmetrical Line",
                    moves: "d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5",
                    tips: [
                        "Occupy d5 to contest White's central space.",
                        "Support d5 against the c4 pawn.",
                        "Restore material and establish a new central d-pawn.",
                        "Develop the kingside knight to defend d5.",
                        "Develop the second knight and control e5.",
                        "Bring your bishop outside the pawn chain before playing e6."
                    ],
                    takeaway: "The symmetrical structure rewards quick development and control of the open c-file."
                },
                {
                    "title": "Quiet Variation",
                    "moves": "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6",
                    "tips": [
                        "Meet d4 with a central pawn.",
                        "Support d5 without locking in the bishop.",
                        "Develop and guard d5.",
                        "Bring the bishop outside the future pawn chain.",
                        "Solidify the center."
                    ],
                    "takeaway": "Develop the remaining pieces and watch for pressure on b7."
                }
            ]
        },
        {
            id: "kings-indian-defense",
            title: "King's Indian Defense",
            concept: "Allow White central space, build a strong kingside fianchetto and then strike at the center.",
            lines: [
                {
                    title: "Orthodox Variation",
                    moves: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5",
                    tips: [
                        "Develop your knight and control e4 without committing a central pawn.",
                        "Prepare the long-diagonal bishop.",
                        "Fianchetto the bishop to pressure White's center.",
                        "Support a future e5 pawn and prepare to challenge White's pawn center.",
                        "Secure your king before opening the center.",
                        "Fight back against White's pawn center by attacking d4."
                    ],
                    takeaway: "White's space advantage comes with targets. An e5 break prepares active central or kingside play."
                },
                {
                    title: "Classical Fianchetto Variation",
                    moves: "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5",
                    tips: [
                        "Develop the knight and challenge e4.",
                        "Prepare to develop your bishop onto the long diagonal.",
                        "Fianchetto and create long-term pressure through the center.",
                        "Castle early to put your king behind its pawn shield.",
                        "Prepare e5 and control a key central square.",
                        "Bring the queenside knight to d7 to support the e5 break.",
                        "Challenge d4 and begin putting pressure on White's central structure."
                    ],
                    takeaway: "Against White's fianchetto, place your pieces actively and fight for the center with e5."
                },
                {
                    "title": "Sämisch Variation",
                    "moves": "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O",
                    "tips": [
                        "Control e4.",
                        "Prepare the fianchetto.",
                        "Aim down the long diagonal.",
                        "Restrain e5.",
                        "Secure the king before challenging the center."
                    ],
                    "takeaway": "White supports e4 with f3. Consider either c5 or e5 to attack the pawn center."
                }
            ]
        },
        {
            id: "scandinavian-defense",
            title: "Scandinavian Defense",
            concept: "Challenge White's e-pawn immediately and seek straightforward development after exchanging central pawns.",
            lines: [
                {
                    title: "Main Line – Mieses Variation",
                    moves: "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6",
                    tips: [
                        "Challenge e4 immediately with your central pawn.",
                        "Recover the pawn with your queen while keeping central influence.",
                        "Move the queen out of attack to a square where it can pressure the c3 knight.",
                        "Develop the knight to contest central squares and prepare castling."
                    ],
                    takeaway: "The queen can become a target for developing moves. Retreat safely and prioritize rapid development."
                },
                {
                    title: "Modern Variation – Gipslis Variation",
                    moves: "e4 d5 exd5 Nf6 d4 Nxd5 Nf3 Bg4",
                    tips: [
                        "Attack White's e4 pawn directly.",
                        "Develop a knight first and target the pawn on d5.",
                        "Recover material with the knight and establish an active central piece.",
                        "Pin the f3 knight to the queen, interfering with White's control of the center."
                    ],
                    takeaway: "Recovering the pawn with a knight saves queen moves and helps you bring pieces into play quickly."
                },
                {
                    "title": "Queen retreat to d6",
                    "moves": "e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 c6",
                    "tips": [
                        "Attack e4.",
                        "Recapture the pawn.",
                        "Keep the queen central, away from the knight.",
                        "Develop and control e4.",
                        "Take b5 away from the knight."
                    ],
                    "takeaway": "Develop the c8-bishop before playing e6 and watch for moves that attack the queen."
                }
            ]
        }
    ]
};
