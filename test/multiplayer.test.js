// End-to-end acceptance test over real HTTP + WebSocket connections:
// register → create room → guest joins via invite → chat → Tic Tac Toe →
// result → rematch → reconnect → unauthorized access is blocked.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'la-test-'));
if (!process.env.DATABASE_URL) process.env.SQLITE_PATH = path.join(dir, 'test.db');
const { createServer } = await import('../server/index.js');
const dbmod = await import('../server/db/index.js');
const { hub } = await import('../server/rooms.js');
const db = new Proxy({}, { get: (_, k) => dbmod.db[k].bind(dbmod.db) });

let server, wss, base, wsBase;
before(async () => {
  ({ server, wss } = await createServer());
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
  wsBase = base.replace('http', 'ws');
});
after(async () => { for (const ws of wss.clients) ws.terminate(); server.closeAllConnections?.(); await new Promise((r) => server.close(r)); await hub.shutdown(); await db.close(); });

class Client {
  constructor(name) { this.name = name; this.cookie = ''; this.ip = `10.0.0.${Math.floor(Math.random() * 200) + 1}`; }
  async req(method, url, body) {
    const res = await fetch(base + url, {
      method, headers: { 'content-type': 'application/json', cookie: this.cookie, 'x-forwarded-for': this.ip },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie?.() || [];
    for (const c of set) { const kv = c.split(';')[0]; if (kv.startsWith('la_sid=')) this.cookie = kv.endsWith('=') ? '' : kv; }
    const data = await res.json();
    return { status: res.status, data };
  }
  connect(roomId) {
    this.msgs = [];
    this.waiters = [];
    this.ws = new WebSocket(`${wsBase}/ws?room=${roomId}`, { headers: { cookie: this.cookie, origin: base } });
    this.ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      this.msgs.push(m);
      if (m.t === 'match') this.match = m.match;
      if (m.t === 'snapshot') { this.match = m.match; this.room = m.room; }
      if (m.t === 'room') this.room = m.room;
      this.waiters = this.waiters.filter((w) => { if (w.pred(m)) { w.resolve(m); return false; } return true; });
    });
    return this.wait((m) => m.t === 'snapshot' || m.t === 'denied');
  }
  wait(pred, ms = 6000) {
    const hit = this.msgs.find(pred);
    if (hit) { this.msgs.splice(this.msgs.indexOf(hit), 1); return Promise.resolve(hit); }
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`${this.name}: timed out waiting`)), ms);
      this.waiters.push({ pred: (m) => { if (pred(m)) { clearTimeout(t); const i = this.msgs.indexOf(m); if (i >= 0) this.msgs.splice(i, 1); return true; } return false; }, resolve });
    });
  }
  send(m) { this.ws.send(JSON.stringify(m)); }
  aid = 0;
  act(action) { const aid = `${this.name}-${++this.aid}`; this.send({ t: 'action', aid, action }); return aid; }
  waitMatch(pred) { const safe = (x) => { try { return pred(x); } catch { return false; } }; return this.wait((m) => m.t === 'match' && m.match && safe(m.match)).then((m) => m.match); }
}

test('acceptance scenario: two devices, invite, chat, tic tac toe, rematch, reconnect, security', async () => {
  const A = new Client('A'), B = new Client('B'), C = new Client('C');

  // 1-2. Player A registers
  let r = await A.req('POST', '/api/auth/signup', { email: 'a@love.test', password: 'supersecret1', username: 'Alex', avatar: { animal: 'bunny', color: 'pink' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.user.username, 'Alex');
  r = await A.req('POST', '/api/auth/signup', { email: 'a@love.test', password: 'supersecret1', username: 'Alex2', avatar: { animal: 'bunny', color: 'pink' } });
  assert.equal(r.status, 409, 'duplicate email rejected');

  // 3-4. Create a private room → code + invitation
  r = await A.req('POST', '/api/rooms', {});
  assert.equal(r.status, 200);
  const { roomId, code, inviteUrl } = r.data;
  assert.match(code, /^LA-[A-Z2-9]{4}$/);
  const token = inviteUrl.split('/join/')[1];
  assert.ok(token.length >= 30);

  // Guests cannot host rooms; unauthenticated users cannot read rooms
  assert.equal((await C.req('GET', `/api/rooms/${roomId}`)).status, 401);

  // 6-8. Player B opens the link on another device, picks nickname + avatar, joins as guest
  r = await B.req('POST', '/api/join/preview', { token });
  assert.equal(r.data.ok, true); assert.equal(r.data.host.username, 'Alex');
  r = await B.req('POST', '/api/join', { token });
  assert.equal(r.status, 400, 'guest must choose a nickname + avatar');
  r = await B.req('POST', '/api/join', { token, nickname: 'Bee', avatar: { animal: 'bear', color: 'mint' } });
  assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.roomId, roomId);
  // Opening the same invite again from the same device is idempotent (duplicate invitation handling)
  r = await B.req('POST', '/api/join', { token, nickname: 'Bee', avatar: { animal: 'bear', color: 'mint' } });
  assert.equal(r.data.rejoined, true);
  // Guest sessions are restricted to their room
  assert.equal((await B.req('GET', '/api/dashboard')).status, 403);
  assert.equal((await B.req('POST', '/api/rooms', {})).status, 403);

  // Third player is refused (room full), by link and by code
  r = await C.req('POST', '/api/join', { token, nickname: 'Eve', avatar: { animal: 'cat', color: 'sky' } });
  assert.equal(r.status, 403); assert.equal(r.data.code, 'room_full');
  r = await C.req('POST', '/api/join', { code, nickname: 'Eve', avatar: { animal: 'cat', color: 'sky' } });
  assert.equal(r.status, 403);

  // 9. Both players appear in the same room (realtime)
  const snapA = await A.connect(roomId);
  const snapB = await B.connect(roomId);
  assert.equal(snapA.t, 'snapshot'); assert.equal(snapB.t, 'snapshot');
  await A.wait((m) => m.t === 'room' && m.room.members.length === 2 && m.room.members.every((x) => x.online));
  assert.deepEqual(B.room.members.map((m) => m.username), ['Alex', 'Bee']);

  // Unauthorized websocket: a non-member with their own session is denied
  r = await C.req('POST', '/api/auth/signup', { email: 'c@love.test', password: 'supersecret1', username: 'Eve', avatar: { animal: 'cat', color: 'sky' } });
  const denied = await C.connect(roomId);
  assert.equal(denied.t, 'denied'); assert.equal(denied.code, 4403);
  assert.equal((await C.req('GET', `/api/rooms/${roomId}`)).status, 403);

  // 10. Chat + emoji reactions
  A.send({ t: 'chat', body: 'Hi love 💗', cid: 'x1' });
  const got = await B.wait((m) => m.t === 'chat' && m.message.body === 'Hi love 💗');
  assert.equal(got.message.username, 'Alex');
  B.send({ t: 'react', messageId: got.message.id, emoji: '🥰' });
  const upd = await A.wait((m) => m.t === 'chat_update' && m.message.id === got.message.id);
  assert.equal(upd.message.reactions['🥰'].length, 1);
  B.send({ t: 'chat', body: 'x'.repeat(301) });
  assert.equal((await B.wait((m) => m.t === 'error')).t, 'error', 'character limit enforced');

  // 11. Both choose Spell Duel and get ready
  A.send({ t: 'select', gameId: 'spell-duel', options: { map: 'garden', length: 'quick' } });
  await B.wait((m) => m.t === 'room' && m.room.lobby.gameId === 'spell-duel');
  B.send({ t: 'ready', ready: true });
  await B.wait((m) => m.t === 'room' && m.room.lobby.gameId === 'spell-duel' && m.room.members.find((x) => x.username === 'Bee').ready);
  A.send({ t: 'start' });
  assert.equal((await A.wait((m) => m.t === 'error')).message, 'Both players need to be ready');
  A.send({ t: 'ready', ready: true });
  await A.wait((m) => m.t === 'room' && m.room.status === 'READY');
  A.send({ t: 'start' });
  await B.waitMatch((m) => m.status === 'STARTING');
  const playing = await B.waitMatch((m) => m.status === 'PLAYING');
  assert.equal(playing.view.phase, 'prep');
  assert.equal(playing.options.map, 'garden');

  // Invalid move: casting before the duel begins
  B.act({ type: 'cast', spell: 'frost' });
  assert.match((await B.wait((m) => m.t === 'error')).message, /ready/i);

  // 12-13. Both pick wizards; the duel begins for both in real time
  A.act({ type: 'ready', build: { hero: 'ember', name: 'Alex' } });
  B.act({ type: 'ready', build: { hero: 'frost' } });
  const duelA = await A.waitMatch((m) => m.view.phase === 'pick');
  assert.equal(duelA.view.players[1].hero, 'frost');
  const aid = A.act({ type: 'cast', spell: 'channel' });
  await A.wait((m) => m.t === 'ack' && m.aid === aid);
  const seen = await B.waitMatch((m) => m.view.rivalPicked);
  assert.equal(seen.view.myPick, null);
  // Duplicate submission is ignored
  A.send({ t: 'action', aid, action: { type: 'cast', spell: 'channel' } });
  assert.equal((await A.wait((m) => m.t === 'ack' && m.aid === aid)).duplicate, true);

  B.act({ type: 'cast', spell: 'frost' });
  const r2 = await A.waitMatch((m) => m.view.round === 2);
  assert.deepEqual(r2.view.last.actions, ['channel', 'frost']);
  assert.equal(r2.view.players[0].hp, 60 - 15);

  // 17. Refresh / reconnect mid-game does not corrupt the match
  B.ws.close();
  await A.wait((m) => m.t === 'toast' && /disconnected/.test(m.text));
  const re = await B.connect(roomId);
  assert.equal(re.match.view.round, 2);
  assert.equal(re.match.view.players[0].hp, 45);
  await A.wait((m) => m.t === 'toast' && /back/.test(m.text));
  await A.waitMatch((m) => !m.paused && m.view.round === 2);

  // 14-15. Result detected; both see the same final scoreboard
  B.act({ type: 'surrender' });
  const endA = await A.waitMatch((m) => m.status === 'COMPLETED');
  const endB = await B.waitMatch((m) => m.status === 'COMPLETED');
  assert.equal(endA.result.winnerId, endB.result.winnerId);
  assert.equal(endA.result.winnerId, A.room.members[0].id);
  const roomA = await A.wait((m) => m.t === 'room' && m.room.scoreboard['spell-duel']);
  const roomB = await B.wait((m) => m.t === 'room' && m.room.scoreboard['spell-duel']);
  assert.deepEqual(roomA.room.scoreboard, roomB.room.scoreboard);
  const rewardA = await A.wait((m) => m.t === 'reward');
  assert.ok(rewardA.reward.xp > 0);
  assert.ok(rewardA.reward.achievements.some((x) => x.id === 'first-match'));
  assert.ok(rewardA.reward.achievements.some((x) => x.id === 'spell-slinger'));
  await B.wait((m) => m.t === 'reward');

  // 16. Rematch starts a fresh duel
  A.send({ t: 'rematch' });
  await B.waitMatch((m) => m.status === 'REMATCH');
  B.send({ t: 'rematch' });
  const re2 = await A.waitMatch((m) => m.status === 'PLAYING' && m.id !== endA.id);
  assert.equal(re2.view.phase, 'prep');

  // Progress persisted server-side
  r = await A.req('GET', '/api/dashboard');
  assert.equal(r.status, 200);
  assert.equal(r.data.progress.matchesPlayed, 1);
  assert.equal(r.data.recentMatches[0].outcome, 'win');
  assert.equal(r.data.activeRooms[0].id, roomId);

  // Expired invitations are rejected
  await db.run('UPDATE room_invitations SET expires_at = ? WHERE room_id = ?', [Date.now() - 1000, roomId]);
  r = await C.req('POST', '/api/join/preview', { token });
  assert.equal(r.data.ok, false); assert.equal(r.data.reason, 'expired');

  // Room-code brute force is rate limited
  const D = new Client('D');
  let limited = false;
  for (let i = 0; i < 14; i++) {
    const res = await D.req('POST', '/api/join/preview', { code: `LA-Z${i % 10}ZZ` });
    if (res.status === 429) { limited = true; break; }
  }
  assert.ok(limited, 'code guessing gets rate limited');

  A.ws.close(); B.ws.close(); C.ws.close();
});

test('room codes stay unique among open rooms (collision protection)', async () => {
  const t = Date.now();
  await db.run("INSERT INTO users (id, created_at, is_guest) VALUES ('u_x', ?, 0)", [t]);
  await db.run("INSERT INTO rooms (id, code, host_id, status, created_at, expires_at, last_active_at) VALUES ('r_x1', 'LA-TEST', 'u_x', 'open', ?, ?, ?)", [t, t + 1e6, t]);
  await assert.rejects(db.run("INSERT INTO rooms (id, code, host_id, status, created_at, expires_at, last_active_at) VALUES ('r_x2', 'LA-TEST', 'u_x', 'open', ?, ?, ?)", [t, t + 1e6, t]));
  // A closed room's code can be reused
  await db.run("UPDATE rooms SET status = 'closed' WHERE id = 'r_x1'");
  await db.run("INSERT INTO rooms (id, code, host_id, status, created_at, expires_at, last_active_at) VALUES ('r_x2', 'LA-TEST', 'u_x', 'open', ?, ?, ?)", [t, t + 1e6, t]);
});
