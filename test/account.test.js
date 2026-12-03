// Account flows over real HTTP: password reset, guest upgrade, shop (no
// pay-to-win, can't overspend), favourites, consent-gated decks, realtime
// pause on disconnect, and account deletion.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'la-acct-'));
if (!process.env.DATABASE_URL) process.env.SQLITE_PATH = path.join(dir, 'test.db');
delete process.env.RESEND_API_KEY;
const { createServer } = await import('../server/index.js');
const dbmod = await import('../server/db/index.js');
const { hub } = await import('../server/rooms.js');

let server, wss, base;
const mails = [];
const origLog = console.log;
before(async () => {
  console.log = (...a) => { if (String(a[0]).startsWith('[mail]')) mails.push(a.join(' ')); else origLog(...a); };
  ({ server, wss } = await createServer());
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  console.log = origLog;
  for (const ws of wss.clients) ws.terminate();
  await new Promise((r) => server.close(r)); await hub.shutdown(); await dbmod.db.close();
});

const uniq = Math.random().toString(36).slice(2, 7);
function client(ip) {
  let cookie = '';
  return {
    get cookie() { return cookie; },
    async req(method, url, body) {
      const res = await fetch(base + url, { method, headers: { 'content-type': 'application/json', cookie, 'x-forwarded-for': ip }, body: body ? JSON.stringify(body) : undefined });
      for (const c of res.headers.getSetCookie?.() || []) { const kv = c.split(';')[0]; if (kv.startsWith('la_sid=')) cookie = kv.endsWith('=') ? '' : kv; }
      return { status: res.status, data: await res.json() };
    },
  };
}
function socket(c, roomId) {
  const ws = new WebSocket(`${base.replace('http', 'ws')}/ws?room=${roomId}`, { headers: { cookie: c.cookie, origin: base } });
  const msgs = [];
  ws.on('message', (d) => msgs.push(JSON.parse(d.toString())));
  const wait = (pred, ms = 6000) => new Promise((res, rej) => {
    const t0 = Date.now();
    const iv = setInterval(() => { const i = msgs.findIndex(pred); if (i >= 0) { clearInterval(iv); res(msgs.splice(i, 1)[0]); } else if (Date.now() - t0 > ms) { clearInterval(iv); rej(new Error('timeout')); } }, 15);
  });
  return { ws, msgs, wait, send: (m) => ws.send(JSON.stringify(m)) };
}

test('password reset: generic response, single-use expiring token, old sessions revoked', async () => {
  const a = client('10.1.0.1');
  const email = `reset-${uniq}@love.test`;
  await a.req('POST', '/api/auth/signup', { email, password: 'firstpass1', username: `Rese${uniq}`, avatar: { animal: 'cat', color: 'sky' } });
  const unknown = await a.req('POST', '/api/auth/forgot', { email: `nobody-${uniq}@love.test` });
  const known = await a.req('POST', '/api/auth/forgot', { email });
  assert.equal(unknown.data.message, known.data.message, 'same answer whether or not the account exists');
  await new Promise((r) => setTimeout(r, 50));
  const link = mails.find((m) => m.includes(email))?.match(/reset-password\?token=([\w%-]+)/);
  assert.ok(link, 'reset link was produced');
  const token = decodeURIComponent(link[1]);
  const b = client('10.1.0.2');
  let r = await b.req('POST', '/api/auth/reset', { token, password: 'secondpass2' });
  assert.equal(r.status, 200); assert.equal(r.data.user.email, email);
  r = await b.req('POST', '/api/auth/reset', { token, password: 'thirdpass33' });
  assert.equal(r.status, 400, 'token is single-use');
  assert.equal((await a.req('GET', '/api/dashboard')).status, 401, 'old session revoked after reset');
  assert.equal((await client('10.1.0.3').req('POST', '/api/auth/login', { email, password: 'firstpass1' })).status, 401);
  assert.equal((await client('10.1.0.3').req('POST', '/api/auth/login', { email, password: 'secondpass2' })).status, 200);
});

test('guest upgrade, shop, favourites, consent-gated spicy deck, realtime pause, delete', async () => {
  const host = client('10.2.0.1'), guest = client('10.2.0.2');
  await host.req('POST', '/api/auth/signup', { email: `host-${uniq}@love.test`, password: 'hostpass11', username: `Host${uniq}`, avatar: { animal: 'bear', color: 'peach' } });
  const room = (await host.req('POST', '/api/rooms', { gameId: 'truth-or-dare' })).data;
  await guest.req('POST', '/api/join', { code: room.code.toLowerCase().replace('-', ''), nickname: 'Pip', avatar: { animal: 'frog', color: 'mint' } });

  // Shop: can't buy without coins, can't equip unowned, cosmetics only
  let r = await host.req('POST', '/api/shop/buy', { itemId: 'acc-crown' });
  assert.equal(r.status, 400, 'crown costs 150, new accounts have 50');
  r = await host.req('POST', '/api/shop/equip', { slot: 'accessory', itemId: 'acc-crown' });
  assert.equal(r.status, 403);
  r = await host.req('POST', '/api/shop/buy', { itemId: 'acc-flower' });
  assert.equal(r.status, 200); assert.equal(r.data.coins, 10);
  assert.equal((await host.req('POST', '/api/shop/buy', { itemId: 'acc-flower' })).status, 409);
  r = await host.req('POST', '/api/shop/equip', { slot: 'accessory', itemId: 'acc-flower' });
  assert.equal(r.data.user.avatar.accessory, 'acc-flower');
  assert.equal((await guest.req('GET', '/api/shop')).status, 403, 'guests have no shop');

  // Favourites
  assert.equal((await host.req('PUT', '/api/favourites/memory-match')).status, 200);
  assert.deepEqual((await host.req('GET', '/api/favourites')).data.favourites, ['memory-match']);

  // Consent: spicy only when BOTH opt in
  const H = socket(host, room.roomId), G = socket(guest, room.roomId);
  await H.wait((m) => m.t === 'snapshot'); await G.wait((m) => m.t === 'snapshot');
  H.send({ t: 'consent', pack: 'spicy', on: true });
  await G.wait((m) => m.t === 'room' && m.room.lobby.consent.spicy.partner === true);
  H.send({ t: 'ready', ready: true }); G.send({ t: 'ready', ready: true });
  await H.wait((m) => m.t === 'room' && m.room.status === 'READY');
  H.send({ t: 'start' });
  let match = (await H.wait((m) => m.t === 'match' && m.match?.status === 'PLAYING', 8000)).match;
  assert.deepEqual(match.view.packs, ['romantic'], 'one-sided consent does not enable spicy');
  H.send({ t: 'lobby' });
  await H.wait((m) => m.t === 'match' && m.match === null);
  G.send({ t: 'consent', pack: 'spicy', on: true });
  await H.wait((m) => m.t === 'room' && m.room.lobby.consent.spicy.partner === true);
  H.send({ t: 'ready', ready: true }); G.send({ t: 'ready', ready: true });
  await H.wait((m) => m.t === 'room' && m.room.status === 'READY');
  H.send({ t: 'start' });
  match = (await H.wait((m) => m.t === 'match' && m.match?.status === 'PLAYING', 8000)).match;
  assert.ok(match.view.packs.includes('spicy'), 'mutual consent enables spicy');

  // Realtime games pause while a player is offline and resume after reconnect
  H.send({ t: 'lobby' }); await H.wait((m) => m.t === 'match' && m.match === null);
  H.send({ t: 'select', gameId: 'reaction-race' });
  await G.wait((m) => m.t === 'room' && m.room.lobby.gameId === 'reaction-race');
  H.send({ t: 'ready', ready: true }); G.send({ t: 'ready', ready: true });
  await H.wait((m) => m.t === 'room' && m.room.status === 'READY');
  H.send({ t: 'start' });
  await H.wait((m) => m.t === 'match' && m.match?.status === 'PLAYING', 8000);
  G.ws.close();
  const paused = await H.wait((m) => m.t === 'match' && m.match?.paused === true);
  assert.equal(paused.match.view.phase, 'paused');
  const G2 = socket(guest, room.roomId);
  await G2.wait((m) => m.t === 'snapshot');
  const resumed = await H.wait((m) => m.t === 'match' && m.match?.paused === false);
  assert.equal(resumed.match.view.phase, 'wait');

  // Guest upgrades to a real account and keeps their identity + room
  r = await guest.req('POST', '/api/auth/upgrade', { email: `pip-${uniq}@love.test`, password: 'pippass123', username: `Pip${uniq}` });
  assert.equal(r.status, 200); assert.equal(r.data.user.isGuest, false); assert.equal(r.data.progress.coins, 50);
  assert.equal((await guest.req('GET', `/api/rooms/${room.roomId}`)).status, 200);
  assert.equal((await guest.req('GET', '/api/dashboard')).status, 200, 'upgraded guest can use the full app');

  // Delete account closes hosted rooms and removes data
  r = await host.req('POST', '/api/account/delete', { password: 'wrong-password' });
  assert.equal(r.status, 400);
  r = await host.req('POST', '/api/account/delete', { password: 'hostpass11' });
  assert.equal(r.status, 200);
  await G2.wait((m) => m.t === 'closed');
  assert.equal((await client('10.2.0.9').req('POST', '/api/auth/login', { email: `host-${uniq}@love.test`, password: 'hostpass11' })).status, 401);
  H.ws.close(); G2.ws.close();
});
