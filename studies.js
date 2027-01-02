'use strict';

// Each named family is a chapter. Its lines use the same progress and move
// checking as the learning path, with one independently replayable scenario each.
function studyChapters(mode, families, icon) {
    return families.map(family => ({
        title: family.title, icon,
        lessons: family.lines.map((line, index) => ({
            id: mode + '-' + family.id + '-' + index,
            title: line.title,
            family: family.title,
            concept: family.concept,
            exercises: [line]
        }))
    }));
}

const curricula = {
    path: {
        title: 'Learning path',
        description: 'Build from piece movement to tactics, endgames and timed challenges.',
        chapters: ladder
    },
    openings: {
        title: 'Openings',
        description: 'Play White from the starting position. Follow each variation and see how Black responds.',
        chapters: studyChapters('openings', repertoire.openings, 'n')
    },
    defenses: {
        title: 'Defenses',
        description: 'Play Black against common first moves. Practice a different response in each line.',
        chapters: studyChapters('defenses', repertoire.defenses, 'b')
    },
    mates: {
        title: 'Checkmates',
        description: 'Play both sides of eight mating patterns. In longer lines, spot the mistake that lets you finish.',
        chapters: studyChapters('mates', namedMates, 'q')
    }
};

// Compile just the selected line. Move objects supply coordinates for hints
// and a canonical answer even when the notation contains a check or castling.
function startStudy(mode, line, guided) {
    const position = lessonPosition({ position: line.position || '' });
    const sequence = line.moves.trim().split(/\s+/);
    const reply = mode === 'defenses' ? position.move(sequence.shift()) : null;
    const simulation = new Chess(position.fen());
    const moves = sequence.map(san => simulation.move(san, { strict: true }));
    let task;
    for (let i = moves.length - 1; i >= 0; i -= 2) {
        const move = moves[i];
        const hint = line.tips[i / 2];
        const prompt = mode === 'mates' ? (task ? 'Set up the pattern and watch for a mistake.' : 'Deliver checkmate.') : 'Play the next move in this variation.';
        task = {
            answer: move.lan,
            hint, goal: guided ? move.san + ' · ' + hint : prompt,
            explanation: line.takeaway,
            reply: moves[i + 1]?.san, follow: task,
            number: 1 + i / 2
        };
    }
    return { position, task, reply };
}
