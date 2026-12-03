import { GameError, requireTurn, other } from './shared.js';
import { TOD_CARDS } from '../content/truth-or-dare.js';
import { pick } from '../util.js';

const SKIPS = 3;

function draw(s, kind) {
  const pool = [
    ...TOD_CARDS.filter((c) => c.kind === kind && s.packs.includes(c.pack)),
    ...(s.custom || []).filter((c) => c.kind === kind),
  ];
  let fresh = pool.filter((c) => !s.used.includes(c.id));
  if (!fresh.length) { s.used = s.used.filter((id) => !pool.some((c) => c.id === id)); fresh = pool; }
  const card = pick(fresh);
  s.used.push(card.id);
  return { id: card.id, kind: card.kind, pack: card.pack, text: card.text, author: card.author || null };
}

export default {
  id: 'truth-or-dare',
  // Pack consent is resolved by the engine: `spicy`/`midnight` are only true
  // when BOTH players opted in. Custom cards come from the room.
  sanitizeOptions: (o = {}) => ({ rounds: [5, 10, 15].includes(o.rounds) ? o.rounds : 10, useCustom: o.useCustom !== false }),
  init({ first, options, extra }) {
    const packs = ['romantic'];
    if (extra.consent?.midnight) packs.push('midnight');
    if (extra.consent?.spicy) packs.push('spicy');
    return {
      turn: first, phase: 'choose', turnsLeft: options.rounds * 2, turnNo: 1, card: null,
      hearts: [0, 0], skips: [SKIPS, SKIPS], used: [], packs, custom: options.useCustom ? (extra.custom || []) : [],
      history: [], done: false,
    };
  },
  action(s, idx, a) {
    if (s.done) throw new GameError('The game is over');
    switch (a.type) {
      case 'choose': {
        requireTurn(s, idx);
        if (s.phase !== 'choose') throw new GameError('You already have a card');
        if (a.kind !== 'truth' && a.kind !== 'dare') throw new GameError('Choose truth or dare');
        s.card = draw(s, a.kind); s.phase = 'card';
        return;
      }
      case 'skip': {
        requireTurn(s, idx);
        if (s.phase !== 'card') throw new GameError('Nothing to skip');
        if (s.skips[idx] <= 0) throw new GameError('No skips left 🙈');
        s.skips[idx]--;
        s.card = draw(s, s.card.kind);
        return;
      }
      case 'done':
      case 'pass': {
        if (s.phase !== 'card') throw new GameError('No card in play');
        // Only the partner can confirm a truth/dare was completed; the player can pass.
        if (a.type === 'done' && idx === s.turn) throw new GameError('Your partner confirms when it\'s done 💗');
        if (a.type === 'pass' && idx !== s.turn) throw new GameError('Only the current player can pass');
        const completed = a.type === 'done';
        if (completed) s.hearts[s.turn]++;
        s.history.push({ turn: s.turn, kind: s.card.kind, pack: s.card.pack, text: s.card.text, completed });
        s.turnsLeft--; s.turnNo++;
        s.card = null; s.phase = 'choose'; s.turn = other(s.turn);
        if (s.turnsLeft <= 0) s.done = true;
        return;
      }
      case 'end': {
        if (s.history.length === 0) throw new GameError('Play at least one turn first');
        s.done = true;
        return;
      }
      default: throw new GameError('Unknown move');
    }
  },
  view(s, idx) {
    return {
      turn: s.turn, yourTurn: s.turn === idx, phase: s.phase, card: s.card, hearts: s.hearts, skips: s.skips,
      turnNo: s.turnNo, turnsTotal: s.turnNo - 1 + s.turnsLeft, packs: s.packs, done: s.done,
      history: s.history.slice(-6),
    };
  },
  result(s) {
    if (!s.done) return null;
    return {
      winner: null, draw: false, coop: true, scores: s.hearts,
      summary: { hearts: s.hearts, turns: s.history.length, packs: s.packs },
      highlights: [{}, {}],
    };
  },
};
