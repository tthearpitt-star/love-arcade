import { GameError } from './shared.js';
import { WYR, WYR_MAP } from '../content/would-you-rather.js';
import { sample } from '../util.js';

export default {
  id: 'would-you-rather',
  sanitizeOptions: (o = {}) => ({ count: [5, 10, 15].includes(o.count) ? o.count : 10 }),
  init({ options }) {
    return { qs: sample(WYR, options.count).map((q) => q.id), i: 0, picks: [null, null], phase: 'pick', next: [false, false], results: [], done: false };
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'pick') {
      if (s.phase !== 'pick') throw new GameError('Wait for the next question');
      if (a.choice !== 0 && a.choice !== 1) throw new GameError('Pick one of the two options');
      if (s.picks[idx] !== null) throw new GameError('You already chose 🔒', 'duplicate');
      s.picks[idx] = a.choice;
      if (s.picks[0] !== null && s.picks[1] !== null) {
        s.results.push({ q: s.qs[s.i], picks: s.picks.slice() });
        s.phase = 'reveal';
      }
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      s.next[idx] = true;
      if (s.next[0] && s.next[1]) {
        s.i++; s.picks = [null, null]; s.next = [false, false]; s.phase = 'pick';
        if (s.i >= s.qs.length) s.done = true;
      }
      return;
    }
    throw new GameError('Unknown move');
  },
  view(s, idx) {
    const q = WYR_MAP[s.qs[Math.min(s.i, s.qs.length - 1)]];
    const agree = s.results.filter((r) => r.picks[0] === r.picks[1]).length;
    return {
      i: s.i, total: s.qs.length, phase: s.phase, done: s.done,
      question: { a: q.a, b: q.b },
      myPick: s.picks[idx], partnerLocked: s.picks[1 - idx] !== null,
      reveal: s.phase === 'reveal' ? s.results[s.results.length - 1].picks : null,
      waitingNext: s.next[idx] && !s.next[1 - idx],
      agree, answered: s.results.length,
      results: s.done ? s.results.map((r) => ({ ...WYR_MAP[r.q], picks: r.picks })) : null,
    };
  },
  result(s) {
    if (!s.done) return null;
    const agree = s.results.filter((r) => r.picks[0] === r.picks[1]).length;
    const syncPct = Math.round((agree / s.results.length) * 100);
    return {
      winner: null, draw: false, coop: true, scores: [agree, agree],
      summary: { syncPct, rounds: s.results.map((r) => ({ a: WYR_MAP[r.q].a, b: WYR_MAP[r.q].b, picks: r.picks })) },
      highlights: [{ syncPct: s.results.length >= 10 ? syncPct : null }, { syncPct: s.results.length >= 10 ? syncPct : null }],
    };
  },
};

