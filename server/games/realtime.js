// Real-time & drawing games (batch 4): Pong, Snake Battle, Whack-a-Mole,
// Tap Challenge, Draw and Guess, Finish My Drawing, Describe and Draw.
// All physics/timing runs on the server; clients only send intents.
import { GameError, other, requireTurn } from './shared.js';
import { randInt, pick, sample, clampStr, answerMatches } from '../util.js';

const versus = (scores, summary = {}, forced) => { const [a, b] = scores; const w = forced !== undefined ? forced : a === b ? null : a > b ? 0 : 1; return { winner: w, draw: w === null, coop: false, scores, summary, highlights: [{}, {}] }; };
const coop = (scores, summary = {}) => ({ winner: null, draw: false, coop: true, scores, summary, highlights: [{}, {}] });
const nextBoth = (s, idx, fn) => { s.next[idx] = true; if (s.next[0] && s.next[1]) { s.next = [false, false]; fn(); } };

// ======================= Pong =======================
const W = 100, H = 160, PW = 11, PY = [H - 7, 7], R = 2.2, TICK = 33;
function serve(s, toward) {
  const ang = (randInt(50) - 25) * (Math.PI / 180);
  s.ball = { x: W / 2, y: H / 2, vx: Math.sin(ang) * 58, vy: (toward === 0 ? 1 : -1) * Math.cos(ang) * 58 };
  s.phase = 'serve'; s.serveAt = Date.now() + 1100;
}
const pong = {
  id: 'pong', realtime: true, noLog: ['paddle'], stream: ['paddle'],
  sanitizeOptions: (o = {}) => ({ target: [3, 5, 7].includes(o.target) ? o.target : 5 }),
  init({ first, options }) { const s = { paddles: [W / 2, W / 2], targets: [W / 2, W / 2], scores: [0, 0], target: options.target, last: Date.now(), done: false, hits: 0 }; serve(s, first); return s; },
  action(s, idx, a) {
    if (a.type !== 'paddle') throw new GameError('Unknown move');
    if (!Number.isFinite(a.x)) return null;
    s.targets[idx] = Math.max(PW, Math.min(W - PW, a.x));
    return null; // the next physics tick broadcasts the new state
  },
  nextTimer: (s) => (s.done ? null : s.last + TICK),
  onTimer(s) {
    const t = Date.now(); const dt = Math.min(0.1, (t - s.last) / 1000); s.last = t;
    for (const p of [0, 1]) { const d = s.targets[p] - s.paddles[p]; const step = 190 * dt; s.paddles[p] += Math.abs(d) <= step ? d : Math.sign(d) * step; }
    if (s.phase === 'serve') { if (t >= s.serveAt) s.phase = 'play'; return; }
    const b = s.ball; const py = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
    if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
    const hit = (p) => {
      const line = PY[p] + (p === 0 ? -1.5 : 1.5);
      const crossing = p === 0 ? b.vy > 0 && py + R <= line + 0.5 && b.y + R >= line : b.vy < 0 && py - R >= line - 0.5 && b.y - R <= line;
      if (crossing && Math.abs(b.x - s.paddles[p]) <= PW + R) {
        const speed = Math.min(135, Math.hypot(b.vx, b.vy) * 1.06);
        const off = (b.x - s.paddles[p]) / PW; // -1..1 → angle
        const ang = off * 1.0;
        b.vx = Math.sin(ang) * speed; b.vy = (p === 0 ? -1 : 1) * Math.cos(ang) * speed;
        b.y = p === 0 ? line - R : line + R; s.hits++;
      }
    };
    hit(0); hit(1);
    const scored = b.y > H + 6 ? 1 : b.y < -6 ? 0 : null;
    if (scored !== null) {
      s.scores[scored]++;
      if (s.scores[scored] >= s.target) { s.done = true; s.phase = 'done'; return; }
      serve(s, other(scored));
    }
  },
  onPause(s) { s.phase = 'serve'; s.serveAt = Infinity; },
  onResume(s) { s.last = Date.now(); s.serveAt = Date.now() + 1500; s.ball = { ...s.ball, x: W / 2, y: H / 2 }; },
  view: (s) => ({ ball: s.ball, paddles: s.paddles, scores: s.scores, target: s.target, phase: s.phase, serveAt: s.serveAt, w: W, h: H, pw: PW, py: PY, r: R, t: s.last, done: s.done }),
  result: (s) => (s.done ? versus(s.scores, { rallies: s.hits }) : null),
};

// ======================= Snake Battle =======================
const N = 22, STEP = 135;
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
function snakeRound(s) {
  const mid = Math.floor(N / 2);
  s.snakes = [
    { body: [[5, mid], [4, mid], [3, mid], [2, mid]], dir: 'right', queue: [], alive: true, grow: 0 },
    { body: [[N - 6, mid - 1], [N - 5, mid - 1], [N - 4, mid - 1], [N - 3, mid - 1]], dir: 'left', queue: [], alive: true, grow: 0 },
  ];
  s.food = []; for (let i = 0; i < 3; i++) addFood(s);
  s.phase = 'ready'; s.at = Date.now() + 1200; s.roundWinner = undefined;
}
function addFood(s) {
  const taken = new Set([...s.snakes.flatMap((sn) => sn.body.map(([x, y]) => `${x},${y}`)), ...s.food.map(([x, y]) => `${x},${y}`)]);
  for (let t = 0; t < 200; t++) { const p = [randInt(N), randInt(N)]; if (!taken.has(p.join())) { s.food.push(p); return; } }
}
const snake = {
  id: 'snake-battle', realtime: true, noLog: ['dir'],
  sanitizeOptions: () => ({}),
  init() { const s = { wins: [0, 0], round: 1, lengths: [4, 4], done: false }; snakeRound(s); return s; },
  action(s, idx, a) {
    if (a.type !== 'dir' || !DIRV[a.d]) throw new GameError('Unknown move');
    const sn = s.snakes[idx]; if (!sn.alive || s.done) return;
    const lastDir = sn.queue[sn.queue.length - 1] || sn.dir;
    if (a.d === lastDir || a.d === OPP[lastDir] || sn.queue.length >= 2) return;
    sn.queue.push(a.d);
  },
  nextTimer: (s) => (s.done ? null : s.at),
  onTimer(s) {
    const t = Date.now();
    if (s.phase === 'ready') { s.phase = 'play'; s.at = t + STEP; return; }
    if (s.phase === 'result') {
      if (s.wins[0] >= 2 || s.wins[1] >= 2 || s.round >= 5) { s.done = true; s.phase = 'done'; return; }
      s.round++; snakeRound(s); return;
    }
    s.at = t + STEP;
    const heads = s.snakes.map((sn) => {
      if (!sn.alive) return null;
      if (sn.queue.length) sn.dir = sn.queue.shift();
      const [dx, dy] = DIRV[sn.dir];
      return [sn.body[0][0] + dx, sn.body[0][1] + dy];
    });
    s.snakes.forEach((sn, i) => {
      if (!heads[i]) return;
      sn.body.unshift(heads[i]);
      const fi = s.food.findIndex(([x, y]) => x === heads[i][0] && y === heads[i][1]);
      if (fi >= 0) { s.food.splice(fi, 1); sn.grow += 1; addFood(s); }
      if (sn.grow > 0) sn.grow--; else sn.body.pop();
    });
    const dead = s.snakes.map((sn, i) => {
      if (!sn.alive) return false;
      const [x, y] = sn.body[0];
      if (x < 0 || y < 0 || x >= N || y >= N) return true;
      const hitBody = s.snakes.some((o, j) => o.body.some(([bx, by], k) => bx === x && by === y && !(j === i && k === 0)));
      return hitBody;
    });
    if (heads[0] && heads[1] && heads[0][0] === heads[1][0] && heads[0][1] === heads[1][1]) { dead[0] = true; dead[1] = true; }
    dead.forEach((d, i) => { if (d) s.snakes[i].alive = false; });
    s.lengths = s.snakes.map((sn) => sn.body.length);
    if (dead[0] || dead[1]) {
      let w = null;
      if (dead[0] && !dead[1]) w = 1; else if (dead[1] && !dead[0]) w = 0;
      else if (s.lengths[0] !== s.lengths[1]) w = s.lengths[0] > s.lengths[1] ? 0 : 1;
      if (w !== null) s.wins[w]++;
      s.roundWinner = w; s.phase = 'result'; s.at = t + 2200;
    }
  },
  onPause(s) { if (s.phase === 'play') { s.phase = 'ready'; } s.at = Infinity; },
  onResume(s) { s.at = Date.now() + 1500; },
  view: (s) => ({ n: N, snakes: s.snakes.map((sn) => ({ body: sn.body, alive: sn.alive, dir: sn.dir })), food: s.food, wins: s.wins, round: s.round, phase: s.phase, roundWinner: s.roundWinner, lengths: s.lengths, done: s.done, step: STEP }),
  result: (s) => (s.done ? versus(s.wins) : null),
};

// ======================= Whack-a-Mole =======================
const GAME_MS = 40_000;
const whack = {
  id: 'whack-a-mole', realtime: true, noLog: ['whack'],
  sanitizeOptions: () => ({}),
  init: () => ({ moles: [], scores: [0, 0], end: Date.now() + GAME_MS, nextSpawn: Date.now() + 500, lastWhack: [0, 0], done: false }),
  action(s, idx, a) {
    if (a.type !== 'whack') throw new GameError('Unknown move');
    if (s.done) return;
    const t = Date.now();
    if (t - s.lastWhack[idx] < 120) return; s.lastWhack[idx] = t;
    const m = s.moles.find((x) => x.hole === a.hole && x.by === null && x.until > t);
    if (!m) throw new GameError('Missed! 🙈', 'wrong');
    m.by = idx; m.until = t + 350;
    s.scores[idx] += m.kind === 'gold' ? 3 : m.kind === 'bomb' ? -2 : 1;
  },
  nextTimer: (s) => (s.done ? null : Math.min(s.end, s.nextSpawn, ...s.moles.map((m) => m.until))),
  onTimer(s) {
    const t = Date.now();
    if (t >= s.end) { s.done = true; s.moles = []; return; }
    s.moles = s.moles.filter((m) => m.until > t);
    if (t >= s.nextSpawn) {
      const busy = new Set(s.moles.map((m) => m.hole));
      const free = [...Array(9).keys()].filter((h) => !busy.has(h));
      const speed = 1 - Math.min(0.4, (GAME_MS - (s.end - t)) / GAME_MS * 0.4); // gets faster
      if (free.length && s.moles.length < 3) {
        const r = randInt(100);
        s.moles.push({ hole: pick(free), kind: r < 10 ? 'gold' : r < 18 ? 'bomb' : 'mole', until: t + (750 + randInt(550)) * speed, by: null });
      }
      s.nextSpawn = t + (420 + randInt(380)) * speed;
    }
  },
  onResume(s) { const left = Math.max(5000, s.end - Date.now()); s.end = Date.now() + left; s.nextSpawn = Date.now() + 800; s.moles = []; },
  view: (s) => ({ holes: [...Array(9).keys()].map((h) => { const m = s.moles.find((x) => x.hole === h); return m ? { kind: m.kind, by: m.by } : null; }), scores: s.scores, deadline: s.end, gameMs: GAME_MS, done: s.done }),
  result: (s) => (s.done ? versus(s.scores) : null),
};

// ======================= Tap Challenge =======================
const TAP_MS = 7000;
const tapRound = (s) => { s.counts = [0, 0]; s.phase = 'pre'; s.goAt = Date.now() + 1800; s.deadline = s.goAt + TAP_MS; s.lastAt = [s.goAt, s.goAt]; };
const tap = {
  id: 'tap-challenge', realtime: true, noLog: ['taps'],
  sanitizeOptions: () => ({}),
  init() { const s = { wins: [0, 0], round: 1, results: [], done: false }; tapRound(s); s.goAt = Date.now() + 600; s.deadline = s.goAt + TAP_MS; s.lastAt = [s.goAt, s.goAt]; return s; },
  action(s, idx, a) {
    if (a.type !== 'taps') throw new GameError('Unknown move');
    if (s.phase !== 'go') return;
    const t = Math.min(Date.now(), s.deadline);
    const allowed = Math.floor(((t - s.lastAt[idx]) / 1000) * 16) + 3; // human max ~16 taps/s
    const n = Math.max(0, Math.min(Number.isInteger(a.n) ? a.n : 0, allowed, 60));
    s.counts[idx] += n; s.lastAt[idx] = t;
  },
  nextTimer: (s) => (s.done ? null : s.phase === 'pre' ? s.goAt : s.phase === 'go' ? s.deadline : s.at),
  onTimer(s) {
    if (s.phase === 'pre') { s.phase = 'go'; return; }
    if (s.phase === 'go') {
      const [a, b] = s.counts; const w = a === b ? null : a > b ? 0 : 1;
      if (w !== null) s.wins[w]++;
      s.results.push({ counts: s.counts.slice(), winner: w }); s.phase = 'result'; s.at = Date.now() + 2500; return;
    }
    if (s.wins[0] >= 2 || s.wins[1] >= 2 || s.round >= 5) { s.done = true; s.phase = 'done'; return; }
    s.round++; tapRound(s);
  },
  onPause(s) { if (s.phase === 'go' || s.phase === 'pre') s.phase = 'paused'; },
  onResume(s) { if (s.phase === 'paused') tapRound(s); else if (s.phase === 'result') s.at = Date.now() + 1500; },
  view: (s) => ({ counts: s.counts, phase: s.phase, goAt: s.goAt, deadline: s.deadline, tapMs: TAP_MS, wins: s.wins, round: s.round, results: s.results, done: s.done }),
  result: (s) => (s.done ? versus(s.wins, { results: s.results }) : null),
};

// ======================= Shared drawing board =======================
export const INKS = ['#353044', '#F39BBE', '#7DC1EF', '#7FD6BB', '#FFCB73', '#AE98EE', '#E5484D', '#FFFFFF'];
const MAX_POINTS = 15_000;
function strokeAction(s, idx, a) {
  if (!s.drawers.includes(idx)) throw new GameError('Your partner is drawing right now ✏️', 'not_your_turn');
  if (s.phase !== s.drawPhase) throw new GameError('Not drawing time');
  const id = String(a.id || '').slice(0, 14);
  if (!id || !Array.isArray(a.pts) || a.pts.length > 64) throw new GameError('Bad stroke');
  const pts = a.pts.filter((p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000));
  if (!pts.length) return null;
  if (s.points + pts.length > MAX_POINTS) throw new GameError('The canvas is full! 🖍️');
  let st = s.strokes.find((x) => x.id === id && x.by === idx);
  if (!st) {
    const color = INKS.includes(a.color) ? a.color : INKS[0];
    const w = [3, 6, 12, 24].includes(a.w) ? a.w : 6;
    st = { id, by: idx, color, w, pts: [] }; s.strokes.push(st);
  }
  st.pts.push(...pts); s.points += pts.length;
  return { kind: 'stroke', id, by: idx, color: st.color, w: st.w, pts };
}
function boardAction(s, idx, a) {
  if (a.type === 'undo') {
    if (!s.drawers.includes(idx) || s.phase !== s.drawPhase) throw new GameError('Nothing to undo');
    for (let i = s.strokes.length - 1; i >= 0; i--) if (s.strokes[i].by === idx && s.strokes[i].layer === s.layer) { s.points -= s.strokes[i].pts.length; s.strokes.splice(i, 1); break; }
    return true;
  }
  if (a.type === 'clear') {
    if (!s.drawers.includes(idx) || s.phase !== s.drawPhase) throw new GameError('Nothing to clear');
    s.strokes = s.strokes.filter((x) => x.by !== idx || x.layer !== s.layer); s.points = s.strokes.reduce((n, x) => n + x.pts.length, 0);
    return true;
  }
  return false;
}
const drawing = (extra) => ({ stream: ['stroke'], noLog: ['stroke'], ...extra });
function freshBoard(s, drawers, layer = 0) { if (layer === 0) { s.strokes = []; s.points = 0; } s.drawers = drawers; s.layer = layer; }
// Tag new strokes with the current layer (Finish My Drawing has two halves).
function stroke(s, idx, a) { const ev = strokeAction(s, idx, a); if (ev) { const st = s.strokes.find((x) => x.id === ev.id && x.by === idx); if (st.layer === undefined) st.layer = s.layer; } return ev; }

// ---------- Draw and Guess ----------
const DRAW_WORDS = ['cat', 'house', 'sun', 'tree', 'car', 'heart', 'fish', 'flower', 'moon', 'pizza', 'cake', 'rainbow', 'balloon', 'guitar', 'umbrella', 'rocket', 'snowman', 'apple', 'banana', 'boat',
  'bicycle', 'cloud', 'star', 'crown', 'castle', 'dog', 'butterfly', 'ice cream', 'glasses', 'kite', 'mountain', 'penguin', 'robot', 'teddy bear', 'turtle', 'phone', 'clock', 'cupcake', 'dragon', 'unicorn',
  'spider', 'ghost', 'camera', 'book', 'hamburger', 'key', 'lightbulb', 'mushroom', 'pineapple', 'snail', 'sword', 'tent', 'train', 'whale', 'bee', 'cactus', 'candle', 'diamond', 'owl', 'piano'];
const DRAW_MS = 80_000;
const drawGuess = drawing({
  id: 'draw-and-guess', realtime: true,
  sanitizeOptions: (o = {}) => ({ perPlayer: [1, 2, 3].includes(o.perPlayer) ? o.perPlayer : 2 }),
  init({ first, options }) { const s = { drawer: first, r: 0, rounds: options.perPlayer * 2, team: 0, used: [], history: [], next: [false, false], drawPhase: 'draw', done: false }; this._begin(s); return s; },
  _begin(s) { const opts = sample(DRAW_WORDS.filter((w) => !s.used.includes(w)), 3); Object.assign(s, { options: opts, word: null, phase: 'choose', log: [], points: 0, deadline: null, start: null }); freshBoard(s, [s.drawer]); },
  _end(s, points) { s.points = points; s.team += points; s.phase = 'reveal'; s.deadline = null; s.history.push({ word: s.word, drawer: s.drawer, points }); },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'stroke') return stroke(s, idx, a);
    if (boardAction(s, idx, a)) return;
    if (a.type === 'choose') {
      if (idx !== s.drawer || s.phase !== 'choose') throw new GameError('Your partner is choosing a word');
      if (![0, 1, 2].includes(a.i)) throw new GameError('Pick a word');
      s.word = s.options[a.i]; s.used.push(s.word); s.phase = 'draw'; s.start = Date.now(); s.deadline = s.start + DRAW_MS; return;
    }
    if (a.type === 'guess') {
      if (idx === s.drawer) throw new GameError('You\'re drawing — no peeking! 🙈', 'not_your_turn');
      if (s.phase !== 'draw') throw new GameError('Not guessing time');
      const t = clampStr(a.text, 40).trim(); if (!t) throw new GameError('Type a guess');
      const ok = answerMatches(t, [s.word]);
      s.log.push({ text: t, ok });
      if (ok) { const left = s.deadline - Date.now(); this._end(s, left > 50_000 ? 3 : left > 25_000 ? 2 : 1); }
      return;
    }
    if (a.type === 'next') { if (s.phase !== 'reveal') throw new GameError('Not yet!'); return nextBoth(s, idx, () => { s.r++; s.drawer = other(s.drawer); if (s.r >= s.rounds) { s.done = true; s.phase = 'done'; } else this._begin(s); }); }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'draw' ? Math.min(s.deadline, s.start + 40_000 > Date.now() ? s.start + 40_000 : Infinity) : null),
  onTimer(s) { if (s.phase === 'draw' && Date.now() >= s.deadline - 5) this._end(s, 0); },
  onResume(s) { if (s.phase === 'draw') { s.start = Date.now(); s.deadline = s.start + DRAW_MS; } },
  view(s, idx) {
    const drawing_ = idx === s.drawer; const showWord = drawing_ || s.phase !== 'draw';
    const hintFirst = s.phase === 'draw' && Date.now() - s.start >= 40_000;
    return {
      round: s.r + 1, rounds: s.rounds, drawer: s.drawer, youDraw: drawing_, phase: s.phase, done: s.done, team: s.team, deadline: s.deadline, drawMs: DRAW_MS,
      options: drawing_ && s.phase === 'choose' ? s.options : null, word: showWord ? s.word : null,
      hint: !showWord && s.word ? s.word.split('').map((ch, i) => (ch === ' ' ? ' ' : i === 0 && hintFirst ? ch : '_')).join('') : null,
      strokes: s.strokes, log: s.log.slice(-8), points: s.points, canDraw: drawing_ && s.phase === 'draw', waitingNext: s.next[idx] && !s.next[1 - idx],
    };
  },
  result: (s) => (s.done ? coop([s.team, s.team], { rounds: s.history }) : null),
});

// ---------- Finish My Drawing ----------
const FINISH_PROMPTS = ['a cat wearing a party hat', 'a house on the moon', 'a dragon eating ice cream', 'our dream home', 'a robot in love', 'a pizza with a face', 'a snail on a skateboard', 'a monster at the beach',
  'a flower in a rainstorm', 'a superhero cupcake', 'a whale in space', 'a castle made of candy', 'a penguin on holiday', 'a tree with a secret door', 'a bunny DJ', 'a rocket made of fruit', 'a sleepy sun', 'a teddy bear chef'];
const HALF_MS = 35_000;
const finishDrawing = drawing({
  id: 'finish-my-drawing', realtime: true,
  sanitizeOptions: (o = {}) => ({ rounds: [2, 4].includes(o.rounds) ? o.rounds : 2 }),
  init({ first, options }) { const s = { starter: first, r: 0, rounds: options.rounds, stars: 0, used: [], gallery: [], next: [false, false], drawPhase: 'draw1', done: false }; this._begin(s); return s; },
  _begin(s) { const p = pick(FINISH_PROMPTS.filter((x) => !s.used.includes(x))); s.used.push(p); Object.assign(s, { prompt: p, phase: 'draw1', drawPhase: 'draw1', deadline: Date.now() + HALF_MS, ratings: [null, null] }); freshBoard(s, [s.starter], 0); },
  _half(s) { s.phase = 'draw2'; s.drawPhase = 'draw2'; s.deadline = Date.now() + HALF_MS; freshBoard(s, [other(s.starter)], 1); },
  _rate(s) { s.phase = 'rate'; s.drawPhase = null; s.deadline = null; s.drawers = []; },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'stroke') return stroke(s, idx, a);
    if (boardAction(s, idx, a)) return;
    if (a.type === 'done') {
      if (!s.drawers.includes(idx)) throw new GameError('Not your half yet');
      if (s.phase === 'draw1') this._half(s); else if (s.phase === 'draw2') this._rate(s);
      return;
    }
    if (a.type === 'rate') {
      if (s.phase !== 'rate') throw new GameError('Not rating time');
      if (![1, 2, 3].includes(a.stars)) throw new GameError('Give 1–3 stars');
      s.ratings[idx] = a.stars;
      if (s.ratings[0] && s.ratings[1]) { const avg = (s.ratings[0] + s.ratings[1]) / 2; s.stars += avg; s.gallery.push({ prompt: s.prompt, stars: avg, strokes: s.strokes.length }); s.phase = 'reveal'; }
      return;
    }
    if (a.type === 'next') { if (s.phase !== 'reveal') throw new GameError('Not yet!'); return nextBoth(s, idx, () => { s.r++; s.starter = other(s.starter); if (s.r >= s.rounds) { s.done = true; s.phase = 'done'; } else this._begin(s); }); }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'draw1' || s.phase === 'draw2' ? s.deadline : null),
  onTimer(s) { if (s.phase === 'draw1') this._half(s); else if (s.phase === 'draw2') this._rate(s); },
  onResume(s) { if (s.deadline) s.deadline = Date.now() + HALF_MS; },
  view(s, idx) {
    const starter = idx === s.starter;
    return {
      round: s.r + 1, rounds: s.rounds, starter: s.starter, youStart: starter, phase: s.phase, done: s.done, deadline: s.deadline, halfMs: HALF_MS, stars: s.stars,
      prompt: starter || s.phase === 'rate' || s.phase === 'reveal' || s.done ? s.prompt : null, strokes: s.strokes, canDraw: s.drawers.includes(idx) && (s.phase === 'draw1' || s.phase === 'draw2'),
      myRating: s.ratings[idx], partnerRated: s.ratings[1 - idx] !== null, waitingNext: s.next[idx] && !s.next[1 - idx], gallery: s.gallery,
    };
  },
  result: (s) => (s.done ? coop([s.stars, s.stars], { gallery: s.gallery }) : null),
});

// ---------- Describe and Draw ----------
const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart'];
const COLORS = { pink: '#F39BBE', blue: '#7DC1EF', green: '#7FD6BB', yellow: '#FFCB73', purple: '#AE98EE', red: '#E5484D' };
function makeScene() {
  const cells = sample([...Array(9).keys()], 3 + randInt(2));
  return cells.map((c) => ({ type: pick(SHAPES), color: pick(Object.keys(COLORS)), x: c % 3, y: Math.floor(c / 3), size: randInt(2) ? 'big' : 'small' }));
}
const DESCRIBE_MS = 90_000;
const describeDraw = drawing({
  id: 'describe-and-draw', realtime: true,
  sanitizeOptions: (o = {}) => ({ perPlayer: [1, 2, 3].includes(o.perPlayer) ? o.perPlayer : 2 }),
  init({ first, options }) { const s = { describer: first, r: 0, rounds: options.perPlayer * 2, stars: 0, history: [], next: [false, false], drawPhase: 'draw', done: false }; this._begin(s); return s; },
  _begin(s) { Object.assign(s, { scene: makeScene(), log: [], phase: 'draw', drawPhase: 'draw', deadline: Date.now() + DESCRIBE_MS, rating: null }); freshBoard(s, [other(s.describer)]); },
  _rate(s) { s.phase = 'rate'; s.deadline = null; s.drawers = []; },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    if (a.type === 'stroke') return stroke(s, idx, a);
    if (boardAction(s, idx, a)) return;
    if (a.type === 'say') {
      if (idx !== s.describer || s.phase !== 'draw') throw new GameError('Only the describer can send instructions');
      const t = clampStr(a.text, 140).trim(); if (!t) throw new GameError('Write an instruction');
      s.log.push(t); return;
    }
    if (a.type === 'done') { if (s.phase !== 'draw') throw new GameError('Already done'); this._rate(s); return; }
    if (a.type === 'rate') {
      if (idx !== s.describer || s.phase !== 'rate') throw new GameError('The describer rates the drawing');
      if (![0, 1, 2, 3].includes(a.stars)) throw new GameError('Give 0–3 stars');
      s.rating = a.stars; s.stars += a.stars; s.history.push({ describer: s.describer, stars: a.stars }); s.phase = 'reveal'; return;
    }
    if (a.type === 'next') { if (s.phase !== 'reveal') throw new GameError('Not yet!'); return nextBoth(s, idx, () => { s.r++; s.describer = other(s.describer); if (s.r >= s.rounds) { s.done = true; s.phase = 'done'; } else this._begin(s); }); }
    throw new GameError('Unknown move');
  },
  nextTimer: (s) => (s.phase === 'draw' ? s.deadline : null),
  onTimer(s) { if (s.phase === 'draw') this._rate(s); },
  onResume(s) { if (s.phase === 'draw') s.deadline = Date.now() + DESCRIBE_MS; },
  view(s, idx) {
    const desc = idx === s.describer;
    return {
      round: s.r + 1, rounds: s.rounds, describer: s.describer, youDescribe: desc, phase: s.phase, done: s.done, deadline: s.deadline, drawMs: DESCRIBE_MS, stars: s.stars,
      scene: desc || s.phase !== 'draw' ? s.scene : null, colors: COLORS, log: s.log, strokes: s.strokes, canDraw: !desc && s.phase === 'draw', rating: s.rating, waitingNext: s.next[idx] && !s.next[1 - idx],
    };
  },
  result: (s) => (s.done ? coop([s.stars, s.stars], { rounds: s.history }) : null),
});

export default [pong, snake, whack, tap, drawGuess, finishDrawing, describeDraw];
