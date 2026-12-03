import { GameError, requireTurn, other } from './shared.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export default {
  id: 'tic-tac-toe',
  sanitizeOptions: () => ({}),
  init({ first }) {
    const marks = []; marks[first] = 'X'; marks[other(first)] = 'O';
    return { board: Array(9).fill(null), turn: first, marks, winner: null, line: null, done: false, moves: 0, last: null };
  },
  action(s, idx, a) {
    if (a.type !== 'place') throw new GameError('Unknown move');
    if (s.done) throw new GameError('This round is over');
    requireTurn(s, idx);
    const cell = a.cell;
    if (!Number.isInteger(cell) || cell < 0 || cell > 8) throw new GameError('Pick a square on the board');
    if (s.board[cell] !== null) throw new GameError('That square is taken');
    s.board[cell] = idx; s.moves++; s.last = cell;
    for (const line of LINES) {
      if (line.every((c) => s.board[c] === idx)) { s.winner = idx; s.line = line; s.done = true; return; }
    }
    if (s.moves === 9) { s.done = true; return; }
    s.turn = other(idx);
  },
  view(s, idx) {
    return { board: s.board, turn: s.turn, marks: s.marks, line: s.line, done: s.done, last: s.last, yourTurn: !s.done && s.turn === idx };
  },
  result(s) {
    if (!s.done) return null;
    const scores = [0, 0];
    if (s.winner !== null) scores[s.winner] = 1;
    return { winner: s.winner, draw: s.winner === null, coop: false, scores, summary: { moves: s.moves }, highlights: [{}, {}] };
  },
};
