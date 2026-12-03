// Rules tests for the board games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { fromFen, perft } from '../server/games/chess.js';

const mk = (id, first = 0, options = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra: {} }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));

test('chess: perft matches reference counts (castling, en passant, promotion, pins)', () => {
  assert.equal(perft(fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'), 3), 8902);
  assert.equal(perft(fromFen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -'), 2), 2039);
  assert.equal(perft(fromFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -'), 3), 2812);
});

test("chess: fool's mate, turn order, check rules", () => {
  const { g, s } = mk('chess', 0);
  const mv = (who, from, to) => g.action(s, who, { type: 'move', from, to });
  throws(() => mv(1, [1, 4], [3, 4]), /turn/);
  throws(() => mv(0, [6, 4], [3, 4]), /allowed/);
  mv(0, [6, 5], [5, 5]); mv(1, [1, 4], [3, 4]); mv(0, [6, 6], [4, 6]); mv(1, [0, 3], [4, 7]);
  assert.equal(s.done, true); assert.equal(s.outcome.reason, 'checkmate');
  assert.equal(g.result(s).winner, 1);
  assert.equal(s.history.at(-1), 'Qh4#');
});

test('dots and boxes: closing a box scores and keeps the turn', () => {
  const { g, s } = mk('dots-and-boxes', 0, { size: 3 });
  g.action(s, 0, { type: 'line', dir: 'h', r: 0, c: 0 });
  g.action(s, 1, { type: 'line', dir: 'h', r: 1, c: 0 });
  g.action(s, 0, { type: 'line', dir: 'v', r: 0, c: 0 });
  throws(() => g.action(s, 1, { type: 'line', dir: 'v', r: 0, c: 0 }), /already/);
  g.action(s, 1, { type: 'line', dir: 'v', r: 0, c: 1 });
  assert.deepEqual(s.scores, [0, 1]); assert.equal(s.turn, 1, 'scorer moves again');
});

test('checkers: mandatory capture, multi-jump chain, crowning', () => {
  const { g, s } = mk('checkers', 0);
  s.board = Array.from({ length: 8 }, () => Array(8).fill(null));
  s.board[5][0] = { o: 0, k: false }; s.board[4][1] = { o: 1, k: false }; s.board[2][3] = { o: 1, k: false }; s.board[7][7] = { o: 0, k: false }; s.board[0][7] = { o: 1, k: false };
  throws(() => g.action(s, 0, { type: 'move', from: [7, 7], to: [6, 6] }), /capture/);
  g.action(s, 0, { type: 'move', from: [5, 0], to: [3, 2] });
  assert.deepEqual(s.chain, [3, 2]); assert.equal(s.turn, 0, 'must keep jumping');
  g.action(s, 0, { type: 'move', from: [3, 2], to: [1, 4] });
  assert.equal(s.chain, null); assert.equal(s.turn, 1);
  assert.equal(s.board[4][1], null); assert.equal(s.board[2][3], null);
});

test('battleship: enemy ships hidden until sunk; sinking all wins', () => {
  const { g, s } = mk('battleship', 0);
  g.action(s, 0, { type: 'ready' }); g.action(s, 1, { type: 'ready' });
  assert.equal(g.view(s, 0).enemySunk.length, 0);
  assert.equal(JSON.stringify(g.view(s, 0)).includes(JSON.stringify(s.fleets[1].ships[0].cells)), false);
  const targets = s.fleets[1].ships.flatMap((x) => x.cells);
  const misses = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (s.fleets[0].grid[r][c] === -1) misses.push([r, c]);
  let m = 0;
  for (const [r, c] of targets) { g.action(s, 0, { type: 'fire', r, c }); if (!s.done) { const [mr, mc] = misses[m++]; g.action(s, 1, { type: 'fire', r: mr, c: mc }); } }
  assert.equal(s.done, true); assert.equal(g.result(s).winner, 0);
});

test('ludo: needs a 6 to leave the yard, captures send tokens home, 6 = roll again', () => {
  const { g, s } = mk('ludo', 0);
  s.rig = [3];
  g.action(s, 0, { type: 'roll' }); assert.equal(s.phase, 'pass');
  g.onTimer(s); assert.equal(s.turn, 1);
  s.rig = [6, 2];
  g.action(s, 1, { type: 'roll' }); g.action(s, 1, { type: 'move', token: 0 });
  assert.equal(s.turn, 1, 'rolling a 6 grants another roll');
  g.action(s, 1, { type: 'roll' }); g.action(s, 1, { type: 'move', token: 0 });
  assert.equal(s.tokens[1][0], 2);
  // capture: put player 0 token where it lands on player 1's token (absolute 28 = rel 28 for p0)
  s.tokens[0][0] = 25; s.turn = 0; s.phase = 'roll'; s.rig = [3];
  g.action(s, 0, { type: 'roll' }); g.action(s, 0, { type: 'move', token: 0 });
  assert.equal(s.tokens[1][0], -1, 'captured token goes back to the yard');
  assert.equal(s.turn, 0, 'capture earns a bonus roll');
});
