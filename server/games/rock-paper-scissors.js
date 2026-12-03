import { GameError } from './shared.js';

const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const MAX_ROUNDS = 15; // safety valve for endless draws

export default {
  id: 'rock-paper-scissors',
  sanitizeOptions: () => ({}),
  init() {
    return { round: 1, wins: [0, 0], picks: [null, null], history: [], target: 2, done: false };
  },
  action(s, idx, a) {
    if (a.type !== 'pick') throw new GameError('Unknown move');
    if (s.done) throw new GameError('The match is over');
    if (!BEATS[a.choice]) throw new GameError('Choose rock, paper or scissors');
    if (s.picks[idx]) throw new GameError('You already locked in 🔒', 'duplicate');
    s.picks[idx] = a.choice;
    if (s.picks[0] && s.picks[1]) {
      const [p0, p1] = s.picks;
      const winner = p0 === p1 ? null : BEATS[p0] === p1 ? 0 : 1;
      if (winner !== null) s.wins[winner]++;
      s.history.push({ round: s.round, picks: [p0, p1], winner });
      s.picks = [null, null];
      s.round++;
      if (s.wins[0] >= s.target || s.wins[1] >= s.target || s.round > MAX_ROUNDS) s.done = true;
    }
  },
  view(s, idx) {
    return {
      round: s.round, wins: s.wins, target: s.target, done: s.done, history: s.history,
      myPick: s.picks[idx], partnerLocked: !!s.picks[1 - idx],
    };
  },
  result(s) {
    if (!s.done) return null;
    const [a, b] = s.wins;
    return {
      winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores: s.wins,
      summary: { rounds: s.history }, highlights: [{}, {}],
    };
  },
};
