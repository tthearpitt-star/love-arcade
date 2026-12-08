// Shared game "kits" for the After Dark games: each returns a complete game
// module (same contract as ./shared.js) — a game is a kit + its own content.
import { GameError, other } from './shared.js';
import { sample } from '../util.js';

const both = (a) => a[0] !== null && a[1] !== null;
const coopResult = (scores, summary = {}, highlights = [{}, {}]) => ({ winner: null, draw: false, coop: true, scores, summary, highlights });
const coop = coopResult;
const nextBoth = (s, idx, onBoth) => { s.next[idx] = true; if (s.next[0] && s.next[1]) { s.next = [false, false]; onBoth(); } };
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

// ---------- Both pick secretly → reveal together → sync score ----------
export function choiceKit({ id, pool, count = 10, counts = [6, 10, 14], pickMs = 0, autoNextMs = 0, labels, ordered = false }) {
  const map = Object.fromEntries(pool.map((q) => [q.id, q]));
  const reveal = (s) => { s.results.push({ q: s.qs[s.i], picks: s.picks.slice() }); s.phase = 'reveal'; s.deadline = autoNextMs ? Date.now() + autoNextMs : null; };
  const advance = (s) => {
    s.i++; s.picks = [null, null]; s.next = [false, false]; s.phase = 'pick'; s.deadline = pickMs ? Date.now() + pickMs : null;
    if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; s.deadline = null; }
  };
  const agreeOf = (s) => s.results.filter((r) => r.picks[0] === r.picks[1] && r.picks[0] >= 0).length;
  return {
    id, realtime: !!(pickMs || autoNextMs),
    sanitizeOptions: (o = {}) => (ordered ? { count: pool.length } : { count: counts.includes(o.count) ? o.count : count }),
    init: ({ options }) => ({ qs: (ordered ? pool : sample(pool, Math.min(options.count, pool.length))).map((q) => q.id), i: 0, picks: [null, null], next: [false, false], phase: 'pick', deadline: pickMs ? Date.now() + pickMs : null, results: [], done: false }),
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'pick') {
        if (s.phase !== 'pick') throw new GameError('Wait for the next one');
        const q = map[s.qs[s.i]];
        if (!Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.options.length) throw new GameError('Pick one of the options');
        if (s.picks[idx] !== null) throw new GameError('You already chose 🔒', 'duplicate');
        s.picks[idx] = a.choice;
        if (both(s.picks)) reveal(s);
        return;
      }
      if (a.type === 'next') { if (s.phase !== 'reveal') throw new GameError('Not yet!'); return nextBoth(s, idx, () => advance(s)); }
      throw new GameError('Unknown move');
    },
    nextTimer: (s) => (s.phase === 'pick' || s.phase === 'reveal' ? s.deadline : null),
    onTimer(s) {
      if (s.phase === 'pick') { s.picks = s.picks.map((p) => (p === null ? -1 : p)); reveal(s); }
      else if (s.phase === 'reveal') advance(s);
    },
    onResume(s) { if (s.deadline) s.deadline = Date.now() + (s.phase === 'pick' ? pickMs : autoNextMs); },
    view(s, idx) {
      const q = map[s.qs[Math.min(s.i, s.qs.length - 1)]];
      return {
        i: s.i, total: s.qs.length, phase: s.phase, done: s.done, deadline: s.deadline, pickMs, autoNextMs,
        question: { prompt: q.prompt, options: q.options }, myPick: s.picks[idx], partnerLocked: s.picks[1 - idx] !== null,
        reveal: s.phase === 'reveal' ? s.results[s.results.length - 1].picks : null, waitingNext: s.next[idx] && !s.next[1 - idx],
        agree: agreeOf(s), answered: s.results.length,
        plan: s.done && ordered ? s.results.map((r) => ({ prompt: map[r.q].prompt, options: map[r.q].options, picks: r.picks })) : null,
      };
    },
    result(s) {
      if (!s.done) return null;
      const agree = agreeOf(s);
      const pct = Math.round((agree / Math.max(1, s.results.length)) * 100);
      const label = labels ? labels.find(([min]) => pct >= min)[1] : null;
      return coopResult([agree, agree], { syncPct: pct, label, rounds: s.results.map((r) => ({ ...map[r.q], picks: r.picks })) }, [{ syncPct: pct }, { syncPct: pct }]);
    },
  };
}

// ---------- Both point at who is "more likely to…" ----------
export const likelyKit = ({ id, pool, adult = false }) => ({
  id, adult,
  sanitizeOptions: (o = {}) => ({ count: oneOf(o.count, [8, 12, 16], 12) }),
  init: ({ options }) => ({ qs: sample(pool, Math.min(options.count, pool.length)), i: 0, picks: [null, null], phase: 'pick', next: [false, false], tally: [0, 0], agree: 0, results: [], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'pick') {
      if (s.phase !== 'pick') throw new GameError('Wait for the next one');
      if (!['me', 'partner'].includes(a.who)) throw new GameError('Point at someone! 👉');
      if (s.picks[idx] !== null) throw new GameError('You already pointed 🔒', 'duplicate');
      s.picks[idx] = a.who === 'me' ? idx : other(idx);
      if (both(s.picks)) {
        s.picks.forEach((t) => { s.tally[t]++; });
        const same = s.picks[0] === s.picks[1];
        if (same) s.agree++;
        s.results.push({ q: s.qs[s.i], targets: s.picks.slice(), same });
        s.phase = 'reveal';
      }
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      return nextBoth(s, idx, () => { s.i++; s.picks = [null, null]; s.phase = 'pick'; if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; } });
    }
    throw new GameError('Unknown move');
  },
  view: (s, idx) => ({
    i: s.i, total: s.qs.length, phase: s.phase, done: s.done, prompt: s.qs[Math.min(s.i, s.qs.length - 1)],
    myPick: s.picks[idx] === null ? null : s.picks[idx] === idx ? 'me' : 'partner', partnerLocked: s.picks[1 - idx] !== null,
    reveal: s.phase === 'reveal' ? s.results[s.results.length - 1] : null, tally: s.tally, agree: s.agree, answered: s.results.length,
    waitingNext: s.next[idx] && !s.next[1 - idx], results: s.done ? s.results : [],
  }),
  result(s) {
    if (!s.done) return null;
    const pct = Math.round((s.agree / Math.max(1, s.results.length)) * 100);
    return coop([s.agree, s.agree], { syncPct: pct, tally: s.tally, results: s.results }, [{ syncPct: pct }, { syncPct: pct }]);
  },
});
