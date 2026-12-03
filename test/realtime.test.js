// Rules tests for real-time & drawing games (server-side physics and permissions).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';

const mk = (id, first = 0, options = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra: {} }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));
const tick = (g, s, ms = 33) => { s.last -= ms; g.onTimer(s); };

test('pong: paddle returns the ball, misses score for the other player', () => {
  const { g, s } = mk('pong', 0, { target: 3 });
  s.phase = 'play'; s.ball = { x: 50, y: 140, vx: 0, vy: 80 }; s.paddles = [50, 50]; s.targets = [50, 50];
  for (let i = 0; i < 10; i++) tick(g, s);
  assert.ok(s.ball.vy < 0, 'bounced off the bottom paddle');
  s.ball = { x: 5, y: 140, vx: 0, vy: 80 }; s.paddles = [90, 50]; s.targets = [90, 50];
  for (let i = 0; i < 20; i++) tick(g, s);
  assert.deepEqual(s.scores, [0, 1]); assert.equal(s.phase, 'serve');
  assert.equal(g.action(s, 0, { type: 'paddle', x: 999 }), null); assert.equal(s.targets[0], 89, 'paddle target clamped');
});

test('snake: no reversing, crashing loses the round', () => {
  const { g, s } = mk('snake-battle');
  g.onTimer(s); // ready -> play
  g.action(s, 0, { type: 'dir', d: 'left' }); assert.equal(s.snakes[0].queue.length, 0, 'cannot reverse');
  g.action(s, 0, { type: 'dir', d: 'up' });
  s.snakes[0].body = [[0, 0], [1, 0], [2, 0]]; s.snakes[0].dir = 'left'; s.snakes[0].queue = [];
  s.at = Date.now(); g.onTimer(s);
  assert.equal(s.snakes[0].alive, false); assert.deepEqual(s.wins, [0, 1]); assert.equal(s.phase, 'result');
});

test('whack-a-mole: first whack scores, bombs cost points', () => {
  const { g, s } = mk('whack-a-mole');
  s.moles = [{ hole: 4, kind: 'gold', until: Date.now() + 1000, by: null }, { hole: 2, kind: 'bomb', until: Date.now() + 1000, by: null }];
  g.action(s, 1, { type: 'whack', hole: 4 }); assert.deepEqual(s.scores, [0, 3]);
  s.lastWhack[0] = 0; throws(() => g.action(s, 0, { type: 'whack', hole: 4 }), /Missed/);
  s.lastWhack[0] = 0; g.action(s, 0, { type: 'whack', hole: 2 }); assert.deepEqual(s.scores, [-2, 3]);
});

test('tap challenge: taps are rate-limited by the server', () => {
  const { g, s } = mk('tap-challenge');
  s.phase = 'go'; s.lastAt = [Date.now() - 1000, Date.now() - 1000]; s.deadline = Date.now() + 5000;
  g.action(s, 0, { type: 'taps', n: 500 });
  assert.ok(s.counts[0] <= 19, `capped at a human rate (got ${s.counts[0]})`);
});

test('draw and guess: only the artist draws, the word stays hidden, strokes stream as deltas', () => {
  const { g, s } = mk('draw-and-guess');
  assert.equal(g.view(s, 1).options, null);
  g.action(s, 0, { type: 'choose', i: 1 });
  assert.equal(g.view(s, 1).word, null); assert.match(g.view(s, 1).hint, /^_/);
  throws(() => g.action(s, 1, { type: 'stroke', id: 'a', pts: [[1, 1]] }), /drawing/);
  const ev = g.action(s, 0, { type: 'stroke', id: 'a', pts: [[10, 10], [20, 20]], color: '#F39BBE', w: 6 });
  assert.equal(ev.kind, 'stroke'); assert.equal(ev.pts.length, 2);
  g.action(s, 0, { type: 'stroke', id: 'a', pts: [[30, 30]] });
  assert.equal(s.strokes[0].pts.length, 3);
  throws(() => g.action(s, 0, { type: 'guess', text: 'x' }), /no peeking/);
  g.action(s, 1, { type: 'guess', text: s.word });
  assert.equal(s.phase, 'reveal'); assert.equal(s.team, 3);
  assert.ok(GAMES['draw-and-guess'].stream.includes('stroke'));
});

test('finish my drawing & describe and draw: hidden prompts, turn-taking, ratings', () => {
  let { g, s } = mk('finish-my-drawing');
  assert.equal(g.view(s, 1).prompt, null); assert.ok(g.view(s, 0).prompt);
  throws(() => g.action(s, 1, { type: 'stroke', id: 'x', pts: [[1, 1]] }), /drawing/);
  g.action(s, 0, { type: 'stroke', id: 'x', pts: [[1, 1]] }); g.action(s, 0, { type: 'done' });
  g.action(s, 1, { type: 'stroke', id: 'y', pts: [[2, 2]] }); g.action(s, 1, { type: 'undo' });
  assert.equal(s.strokes.length, 1, 'undo only removes your own half');
  g.action(s, 1, { type: 'done' });
  g.action(s, 0, { type: 'rate', stars: 3 }); g.action(s, 1, { type: 'rate', stars: 2 });
  assert.equal(s.stars, 2.5);
  ({ g, s } = mk('describe-and-draw'));
  assert.equal(g.view(s, 1).scene, null); assert.ok(g.view(s, 0).scene.length >= 3);
  g.action(s, 0, { type: 'say', text: 'A big pink heart top left' });
  throws(() => g.action(s, 0, { type: 'stroke', id: 'z', pts: [[1, 1]] }), /drawing/);
  g.action(s, 1, { type: 'done' });
  assert.ok(g.view(s, 1).scene, 'scene revealed for comparison');
  g.action(s, 0, { type: 'rate', stars: 2 }); assert.equal(s.stars, 2);
});
