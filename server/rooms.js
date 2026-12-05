// Room hub: private 2-player rooms, invitations, membership, presence,
// reconnection, chat and persistence. Single source of truth for live rooms.
import { db, json, isUniqueViolation } from './db/index.js';
import { config } from './config.js';
import { createEngine, lifecycleStatus } from './engine.js';
import { GameError, GAMES, CONSENT_PACKS } from './games/index.js';
import { bumpStat, notify } from './progress.js';
import { newId, now, randomToken, sha256, randInt, HttpError, clampStr } from './util.js';
import { rateLimit } from './ratelimit.js';
import { wsSchemas } from './validation.js';
import { GAME_MAP } from '../public/js/shared/catalog.js';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L confusion
export const QUICK_REACTIONS = ['❤️', '😂', '🥰', '😭', '🎮', '✨', '👀', '🫶', '🔥', '👏'];
const MAX_OPEN_HOSTED = 3;

export function normalizeCode(code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = c.startsWith('LA') ? c.slice(2) : c;
  return body.length === 4 ? `LA-${body}` : null;
}

function genCode() {
  let s = 'LA-';
  for (let i = 0; i < 4; i++) s += CODE_ALPHABET[randInt(CODE_ALPHABET.length)];
  return s;
}

class Hub {
  constructor() {
    this.rooms = new Map();
    this.loading = new Map();
    this.engine = createEngine(this);
  }

  // ---------------- persistence ----------------
  snapshot(room) {
    return {
      members: room.members, ready: room.ready, lobby: room.lobby, custom: room.custom, phase: room.phase,
      match: room.match, scoreboard: room.scoreboard, nextFirst: room.nextFirst, startsAt: room.startsAt,
      pendingMatch: room.pendingMatch, blocks: [...room.blocks],
    };
  }

  save(room, immediate = false) {
    room.lastActiveAt = now();
    clearTimeout(room.saveTimer);
    const run = () => db.run('UPDATE rooms SET state = ?, last_active_at = ? WHERE id = ?', [json.str(this.snapshot(room)), room.lastActiveAt, room.id])
      .catch((e) => console.error('[rooms] save failed', e.message));
    if (immediate) return run();
    room.saveTimer = setTimeout(run, 250);
  }

  hydrate(row) {
    const s = json.parse(row.state, {});
    const room = {
      id: row.id, code: row.code, hostId: row.host_id, status: row.status,
      createdAt: row.created_at, expiresAt: row.expires_at, lastActiveAt: row.last_active_at,
      members: s.members || [], ready: s.ready || {}, lobby: s.lobby || { gameId: null, options: {}, consent: {} },
      custom: s.custom || [], phase: s.phase || 'lobby', match: s.match || null, scoreboard: s.scoreboard || {},
      nextFirst: s.nextFirst ?? 0, startsAt: s.startsAt || null, pendingMatch: s.pendingMatch || null,
      blocks: new Set(s.blocks || []),
      sockets: new Map(), presence: new Map(), aids: new Map(), timer: null, saveTimer: null,
    };
    room.lobby.consent ||= {};
    // Games can be retired between deploys: drop references to ones that no longer exist.
    if (room.lobby.gameId && !GAMES[room.lobby.gameId]) { room.lobby.gameId = null; room.lobby.options = {}; room.ready = {}; }
    if (room.pendingMatch && !GAMES[room.pendingMatch.gameId]) { room.pendingMatch = null; room.phase = 'lobby'; }
    if (room.match && !GAMES[room.match.gameId]) { room.match = null; room.phase = 'lobby'; }
    for (const g of Object.keys(room.scoreboard)) if (!GAMES[g]) delete room.scoreboard[g];
    // After a restart nobody is connected yet: realtime games resume when both reconnect.
    if (room.phase === 'starting') { room.phase = 'lobby'; room.pendingMatch = null; }
    if (room.phase === 'playing' && room.match) room.match.paused = room.match.paused || false;
    return room;
  }

  async load(roomId) {
    if (this.rooms.has(roomId)) return this.rooms.get(roomId);
    if (this.loading.has(roomId)) return this.loading.get(roomId);
    const p = (async () => {
      const row = await db.get('SELECT * FROM rooms WHERE id = ?', [roomId]);
      if (!row) return null;
      if (row.status !== 'open') return { closed: true, status: row.status, id: row.id };
      if (row.expires_at < now()) { await this.closeInDb(row.id, 'expired'); return { closed: true, status: 'expired', id: row.id }; }
      const room = this.hydrate(row);
      this.rooms.set(room.id, room);
      if (room.phase === 'playing') {
        this.engine.syncPause(room, false);
        this.engine.schedule(room);
      }
      return room;
    })();
    this.loading.set(roomId, p);
    try { return await p; } finally { this.loading.delete(roomId); }
  }

  async closeInDb(roomId, status) {
    await db.run('UPDATE rooms SET status = ?, closed_at = ? WHERE id = ? AND status = ?', [status, now(), roomId, 'open']);
    await db.run('UPDATE room_invitations SET revoked_at = ? WHERE room_id = ? AND revoked_at IS NULL', [now(), roomId]);
  }

  async close(room, status = 'closed', message = 'This room has been closed.') {
    clearTimeout(room.timer); clearTimeout(room.saveTimer);
    if (room.phase === 'playing' && room.match && !room.match.result) {
      await db.run('UPDATE matches SET status = ?, ended_at = ? WHERE id = ?', ['abandoned', now(), room.match.id]);
    }
    await this.save(room, true);
    await this.closeInDb(room.id, status);
    this.rooms.delete(room.id);
    for (const set of room.sockets.values()) for (const ws of set) {
      this.send(ws, { t: 'closed', status, message });
      try { ws.close(4000, status); } catch {}
    }
  }

  // ---------------- creation & invitations ----------------
  async create(user, { gameId } = {}, baseUrl) {
    if (user.isGuest) throw new HttpError(403, 'Create a free account to host rooms 💗', 'guest_forbidden');
    const open = await db.all("SELECT id FROM rooms WHERE host_id = ? AND status = 'open' ORDER BY created_at ASC", [user.id]);
    for (const r of open.slice(0, Math.max(0, open.length - (MAX_OPEN_HOSTED - 1)))) {
      const live = this.rooms.get(r.id);
      if (live) await this.close(live, 'closed', 'The host opened a new room.');
      else await this.closeInDb(r.id, 'closed');
    }
    const t = now();
    const id = newId('r_');
    const lobby = { gameId: null, options: {}, consent: {}, selectedBy: null };
    const members = [{ userId: user.id, role: 'host', username: user.username, avatar: user.avatar, isGuest: false, joinedAt: t }];
    let code;
    for (let attempt = 0; attempt < 8; attempt++) {
      code = genCode();
      try {
        await db.run(
          'INSERT INTO rooms (id, code, host_id, status, state, created_at, expires_at, last_active_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [id, code, user.id, 'open', null, t, t + config.roomLifetimeHours * 3600_000, t]);
        break;
      } catch (e) {
        if (isUniqueViolation(e) && attempt < 7) continue; // room-code collision: try another code
        throw e;
      }
    }
    await db.run('INSERT INTO room_members (room_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)', [id, user.id, 'host', t]);
    const row = await db.get('SELECT * FROM rooms WHERE id = ?', [id]);
    const room = this.hydrate({ ...row, state: json.str({ members, lobby }) });
    if (gameId && GAME_MAP[gameId]?.live) this.engine.select(room, user.id, gameId, {});
    // Bring the host's saved custom Truth or Dare cards into the room.
    const custom = await db.all("SELECT id, kind, text FROM custom_questions WHERE user_id = ? AND game_id = 'truth-or-dare' ORDER BY created_at DESC LIMIT 40", [user.id]);
    room.custom = custom.map((c) => ({ ...c, author: user.username, authorId: user.id }));
    this.rooms.set(id, room);
    await this.save(room, true);
    const token = await this.newInvite(room, user.id);
    return { roomId: id, code, inviteUrl: `${baseUrl}/join/${token}`, expiresAt: room.expiresAt };
  }

  async newInvite(room, userId) {
    // One live invitation per room: regenerating revokes older links.
    await db.run('UPDATE room_invitations SET revoked_at = ? WHERE room_id = ? AND revoked_at IS NULL', [now(), room.id]);
    const token = randomToken(24);
    await db.run('INSERT INTO room_invitations (id, room_id, token_hash, created_by, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
      [newId('i_'), room.id, sha256(token), userId, now(), room.expiresAt]);
    room.inviteToken = token; // kept in memory only so the host can re-copy it
    return token;
  }

  async inviteFor(room, user, baseUrl) {
    if (room.hostId !== user.id) throw new HttpError(403, 'Only the host can share the invitation', 'forbidden');
    const token = room.inviteToken || (await this.newInvite(room, user.id));
    return { code: room.code, inviteUrl: `${baseUrl}/join/${token}` };
  }

  async resolveTarget({ token, code }) {
    if (token) {
      const inv = await db.get('SELECT room_id, expires_at, revoked_at FROM room_invitations WHERE token_hash = ?', [sha256(token)]);
      if (!inv) return { error: 'invalid' };
      if (inv.revoked_at) return { error: 'revoked', roomId: inv.room_id };
      if (inv.expires_at < now()) return { error: 'expired', roomId: inv.room_id };
      return { roomId: inv.room_id };
    }
    const c = normalizeCode(code);
    if (!c) return { error: 'invalid' };
    const row = await db.get("SELECT id FROM rooms WHERE code = ? AND status = 'open'", [c]);
    return row ? { roomId: row.id } : { error: 'invalid' };
  }

  async preview(target, session) {
    const r = await this.resolveTarget(target);
    const messages = {
      invalid: 'We couldn\'t find that room. Check the link or code and try again.',
      revoked: 'This invitation was replaced by a newer one. Ask your partner for the latest link.',
      expired: 'This invitation has expired. Ask your partner to create a new room.',
    };
    if (r.error) return { ok: false, reason: r.error, message: messages[r.error] };
    const room = await this.load(r.roomId);
    if (!room || room.closed) return { ok: false, reason: 'closed', message: 'This room has closed. Ask your partner to create a new one.' };
    const host = room.members.find((m) => m.role === 'host');
    const isMember = !!session && room.members.some((m) => m.userId === session.user.id);
    const full = room.members.length >= 2 && !isMember;
    return {
      ok: !full, reason: full ? 'full' : null,
      message: full ? 'This room already has two players. Only invited partners can join.' : null,
      roomId: room.id, code: room.code, host: host && { username: host.username, avatar: host.avatar },
      isMember, gameId: room.lobby.gameId,
    };
  }

  // Adds `user` to the room (max two active participants). Idempotent for existing members.
  async addMember(room, user) {
    if (room.members.some((m) => m.userId === user.id)) return { rejoined: true };
    if (room.members.length >= 2) throw new HttpError(403, 'This room already has two players.', 'room_full');
    const t = now();
    room.members.push({ userId: user.id, role: 'guest', username: user.username, avatar: user.avatar, isGuest: !!user.isGuest, joinedAt: t });
    room.ready[user.id] = false;
    await db.run(
      `INSERT INTO room_members (room_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (room_id, user_id) DO UPDATE SET left_at = NULL, joined_at = excluded.joined_at`,
      [room.id, user.id, 'guest', t]);
    await db.run('UPDATE room_invitations SET use_count = use_count + 1 WHERE room_id = ? AND revoked_at IS NULL', [room.id]);
    await this.save(room, true);
    this.systemMessage(room, `💌 ${user.username} joined the room!`);
    this.broadcastRoom(room);
    if (room.hostId !== user.id) notify(room.hostId, { kind: 'room', title: `${user.username} joined your room`, body: `Room ${room.code}`, icon: '💌' }).catch(() => {});
    return { rejoined: false };
  }

  async removeMember(room, userId, { kicked = false } = {}) {
    const member = room.members.find((m) => m.userId === userId);
    if (!member) return;
    if (member.role === 'host') {
      await this.close(room, 'closed', `${member.username} closed the room.`);
      return;
    }
    if (room.phase !== 'lobby') await this.engine.toLobby(room, 'left');
    room.members = room.members.filter((m) => m.userId !== userId);
    delete room.ready[userId];
    await db.run('UPDATE room_members SET left_at = ? WHERE room_id = ? AND user_id = ?', [now(), room.id, userId]);
    if (kicked) await db.run('DELETE FROM sessions WHERE user_id = ? AND room_id = ?', [userId, room.id]);
    for (const ws of room.sockets.get(userId) || []) {
      this.send(ws, { t: kicked ? 'kicked' : 'closed', message: kicked ? 'The host removed you from this room.' : 'You left the room.' });
      try { ws.close(4001, 'removed'); } catch {}
    }
    room.sockets.delete(userId);
    room.presence.delete(userId);
    this.systemMessage(room, kicked ? `👋 ${member.username} was removed from the room.` : `👋 ${member.username} left the room.`);
    this.broadcastRoom(room);
    this.broadcastMatch(room);
    this.save(room);
  }

  async getForMember(roomId, session) {
    if (session.guestRoomId && session.guestRoomId !== roomId) throw new HttpError(403, 'Guests can only access the room they were invited to.', 'forbidden');
    const room = await this.load(roomId);
    if (!room) throw new HttpError(404, 'Room not found', 'not_found');
    if (room.closed) throw new HttpError(410, room.status === 'expired' ? 'This room has expired.' : 'This room has been closed.', 'room_closed');
    if (!room.members.some((m) => m.userId === session.user.id)) throw new HttpError(403, 'You are not a member of this room.', 'forbidden');
    return room;
  }

  // ---------------- presence & sockets ----------------
  isOnline(room, userId) { return (room.sockets.get(userId)?.size || 0) > 0; }

  send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
  sendTo(room, userId, msg) { for (const ws of room.sockets.get(userId) || []) this.send(ws, msg); }
  broadcast(room, msg, exceptUserId) {
    for (const [uid, set] of room.sockets) if (uid !== exceptUserId) for (const ws of set) this.send(ws, msg);
  }

  roomView(room, userId) {
    const partner = room.members.find((m) => m.userId !== userId);
    return {
      id: room.id, code: room.code, hostId: room.hostId, expiresAt: room.expiresAt, me: userId,
      status: lifecycleStatus(room), phase: room.phase,
      members: room.members.map((m) => ({
        id: m.userId, username: m.username, avatar: m.avatar, role: m.role, isGuest: m.isGuest,
        online: this.isOnline(room, m.userId), ready: !!room.ready[m.userId],
      })),
      lobby: {
        gameId: room.lobby.gameId, options: room.lobby.options, selectedBy: room.lobby.selectedBy,
        consent: Object.fromEntries(CONSENT_PACKS.map((p) => [p, {
          me: !!room.lobby.consent[p]?.[userId], partner: !!(partner && room.lobby.consent[p]?.[partner.userId]),
        }])),
      },
      custom: room.custom.map((c) => ({ id: c.id, kind: c.kind, text: c.text, author: c.author, mine: c.authorId === userId })),
      scoreboard: room.scoreboard,
      blockedPartner: !!(partner && room.blocks.has(`${userId}>${partner.userId}`)),
    };
  }

  broadcastRoom(room) {
    for (const uid of room.sockets.keys()) this.sendTo(room, uid, { t: 'room', room: this.roomView(room, uid) });
  }

  broadcastMatch(room) {
    for (const uid of room.sockets.keys()) this.sendTo(room, uid, { t: 'match', match: this.engine.matchView(room, uid) });
  }

  async attach(room, user, ws) {
    const wasOnline = this.isOnline(room, user.id);
    if (!room.sockets.has(user.id)) room.sockets.set(user.id, new Set());
    room.sockets.get(user.id).add(ws);
    const msgs = await this.history(room, user.id);
    this.send(ws, {
      t: 'snapshot', room: this.roomView(room, user.id), match: this.engine.matchView(room, user.id),
      messages: msgs, quickReactions: QUICK_REACTIONS, serverNow: now(),
    });
    if (!wasOnline) {
      const m = room.members.find((x) => x.userId === user.id);
      const p = room.presence.get(user.id);
      if (p?.offlineSince) this.broadcast(room, { t: 'toast', kind: 'success', text: `${m?.username} is back! 💗` }, user.id);
      room.presence.set(user.id, { offlineSince: null });
      this.broadcastRoom(room);
      this.engine.syncPause(room);
    }
  }

  detach(room, userId, ws) {
    const set = room.sockets.get(userId);
    if (!set) return;
    set.delete(ws);
    if (set.size) return;
    room.sockets.delete(userId);
    if (!this.rooms.has(room.id)) return;
    const m = room.members.find((x) => x.userId === userId);
    if (!m) return;
    room.presence.set(userId, { offlineSince: now() });
    this.broadcast(room, { t: 'toast', kind: 'warn', text: `${m.username} disconnected — waiting for them to come back…` });
    this.broadcastRoom(room);
    this.engine.syncPause(room);
  }

  // ---------------- chat ----------------
  async history(room, userId) {
    const rows = await db.all(
      'SELECT id, user_id, kind, body, reactions, created_at FROM chat_messages WHERE room_id = ? ORDER BY created_at DESC LIMIT 60', [room.id]);
    return rows.reverse()
      .filter((r) => !r.user_id || !room.blocks.has(`${userId}>${r.user_id}`))
      .map((r) => this.msgView(room, r));
  }

  msgView(room, r) {
    const m = room.members.find((x) => x.userId === r.user_id);
    return {
      id: r.id, userId: r.user_id, kind: r.kind, body: r.body, createdAt: r.created_at,
      reactions: typeof r.reactions === 'string' ? json.parse(r.reactions, {}) : r.reactions || {},
      username: m?.username || (r.kind === 'system' ? 'LOVE ARCADE' : 'Former player'), avatar: m?.avatar || null,
    };
  }

  systemMessage(room, body) {
    const row = { id: newId('c_'), room_id: room.id, user_id: null, kind: 'system', body, reactions: '{}', created_at: now() };
    db.run('INSERT INTO chat_messages (id, room_id, user_id, kind, body, reactions, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [row.id, row.room_id, null, 'system', body, '{}', row.created_at]).catch((e) => console.error('[chat] system', e.message));
    this.broadcast(room, { t: 'chat', message: this.msgView(room, row) });
  }

  async chat(room, user, body, cid) {
    const rl = rateLimit(`chat:${user.id}`, 6, 5000);
    if (!rl.ok) throw new GameError(`Slow down a little 💭 (try again in ${rl.retryAfter}s)`, 'rate_limited');
    const text = clampStr(body, 300).replace(/\s+\n/g, '\n').trim();
    if (!text) return;
    if (room.lastMsg?.[user.id]?.text === text && now() - room.lastMsg[user.id].at < 4000) throw new GameError('You just sent that 🙈', 'duplicate');
    room.lastMsg ||= {}; room.lastMsg[user.id] = { text, at: now() };
    const row = { id: newId('c_'), room_id: room.id, user_id: user.id, kind: 'text', body: text, reactions: '{}', created_at: now() };
    await db.run('INSERT INTO chat_messages (id, room_id, user_id, kind, body, reactions, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [row.id, room.id, user.id, 'text', text, '{}', row.created_at]);
    const msg = { ...this.msgView(room, row), cid };
    for (const uid of room.sockets.keys()) {
      if (room.blocks.has(`${uid}>${user.id}`)) continue; // receiver blocked sender
      this.sendTo(room, uid, { t: 'chat', message: msg });
    }
  }

  async react(room, user, messageId, emoji) {
    if (!QUICK_REACTIONS.includes(emoji)) throw new GameError('Unsupported reaction');
    const rl = rateLimit(`react:${user.id}`, 12, 5000);
    if (!rl.ok) throw new GameError('Too many reactions — breathe 🫶', 'rate_limited');
    const row = await db.get('SELECT * FROM chat_messages WHERE id = ? AND room_id = ?', [messageId, room.id]);
    if (!row) throw new GameError('Message not found');
    const reactions = json.parse(row.reactions, {});
    const list = new Set(reactions[emoji] || []);
    if (list.has(user.id)) list.delete(user.id); else list.add(user.id);
    if (list.size) reactions[emoji] = [...list]; else delete reactions[emoji];
    await db.run('UPDATE chat_messages SET reactions = ? WHERE id = ?', [json.str(reactions), messageId]);
    this.broadcast(room, { t: 'chat_update', message: this.msgView(room, { ...row, reactions }) });
  }

  // ---------------- websocket message router ----------------
  async onMessage(room, user, ws, raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const schema = wsSchemas[msg?.t];
    if (!schema) return this.send(ws, { t: 'error', message: 'Unknown message' });
    const parsed = schema.safeParse(msg);
    if (!parsed.success) return this.send(ws, { t: 'error', message: parsed.error.issues[0]?.message || 'Invalid message', aid: msg.aid });
    msg = parsed.data;
    if (!this.rooms.has(room.id)) return this.send(ws, { t: 'closed', message: 'This room has closed.' });
    if (!room.members.some((m) => m.userId === user.id)) return this.send(ws, { t: 'error', code: 'forbidden', message: 'Not a member of this room' });
    const flood = rateLimit(`ws:${user.id}`, 90, 2000); // realtime games send ~15 msgs/s
    if (!flood.ok) return this.send(ws, { t: 'error', code: 'rate_limited', message: 'Too many actions — slow down a little.' });
    const isHost = room.hostId === user.id;
    try {
      switch (msg.t) {
        case 'ping': return this.send(ws, { t: 'pong', ts: msg.ts, serverNow: now() });
        case 'chat': return await this.chat(room, user, msg.body, msg.cid);
        case 'react': return await this.react(room, user, msg.messageId, msg.emoji);
        case 'burst': {
          if (!QUICK_REACTIONS.includes(msg.emoji)) return;
          if (!rateLimit(`burst:${user.id}`, 10, 4000).ok) return;
          return this.broadcast(room, { t: 'burst', emoji: msg.emoji, from: user.id });
        }
        case 'typing': {
          if (!rateLimit(`typing:${user.id}`, 1, 1500).ok) return;
          return this.broadcast(room, { t: 'typing', userId: user.id }, user.id);
        }
        case 'select': this.engine.select(room, user.id, msg.gameId, msg.options || {}); break;
        case 'options': this.engine.setOptions(room, msg.options); break;
        case 'consent': this.engine.setConsent(room, user.id, msg.pack, msg.on); break;
        case 'ready': this.engine.setReady(room, user.id, msg.ready); break;
        case 'start': this.engine.start(room); this.broadcastMatch(room); break;
        case 'action': {
          let seen = room.aids.get(user.id);
          if (!seen) { seen = []; room.aids.set(user.id, seen); }
          if (seen.includes(msg.aid)) return this.send(ws, { t: 'ack', aid: msg.aid, duplicate: true });
          seen.push(msg.aid); if (seen.length > 50) seen.shift();
          if (msg.action.type === 'guess' && !rateLimit(`guess:${user.id}`, 3, 1000).ok) throw new GameError('Easy there — one guess at a time', 'rate_limited');
          await this.engine.action(room, user.id, msg.aid, msg.action);
          return this.send(ws, { t: 'ack', aid: msg.aid });
        }
        case 'rematch': {
          const r = this.engine.rematch(room, user.id);
          this.broadcastMatch(room);
          if (r === 'requested') {
            const m = room.members.find((x) => x.userId === user.id);
            this.broadcast(room, { t: 'toast', kind: 'info', text: `${m.username} wants a rematch! 🔁` }, user.id);
          }
          break;
        }
        case 'lobby': await this.engine.toLobby(room); this.broadcastMatch(room); break;
        case 'kick': {
          if (!isHost) throw new GameError('Only the host can remove players', 'forbidden');
          const guest = room.members.find((m) => m.userId !== user.id);
          if (guest) await this.removeMember(room, guest.userId, { kicked: true });
          return;
        }
        case 'block': {
          const partner = room.members.find((m) => m.userId !== user.id);
          if (!partner) return;
          const key = `${user.id}>${partner.userId}`;
          if (msg.blocked) {
            room.blocks.add(key);
            await db.run('INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?) ON CONFLICT (blocker_id, blocked_id) DO NOTHING', [user.id, partner.userId, now()]);
          } else {
            room.blocks.delete(key);
            await db.run('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [user.id, partner.userId]);
          }
          this.sendTo(room, user.id, { t: 'room', room: this.roomView(room, user.id) });
          this.sendTo(room, user.id, { t: 'history', messages: await this.history(room, user.id) });
          this.save(room);
          return;
        }
        case 'report': {
          const partner = room.members.find((m) => m.userId !== user.id);
          const m = msg.messageId ? await db.get('SELECT user_id, body FROM chat_messages WHERE id = ? AND room_id = ?', [msg.messageId, room.id]) : null;
          await db.run('INSERT INTO reports (id, room_id, reporter_id, reported_user_id, message_id, message_body, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [newId('rp_'), room.id, user.id, m?.user_id || partner?.userId || null, msg.messageId || null, m?.body || null, msg.reason, now()]);
          console.warn(`[report] room ${room.id} by ${user.id}: ${msg.reason}`);
          return this.send(ws, { t: 'toast', kind: 'success', text: 'Thanks — your report was saved. You can also block chat from this player.' });
        }
        case 'custom': {
          if (room.custom.length >= 60) throw new GameError('This room has plenty of custom cards already!');
          const card = { id: newId('cq_'), kind: msg.kind, text: msg.text, author: user.username, authorId: user.id };
          room.custom.push(card);
          if (!user.isGuest) {
            await db.run('INSERT INTO custom_questions (id, user_id, game_id, kind, text, created_at) VALUES (?, ?, ?, ?, ?, ?)',
              [card.id, user.id, 'truth-or-dare', msg.kind, msg.text, now()]);
          }
          const unlocked = await bumpStat(user.id, 'customCards');
          if (unlocked?.length) this.sendTo(room, user.id, { t: 'reward', reward: { xp: 0, coins: 0, breakdown: [], achievements: unlocked } });
          break;
        }
        default: return;
      }
      this.broadcastRoom(room);
      this.save(room);
    } catch (e) {
      if (e instanceof GameError) return this.send(ws, { t: 'error', code: e.code, message: e.message, aid: msg.aid });
      console.error('[ws] handler error', e);
      this.send(ws, { t: 'error', code: 'server_error', message: 'Something went wrong. Please try again.', aid: msg.aid });
    }
  }

  // ---------------- housekeeping ----------------
  async sweep() {
    const t = now();
    for (const room of [...this.rooms.values()]) {
      const anyoneOnline = room.members.some((m) => this.isOnline(room, m.userId));
      if (anyoneOnline) {
        room.lastActiveAt = t;
        await db.run('UPDATE rooms SET last_active_at = ? WHERE id = ?', [t, room.id]);
      }
      if (room.expiresAt < t) await this.close(room, 'expired', 'This room has expired. Create a new one to keep playing!');
      else if (!anyoneOnline && t - room.lastActiveAt > config.roomIdleCloseMinutes * 60_000) await this.close(room, 'closed', 'Closed after being inactive.');
      else if (!anyoneOnline && t - room.lastActiveAt > 15 * 60_000) {
        // Nobody here for a while: persist and unload from memory (it reloads on demand).
        clearTimeout(room.timer); await this.save(room, true); this.rooms.delete(room.id);
      }
    }
    await db.run("UPDATE rooms SET status = 'expired', closed_at = ? WHERE status = 'open' AND expires_at < ?", [t, t]);
    await db.run("UPDATE rooms SET status = 'closed', closed_at = ? WHERE status = 'open' AND last_active_at < ?", [t, t - config.roomIdleCloseMinutes * 60_000]);
    await db.run('DELETE FROM sessions WHERE expires_at < ?', [t]);
    // Forget guest identities a week after their last session ended (their matches stay, anonymised).
    await db.run(`DELETE FROM users WHERE is_guest = 1 AND created_at < ?
      AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = users.id)
      AND NOT EXISTS (SELECT 1 FROM rooms r JOIN room_members m ON m.room_id = r.id WHERE m.user_id = users.id AND r.status = 'open')`, [t - 7 * 86400_000]);
  }

  async shutdown() {
    for (const room of this.rooms.values()) { clearTimeout(room.timer); clearTimeout(room.saveTimer); await this.save(room, true); }
    this.rooms.clear();
  }
}

export const hub = new Hub();
