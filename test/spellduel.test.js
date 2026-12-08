// 🪄 Spell Duel: the shared rules engine, the robot brain and the online module.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../server/games/index.js';
import { GAME_MAP } from '../public/js/shared/catalog.js';
import {
  SPELLS, SPELL_IDS, HEROES, HERO_IDS, MAPS, VILLAINS, LOADOUT_SIZE, ULT_CHARGE, UNLOCKS, HATS, STAFFS,
  createDuel, resolveRound, legalActions, costOf, aiChoose, sanitizeBuild, villainBuild,
} from '../public/js/shared/spellduel.js';

const duel = (h0 = 'ember', h1 = 'ember', map = 'garden', extra = {}) => createDuel({ builds: [{ hero: h0, spells: extra.s0 }, { hero: h1, spells: extra.s1 }], map });
const all = SPELL_IDS; // a build that owns every spell (for rule tests)
const rich = (st) => { st.players.forEach((w) => { w.spells = all; w.mana = 10; }); return st; };
const throws = (fn, re) => assert.throws(fn, (e) => !re || re.test(e.message));

test('spell duel: content is complete and consistent', () => {
  assert.ok(SPELL_IDS.length >= 15 && HERO_IDS.length >= 6 && MAPS.length >= 6 && VILLAINS.length >= 6);
  for (const h of HERO_IDS) {
    const hero = HEROES[h];
    assert.equal(hero.start.length, LOADOUT_SIZE, h);
    hero.start.forEach((s) => assert.ok(SPELLS[s], `${h}: ${s}`));
    assert.ok(hero.ult.name && hero.ult.desc && hero.passive);
  }
  for (const v of VILLAINS) {
    assert.ok(HEROES[v.hero] && MAPS.some((m) => m.id === v.map) && v.taunt && v.win && v.lose, v.id);
    assert.equal(sanitizeBuild(villainBuild(v)).spells.join(), v.spells.join(), `${v.id} spells are all valid`);
    assert.ok(UNLOCKS[v.id]);
  }
  for (const u of Object.values(UNLOCKS)) assert.ok((u.hat && HATS[u.hat]) || (u.staff && STAFFS[u.staff]));
  assert.ok(GAME_MAP['spell-duel'].live && !GAME_MAP['spell-duel'].adult);
});

test('spell duel: builds are sanitized (no duplicates, valid hero, always 6 spells)', () => {
  const b = sanitizeBuild({ hero: 'nope', spells: ['fireball', 'fireball', 'hax', 'channel', 'heal'], look: { robe: 99, hat: '<script>' }, name: '<b>Zap</b>!!' });
  assert.equal(b.hero, 'ember'); assert.equal(b.spells.length, LOADOUT_SIZE);
  assert.equal(new Set(b.spells).size, LOADOUT_SIZE); assert.ok(!b.spells.includes('channel'));
  assert.equal(b.look.robe, 0); assert.equal(b.look.hat, 'pointy');
  assert.equal(b.name, 'bZapb');
  assert.equal(sanitizeBuild({ hero: 'storm', hpBonus: 5 }).hpBonus, undefined, 'clients cannot buy extra health');
});

test('spell duel: shield blocks, lightning pierces, meteor partly breaks through', () => {
  let st = rich(duel());
  resolveRound(st, ['missiles', 'shield']);
  assert.equal(st.players[1].hp, 100);
  st = rich(duel());
  resolveRound(st, ['lightning', 'shield']);
  assert.equal(st.players[1].hp, 78);
  st = rich(duel('frost'));
  resolveRound(st, ['meteor', 'shield']);
  assert.equal(st.players[1].hp, 84);
  st = rich(duel('frost'));
  resolveRound(st, ['fireball', 'shield']);
  assert.equal(st.players[1].burn, null, 'a blocked fireball does not burn');
});

test('spell duel: mirror bounces attacks and curses, but not missiles', () => {
  let st = rich(duel('frost', 'frost'));
  resolveRound(st, ['fireball', 'mirror']);
  assert.equal(st.players[0].hp, 100 - 20 - 4); assert.equal(st.players[1].hp, 100);
  assert.ok(st.last.events.some((e) => e.t === 'reflect'));
  st = rich(duel('frost', 'frost'));
  resolveRound(st, ['missiles', 'mirror']);
  assert.equal(st.players[1].hp, 85);
  st = rich(duel('frost', 'frost'));
  resolveRound(st, ['venom', 'mirror']);
  assert.ok(st.players[0].poison && !st.players[1].poison);
});

test('spell duel: counterspell cancels; ultimates cannot be countered', () => {
  let st = rich(duel('frost', 'frost'));
  resolveRound(st, ['meteor', 'counter']);
  assert.equal(st.players[1].hp, 100);
  assert.ok(st.last.events.some((e) => e.t === 'countered' && e.p === 0));
  st = rich(duel('knight', 'frost'));
  st.players[0].ult = ULT_CHARGE;
  assert.ok(legalActions(st, 0).includes('ult'));
  resolveRound(st, ['ult', 'counter']);
  assert.equal(st.players[1].hp, 100 - 34);
  assert.equal(st.players[0].ult, 0);
});

test('spell duel: charm skips a turn; heal, empower, mana and costs work', () => {
  const st = rich(duel('ember', 'ember'));
  resolveRound(st, ['charm', 'channel']);
  assert.deepEqual(legalActions(st, 1), ['skip']);
  resolveRound(st, ['empower', 'skip']);
  assert.notDeepEqual(legalActions(st, 1), ['skip'], 'charm wears off');
  const before = st.players[1].hp;
  resolveRound(st, ['missiles', 'channel']);
  assert.equal(before - st.players[1].hp, Math.round(15 * 1.5));
  st.players[0].hp = 50;
  resolveRound(st, ['heal', 'channel']);
  assert.equal(st.players[0].hp, 66);
  const s2 = duel('knight', 'frost', 'lake');
  assert.equal(costOf(s2, 0, 'shield'), 0); assert.equal(costOf(s2, 1, 'frost'), 0);
  assert.ok(legalActions(duel(), 0).every((a) => a === 'channel' || a === 'ult' || costOf(duel(), 0, a) <= 3));
});

test('spell duel: duels always end, and the sharper robot wins far more', () => {
  let seed = 42; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let sharp = 0;
  for (let k = 0; k < 16; k++) {
    const st = createDuel({ builds: [{ hero: HERO_IDS[k % 6] }, { hero: HERO_IDS[(k + 1) % 6] }], map: MAPS[k % MAPS.length].id, length: 'quick' });
    while (st.phase !== 'over') {
      const a = aiChoose(st, 0, { skill: 0.95, rng }); const b = aiChoose(st, 1, { skill: 0.1, rng });
      assert.ok(legalActions(st, 0).includes(a) && legalActions(st, 1).includes(b));
      resolveRound(st, [a, b], rng);
    }
    assert.ok(st.round <= st.maxRounds);
    if (st.winner === 0) sharp++;
  }
  assert.ok(sharp >= 12, `sharp robot won ${sharp}/16`);
});

test('spell duel (online): prep → secret picks → clash → result', () => {
  const g = GAMES['spell-duel'];
  const now = 1000;
  const s = g.init({ first: 0, options: g.sanitizeOptions({ map: 'crypt', length: 'quick' }), now, extra: {} });
  assert.equal(s.map, 'crypt'); assert.equal(g.view(s, 0).phase, 'prep');
  g.action(s, 0, { type: 'build', build: { hero: 'siren' } }, { now });
  throws(() => g.action(s, 0, { type: 'cast', spell: 'drain' }, { now }), /ready/i);
  g.action(s, 0, { type: 'ready' }, { now });
  g.action(s, 1, { type: 'ready', build: { hero: 'druid', name: 'Moss' } }, { now });
  let v0 = g.view(s, 0), v1 = g.view(s, 1);
  assert.equal(v0.phase, 'pick'); assert.equal(v0.players[0].hero, 'siren'); assert.equal(v1.players[1].name, 'Moss');
  assert.equal(v0.players[0].maxHp, 60); assert.equal(v0.players[1].maxHp, 75);
  throws(() => g.action(s, 0, { type: 'cast', spell: 'meteor' }, { now }), /can't cast/);
  g.action(s, 0, { type: 'cast', spell: 'venom' }, { now });
  throws(() => g.action(s, 0, { type: 'cast', spell: 'venom' }, { now }), /locked/);
  v1 = g.view(s, 1);
  assert.equal(v1.rivalPicked, true); assert.equal(v1.myPick, null); assert.equal(v1.last, null, 'the pick stays secret'); assert.equal('picks' in v1, false);
  g.action(s, 1, { type: 'cast', spell: 'shield' }, { now });
  v1 = g.view(s, 1);
  assert.equal(v1.round, 2); assert.deepEqual(v1.last.actions, ['venom', 'shield']); assert.ok(v1.players[1].poison);
  // Out of time: the idle wizard channels.
  g.action(s, 0, { type: 'cast', spell: 'channel' }, { now });
  g.onTimer(s, { now: g.nextTimer(s) });
  assert.deepEqual(s.duel.last.actions, ['channel', 'channel']);
  // Pause keeps the clock.
  g.onPause(s, { now: s.deadline - 20000 }); assert.equal(g.nextTimer(s), null);
  g.onResume(s, { now: 50000 }); assert.equal(s.deadline, 70000);
  g.action(s, 1, { type: 'surrender' }, { now });
  const r = g.result(s);
  assert.equal(r.winner, 0); assert.ok(r.highlights[0].hpPct > 0 && r.highlights[0].hpPct <= 100);
  throws(() => g.action(s, 0, { type: 'cast', spell: 'channel' }, { now }), /over/);
});

test('spell duel (online): prep timeout starts with default wizards', () => {
  const g = GAMES['spell-duel'];
  const s = g.init({ first: 0, options: g.sanitizeOptions({}), now: 0, extra: {} });
  assert.ok(MAPS.some((m) => m.id === s.map), 'random map resolved');
  g.action(s, 1, { type: 'ready', build: { hero: 'storm' } }, { now: 0 });
  g.onTimer(s, { now: g.nextTimer(s) });
  assert.equal(s.phase, 'pick'); assert.equal(s.duel.players[0].hero, 'ember'); assert.equal(s.duel.players[1].hero, 'storm');
});
