// Brain, Creative & Mystery games (batch 3): quizzes with progressive clues,
// race-to-find boards, word chains, Secret Word, Mystery Box, Build a Story,
// Dream Date / Dream Vacation.
import { GameError, other, requireTurn } from './shared.js';
import { choiceKit } from './factories.js';
import { sample, shuffle, pick, randInt, clampStr, answerMatches } from '../util.js';
import { MOVIES, PICTURES, makeNumberPuzzle, SCENES, makeBoxes, DREAM_DATE, DREAM_VACATION } from '../content/brain.js';

const text = (v, max) => clampStr(v, max).replace(/\s+/g, ' ').trim();
const nextBoth = (s, idx, fn) => { s.next[idx] = true; if (s.next[0] && s.next[1]) { s.next = [false, false]; fn(); } };
const versus = (scores, summary = {}, forced) => { const [a, b] = scores; const w = forced !== undefined ? forced : a === b ? null : a > b ? 0 : 1; return { winner: w, draw: w === null, coop: false, scores, summary, highlights: [{}, {}] }; };
const coop = (scores, summary = {}) => ({ winner: null, draw: false, coop: true, scores, summary, highlights: [{}, {}] });

// ======================= Quiz kit (progressive clues / zoom / numbers) =======================
// Answers are tapped from four options: the real one plus three decoys from `distract`.
function quizKit({ id, makeItems, timeMs, stageMs = 0, stagesOf = (it) => it.stages?.length || 1, check = (it, g) => answerMatches(g, it.answers), reveal = (it) => it.answers[0], distract }) {
  const stageAt = (s, t = Date.now()) => (stageMs ? Math.min(stagesOf(s.items[s.i]) - 1, Math.floor((t - s.start) / stageMs)) : 0);
  const begin = (s) => {
    const it = s.items[s.i]; const right = String(reveal(it));
    s.options = shuffle([right, ...[...new Set(distract(it).map(String))].filter((d) => d !== right).slice(0, 3)]); s.correct = s.options.indexOf(right);
    s.start = Date.now(); s.deadline = s.start + timeMs; s.guesses = [null, null]; s.phase = 'guess'; s.next = [false, false];
  };
  const finish = (s) => {
    const g = s.guesses.map((x) => x || { text: '', correct: false, ms: null, stage: null });
    const pts = g.map((x) => (x.correct ? (stageMs ? Math.max(4, 16 - 4 * x.stage) : 10) : 0));
    const correct = [0, 1].filter((p) => g[p].correct);
    if (correct.length === 1) pts[correct[0]] += 5;
    else if (correct.length === 2 && g[0].ms !== g[1].ms) pts[g[0].ms < g[1].ms ? 0 : 1] += 5;
    s.scores[0] += pts[0]; s.scores[1] += pts[1];
    s.results.push({ answer: reveal(s.items[s.i]), guesses: g.map((x) => ({ text: x.text, correct: x.correct })), points: pts, options: s.options, correct: s.correct, picks: g.map((x) => x.choice ?? -1) });
    s.phase = 'reveal'; s.deadline = null;
  };
  return {
    id, realtime: true,
    sanitizeOptions: (o = {}) => ({ count: [5, 8, 10].includes(o.count) ? o.count : 8 }),
    init({ options }) { const s = { items: makeItems(options.count), i: 0, scores: [0, 0], results: [], done: false }; begin(s); return s; },
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'guess' || a.type === 'pass') {
        if (s.phase !== 'guess') throw new GameError('Wait for the next one');
        if (s.guesses[idx]) throw new GameError('You already locked in 🔒', 'duplicate');
        if (a.type === 'guess' && Number.isInteger(a.choice)) {
          if (!s.options?.[a.choice]) throw new GameError('Tap one of the answers');
          s.guesses[idx] = { text: s.options[a.choice], choice: a.choice, correct: a.choice === s.correct, ms: Date.now() - s.start, stage: stageAt(s) };
        } else {
          const t = a.type === 'pass' ? '' : text(a.text, 80);
          if (a.type === 'guess' && !t) throw new GameError('Pick an answer first');
          s.guesses[idx] = { text: t, choice: -1, correct: !!t && check(s.items[s.i], t), ms: Date.now() - s.start, stage: stageAt(s) };
        }
        if (s.guesses[0] && s.guesses[1]) finish(s);
        return;
      }
      if (a.type === 'next') {
        if (s.phase !== 'reveal') throw new GameError('Not yet!');
        return nextBoth(s, idx, () => { s.i++; if (s.i >= s.items.length) { s.done = true; s.phase = 'done'; } else begin(s); });
      }
      throw new GameError('Unknown move');
    },
    nextTimer(s) {
      if (s.phase !== 'guess') return null;
      const st = stageAt(s);
      const nextStage = stageMs && st < stagesOf(s.items[s.i]) - 1 ? s.start + (st + 1) * stageMs : Infinity;
      return Math.min(s.deadline, nextStage);
    },
    onTimer(s) { if (s.phase === 'guess' && Date.now() >= s.deadline - 5) finish(s); }, // stage ticks just re-broadcast
    onResume(s) { if (s.phase === 'guess') { const st = stageAt(s); s.start = Date.now() - st * stageMs; s.deadline = s.start + timeMs; } },
    view(s, idx) {
      const it = s.items[Math.min(s.i, s.items.length - 1)];
      const st = s.phase === 'guess' ? stageAt(s) : stagesOf(it) - 1;
      return {
        i: s.i, total: s.items.length, phase: s.phase, done: s.done, scores: s.scores, deadline: s.deadline, timeMs, stageMs,
        category: it.category, prompt: it.prompt || null, emoji: it.emoji || null, origin: it.origin || null,
        clues: it.stages ? it.stages.slice(0, st + 1) : null, stage: st, stages: stagesOf(it),
        options: s.options || [], myPick: s.guesses?.[idx]?.choice ?? null,
        locked: !!s.guesses?.[idx], myGuess: s.guesses?.[idx]?.text ?? null, partnerLocked: !!s.guesses?.[1 - idx],
        reveal: s.phase === 'reveal' ? s.results[s.results.length - 1] : null, waitingNext: s.next?.[idx] && !s.next?.[1 - idx],
      };
    },
    result: (s) => (s.done ? versus(s.scores, { results: s.results }) : null),
  };
}

const movieQuiz = quizKit({ id: 'guess-the-movie', makeItems: (n) => sample(MOVIES, n), timeMs: 36_000, stageMs: 12_000, distract: (it) => sample(MOVIES.filter((m) => m.id !== it.id), 4).map((m) => m.answers[0]) });
const pictureQuiz = quizKit({
  id: 'picture-quiz', timeMs: 30_000, stageMs: 7_000, stagesOf: () => 4, distract: (it) => sample(PICTURES.filter((p) => p.id !== it.id), 4).map((p) => p.answers[0]),
  makeItems: (n) => sample(PICTURES, n).map((p) => ({ ...p, origin: [20 + randInt(60), 20 + randInt(60)] })),
});
const numberPuzzles = quizKit({
  id: 'number-puzzles', timeMs: 30_000,
  makeItems: (n) => Array.from({ length: n }, (_, i) => ({ id: `np${i}`, ...makeNumberPuzzle() })).map((p) => ({ ...p, answers: [String(p.answer)] })),
  check: (it, g) => Number(String(g).replace(/[^\d-]/g, '')) === it.answer && /\d/.test(g),
  // Believable wrong numbers: close to the answer, and the classic off-by-one-step slip.
  distract: (it) => {
    const a = it.answer, step = Math.max(1, Math.round(Math.abs(a) * 0.08));
    const pool = shuffle([a + step, a - step, a + 2 * step, a - 2 * step, a + 1, a - 1, a + 10, a - 10].filter((x) => x > 0 && x !== a));
    return [...new Set(pool)].slice(0, 3);
  },
});

// ======================= Find kit (Hidden Object, Spot the Difference) =======================
function findKit({ id, makeScene, rounds = 3, roundMs = 90_000, cooldownMs = 1500 }) {
  const begin = (s) => { const sc = makeScene(); Object.assign(s, { scene: sc, found: {}, phase: 'play', deadline: Date.now() + roundMs, cool: [0, 0], next: [false, false] }); };
  const end = (s) => { s.phase = 'reveal'; s.deadline = null; s.history.push({ scores: s.scores.slice() }); };
  return {
    id, realtime: true,
    sanitizeOptions: (o = {}) => ({ rounds: [1, 2, 3].includes(o.rounds) ? o.rounds : rounds }),
    init({ options }) { const s = { round: 1, rounds: options.rounds, scores: [0, 0], history: [], done: false }; begin(s); return s; },
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'tap') {
        if (s.phase !== 'play') throw new GameError('This round is over');
        if (!Number.isInteger(a.i) || a.i < 0 || a.i >= s.scene.cells.length) throw new GameError('Tap inside the picture');
        if (Date.now() < s.cool[idx]) throw new GameError('Easy! Wait a second after a miss 🙈', 'cooldown');
        if (s.found[a.i] !== undefined) throw new GameError('Already found!', 'duplicate');
        if (!s.scene.targets.includes(a.i)) { s.cool[idx] = Date.now() + cooldownMs; throw new GameError('Nope — not that one! 🙈', 'wrong'); }
        s.found[a.i] = idx; s.scores[idx]++;
        if (Object.keys(s.found).length === s.scene.targets.length) end(s);
        return;
      }
      if (a.type === 'next') {
        if (s.phase !== 'reveal') throw new GameError('Not yet!');
        return nextBoth(s, idx, () => { if (s.round >= s.rounds) { s.done = true; s.phase = 'done'; } else { s.round++; begin(s); } });
      }
      throw new GameError('Unknown move');
    },
    nextTimer: (s) => (s.phase === 'play' ? s.deadline : null),
    onTimer(s) { if (s.phase === 'play') end(s); },
    onResume(s) { if (s.phase === 'play') s.deadline = Date.now() + roundMs; },
    view(s, idx) {
      const sc = s.scene;
      const show = s.phase !== 'play';
      return {
        round: s.round, rounds: s.rounds, phase: s.phase, done: s.done, scores: s.scores, deadline: s.deadline, roundMs, theme: sc.theme,
        cols: sc.cols, cells: sc.cells, left: sc.left || null, found: s.found, total: sc.targets.length,
        wanted: sc.wanted ? sc.wanted.map((w) => ({ emoji: w.emoji, by: s.found[w.i] ?? null })) : null,
        missed: show ? sc.targets.filter((t) => s.found[t] === undefined) : [], coolUntil: s.cool[idx], waitingNext: s.next[idx] && !s.next[1 - idx],
      };
    },
    result: (s) => (s.done ? versus(s.scores) : null),
  };
}

const hiddenObject = findKit({
  id: 'hidden-object',
  makeScene() {
    const theme = pick(Object.keys(SCENES)); const pool = SCENES[theme];
    const targets = sample(pool, 6); const decoys = pool.filter((e) => !targets.includes(e));
    const n = 42; const cells = Array.from({ length: n }, () => pick(decoys));
    const spots = sample([...Array(n).keys()], 6);
    spots.forEach((p, k) => { cells[p] = targets[k]; });
    return { theme, cols: 7, cells: cells.map((e) => ({ e, r: randInt(50) - 25, s: 80 + randInt(40) })), targets: spots, wanted: spots.map((p, k) => ({ i: p, emoji: targets[k] })) };
  },
});
const spotDifference = findKit({
  id: 'spot-the-difference', roundMs: 100_000,
  makeScene() {
    const theme = pick(Object.keys(SCENES)); const pool = SCENES[theme];
    const n = 30; const left = Array.from({ length: n }, () => ({ e: pick(pool), r: randInt(40) - 20, s: 85 + randInt(30) }));
    const right = left.map((c) => ({ ...c }));
    const spots = sample([...Array(n).keys()], 5);
    for (const p of spots) {
      const mode = randInt(3);
      if (mode === 0) right[p] = { ...right[p], e: pick(pool.filter((e) => e !== left[p].e)) };
      else if (mode === 1) right[p] = { ...right[p], e: '' };
      else right[p] = { ...right[p], r: right[p].r + 180 };
    }
    return { theme, cols: 6, left, cells: right, targets: spots };
  },
});

// ======================= Mystery Box =======================
const mysteryBox = {
  id: 'mystery-box',
  sanitizeOptions: () => ({}),
  init: ({ first }) => ({ boxes: makeBoxes(12), opened: {}, turn: first, scores: [0, 0], phase: 'open', pending: null, last: null, done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('All boxes are open');
    if (a.type === 'open') {
      requireTurn(s, idx);
      if (s.phase !== 'open') throw new GameError('Finish the challenge first');
      if (!Number.isInteger(a.i) || !s.boxes[a.i]) throw new GameError('Pick a box');
      if (s.opened[a.i] !== undefined) throw new GameError('That box is already open');
      const b = s.boxes[a.i]; const opp = other(idx); s.opened[a.i] = idx;
      let note;
      if (b.kind === 'points') { s.scores[idx] += b.value; note = `+${b.value} points`; }
      if (b.kind === 'double') { s.scores[idx] = Math.max(5, s.scores[idx] * 2); note = 'doubled their points!'; }
      if (b.kind === 'swap') { s.scores.reverse(); note = 'swapped scores! 🔄'; }
      if (b.kind === 'bomb') { const lost = Math.ceil(s.scores[idx] / 2); s.scores[idx] -= lost; note = `💣 lost ${lost} points`; }
      if (b.kind === 'steal') { const t = Math.min(b.value, s.scores[opp]); s.scores[opp] -= t; s.scores[idx] += t; note = `stole ${t} points 🦝`; }
      if (b.kind === 'gift') { s.scores[opp] += b.value; note = `gifted ${b.value} points to their partner 🎁`; }
      s.last = { i: a.i, by: idx, note };
      if (b.kind === 'challenge') { s.phase = 'challenge'; s.pending = { i: a.i, by: idx, text: b.text }; return; }
      this._advance(s, idx); return;
    }
    if (a.type === 'judge') {
      if (s.phase !== 'challenge') throw new GameError('No challenge right now');
      if (idx === s.pending.by) throw new GameError('Your partner decides if you did it 💗');
      if (a.done) s.scores[s.pending.by] += 15;
      s.last = { i: s.pending.i, by: s.pending.by, note: a.done ? 'completed a challenge: +15 🎉' : 'skipped the challenge' };
      const by = s.pending.by; s.pending = null; s.phase = 'open'; this._advance(s, by); return;
    }
    throw new GameError('Unknown move');
  },
  _advance(s, idx) { if (Object.keys(s.opened).length === s.boxes.length) s.done = true; else s.turn = other(idx); },
  view: (s, idx) => ({
    boxes: s.boxes.map((b, i) => (s.opened[i] !== undefined || s.done ? { ...b, by: s.opened[i] ?? null } : null)),
    turn: s.turn, yourTurn: s.turn === idx && !s.done, phase: s.phase, pending: s.pending, last: s.last, scores: s.scores, done: s.done,
  }),
  result: (s) => (s.done ? versus(s.scores) : null),
};

const PLAN_LABELS = [[85, 'Perfectly in sync 💞'], [60, 'Dream team 💘'], [35, 'Sweet compromise 🌷'], [0, 'Best of both worlds 🌈']];

export default [
  movieQuiz, pictureQuiz, numberPuzzles, hiddenObject, spotDifference, mysteryBox,
  choiceKit({ id: 'dream-date', pool: DREAM_DATE, ordered: true, labels: PLAN_LABELS }),
  choiceKit({ id: 'dream-vacation', pool: DREAM_VACATION, ordered: true, labels: PLAN_LABELS }),
];
