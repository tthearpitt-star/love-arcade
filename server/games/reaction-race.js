import { GameError } from './shared.js';
import { randInt } from '../util.js';

const ROUNDS = 5;
const TO_WIN = 3;
const TAP_WINDOW_MS = 3000;
const RESULT_MS = 2400;
const HUMAN_FLOOR_MS = 100;      // faster than this is anticipation, not reaction
const MAX_NETWORK_SLACK_MS = 700; // client may claim at most this much less than the server saw

function startRound(s) {
  s.phase = 'wait';
  s.taps = [null, null];
  s.goAt = Date.now() + 1800 + randInt(3200); // 1.8s – 5s, unpredictable
  s.goSentAt = null;
}

function resolve(s) {
  const [a, b] = s.taps;
  const valid = (t) => t && !t.early && t.ms != null;
  let winner = null;
  if (valid(a) && valid(b)) winner = a.ms === b.ms ? null : a.ms < b.ms ? 0 : 1;
  else if (valid(a)) winner = 0;
  else if (valid(b)) winner = 1;
  if (winner !== null) s.wins[winner]++;
  s.results.push({ round: s.round, taps: s.taps.map((t) => t && { ms: t.ms, early: !!t.early, tooFast: !!t.tooFast }), winner });
  s.phase = 'result';
  s.resultUntil = Date.now() + RESULT_MS;
}

export default {
  id: 'reaction-race',
  realtime: true,
  sanitizeOptions: () => ({}),
  init() {
    const s = { round: 1, wins: [0, 0], results: [], done: false, best: [null, null] };
    startRound(s);
    return s;
  },
  action(s, idx, a) {
    if (a.type !== 'tap') throw new GameError('Unknown move');
    if (s.done) throw new GameError('The race is over');
    if (s.phase === 'result') throw new GameError('Next round starting…', 'too_late');
    if (s.taps[idx]) throw new GameError('Already tapped', 'duplicate');
    const t = Date.now();
    if (s.phase === 'wait') {
      s.taps[idx] = { early: true, ms: null };
    } else {
      // Server-authoritative timing: the client reports its locally measured
      // reaction, but it is bounded by what the server observed.
      const serverElapsed = t - s.goSentAt;
      const claimed = Number.isFinite(a.ms) ? Math.round(a.ms) : serverElapsed;
      let ms = Math.min(claimed, serverElapsed);
      ms = Math.max(ms, serverElapsed - MAX_NETWORK_SLACK_MS);
      if (ms < HUMAN_FLOOR_MS) s.taps[idx] = { early: true, tooFast: true, ms: null };
      else {
        s.taps[idx] = { ms };
        s.best[idx] = s.best[idx] == null ? ms : Math.min(s.best[idx], ms);
      }
    }
    if (s.taps[0] && s.taps[1]) resolve(s);
  },
  nextTimer(s) {
    if (s.done) return null;
    if (s.phase === 'wait') return s.goAt;
    if (s.phase === 'go') return s.goSentAt + TAP_WINDOW_MS;
    if (s.phase === 'result') return s.resultUntil;
    return null;
  },
  onTimer(s) {
    if (s.phase === 'wait') {
      // If both players false-started, the round is already decided in resolve().
      s.phase = 'go'; s.goSentAt = Date.now();
      return;
    }
    if (s.phase === 'go') { resolve(s); return; }
    if (s.phase === 'result') {
      if (s.wins[0] >= TO_WIN || s.wins[1] >= TO_WIN || s.round >= ROUNDS) { s.done = true; s.phase = 'done'; return; }
      s.round++; startRound(s);
    }
  },
  onPause(s) { if (s.phase === 'wait' || s.phase === 'go') { s.taps = [null, null]; s.phase = 'paused'; } },
  onResume(s) { if (s.phase === 'paused') startRound(s); else if (s.phase === 'result') s.resultUntil = Date.now() + RESULT_MS; },
  view(s, idx) {
    return {
      round: s.round, rounds: ROUNDS, toWin: TO_WIN, phase: s.phase, wins: s.wins, done: s.done,
      tapped: !!s.taps?.[idx], partnerTapped: !!s.taps?.[1 - idx],
      myEarly: !!s.taps?.[idx]?.early,
      last: s.results[s.results.length - 1] || null, results: s.results, best: s.best,
    };
  },
  result(s) {
    if (!s.done) return null;
    const [a, b] = s.wins;
    return {
      winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores: s.wins,
      summary: { results: s.results, best: s.best },
      highlights: [{ reactionMs: s.best[0] }, { reactionMs: s.best[1] }],
    };
  },
};
