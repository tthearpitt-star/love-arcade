// Chess with complete rules: castling, en passant, promotion, check, checkmate,
// stalemate, insufficient material, 50-move rule and threefold repetition.
// Board: 8×8 array, row 0 = rank 8. Pieces: 'wK','wQ','wR','wB','wN','wP' / 'b…'.
import { GameError, other } from './shared.js';

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const sq = (r, c) => 'abcdefgh'[c] + (8 - r);

export function fromFen(fen) {
  const [rows, turn, castle, ep] = fen.split(' ');
  const board = rows.split('/').map((row) => {
    const out = [];
    for (const ch of row) {
      if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(null);
      else out.push((ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase());
    }
    return out;
  });
  const epSq = ep && ep !== '-' ? [8 - +ep[1], 'abcdefgh'.indexOf(ep[0])] : null;
  return { board, turn: turn || 'w', castle: castle === '-' ? '' : castle || 'KQkq', ep: epSq, half: 0 };
}

export function attacked(board, r, c, by) {
  const pawnDir = by === 'w' ? 1 : -1; // a white pawn attacks from the row below (r+1)
  for (const dc of [-1, 1]) { const rr = r + pawnDir, cc = c + dc; if (inB(rr, cc) && board[rr][cc] === by + 'P') return true; }
  for (const [dr, dc] of KN) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && board[rr][cc] === by + 'N') return true; }
  for (const [dr, dc] of KG) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && board[rr][cc] === by + 'K') return true; }
  for (const [dirs, kinds] of [[DIAG, 'BQ'], [ORTH, 'RQ']]) {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (inB(rr, cc)) { const p = board[rr][cc]; if (p) { if (p[0] === by && kinds.includes(p[1])) return true; break; } rr += dr; cc += dc; }
    }
  }
  return false;
}

const kingPos = (board, color) => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c] === color + 'K') return [r, c]; return null; };
export const inCheck = (pos, color) => { const k = kingPos(pos.board, color); return !!k && attacked(pos.board, k[0], k[1], color === 'w' ? 'b' : 'w'); };

function pseudo(pos) {
  const { board, turn: me } = pos;
  const opp = me === 'w' ? 'b' : 'w';
  const moves = [];
  const add = (fr, fc, tr, tc, extra = {}) => {
    const promoRow = me === 'w' ? 0 : 7;
    if (board[fr][fc][1] === 'P' && tr === promoRow) for (const p of 'QRBN') moves.push({ from: [fr, fc], to: [tr, tc], promo: p, ...extra });
    else moves.push({ from: [fr, fc], to: [tr, tc], ...extra });
  };
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (!p || p[0] !== me) continue;
    const t = p[1];
    if (t === 'P') {
      const d = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1;
      if (inB(r + d, c) && !board[r + d][c]) {
        add(r, c, r + d, c);
        if (r === start && !board[r + 2 * d][c]) add(r, c, r + 2 * d, c, { double: true });
      }
      for (const dc of [-1, 1]) {
        const rr = r + d, cc = c + dc;
        if (!inB(rr, cc)) continue;
        if (board[rr][cc] && board[rr][cc][0] === opp) add(r, c, rr, cc);
        else if (pos.ep && pos.ep[0] === rr && pos.ep[1] === cc) add(r, c, rr, cc, { ep: true });
      }
    } else if (t === 'N' || t === 'K') {
      for (const [dr, dc] of t === 'N' ? KN : KG) {
        const rr = r + dr, cc = c + dc;
        if (inB(rr, cc) && (!board[rr][cc] || board[rr][cc][0] === opp)) add(r, c, rr, cc);
      }
      if (t === 'K') {
        const row = me === 'w' ? 7 : 0;
        const [kS, qS] = me === 'w' ? ['K', 'Q'] : ['k', 'q'];
        if (r === row && c === 4 && !attacked(board, row, 4, opp)) {
          if (pos.castle.includes(kS) && board[row][7] === me + 'R' && !board[row][5] && !board[row][6] && !attacked(board, row, 5, opp) && !attacked(board, row, 6, opp)) add(r, c, row, 6, { castle: 'K' });
          if (pos.castle.includes(qS) && board[row][0] === me + 'R' && !board[row][1] && !board[row][2] && !board[row][3] && !attacked(board, row, 3, opp) && !attacked(board, row, 2, opp)) add(r, c, row, 2, { castle: 'Q' });
        }
      }
    } else {
      const dirs = t === 'B' ? DIAG : t === 'R' ? ORTH : [...DIAG, ...ORTH];
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (inB(rr, cc)) {
          if (!board[rr][cc]) add(r, c, rr, cc);
          else { if (board[rr][cc][0] === opp) add(r, c, rr, cc); break; }
          rr += dr; cc += dc;
        }
      }
    }
  }
  return moves;
}

export function apply(pos, m) {
  const board = pos.board.map((row) => row.slice());
  const [fr, fc] = m.from, [tr, tc] = m.to;
  const piece = board[fr][fc];
  const me = piece[0];
  let captured = board[tr][tc];
  board[tr][tc] = m.promo ? me + m.promo : piece;
  board[fr][fc] = null;
  if (m.ep) { captured = board[fr][tc]; board[fr][tc] = null; }
  if (m.castle === 'K') { board[tr][5] = board[tr][7]; board[tr][7] = null; }
  if (m.castle === 'Q') { board[tr][3] = board[tr][0]; board[tr][0] = null; }
  let castle = pos.castle;
  const strip = (chars) => { for (const ch of chars) castle = castle.replace(ch, ''); };
  if (piece[1] === 'K') strip(me === 'w' ? 'KQ' : 'kq');
  for (const [r, c, ch] of [[7, 0, 'Q'], [7, 7, 'K'], [0, 0, 'q'], [0, 7, 'k']]) if ((fr === r && fc === c) || (tr === r && tc === c)) strip(ch);
  return {
    board, turn: me === 'w' ? 'b' : 'w', castle,
    ep: m.double ? [(fr + tr) / 2, fc] : null,
    half: piece[1] === 'P' || captured ? 0 : pos.half + 1,
    captured,
  };
}

export function legalMoves(pos) {
  return pseudo(pos).filter((m) => !inCheck(apply(pos, m), pos.turn));
}

export function perft(pos, depth) {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of legalMoves(pos)) n += perft(apply(pos, m), depth - 1);
  return n;
}

const posKey = (p) => p.board.map((r) => r.map((x) => x || '.').join('')).join('/') + p.turn + p.castle + (p.ep ? p.ep.join() : '');

function insufficient(board) {
  const pieces = board.flat().filter(Boolean).filter((p) => p[1] !== 'K');
  if (!pieces.length) return true;
  return pieces.length === 1 && (pieces[0][1] === 'B' || pieces[0][1] === 'N');
}

function san(pos, m, legal, after) {
  const piece = pos.board[m.from[0]][m.from[1]];
  if (m.castle) return m.castle === 'K' ? 'O-O' : 'O-O-O';
  const capture = pos.board[m.to[0]][m.to[1]] || m.ep;
  let s = '';
  if (piece[1] === 'P') s = (capture ? 'abcdefgh'[m.from[1]] + 'x' : '') + sq(...m.to) + (m.promo ? '=' + m.promo : '');
  else {
    const twins = legal.filter((o) => o !== m && pos.board[o.from[0]][o.from[1]] === piece && o.to[0] === m.to[0] && o.to[1] === m.to[1]);
    const dis = twins.length ? (twins.some((o) => o.from[1] === m.from[1]) ? sq(...m.from)[1] : 'abcdefgh'[m.from[1]]) : '';
    s = piece[1] + dis + (capture ? 'x' : '') + sq(...m.to);
  }
  const mate = legalMoves(after).length === 0 && inCheck(after, after.turn);
  return s + (mate ? '#' : inCheck(after, after.turn) ? '+' : '');
}

export default {
  id: 'chess',
  sanitizeOptions: () => ({}),
  init({ first }) {
    const pos = fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
    const colors = []; colors[first] = 'w'; colors[other(first)] = 'b';
    return { pos, colors, history: [], reps: { [posKey(pos)]: 1 }, last: null, captured: { w: [], b: [] }, done: false, outcome: null, drawOffer: null };
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    const color = s.colors[idx];
    if (a.type === 'resign') { s.done = true; s.outcome = { winner: other(idx), reason: 'resignation' }; return; }
    if (a.type === 'offerDraw') { s.drawOffer = idx; return; }
    if (a.type === 'acceptDraw') {
      if (s.drawOffer === null || s.drawOffer === idx) throw new GameError('No draw offer to accept');
      s.done = true; s.outcome = { winner: null, reason: 'agreement' }; return;
    }
    if (a.type === 'declineDraw') { s.drawOffer = null; return; }
    if (a.type !== 'move') throw new GameError('Unknown move');
    if (s.pos.turn !== color) throw new GameError("It's not your turn yet ⏳", 'not_your_turn');
    const legal = legalMoves(s.pos);
    const ok = (p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n < 8);
    if (!ok(a.from) || !ok(a.to)) throw new GameError('Pick a square');
    const cands = legal.filter((m) => m.from[0] === a.from[0] && m.from[1] === a.from[1] && m.to[0] === a.to[0] && m.to[1] === a.to[1]);
    if (!cands.length) throw new GameError(inCheck(s.pos, color) ? 'You must get out of check! ♚' : 'That move isn\'t allowed');
    const m = cands.length > 1 ? cands.find((x) => x.promo === (a.promo || 'Q')) : cands[0];
    if (!m) throw new GameError('Choose a promotion piece');
    const after = apply(s.pos, m);
    s.history.push(san(s.pos, m, legal, after));
    if (after.captured) s.captured[color].push(after.captured);
    delete after.captured;
    s.pos = after; s.last = { from: m.from, to: m.to }; s.drawOffer = null;
    const key = posKey(after); s.reps[key] = (s.reps[key] || 0) + 1;
    const replies = legalMoves(after);
    const oppIdx = other(idx);
    if (!replies.length) { s.done = true; s.outcome = inCheck(after, after.turn) ? { winner: idx, reason: 'checkmate' } : { winner: null, reason: 'stalemate' }; }
    else if (insufficient(after.board)) { s.done = true; s.outcome = { winner: null, reason: 'insufficient material' }; }
    else if (after.half >= 100) { s.done = true; s.outcome = { winner: null, reason: '50-move rule' }; }
    else if (s.reps[key] >= 3) { s.done = true; s.outcome = { winner: null, reason: 'threefold repetition' }; }
    void oppIdx;
  },
  view(s, idx) {
    const color = s.colors[idx];
    const myTurn = !s.done && s.pos.turn === color;
    return {
      board: s.pos.board, color, turnColor: s.pos.turn, turn: s.colors.indexOf(s.pos.turn), yourTurn: myTurn,
      legal: myTurn ? legalMoves(s.pos).map((m) => ({ from: m.from, to: m.to, promo: m.promo || null })) : [],
      check: inCheck(s.pos, s.pos.turn), last: s.last, history: s.history, captured: s.captured, done: s.done, outcome: s.outcome,
      drawOffer: s.drawOffer === null ? null : s.drawOffer === idx ? 'sent' : 'received',
    };
  },
  result(s) {
    if (!s.done) return null;
    const w = s.outcome.winner;
    const scores = [0, 0]; if (w !== null) scores[w] = 1;
    return { winner: w, draw: w === null, coop: false, scores, summary: { reason: s.outcome.reason, moves: s.history }, highlights: [{}, {}] };
  },
};
