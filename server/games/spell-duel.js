// 🪄 Spell Duel — online partner duels. Rules live in the shared engine
// (public/js/shared/spellduel.js) so the robot mode on the phone plays the same game.
//
// Phases: prep (each picks a wizard + 6 spells, then readies) → pick (both lock a
// spell in secret) → the round resolves instantly and the next pick begins → over.
import { GameError } from './shared.js';
import { MAPS, MAP_MAP, LENGTHS, HEROES, SPELLS, createDuel, sanitizeBuild, legalActions, resolveRound, costOf, ULT_CHARGE } from '../../public/js/shared/spellduel.js';
import { pick } from '../util.js';

const PREP_MS = 120_000;
const PICK_MS = 45_000;

const publicWizard = (w) => ({
  hero: w.hero, name: w.name, look: w.look, spells: w.spells, hp: w.hp, maxHp: w.maxHp, mana: w.mana, ult: w.ult,
  burn: w.burn, poison: w.poison, weaken: w.weaken, barrier: w.barrier, chill: w.chill, empower: w.empower, stun: w.stun,
});

const spellDuel = {
  id: 'spell-duel',
  realtime: true, // pause the clock if someone drops
  noLog: ['build'],
  sanitizeOptions: (o = {}) => ({
    map: o.map === 'random' || MAP_MAP[o.map] ? o.map : 'random',
    length: LENGTHS[o.length] ? o.length : 'classic',
  }),
  init({ options, now }) {
    const map = options.map === 'random' ? pick(MAPS).id : options.map;
    return { phase: 'prep', map, length: options.length, builds: [null, null], ready: [false, false], duel: null, picks: [null, null], deadline: now + PREP_MS, left: null, history: [] };
  },
  action(s, idx, a, { now }) {
    if (s.phase === 'over') throw new GameError('The duel is over');
    if (a.type === 'build') {
      if (s.phase !== 'prep') throw new GameError('The duel has begun!');
      s.builds[idx] = sanitizeBuild(a.build || {});
      s.ready[idx] = false;
      return;
    }
    if (a.type === 'ready') {
      if (s.phase !== 'prep') throw new GameError('The duel has begun!');
      if (a.build) s.builds[idx] = sanitizeBuild(a.build);
      s.builds[idx] ||= sanitizeBuild({});
      s.ready[idx] = true;
      if (s.ready.every(Boolean)) begin(s, now);
      return;
    }
    if (a.type === 'unready') {
      if (s.phase !== 'prep') throw new GameError('The duel has begun!');
      s.ready[idx] = false;
      return;
    }
    if (a.type === 'cast') {
      if (s.phase !== 'pick') throw new GameError('Get ready first 🪄');
      if (s.picks[idx]) throw new GameError('Spell locked in — waiting for your rival', 'duplicate');
      if (!legalActions(s.duel, idx).includes(a.spell)) throw new GameError('You can\'t cast that right now');
      s.picks[idx] = a.spell;
      autoStunned(s);
      if (s.picks.every(Boolean)) clash(s, now);
      return;
    }
    if (a.type === 'surrender') {
      if (s.phase !== 'pick') throw new GameError('Nothing to surrender yet');
      s.duel.phase = 'over'; s.duel.winner = 1 - idx; s.surrendered = idx; s.phase = 'over';
      return;
    }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'over' || s.left != null ? null : s.deadline),
  onTimer(s, { now }) {
    if (s.phase === 'prep') {
      s.builds = s.builds.map((b) => b || sanitizeBuild({}));
      begin(s, now);
    } else if (s.phase === 'pick') {
      // Out of time: whoever didn't pick channels mana (or stays spellbound).
      s.picks = s.picks.map((p, i) => p || (legalActions(s.duel, i)[0] === 'skip' ? 'skip' : 'channel'));
      clash(s, now);
    }
  },
  onPause(s, { now }) { if (s.phase !== 'over') s.left = Math.max(5000, s.deadline - now); },
  onResume(s, { now }) { if (s.left != null) { s.deadline = now + s.left; s.left = null; } },
  view(s, idx) {
    const d = s.duel;
    return {
      phase: s.phase, map: s.map, length: s.length, deadline: s.left != null ? null : s.deadline,
      prepMs: PREP_MS, pickMs: PICK_MS,
      ready: s.ready, myBuild: s.builds[idx],
      round: d?.round || 0,
      players: d ? d.players.map(publicWizard) : null,
      legal: d && s.phase === 'pick' && !s.picks[idx] ? legalActions(d, idx) : [],
      costs: d ? Object.fromEntries(d.players[idx].spells.map((id) => [id, costOf(d, idx, id)])) : {},
      myPick: s.picks[idx], rivalPicked: !!s.picks[1 - idx],
      last: d?.last || null,
      winner: d?.phase === 'over' ? d.winner : null, draw: d?.draw || false, surrendered: s.surrendered ?? null,
      ultCharge: ULT_CHARGE,
    };
  },
  result(s) {
    if (s.phase !== 'over') return null;
    const d = s.duel; const P = d.players;
    const hpPct = P.map((w) => Math.round((Math.max(0, w.hp) / w.maxHp) * 100));
    return {
      winner: d.draw ? null : d.winner, draw: !!d.draw, coop: false,
      scores: P.map((w) => Math.max(0, w.hp)),
      summary: { map: s.map, rounds: d.last?.round || 0, heroes: P.map((w) => w.hero) },
      highlights: P.map((w, i) => ({ hpPct: hpPct[i], dealt: w.dealt, healed: w.healed, hero: w.hero })),
    };
  },
};

function begin(s, now) {
  s.duel = createDuel({ builds: s.builds, map: s.map, length: s.length });
  s.phase = 'pick'; s.picks = [null, null]; s.deadline = now + PICK_MS; s.left = null;
  autoStunned(s);
}

// A spellbound wizard can't act: lock their "skip" so the round resolves as soon as the other picks.
function autoStunned(s) {
  for (let i = 0; i < 2; i++) if (!s.picks[i] && legalActions(s.duel, i)[0] === 'skip') s.picks[i] = 'skip';
}

function clash(s, now) {
  resolveRound(s.duel, s.picks);
  s.history.push(s.picks.slice());
  if (s.duel.phase === 'over') { s.phase = 'over'; return; }
  s.picks = [null, null]; s.deadline = now + PICK_MS;
  autoStunned(s);
  // Both spellbound at once (rare): resolve straight away.
  if (s.picks.every(Boolean)) clash(s, now);
}

// Exposed for tests.
export const _internals = { HEROES, SPELLS };
export default spellDuel;
