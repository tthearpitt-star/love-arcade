// Rules tests for batch 3 (brain, creative & mystery games).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';

const mk = (id, first = 0, options = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra: {} }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));

test('guess the movie: clues reveal over time and earlier answers score more', () => {
  const { g, s } = mk('guess-the-movie', 0, { count: 5 });
  assert.equal(g.view(s, 0).clues.length, 1, 'only the first clue at the start');
  s.start -= 12_500;
  assert.equal(g.view(s, 1).clues.length, 2);
  const ans = s.items[0].answers[0];
  g.action(s, 0, { type: 'guess', text: ans });
  g.action(s, 1, { type: 'pass' });
  assert.equal(s.results[0].points[0], 12 + 5, 'stage-1 correct (12) + only-correct bonus (5)');
  assert.equal(JSON.stringify(g.view(s, 1).reveal).includes(ans), true);
});

test('number puzzles: numeric answers; picture quiz zoom stages', () => {
  let { g, s } = mk('number-puzzles', 0, { count: 5 });
  g.action(s, 0, { type: 'guess', text: String(s.items[0].answer) }); g.action(s, 1, { type: 'guess', text: '-99999' });
  assert.equal(s.results[0].guesses[0].correct, true); assert.equal(s.results[0].guesses[1].correct, false);
  ({ g, s } = mk('picture-quiz', 0, { count: 5 }));
  assert.equal(g.view(s, 0).stage, 0); assert.equal(g.view(s, 0).stages, 4);
});

test('hidden object & spot the difference: race to find, misses cool down', () => {
  for (const id of ['hidden-object', 'spot-the-difference']) {
    const { g, s } = mk(id, 0, { rounds: 1 });
    const t = s.scene.targets;
    const miss = [...s.scene.cells.keys()].find((i) => !t.includes(i));
    throws(() => g.action(s, 1, { type: 'tap', i: miss }), /Nope/);
    throws(() => g.action(s, 1, { type: 'tap', i: t[0] }), /Wait/);
    g.action(s, 0, { type: 'tap', i: t[0] });
    throws(() => g.action(s, 0, { type: 'tap', i: t[0] }), /Already/);
    for (const i of t.slice(1)) g.action(s, 0, { type: 'tap', i });
    assert.equal(s.phase, 'reveal'); assert.equal(s.scores[0], t.length);
  }
});

test('word association: no repeats, timeouts cost lives', () => {
  const { g, s } = mk('word-association', 0, { target: 20 });
  g.action(s, 0, { type: 'say', word: 'Waves' });
  throws(() => g.action(s, 1, { type: 'say', word: 'wave' }), /Already used/);
  throws(() => g.action(s, 1, { type: 'say', word: 'two words' }), /One word/);
  g.onTimer(s); assert.equal(s.lives[1], 2); assert.equal(s.turn, 0);
});

test('secret word: taboo words blocked, guesser never sees the word, team scores', () => {
  const { g, s } = mk('secret-word', 0);
  assert.equal(g.view(s, 1).word, null);
  throws(() => g.action(s, 0, { type: 'clue', text: `it is like ${s.word.taboo[0]}` }), /can't say/);
  g.action(s, 0, { type: 'clue', text: 'think happy thoughts' });
  g.action(s, 1, { type: 'guess', text: s.word.word });
  assert.equal(s.team, 3); assert.equal(s.phase, 'reveal');
});

test('mystery box: contents hidden until opened; challenges need the partner', () => {
  const { g, s } = mk('mystery-box', 0);
  assert.ok(g.view(s, 1).boxes.every((b) => b === null));
  const ch = s.boxes.findIndex((b) => b.kind === 'challenge');
  g.action(s, 0, { type: 'open', i: ch });
  throws(() => g.action(s, 0, { type: 'judge', done: true }), /partner/);
  g.action(s, 1, { type: 'judge', done: true });
  assert.equal(s.scores[0], 15); assert.equal(s.turn, 1);
});

test('build a story: alternate lines, twist words enforced; dream date plan', () => {
  let { g, s } = mk('build-a-story', 0, { perPlayer: 4 });
  g.action(s, 0, { type: 'add', text: 'They baked a huge cake.' });
  g.action(s, 1, { type: 'add', text: 'Then the oven started singing.' });
  assert.ok(s.twist);
  throws(() => g.action(s, 0, { type: 'add', text: 'Nothing special happened.' }), /twist/);
  g.action(s, 0, { type: 'add', text: `Suddenly a ${s.twist} appeared!` });
  ({ g, s } = mk('dream-date', 0));
  for (let i = 0; i < 8; i++) { g.action(s, 0, { type: 'pick', choice: 0 }); g.action(s, 1, { type: 'pick', choice: i % 2 }); g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' }); }
  assert.equal(g.view(s, 0).plan.length, 8); assert.equal(g.result(s).summary.syncPct, 50);
});
