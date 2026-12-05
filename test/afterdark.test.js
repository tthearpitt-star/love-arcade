// After Dark (18+): the both-players gate and the game rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { createEngine } from '../server/engine.js';
import { GAME_MAP, CATEGORY_MAP } from '../public/js/shared/catalog.js';

const mk = (id, first = 0, options = {}, extra = {}) => { const g = GAMES[id]; return { g, s: g.init({ first, options: g.sanitizeOptions(options), now: Date.now(), extra }) }; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));
const AD = ['tod-after-dark', 'fantasy-match', 'strip-spinner', 'spicy-dice', 'never-have-i-ever-ad', 'would-you-rather-ad', 'most-likely-ad'];

test('after dark: every game is adult on the server and in the catalog', () => {
  assert.equal(CATEGORY_MAP.adult.adult, true);
  for (const id of AD) {
    assert.equal(GAMES[id].adult, true, `${id} server flag`);
    assert.equal(GAME_MAP[id].adult, true, `${id} catalog flag`); assert.equal(GAME_MAP[id].category, 'adult');
    assert.ok(GAME_MAP[id].live && GAME_MAP[id].rules.length >= 3);
  }
  for (const id of Object.keys(GAMES)) if (!AD.includes(id)) assert.ok(!GAMES[id].adult, `${id} must not be adult`);
});

test('after dark: the engine refuses to start unless BOTH players opted in', () => {
  const engine = createEngine({ isOnline: () => true, broadcast() {}, save() {}, send() {}, toast() {} });
  const room = { phase: 'lobby', members: [{ userId: 'a' }, { userId: 'b' }], ready: { a: true, b: true }, lobby: { gameId: 'fantasy-match', options: {}, consent: {} }, custom: [] };
  throws(() => engine.start(room), /18\+/);
  engine.setConsent(room, 'a', 'wild', true); room.ready = { a: true, b: true };
  throws(() => engine.start(room), /18\+/);
  engine.setConsent(room, 'b', 'wild', true); room.ready = { a: true, b: true };
  engine.start(room); clearTimeout(room.timer);
  assert.equal(room.phase, 'starting');
  throws(() => engine.setConsent(room, 'a', 'anything', true), /Unknown/);
});

test('truth or dare: wild deck only joins the classic game with consent; After Dark edition uses heat', () => {
  let { s } = mk('truth-or-dare', 0, {}, { consent: {} });
  assert.deepEqual(s.packs, ['romantic']);
  ({ s } = mk('truth-or-dare', 0, {}, { consent: { spicy: true, wild: true } }));
  assert.deepEqual(s.packs, ['romantic', 'spicy', 'wild']);
  for (const [heat, packs] of [['spicy', ['spicy']], ['wild', ['wild']], ['mix', ['spicy', 'wild']]]) {
    const { g, s: t } = mk('tod-after-dark', 1, { heat });
    assert.deepEqual(t.packs, packs);
    g.action(t, 1, { type: 'choose', kind: 'dare' });
    assert.ok(packs.includes(t.card.pack) && t.card.text.length > 10);
  }
});

test('fantasy match: answers stay private; only mutual yes/maybe are revealed', () => {
  const { g, s } = mk('fantasy-match', 0, { count: 12 });
  const n = s.items.length;
  const a = [2, 2, 1, 1, 0, 2, 0, 0, 1, 2, 2, 0], b = [2, 1, 1, 0, 2, 0, 0, 2, 0, 2, 1, 1];
  a.forEach((v) => g.action(s, 0, { type: 'answer', v }));
  throws(() => g.action(s, 0, { type: 'answer', v: 2 }), /answered everything/);
  g.action(s, 0, { type: 'undo' }); g.action(s, 0, { type: 'answer', v: 0 });
  assert.equal(g.view(s, 1).partnerAnswered, n); assert.equal(g.view(s, 0).matches, null, 'nothing revealed early');
  assert.equal(JSON.stringify(g.view(s, 1)).includes('"answers"'), false);
  b.forEach((v) => g.action(s, 1, { type: 'answer', v }));
  const m = g.view(s, 0).matches;
  // mutual: k=0 (2,2 both), k=1 (2,1), k=2 (1,1), k=9 (2,2), k=10 (2,1); k=11 a changed to 0 -> no
  assert.deepEqual(m.map((x) => x.level).sort(), ['both', 'both', 'both-maybe', 'yes-maybe', 'yes-maybe']);
  assert.equal(m[0].level, 'both', 'strongest matches first');
  assert.equal(g.result(s).scores[0], 5);
});

test('spicy dice & strip spinner: roller acts, partner confirms, chickens allowed', () => {
  let { g, s } = mk('spicy-dice', 0, { turns: 6 });
  g.action(s, 0, { type: 'roll' }); const v = g.view(s, 1);
  assert.ok(v.roll.action && v.roll.place && v.roll.time);
  throws(() => g.action(s, 0, { type: 'confirm', done: true }), /partner/);
  g.action(s, 1, { type: 'confirm', done: true }); assert.deepEqual(s.hearts, [1, 0]); assert.equal(s.turn, 1);
  ({ g, s } = mk('strip-spinner', 0, { turns: 6 }));
  for (let k = 0; k < 6; k++) {
    const p = s.turn; g.action(s, p, { type: 'spin' });
    const slot = g.view(s, p).slots[s.slot];
    if (slot.id === 'truth' || slot.id === 'dare') assert.ok(s.card);
    if (k % 2) g.action(s, p, { type: 'chicken' }); else if (s.phase === 'do') g.action(s, 1 - p, { type: 'confirm' }); else g.action(s, p, { type: 'confirm' });
  }
  assert.equal(s.done, true); assert.equal(s.history.filter((x) => x.chicken).length, 3);
});

test('after dark choice games: hidden until both answer', () => {
  for (const id of ['never-have-i-ever-ad', 'would-you-rather-ad']) {
    const { g, s } = mk(id, 0, { count: 8 });
    g.action(s, 0, { type: 'pick', choice: 1 }); assert.equal(g.view(s, 1).reveal, null);
    g.action(s, 1, { type: 'pick', choice: 1 }); assert.deepEqual(g.view(s, 0).reveal, [1, 1]);
  }
  const { g, s } = mk('most-likely-ad', 0, { count: 8 });
  g.action(s, 0, { type: 'pick', who: 'partner' }); g.action(s, 1, { type: 'pick', who: 'me' });
  assert.deepEqual(s.tally, [0, 2]);
});
