'use strict';

const pieceMaterials = {
    classic: 'Boxwood & ebony',
    modern: 'Frosted glass',
    gothic: 'Limestone & slate',
    soviet: 'Birch & lacquer',
    indian: 'Jade & onyx',
    italian: 'Brass & walnut'
};

// All pieces share a 256px transparent canvas and a baseline at y=240.
// Preserve the padding when scaling so pawns stay shorter than the back rank.
function pieceSource(design, color, type) {
    return 'pieces/' + design + '/' + color + type + '.webp';
}
