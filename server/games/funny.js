// Funny Zone (batch 5): silly party games for two. Same contract as ./shared.js —
// all randomness, timing and scoring stays on the server.
import { GameError, other, requireTurn } from './shared.js';
import { randInt, pick, sample, shuffle, clampStr, answerMatches } from '../util.js';
import { LIBS, LIB_TYPES, LIKELY, FORFEITS, POTATO_EMOJI, BLUFFS, EXCUSES, PICKUPS, CAPTIONS } from '../content/funny.js';

const text = (v, max) => clampStr(v, max).replace(/\s+/g, ' ').trim();
const hasLetters = (s) => /[\p{L}\p{N}]/u.test(s);
const both = (a) => a[0] !== null && a[1] !== null;
const nextBoth = (s, idx, fn) => { s.next[idx] = true; if (s.next[0] && s.next[1]) { s.next = [false, false]; fn(); } };
const versus = (scores, summary = {}) => { const [a, b] = scores; return { winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores, summary, highlights: [{}, {}] }; };
const coop = (scores, summary = {}, highlights = [{}, {}]) => ({ winner: null, draw: false, coop: true, scores, summary, highlights });
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

// ======================= Love Libs =======================
const TOKEN = /\{([a-z]+)\}/g;
const LIB_MAP = Object.fromEntries(LIBS.map((l) => [l.id, { ...l, blanks: [...l.text.matchAll(TOKEN)].map((m) => m[1]).filter((t) => LIB_TYPES[t]) }]));
const loveLibs = {
  id: 'love-libs',
  sanitizeOptions: (o = {}) => ({ stories: oneOf(o.stories, [2, 3, 4], 3) }),
  init({ first, options }) {
    const s = { first, stories: sample(LIBS, options.stories).map((l) => l.id), r: 0, laughs: 0, history: [], done: false };
    return libRound(s);
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    const lib = LIB_MAP[s.stories[s.r]];
    if (a.type === 'fill') {
      if (s.phase !== 'fill') throw new GameError('The story is already revealed!');
      if (s.filled[idx]) throw new GameError('You already sent your words 🔒', 'duplicate');
      const mine = s.owners.map((o, k) => (o === idx ? k : -1)).filter((k) => k >= 0);
      const words = Array.isArray(a.words) ? a.words.map((w) => text(w, 30)) : [];
      if (words.length !== mine.length || words.some((w) => !w || !hasLetters(w))) throw new GameError('Fill in every blank first ✍️');
      mine.forEach((k, j) => { s.words[k] = words[j]; });
      s.filled[idx] = true;
      if (s.filled[0] && s.filled[1]) s.phase = 'reveal';
      return;
    }
    if (a.type === 'laugh') {
      if (s.phase !== 'reveal') throw new GameError('Finish the words first');
      if (s.rated[idx] !== null) throw new GameError('Already rated 😂', 'duplicate');
      if (![1, 2, 3].includes(a.n)) throw new GameError('Pick a reaction');
      s.rated[idx] = a.n;
      if (both(s.rated)) {
        s.laughs += s.rated[0] + s.rated[1];
        s.history.push({ title: lib.title, text: lib.text, words: s.words, owners: s.owners, rated: s.rated });
        s.r++;
        if (s.r >= s.stories.length) { s.done = true; s.phase = 'done'; } else libRound(s);
      }
      return;
    }
    throw new GameError('Unknown move');
  },
  view(s, idx) {
    const lib = LIB_MAP[s.stories[Math.min(s.r, s.stories.length - 1)]];
    const revealed = s.phase === 'reveal';
    return {
      round: s.r + 1, rounds: s.stories.length, phase: s.phase, done: s.done, title: lib.title,
      blanks: s.owners.map((o, k) => (o === idx ? { k, type: lib.blanks[k], label: LIB_TYPES[lib.blanks[k]][0], hint: LIB_TYPES[lib.blanks[k]][1] } : null)).filter(Boolean),
      filled: s.filled[idx], partnerFilled: s.filled[1 - idx],
      story: revealed ? { text: lib.text, words: s.words, owners: s.owners } : null,
      myRating: s.rated[idx], partnerRated: s.rated[1 - idx] !== null, laughs: s.laughs,
      history: s.done ? s.history : [],
    };
  },
  result: (s) => (s.done ? coop([s.laughs, s.laughs], { stories: s.history }) : null),
};
function libRound(s) {
  const lib = LIB_MAP[s.stories[s.r]];
  const start = (s.first + s.r) % 2;
  Object.assign(s, { phase: 'fill', words: lib.blanks.map(() => null), owners: lib.blanks.map((_, k) => (start + k) % 2), filled: [false, false], rated: [null, null] });
  return s;
}

// ======================= Who's More Likely To =======================
const mostLikely = {
  id: 'most-likely-to',
  sanitizeOptions: (o = {}) => ({ count: oneOf(o.count, [8, 12, 16], 12) }),
  init: ({ options }) => ({ qs: sample(LIKELY, options.count), i: 0, picks: [null, null], phase: 'pick', next: [false, false], tally: [0, 0], agree: 0, results: [], done: false }),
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
};

// ======================= Balloon Pop =======================
const newBalloon = (s) => Object.assign(s, { pumps: 0, popAt: 5 + randInt(13), phase: 'play', last: null, loser: null, forfeit: null, turn: s.starter, next: [false, false] });
const balloonPop = {
  id: 'balloon-pop',
  sanitizeOptions: (o = {}) => ({ target: oneOf(o.target, [2, 3, 4], 3) }),
  init: ({ first, options }) => newBalloon({ starter: first, round: 1, wins: [0, 0], target: options.target, history: [], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'pump') {
      if (s.phase !== 'play') throw new GameError('The balloon already popped! 💥');
      requireTurn(s, idx);
      if (![1, 2, 3].includes(a.n)) throw new GameError('Pump 1, 2 or 3 times');
      for (let k = 1; k <= a.n; k++) {
        s.pumps++;
        if (s.pumps >= s.popAt) {
          s.phase = 'popped'; s.loser = idx; s.wins[other(idx)]++; s.forfeit = pick(FORFEITS); s.last = { by: idx, n: k, popped: true };
          s.history.push({ round: s.round, loser: idx, pumps: s.pumps });
          if (s.wins[other(idx)] >= s.target) s.done = true;
          return;
        }
      }
      s.last = { by: idx, n: a.n, popped: false };
      s.turn = other(idx);
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'popped') throw new GameError('Keep pumping! 🎈');
      return nextBoth(s, idx, () => { s.round++; s.starter = other(s.starter); newBalloon(s); });
    }
    throw new GameError('Unknown move');
  },
  view: (s, idx) => ({
    phase: s.phase, pumps: s.pumps, turn: s.turn, yourTurn: s.turn === idx && s.phase === 'play', wins: s.wins, target: s.target, round: s.round,
    last: s.last, loser: s.loser, forfeit: s.forfeit, popAt: s.phase === 'popped' ? s.popAt : null, waitingNext: s.next[idx] && !s.next[1 - idx], done: s.done,
  }),
  result: (s) => (s.done ? versus(s.wins, { rounds: s.history }) : null),
};

// ======================= Hot Potato =======================
const FUSE_MIN = 9000, FUSE_SPREAD = 12000, READY_MS = 1600, BOOM_MS = 2800, FREEZE_MS = 900;
const potatoTask = (s) => { const options = sample(POTATO_EMOJI, 4); s.task = { target: pick(options), options }; };
const hotPotato = {
  id: 'hot-potato', realtime: true,
  sanitizeOptions: (o = {}) => ({ target: oneOf(o.target, [2, 3, 5], 3) }),
  init({ first, options }) { const s = { round: 1, wins: [0, 0], target: options.target, holder: first, passes: 0, frozen: [0, 0], history: [], done: false }; potatoReady(s); return s; },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type !== 'pass') throw new GameError('Unknown move');
    if (s.phase !== 'play') throw new GameError('Hold on… 🥔');
    if (idx !== s.holder) throw new GameError('You don\'t have the potato! 😅', 'not_your_turn');
    const t = Date.now();
    if (t < s.frozen[idx]) throw new GameError('Fumbled! Try again in a sec 🥶', 'cooldown');
    if (!Number.isInteger(a.choice) || !s.task.options[a.choice]) throw new GameError('Tap one of the four');
    if (s.task.options[a.choice] !== s.task.target) { s.frozen[idx] = t + FREEZE_MS; throw new GameError('Wrong one! 🙈', 'wrong'); }
    s.holder = other(idx); s.passes++; s.roundPasses++; potatoTask(s);
  },
  nextTimer: (s) => (s.done ? null : s.phase === 'play' ? s.boomAt : s.at),
  onTimer(s) {
    const t = Date.now();
    if (s.phase === 'ready') { s.phase = 'play'; s.boomAt = t + (s.fuseLeft ?? FUSE_MIN + randInt(FUSE_SPREAD)); s.fuseLeft = null; s.startedAt = t; potatoTask(s); return; }
    if (s.phase === 'play') {
      const loser = s.holder;
      s.phase = 'boom'; s.loser = loser; s.wins[other(loser)]++; s.at = t + BOOM_MS; s.task = null;
      s.history.push({ round: s.round, loser, passes: s.roundPasses });
      if (s.wins[other(loser)] >= s.target) s.done = true;
      return;
    }
    if (s.phase === 'boom') { s.round++; s.holder = other(s.loser); potatoReady(s); }
  },
  onPause(s) { if (s.phase === 'play') { s.fuseLeft = Math.max(2500, s.boomAt - Date.now()); s.phase = 'ready'; } s.at = Infinity; },
  onResume(s) { s.at = Date.now() + (s.phase === 'ready' ? READY_MS : 1200); },
  view: (s, idx) => ({
    phase: s.phase, holder: s.holder, youHold: s.holder === idx, task: s.holder === idx && s.phase === 'play' ? s.task : null,
    startedAt: s.startedAt || null, at: s.phase === 'ready' ? s.at : null, fuseMax: FUSE_MIN + FUSE_SPREAD,
    wins: s.wins, target: s.target, round: s.round, loser: s.loser ?? null, passes: s.passes, frozenUntil: s.frozen[idx], done: s.done,
  }),
  result: (s) => (s.done ? versus(s.wins, { rounds: s.history, passes: s.passes }) : null),
};
function potatoReady(s) { s.phase = 'ready'; s.at = Date.now() + READY_MS; s.loser = null; s.task = null; s.roundPasses = 0; s.frozen = [0, 0]; }

// ======================= Tug of War =======================
const LINE = 30, PULL_MS = 20_000;
const tugRound = (s) => Object.assign(s, { rope: 0, phase: 'ready', at: Date.now() + 1800, deadline: null, lastAt: [0, 0], counts: [0, 0], roundWinner: undefined });
function tugEnd(s, w) {
  s.roundWinner = w; if (w !== null) s.wins[w]++;
  s.history.push({ round: s.round, winner: w, counts: s.counts.slice() });
  s.phase = 'result'; s.at = Date.now() + 2600; s.deadline = null;
}
const tugOfWar = {
  id: 'tug-of-war', realtime: true, noLog: ['pull'],
  sanitizeOptions: () => ({}),
  init: () => tugRound({ round: 1, wins: [0, 0], history: [], done: false }),
  action(s, idx, a) {
    if (a.type !== 'pull') throw new GameError('Unknown move');
    if (s.phase !== 'pull') return;
    const t = Math.min(Date.now(), s.deadline);
    const allowed = Math.floor(((t - s.lastAt[idx]) / 1000) * 16) + 3; // human max ≈16 taps/s
    const n = Math.max(0, Math.min(Number.isInteger(a.n) ? a.n : 0, allowed, 40));
    s.lastAt[idx] = t; s.counts[idx] += n;
    s.rope = Math.max(-LINE, Math.min(LINE, s.rope + (idx === 0 ? n : -n)));
    if (Math.abs(s.rope) >= LINE) tugEnd(s, s.rope > 0 ? 0 : 1);
  },
  nextTimer: (s) => (s.done ? null : s.phase === 'pull' ? s.deadline : s.at),
  onTimer(s) {
    const t = Date.now();
    if (s.phase === 'ready') { s.phase = 'pull'; s.deadline = t + (s.left ?? PULL_MS); s.left = null; s.lastAt = [t, t]; return; }
    if (s.phase === 'pull') { tugEnd(s, s.rope === 0 ? null : s.rope > 0 ? 0 : 1); return; }
    if (s.wins[0] >= 2 || s.wins[1] >= 2 || s.round >= 5) { s.done = true; s.phase = 'done'; return; }
    s.round++; tugRound(s);
  },
  onPause(s) { if (s.phase === 'pull') { s.left = Math.max(3000, s.deadline - Date.now()); s.phase = 'ready'; } s.at = Infinity; },
  onResume(s) { s.at = Date.now() + 1800; },
  view: (s) => ({ rope: s.rope, line: LINE, phase: s.phase, at: s.phase === 'ready' ? s.at : null, deadline: s.deadline, pullMs: PULL_MS, wins: s.wins, round: s.round, roundWinner: s.roundWinner, counts: s.counts, done: s.done }),
  result: (s) => (s.done ? versus(s.wins, { rounds: s.history }) : null),
};

// ======================= Bluff Battle =======================
const BLUFF_MAP = Object.fromEntries(BLUFFS.map((b) => [b.id, b]));
const bluff = {
  id: 'bluff-battle',
  sanitizeOptions: (o = {}) => ({ count: oneOf(o.count, [4, 6, 8], 6) }),
  init: ({ options }) => bluffRound({ qs: sample(BLUFFS, options.count).map((b) => b.id), i: 0, scores: [0, 0], results: [], next: [false, false], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    const b = BLUFF_MAP[s.qs[s.i]];
    if (a.type === 'fake') {
      if (s.phase !== 'write') throw new GameError('Fakes are locked in!');
      if (s.fakes[idx] !== null) throw new GameError('You already wrote your fake 🔒', 'duplicate');
      const t = text(a.text, 40);
      if (!t || !hasLetters(t)) throw new GameError('Write a convincing fake answer 🎭');
      if (answerMatches(t, [b.a, ...(b.alts || [])])) throw new GameError('Psst… that\'s actually the real answer! Make up a fake one 😉', 'wrong');
      s.fakes[idx] = t;
      if (both(s.fakes)) { s.phase = 'pick'; s.order = [shuffle(['truth', 'fake']), shuffle(['truth', 'fake'])]; }
      return;
    }
    if (a.type === 'pick') {
      if (s.phase !== 'pick') throw new GameError('Not time to pick yet');
      if (s.picks[idx] !== null) throw new GameError('You already picked 🔒', 'duplicate');
      if (![0, 1].includes(a.choice)) throw new GameError('Pick an answer');
      s.picks[idx] = s.order[idx][a.choice];
      if (both(s.picks)) {
        s.picks.forEach((p, i) => { if (p === 'truth') s.scores[i] += 2; else s.scores[other(i)] += 1; });
        s.results.push({ q: b.q, truth: b.a, fakes: s.fakes.slice(), picks: s.picks.slice() });
        s.phase = 'reveal';
      }
      return;
    }
    if (a.type === 'next') {
      if (s.phase !== 'reveal') throw new GameError('Not yet!');
      return nextBoth(s, idx, () => { s.i++; if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; } else bluffRound(s); });
    }
    throw new GameError('Unknown move');
  },
  view(s, idx) {
    const b = BLUFF_MAP[s.qs[Math.min(s.i, s.qs.length - 1)]];
    const opts = s.order ? s.order[idx].map((k) => (k === 'truth' ? b.a : s.fakes[other(idx)])) : null;
    return {
      i: s.i, total: s.qs.length, phase: s.phase, done: s.done, scores: s.scores, q: b.q,
      myFake: s.fakes[idx], partnerWrote: s.fakes[1 - idx] !== null,
      options: s.phase === 'pick' || s.phase === 'reveal' ? opts : null,
      myPick: s.picks[idx] === null ? null : s.order[idx].indexOf(s.picks[idx]), partnerPicked: s.picks[1 - idx] !== null,
      reveal: s.phase === 'reveal' ? { truth: b.a, fakes: s.fakes, picks: s.picks, truthIndex: s.order[idx].indexOf('truth') } : null,
      waitingNext: s.next[idx] && !s.next[1 - idx],
    };
  },
  result: (s) => (s.done ? versus(s.scores, { results: s.results }) : null),
};
function bluffRound(s) { return Object.assign(s, { phase: 'write', fakes: [null, null], picks: [null, null], order: null }); }

// ======================= Write & rate (Excuses, Pickup Lines, Caption This) =======================
export function rateKit({ id, pool, writeMs = 75_000 }) {
  const items = pool.map((p, i) => (typeof p === 'string' ? { id: i, text: p } : { id: i, ...p }));
  const toRate = (s) => { s.phase = 'rate'; s.deadline = null; s.ratings = s.answers.map((ans, i) => (s.answers[other(i)] ? null : 0)); if (both(s.ratings)) finishRate(s); };
  const finishRate = (s) => {
    s.ratings.forEach((r, i) => { s.scores[other(i)] += r; });
    s.results.push({ prompt: items[s.qs[s.i]], answers: s.answers.slice(), ratings: s.ratings.slice() });
    s.phase = 'reveal';
  };
  const start = (s) => Object.assign(s, { phase: 'write', answers: [null, null], ratings: [null, null], deadline: Date.now() + writeMs });
  return {
    id, realtime: true,
    sanitizeOptions: (o = {}) => ({ rounds: oneOf(o.rounds, [3, 5, 7], 5) }),
    init: ({ options }) => start({ qs: sample(items, options.rounds).map((p) => p.id), i: 0, scores: [0, 0], results: [], next: [false, false], done: false }),
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'write') {
        if (s.phase !== 'write') throw new GameError('Answers are locked in!');
        if (s.answers[idx] !== null) throw new GameError('Already sent 🔒', 'duplicate');
        const t = text(a.text, 160);
        if (t.length < 3 || !hasLetters(t)) throw new GameError('Write something funny first ✍️');
        s.answers[idx] = t;
        if (both(s.answers)) toRate(s);
        return;
      }
      if (a.type === 'rate') {
        if (s.phase !== 'rate') throw new GameError('Not time to rate yet');
        if (s.ratings[idx] !== null) throw new GameError('Already rated', 'duplicate');
        if (![1, 2, 3].includes(a.n)) throw new GameError('Pick a rating');
        s.ratings[idx] = a.n;
        if (both(s.ratings)) finishRate(s);
        return;
      }
      if (a.type === 'next') {
        if (s.phase !== 'reveal') throw new GameError('Not yet!');
        return nextBoth(s, idx, () => { s.i++; if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; s.deadline = null; } else start(s); });
      }
      throw new GameError('Unknown move');
    },
    nextTimer: (s) => (s.phase === 'write' ? s.deadline : null),
    onTimer(s) { if (s.phase !== 'write') return; s.answers = s.answers.map((x) => x ?? ''); toRate(s); },
    onResume(s) { if (s.phase === 'write') s.deadline = Date.now() + Math.min(writeMs, 45_000); },
    view(s, idx) {
      const p = items[s.qs[Math.min(s.i, s.qs.length - 1)]];
      return {
        i: s.i, total: s.qs.length, phase: s.phase, done: s.done, scores: s.scores, prompt: p, deadline: s.deadline, writeMs,
        myAnswer: s.answers[idx], partnerWrote: s.answers[1 - idx] !== null,
        partnerAnswer: s.phase === 'rate' || s.phase === 'reveal' ? s.answers[1 - idx] : null,
        myRating: s.ratings[idx], partnerRated: s.ratings[1 - idx] !== null,
        reveal: s.phase === 'reveal' ? { answers: s.answers, ratings: s.ratings } : null,
        waitingNext: s.next[idx] && !s.next[1 - idx], results: s.done ? s.results : [],
      };
    },
    result: (s) => (s.done ? versus(s.scores, { results: s.results }) : null),
  };
}

// ======================= Copycat Zoo (two-player Simon) =======================
const SHOW_STEP = 620, ADD_MS = 12_000, FAIL_MS = 3200;
const showMs = (s) => 900 + s.seq.length * SHOW_STEP;
const inputMs = (s) => 4000 + s.seq.length * 1300;
const copyRound = (s) => Object.assign(s, { seq: [], turn: s.starter, phase: 'add', pos: 0, at: Date.now() + ADD_MS, last: null, failBy: null, why: null });
function copyFail(s, idx, why) {
  s.failBy = idx; s.why = why; s.wins[other(idx)]++; s.phase = 'fail'; s.at = Date.now() + FAIL_MS;
  s.best = Math.max(s.best, s.seq.length - 1); s.history.push({ round: s.round, failBy: idx, length: s.seq.length });
}
const copycat = {
  id: 'copycat-zoo', realtime: true,
  sanitizeOptions: (o = {}) => ({ pads: oneOf(o.pads, [4, 6], 4) }),
  init: ({ first, options }) => copyRound({ pads: options.pads, starter: first, round: 1, wins: [0, 0], best: 0, history: [], done: false }),
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type !== 'tap') throw new GameError('Unknown move');
    if (!Number.isInteger(a.pad) || a.pad < 0 || a.pad >= s.pads) throw new GameError('Tap an animal');
    if (s.phase !== 'add' && s.phase !== 'input') throw new GameError(s.phase === 'show' ? 'Watch first! 👀' : 'Hold on…', 'wait');
    requireTurn(s, idx);
    if (s.phase === 'add') {
      s.seq.push(a.pad); s.last = { by: idx, pad: a.pad, ok: true, add: true };
      s.turn = other(idx); s.phase = 'show'; s.pos = 0; s.at = Date.now() + showMs(s);
      return;
    }
    const ok = s.seq[s.pos] === a.pad;
    s.last = { by: idx, pad: a.pad, ok, k: s.pos };
    if (!ok) return copyFail(s, idx, 'wrong');
    s.pos++;
    if (s.pos >= s.seq.length) { s.phase = 'add'; s.at = Date.now() + ADD_MS; }
  },
  nextTimer: (s) => (s.done ? null : s.at),
  onTimer(s) {
    if (s.phase === 'show') { s.phase = 'input'; s.at = Date.now() + inputMs(s); return; }
    if (s.phase === 'input') return copyFail(s, s.turn, 'slow');
    if (s.phase === 'add') { // too slow to add: the zoo picks one for you
      s.seq.push(randInt(s.pads)); s.last = { by: s.turn, pad: s.seq[s.seq.length - 1], ok: true, add: true, auto: true };
      s.turn = other(s.turn); s.phase = 'show'; s.pos = 0; s.at = Date.now() + showMs(s); return;
    }
    if (s.phase === 'fail') {
      if (s.wins[0] >= 2 || s.wins[1] >= 2) { s.done = true; s.phase = 'done'; return; }
      s.round++; s.starter = other(s.starter); copyRound(s);
    }
  },
  onPause(s) { s.at = Infinity; },
  onResume(s) {
    if (s.phase === 'input' || s.phase === 'show') { s.phase = 'show'; s.pos = 0; s.at = Date.now() + 1200 + showMs(s); }
    else s.at = Date.now() + (s.phase === 'add' ? ADD_MS : 1500);
  },
  view(s, idx) {
    const inputting = s.phase === 'input' && s.turn === idx;
    return {
      pads: s.pads, phase: s.phase, turn: s.turn, yourTurn: s.turn === idx, len: s.seq.length, pos: s.pos,
      seq: inputting ? null : s.seq, showStep: SHOW_STEP, at: s.at === Infinity ? null : s.at, last: s.last,
      failBy: s.failBy, why: s.why, wins: s.wins, round: s.round, best: s.best, done: s.done,
    };
  },
  result: (s) => (s.done ? versus(s.wins, { best: s.best, rounds: s.history }) : null),
};

export default [
  loveLibs, mostLikely, balloonPop, hotPotato, tugOfWar, bluff,
  rateKit({ id: 'silly-excuses', pool: EXCUSES }),
  rateKit({ id: 'pickup-lines', pool: PICKUPS }),
  rateKit({ id: 'caption-this', pool: CAPTIONS }),
  copycat,
];
