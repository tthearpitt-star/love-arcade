// Rules tests for the Funny Zone (batch 5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { GAME_MAP, LIVE_GAMES, CATEGORY_MAP } from '../public/js/shared/catalog.js';
import { BLUFFS } from '../server/content/funny.js';

const mk = (id, first = 0, options = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra: {} }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));
const FUNNY = ['love-libs', 'most-likely-to', 'balloon-pop', 'hot-potato', 'tug-of-war', 'bluff-battle', 'silly-excuses', 'pickup-lines', 'caption-this', 'copycat-zoo'];

test('funny zone: every game is registered, live and in the Funny category', () => {
  assert.ok(CATEGORY_MAP.funny);
  for (const id of FUNNY) {
    assert.ok(GAMES[id], `${id} has server rules`);
    assert.ok(GAME_MAP[id]?.live, `${id} is live`);
    assert.equal(GAME_MAP[id].category, 'funny');
    assert.ok(GAME_MAP[id].rules?.length >= 3, `${id} has rules`);
  }
  assert.equal(LIVE_GAMES.length, Object.keys(GAMES).length, 'every live game has rules and vice versa');
});

test('love libs: blanks are split between players, story stays hidden until both fill in', () => {
  const { g, s } = mk('love-libs', 0, { stories: 2 });
  const v0 = g.view(s, 0), v1 = g.view(s, 1);
  assert.ok(v0.blanks.length >= 4 && v1.blanks.length >= 4, 'both players get blanks');
  assert.equal(v0.blanks.length + v1.blanks.length, s.words.length);
  assert.equal(v0.story, null);
  throws(() => g.action(s, 0, { type: 'fill', words: ['only one'] }), /every blank/);
  throws(() => g.action(s, 0, { type: 'fill', words: v0.blanks.map(() => '🙂') }), /every blank/);
  g.action(s, 0, { type: 'fill', words: v0.blanks.map((b, i) => `w${i}`) });
  assert.equal(g.view(s, 1).partnerFilled, true); assert.equal(g.view(s, 1).story, null);
  g.action(s, 1, { type: 'fill', words: v1.blanks.map((b, i) => `x${i}`) });
  const story = g.view(s, 1).story;
  assert.ok(story && story.words.every(Boolean), 'all words present after reveal');
  g.action(s, 0, { type: 'laugh', n: 3 }); g.action(s, 1, { type: 'laugh', n: 2 });
  assert.equal(s.r, 1); assert.equal(s.laughs, 5); assert.equal(s.phase, 'fill');
  assert.notEqual(s.owners[0], 0, 'first blank alternates between stories');
});

test('most likely to: "me" and "partner" resolve to the same person', () => {
  const { g, s } = mk('most-likely-to', 0, { count: 8 });
  g.action(s, 0, { type: 'pick', who: 'me' });
  throws(() => g.action(s, 0, { type: 'pick', who: 'me' }), /already/);
  g.action(s, 1, { type: 'pick', who: 'partner' }); // both point at player 0
  assert.equal(s.phase, 'reveal'); assert.deepEqual(s.tally, [2, 0]); assert.equal(s.agree, 1);
  assert.deepEqual(g.view(s, 1).reveal.targets, [0, 0]);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  assert.equal(s.i, 1); assert.equal(g.view(s, 0).myPick, null);
});

test('balloon pop: turns alternate, the popper loses, the pop point stays secret', () => {
  const { g, s } = mk('balloon-pop', 0, { target: 2 });
  s.popAt = 4;
  assert.equal(g.view(s, 0).popAt, null);
  throws(() => g.action(s, 1, { type: 'pump', n: 1 }), /turn/);
  throws(() => g.action(s, 0, { type: 'pump', n: 4 }), /1, 2 or 3/);
  g.action(s, 0, { type: 'pump', n: 2 }); assert.equal(s.turn, 1);
  g.action(s, 1, { type: 'pump', n: 3 }); // 3rd pump reaches 4
  assert.equal(s.phase, 'popped'); assert.equal(s.loser, 1); assert.deepEqual(s.wins, [1, 0]);
  assert.equal(s.last.n, 2, 'stops pumping at the pop'); assert.ok(s.forfeit);
  assert.equal(g.view(s, 0).popAt, 4);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
  assert.equal(s.round, 2); assert.equal(s.turn, 1, 'the other player starts the next balloon'); assert.equal(s.pumps, 0);
  s.popAt = 3; g.action(s, 1, { type: 'pump', n: 2 }); g.action(s, 0, { type: 'pump', n: 1 });
  assert.equal(s.done, false); assert.deepEqual(s.wins, [1, 1]);
  g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' }); s.popAt = 1; g.action(s, 0, { type: 'pump', n: 1 });
  assert.equal(s.done, true); assert.equal(g.result(s).winner, 1);
});

test('hot potato: only the holder sees the task, wrong taps freeze, the holder at the boom loses', () => {
  const { g, s } = mk('hot-potato', 1, { target: 2 });
  g.onTimer(s); // ready -> play
  assert.equal(s.phase, 'play'); assert.equal(s.holder, 1);
  assert.equal(g.view(s, 0).task, null); assert.ok(g.view(s, 1).task.options.length === 4);
  throws(() => g.action(s, 0, { type: 'pass', choice: 0 }), /don't have/);
  const wrong = s.task.options.findIndex((e) => e !== s.task.target);
  throws(() => g.action(s, 1, { type: 'pass', choice: wrong }), /Wrong/);
  throws(() => g.action(s, 1, { type: 'pass', choice: s.task.options.indexOf(s.task.target) }), /Fumbled/);
  s.frozen[1] = 0;
  g.action(s, 1, { type: 'pass', choice: s.task.options.indexOf(s.task.target) });
  assert.equal(s.holder, 0);
  s.boomAt = Date.now(); g.onTimer(s);
  assert.equal(s.phase, 'boom'); assert.equal(s.loser, 0); assert.deepEqual(s.wins, [0, 1]);
  g.onTimer(s); assert.equal(s.phase, 'ready'); assert.equal(s.holder, 1, 'the winner starts holding');
  // pausing keeps the remaining fuse
  g.onTimer(s); s.boomAt = Date.now() + 7000; g.onPause(s);
  assert.equal(s.phase, 'ready'); assert.ok(s.fuseLeft > 6000 && s.fuseLeft <= 7000);
  g.onResume(s); g.onTimer(s); assert.ok(s.boomAt - Date.now() > 6000);
});

test('tug of war: taps are rate-capped and pulling past the line wins the round', () => {
  const { g, s } = mk('tug-of-war');
  g.onTimer(s); assert.equal(s.phase, 'pull');
  s.lastAt = [Date.now() - 1000, Date.now() - 1000];
  g.action(s, 1, { type: 'pull', n: 500 });
  assert.ok(s.rope < 0 && s.rope >= -19, `capped (rope ${s.rope})`);
  s.rope = -29; s.lastAt[1] = Date.now() - 500; g.action(s, 1, { type: 'pull', n: 3 });
  assert.equal(s.phase, 'result'); assert.equal(s.roundWinner, 1); assert.deepEqual(s.wins, [0, 1]);
  g.onTimer(s); assert.equal(s.round, 2); assert.equal(s.rope, 0);
  g.onTimer(s); s.rope = 5; s.deadline = Date.now(); g.onTimer(s);
  assert.equal(s.roundWinner, 0, 'rope on your side at the buzzer wins');
});

test('bluff battle: real answers are rejected as fakes, finding the truth beats getting fooled', () => {
  const { g, s } = mk('bluff-battle', 0, { count: 4 });
  assert.match(g.view(s, 0).q, /___/);
  throws(() => g.action(s, 0, { type: 'fake', text: '' }), /convincing/);
  const real = BLUFFS.find((b) => b.id === s.qs[0]).a;
  throws(() => g.action(s, 0, { type: 'fake', text: real.toUpperCase() }), /real answer/);
  g.action(s, 0, { type: 'fake', text: 'a sparkly noodle' });
  assert.equal(g.view(s, 1).options, null, 'options hidden until both wrote');
  g.action(s, 1, { type: 'fake', text: 'a sneaky llama' });
  const v0 = g.view(s, 0), v1 = g.view(s, 1);
  assert.ok(v0.options.includes(real) && v0.options.includes('a sneaky llama') && !v0.options.includes('a sparkly noodle'));
  g.action(s, 0, { type: 'pick', choice: v0.options.indexOf(real) });
  g.action(s, 1, { type: 'pick', choice: v1.options.indexOf('a sparkly noodle') });
  assert.equal(s.phase, 'reveal'); assert.deepEqual(s.scores, [3, 0], 'truth +2, fooling your partner +1');
});

test('write & rate: partners rate each other, timeouts score zero', () => {
  for (const id of ['silly-excuses', 'pickup-lines', 'caption-this']) {
    const { g, s } = mk(id, 0, { rounds: 3 });
    assert.ok(g.view(s, 0).prompt.text);
    g.action(s, 0, { type: 'write', text: 'A raccoon stole my shoes' });
    assert.equal(g.view(s, 1).partnerAnswer, null, 'answers hidden while writing');
    g.action(s, 1, { type: 'write', text: 'I was busy being fabulous' });
    assert.equal(g.view(s, 0).partnerAnswer, 'I was busy being fabulous');
    throws(() => g.action(s, 0, { type: 'rate', n: 5 }), /rating/);
    g.action(s, 0, { type: 'rate', n: 3 }); g.action(s, 1, { type: 'rate', n: 1 });
    assert.deepEqual(s.scores, [1, 3], `${id}: ratings go to the partner`);
    g.action(s, 0, { type: 'next' }); g.action(s, 1, { type: 'next' });
    g.action(s, 0, { type: 'write', text: 'Something silly' });
    s.deadline = Date.now(); g.onTimer(s);
    assert.equal(s.phase, 'rate'); assert.equal(s.ratings[0], 0, 'nothing to rate when partner wrote nothing');
    g.action(s, 1, { type: 'rate', n: 2 }); assert.equal(s.phase, 'reveal'); assert.deepEqual(s.scores, [3, 3]);
  }
});

test('copycat zoo: repeat the chain then add one; a wrong tap loses the round', () => {
  const { g, s } = mk('copycat-zoo', 0);
  throws(() => g.action(s, 1, { type: 'tap', pad: 0 }), /turn/);
  g.action(s, 0, { type: 'tap', pad: 2 }); // adds 🐷
  assert.equal(s.phase, 'show'); assert.equal(s.turn, 1);
  throws(() => g.action(s, 1, { type: 'tap', pad: 2 }), /Watch/);
  g.onTimer(s); assert.equal(s.phase, 'input');
  assert.equal(g.view(s, 1).seq, null, 'the copier cannot peek'); assert.deepEqual(g.view(s, 0).seq, [2], 'the watcher sees it');
  g.action(s, 1, { type: 'tap', pad: 2 }); assert.equal(s.phase, 'add');
  g.action(s, 1, { type: 'tap', pad: 0 }); assert.deepEqual(s.seq, [2, 0]); assert.equal(s.turn, 0);
  g.onTimer(s); g.action(s, 0, { type: 'tap', pad: 2 }); g.action(s, 0, { type: 'tap', pad: 3 });
  assert.equal(s.phase, 'fail'); assert.equal(s.failBy, 0); assert.deepEqual(s.wins, [0, 1]);
  g.onTimer(s); assert.equal(s.round, 2); assert.equal(s.turn, 1, 'the other player starts the next round');
  g.action(s, 1, { type: 'tap', pad: 1 }); g.onTimer(s); s.at = Date.now(); g.onTimer(s);
  assert.equal(s.why, 'slow'); assert.equal(s.failBy, 0); g.onTimer(s);
  assert.equal(s.done, true); assert.equal(g.result(s).winner, 1);
});

test('love libs: every template blank is a known word type', async () => {
  const { LIBS, LIB_TYPES } = await import('../server/content/funny.js');
  for (const l of LIBS) {
    const tokens = [...l.text.matchAll(/\{([A-Za-z0-9]+)\}/g)].map((m) => m[1]);
    for (const t of tokens) assert.ok(t === 'P1' || t === 'P2' || LIB_TYPES[t], `${l.id}: unknown blank {${t}}`);
    assert.ok(tokens.filter((t) => LIB_TYPES[t]).length >= 8, `${l.id} has enough blanks to share`);
  }
});
