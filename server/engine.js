// Shared game engine: owns the match lifecycle for a room and delegates rules
// to game modules. Lifecycle (as surfaced to clients):
//   WAITING → READY → STARTING → PLAYING → COMPLETED → REMATCH → STARTING …
import { GAMES, GameError, CONSENT_PACKS } from './games/index.js';
import { GAME_MAP } from '../public/js/shared/catalog.js';
import { db, json } from './db/index.js';
import { awardMatch } from './progress.js';
import { newId, now, pick } from './util.js';
import { FORFEITS } from './content/funny.js';
import { WILD_FORFEITS, TOGETHER, WILD_TOGETHER } from './content/afterdark.js';

const COUNTDOWN_MS = 3000;
const userLocks = new Map();
function withUserLock(userId, fn) {
  const prev = userLocks.get(userId) || Promise.resolve();
  const next = prev.then(fn, fn);
  userLocks.set(userId, next.catch(() => {}));
  return next;
}

export function lifecycleStatus(room) {
  if (room.phase === 'starting') return 'STARTING';
  if (room.phase === 'playing') return 'PLAYING';
  if (room.phase === 'completed') return room.match?.rematch?.length ? 'REMATCH' : 'COMPLETED';
  const both = room.members.length === 2 && room.members.every((m) => room.ready[m.userId]);
  return both && room.lobby.gameId ? 'READY' : 'WAITING';
}

// A playful forfeit for the loser (or a shared celebration). The steamy list is
// only used when both players opted in to 🔥 After Dark (18+).
function pickForfeit(room, result) {
  const wild = room.members.length === 2 && room.members.every((mm) => room.lobby.consent.wild?.[mm.userId]);
  if (!result.coop && !result.draw && result.winner != null) return { loserId: room.match.players[1 - result.winner], text: pick(wild ? WILD_FORFEITS : FORFEITS), wild };
  return { together: true, text: pick(wild ? WILD_TOGETHER : TOGETHER), wild };
}

export function createEngine(hub) {
  function schedule(room) {
    clearTimeout(room.timer);
    room.timer = null;
    let at = null;
    if (room.phase === 'starting') at = room.startsAt;
    else if (room.phase === 'playing' && !room.match.paused) {
      const game = GAMES[room.match.gameId];
      at = game.nextTimer ? game.nextTimer(room.match.state) : null;
    }
    if (at == null || !Number.isFinite(at)) return;
    room.timer = setTimeout(() => fire(room).catch((e) => console.error('[engine] timer', e)), Math.max(0, at - now()));
  }

  async function fire(room) {
    if (hub.rooms.get(room.id) !== room) return; // room was unloaded
    if (room.phase === 'starting') { await beginMatch(room); return; }
    if (room.phase !== 'playing' || room.match.paused) return;
    const game = GAMES[room.match.gameId];
    const at = game.nextTimer?.(room.match.state);
    if (at == null) return;
    if (at > now() + 5) { schedule(room); return; }
    game.onTimer(room.match.state, { now: now() });
    room.match.seq++;
    await afterChange(room);
  }

  function requireMembers(room) {
    if (room.members.length < 2) throw new GameError('Waiting for your partner to join 💌', 'no_partner');
  }

  function select(room, userId, gameId, options = {}) {
    if (room.phase !== 'lobby') throw new GameError('Finish or leave the current game first');
    const meta = GAME_MAP[gameId];
    if (!meta) throw new GameError('Unknown game');
    if (!meta.live || !GAMES[gameId]) throw new GameError(`${meta.name} is coming soon ✨`, 'coming_soon');
    room.lobby.gameId = gameId;
    room.lobby.options = GAMES[gameId].sanitizeOptions(options);
    room.lobby.selectedBy = userId;
    for (const k of Object.keys(room.ready)) room.ready[k] = false;
  }

  function setOptions(room, options) {
    if (room.phase !== 'lobby' || !room.lobby.gameId) throw new GameError('Pick a game first');
    room.lobby.options = GAMES[room.lobby.gameId].sanitizeOptions({ ...room.lobby.options, ...options });
    for (const k of Object.keys(room.ready)) room.ready[k] = false;
  }

  function setConsent(room, userId, pack, on) {
    if (!CONSENT_PACKS.includes(pack)) throw new GameError('Unknown option');
    room.lobby.consent[pack] ||= {};
    room.lobby.consent[pack][userId] = !!on;
    for (const k of Object.keys(room.ready)) room.ready[k] = false;
  }

  function setReady(room, userId, ready) {
    if (room.phase !== 'lobby') throw new GameError('The game has already started');
    if (ready && !room.lobby.gameId) throw new GameError('Pick a game first 🎮');
    room.ready[userId] = !!ready;
  }

  function start(room) {
    if (room.phase !== 'lobby') throw new GameError('The game has already started');
    requireMembers(room);
    if (!room.lobby.gameId) throw new GameError('Pick a game first 🎮');
    if (!room.members.every((m) => room.ready[m.userId])) throw new GameError('Both players need to be ready');
    if (!room.members.every((m) => hub.isOnline(room, m.userId))) throw new GameError('Your partner is offline right now');
    // 🔥 After Dark games are 18+: both players must have confirmed their age and opted in.
    if (GAMES[room.lobby.gameId].adult && !room.members.every((m) => room.lobby.consent.wild?.[m.userId])) throw new GameError('🔥 After Dark is 18+ — you both need to switch it on first');
    room.phase = 'starting';
    room.startsAt = now() + COUNTDOWN_MS;
    room.pendingMatch = { gameId: room.lobby.gameId, options: room.lobby.options, first: room.nextFirst ?? 0 };
    schedule(room);
  }

  async function beginMatch(room) {
    const { gameId, options, first } = room.pendingMatch;
    const game = GAMES[gameId];
    const players = room.members.map((m) => m.userId); // host is always index 0
    const consentAll = (pack) => players.every((u) => room.lobby.consent[pack]?.[u]);
    const extra = {
      consent: Object.fromEntries(CONSENT_PACKS.map((p) => [p, consentAll(p)])),
      custom: room.custom.map((c) => ({ id: c.id, kind: c.kind, text: c.text, pack: 'custom', author: c.author })),
    };
    const state = game.init({ first, options, now: now(), extra });
    room.match = { id: newId('m_'), gameId, options, players, first, state, seq: 1, startedAt: now(), paused: false, result: null, rematch: [] };
    room.phase = 'playing';
    room.pendingMatch = null;
    room.nextFirst = 1 - first; // alternate who starts on rematch
    await db.run(
      'INSERT INTO matches (id, room_id, game_id, player1_id, player2_id, status, started_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [room.match.id, room.id, gameId, players[0], players[1], 'playing', room.match.startedAt]);
    syncPause(room, false);
    await afterChange(room);
  }

  async function action(room, userId, aid, act) {
    if (room.phase !== 'playing') throw new GameError('No game in progress');
    const m = room.match;
    if (m.paused) throw new GameError('Paused while your partner reconnects…', 'paused');
    const idx = m.players.indexOf(userId);
    if (idx < 0) throw new GameError('You are not a player in this match', 'forbidden');
    const game = GAMES[m.gameId];
    // Streamed actions (e.g. drawing strokes, paddle moves) send a small delta
    // to both players instead of re-broadcasting the full view.
    if (game.stream?.includes(act.type)) {
      const ev = game.action(m.state, idx, act, { now: now() });
      m.seq++;
      if (ev) hub.broadcast(room, { t: 'gstream', matchId: m.id, ev });
      hub.save(room);
      return;
    }
    game.action(m.state, idx, act, { now: now() });
    m.seq++;
    if (!game.noLog?.includes(act.type)) db.run('INSERT INTO game_events (id, match_id, seq, player_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [newId('e_'), m.id, m.seq, userId, String(act.type).slice(0, 30), json.str(act), now()])
        .catch((e) => console.error('[engine] event log', e.message));
    await afterChange(room);
  }

  async function afterChange(room) {
    const m = room.match;
    const game = GAMES[m.gameId];
    const result = game.result(m.state);
    if (result && !m.result) {
      await complete(room, result);
      return;
    }
    schedule(room);
    hub.broadcastMatch(room);
    hub.save(room);
  }

  async function complete(room, result) {
    const m = room.match;
    clearTimeout(room.timer);
    const winnerId = result.winner === null || result.winner === undefined ? null : m.players[result.winner];
    m.result = { ...result, winnerId, forfeit: pickForfeit(room, result) };
    room.phase = 'completed';
    const board = (room.scoreboard[m.gameId] ||= { wins: {}, draws: 0, played: 0 });
    board.played++;
    if (winnerId) board.wins[winnerId] = (board.wins[winnerId] || 0) + 1;
    else if (!result.coop) board.draws++;
    await db.run(
      'UPDATE matches SET status = ?, winner_id = ?, is_draw = ?, score1 = ?, score2 = ?, summary = ?, ended_at = ? WHERE id = ?',
      ['completed', winnerId, result.draw ? 1 : 0, result.scores[0] | 0, result.scores[1] | 0, json.str(result.summary || {}), now(), m.id]);
    hub.broadcastMatch(room);
    hub.broadcastRoom(room);
    hub.save(room);
    const name = (uid) => room.members.find((x) => x.userId === uid)?.username || 'Someone';
    hub.systemMessage(room, result.coop
      ? `💞 ${GAME_MAP[m.gameId].name} complete — great teamwork!`
      : winnerId ? `🏆 ${name(winnerId)} won ${GAME_MAP[m.gameId].name}!` : `🤝 ${GAME_MAP[m.gameId].name} ended in a draw!`);
    // Rewards (server-computed) for each player
    for (const [i, uid] of m.players.entries()) {
      const outcome = result.coop ? 'coop' : result.winner === null ? 'draw' : result.winner === i ? 'win' : 'loss';
      withUserLock(uid, () => awardMatch(uid, { gameId: m.gameId, outcome, highlights: result.highlights?.[i] || {} }))
        .then((reward) => reward && hub.sendTo(room, uid, { t: 'reward', matchId: m.id, reward }))
        .catch((e) => console.error('[engine] reward', e));
    }
  }

  function rematch(room, userId) {
    if (room.phase !== 'completed') throw new GameError('Finish the game first');
    requireMembers(room);
    const m = room.match;
    if (!m.rematch.includes(userId)) m.rematch.push(userId);
    if (room.members.every((x) => m.rematch.includes(x.userId))) {
      room.phase = 'starting';
      room.startsAt = now() + COUNTDOWN_MS;
      room.pendingMatch = { gameId: m.gameId, options: m.options, first: room.nextFirst ?? 0 };
      schedule(room);
      return 'started';
    }
    return 'requested';
  }

  async function toLobby(room, reason = 'lobby') {
    clearTimeout(room.timer);
    if (room.phase === 'playing' && room.match && !room.match.result) {
      await db.run('UPDATE matches SET status = ?, ended_at = ? WHERE id = ?', ['abandoned', now(), room.match.id]);
    }
    room.phase = 'lobby';
    room.pendingMatch = null;
    room.match = null;
    for (const k of Object.keys(room.ready)) room.ready[k] = false;
  }

  // Realtime games pause while a player is offline so nobody loses to a dropped connection.
  function syncPause(room, broadcast = true) {
    if (room.phase === 'starting' && !room.members.every((m) => hub.isOnline(room, m.userId))) {
      clearTimeout(room.timer);
      room.phase = 'lobby';
      room.pendingMatch = null;
      for (const k of Object.keys(room.ready)) room.ready[k] = false;
      if (room.match && !room.match.result) room.match = null;
      if (broadcast) { hub.broadcastRoom(room); hub.broadcastMatch(room); }
      return;
    }
    if (room.phase !== 'playing') return;
    const m = room.match;
    const game = GAMES[m.gameId];
    if (!game.realtime) return;
    const allOnline = m.players.every((u) => hub.isOnline(room, u));
    if (!allOnline && !m.paused) {
      m.paused = true; game.onPause?.(m.state, { now: now() }); clearTimeout(room.timer);
    } else if (allOnline && m.paused) {
      m.paused = false; game.onResume?.(m.state, { now: now() }); schedule(room);
    } else return;
    m.seq++;
    if (broadcast) hub.broadcastMatch(room);
    hub.save(room);
  }

  function matchView(room, userId) {
    if (room.phase === 'starting') {
      return { status: 'STARTING', gameId: room.pendingMatch.gameId, startsAt: room.startsAt, serverNow: now() };
    }
    if (!room.match || (room.phase !== 'playing' && room.phase !== 'completed')) return null;
    const m = room.match;
    const idx = m.players.indexOf(userId);
    const game = GAMES[m.gameId];
    return {
      id: m.id, gameId: m.gameId, status: lifecycleStatus(room), seq: m.seq, players: m.players, you: idx,
      paused: m.paused, options: m.options, serverNow: now(),
      view: game.view(m.state, idx < 0 ? 0 : idx),
      result: m.result ? { winnerId: m.result.winnerId, draw: m.result.draw, coop: m.result.coop, scores: m.result.scores, summary: m.result.summary, forfeit: m.result.forfeit || null } : null,
      rematch: m.rematch,
    };
  }

  return { select, setOptions, setConsent, setReady, start, action, rematch, toLobby, syncPause, schedule, matchView };
}
