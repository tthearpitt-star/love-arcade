// Rules tests for the no-typing batch (Whodunit, riddles, Fact or Fake, etc.).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { GAME_MAP, LIVE_GAMES } from '../public/js/shared/catalog.js';
import { reversiMoves } from '../server/games/notype.js';

const mk = (id, first = 0, options = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra: {} }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));
const NEW = ['whodunit', 'mystery-riddles', 'riddle-rush', 'fact-or-fake', 'odd-one-out', 'higher-lower', 'reversi', 'never-have-i-ever', 'hot-takes', 'love-dice'];

test('no-typing batch: registered, live, with rules', () => {
  for (const id of NEW) { assert.ok(GAMES[id], id); assert.ok(GAME_MAP[id]?.live, id); assert.ok(GAME_MAP[id].rules.length >= 3, id); }
  assert.equal(LIVE_GAMES.length, Object.keys(GAMES).length);
});

test('whodunit: every generated case has exactly one suspect matching all clues', () => {
  for (let k = 0; k < 200; k++) {
    const { g, s } = mk('whodunit', 0, { cases: 1 });
    const c = s.case;
    assert.equal(c.suspects.length, 5); assert.ok(c.clues.length >= 2 && c.clues.length <= 8, `clues ${c.clues.length}`);
    const sigs = new Set(c.suspects.map((p) => p.traits.map((t) => t[0]).join()));
    assert.equal(sigs.size, 5, 'suspects are distinguishable');
    const fits = (t, cl) => (cl.yes ? t[cl.k] === cl.v : t[cl.k] !== cl.v);
    const matching = c.raw.traits.map((t, i) => (c.raw.clues.every((cl) => fits(t, cl)) ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(matching, [c.culprit], 'only the culprit fits every clue');
    assert.ok(c.raw.clues.every((cl, j) => c.raw.traits.some((t, i) => i !== c.culprit && !fits(t, cl) && c.raw.clues.slice(0, j).every((p) => fits(t, p)))), 'every clue rules someone out');
    assert.equal(g.view(s, 0).solution, null, 'culprit hidden while investigating');
    assert.equal(JSON.stringify(g.view(s, 1)).includes('"culprit"'), false);
  }
});

test('whodunit: clues unlock over time, accusations hidden, earlier correct accusations score more', () => {
  const { g, s } = mk('whodunit', 0, { cases: 3 });
  const culprit = s.case.culprit, total = s.case.clues.length;
  assert.equal(g.view(s, 0).clues.length, 1);
  g.action(s, 1, { type: 'clue' }); assert.equal(g.view(s, 0).clues.length, 2, 'either player can open the next clue');
  g.action(s, 0, { type: 'accuse', suspect: culprit });
  throws(() => g.action(s, 0, { type: 'accuse', suspect: culprit }), /already/);
  assert.equal(g.view(s, 1).partnerAccused, true); assert.equal(g.view(s, 1).myAccuse, null);
  s.clueAt = Date.now(); g.onTimer(s);
  g.action(s, 1, { type: 'accuse', suspect: (culprit + 1) % 5 });
  assert.equal(s.phase, 'solved');
  assert.equal(s.points[0], 10 + 3 * (total - 2)); assert.equal(s.points[1], 0);
  assert.equal(g.view(s, 1).solution.culprit, culprit);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  assert.equal(s.n, 1); assert.equal(s.phase, 'investigate');
  // time runs out: anyone who didn't accuse scores nothing
  s.shown = s.case.clues.length; s.endAt = Date.now(); g.onTimer(s);
  assert.equal(s.phase, 'solved'); assert.deepEqual(s.points, [0, 0]);
});

test('multiple-choice games: options shuffled, answer hidden, speed bonus, explanations on reveal', () => {
  for (const id of ['mystery-riddles', 'riddle-rush', 'fact-or-fake']) {
    const { g, s } = mk(id, 0);
    const v = g.view(s, 0);
    assert.ok(v.options.length >= 2); assert.equal(v.reveal, null); assert.equal(v.correct, undefined);
    g.action(s, 1, { type: 'pick', choice: 0 });
    throws(() => g.action(s, 1, { type: 'pick', choice: 1 }), /already/);
    g.action(s, 0, { type: 'pick', choice: 1 });
    const r = g.view(s, 0).reveal;
    assert.ok(r && Number.isInteger(r.correct)); assert.deepEqual(r.picks, [1, 0]);
    if (r.correct === 1) assert.ok(s.scores[0] >= 10 && s.scores[1] === 0);
    else if (r.correct === 0) assert.ok(s.scores[1] >= 10 && s.scores[0] === 0);
    else assert.deepEqual(s.scores, [0, 0]);
    if (id !== 'riddle-rush') assert.ok(r.why, `${id} explains the answer`);
  }
  const { g, s } = mk('fact-or-fake');
  assert.deepEqual(g.view(s, 0).options, ['✅ Fact', '❌ Fake'], 'fact/fake buttons stay in order');
});

test('never have I ever & hot takes: hidden until both answer, sync scoring', () => {
  let { g, s } = mk('never-have-i-ever', 0, { count: 8 });
  g.action(s, 0, { type: 'pick', choice: 0 }); assert.equal(g.view(s, 1).reveal, null);
  g.action(s, 1, { type: 'pick', choice: 0 }); assert.deepEqual(g.view(s, 1).reveal, [0, 0]);
  ({ g, s } = mk('hot-takes', 0, { count: 6 }));
  g.action(s, 0, { type: 'rate', n: 7 });
  throws(() => g.action(s, 1, { type: 'rate', n: 11 }), /1 to 10/);
  assert.equal(g.view(s, 1).reveal, null);
  g.action(s, 1, { type: 'rate', n: 6 }); assert.equal(s.sync, 2);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  g.action(s, 0, { type: 'rate', n: 3 }); g.action(s, 1, { type: 'rate', n: 3 }); assert.equal(s.sync, 5);
});

test('love dice: roller rolls, partner confirms, one re-roll per turn', () => {
  const { g, s } = mk('love-dice', 1, { mode: 'apart', turns: 6 });
  throws(() => g.action(s, 0, { type: 'roll' }), /turn/);
  g.action(s, 1, { type: 'roll' }); assert.ok(g.view(s, 0).roll.task && g.view(s, 0).roll.twist);
  g.action(s, 1, { type: 'reroll' }); throws(() => g.action(s, 1, { type: 'reroll' }), /One re-roll/);
  throws(() => g.action(s, 1, { type: 'confirm', done: true }), /partner/);
  g.action(s, 0, { type: 'confirm', done: true });
  assert.deepEqual(s.hearts, [0, 1]); assert.equal(s.turn, 0); assert.equal(s.mode, 'apart');
});

test('odd one out: first correct tap scores, wrong taps freeze', () => {
  const { g, s } = mk('odd-one-out');
  throws(() => g.action(s, 0, { type: 'tap', cell: 0 }), /Wait/);
  g.onTimer(s); assert.equal(s.phase, 'hunt');
  const wrong = (s.at + 1) % s.cells;
  throws(() => g.action(s, 0, { type: 'tap', cell: wrong }), /Nope/);
  throws(() => g.action(s, 0, { type: 'tap', cell: s.at }), /Frozen/);
  g.action(s, 1, { type: 'tap', cell: s.at }); assert.deepEqual(s.scores, [0, 1]); assert.equal(s.phase, 'found');
  g.onTimer(s); assert.equal(s.round, 2); assert.equal(s.phase, 'hunt');
});

test('reversi: legal moves flip lines, illegal moves rejected', () => {
  const { g, s } = mk('reversi', 0);
  assert.deepEqual(reversiMoves(s.board, 0).sort((a, b) => a - b), [19, 26, 37, 44]);
  throws(() => g.action(s, 0, { type: 'place', cell: 0 }), /flip/);
  g.action(s, 0, { type: 'place', cell: 19 });
  assert.equal(s.board[27], 0, 'd4 flipped'); assert.deepEqual(g.view(s, 0).counts, [4, 1]); assert.equal(s.turn, 1);
});

test('higher or lower: right guesses grow the pot, wrong loses it, bank scores', () => {
  const { g, s } = mk('higher-lower', 0, { target: 10 });
  s.card = { r: 7, s: '♥' }; s.deck.push({ r: 10, s: '♠' });
  g.action(s, 0, { type: 'guess', dir: 'higher' }); assert.equal(s.pot, 1);
  s.deck.push({ r: 3, s: '♣' }); g.action(s, 0, { type: 'guess', dir: 'lower' }); assert.equal(s.pot, 2);
  g.action(s, 0, { type: 'bank' }); assert.deepEqual(s.scores, [2, 0]); assert.equal(s.turn, 1);
  s.deck.push({ r: 9, s: '♦' }); g.action(s, 1, { type: 'guess', dir: 'lower' });
  assert.equal(s.pot, 0); assert.equal(s.turn, 0); assert.equal(s.last.result, 'wrong');
  throws(() => g.action(s, 0, { type: 'bank' }), /at least one/);
});
