// Reusable game "kits". Each kit returns a complete, independent game module
// (same contract as ./shared.js) — a game is a kit + its own content + rules.
import { GameError, other, requireTurn } from './shared.js';
import { sample, pick, clampStr } from '../util.js';

const both = (a) => a[0] !== null && a[1] !== null;
const coopResult = (scores, summary = {}) => ({ winner: null, draw: false, coop: true, scores, summary, highlights: [{}, {}] });
const versus = (scores, summary = {}) => { const [a, b] = scores; return { winner: a === b ? null : a > b ? 0 : 1, draw: a === b, coop: false, scores, summary, highlights: [{}, {}] }; };
const text = (v, max) => clampStr(v, max).replace(/\s+/g, ' ').trim();
const nextBoth = (s, idx, onBoth) => { s.next[idx] = true; if (s.next[0] && s.next[1]) { s.next = [false, false]; onBoth(); } };
const hasLetters = (s) => /[\p{L}\p{N}]/u.test(s);

// ---------- 1. Both pick secretly → reveal together → sync score ----------
export function choiceKit({ id, pool, count = 10, counts = [6, 10, 14], pickMs = 0, autoNextMs = 0, labels, ordered = false }) {
  const map = Object.fromEntries(pool.map((q) => [q.id, q]));
  const reveal = (s) => { s.results.push({ q: s.qs[s.i], picks: s.picks.slice() }); s.phase = 'reveal'; s.deadline = autoNextMs ? Date.now() + autoNextMs : null; };
  const advance = (s) => {
    s.i++; s.picks = [null, null]; s.next = [false, false]; s.phase = 'pick'; s.deadline = pickMs ? Date.now() + pickMs : null;
    if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; s.deadline = null; }
  };
  const agreeOf = (s) => s.results.filter((r) => r.picks[0] === r.picks[1] && r.picks[0] >= 0).length;
  return {
    id, realtime: !!(pickMs || autoNextMs),
    sanitizeOptions: (o = {}) => (ordered ? { count: pool.length } : { count: counts.includes(o.count) ? o.count : count }),
    init: ({ options }) => ({ qs: (ordered ? pool : sample(pool, Math.min(options.count, pool.length))).map((q) => q.id), i: 0, picks: [null, null], next: [false, false], phase: 'pick', deadline: pickMs ? Date.now() + pickMs : null, results: [], done: false }),
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'pick') {
        if (s.phase !== 'pick') throw new GameError('Wait for the next one');
        const q = map[s.qs[s.i]];
        if (!Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.options.length) throw new GameError('Pick one of the options');
        if (s.picks[idx] !== null) throw new GameError('You already chose 🔒', 'duplicate');
        s.picks[idx] = a.choice;
        if (both(s.picks)) reveal(s);
        return;
      }
      if (a.type === 'next') { if (s.phase !== 'reveal') throw new GameError('Not yet!'); return nextBoth(s, idx, () => advance(s)); }
      throw new GameError('Unknown move');
    },
    nextTimer: (s) => (s.phase === 'pick' || s.phase === 'reveal' ? s.deadline : null),
    onTimer(s) {
      if (s.phase === 'pick') { s.picks = s.picks.map((p) => (p === null ? -1 : p)); reveal(s); }
      else if (s.phase === 'reveal') advance(s);
    },
    onResume(s) { if (s.deadline) s.deadline = Date.now() + (s.phase === 'pick' ? pickMs : autoNextMs); },
    view(s, idx) {
      const q = map[s.qs[Math.min(s.i, s.qs.length - 1)]];
      return {
        i: s.i, total: s.qs.length, phase: s.phase, done: s.done, deadline: s.deadline, pickMs, autoNextMs,
        question: { prompt: q.prompt, options: q.options }, myPick: s.picks[idx], partnerLocked: s.picks[1 - idx] !== null,
        reveal: s.phase === 'reveal' ? s.results[s.results.length - 1].picks : null, waitingNext: s.next[idx] && !s.next[1 - idx],
        agree: agreeOf(s), answered: s.results.length,
        plan: s.done && ordered ? s.results.map((r) => ({ prompt: map[r.q].prompt, options: map[r.q].options, picks: r.picks })) : null,
      };
    },
    result(s) {
      if (!s.done) return null;
      const agree = agreeOf(s);
      const pct = Math.round((agree / Math.max(1, s.results.length)) * 100);
      const label = labels ? labels.find(([min]) => pct >= min)[1] : null;
      return coopResult([agree, agree], { syncPct: pct, label, rounds: s.results.map((r) => ({ ...map[r.q], picks: r.picks })) });
    },
  };
}

// ---------- 2. One chooses (about themselves / secretly), the other predicts ----------
export function predictKit({ id, pool, perPlayer = 5, choices = [3, 5, 7] }) {
  const map = Object.fromEntries(pool.map((q) => [q.id, q]));
  const subjectOf = (s) => (s.first + s.i) % 2; // alternate every question
  return {
    id,
    sanitizeOptions: (o = {}) => ({ perPlayer: choices.includes(o.perPlayer) ? o.perPlayer : perPlayer }),
    init: ({ first, options }) => ({ qs: sample(pool, options.perPlayer * 2).map((q) => q.id), first, i: 0, answers: [null, null], phase: 'answer', next: [false, false], scores: [0, 0], results: [], done: false }),
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'answer') {
        if (s.phase !== 'answer') throw new GameError('Wait for the next question');
        const q = map[s.qs[s.i]];
        if (!Number.isInteger(a.choice) || a.choice < 0 || a.choice >= q.options.length) throw new GameError('Pick one of the options');
        if (s.answers[idx] !== null) throw new GameError('You already answered 🔒', 'duplicate');
        s.answers[idx] = a.choice;
        if (both(s.answers)) {
          const subject = subjectOf(s), predictor = other(subject);
          const correct = s.answers[0] === s.answers[1];
          if (correct) s.scores[predictor]++;
          s.results.push({ q: q.id, subject, answer: s.answers[subject], guess: s.answers[predictor], correct });
          s.phase = 'reveal';
        }
        return;
      }
      if (a.type === 'next') {
        if (s.phase !== 'reveal') throw new GameError('Not yet!');
        return nextBoth(s, idx, () => { s.i++; s.answers = [null, null]; s.phase = 'answer'; if (s.i >= s.qs.length) { s.done = true; s.phase = 'done'; } });
      }
      throw new GameError('Unknown move');
    },
    view(s, idx) {
      const q = map[s.qs[Math.min(s.i, s.qs.length - 1)]];
      const subject = subjectOf(s);
      return {
        i: s.i, total: s.qs.length, phase: s.phase, done: s.done, scores: s.scores, subject, youAreSubject: subject === idx,
        question: { text: q.text, options: q.options }, myAnswer: s.answers[idx], partnerLocked: s.answers[1 - idx] !== null,
        reveal: s.phase === 'reveal' ? s.results[s.results.length - 1] : null, waitingNext: s.next[idx] && !s.next[1 - idx],
      };
    },
    result: (s) => (s.done ? versus(s.scores, { results: s.results.map((r) => ({ ...r, text: map[r.q].text, options: map[r.q].options })) }) : null),
  };
}

// ---------- 5. Turn-based prompt cards (talk, then the partner sends a heart) ----------
export function cardKit({ id, decks, turns = 12, mystery = false }) {
  const all = Object.entries(decks).flatMap(([deck, d]) => d.cards.map((t, i) => ({ id: `${deck}${i}`, deck, text: t })));
  const draw = (s, deck) => {
    const pool = all.filter((c) => (!deck || c.deck === deck) && s.decks.includes(c.deck));
    let fresh = pool.filter((c) => !s.used.includes(c.id));
    if (!fresh.length) fresh = pool;
    const c = pick(fresh); s.used.push(c.id); return c;
  };
  return {
    id,
    sanitizeOptions: (o = {}) => ({ turns: [8, 12, 16].includes(o.turns) ? o.turns : turns }),
    init: ({ first, options }) => ({ turn: first, phase: 'draw', card: null, answer: null, decks: Object.keys(decks), used: [], hearts: [0, 0], skips: [2, 2], left: options.turns, total: options.turns, history: [], done: false }),
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      switch (a.type) {
        case 'draw': {
          requireTurn(s, idx);
          if (s.phase !== 'draw') throw new GameError('You already have a card');
          if (a.deck && !decks[a.deck]) throw new GameError('Unknown deck');
          s.card = draw(s, a.deck); s.answer = null; s.phase = 'card'; return;
        }
        case 'skip': {
          requireTurn(s, idx);
          if (s.phase !== 'card') throw new GameError('Nothing to skip');
          if (s.skips[idx] <= 0) throw new GameError('No skips left 🙈');
          s.skips[idx]--; s.card = draw(s, s.card.deck); s.answer = null; return;
        }
        case 'answer': {
          requireTurn(s, idx);
          if (s.phase !== 'card') throw new GameError('Draw a card first');
          const t = text(a.text, 280); if (!t) throw new GameError('Write something first');
          s.answer = t; return;
        }
        case 'react': {
          if (idx === s.turn) throw new GameError('Your partner reacts to your answer 💗');
          if (s.phase !== 'card') throw new GameError('No card in play');
          if (a.heart) s.hearts[s.turn]++;
          s.history.push({ turn: s.turn, deck: s.card.deck, text: s.card.text, answer: s.answer, heart: !!a.heart });
          s.left--; s.turn = other(s.turn); s.phase = 'draw'; s.card = null; s.answer = null;
          if (s.left <= 0) s.done = true;
          return;
        }
        case 'end': if (!s.history.length) throw new GameError('Play at least one card first'); s.done = true; return;
        default: throw new GameError('Unknown move');
      }
    },
    view: (s, idx) => ({
      mystery, turn: s.turn, yourTurn: s.turn === idx, phase: s.phase, card: s.card, answer: s.answer, hearts: s.hearts, skips: s.skips,
      turnNo: s.total - s.left + 1, total: s.total, done: s.done, decks: Object.fromEntries(Object.entries(decks).map(([k, d]) => [k, { name: d.name, emoji: d.emoji }])),
      history: s.history.slice(-4),
    }),
    result: (s) => (s.done ? coopResult(s.hearts, { cards: s.history.length }) : null),
  };
}

// ---------- 7. Daily Couple Challenge (same three for everyone each day) ----------
export function dailyKit({ id, tiers }) {
  const dayIndex = () => Math.floor(Date.now() / 86400_000);
  return {
    id,
    sanitizeOptions: () => ({}),
    init() {
      const d = dayIndex();
      const list = Object.entries(tiers).map(([tier, items], k) => ({ tier, text: items[(d * 7 + k * 3) % items.length], done: [false, false], notes: [null, null] }));
      return { day: new Date().toISOString().slice(0, 10), list, swaps: 1, finished: false };
    },
    action(s, idx, a) {
      if (s.finished) throw new GameError('All done for today! 🎉');
      const c = s.list[a.i];
      if (!c) throw new GameError('Pick a challenge');
      if (a.type === 'done') { c.done[idx] = !c.done[idx]; if (a.note) c.notes[idx] = text(a.note, 140); if (s.list.every((x) => x.done[0] && x.done[1])) s.finished = true; return; }
      if (a.type === 'swap') {
        if (s.swaps <= 0) throw new GameError('You\'ve used today\'s swap');
        if (c.done[0] || c.done[1]) throw new GameError('This one is already started');
        const items = tiers[c.tier].filter((t) => !s.list.some((x) => x.text === t));
        c.text = pick(items); s.swaps--; return;
      }
      if (a.type === 'finish') { if (!s.list.some((x) => x.done[0] && x.done[1])) throw new GameError('Finish at least one challenge together first'); s.finished = true; return; }
      throw new GameError('Unknown move');
    },
    view: (s) => ({ day: s.day, list: s.list, swaps: s.swaps, done: s.finished }),
    result: (s) => (s.finished ? coopResult([s.list.filter((x) => x.done[0] && x.done[1]).length, s.list.filter((x) => x.done[0] && x.done[1]).length], { list: s.list }) : null),
  };
}

// ---------- 8. Spinner: spin for an idea, both vote, collect matches ----------
export function spinnerKit({ id, pool, target = 3, maxSpins = 12, tags }) {
  return {
    id,
    sanitizeOptions: (o = {}) => ({ tag: tags.includes(o.tag) ? o.tag : 'any' }),
    init: ({ options }) => ({ tag: options.tag, phase: 'spin', current: null, votes: [null, null], matches: [], used: [], spins: 0, done: false }),
    action(s, idx, a) {
      if (s.done) throw new GameError('The game is over');
      if (a.type === 'spin') {
        if (s.phase !== 'spin') throw new GameError('Vote on this one first');
        const poolNow = pool.filter((p) => (s.tag === 'any' || p.tag === s.tag) && !s.used.includes(p.id));
        const choice = pick(poolNow.length ? poolNow : pool);
        s.used.push(choice.id); s.current = choice; s.spins++; s.phase = 'vote'; s.votes = [null, null]; s.spunBy = idx;
        return;
      }
      if (a.type === 'vote') {
        if (s.phase !== 'vote') throw new GameError('Spin first');
        if (s.votes[idx] !== null) throw new GameError('You already voted', 'duplicate');
        s.votes[idx] = !!a.yes;
        if (both(s.votes)) {
          s.last = { idea: s.current, votes: s.votes.slice() };
          if (s.votes[0] && s.votes[1]) s.matches.push(s.current);
          s.phase = 'spin';
          if (s.matches.length >= target || s.spins >= maxSpins) s.done = true;
        }
        return;
      }
      if (a.type === 'finish') { if (!s.matches.length) throw new GameError('Find at least one date you both like'); s.done = true; return; }
      throw new GameError('Unknown move');
    },
    view: (s, idx) => ({ phase: s.phase, current: s.current, myVote: s.votes[idx], partnerVoted: s.votes[1 - idx] !== null, last: s.last || null, matches: s.matches, spins: s.spins, maxSpins, target, tag: s.tag, done: s.done }),
    result: (s) => (s.done ? coopResult([s.matches.length, s.matches.length], { matches: s.matches }) : null),
  };
}
