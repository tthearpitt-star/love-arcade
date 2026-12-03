import { GameError, requireTurn, other } from './shared.js';
import { shuffle, sample } from '../util.js';

const FACES = ['💗', '🌸', '🍓', '🦄', '🌈', '⭐', '🍭', '🐰', '🎀', '🧁', '🌙', '🍑', '🐻', '🦋', '🍒', '🎈'];
const MISMATCH_MS = 1100;

export default {
  id: 'memory-match',
  realtime: true,
  sanitizeOptions: (o = {}) => ({ pairs: [8, 10, 12].includes(o.pairs) ? o.pairs : 8 }),
  init({ first, options }) {
    const faces = sample(FACES, options.pairs);
    return {
      cards: shuffle([...faces, ...faces]), matched: Array(options.pairs * 2).fill(null), flipped: [],
      turn: first, scores: [0, 0], streak: 0, bestStreak: [0, 0], phase: 'flip', hideAt: null, done: false, misses: [0, 0],
    };
  },
  action(s, idx, a) {
    if (a.type !== 'flip') throw new GameError('Unknown move');
    if (s.done) throw new GameError('The board is cleared');
    requireTurn(s, idx);
    if (s.phase !== 'flip') throw new GameError('Hold on… cards are flipping back');
    const i = a.index;
    if (!Number.isInteger(i) || i < 0 || i >= s.cards.length) throw new GameError('Pick a card');
    if (s.matched[i] !== null || s.flipped.includes(i)) throw new GameError('That card is already face up');
    s.flipped.push(i);
    if (s.flipped.length < 2) return;
    const [x, y] = s.flipped;
    if (s.cards[x] === s.cards[y]) {
      s.matched[x] = idx; s.matched[y] = idx; s.scores[idx]++; s.flipped = [];
      s.streak++; s.bestStreak[idx] = Math.max(s.bestStreak[idx], s.streak);
      if (s.matched.every((m) => m !== null)) s.done = true;
    } else {
      s.misses[idx]++;
      s.phase = 'mismatch'; s.hideAt = Date.now() + MISMATCH_MS;
    }
  },
  nextTimer: (s) => (s.phase === 'mismatch' ? s.hideAt : null),
  onTimer(s) {
    if (s.phase !== 'mismatch') return;
    s.flipped = []; s.phase = 'flip'; s.hideAt = null; s.streak = 0; s.turn = other(s.turn);
  },
  onResume(s) { if (s.phase === 'mismatch') s.hideAt = Date.now() + MISMATCH_MS; },
  view(s, idx) {
    return {
      cards: s.cards.map((face, i) => ({
        face: s.matched[i] !== null || s.flipped.includes(i) ? face : null,
        owner: s.matched[i],
        up: s.flipped.includes(i),
      })),
      turn: s.turn, yourTurn: !s.done && s.turn === idx && s.phase === 'flip', scores: s.scores, phase: s.phase,
      streak: s.streak, done: s.done, pairsLeft: s.matched.filter((m) => m === null).length / 2,
    };
  },
  result(s) {
    if (!s.done) return null;
    const [a, b] = s.scores;
    return {
      winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores: s.scores,
      summary: { bestStreak: s.bestStreak, misses: s.misses },
      highlights: [{ memoryStreak: s.bestStreak[0] }, { memoryStreak: s.bestStreak[1] }],
    };
  },
};
