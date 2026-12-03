import { GameError, requireTurn, other } from './shared.js';

const ROWS = 6, COLS = 7;
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

function findLine(board, r, c, who) {
  for (const [dr, dc] of DIRS) {
    const cells = [[r, c]];
    for (const sign of [1, -1]) {
      let rr = r + dr * sign, cc = c + dc * sign;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[rr][cc] === who) {
        cells.push([rr, cc]); rr += dr * sign; cc += dc * sign;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

export default {
  id: 'connect-four',
  sanitizeOptions: () => ({}),
  init({ first }) {
    return { board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), turn: first, first, winner: null, line: null, done: false, moves: 0, last: null };
  },
  action(s, idx, a) {
    if (a.type !== 'drop') throw new GameError('Unknown move');
    if (s.done) throw new GameError('This round is over');
    requireTurn(s, idx);
    const col = a.col;
    if (!Number.isInteger(col) || col < 0 || col >= COLS) throw new GameError('Pick a column');
    let row = -1;
    for (let r = ROWS - 1; r >= 0; r--) if (s.board[r][col] === null) { row = r; break; }
    if (row < 0) throw new GameError('That column is full');
    s.board[row][col] = idx; s.moves++; s.last = [row, col];
    const line = findLine(s.board, row, col, idx);
    if (line) { s.winner = idx; s.line = line; s.done = true; return; }
    if (s.moves === ROWS * COLS) { s.done = true; return; }
    s.turn = other(idx);
  },
  view(s, idx) {
    return { board: s.board, turn: s.turn, first: s.first, line: s.line, done: s.done, last: s.last, yourTurn: !s.done && s.turn === idx };
  },
  result(s) {
    if (!s.done) return null;
    const scores = [0, 0];
    if (s.winner !== null) scores[s.winner] = 1;
    return { winner: s.winner, draw: s.winner === null, coop: false, scores, summary: { moves: s.moves }, highlights: [{}, {}] };
  },
};
