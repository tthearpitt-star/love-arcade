import { GameError } from './shared.js';
import { WORDS } from '../content/words.js';
import { sample, shuffle, normalizeAnswer, clampStr } from '../util.js';

const ROUND_MS = 60_000;

function scramble(word) {
  for (let i = 0; i < 10; i++) {
    const s = shuffle(word.split('')).join('');
    if (s !== word) return s;
  }
  return word.split('').reverse().join('');
}

function startRound(s) {
  const w = s.words[s.i];
  s.scrambled = scramble(w.word);
  s.hints = [0, 0]; s.solvedBy = null; s.phase = 'play'; s.next = [false, false];
  s.deadline = Date.now() + ROUND_MS;
}

function endRound(s, solver) {
  const w = s.words[s.i];
  let points = 0;
  if (solver !== null) { points = Math.max(3, 10 - 3 * s.hints[solver]); s.scores[solver] += points; }
  s.solvedBy = solver; s.phase = 'reveal'; s.deadline = null;
  s.results.push({ word: w.word, solvedBy: solver, points, hints: s.hints.slice() });
}

export default {
  id: 'word-scramble',
  realtime: true,
  sanitizeOptions: (o = {}) => ({ count: [4, 6, 8].includes(o.count) ? o.count : 6 }),
  init({ options }) {
    const s = { words: sample(WORDS, options.count), i: 0, scores: [0, 0], results: [], done: false };
    startRound(s);
    return s;
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'guess') {
      if (s.phase !== 'play') throw new GameError('This round is over');
      const guess = normalizeAnswer(clampStr(a.text, 40)).replace(/ /g, '');
      if (!guess) throw new GameError('Type your answer');
      if (guess !== s.words[s.i].word) throw new GameError('Not quite — keep trying! 💭', 'wrong');
      endRound(s, idx);
      return;
    }
    if (a.type === 'hint') {
      if (s.phase !== 'play') throw new GameError('This round is over');
      const max = s.words[s.i].word.length - 2;
      if (s.hints[idx] >= Math.min(3, max)) throw new GameError('No more hints for this word');
      s.hints[idx]++;
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      s.next[idx] = true;
      if (s.next[0] && s.next[1]) {
        s.i++;
        if (s.i >= s.words.length) { s.done = true; s.phase = 'done'; } else startRound(s);
      }
      return;
    }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'play' ? s.deadline : null),
  onTimer(s) { if (s.phase === 'play') endRound(s, null); },
  onResume(s) { if (s.phase === 'play') s.deadline = Date.now() + ROUND_MS; },
  view(s, idx) {
    const w = s.words[Math.min(s.i, s.words.length - 1)];
    const showAnswer = s.phase !== 'play';
    return {
      i: s.i, total: s.words.length, phase: s.phase, deadline: s.deadline, scores: s.scores, done: s.done,
      scrambled: s.scrambled, category: w.category, length: w.word.length,
      hint: w.word.slice(0, s.hints[idx]), hintsUsed: s.hints[idx], partnerHints: s.hints[1 - idx],
      answer: showAnswer ? w.word : null, solvedBy: s.solvedBy,
      waitingNext: s.next?.[idx] && !s.next?.[1 - idx],
      nextPoints: Math.max(3, 10 - 3 * s.hints[idx]),
    };
  },
  result(s) {
    if (!s.done) return null;
    const [a, b] = s.scores;
    return { winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores: s.scores, summary: { results: s.results }, highlights: [{}, {}] };
  },
};
