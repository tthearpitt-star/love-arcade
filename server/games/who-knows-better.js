import { GameError, other } from './shared.js';
import { WKWB, WKWB_MAP } from '../content/who-knows-better.js';
import { sample } from '../util.js';

const subjectOf = (s) => (s.i < s.perPlayer ? s.first : other(s.first));

// Two halves: first the starting player is the subject (partner predicts),
// then roles reverse. A correct prediction scores 1 point for the predictor.
export default {
  id: 'who-knows-better',
  sanitizeOptions: (o = {}) => ({ perPlayer: [3, 5, 7].includes(o.perPlayer) ? o.perPlayer : 5 }),
  init({ first, options }) {
    const n = options.perPlayer;
    return {
      qs: sample(WKWB, n * 2).map((q) => q.id), perPlayer: n, first, i: 0,
      answers: [null, null], phase: 'answer', next: [false, false], scores: [0, 0], results: [], done: false,
    };
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'answer') {
      if (s.phase !== 'answer') throw new GameError('Wait for the next question');
      const q = WKWB_MAP[s.qs[s.i]];
      if (!Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.options.length) throw new GameError('Pick one of the options');
      if (s.answers[idx] !== null) throw new GameError('You already answered 🔒', 'duplicate');
      s.answers[idx] = a.choice;
      if (s.answers[0] !== null && s.answers[1] !== null) {
        const subject = subjectOf(s), predictor = other(subject);
        const correct = s.answers[subject] === s.answers[predictor];
        if (correct) s.scores[predictor]++;
        s.results.push({ q: q.id, subject, answer: s.answers[subject], guess: s.answers[predictor], correct });
        s.phase = 'reveal';
      }
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      s.next[idx] = true;
      if (s.next[0] && s.next[1]) {
        s.i++; s.answers = [null, null]; s.next = [false, false]; s.phase = 'answer';
        if (s.i >= s.qs.length) s.done = true;
      }
      return;
    }
    throw new GameError('Unknown move');
  },
  view(s, idx) {
    const qi = Math.min(s.i, s.qs.length - 1);
    const q = WKWB_MAP[s.qs[qi]];
    const subject = subjectOf(s);
    return {
      i: s.i, total: s.qs.length, perPlayer: s.perPlayer, phase: s.phase, done: s.done, scores: s.scores,
      question: { text: q.text, options: q.options }, subject, youAreSubject: subject === idx,
      myAnswer: s.answers[idx], partnerLocked: s.answers[1 - idx] !== null,
      reveal: s.phase === 'reveal' ? s.results[s.results.length - 1] : null,
      waitingNext: s.next[idx] && !s.next[1 - idx],
      halfway: s.i === s.perPlayer && s.phase === 'answer',
    };
  },
  result(s) {
    if (!s.done) return null;
    const [a, b] = s.scores;
    const perfect = [0, 1].map((p) => s.results.filter((r) => r.subject !== p && r.correct).length === s.perPlayer);
    return {
      winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores: s.scores,
      summary: { results: s.results.map((r) => ({ ...r, text: WKWB_MAP[r.q].text, options: WKWB_MAP[r.q].options })) },
      highlights: [{ predictorPerfect: perfect[0] }, { predictorPerfect: perfect[1] }],
    };
  },
};
