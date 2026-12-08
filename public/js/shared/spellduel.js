// Spell Duel — shared rules engine. Pure and deterministic given an rng, so the
// server runs partner duels with it and the browser runs robot duels with it.
//
// Each round both wizards secretly pick ONE action, then they clash:
//   guards (Shield / Mirror / Counterspell) → supports → attacks & curses → Channel → end of round.
// Shield blocks attacks (Lightning pierces, Meteor partly breaks through), Mirror bounces
// attacks and curses back (not Arcane Missiles), Counterspell cancels anything but an ultimate.

// ---------------------------------------------------------------- spells
export const SPELLS = {
  channel: { name: 'Channel', emoji: '🔮', cost: 0, kind: 'utility', school: 'arcane', desc: 'Focus: gain +3 extra mana.' },
  fireball: { name: 'Fireball', emoji: '🔥', cost: 3, kind: 'attack', school: 'fire', dmg: 20, burn: [4, 2], desc: '20 damage and burns for 4 a round (2 rounds).' },
  frost: { name: 'Frost Bolt', emoji: '❄️', cost: 2, kind: 'attack', school: 'frost', dmg: 12, chill: 2, desc: '12 damage and chills: they get 2 less mana next round.' },
  lightning: { name: 'Lightning', emoji: '⚡', cost: 4, kind: 'attack', school: 'storm', dmg: 22, pierce: true, desc: '22 damage that pierces shields.' },
  missiles: { name: 'Arcane Missiles', emoji: '✨', cost: 2, kind: 'attack', school: 'arcane', dmg: 15, noReflect: true, desc: '15 damage. Mirrors can\'t bounce it.' },
  meteor: { name: 'Meteor', emoji: '☄️', cost: 7, kind: 'attack', school: 'fire', dmg: 40, shieldDmg: 16, desc: '40 damage. Even through a shield, 16 lands.' },
  drain: { name: 'Soul Drain', emoji: '🦇', cost: 4, kind: 'attack', school: 'shadow', dmg: 13, lifesteal: 1, desc: '13 damage and heals you the same.' },
  venom: { name: 'Venom', emoji: '🐍', cost: 2, kind: 'curse', school: 'shadow', poison: [4, 3], desc: 'Curse: 4 poison a round for 3 rounds. Shields don\'t stop curses.' },
  hex: { name: 'Hex', emoji: '🧿', cost: 3, kind: 'curse', school: 'shadow', weaken: [0.35, 2], desc: 'Curse: their attacks deal 35% less for 2 rounds.' },
  charm: { name: 'Charm', emoji: '💋', cost: 5, kind: 'curse', school: 'shadow', stun: 1, desc: 'Curse: they lose their next turn, spellbound.' },
  shield: { name: 'Shield', emoji: '🛡️', cost: 1, kind: 'guard', school: 'arcane', desc: 'Block this round\'s attack (not Lightning; Meteor partly).' },
  mirror: { name: 'Mirror', emoji: '🪞', cost: 3, kind: 'guard', school: 'arcane', desc: 'Bounce this round\'s attack or curse back at the caster.' },
  counter: { name: 'Counterspell', emoji: '🚫', cost: 3, kind: 'guard', school: 'arcane', desc: 'Cancel whatever they cast this round (not ultimates).' },
  heal: { name: 'Heal', emoji: '💚', cost: 3, kind: 'support', school: 'nature', heal: 16, desc: 'Restore 16 health.' },
  empower: { name: 'Empower', emoji: '💪', cost: 2, kind: 'support', school: 'arcane', desc: 'Your next attack hits 50% harder.' },
  stoneskin: { name: 'Stone Skin', emoji: '🪨', cost: 3, kind: 'support', school: 'nature', barrier: [0.4, 3], desc: 'Take 40% less damage for 3 rounds.' },
  purify: { name: 'Purify', emoji: '🌟', cost: 2, kind: 'support', school: 'nature', heal: 8, cleanse: true, desc: 'Remove burns, poison and curses, and heal 8.' },
};
export const SPELL_IDS = Object.keys(SPELLS).filter((k) => k !== 'channel');
export const LOADOUT_SIZE = 6;

// ---------------------------------------------------------------- heroes
export const HEROES = {
  ember: { name: 'Ember Witch', emoji: '🔥', color: '#FF5A3D', passive: 'Fire spells deal 25% more and burns last a round longer.',
    ult: { id: 'inferno', name: 'Inferno', emoji: '🌋', desc: '30 damage and a fierce burn (6 a round, 3 rounds).', dmg: 30, burn: [6, 3] },
    start: ['fireball', 'meteor', 'empower', 'shield', 'heal', 'missiles'] },
  frost: { name: 'Frost Queen', emoji: '❄️', color: '#5BC8FF', passive: 'Frost Bolt costs 1, hits 25% harder and chills 1 mana deeper.',
    ult: { id: 'blizzard', name: 'Blizzard', emoji: '🌨️', desc: '22 damage and freezes them solid: they lose their next turn.', dmg: 22, stun: 1 },
    start: ['frost', 'shield', 'lightning', 'mirror', 'heal', 'missiles'] },
  storm: { name: 'Storm Caller', emoji: '⚡', color: '#FFD23D', passive: 'Gains 1 extra mana every round. Lightning costs 1 less.',
    ult: { id: 'thunder', name: 'Thunderstorm', emoji: '🌩️', desc: 'Three strikes of 13 that pierce shields.', dmg: 39, pierce: true },
    start: ['lightning', 'missiles', 'counter', 'shield', 'empower', 'heal'] },
  siren: { name: 'Shadow Siren', emoji: '🖤', color: '#FF3D8B', passive: 'Shadow spells are 15% stronger and Charm costs 1 less.',
    ult: { id: 'kiss', name: 'Kiss of Death', emoji: '💋', desc: 'Drains 20 (you heal it all) and weakens them for 2 rounds.', dmg: 20, lifesteal: 1, weaken: [0.35, 2] },
    start: ['drain', 'venom', 'charm', 'mirror', 'shield', 'hex'] },
  druid: { name: 'Wild Druid', emoji: '🌿', color: '#4BE39B', passive: '+15 max health and healing is 30% stronger.',
    ult: { id: 'rebirth', name: 'Rebirth', emoji: '🌸', desc: 'Heal 28, cleanse everything and gain Stone Skin.', heal: 28, cleanse: true, barrier: [0.4, 2] },
    start: ['heal', 'venom', 'stoneskin', 'shield', 'fireball', 'purify'] },
  knight: { name: 'Arcane Knight', emoji: '🛡️', color: '#A78BFF', passive: '+10 max health. Shield costs nothing and returns half the blocked damage.',
    ult: { id: 'judgement', name: 'Judgement', emoji: '⚔️', desc: '34 damage that nothing can block or bounce.', dmg: 34, unblockable: true },
    start: ['shield', 'missiles', 'counter', 'lightning', 'empower', 'heal'] },
};
export const HERO_IDS = Object.keys(HEROES);
export const ULT_CHARGE = 6;

// ---------------------------------------------------------------- battlefields
export const MAPS = [
  { id: 'garden', short: 'Garden', name: 'Moonlit Garden', emoji: '🌙', rule: 'A calm battlefield. No tricks — pure skill.', sky: ['#1B1040', '#3A1F6E'], deco: '🌸 🌙 ✨' },
  { id: 'volcano', short: 'Volcano', name: 'Volcano Core', emoji: '🌋', rule: 'Fire spells +25%. The heat scorches both wizards for 2 every round.', sky: ['#2A0A0A', '#7A1E0E'], deco: '🔥 🌋 ☄️' },
  { id: 'lake', short: 'Frozen Lake', name: 'Frozen Lake', emoji: '🧊', rule: 'Frost spells cost 1 less and chill harder. Max mana is 8.', sky: ['#0A1A2E', '#1E4E7A'], deco: '❄️ 🧊 🌨️' },
  { id: 'peak', short: 'Storm Peak', name: 'Storm Peak', emoji: '⛈️', rule: 'Lightning costs 1 less. Every 3rd round, a bolt strikes a random wizard for 10.', sky: ['#0E0E1E', '#2E3050'], deco: '⛈️ ⚡ 🌩️' },
  { id: 'crypt', short: 'Crypt', name: 'Haunted Crypt', emoji: '🕯️', rule: 'Shadow spells are 30% stronger. Healing is 30% weaker.', sky: ['#0A0A0A', '#2A1A2E'], deco: '🕯️ 💀 🦇' },
  { id: 'club', short: 'Velvet Club', name: 'Neon Velvet Club', emoji: '💋', rule: 'Charm costs 2 less. Whoever has less health gains +1 mana each round.', sky: ['#1A0018', '#5A0F4A'], deco: '💋 🍸 🪩' },
];
export const MAP_MAP = Object.fromEntries(MAPS.map((m) => [m.id, m]));
export const LENGTHS = { quick: { label: '⚡ Quick', hp: 60 }, classic: { label: '⚔️ Classic', hp: 100 }, epic: { label: '🐉 Epic', hp: 150 } };

// ---------------------------------------------------------------- villains (robot opponents)
export const VILLAINS = [
  { id: 'grimble', name: 'Grimble the Goblin Hexer', emoji: '👺', hero: 'siren', map: 'garden', skill: 0.2, hpBonus: 0,
    spells: ['frost', 'venom', 'shield', 'missiles', 'heal', 'hex'], look: { robe: 5, aura: 3, hat: 'hood', staff: 'wand', skin: 6 },
    taunt: 'Hehehe! A shiny new wizard to hex!', lose: 'Nooo! My lucky toadstool!', win: 'Hex-cellent! Grimble wins!' },
  { id: 'frostbite', name: 'Lady Frostbite', emoji: '🧊', hero: 'frost', map: 'lake', skill: 0.4, hpBonus: 0,
    spells: ['frost', 'shield', 'lightning', 'mirror', 'heal', 'stoneskin'], look: { robe: 1, aura: 1, hat: 'crown', staff: 'crystal', skin: 0 },
    taunt: 'You\'ll be a statue in my ice garden, darling.', lose: 'Impossible… my heart… is melting.', win: 'Stay frozen. It suits you.' },
  { id: 'vexmoor', name: 'Count Vexmoor', emoji: '🧛', hero: 'siren', map: 'crypt', skill: 0.55, hpBonus: 0.1,
    spells: ['drain', 'venom', 'hex', 'counter', 'shield', 'charm'], look: { robe: 7, aura: 4, hat: 'tophat', staff: 'scythe', skin: 1 },
    taunt: 'I have waited centuries for someone… delicious.', lose: 'The sun… rises on my defeat.', win: 'Your magic tastes divine.' },
  { id: 'infernia', name: 'Infernia, Queen of Embers', emoji: '👹', hero: 'ember', map: 'volcano', skill: 0.65, hpBonus: 0.1,
    spells: ['fireball', 'meteor', 'empower', 'shield', 'missiles', 'heal'], look: { robe: 0, aura: 0, hat: 'horns', staff: 'trident', skin: 3 },
    taunt: 'Kneel, or burn. I\'m fine either way.', lose: 'My flames… go out?!', win: 'Ashes to ashes, sweetheart.' },
  { id: 'tyrant', name: 'The Storm Tyrant', emoji: '🌩️', hero: 'storm', map: 'peak', skill: 0.78, hpBonus: 0.15,
    spells: ['lightning', 'missiles', 'counter', 'mirror', 'stoneskin', 'empower'], look: { robe: 6, aura: 2, hat: 'crown', staff: 'orb', skin: 4 },
    taunt: 'The sky obeys me. So will you.', lose: 'The storm… passes.', win: 'Thunder always has the last word.' },
  { id: 'seraphine', name: 'Seraphine, the Velvet Siren', emoji: '😈', hero: 'siren', map: 'club', skill: 0.92, hpBonus: 0.25,
    spells: ['charm', 'mirror', 'drain', 'counter', 'lightning', 'heal'], look: { robe: 3, aura: 0, hat: 'horns', staff: 'rose', skin: 2 },
    taunt: 'Come closer, little wizard… I don\'t bite. Much.', lose: 'Mmm. You\'ve earned my respect… and my crown.', win: 'Spellbound. They always are.' },
];
export const VILLAIN_MAP = Object.fromEntries(VILLAINS.map((v) => [v.id, v]));

// ---------------------------------------------------------------- looks (cosmetic)
export const ROBES = ['#FF3D8B', '#5BC8FF', '#FFD23D', '#B03DFF', '#4BE39B', '#3D3D4E', '#2E5BFF', '#7A0E2E'];
export const AURAS = ['#FF3D8B', '#5BC8FF', '#FFE45C', '#4BE39B', '#C04BFF', '#FFFFFF'];
export const SKINS = ['#FBE0D0', '#F1C3A0', '#E0A47A', '#B87A50', '#8A5A3A', '#5E3A24', '#9BE08A'];
export const HATS = { pointy: '🧙 Pointy hat', hood: '🥷 Hood', crown: '👑 Crown', horns: '😈 Horns', bow: '🎀 Bow', tophat: '🎩 Top hat' };
export const STAFFS = { wand: '🪄 Wand', orb: '🔮 Orb staff', rose: '🌹 Rose staff', trident: '🔱 Trident', crystal: '💎 Crystal', scythe: '🌙 Moon scythe' };
// Unlocked by beating villains in the campaign (the rest are free).
export const UNLOCKS = { grimble: { hat: 'hood' }, frostbite: { staff: 'crystal' }, vexmoor: { hat: 'tophat' }, infernia: { hat: 'horns' }, tyrant: { staff: 'orb' }, seraphine: { staff: 'scythe' } };

// ---------------------------------------------------------------- builds
export function sanitizeBuild(b = {}) {
  const hero = HEROES[b.hero] ? b.hero : 'ember';
  const spells = [];
  for (const s of Array.isArray(b.spells) ? b.spells : []) if (SPELL_IDS.includes(s) && !spells.includes(s) && spells.length < LOADOUT_SIZE) spells.push(s);
  for (const s of HEROES[hero].start) if (spells.length < LOADOUT_SIZE && !spells.includes(s)) spells.push(s);
  const L = b.look || {};
  const look = {
    robe: Number.isInteger(L.robe) && ROBES[L.robe] ? L.robe : 0, aura: Number.isInteger(L.aura) && AURAS[L.aura] ? L.aura : 0,
    skin: Number.isInteger(L.skin) && SKINS[L.skin] ? L.skin : 0, hat: HATS[L.hat] ? L.hat : 'pointy', staff: STAFFS[L.staff] ? L.staff : 'wand',
  };
  const name = String(b.name || HEROES[hero].name).replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 18) || HEROES[hero].name;
  return { hero, spells, look, name };
}

function newWizard(build, hp) {
  const b = sanitizeBuild(build);
  const maxHp = Math.round(hp * (1 + (build.hpBonus || 0))) + (b.hero === 'druid' ? 15 : 0) + (b.hero === 'knight' ? 10 : 0);
  return { ...b, hp: maxHp, maxHp, mana: 3, ult: 0, burn: null, poison: null, weaken: null, barrier: null, chill: 0, empower: false, stun: 0, dealt: 0, healed: 0 };
}

export function createDuel({ builds, map = 'garden', length = 'classic' }) {
  const hp = (LENGTHS[length] || LENGTHS.classic).hp;
  return { round: 1, map: MAP_MAP[map] ? map : 'garden', length, maxRounds: 40, phase: 'pick', winner: null, draw: false, players: builds.map((b) => newWizard(b, hp)), last: null };
}

// ---------------------------------------------------------------- costs & legality
export function costOf(st, p, id) {
  const w = st.players[p]; const s = SPELLS[id];
  if (!s) return Infinity;
  let c = s.cost;
  if (id === 'shield' && w.hero === 'knight') c = 0;
  if (id === 'frost' && w.hero === 'frost') c = 1;
  if (id === 'lightning' && w.hero === 'storm') c -= 1;
  if (id === 'charm' && w.hero === 'siren') c -= 1;
  if (st.map === 'lake' && s.school === 'frost') c -= 1;
  if (st.map === 'peak' && id === 'lightning') c -= 1;
  if (st.map === 'club' && id === 'charm') c -= 2;
  return Math.max(0, c);
}
const maxMana = (st) => (st.map === 'lake' ? 8 : 10);

export function legalActions(st, p) {
  const w = st.players[p];
  if (st.phase !== 'pick') return [];
  if (w.stun > 0) return ['skip'];
  const acts = ['channel', ...w.spells.filter((id) => costOf(st, p, id) <= w.mana)];
  if (w.ult >= ULT_CHARGE) acts.push('ult');
  return acts;
}

// ---------------------------------------------------------------- resolution
const clone = (o) => JSON.parse(JSON.stringify(o));

function attackPower(st, from, spell, base) {
  const w = st.players[from];
  let d = base;
  if (spell.school === 'fire' && w.hero === 'ember') d *= 1.25;
  if (spell.school === 'fire' && st.map === 'volcano') d *= 1.25;
  if (spell.school === 'frost' && w.hero === 'frost') d *= 1.25;
  if (spell.school === 'shadow' && w.hero === 'siren') d *= 1.15;
  if (spell.school === 'shadow' && st.map === 'crypt') d *= 1.3;
  return d;
}

// actions: [a0, a1] where each is a spell id, 'ult' or 'skip'. Mutates `st`, returns events.
export function resolveRound(st, actions, rng = Math.random) {
  const ev = [];
  const P = st.players;
  const acts = actions.map((a, p) => (P[p].stun > 0 ? 'skip' : a));
  const dmgTaken = [0, 0];
  // 1. pay
  acts.forEach((a, p) => {
    if (a === 'ult') { P[p].ult = 0; ev.push({ t: 'cast', p, spell: 'ult', ult: HEROES[P[p].hero].ult.id }); return; }
    if (a === 'skip') { ev.push({ t: 'stunned', p }); return; }
    P[p].mana -= costOf(st, p, a); ev.push({ t: 'cast', p, spell: a });
  });
  // 2. counterspells
  const live = acts.slice();
  acts.forEach((a, p) => {
    const q = 1 - p;
    if (a === 'counter' && live[p] === 'counter' && acts[q] !== 'ult' && acts[q] !== 'skip' && acts[q] !== 'counter') { live[q] = 'countered'; ev.push({ t: 'countered', p: q, by: p, spell: acts[q] }); }
  });
  const shield = live.map((a) => a === 'shield');
  const mirror = live.map((a) => a === 'mirror');
  // 3. supports
  live.forEach((a, p) => {
    const s = SPELLS[a]; const w = P[p];
    if (!s || s.kind !== 'support') return;
    if (s.heal) heal(st, p, s.heal, ev);
    if (s.cleanse) { w.burn = w.poison = w.weaken = null; w.chill = 0; ev.push({ t: 'status', p, status: 'cleansed' }); }
    if (a === 'empower') { w.empower = true; ev.push({ t: 'status', p, status: 'empowered' }); }
    if (s.barrier) { w.barrier = { pct: s.barrier[0], turns: s.barrier[1] }; ev.push({ t: 'status', p, status: 'stoneskin' }); }
  });
  // ultimate support parts (Rebirth)
  acts.forEach((a, p) => {
    if (a !== 'ult') return; const u = HEROES[P[p].hero].ult; const w = P[p];
    if (u.heal) heal(st, p, u.heal, ev);
    if (u.cleanse) { w.burn = w.poison = w.weaken = null; w.chill = 0; ev.push({ t: 'status', p, status: 'cleansed' }); }
    if (u.barrier) { w.barrier = { pct: u.barrier[0], turns: u.barrier[1] }; ev.push({ t: 'status', p, status: 'stoneskin' }); }
  });
  // 4. attacks & curses
  const strikes = [];
  live.forEach((a, p) => {
    if (a === 'ult') { const u = HEROES[P[p].hero].ult; if (u.dmg || u.stun || u.weaken) strikes.push({ from: p, spell: { ...u, kind: 'attack', school: P[p].hero === 'siren' ? 'shadow' : P[p].hero === 'ember' ? 'fire' : 'arcane', isUlt: true }, id: 'ult' }); return; }
    const s = SPELLS[a];
    if (s && (s.kind === 'attack' || s.kind === 'curse')) strikes.push({ from: p, spell: s, id: a });
  });
  for (const k of strikes) {
    let from = k.from, to = 1 - k.from; const s = k.spell;
    if (mirror[to] && !s.noReflect && !s.isUlt && !s.unblockable) { ev.push({ t: 'reflect', p: to, spell: k.id }); [from, to] = [to, from]; }
    land(st, from, to, s, k.id, { shield: shield[to] && from !== to ? true : shield[to], reflected: from !== k.from }, ev, dmgTaken);
  }
  // 5. channel
  live.forEach((a, p) => { if (a === 'channel') { P[p].mana += 3; ev.push({ t: 'mana', p, amount: 3 }); } });
  // 6. end of round
  for (let p = 0; p < 2; p++) {
    const w = P[p];
    for (const kind of ['burn', 'poison']) {
      if (!w[kind]) continue;
      const d = w[kind].dmg; w.hp -= d; dmgTaken[p] += d; ev.push({ t: 'dot', p, kind, dmg: d });
      if (--w[kind].turns <= 0) w[kind] = null;
    }
    if (st.map === 'volcano') { w.hp -= 2; dmgTaken[p] += 2; ev.push({ t: 'map', p, dmg: 2, text: 'Scorching heat' }); }
  }
  if (st.map === 'peak' && st.round % 3 === 0) {
    const p = rng() < 0.5 ? 0 : 1; P[p].hp -= 10; dmgTaken[p] += 10; ev.push({ t: 'map', p, dmg: 10, text: 'Lightning strike!' });
  }
  const lower = P[0].hp === P[1].hp ? -1 : P[0].hp < P[1].hp ? 0 : 1;
  for (let p = 0; p < 2; p++) {
    const w = P[p];
    let gain = 2 + (w.hero === 'storm' ? 1 : 0) + (st.map === 'club' && lower === p ? 1 : 0) - w.chill;
    w.chill = 0;
    w.mana = Math.max(0, Math.min(maxMana(st), w.mana + gain));
    if (w.weaken && acts[p] !== 'skip' && --w.weaken.turns <= 0) w.weaken = null;
    if (w.barrier && --w.barrier.turns <= 0) w.barrier = null;
    if (acts[p] === 'skip') w.stun = Math.max(0, w.stun - 1);
    if (acts[p] !== 'ult') w.ult = Math.min(ULT_CHARGE, w.ult + 1 + (dmgTaken[p] >= 12 ? 1 : 0));
  }
  st.last = { actions: acts, events: ev, round: st.round };
  const ko = P.map((w) => w.hp <= 0);
  if (ko[0] || ko[1] || st.round >= st.maxRounds) {
    st.phase = 'over';
    // Both fall in the same round: whoever is left with more health (less overkill) wins.
    if (ko[0] && ko[1]) { st.draw = P[0].hp === P[1].hp; st.winner = st.draw ? null : P[0].hp > P[1].hp ? 0 : 1; }
    else if (ko[0] || ko[1]) st.winner = ko[0] ? 1 : 0;
    else { const pct = P.map((w) => w.hp / w.maxHp); st.draw = pct[0] === pct[1]; st.winner = st.draw ? null : pct[0] > pct[1] ? 0 : 1; }
    P.forEach((w) => { w.hp = Math.max(0, w.hp); });
  } else st.round++;
  return ev;
}

function heal(st, p, amount, ev) {
  const w = st.players[p];
  let h = amount * (w.hero === 'druid' ? 1.3 : 1) * (st.map === 'crypt' ? 0.7 : 1);
  h = Math.round(Math.min(h, w.maxHp - w.hp));
  if (h > 0) { w.hp += h; w.healed += h; }
  ev.push({ t: 'heal', p, amount: Math.max(0, h) });
}

function land(st, from, to, s, id, { shield, reflected }, ev, dmgTaken) {
  const A = st.players[from], T = st.players[to];
  const blockedByShield = shield && !s.pierce && !s.unblockable && s.kind === 'attack' && to !== from;
  if (s.dmg) {
    let d = attackPower(st, from, s, s.dmg);
    if (A.empower) { d *= 1.5; A.empower = false; }
    if (A.weaken) d *= 1 - A.weaken.pct;
    let blocked = 0;
    if (blockedByShield) {
      const through = s.shieldDmg || (s.isUlt ? d / 2 : 0);
      blocked = d - through; d = through;
      if (T.hero === 'knight' && blocked > 0) { const back = Math.round(blocked * 0.5); A.hp -= back; dmgTaken[from] += back; ev.push({ t: 'hit', p: from, dmg: back, spell: 'shield', thorns: true }); }
    }
    if (T.barrier) d *= 1 - T.barrier.pct;
    d = Math.round(d);
    T.hp -= d; A.dealt += d; dmgTaken[to] += d;
    ev.push({ t: 'hit', p: to, from, dmg: d, spell: id, blocked: blockedByShield, reflected });
    if (s.lifesteal && d > 0) heal(st, from, d * s.lifesteal, ev);
  }
  if (blockedByShield && s.kind === 'attack') return; // shields also stop an attack's side effects
  if (s.burn) { const turns = s.burn[1] + (A.hero === 'ember' ? 1 : 0); T.burn = { dmg: s.burn[0], turns }; ev.push({ t: 'status', p: to, status: 'burning' }); }
  if (s.chill) { T.chill += s.chill + (A.hero === 'frost' ? 1 : 0) + (st.map === 'lake' ? 1 : 0); ev.push({ t: 'status', p: to, status: 'chilled' }); }
  if (s.poison) { const m = (A.hero === 'siren' ? 1.15 : 1) * (st.map === 'crypt' ? 1.3 : 1); T.poison = { dmg: Math.round(s.poison[0] * m), turns: s.poison[1] }; ev.push({ t: 'status', p: to, status: 'poisoned' }); }
  if (s.weaken) { T.weaken = { pct: s.weaken[0], turns: s.weaken[1] }; ev.push({ t: 'status', p: to, status: 'weakened' }); }
  if (s.stun) { T.stun = Math.max(T.stun, s.stun); ev.push({ t: 'status', p: to, status: id === 'ult' ? 'frozen' : 'charmed' }); }
}

// ---------------------------------------------------------------- robot brain
// Expected-value search over both players' options with an opponent model; the
// villain's `skill` sets how sharp the model is and how often it picks the best line.
function evaluate(st, me) {
  const a = st.players[me], b = st.players[1 - me];
  if (st.phase === 'over') return st.winner === me ? 1000 : st.winner === null ? 0 : -1000;
  const dot = (w) => (w.burn ? w.burn.dmg * w.burn.turns : 0) + (w.poison ? w.poison.dmg * w.poison.turns : 0);
  const ha = a.hp - dot(a), hb = b.hp - dot(b);
  let v = ha - hb;
  // Mana and ultimate charge are worth roughly what they can turn into.
  v += 2.6 * (Math.min(a.mana, 8) - Math.min(b.mana, 8)) + 3 * (a.ult - b.ult);
  v += (a.barrier ? 7 * a.barrier.turns : 0) - (b.barrier ? 7 * b.barrier.turns : 0) + (a.empower ? 7 : 0) - (b.empower ? 7 : 0);
  v += (b.stun ? 16 : 0) - (a.stun ? 16 : 0) + (b.weaken ? 4 * b.weaken.turns : 0) - (a.weaken ? 4 * a.weaken.turns : 0) + (b.chill - a.chill) * 2.6;
  // Being low is extra dangerous; overhealing a healthy wizard is wasted.
  v += (ha < 30 ? -(30 - ha) * 0.7 : 0) - (hb < 30 ? -(30 - hb) * 0.7 : 0);
  return v;
}

function opponentModel(st, me, skill) {
  const opp = 1 - me; const acts = legalActions(st, opp);
  const O = st.players[opp], M = st.players[me];
  if (skill < 0.3) return acts.map((id) => [id, 1 / acts.length]);
  const w = acts.map((id) => {
    if (id === 'skip') return 1;
    if (id === 'ult') return 6;
    const s = SPELLS[id];
    let x = 1;
    if (s.kind === 'attack') x = 2.4 + (M.hp < 30 ? 1.5 : 0) + (s.cost >= 4 ? 0.6 : 0);
    if (s.kind === 'curse') x = 1.6;
    if (s.kind === 'guard') x = 0.8 + (M.mana >= 5 || M.ult >= ULT_CHARGE ? 1.8 : 0);
    if (id === 'heal' || id === 'purify') x = O.hp < O.maxHp * 0.45 ? 2.6 : 0.4;
    if (id === 'channel') x = O.mana <= 2 ? 2.2 : 0.5;
    return x;
  });
  const sharp = 0.5 + skill;
  const ww = w.map((x) => Math.pow(x, sharp));
  const sum = ww.reduce((s, x) => s + x, 0);
  return acts.map((id, i) => [id, ww[i] / sum]);
}

export function aiChoose(st, me, { skill = 0.5, rng = Math.random } = {}) {
  const mine = legalActions(st, me);
  if (mine.length <= 1) return mine[0] || 'channel';
  // Sloppy wizards sometimes just fling something.
  if (rng() < (1 - skill) * 0.35) return mine[Math.floor(rng() * mine.length)];
  const model = opponentModel(st, me, skill);
  const scored = mine.map((a) => {
    let ev = 0;
    for (const [b, pr] of model) {
      const sim = clone(st);
      resolveRound(sim, me === 0 ? [a, b] : [b, a], () => 0.5);
      ev += pr * evaluate(sim, me);
    }
    return [a, ev];
  });
  // Softmax: low skill = high temperature (more random, more mistakes).
  const temp = 1 + Math.pow(1 - skill, 1.5) * 30;
  const max = Math.max(...scored.map(([, v]) => v));
  const ws = scored.map(([, v]) => Math.exp((v - max) / temp));
  const total = ws.reduce((s, x) => s + x, 0);
  let r = rng() * total;
  for (let i = 0; i < scored.length; i++) { r -= ws[i]; if (r <= 0) return scored[i][0]; }
  return scored[scored.length - 1][0];
}

export function villainBuild(v) {
  return { hero: v.hero, spells: v.spells, look: v.look, name: v.name.split(',')[0], hpBonus: v.hpBonus };
}

export const describeAction = (st, p, a) => (a === 'ult' ? HEROES[st.players[p].hero].ult : a === 'skip' ? { name: 'Spellbound', emoji: '💫' } : SPELLS[a]);
