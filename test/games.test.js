// Unit tests for every game module's rules (server-authoritative logic).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { WKWB_MAP } from '../server/content/who-knows-better.js';
import { RIDDLE_MAP } from '../server/content/emoji-riddles.js';
import { answerMatches } from '../server/util.js';

const mk = (id, first = 0, options = {}, extra = {}) => {
  const g = GAMES[id];
  return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra }) };
};
const throwsGame = (fn, re) => assert.throws(fn, (e) => e.name === 'Error' && (!re || re.test(e.message)));

test('tic-tac-toe: turns, invalid moves, win + draw detection', () => {
  const { g, s } = mk('tic-tac-toe');
  throwsGame(() => g.action(s, 1, { type: 'place', cell: 0 }), /turn/);
  g.action(s, 0, { type: 'place', cell: 0 });
  throwsGame(() => g.action(s, 1, { type: 'place', cell: 0 }), /taken/);
  throwsGame(() => g.action(s, 1, { type: 'place', cell: 9 }));
  g.action(s, 1, { type: 'place', cell: 3 });
  g.action(s, 0, { type: 'place', cell: 1 });
  g.action(s, 1, { type: 'place', cell: 4 });
  assert.equal(g.result(s), null);
  g.action(s, 0, { type: 'place', cell: 2 });
  const r = g.result(s);
  assert.equal(r.winner, 0); assert.deepEqual(s.line, [0, 1, 2]);
  throwsGame(() => g.action(s, 1, { type: 'place', cell: 5 }), /over/);

  const d = mk('tic-tac-toe', 1);
  // O X O / O X X / X O O  — no winner; player 1 starts as X
  for (const [p, c] of [[1, 1], [0, 0], [1, 4], [0, 7], [1, 5], [0, 3], [1, 6], [0, 2], [1, 8]]) d.g.action(d.s, p, { type: 'place', cell: c });
  assert.equal(d.g.result(d.s)?.draw, true, 'board full without a line is a draw');
  assert.equal(d.s.marks[1], 'X');
});

test('rock-paper-scissors: hidden picks, simultaneous reveal, best of three', () => {
  const { g, s } = mk('rock-paper-scissors');
  g.action(s, 0, { type: 'pick', choice: 'rock' });
  assert.equal(g.view(s, 1).myPick, null);
  assert.equal(g.view(s, 1).partnerLocked, true);
  assert.equal(JSON.stringify(g.view(s, 1)).includes('rock'), false, 'opponent choice must stay hidden');
  throwsGame(() => g.action(s, 0, { type: 'pick', choice: 'paper' }), /locked/);
  g.action(s, 1, { type: 'pick', choice: 'scissors' });
  assert.deepEqual(s.wins, [1, 0]);
  g.action(s, 0, { type: 'pick', choice: 'paper' }); g.action(s, 1, { type: 'pick', choice: 'paper' }); // draw round
  assert.deepEqual(s.wins, [1, 0]);
  g.action(s, 0, { type: 'pick', choice: 'paper' }); g.action(s, 1, { type: 'pick', choice: 'rock' });
  const r = g.result(s);
  assert.equal(r.winner, 0); assert.equal(r.summary.rounds.length, 3);
});

test('connect-four: gravity, full column, all win directions, draw', () => {
  const play = (moves, first = 0) => {
    const { g, s } = mk('connect-four', first);
    let p = first;
    for (const c of moves) { g.action(s, p, { type: 'drop', col: c }); p = 1 - p; }
    return { g, s };
  };
  let { g, s } = play([0, 1, 0, 1, 0, 1, 0]); // vertical
  assert.equal(g.result(s).winner, 0);
  assert.equal(s.board[5][0], 0); assert.equal(s.board[2][0], 0);
  ({ g, s } = play([0, 0, 1, 1, 2, 2, 3])); // horizontal
  assert.equal(g.result(s).winner, 0);
  ({ g, s } = play([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3])); // diagonal /
  assert.equal(g.result(s).winner, 0);
  ({ g, s } = play([3, 2, 2, 1, 1, 0, 1, 0, 0, 6, 0])); // diagonal \
  assert.equal(g.result(s).winner, 0);
  const full = mk('connect-four');
  for (let i = 0; i < 6; i++) full.g.action(full.s, i % 2, { type: 'drop', col: 0 });
  throwsGame(() => full.g.action(full.s, 0, { type: 'drop', col: 0 }), /full/);
  // Draw: fill the board in a pattern that never makes four.
  const d = mk('connect-four');
  const order = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5, 4, 5, 4, 5, 4, 6, 6, 6, 6, 6, 6];
  let p = 0;
  for (const c of order) { d.g.action(d.s, p, { type: 'drop', col: c }); p = 1 - p; if (d.s.done) break; }
  assert.equal(d.s.done, true);
  assert.equal(d.g.result(d.s).draw, true);
});

test('would-you-rather: simultaneous reveal and sync score', () => {
  const { g, s } = mk('would-you-rather', 0, { count: 5 });
  for (let i = 0; i < 5; i++) {
    g.action(s, 0, { type: 'pick', choice: 0 });
    assert.equal(g.view(s, 1).reveal, null, 'no reveal until both pick');
    g.action(s, 1, { type: 'pick', choice: i < 4 ? 0 : 1 });
    assert.deepEqual(g.view(s, 0).reveal, [0, i < 4 ? 0 : 1]);
    g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  }
  const r = g.result(s);
  assert.equal(r.coop, true); assert.equal(r.summary.syncPct, 80); assert.equal(r.summary.rounds.length, 5);
});

test('truth-or-dare: turns, partner confirmation, skips, consent-gated packs', () => {
  const { g, s } = mk('truth-or-dare', 0, { rounds: 5 }, { consent: { spicy: false, midnight: true }, custom: [{ id: 'c1', kind: 'truth', text: 'Custom truth?', author: 'A' }] });
  assert.deepEqual(s.packs, ['romantic', 'midnight']);
  throwsGame(() => g.action(s, 1, { type: 'choose', kind: 'truth' }), /turn/);
  g.action(s, 0, { type: 'choose', kind: 'dare' });
  assert.equal(s.card.kind, 'dare');
  assert.ok(!s.card.pack.includes('spicy'));
  throwsGame(() => g.action(s, 0, { type: 'done' }), /partner/);
  g.action(s, 0, { type: 'skip' });
  assert.equal(s.skips[0], 2);
  g.action(s, 1, { type: 'done' });
  assert.deepEqual(s.hearts, [1, 0]); assert.equal(s.turn, 1);
  for (let i = 0; i < 9; i++) { g.action(s, s.turn, { type: 'choose', kind: 'truth' }); g.action(s, s.turn, { type: 'pass' }); }
  assert.equal(g.result(s).coop, true);
  const spicy = mk('truth-or-dare', 0, {}, { consent: { spicy: true } });
  assert.ok(spicy.s.packs.includes('spicy'));
});

test('who-knows-better: subject answers, partner predicts, roles reverse', () => {
  const { g, s } = mk('who-knows-better', 0, { perPlayer: 3 });
  for (let i = 0; i < 6; i++) {
    const v = g.view(s, 0);
    assert.equal(v.youAreSubject, i < 3);
    const q = WKWB_MAP[s.qs[i]];
    assert.ok(q.options.length === 4);
    g.action(s, 0, { type: 'answer', choice: 1 });
    g.action(s, 1, { type: 'answer', choice: i % 2 ? 1 : 2 });
    g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  }
  const r = g.result(s);
  // Predictor is player 1 for q0..2 (correct on q1), player 0 for q3..5 (correct on q3, q5)
  assert.deepEqual(r.scores, [2, 1]);
  assert.equal(r.winner, 0);
});

test('memory-match: hidden faces, matches keep turn, mismatch passes turn', () => {
  const { g, s } = mk('memory-match', 0, { pairs: 8 });
  assert.equal(g.view(s, 1).cards.filter((c) => c.face).length, 0, 'no faces leak at start');
  const face = s.cards[0];
  const twin = s.cards.findIndex((f, i) => i > 0 && f === face);
  const other = s.cards.findIndex((f) => f !== face);
  g.action(s, 0, { type: 'flip', index: 0 });
  assert.equal(g.view(s, 1).cards[0].face, face, 'flipped card visible to partner');
  g.action(s, 0, { type: 'flip', index: twin });
  assert.equal(s.scores[0], 1); assert.equal(s.turn, 0);
  const a = s.cards.findIndex((f, i) => s.matched[i] === null);
  const b = s.cards.findIndex((f, i) => s.matched[i] === null && f !== s.cards[a]);
  g.action(s, 0, { type: 'flip', index: a });
  g.action(s, 0, { type: 'flip', index: b });
  assert.equal(s.phase, 'mismatch');
  throwsGame(() => g.action(s, 0, { type: 'flip', index: other }));
  g.onTimer(s);
  assert.equal(s.turn, 1);
  // Clear the board
  while (!s.done) {
    const i = s.matched.findIndex((m) => m === null);
    const j = s.cards.findIndex((f, k) => k !== i && s.matched[k] === null && f === s.cards[i]);
    g.action(s, s.turn, { type: 'flip', index: i }); g.action(s, s.turn, { type: 'flip', index: j });
  }
  const r = g.result(s);
  assert.equal(r.scores[0] + r.scores[1], 8);
});

test('emoji-riddles: fuzzy answers, hidden guesses, timed bonus', () => {
  assert.ok(answerMatches('the lion king!', ['The Lion King']));
  assert.ok(answerMatches('spiderman', ['Spider-Man']));
  assert.ok(answerMatches('titanc', ['Titanic']));
  assert.ok(!answerMatches('up', ['Toy Story']));
  const { g, s } = mk('emoji-riddles', 0, { timed: true, count: 5 });
  const answer = RIDDLE_MAP[s.ids[0]].answers[0];
  const v0 = g.view(s, 0);
  assert.equal(v0.options.length, 4, 'four tap-to-answer options'); assert.ok(v0.options.includes(answer));
  assert.equal(new Set(v0.options).size, 4, 'no duplicate options');
  g.action(s, 1, { type: 'guess', choice: v0.options.indexOf(answer) });
  const leak = g.view(s, 0);
  assert.equal(leak.reveal, null); assert.equal(leak.correct, undefined, 'which option is right must not leak');
  assert.equal(JSON.stringify(leak).includes('"choice"'), false, 'partner pick hidden');
  g.action(s, 0, { type: 'guess', choice: (v0.options.indexOf(answer) + 1) % 4 });
  assert.equal(s.phase, 'reveal');
  assert.deepEqual(s.scores, [0, 15]);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  g.action(s, 0, { type: 'pass' });
  g.onTimer(s); // time runs out for player 1
  assert.equal(s.phase, 'reveal');
});

test('word-scramble: wrong guesses rejected privately, hints cost points', () => {
  const { g, s } = mk('word-scramble', 0, { count: 4 });
  const word = s.words[0].word;
  assert.notEqual(g.view(s, 0).scrambled, word);
  assert.equal(g.view(s, 0).answer, null);
  throwsGame(() => g.action(s, 0, { type: 'guess', text: 'zzzz' }), /Not quite/);
  g.action(s, 1, { type: 'hint' });
  assert.equal(g.view(s, 1).hint, word[0]);
  assert.equal(g.view(s, 0).hint, '');
  g.action(s, 1, { type: 'guess', text: word.toUpperCase() });
  assert.equal(s.scores[1], 7);
  assert.equal(g.view(s, 0).answer, word);
});

test('reaction-race: false starts, server-bounded timing, rounds', async () => {
  const { g, s } = mk('reaction-race');
  g.action(s, 0, { type: 'tap', ms: 120 }); // before GO = false start
  assert.equal(s.taps[0].early, true);
  g.onTimer(s); // GO
  assert.equal(s.phase, 'go');
  await new Promise((r) => setTimeout(r, 160));
  g.action(s, 1, { type: 'tap', ms: 5 }); // claims 5ms: clamped to >= serverElapsed - slack, but < human floor? serverElapsed≈160
  assert.equal(s.phase, 'result');
  // 5ms claim is raised to (160 - 700) -> floor check -> treated as anticipation (too fast)
  assert.equal(s.results[0].winner, null);
  g.onTimer(s); // next round
  assert.equal(s.round, 2);
  g.onTimer(s); // GO
  await new Promise((r) => setTimeout(r, 260));
  g.action(s, 0, { type: 'tap', ms: 9999 }); // can't claim slower than server saw: clamped down
  g.action(s, 1, { type: 'tap', ms: 230 });
  assert.ok(s.results[1].taps[0].ms <= 300);
  assert.equal(s.results[1].winner, 1);
});
