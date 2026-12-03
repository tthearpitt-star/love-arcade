import { GameError } from './shared.js';
import { RIDDLES, RIDDLE_MAP } from '../content/emoji-riddles.js';
import { sample, answerMatches, clampStr } from '../util.js';

const TIME_MS = 30_000;

function reveal(s) {
  const r = RIDDLE_MAP[s.ids[s.i]];
  const res = s.guesses.map((g) => ({ text: g?.text ?? '', correct: !!g?.correct, ms: g?.ms ?? null }));
  const pts = [0, 0];
  res.forEach((g, p) => { if (g.correct) pts[p] += 10; });
  if (s.timed) {
    const correct = [0, 1].filter((p) => res[p].correct);
    if (correct.length === 1) pts[correct[0]] += 5;
    else if (correct.length === 2 && res[0].ms !== res[1].ms) pts[res[0].ms < res[1].ms ? 0 : 1] += 5;
  }
  s.scores[0] += pts[0]; s.scores[1] += pts[1];
  s.results.push({ id: r.id, answer: r.answers[0], guesses: res, points: pts });
  s.phase = 'reveal'; s.deadline = null;
}

function startRound(s) {
  s.guesses = [null, null]; s.next = [false, false]; s.phase = 'guess';
  s.roundStart = Date.now();
  s.deadline = s.timed ? s.roundStart + TIME_MS : null;
}

export default {
  id: 'emoji-riddles',
  realtime: true,
  sanitizeOptions: (o = {}) => ({ timed: o.timed === true, count: [5, 8, 10].includes(o.count) ? o.count : 8 }),
  init({ options }) {
    const s = { ids: sample(RIDDLES, options.count).map((r) => r.id), i: 0, timed: options.timed, scores: [0, 0], results: [], done: false };
    startRound(s);
    return s;
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'guess' || a.type === 'pass') {
      if (s.phase !== 'guess') throw new GameError('Wait for the next riddle');
      if (s.guesses[idx]) throw new GameError('You already locked in 🔒', 'duplicate');
      const text = a.type === 'pass' ? '' : clampStr(a.text, 80).trim();
      if (a.type === 'guess' && !text) throw new GameError('Type a guess first');
      s.guesses[idx] = { text, correct: text ? answerMatches(text, RIDDLE_MAP[s.ids[s.i]].answers) : false, ms: Date.now() - s.roundStart };
      if (s.guesses[0] && s.guesses[1]) reveal(s);
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      s.next[idx] = true;
      if (s.next[0] && s.next[1]) {
        s.i++;
        if (s.i >= s.ids.length) { s.done = true; s.phase = 'done'; } else startRound(s);
      }
      return;
    }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'guess' && s.deadline ? s.deadline : null),
  onTimer(s) { if (s.phase === 'guess') reveal(s); },
  onResume(s) { if (s.phase === 'guess' && s.timed) { s.roundStart = Date.now(); s.deadline = s.roundStart + TIME_MS; } },
  view(s, idx) {
    const r = RIDDLE_MAP[s.ids[Math.min(s.i, s.ids.length - 1)]];
    const last = s.results[s.results.length - 1];
    return {
      i: s.i, total: s.ids.length, phase: s.phase, timed: s.timed, deadline: s.deadline, scores: s.scores, done: s.done,
      emojis: r.emojis, category: r.category,
      myGuess: s.guesses?.[idx]?.text ?? null, locked: !!s.guesses?.[idx], partnerLocked: !!s.guesses?.[1 - idx],
      reveal: s.phase === 'reveal' || s.done ? last : null,
      waitingNext: s.next?.[idx] && !s.next?.[1 - idx],
    };
  },
  result(s) {
    if (!s.done) return null;
    const [a, b] = s.scores;
    return { winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores: s.scores, summary: { results: s.results }, highlights: [{}, {}] };
  },
};
