// 🔥 After Dark (18+). Every game here has `adult: true`: the engine refuses to
// start one unless BOTH players have confirmed they're 18+ and opted in.
import { GameError, other, requireTurn } from './shared.js';
import { choiceKit, likelyKit } from './kits.js';
import { truthOrDareAfterDark } from './truth-or-dare.js';
import { randInt, sample, pick } from '../util.js';
import { FANTASIES, DICE_ACTIONS, DICE_PLACES, DICE_TIMES, SPINNER_SLOTS, WILD_TRUTHS, WILD_DARES, NEVER_AD, WYR_AD, LIKELY_AD } from '../content/afterdark.js';

const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
const coop = (scores, summary = {}, highlights = [{}, {}]) => ({ winner: null, draw: false, coop: true, scores, summary, highlights });

// ======================= Fantasy Match =======================
// Each of you privately swipes yes / maybe / no. Only things you BOTH said
// yes or maybe to are ever revealed — a "no" stays secret forever.
const LEVEL = { 4: 'both', 3: 'yes-maybe', 2: 'both-maybe' };
const fantasyMatch = {
  id: 'fantasy-match', adult: true,
  sanitizeOptions: (o = {}) => ({ count: oneOf(o.count, [12, 18, 24], 18) }),
  init: ({ options }) => ({ items: sample(FANTASIES, options.count).map((f) => f.id), answers: [[], []], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('All matched up 💞');
    const mine = s.answers[idx];
    if (a.type === 'answer') {
      if (mine.length >= s.items.length) throw new GameError('You\'ve answered everything — waiting for your partner', 'duplicate');
      if (![0, 1, 2].includes(a.v)) throw new GameError('Yes, maybe or no?');
      mine.push(a.v);
    } else if (a.type === 'undo') {
      if (!mine.length) throw new GameError('Nothing to undo');
      mine.pop();
    } else throw new GameError('Unknown move');
    if (s.answers.every((x) => x.length >= s.items.length)) s.done = true;
  },
  matches(s) {
    const map = Object.fromEntries(FANTASIES.map((f) => [f.id, f]));
    return s.items.map((id, k) => ({ ...map[id], sum: s.answers[0][k] + s.answers[1][k], both: s.answers[0][k] > 0 && s.answers[1][k] > 0 }))
      .filter((m) => m.both).map((m) => ({ id: m.id, emoji: m.emoji, text: m.text, level: LEVEL[m.sum] })).sort((a, b) => (a.level === 'both' ? -1 : 0) - (b.level === 'both' ? -1 : 0));
  },
  view(s, idx) {
    const map = Object.fromEntries(FANTASIES.map((f) => [f.id, f]));
    const n = s.answers[idx].length;
    return {
      total: s.items.length, answered: n, partnerAnswered: s.answers[1 - idx].length, done: s.done,
      item: n < s.items.length ? map[s.items[n]] : null,
      matches: s.done ? fantasyMatch.matches(s) : null,
    };
  },
  result(s) { if (!s.done) return null; const m = fantasyMatch.matches(s); return coop([m.length, m.length], { fantasies: m.length }, [{ fantasies: m.length }, { fantasies: m.length }]); },
};

// ======================= Spicy Dice =======================
const spicyDice = {
  id: 'spicy-dice', adult: true,
  sanitizeOptions: (o = {}) => ({ turns: oneOf(o.turns, [6, 10, 14], 10) }),
  init: ({ first, options }) => ({ turn: first, left: options.turns, total: options.turns, phase: 'roll', roll: null, hearts: [0, 0], history: [], rerolled: false, done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    const roll = () => ({ a: randInt(DICE_ACTIONS.length), p: randInt(DICE_PLACES.length), t: randInt(DICE_TIMES.length) });
    if (a.type === 'roll') { requireTurn(s, idx); if (s.phase !== 'roll') throw new GameError('Do it first! 😏'); s.roll = roll(); s.phase = 'do'; return; }
    if (a.type === 'reroll') { requireTurn(s, idx); if (s.phase !== 'do' || s.rerolled) throw new GameError('One re-roll per turn'); s.roll = roll(); s.rerolled = true; return; }
    if (a.type === 'confirm') {
      if (idx === s.turn) throw new GameError('Your partner says when it\'s done 🔥');
      if (s.phase !== 'do') throw new GameError('Nothing to confirm yet');
      if (a.done) s.hearts[s.turn]++;
      s.history.push({ by: s.turn, text: `${DICE_ACTIONS[s.roll.a]} ${DICE_PLACES[s.roll.p]} ${DICE_TIMES[s.roll.t]}`, done: !!a.done });
      s.left--; s.turn = other(s.turn); s.phase = 'roll'; s.roll = null; s.rerolled = false;
      if (s.left <= 0) s.done = true;
      return;
    }
    throw new GameError('Unknown move');
  },
  view: (s, idx) => ({
    turn: s.turn, yourTurn: s.turn === idx, phase: s.phase, hearts: s.hearts, turnNo: s.total - s.left + 1, total: s.total, rerolled: s.rerolled, done: s.done,
    roll: s.roll ? { action: DICE_ACTIONS[s.roll.a], place: DICE_PLACES[s.roll.p], time: DICE_TIMES[s.roll.t] } : null, history: s.history.slice(-3),
  }),
  result: (s) => (s.done ? coop(s.hearts, { history: s.history }) : null),
};

// ======================= Strip Spinner =======================
const stripSpinner = {
  id: 'strip-spinner', adult: true,
  sanitizeOptions: (o = {}) => ({ turns: oneOf(o.turns, [6, 10, 14], 10) }),
  init: ({ first, options }) => ({ turn: first, left: options.turns, total: options.turns, phase: 'spin', slot: null, card: null, spins: 0, hearts: [0, 0], stripped: [0, 0], history: [], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'spin') {
      requireTurn(s, idx);
      if (s.phase !== 'spin') throw new GameError('Finish this one first! 😈');
      s.slot = randInt(SPINNER_SLOTS.length); s.spins++;
      const id = SPINNER_SLOTS[s.slot].id;
      s.card = id === 'truth' ? pick(WILD_TRUTHS) : id === 'dare' ? pick(WILD_DARES) : null;
      s.phase = id === 'lucky' ? 'lucky' : 'do';
      return;
    }
    if (a.type === 'confirm' || a.type === 'chicken') {
      if (s.phase !== 'do' && s.phase !== 'lucky') throw new GameError('Spin first');
      if (a.type === 'confirm' && idx === s.turn && s.phase === 'do') throw new GameError('Your partner says when it\'s done 🔥');
      if (a.type === 'chicken' && idx !== s.turn) throw new GameError('Only the spinner can chicken out');
      const slot = SPINNER_SLOTS[s.slot];
      const done = a.type === 'confirm' && s.phase === 'do';
      if (done) { s.hearts[s.turn]++; if (slot.id === 'strip') s.stripped[s.turn]++; }
      s.history.push({ by: s.turn, slot: slot.id, label: slot.label, card: s.card, done, chicken: a.type === 'chicken' });
      s.left--; s.turn = other(s.turn); s.phase = 'spin'; s.card = null;
      if (s.left <= 0) s.done = true;
      return;
    }
    throw new GameError('Unknown move');
  },
  view: (s, idx) => ({
    turn: s.turn, yourTurn: s.turn === idx, phase: s.phase, slot: s.slot, spins: s.spins, card: s.card, slots: SPINNER_SLOTS,
    hearts: s.hearts, stripped: s.stripped, turnNo: s.total - s.left + 1, total: s.total, history: s.history.slice(-3), done: s.done,
  }),
  result: (s) => (s.done ? coop(s.hearts, { stripped: s.stripped, history: s.history }) : null),
};

const adult = (g) => ({ ...g, adult: true });
export default [
  truthOrDareAfterDark, fantasyMatch, spicyDice, stripSpinner,
  adult(choiceKit({ id: 'never-have-i-ever-ad', pool: NEVER_AD, count: 12, counts: [8, 12, 16] })),
  adult(choiceKit({ id: 'would-you-rather-ad', pool: WYR_AD, count: 12, counts: [8, 12, 16] })),
  likelyKit({ id: 'most-likely-ad', pool: LIKELY_AD, adult: true }),
];
