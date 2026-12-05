// Rules tests for the shared game kits (Love, Mystery & Date Night zones).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';

const mk = (id, first = 0, options = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra: {} }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));

test('choice kit: hidden picks, reveal, timeouts, sync label', () => {
  const { g, s } = mk('this-or-that', 0, { count: 10 });
  g.action(s, 0, { type: 'pick', choice: 1 });
  assert.equal(JSON.stringify(g.view(s, 1)).includes('"myPick":1'), false);
  assert.equal(g.view(s, 1).reveal, null);
  g.action(s, 1, { type: 'pick', choice: 1 });
  assert.deepEqual(g.view(s, 0).reveal, [1, 1]);
  g.onTimer(s); // auto-advance
  g.action(s, 0, { type: 'pick', choice: 0 });
  g.onTimer(s); // player 1 too slow
  assert.deepEqual(g.view(s, 0).reveal, [0, -1]);
  while (!s.done) { if (s.phase === 'reveal') g.onTimer(s); else { g.action(s, 0, { type: 'pick', choice: 0 }); g.action(s, 1, { type: 'pick', choice: 0 }); } }
  const r = g.result(s); assert.equal(r.coop, true); assert.equal(r.summary.syncPct, 90); assert.ok(r.summary.label);
});

test('predict kit: roles alternate and correct guesses score', () => {
  const { g, s } = mk('guess-my-favourite', 1, { perPlayer: 3 });
  assert.equal(g.view(s, 1).youAreSubject, true);
  g.action(s, 1, { type: 'answer', choice: 2 }); g.action(s, 0, { type: 'answer', choice: 2 });
  assert.deepEqual(s.scores, [1, 0]);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  assert.equal(g.view(s, 0).youAreSubject, true, 'subject alternates');
});

test('card kit, daily, spinner', () => {
  let { g, s } = mk('conversation-cards', 0, { turns: 8 });
  g.action(s, 0, { type: 'draw', deck: 'funny' }); assert.equal(s.card.deck, 'funny');
  throws(() => g.action(s, 0, { type: 'react', heart: true }), /partner/);
  g.action(s, 1, { type: 'react', heart: true }); assert.deepEqual(s.hearts, [1, 0]); assert.equal(s.turn, 1);
  ({ g, s } = mk('daily-couple-challenge'));
  assert.equal(s.list.length, 3);
  for (let i = 0; i < 3; i++) { g.action(s, 0, { type: 'done', i }); g.action(s, 1, { type: 'done', i }); }
  assert.equal(g.result(s).coop, true);
  ({ g, s } = mk('date-spinner', 0, { tag: 'cozy' }));
  g.action(s, 0, { type: 'spin' }); assert.equal(s.current.tag, 'cozy');
  g.action(s, 0, { type: 'vote', yes: true }); g.action(s, 1, { type: 'vote', yes: true });
  assert.equal(s.matches.length, 1);
});
