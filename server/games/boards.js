// Board games: Dots and Boxes, Four in a Row, Checkers, Battleship, Ludo.
import { GameError, other, requireTurn } from './shared.js';
import { makeConnect } from './connect-four.js';
import { randInt } from '../util.js';

const versus = (scores, summary = {}, winner) => {
  const [a, b] = scores;
  const w = winner !== undefined ? winner : a === b ? null : a > b ? 0 : 1;
  return { winner: w, draw: w === null, coop: false, scores, summary, highlights: [{}, {}] };
};

// ======================= Dots and Boxes =======================
const dots = {
  id: 'dots-and-boxes',
  sanitizeOptions: (o = {}) => ({ size: [3, 4, 5].includes(o.size) ? o.size : 4 }),
  init: ({ first, options }) => {
    const n = options.size;
    return { n, h: Array.from({ length: n + 1 }, () => Array(n).fill(null)), v: Array.from({ length: n }, () => Array(n + 1).fill(null)), boxes: Array.from({ length: n }, () => Array(n).fill(null)), turn: first, scores: [0, 0], last: null, done: false };
  },
  action(s, idx, a) {
    if (a.type !== 'line') throw new GameError('Unknown move');
    if (s.done) throw new GameError('The board is full');
    requireTurn(s, idx);
    const { n } = s; const { dir, r, c } = a;
    const grid = dir === 'h' ? s.h : dir === 'v' ? s.v : null;
    if (!grid || !Number.isInteger(r) || !Number.isInteger(c) || !grid[r] || grid[r][c] === undefined) throw new GameError('Pick a line between two dots');
    if (grid[r][c] !== null) throw new GameError('That line is already drawn');
    grid[r][c] = idx; s.last = { dir, r, c };
    const closed = (br, bc) => br >= 0 && bc >= 0 && br < n && bc < n && s.boxes[br][bc] === null && s.h[br][bc] !== null && s.h[br + 1][bc] !== null && s.v[br][bc] !== null && s.v[br][bc + 1] !== null;
    const cand = dir === 'h' ? [[r - 1, c], [r, c]] : [[r, c - 1], [r, c]];
    let gained = 0;
    for (const [br, bc] of cand) if (closed(br, bc)) { s.boxes[br][bc] = idx; s.scores[idx]++; gained++; }
    if (s.scores[0] + s.scores[1] === n * n) { s.done = true; return; }
    if (!gained) s.turn = other(idx); // closing a box earns another line
  },
  view: (s, idx) => ({ n: s.n, h: s.h, v: s.v, boxes: s.boxes, turn: s.turn, yourTurn: !s.done && s.turn === idx, scores: s.scores, last: s.last, done: s.done }),
  result: (s) => (s.done ? versus(s.scores) : null),
};

// ======================= Checkers (English draughts) =======================
// Player 0 starts at the bottom (rows 5-7) moving up; captures are mandatory; multi-jumps continue.
const DIRS = { 0: [[-1, -1], [-1, 1]], 1: [[1, -1], [1, 1]] };
function checkerMoves(s, who, onlyFrom) {
  const caps = [], steps = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = s.board[r][c];
    if (!p || p.o !== who) continue;
    if (onlyFrom && (onlyFrom[0] !== r || onlyFrom[1] !== c)) continue;
    const dirs = p.k ? [...DIRS[0], ...DIRS[1]] : DIRS[who === s.bottom ? 0 : 1];
    for (const [dr, dc] of dirs) {
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && s.board[r1][c1] && s.board[r1][c1].o !== who && !s.board[r2][c2]) caps.push({ from: [r, c], to: [r2, c2], cap: [r1, c1] });
      if (r1 >= 0 && r1 < 8 && c1 >= 0 && c1 < 8 && !s.board[r1][c1]) steps.push({ from: [r, c], to: [r1, c1] });
    }
  }
  return caps.length ? caps : onlyFrom ? [] : steps;
}
const checkers = {
  id: 'checkers',
  sanitizeOptions: () => ({}),
  init({ first }) {
    const board = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => ((r + c) % 2 === 1 && (r < 3 || r > 4) ? { o: r > 4 ? first : other(first), k: false } : null)));
    return { board, turn: first, bottom: first, chain: null, quiet: 0, last: null, done: false, winner: null, counts: [12, 12] };
  },
  action(s, idx, a) {
    if (a.type !== 'move') throw new GameError('Unknown move');
    if (s.done) throw new GameError('The game is over');
    requireTurn(s, idx);
    const legal = checkerMoves(s, idx, s.chain);
    const m = legal.find((x) => x.from[0] === a.from?.[0] && x.from[1] === a.from?.[1] && x.to[0] === a.to?.[0] && x.to[1] === a.to?.[1]);
    if (!m) throw new GameError(legal.some((x) => x.cap) ? 'You must capture when you can! ⚔️' : 'That move isn\'t allowed');
    const p = s.board[m.from[0]][m.from[1]];
    s.board[m.to[0]][m.to[1]] = p; s.board[m.from[0]][m.from[1]] = null;
    s.last = { from: m.from, to: m.to };
    let crowned = false;
    const farRow = idx === s.bottom ? 0 : 7;
    if (!p.k && m.to[0] === farRow) { p.k = true; crowned = true; }
    if (m.cap) { s.board[m.cap[0]][m.cap[1]] = null; s.quiet = 0; } else s.quiet++;
    if (m.cap && !crowned && checkerMoves(s, idx, m.to).length) { s.chain = m.to; return; } // keep jumping
    s.chain = null;
    const opp = other(idx);
    s.counts = [0, 1].map((w) => s.board.flat().filter((x) => x && x.o === w).length);
    if (!s.counts[opp] || !checkerMoves(s, opp, null).length) { s.done = true; s.winner = idx; return; }
    if (s.quiet >= 80) { s.done = true; s.winner = null; return; }
    s.turn = opp;
  },
  view(s, idx) {
    // Players with the 1-direction pieces see the board flipped client-side; legal moves are given for highlighting.
    const legal = !s.done && s.turn === idx ? checkerMoves(s, idx, s.chain) : [];
    return { board: s.board, turn: s.turn, yourTurn: !s.done && s.turn === idx, bottom: s.bottom, flip: idx !== s.bottom, legal, chain: s.chain, last: s.last, counts: s.counts, done: s.done };
  },
  result: (s) => (s.done ? versus([12 - s.counts[1], 12 - s.counts[0]], {}, s.winner) : null),
};

// ======================= Battleship =======================
const FLEET = [4, 3, 3, 2, 2];
const SIZE = 8;
function randomFleet() {
  for (;;) {
    const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(-1));
    const ships = [];
    let ok = true;
    for (const [i, len] of FLEET.entries()) {
      let placed = false;
      for (let t = 0; t < 200 && !placed; t++) {
        const horiz = randInt(2) === 0;
        const r = randInt(horiz ? SIZE : SIZE - len + 1), c = randInt(horiz ? SIZE - len + 1 : SIZE);
        const cells = Array.from({ length: len }, (_, k) => (horiz ? [r, c + k] : [r + k, c]));
        // keep a one-cell gap between ships
        if (cells.every(([rr, cc]) => [-1, 0, 1].every((dr) => [-1, 0, 1].every((dc) => { const y = rr + dr, x = cc + dc; return y < 0 || x < 0 || y >= SIZE || x >= SIZE || grid[y][x] === -1; })))) {
          cells.forEach(([rr, cc]) => { grid[rr][cc] = i; }); ships.push({ len, cells, hits: 0 }); placed = true;
        }
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return { grid, ships };
  }
}
const battleship = {
  id: 'battleship',
  sanitizeOptions: () => ({}),
  init: ({ first }) => ({ fleets: [randomFleet(), randomFleet()], shots: [[], []], ready: [false, false], phase: 'setup', turn: first, done: false, winner: null }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The battle is over');
    if (a.type === 'shuffle') { if (s.phase !== 'setup' || s.ready[idx]) throw new GameError('Your fleet is locked in'); s.fleets[idx] = randomFleet(); return; }
    if (a.type === 'ready') { if (s.phase !== 'setup') throw new GameError('The battle has started'); s.ready[idx] = true; if (s.ready[0] && s.ready[1]) s.phase = 'battle'; return; }
    if (a.type !== 'fire') throw new GameError('Unknown move');
    if (s.phase !== 'battle') throw new GameError('Waiting for both fleets');
    requireTurn(s, idx);
    const { r, c } = a;
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || c < 0 || r >= SIZE || c >= SIZE) throw new GameError('Aim inside the grid');
    if (s.shots[idx].some((x) => x.r === r && x.c === c)) throw new GameError('You already fired there');
    const target = s.fleets[other(idx)];
    const shipIdx = target.grid[r][c];
    const shot = { r, c, hit: shipIdx >= 0, sunk: false };
    if (shot.hit) {
      const ship = target.ships[shipIdx]; ship.hits++;
      if (ship.hits === ship.len) { shot.sunk = true; ship.sunk = true; }
      if (target.ships.every((x) => x.sunk)) { s.shots[idx].push(shot); s.done = true; s.winner = idx; return; }
    }
    s.shots[idx].push(shot);
    s.turn = other(idx);
  },
  view(s, idx) {
    const opp = other(idx);
    const mine = s.fleets[idx], theirs = s.fleets[opp];
    return {
      phase: s.phase, ready: s.ready, turn: s.turn, yourTurn: s.phase === 'battle' && !s.done && s.turn === idx, done: s.done, size: SIZE,
      myShips: mine.ships.map((x) => ({ cells: x.cells, sunk: !!x.sunk })), incoming: s.shots[opp], myShots: s.shots[idx],
      // Only reveal enemy ships once sunk (or after the game).
      enemySunk: theirs.ships.filter((x) => x.sunk || s.done).map((x) => ({ cells: x.cells, sunk: !!x.sunk })),
      fleetLeft: [mine.ships.filter((x) => !x.sunk).length, theirs.ships.filter((x) => !x.sunk).length],
    };
  },
  result: (s) => (s.done ? versus([0, 1].map((p) => s.fleets[other(p)].ships.filter((x) => x.sunk).length), {}, s.winner) : null),
};

// ======================= Ludo (2 players, opposite corners) =======================
// Token position: -1 yard · 0..50 main track (relative to own start) · 51..55 home column · 56 home.
const START = [0, 26];
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const absPos = (who, rel) => (rel >= 0 && rel <= 50 ? (START[who] + rel) % 52 : null);
function ludoMoves(s, who, roll) {
  return s.tokens[who].map((rel, t) => {
    if (rel === 56) return null;
    if (rel === -1) return roll === 6 ? t : null;
    return rel + roll <= 56 ? t : null;
  }).filter((t) => t !== null);
}
const ludo = {
  id: 'ludo',
  realtime: true,
  sanitizeOptions: () => ({}),
  init: ({ first }) => ({ tokens: [[-1, -1, -1, -1], [-1, -1, -1, -1]], turn: first, phase: 'roll', roll: null, sixes: 0, movable: [], log: [], done: false, winner: null, passAt: null }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    requireTurn(s, idx);
    if (a.type === 'roll') {
      if (s.phase !== 'roll') throw new GameError('Move a token first');
      const roll = s.rig?.length ? s.rig.shift() : randInt(6) + 1;
      s.roll = roll; s.sixes = roll === 6 ? s.sixes + 1 : 0;
      if (s.sixes === 3) { s.log.push({ who: idx, text: 'rolled three 6s — turn lost' }); s.sixes = 0; s.phase = 'pass'; s.passAt = Date.now() + 1200; s.movable = []; return; }
      s.movable = ludoMoves(s, idx, roll);
      if (!s.movable.length) { s.phase = 'pass'; s.passAt = Date.now() + 1200; return; }
      s.phase = 'move'; return;
    }
    if (a.type === 'move') {
      if (s.phase !== 'move') throw new GameError('Roll the dice first 🎲');
      if (!s.movable.includes(a.token)) throw new GameError('That token can\'t move');
      const tk = s.tokens[idx];
      tk[a.token] = tk[a.token] === -1 ? 0 : tk[a.token] + s.roll;
      let bonus = s.roll === 6;
      const ab = absPos(idx, tk[a.token]);
      if (ab !== null && !SAFE.has(ab)) {
        const opp = other(idx);
        s.tokens[opp].forEach((rel, t) => { if (absPos(opp, rel) === ab) { s.tokens[opp][t] = -1; bonus = true; s.log.push({ who: idx, text: 'captured a token! ⚔️' }); } });
      }
      if (tk[a.token] === 56) { bonus = true; s.log.push({ who: idx, text: 'brought a token home 🏠' }); }
      s.log = s.log.slice(-5);
      if (tk.every((x) => x === 56)) { s.done = true; s.winner = idx; return; }
      s.movable = []; s.phase = 'roll';
      if (!bonus) { s.turn = other(idx); s.sixes = 0; }
      return;
    }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'pass' ? s.passAt : null),
  onTimer(s) { if (s.phase === 'pass') { s.phase = 'roll'; s.turn = other(s.turn); s.sixes = 0; s.movable = []; } },
  onResume(s) { if (s.phase === 'pass') s.passAt = Date.now() + 1200; },
  view: (s, idx) => ({ tokens: s.tokens, turn: s.turn, yourTurn: !s.done && s.turn === idx, phase: s.phase, roll: s.roll, movable: s.turn === idx ? s.movable : [], log: s.log, done: s.done, me: idx }),
  result: (s) => (s.done ? versus(s.tokens.map((tk) => tk.filter((x) => x === 56).length), {}, s.winner) : null),
};

export default [dots, checkers, battleship, ludo, makeConnect({ id: 'four-in-a-row', ROWS: 7, COLS: 9 })];
export { checkerMoves, START as LUDO_START };
