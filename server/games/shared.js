// Shared helpers for game modules.
//
// Game module contract (every game in this folder follows it):
//   id, realtime?            realtime games pause automatically when a player drops
//   sanitizeOptions(raw)     -> safe options object (never trust the client)
//   init({ first, options, now, extra }) -> state     first = index (0|1) of the starting player
//   action(state, idx, action, ctx)   mutates state; throw GameError for invalid moves
//   nextTimer?(state)        -> absolute ms timestamp of the next deadline, or null
//   onTimer?(state, ctx)     called by the engine when that deadline passes
//   onPause?(state, ctx) / onResume?(state, ctx)
//   view(state, idx)         -> what player `idx` is allowed to see (hidden info removed)
//   result(state)            -> null while playing, else
//                               { winner: 0|1|null, draw, coop, scores: [a,b], summary, highlights: [{},{}] }

export class GameError extends Error {
  constructor(message, code = 'invalid_move') { super(message); this.code = code; }
}

export const other = (idx) => 1 - idx;

export function requireTurn(state, idx) {
  if (state.turn !== idx) throw new GameError("It's not your turn yet ⏳", 'not_your_turn');
}

export function standardResult(scores, extra = {}) {
  const [a, b] = scores;
  return {
    winner: a === b ? null : a > b ? 0 : 1,
    draw: a === b,
    coop: false,
    scores,
    summary: {},
    highlights: [{}, {}],
    ...extra,
  };
}

export const intIn = (v, min, max, dflt) => (Number.isInteger(v) && v >= min && v <= max ? v : dflt);
