// No-typing games (batch 6): every move is a tap. Whodunit (murder-mystery
// deduction), Mystery Riddles, Riddle Rush, Fact or Fake, Never Have I Ever,
// Hot Takes, Love Dice, Odd One Out, Reversi and Higher or Lower.
import { GameError, other, requireTurn } from './shared.js';
import { choiceKit } from './factories.js';
import { randInt, pick, sample, shuffle } from '../util.js';
import { CASES, SUSPECTS, TRAITS, RIDDLES, MINI_MYSTERIES, FACT_OR_FAKE, NEVER, HOT_TAKES, DICE, TWISTS, ODD_PAIRS } from '../content/mystery.js';

const both = (a) => a[0] !== null && a[1] !== null;
const nextBoth = (s, idx, fn) => { s.next[idx] = true; if (s.next[0] && s.next[1]) { s.next = [false, false]; fn(); } };
const versus = (scores, summary = {}) => { const [a, b] = scores; return { winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores, summary, highlights: [{}, {}] }; };
const coop = (scores, summary = {}, highlights = [{}, {}]) => ({ winner: null, draw: false, coop: true, scores, summary, highlights });
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

// ======================= Multiple-choice kit =======================
// items: { id, q, options: [...], answer = 0, story?, title?, emoji?, why? }
export function mcKit({ id, pool, count = 8, counts = [5, 8, 10], timeMs = 0, shuffleOptions = true }) {
  const map = Object.fromEntries(pool.map((q) => [q.id, q]));
  const begin = (s) => {
    const it = map[s.qs[s.i]];
    s.order = shuffleOptions ? shuffle(it.options.map((_, k) => k)) : it.options.map((_, k) => k);
    s.picks = [null, null]; s.ms = [null, null]; s.phase = 'pick'; s.next = [false, false];
    s.start = Date.now(); s.deadline = timeMs ? s.start + timeMs : null;
  };
  const finish = (s) => {
    const it = map[s.qs[s.i]]; const correct = s.order.indexOf(it.answer ?? 0);
    const picks = s.picks.map((p) => (p === null ? -1 : p));
    const pts = picks.map((p) => (p === correct ? 10 : 0));
    const right = [0, 1].filter((p) => picks[p] === correct);
    if (right.length === 1 && timeMs) pts[right[0]] += 5;
    else if (right.length === 2 && s.ms[0] !== s.ms[1]) pts[s.ms[0] < s.ms[1] ? 0 : 1] += 5;
    s.scores[0] += pts[0]; s.scores[1] += pts[1];
    s.results.push({ q: it.q, answer: it.options[it.answer ?? 0], correct, picks, points: pts });
    s.phase = 'reveal'; s.deadline = null;
  };
  return {
    id, realtime: !!timeMs,
    sanitizeOptions: (o = {}) => ({ count: oneOf(o.count, counts, count) }),
    init({ options }) { const s = { qs: sample(pool, Math.min(options.count, pool.length)).map((q) => q.id), i: 0, scores: [0, 0], results: [], done: false }; begin(s); return s; },
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'pick') {
        if (s.phase !== 'pick') throw new GameError('Wait for the next one');
        if (s.picks[idx] !== null) throw new GameError('You already locked in 🔒', 'duplicate');
        const n = map[s.qs[s.i]].options.length;
        if (!Number.isInteger(a.choice) || a.choice < -1 || a.choice >= n) throw new GameError('Tap an answer');
        s.picks[idx] = a.choice; s.ms[idx] = Date.now() - s.start;
        if (both(s.picks)) finish(s);
        return;
      }
      if (a.type === 'next') {
        if (s.phase !== 'reveal') throw new GameError('Not yet!');
        return nextBoth(s, idx, () => { s.i++; if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; } else begin(s); });
      }
      throw new GameError('Unknown move');
    },
    nextTimer: (s) => (s.phase === 'pick' ? s.deadline : null),
    onTimer(s) { if (s.phase === 'pick') finish(s); },
    onResume(s) { if (s.phase === 'pick' && timeMs) { s.start = Date.now(); s.deadline = s.start + timeMs; } },
    view(s, idx) {
      const it = map[s.qs[Math.min(s.i, s.qs.length - 1)]];
      const r = s.phase === 'reveal' ? s.results[s.results.length - 1] : null;
      return {
        i: s.i, total: s.qs.length, phase: s.phase, done: s.done, scores: s.scores, deadline: s.deadline, timeMs,
        q: it.q, story: it.story || null, title: it.title || null, emoji: it.emoji || null,
        options: s.order.map((k) => it.options[k]), myPick: s.picks[idx], partnerLocked: s.picks[1 - idx] !== null,
        reveal: r ? { correct: r.correct, picks: r.picks, points: r.points, answer: r.answer, why: it.why || null } : null,
        waitingNext: s.next[idx] && !s.next[1 - idx],
      };
    },
    result: (s) => (s.done ? versus(s.scores, { results: s.results }) : null),
  };
}

// ======================= Whodunit (deduction) =======================
const CLUE_MS = 20_000, GRACE_MS = 30_000, REVEAL_GAP = 1;
function makeCase() {
  const cs = pick(CASES);
  const traitKeys = sample(Object.keys(TRAITS), 4);
  const people = sample(SUSPECTS, 5);
  // Give every suspect a random value per trait; reroll until all five are distinct.
  let suspects;
  for (let t = 0; t < 50; t++) {
    suspects = people.map(([emoji, name]) => ({ emoji, name, traits: Object.fromEntries(traitKeys.map((k) => [k, randInt(TRAITS[k].values.length)])) }));
    const sig = new Set(suspects.map((p) => traitKeys.map((k) => p.traits[k]).join()));
    if (sig.size === suspects.length) break;
  }
  const culprit = randInt(suspects.length);
  const c = suspects[culprit];
  const fits = (p, clue) => (clue.yes ? p.traits[clue.k] === clue.v : p.traits[clue.k] !== clue.v);
  let left = suspects.map((_, i) => i);
  const clues = [];
  while (left.length > 1 && clues.length < 8) {
    const cands = [];
    for (const k of traitKeys) {
      for (let v = 0; v < TRAITS[k].values.length; v++) {
        const clue = { k, v, yes: v === c.traits[k] };
        if (!clue.yes && TRAITS[k].values.length === 2) continue; // "not left-handed" = "right-handed"; keep it positive
        if (clues.some((x) => x.k === k && x.v === v)) continue;
        const cut = left.filter((i) => !fits(suspects[i], clue)).length;
        if (cut > 0) cands.push({ clue, cut });
      }
    }
    if (!cands.length) break;
    // Prefer clues that knock out just one suspect, so the case unfolds slowly.
    const min = Math.min(...cands.map((x) => x.cut));
    const chosen = pick(cands.filter((x) => x.cut <= Math.max(min, REVEAL_GAP)));
    clues.push(chosen.clue);
    left = left.filter((i) => fits(suspects[i], chosen.clue));
  }
  const text = (cl) => { const t = TRAITS[cl.k]; const [em, word] = t.values[cl.v]; return `${em} ${cl.yes ? t.yes(word) : t.no(word)}`; };
  return {
    caseId: cs.id, title: cs.title, emoji: cs.emoji, intro: cs.intro, traitKeys, culprit,
    suspects: suspects.map((p) => ({ emoji: p.emoji, name: p.name, traits: traitKeys.map((k) => TRAITS[k].values[p.traits[k]]) })),
    traitLabels: traitKeys.map((k) => TRAITS[k].label),
    clues: clues.map(text),
    raw: { clues, traits: suspects.map((p) => p.traits) }, // server-only, used by tests to prove the case is solvable
  };
}
const whodunitBegin = (s) => {
  s.case = makeCase(); s.shown = 1; s.accuse = [null, null]; s.atClue = [null, null]; s.phase = 'investigate'; s.next = [false, false];
  s.clueAt = Date.now() + CLUE_MS; s.endAt = null;
};
function whodunitSolve(s) {
  const pts = [0, 1].map((p) => (s.accuse[p] === s.case.culprit ? 10 + 3 * (s.case.clues.length - s.atClue[p]) : 0));
  const right = [0, 1].filter((p) => s.accuse[p] === s.case.culprit);
  if (right.length === 2 && s.atClue[0] !== s.atClue[1]) pts[s.atClue[0] < s.atClue[1] ? 0 : 1] += 3;
  s.scores[0] += pts[0]; s.scores[1] += pts[1];
  s.history.push({ title: s.case.title, culprit: s.case.suspects[s.case.culprit].name, accuse: s.accuse.slice(), points: pts });
  s.points = pts; s.phase = 'solved'; s.clueAt = null; s.endAt = null; s.shown = s.case.clues.length;
}
const whodunit = {
  id: 'whodunit', realtime: true,
  sanitizeOptions: (o = {}) => ({ cases: oneOf(o.cases, [1, 3, 5], 3) }),
  init({ options }) { const s = { cases: options.cases, n: 0, scores: [0, 0], history: [], done: false }; whodunitBegin(s); return s; },
  action(s, idx, a) {
    if (s.done) throw new GameError('The case files are closed');
    if (a.type === 'clue') {
      if (s.phase !== 'investigate') throw new GameError('This case is solved');
      if (s.shown >= s.case.clues.length) throw new GameError('That was the last clue! 🔍');
      s.shown++; s.clueAt = s.shown < s.case.clues.length ? Date.now() + CLUE_MS : null;
      if (s.shown >= s.case.clues.length) s.endAt = Date.now() + GRACE_MS;
      return;
    }
    if (a.type === 'accuse') {
      if (s.phase !== 'investigate') throw new GameError('This case is solved');
      if (s.accuse[idx] !== null) throw new GameError('You already made your accusation 🔒', 'duplicate');
      if (!Number.isInteger(a.suspect) || !s.case.suspects[a.suspect]) throw new GameError('Pick a suspect');
      s.accuse[idx] = a.suspect; s.atClue[idx] = s.shown;
      if (both(s.accuse)) whodunitSolve(s);
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'solved') throw new GameError('Solve the case first!');
      return nextBoth(s, idx, () => { s.n++; if (s.n >= s.cases) { s.done = true; s.phase = 'done'; } else whodunitBegin(s); });
    }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase !== 'investigate' ? null : s.endAt ?? s.clueAt),
  onTimer(s) {
    if (s.phase !== 'investigate') return;
    const t = Date.now();
    if (s.endAt && t >= s.endAt - 5) return whodunitSolve(s);
    if (s.clueAt && t >= s.clueAt - 5) {
      s.shown++; s.clueAt = s.shown < s.case.clues.length ? t + CLUE_MS : null;
      if (s.shown >= s.case.clues.length) s.endAt = t + GRACE_MS;
    }
  },
  onPause(s) { s.pausedLeft = s.endAt ? s.endAt - Date.now() : s.clueAt ? s.clueAt - Date.now() : null; s.clueAt = s.clueAt ? Infinity : null; s.endAt = s.endAt ? Infinity : null; },
  onResume(s) { const left = Math.max(5000, s.pausedLeft ?? CLUE_MS); if (s.endAt) s.endAt = Date.now() + left; if (s.clueAt) s.clueAt = Date.now() + left; },
  view(s, idx) {
    const c = s.case; const solved = s.phase === 'solved' || s.done;
    return {
      n: s.n + 1, cases: s.cases, phase: s.phase, done: s.done, scores: s.scores,
      title: c.title, emoji: c.emoji, intro: c.intro, suspects: c.suspects, traitLabels: c.traitLabels,
      clues: c.clues.slice(0, s.shown), totalClues: c.clues.length, clueAt: Number.isFinite(s.clueAt) ? s.clueAt : null, endAt: Number.isFinite(s.endAt) ? s.endAt : null, clueMs: CLUE_MS,
      myAccuse: s.accuse[idx], partnerAccused: s.accuse[1 - idx] !== null,
      solution: solved ? { culprit: c.culprit, accuse: s.accuse, points: s.points } : null,
      waitingNext: s.next[idx] && !s.next[1 - idx], history: s.done ? s.history : [],
    };
  },
  result: (s) => (s.done ? versus(s.scores, { cases: s.history }) : null),
};

// ======================= Hot Takes (both rate 1–10) =======================
const SYNC_LABELS = [[85, 'Same brain 🧠💞'], [65, 'Very in tune 🎶'], [40, 'Sweet differences 🌷'], [0, 'Opposites attract 😜']];
const hotTakes = {
  id: 'hot-takes',
  sanitizeOptions: (o = {}) => ({ count: oneOf(o.count, [6, 10, 14], 10) }),
  init: ({ options }) => ({ qs: sample(HOT_TAKES, options.count).map((q) => q.id), i: 0, rates: [null, null], phase: 'rate', next: [false, false], sync: 0, results: [], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'rate') {
      if (s.phase !== 'rate') throw new GameError('Wait for the next one');
      if (s.rates[idx] !== null) throw new GameError('Already rated 🔒', 'duplicate');
      if (!Number.isInteger(a.n) || a.n < 1 || a.n > 10) throw new GameError('Tap a number from 1 to 10');
      s.rates[idx] = a.n;
      if (both(s.rates)) {
        const d = Math.abs(s.rates[0] - s.rates[1]); const pts = d === 0 ? 3 : d === 1 ? 2 : d === 2 ? 1 : 0;
        s.sync += pts; s.results.push({ q: s.qs[s.i], rates: s.rates.slice(), pts }); s.phase = 'reveal';
      }
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      return nextBoth(s, idx, () => { s.i++; s.rates = [null, null]; s.phase = 'rate'; if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; } });
    }
    throw new GameError('Unknown move');
  },
  view(s, idx) {
    const map = Object.fromEntries(HOT_TAKES.map((h) => [h.id, h]));
    const it = map[s.qs[Math.min(s.i, s.qs.length - 1)]];
    return {
      i: s.i, total: s.qs.length, phase: s.phase, done: s.done, item: it, myRate: s.rates[idx], partnerLocked: s.rates[1 - idx] !== null,
      reveal: s.phase === 'reveal' ? s.results[s.results.length - 1] : null, sync: s.sync, max: s.results.length * 3, waitingNext: s.next[idx] && !s.next[1 - idx],
      results: s.done ? s.results.map((r) => ({ ...r, item: map[r.q] })) : [],
    };
  },
  result(s) {
    if (!s.done) return null;
    const pct = Math.round((s.sync / Math.max(1, s.results.length * 3)) * 100);
    return coop([s.sync, s.sync], { syncPct: pct, label: SYNC_LABELS.find(([m]) => pct >= m)[1] }, [{ syncPct: pct }, { syncPct: pct }]);
  },
};

// ======================= Love Dice =======================
const loveDice = {
  id: 'love-dice',
  sanitizeOptions: (o = {}) => ({ mode: oneOf(o.mode, ['together', 'apart'], 'together'), turns: oneOf(o.turns, [6, 10, 14], 10) }),
  init: ({ first, options }) => ({ mode: options.mode, turn: first, left: options.turns, total: options.turns, phase: 'roll', roll: null, hearts: [0, 0], history: [], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'roll') {
      requireTurn(s, idx);
      if (s.phase !== 'roll') throw new GameError('Do the dare first! 😘');
      s.roll = { task: randInt(DICE[s.mode].length), twist: randInt(TWISTS.length) }; s.phase = 'do';
      return;
    }
    if (a.type === 'reroll') {
      requireTurn(s, idx);
      if (s.phase !== 'do' || s.rerolled) throw new GameError('One re-roll per turn');
      s.roll = { task: randInt(DICE[s.mode].length), twist: randInt(TWISTS.length) }; s.rerolled = true;
      return;
    }
    if (a.type === 'confirm') {
      if (idx === s.turn) throw new GameError('Your partner says when it\'s done 💗');
      if (s.phase !== 'do') throw new GameError('Nothing to confirm yet');
      const done = !!a.done;
      if (done) s.hearts[s.turn]++;
      s.history.push({ by: s.turn, text: `${DICE[s.mode][s.roll.task]} ${TWISTS[s.roll.twist]}`, done });
      s.left--; s.turn = other(s.turn); s.phase = 'roll'; s.roll = null; s.rerolled = false;
      if (s.left <= 0) s.done = true;
      return;
    }
    throw new GameError('Unknown move');
  },
  view: (s, idx) => ({
    mode: s.mode, turn: s.turn, yourTurn: s.turn === idx, phase: s.phase, hearts: s.hearts, turnNo: s.total - s.left + 1, total: s.total, done: s.done,
    roll: s.roll ? { task: DICE[s.mode][s.roll.task], twist: TWISTS[s.roll.twist], taskI: s.roll.task, twistI: s.roll.twist } : null, rerolled: !!s.rerolled,
    faces: { tasks: DICE[s.mode].length, twists: TWISTS.length }, history: s.history.slice(-3),
  }),
  result: (s) => (s.done ? coop(s.hearts, { history: s.history }) : null),
};

// ======================= Odd One Out (race) =======================
const ODD_ROUNDS = 10, ODD_ROUND_MS = 15_000, ODD_FREEZE = 1200;
function oddRound(s) {
  const level = Math.min(ODD_PAIRS.length - 1, Math.floor((s.round - 1) * (ODD_PAIRS.length / ODD_ROUNDS)) + randInt(3));
  const [base, odd] = ODD_PAIRS[level];
  const cols = s.round <= 3 ? 4 : s.round <= 7 ? 5 : 6;
  const n = cols * cols;
  Object.assign(s, { cols, cells: n, base, odd, at: randInt(n), phase: 'hunt', winner: null, deadline: Date.now() + ODD_ROUND_MS, frozen: [0, 0] });
}
const oddOneOut = {
  id: 'odd-one-out', realtime: true,
  sanitizeOptions: () => ({}),
  init() { const s = { round: 1, scores: [0, 0], done: false }; oddRound(s); s.phase = 'ready'; s.deadline = Date.now() + 1500; return s; },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type !== 'tap') throw new GameError('Unknown move');
    if (s.phase !== 'hunt') throw new GameError('Wait for the next grid 👀', 'wait');
    const t = Date.now();
    if (t < s.frozen[idx]) throw new GameError('Frozen! 🥶', 'cooldown');
    if (!Number.isInteger(a.cell) || a.cell < 0 || a.cell >= s.cells) throw new GameError('Tap the grid');
    if (a.cell !== s.at) { s.frozen[idx] = t + ODD_FREEZE; throw new GameError('Nope! 🙈', 'wrong'); }
    s.scores[idx]++; s.winner = idx; s.phase = 'found'; s.deadline = t + 1600;
  },
  nextTimer: (s) => (s.done ? null : s.deadline),
  onTimer(s) {
    if (s.phase === 'ready') { s.phase = 'hunt'; s.deadline = Date.now() + ODD_ROUND_MS; return; }
    if (s.phase === 'hunt') { s.phase = 'found'; s.winner = null; s.deadline = Date.now() + 1600; return; }
    if (s.round >= ODD_ROUNDS) { s.done = true; s.phase = 'done'; return; }
    s.round++; oddRound(s);
  },
  onPause(s) { s.deadline = Infinity; },
  onResume(s) { s.phase = s.phase === 'hunt' ? 'hunt' : s.phase; s.deadline = Date.now() + (s.phase === 'hunt' ? ODD_ROUND_MS : 1500); },
  view: (s, idx) => ({
    round: s.round, rounds: ODD_ROUNDS, phase: s.phase, cols: s.cols, cells: s.cells, base: s.base, odd: s.phase === 'ready' ? null : s.odd,
    at: s.phase === 'found' || s.done ? s.at : null, oddAt: s.phase === 'hunt' ? s.at : null, // grid needs the odd cell to draw it
    winner: s.winner, scores: s.scores, deadline: Number.isFinite(s.deadline) ? s.deadline : null, roundMs: ODD_ROUND_MS, frozenUntil: s.frozen[idx], done: s.done,
  }),
  result: (s) => (s.done ? versus(s.scores) : null),
};

// ======================= Reversi =======================
const DIRS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
function flipsFor(board, r, c, me) {
  if (board[r * 8 + c] !== null) return [];
  const out = [];
  for (const [dr, dc] of DIRS) {
    const line = []; let y = r + dr, x = c + dc;
    while (y >= 0 && y < 8 && x >= 0 && x < 8 && board[y * 8 + x] === 1 - me) { line.push(y * 8 + x); y += dr; x += dc; }
    if (line.length && y >= 0 && y < 8 && x >= 0 && x < 8 && board[y * 8 + x] === me) out.push(...line);
  }
  return out;
}
export const reversiMoves = (board, me) => { const m = []; for (let i = 0; i < 64; i++) if (flipsFor(board, Math.floor(i / 8), i % 8, me).length) m.push(i); return m; };
const counts = (board) => [board.filter((x) => x === 0).length, board.filter((x) => x === 1).length];
const reversi = {
  id: 'reversi',
  sanitizeOptions: () => ({}),
  init({ first }) {
    const board = Array(64).fill(null);
    // Pieces: 0 = player 0, 1 = player 1. The starting player plays dark.
    board[27] = 1 - first; board[36] = 1 - first; board[28] = first; board[35] = first;
    return { board, turn: first, dark: first, last: null, passed: null, done: false };
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type !== 'place') throw new GameError('Unknown move');
    requireTurn(s, idx);
    if (!Number.isInteger(a.cell) || a.cell < 0 || a.cell > 63) throw new GameError('Tap a square');
    const flips = flipsFor(s.board, Math.floor(a.cell / 8), a.cell % 8, idx);
    if (!flips.length) throw new GameError('You must flip at least one piece there ↔️', 'wrong');
    s.board[a.cell] = idx; for (const f of flips) s.board[f] = idx;
    s.last = { cell: a.cell, flips, by: idx }; s.passed = null;
    const opp = other(idx);
    if (reversiMoves(s.board, opp).length) s.turn = opp;
    else if (reversiMoves(s.board, idx).length) { s.turn = idx; s.passed = opp; }
    else s.done = true;
  },
  view: (s, idx) => ({ board: s.board, turn: s.turn, yourTurn: s.turn === idx && !s.done, dark: s.dark, moves: s.turn === idx && !s.done ? reversiMoves(s.board, idx) : [], last: s.last, passed: s.passed, counts: counts(s.board), done: s.done }),
  result: (s) => (s.done ? versus(counts(s.board)) : null),
};

// ======================= Higher or Lower (push your luck) =======================
const SUITS = ['♥', '♦', '♣', '♠'];
const newDeck = () => shuffle(SUITS.flatMap((su) => Array.from({ length: 13 }, (_, k) => ({ r: k + 2, s: su }))));
const higherLower = {
  id: 'higher-lower',
  sanitizeOptions: (o = {}) => ({ target: oneOf(o.target, [10, 15, 20], 15) }),
  init: ({ first, options }) => { const deck = newDeck(); return { deck, card: deck.pop(), turn: first, pot: 0, scores: [0, 0], target: options.target, last: null, done: false }; },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    requireTurn(s, idx);
    if (a.type === 'guess') {
      if (!['higher', 'lower'].includes(a.dir)) throw new GameError('Higher or lower?');
      if (!s.deck.length) s.deck = newDeck();
      const next = s.deck.pop(); const prev = s.card; s.card = next;
      const ok = next.r === prev.r ? null : (next.r > prev.r) === (a.dir === 'higher');
      if (ok === null) { s.last = { by: idx, dir: a.dir, prev, next, result: 'same' }; return; } // a tie is free
      if (ok) { s.pot++; s.last = { by: idx, dir: a.dir, prev, next, result: 'right', pot: s.pot }; return; }
      s.last = { by: idx, dir: a.dir, prev, next, result: 'wrong', lost: s.pot }; s.pot = 0; s.turn = other(idx);
      return;
    }
    if (a.type === 'bank') {
      if (!s.pot) throw new GameError('Win at least one guess before banking 💰');
      s.scores[idx] += s.pot; s.last = { by: idx, result: 'bank', banked: s.pot }; s.pot = 0;
      if (s.scores[idx] >= s.target) { s.done = true; return; }
      s.turn = other(idx);
      return;
    }
    throw new GameError('Unknown move');
  },
  view: (s, idx) => ({ card: s.card, turn: s.turn, yourTurn: s.turn === idx && !s.done, pot: s.pot, scores: s.scores, target: s.target, last: s.last, left: s.deck.length, done: s.done }),
  result: (s) => (s.done ? versus(s.scores) : null),
};

export default [
  whodunit,
  mcKit({ id: 'mystery-riddles', pool: MINI_MYSTERIES, count: 5, counts: [3, 5, 8] }),
  mcKit({ id: 'riddle-rush', pool: RIDDLES, count: 8, counts: [5, 8, 12], timeMs: 25_000 }),
  mcKit({ id: 'fact-or-fake', pool: FACT_OR_FAKE, count: 10, counts: [6, 10, 15], timeMs: 15_000, shuffleOptions: false }),
  choiceKit({ id: 'never-have-i-ever', pool: NEVER, count: 12, counts: [8, 12, 16] }),
  hotTakes, loveDice, oddOneOut, reversi, higherLower,
];
