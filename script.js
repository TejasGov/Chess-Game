const body = document.body;
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const boardElement = document.getElementById('chessboard');
const messageElement = document.getElementById('message');
const gameOverModal = document.getElementById('gameOverModal');
const winnerMessage = document.getElementById('winnerMessage');
const playAgainBtn = document.getElementById('playAgainBtn');

const moveLog = document.getElementById('move-log');
const moveCount = document.getElementById('move-count');
const turnPiece = document.getElementById('turn-piece');
const capturedLists = {
    white: document.getElementById('white-captures'),
    black: document.getElementById('black-captures')
};
const playerInputs = {
    white: document.getElementById('white-name'),
    black: document.getElementById('black-name')
};

let isDarkMode = localStorage.getItem('chess-theme') === 'dark';
function updateTheme() {
    body.classList.toggle('dark-mode', isDarkMode);
    themeToggleBtn.setAttribute('aria-pressed', String(isDarkMode));
    themeToggleBtn.setAttribute('aria-label', isDarkMode ? 'Switch to light mode' : 'Switch to dark mode');
}
updateTheme();
themeToggleBtn.addEventListener('click', () => {
    isDarkMode = !isDarkMode;
    localStorage.setItem('chess-theme', isDarkMode ? 'dark' : 'light');
    updateTheme();
});

const initialBoard = [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
];

let boardState = JSON.parse(JSON.stringify(initialBoard));
let selectedSquare = null;
let currentPlayer = 'white';
let gameOver = false;
let moveHistory = [];
let capturedPieces = { white: [], black: [] };

let hasMoved = {
    'whiteKing': false, 'whiteRookA': false, 'whiteRookH': false,
    'blackKing': false, 'blackRookA': false, 'blackRookH': false
};

const pieceSymbols = {
    r: '♜', n: '♞', b: '♝', q: '♛', k: '♚', p: '♟'
};
const pieceNames = {
    r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king', p: 'pawn'
};

function isWhite(piece) {
    return piece === piece.toUpperCase() && piece !== '';
}

function isBlack(piece) {
    return piece === piece.toLowerCase() && piece !== '';
}

function getPieceColor(piece) {
    if (isWhite(piece)) return 'white';
    if (isBlack(piece)) return 'black';
    return null;
}

function squareName(row, col) {
    return String.fromCharCode(97 + col) + (8 - row);
}

function createPieceElement(piece) {
    const element = document.createElement('span');
    element.classList.add('piece', isWhite(piece) ? 'white-piece' : 'black-piece');
    element.textContent = pieceSymbols[piece.toLowerCase()];
    element.setAttribute('aria-hidden', 'true');
    return element;
}

function renderBoard() {
    boardElement.replaceChildren();
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('button');
            square.type = 'button';
            square.classList.add('square', (row + col) % 2 === 0 ? 'light' : 'dark');
            square.dataset.row = row;
            square.dataset.col = col;
            const piece = boardState[row][col];
            const description = piece ? getPieceColor(piece) + ' ' + pieceNames[piece.toLowerCase()] : 'empty';
            square.setAttribute('aria-label', squareName(row, col) + ', ' + description);
            if (piece) square.appendChild(createPieceElement(piece));
            square.addEventListener('click', handleSquareClick);
            boardElement.appendChild(square);
        }
    }
}

function colorName(color) {
    return color === 'white' ? 'White' : 'Black';
}

function updateMessage(message) {
    messageElement.textContent = message || colorName(currentPlayer) + ' to move';
    turnPiece.classList.toggle('white-avatar', currentPlayer === 'white');
    turnPiece.classList.toggle('black-avatar', currentPlayer === 'black');
    document.querySelectorAll('[data-player]').forEach(player => {
        player.classList.toggle('active-player', !gameOver && player.dataset.player === currentPlayer);
    });
}

function renderLogs() {
    for (const color of ['white', 'black']) {
        const list = capturedLists[color];
        list.replaceChildren();
        if (!capturedPieces[color].length) {
            list.textContent = '—';
        }
        for (const piece of capturedPieces[color]) {
            const item = createPieceElement(piece);
            item.removeAttribute('aria-hidden');
            item.setAttribute('role', 'img');
            item.setAttribute('aria-label', getPieceColor(piece) + ' ' + pieceNames[piece.toLowerCase()]);
            item.title = getPieceColor(piece) + ' ' + pieceNames[piece.toLowerCase()];
            list.appendChild(item);
        }
    }

    moveLog.replaceChildren();
    if (!moveHistory.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-log';
        empty.textContent = 'No moves yet';
        moveLog.appendChild(empty);
    }
    for (let index = 0; index < moveHistory.length; index += 2) {
        const row = document.createElement('div');
        row.className = 'move-row';
        for (const text of [String(index / 2 + 1) + '.', moveHistory[index], moveHistory[index + 1] || '—']) {
            const cell = document.createElement('span');
            cell.textContent = text;
            row.appendChild(cell);
        }
        moveLog.appendChild(row);
    }
    moveCount.textContent = moveHistory.length + (moveHistory.length === 1 ? ' move' : ' moves');
    moveLog.scrollTop = moveLog.scrollHeight;
}

function finishMove(notation, captured) {
    if (captured) capturedPieces[currentPlayer].push(captured);
    const mover = currentPlayer;
    currentPlayer = currentPlayer === 'white' ? 'black' : 'white';
    const inCheck = isKingInCheck(currentPlayer);
    const checkmate = inCheck && !hasLegalMoves(currentPlayer);
    moveHistory.push(notation + (checkmate ? '#' : inCheck ? '+' : ''));
    renderLogs();
    if (checkmate) {
        endGame(mover);
        updateMessage(colorName(currentPlayer) + ' is in checkmate');
    } else {
        updateMessage(inCheck ? colorName(currentPlayer) + ' is in check' : undefined);
    }
}

function isPathClear(fromRow, fromCol, toRow, toCol, board = boardState) {
    const dRow = Math.sign(toRow - fromRow);
    const dCol = Math.sign(toCol - fromCol);
    let r = fromRow + dRow;
    let c = fromCol + dCol;

    while (r !== toRow || c !== toCol) {
        if (board[r][c] !== '') {
            return false;
        }
        r += dRow;
        c += dCol;
    }
    return true;
}

function isValidMove(fromRow, fromCol, toRow, toCol, board = boardState) {
    const piece = board[fromRow][fromCol];
    const targetPiece = board[toRow][toCol];
    const pieceType = piece.toLowerCase();
    const color = getPieceColor(piece);
    const targetColor = getPieceColor(targetPiece);

    if ((fromRow === toRow && fromCol === toCol) || (targetPiece && color === targetColor)) {
        return false;
    }

    if (pieceType === 'p') {
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;
        
        if (fromCol === toCol && toRow === fromRow + direction && board[toRow][toCol] === '') {
            return true;
        }
        if (fromCol === toCol && fromRow === startRow && toRow === fromRow + 2 * direction && board[toRow][toCol] === '' && board[fromRow + direction][fromCol] === '') {
            return true;
        }
        if (Math.abs(fromCol - toCol) === 1 && toRow === fromRow + direction && targetPiece && targetColor !== color) {
            return true;
        }
    }

    if (pieceType === 'r') {
        if (fromRow === toRow || fromCol === toCol) {
            return isPathClear(fromRow, fromCol, toRow, toCol, board);
        }
    }

    if (pieceType === 'n') {
        const dRow = Math.abs(fromRow - toRow);
        const dCol = Math.abs(fromCol - toCol);
        return (dRow === 2 && dCol === 1) || (dRow === 1 && dCol === 2);
    }

    if (pieceType === 'b') {
        if (Math.abs(fromRow - toRow) === Math.abs(fromCol - toCol)) {
            return isPathClear(fromRow, fromCol, toRow, toCol, board);
        }
    }

    if (pieceType === 'q') {
        const isRookMove = (fromRow === toRow || fromCol === toCol);
        const isBishopMove = (Math.abs(fromRow - toRow) === Math.abs(fromCol - toCol));
        if (isRookMove || isBishopMove) {
            return isPathClear(fromRow, fromCol, toRow, toCol, board);
        }
    }

    if (pieceType === 'k') {
        if (Math.abs(fromRow - toRow) <= 1 && Math.abs(fromCol - toCol) <= 1) {
            return true;
        }
    }
    
    return false;
}

function findKing(color, board = boardState) {
    const kingPiece = color === 'white' ? 'K' : 'k';
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (board[r][c] === kingPiece) {
                return {row: r, col: c};
            }
        }
    }
    return null;
}

function isSquareAttacked(row, col, attackerColor, board = boardState) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && getPieceColor(piece) === attackerColor) {
                if (piece.toLowerCase() === 'p') {
                    const direction = attackerColor === 'white' ? -1 : 1;
                    if (row === r + direction && Math.abs(col - c) === 1) return true;
                } else if (isValidMove(r, c, row, col, board)) {
                    return true;
                }
            }
        }
    }
    return false;
}

function isKingInCheck(color, board = boardState) {
    const kingPos = findKing(color, board);
    if (!kingPos) return false;
    const opponentColor = color === 'white' ? 'black' : 'white';
    return isSquareAttacked(kingPos.row, kingPos.col, opponentColor, board);
}

function isCastlingLegal(fromRow, fromCol, toRow, toCol) {
    const color = currentPlayer;
    const kingHasMoved = color === 'white' ? hasMoved.whiteKing : hasMoved.blackKing;
    
    const homeRow = color === 'white' ? 7 : 0;
    const rook = color === 'white' ? 'R' : 'r';
    if (fromRow !== homeRow || toRow !== homeRow || fromCol !== 4 ||
        boardState[homeRow][toCol === 6 ? 7 : 0] !== rook ||
        isKingInCheck(color) || kingHasMoved) {
        return false;
    }
    
    // Queenside (long) castling
    if (fromCol === 4 && toCol === 2) {
        const rookHasMoved = color === 'white' ? hasMoved.whiteRookA : hasMoved.blackRookA;
        if (rookHasMoved) return false;
        if (!isPathClear(fromRow, fromCol, fromRow, 0)) return false;
        if (isSquareAttacked(fromRow, 4, color === 'white' ? 'black' : 'white') ||
            isSquareAttacked(fromRow, 3, color === 'white' ? 'black' : 'white') ||
            isSquareAttacked(fromRow, 2, color === 'white' ? 'black' : 'white')) {
            return false;
        }
        return true;
    }
    
    // Kingside (short) castling
    if (fromCol === 4 && toCol === 6) {
        const rookHasMoved = color === 'white' ? hasMoved.whiteRookH : hasMoved.blackRookH;
        if (rookHasMoved) return false;
        if (!isPathClear(fromRow, fromCol, fromRow, 7)) return false;
        if (isSquareAttacked(fromRow, 4, color === 'white' ? 'black' : 'white') ||
            isSquareAttacked(fromRow, 5, color === 'white' ? 'black' : 'white') ||
            isSquareAttacked(fromRow, 6, color === 'white' ? 'black' : 'white')) {
            return false;
        }
        return true;
    }
    return false;
}

function hasLegalMoves(color) {
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = boardState[r][c];
            if (piece && getPieceColor(piece) === color) {
                const moves = getMovesForPiece(r, c);
                if (moves.length > 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

function getMovesForPiece(row, col) {
    const moves = [];
    const piece = boardState[row][col];
    if (!piece) return moves;

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (boardState[r][c].toLowerCase() !== 'k' && isValidMove(row, col, r, c)) {
                const tempBoard = JSON.parse(JSON.stringify(boardState));
                tempBoard[r][c] = tempBoard[row][col];
                tempBoard[row][col] = '';
                
                if (!isKingInCheck(currentPlayer, tempBoard)) {
                    moves.push({row: r, col: c});
                }
            }
        }
    }
    
    if (piece.toLowerCase() === 'k') {
        if (isCastlingLegal(row, col, row, 2)) {
            moves.push({row: row, col: 2, isCastling: true});
        }
        if (isCastlingLegal(row, col, row, 6)) {
            moves.push({row: row, col: 6, isCastling: true});
        }
    }
    
    return moves;
}

function highlightValidMoves(moves) {
    const allSquares = document.querySelectorAll('.square');
    allSquares.forEach(square => square.classList.remove('valid-move', 'valid-capture', 'castling-move'));
    
    moves.forEach(move => {
        const targetSquare = document.querySelector(`[data-row='${move.row}'][data-col='${move.col}']`);
        if (targetSquare) {
            if (move.isCastling) {
                targetSquare.classList.add('castling-move');
            } else {
                const targetPiece = boardState[move.row][move.col];
                if (targetPiece !== '') {
                    targetSquare.classList.add('valid-capture');
                } else {
                    targetSquare.classList.add('valid-move');
                }
            }
        }
    });
}

function handleCastling(fromRow, fromCol, toCol) {
    const kingRow = fromRow;
    const kingCol = fromCol;
    const rookCol = toCol === 6 ? 7 : 0;
    const newRookCol = toCol === 6 ? 5 : 3;
    
    const kingPiece = boardState[kingRow][kingCol];
    const rookPiece = boardState[kingRow][rookCol];

    boardState[kingRow][toCol] = kingPiece;
    boardState[kingRow][newRookCol] = rookPiece;
    boardState[kingRow][kingCol] = '';
    boardState[kingRow][rookCol] = '';

    if (currentPlayer === 'white') {
        hasMoved.whiteKing = true;
        if (rookCol === 0) hasMoved.whiteRookA = true;
        else hasMoved.whiteRookH = true;
    } else {
        hasMoved.blackKing = true;
        if (rookCol === 0) hasMoved.blackRookA = true;
        else hasMoved.blackRookH = true;
    }
}

function endGame(winnerColor) {
    gameOver = true;
    const winnerName = playerInputs[winnerColor].value.trim() || colorName(winnerColor);
    winnerMessage.textContent = `${winnerName} wins!`;
    gameOverModal.style.display = 'grid';
    playAgainBtn.focus();
    
    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement('div');
        confetti.classList.add('confetti');
        confetti.style.left = `${Math.random() * 100}vw`;
        confetti.style.animationDelay = `${Math.random() * 2}s`;
        confetti.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 50%)`;
        document.body.appendChild(confetti);
    }
}

function resetGame() {
    gameOverModal.style.display = 'none';
    boardState = JSON.parse(JSON.stringify(initialBoard));
    selectedSquare = null;
    currentPlayer = 'white';
    gameOver = false;
    hasMoved = {
        'whiteKing': false, 'whiteRookA': false, 'whiteRookH': false,
        'blackKing': false, 'blackRookA': false, 'blackRookH': false
    };
    document.querySelectorAll('.confetti').forEach(c => c.remove());
    capturedPieces = { white: [], black: [] };
    moveHistory = [];
    updateMessage();
    renderBoard();
    renderLogs();
}
playAgainBtn.addEventListener('click', resetGame);
document.getElementById('new-game-btn').addEventListener('click', resetGame);

function handleSquareClick(event) {
    if (gameOver) return;

    const clickedSquare = event.currentTarget;
    const row = Number(clickedSquare.dataset.row);
    const col = Number(clickedSquare.dataset.col);
    const piece = boardState[row][col];

    if (piece && getPieceColor(piece) === currentPlayer) {
        if (selectedSquare) selectedSquare.classList.remove('selected');
        selectedSquare = clickedSquare;
        selectedSquare.classList.add('selected');
        highlightValidMoves(getMovesForPiece(row, col));
        return;
    }

    if (!selectedSquare) return;
    const fromRow = Number(selectedSquare.dataset.row);
    const fromCol = Number(selectedSquare.dataset.col);
    const movingPiece = boardState[fromRow][fromCol];
    const move = getMovesForPiece(fromRow, fromCol).find(candidate => candidate.row === row && candidate.col === col);

    if (!move) {
        selectedSquare.classList.remove('selected');
        selectedSquare = null;
        highlightValidMoves([]);
        updateMessage('Invalid move. Try again.');
        return;
    }

    if (move.isCastling) {
        handleCastling(fromRow, fromCol, col);
        finishMove(col === 6 ? 'O-O' : 'O-O-O', '');
    } else {
        if (movingPiece.toLowerCase() === 'k') {
            hasMoved[currentPlayer + 'King'] = true;
        } else if (movingPiece.toLowerCase() === 'r' && fromRow === (currentPlayer === 'white' ? 7 : 0)) {
            if (fromCol === 0) hasMoved[currentPlayer + 'RookA'] = true;
            if (fromCol === 7) hasMoved[currentPlayer + 'RookH'] = true;
        }
        boardState[row][col] = movingPiece;
        boardState[fromRow][fromCol] = '';
        const prefix = movingPiece.toLowerCase() === 'p' ? '' : movingPiece.toUpperCase();
        const notation = prefix + squareName(fromRow, fromCol) + (piece ? '×' : '–') + squareName(row, col);
        finishMove(notation, piece);
    }

    selectedSquare = null;
    renderBoard();
}

renderBoard();
renderLogs();
updateMessage();
