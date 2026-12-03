import { Router, baseUrl, clientIp } from './http.js';
import { db, json } from './db/index.js';
import { config } from './config.js';
import * as auth from './auth.js';
import { schemas, parse } from './validation.js';
import { rateLimit } from './ratelimit.js';
import { hub, normalizeCode } from './rooms.js';
import { getProgress, publicProgress } from './progress.js';
import { sendMail, resetEmail } from './mail.js';
import { HttpError, now } from './util.js';
import { GAME_MAP } from '../public/js/shared/catalog.js';
import { SHOP_MAP, SHOP_ITEMS, ACHIEVEMENTS } from '../public/js/shared/cosmetics.js';

export const router = new Router();
const r = (m, p, h) => router.add(m, p, h);

function limit(key, max, windowMs, message = 'Too many attempts. Please wait a moment and try again.') {
  const res = rateLimit(key, max, windowMs);
  if (!res.ok) throw Object.assign(new HttpError(429, `${message} (${res.retryAfter}s)`, 'rate_limited'), { retryAfter: res.retryAfter });
}

function need(ctx) {
  if (!ctx.session) throw new HttpError(401, 'Please sign in first', 'unauthenticated');
  return ctx.session;
}
function needRegistered(ctx) {
  const s = need(ctx);
  if (s.user.isGuest) throw new HttpError(403, 'Create a free account to use this feature 💗', 'guest_forbidden');
  return s;
}

async function startSession(ctx, userId, opts = {}) {
  const ttlMs = opts.ttlMs || config.sessionDays * 86400_000;
  const token = await auth.createSession(userId, { ...opts, ttlMs, userAgent: ctx.req.headers['user-agent'] });
  ctx.setCookie(auth.sessionCookie(token, Math.floor(ttlMs / 1000)));
  return token;
}

async function mePayload(userId) {
  const row = await db.get(
    'SELECT u.id, u.email, u.is_guest, p.username, p.avatar, p.theme, p.bio FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = ?', [userId]);
  if (!row) return null;
  const unread = await db.get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL', [userId]);
  return {
    user: { id: row.id, email: row.email, isGuest: !!row.is_guest, username: row.username, avatar: json.parse(row.avatar, {}), theme: row.theme, bio: row.bio },
    progress: publicProgress(await getProgress(userId)),
    unread: unread?.n || 0,
  };
}

async function refreshLiveMember(userId) {
  const p = await db.get('SELECT username, avatar FROM profiles WHERE user_id = ?', [userId]);
  if (!p) return;
  for (const room of hub.rooms.values()) {
    const m = room.members.find((x) => x.userId === userId);
    if (m) { m.username = p.username; m.avatar = json.parse(p.avatar, {}); hub.broadcastRoom(room); hub.save(room); }
  }
}

// ---------------- auth ----------------
r('GET', '/api/me', async (ctx) => {
  if (!ctx.session) return { user: null };
  const me = await mePayload(ctx.session.user.id);
  return { ...me, guestRoomId: ctx.session.guestRoomId };
});

r('POST', '/api/auth/signup', async (ctx) => {
  limit(`signup:${ctx.ip}`, 8, 3600_000);
  const data = parse(schemas.signup, ctx.body);
  if (ctx.session?.user.isGuest) throw new HttpError(400, 'You\'re playing as a guest — use "Save my progress" in the room instead.', 'use_upgrade');
  const userId = await auth.signup(data);
  await startSession(ctx, userId);
  return mePayload(userId);
});

r('POST', '/api/auth/login', async (ctx) => {
  const data = parse(schemas.login, ctx.body);
  limit(`login:${ctx.ip}`, 30, 900_000);
  limit(`login:${ctx.ip}:${data.email}`, 8, 900_000, 'Too many login attempts for this account.');
  const userId = await auth.login(data);
  if (ctx.session) await auth.destroySession(ctx.session.token);
  await startSession(ctx, userId);
  return mePayload(userId);
});

r('POST', '/api/auth/logout', async (ctx) => {
  if (ctx.session) await auth.destroySession(ctx.session.token);
  ctx.setCookie(auth.clearCookie());
  return { ok: true };
});

r('POST', '/api/auth/forgot', async (ctx) => {
  const { email } = parse(schemas.forgot, ctx.body);
  limit(`forgot:${ctx.ip}`, 6, 3600_000);
  const user = await db.get('SELECT u.id, p.username FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.email = ? AND u.is_guest = 0', [email]);
  if (user && rateLimit(`forgot-email:${email}`, 3, 3600_000).ok) {
    const token = await auth.createPasswordReset(user.id);
    const link = `${baseUrl(ctx.req)}/reset-password?token=${encodeURIComponent(token)}`;
    sendMail({ to: email, ...resetEmail(link, user.username) }).catch(() => {});
  }
  return { ok: true, message: 'If an account exists for that email, a reset link is on its way 💌' };
});

r('POST', '/api/auth/reset', async (ctx) => {
  limit(`reset:${ctx.ip}`, 10, 3600_000);
  const data = parse(schemas.reset, ctx.body);
  const userId = await auth.consumePasswordReset(data.token, data.password);
  await startSession(ctx, userId);
  return mePayload(userId);
});

r('POST', '/api/auth/upgrade', async (ctx) => {
  const s = need(ctx);
  if (!s.user.isGuest) throw new HttpError(400, 'You already have an account', 'not_guest');
  limit(`signup:${ctx.ip}`, 8, 3600_000);
  const data = parse(schemas.upgrade, ctx.body);
  await auth.upgradeGuest(s.user.id, data);
  await auth.destroyUserSessions(s.user.id);
  await startSession(ctx, s.user.id);
  await refreshLiveMember(s.user.id);
  for (const room of hub.rooms.values()) {
    const m = room.members.find((x) => x.userId === s.user.id);
    if (m) { m.isGuest = false; hub.broadcastRoom(room); }
  }
  return mePayload(s.user.id);
});

r('POST', '/api/account/password', async (ctx) => {
  const s = needRegistered(ctx);
  limit(`pw:${s.user.id}`, 6, 900_000);
  const data = parse(schemas.changePassword, ctx.body);
  const row = await db.get('SELECT password_hash FROM users WHERE id = ?', [s.user.id]);
  if (!(await auth.verifyPassword(data.current, row.password_hash))) throw new HttpError(400, 'Your current password is incorrect', 'bad_password');
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [await auth.hashPassword(data.next), s.user.id]);
  await auth.destroyUserSessions(s.user.id, s.token);
  return { ok: true };
});

r('POST', '/api/account/delete', async (ctx) => {
  const s = needRegistered(ctx);
  limit(`pw:${s.user.id}`, 6, 900_000);
  const row = await db.get('SELECT password_hash FROM users WHERE id = ?', [s.user.id]);
  if (!(await auth.verifyPassword(String(ctx.body.password || ''), row.password_hash))) throw new HttpError(400, 'Password is incorrect', 'bad_password');
  for (const room of [...hub.rooms.values()]) {
    if (room.hostId === s.user.id) await hub.close(room, 'closed', 'The host deleted their account.');
    else if (room.members.some((m) => m.userId === s.user.id)) await hub.removeMember(room, s.user.id);
  }
  await db.run('DELETE FROM users WHERE id = ?', [s.user.id]);
  auth.invalidateUserCache(s.user.id);
  ctx.setCookie(auth.clearCookie());
  return { ok: true };
});

// ---------------- profile, progress, shop ----------------
r('PATCH', '/api/profile', async (ctx) => {
  const s = needRegistered(ctx);
  const data = parse(schemas.profile, ctx.body);
  const cur = await db.get('SELECT avatar FROM profiles WHERE user_id = ?', [s.user.id]);
  const avatar = { ...json.parse(cur.avatar, {}), ...(data.avatar || {}) };
  if (data.username) {
    const taken = await db.get('SELECT user_id FROM profiles WHERE username_lower = ? AND user_id <> ?', [data.username.toLowerCase(), s.user.id]);
    if (taken) throw new HttpError(409, 'That username is taken — try another one 💭', 'username_taken');
    await db.run('UPDATE profiles SET username = ?, username_lower = ? WHERE user_id = ?', [data.username, data.username.toLowerCase(), s.user.id]);
  }
  await db.run('UPDATE profiles SET avatar = ?, bio = COALESCE(?, bio), updated_at = ? WHERE user_id = ?', [json.str(avatar), data.bio ?? null, now(), s.user.id]);
  auth.invalidateUserCache(s.user.id);
  await refreshLiveMember(s.user.id);
  return mePayload(s.user.id);
});

async function matchHistory(userId, lim = 20) {
  const rows = await db.all(
    `SELECT m.id, m.game_id, m.player1_id, m.player2_id, m.winner_id, m.is_draw, m.score1, m.score2, m.ended_at,
            p1.username AS p1name, p1.avatar AS p1avatar, p2.username AS p2name, p2.avatar AS p2avatar
       FROM matches m
       LEFT JOIN profiles p1 ON p1.user_id = m.player1_id
       LEFT JOIN profiles p2 ON p2.user_id = m.player2_id
      WHERE (m.player1_id = ? OR m.player2_id = ?) AND m.status = 'completed'
      ORDER BY m.ended_at DESC LIMIT ?`, [userId, userId, lim]);
  return rows.map((m) => {
    const mine = m.player1_id === userId ? 1 : 2;
    const coop = GAME_MAP[m.game_id]?.id && ['would-you-rather', 'truth-or-dare'].includes(m.game_id);
    return {
      id: m.id, gameId: m.game_id, endedAt: m.ended_at,
      partner: { username: (mine === 1 ? m.p2name : m.p1name) || 'Guest', avatar: json.parse(mine === 1 ? m.p2avatar : m.p1avatar, null) },
      myScore: mine === 1 ? m.score1 : m.score2, partnerScore: mine === 1 ? m.score2 : m.score1,
      outcome: coop ? 'coop' : m.is_draw || !m.winner_id ? 'draw' : m.winner_id === userId ? 'win' : 'loss',
    };
  });
}

r('GET', '/api/dashboard', async (ctx) => {
  const s = needRegistered(ctx);
  const [me, favs, matches, rooms] = await Promise.all([
    mePayload(s.user.id),
    db.all('SELECT game_id FROM favourites WHERE user_id = ? ORDER BY created_at DESC', [s.user.id]),
    matchHistory(s.user.id, 8),
    db.all(
      `SELECT r.id, r.code, r.last_active_at, r.state FROM rooms r JOIN room_members rm ON rm.room_id = r.id
        WHERE rm.user_id = ? AND rm.left_at IS NULL AND r.status = 'open' AND r.expires_at > ? ORDER BY r.last_active_at DESC LIMIT 3`,
      [s.user.id, now()]),
  ]);
  const activeRooms = rooms.map((row) => {
    const live = hub.rooms.get(row.id);
    const st = live ? hub.snapshot(live) : json.parse(row.state, {});
    const partner = (st.members || []).find((m) => m.userId !== s.user.id);
    return {
      id: row.id, code: row.code, lastActiveAt: live?.lastActiveAt || row.last_active_at,
      gameId: st.match?.gameId || st.lobby?.gameId || null, phase: st.phase || 'lobby',
      partner: partner ? { username: partner.username, avatar: partner.avatar, online: live ? hub.isOnline(live, partner.userId) : false } : null,
    };
  });
  const recentlyPlayed = [...new Set(matches.map((m) => m.gameId))].slice(0, 6);
  return { ...me, favourites: favs.map((f) => f.game_id), recentMatches: matches, recentlyPlayed, activeRooms };
});

r('GET', '/api/profile', async (ctx) => {
  const s = needRegistered(ctx);
  const [me, ach, favs, matches] = await Promise.all([
    mePayload(s.user.id),
    db.all('SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ?', [s.user.id]),
    db.all('SELECT game_id FROM favourites WHERE user_id = ?', [s.user.id]),
    matchHistory(s.user.id, 25),
  ]);
  return { ...me, achievements: ach, favourites: favs.map((f) => f.game_id), matches };
});

r('GET', '/api/achievements', async (ctx) => {
  const s = need(ctx);
  const rows = await db.all('SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ?', [s.user.id]);
  const got = Object.fromEntries(rows.map((r2) => [r2.achievement_id, r2.unlocked_at]));
  return { achievements: ACHIEVEMENTS.map((a) => ({ ...a, unlockedAt: got[a.id] || null })) };
});

r('GET', '/api/favourites', async (ctx) => {
  if (!ctx.session || ctx.session.user.isGuest) return { favourites: [] };
  const rows = await db.all('SELECT game_id FROM favourites WHERE user_id = ? ORDER BY created_at DESC', [ctx.session.user.id]);
  return { favourites: rows.map((x) => x.game_id) };
});

r('PUT', '/api/favourites/:gameId', async (ctx) => {
  const s = needRegistered(ctx);
  if (!GAME_MAP[ctx.params.gameId]) throw new HttpError(404, 'Unknown game', 'not_found');
  await db.run('INSERT INTO favourites (user_id, game_id, created_at) VALUES (?, ?, ?) ON CONFLICT (user_id, game_id) DO NOTHING', [s.user.id, ctx.params.gameId, now()]);
  return { ok: true, favourite: true };
});

r('DELETE', '/api/favourites/:gameId', async (ctx) => {
  const s = needRegistered(ctx);
  await db.run('DELETE FROM favourites WHERE user_id = ? AND game_id = ?', [s.user.id, ctx.params.gameId]);
  return { ok: true, favourite: false };
});

r('GET', '/api/notifications', async (ctx) => {
  const s = need(ctx);
  const items = await db.all('SELECT id, kind, title, body, icon, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 25', [s.user.id]);
  return { notifications: items };
});

r('POST', '/api/notifications/read', async (ctx) => {
  const s = need(ctx);
  await db.run('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', [now(), s.user.id]);
  return { ok: true };
});

r('GET', '/api/shop', async (ctx) => {
  const s = needRegistered(ctx);
  const p = await getProgress(s.user.id);
  const prof = await db.get('SELECT avatar, theme FROM profiles WHERE user_id = ?', [s.user.id]);
  const avatar = json.parse(prof.avatar, {});
  return { items: SHOP_ITEMS, owned: p.inventory, coins: p.coins, equipped: { accessory: avatar.accessory || null, frame: avatar.frame || null, theme: prof.theme } };
});

r('POST', '/api/shop/buy', async (ctx) => {
  const s = needRegistered(ctx);
  const { itemId } = parse(schemas.shopBuy, ctx.body);
  const item = SHOP_MAP[itemId];
  if (!item) throw new HttpError(404, 'Item not found', 'not_found');
  const p = await getProgress(s.user.id);
  if (p.inventory.includes(itemId)) throw new HttpError(409, 'You already own this', 'owned');
  if (p.coins < item.price) throw new HttpError(400, `You need ${item.price - p.coins} more coins 🪙`, 'not_enough_coins');
  const inv = [...p.inventory, itemId];
  const res = await db.run('UPDATE player_progress SET coins = coins - ?, inventory = ?, updated_at = ? WHERE user_id = ? AND coins >= ? AND inventory = ?',
    [item.price, json.str(inv), now(), s.user.id, item.price, json.str(p.inventory)]);
  if (!res.changes) throw new HttpError(409, 'Purchase conflict — please try again', 'conflict');
  return { ok: true, coins: p.coins - item.price, owned: inv };
});

r('POST', '/api/shop/equip', async (ctx) => {
  const s = needRegistered(ctx);
  const { slot, itemId } = parse(schemas.shopEquip, ctx.body);
  if (itemId) {
    const item = SHOP_MAP[itemId];
    const p = await getProgress(s.user.id);
    if (!item || item.slot !== slot) throw new HttpError(400, 'That item doesn\'t go there', 'bad_slot');
    if (!p.inventory.includes(itemId)) throw new HttpError(403, 'Buy this item first', 'not_owned');
  }
  if (slot === 'theme') await db.run('UPDATE profiles SET theme = ?, updated_at = ? WHERE user_id = ?', [itemId || 'classic', now(), s.user.id]);
  else {
    const prof = await db.get('SELECT avatar FROM profiles WHERE user_id = ?', [s.user.id]);
    const avatar = { ...json.parse(prof.avatar, {}), [slot]: itemId };
    await db.run('UPDATE profiles SET avatar = ?, updated_at = ? WHERE user_id = ?', [json.str(avatar), now(), s.user.id]);
  }
  auth.invalidateUserCache(s.user.id);
  await refreshLiveMember(s.user.id);
  return mePayload(s.user.id);
});

// ---------------- rooms ----------------
r('POST', '/api/rooms', async (ctx) => {
  const s = needRegistered(ctx);
  limit(`room-create:${s.user.id}`, 20, 3600_000, 'You\'ve created a lot of rooms recently.');
  const { gameId } = parse(schemas.createRoom, ctx.body);
  return hub.create(s.user, { gameId }, baseUrl(ctx.req));
});

r('GET', '/api/rooms/:id', async (ctx) => {
  const s = need(ctx);
  const room = await hub.getForMember(ctx.params.id, s);
  return { room: hub.roomView(room, s.user.id) };
});

r('GET', '/api/rooms/:id/invite', async (ctx) => {
  const s = need(ctx);
  const room = await hub.getForMember(ctx.params.id, s);
  return hub.inviteFor(room, s.user, baseUrl(ctx.req));
});

r('POST', '/api/rooms/:id/invite', async (ctx) => {
  const s = need(ctx);
  const room = await hub.getForMember(ctx.params.id, s);
  if (room.hostId !== s.user.id) throw new HttpError(403, 'Only the host can do that', 'forbidden');
  limit(`invite:${s.user.id}`, 10, 600_000);
  const token = await hub.newInvite(room, s.user.id);
  return { code: room.code, inviteUrl: `${baseUrl(ctx.req)}/join/${token}` };
});

r('POST', '/api/rooms/:id/leave', async (ctx) => {
  const s = need(ctx);
  const room = await hub.getForMember(ctx.params.id, s);
  await hub.removeMember(room, s.user.id);
  return { ok: true };
});

// ---------------- joining ----------------
r('POST', '/api/join/preview', async (ctx) => {
  const data = parse(schemas.joinPreview, ctx.body);
  if (data.code) limit(`code:${ctx.ip}`, 12, 600_000, 'Too many room-code attempts. Please wait');
  else limit(`token:${ctx.ip}`, 40, 600_000);
  return hub.preview(data, ctx.session);
});

r('POST', '/api/join', async (ctx) => {
  const data = parse(schemas.join, ctx.body);
  if (data.code) limit(`code:${ctx.ip}`, 12, 600_000, 'Too many room-code attempts. Please wait');
  const target = await hub.resolveTarget(data);
  if (target.error) throw new HttpError(target.error === 'invalid' ? 404 : 410,
    target.error === 'expired' ? 'This invitation has expired.' : target.error === 'revoked' ? 'This invitation was replaced by a newer link.' : 'Room not found. Check the link or code.', target.error);
  const room = await hub.load(target.roomId);
  if (!room || room.closed) throw new HttpError(410, 'This room has closed.', 'room_closed');
  const s = ctx.session;
  // Already a member (refresh, second tab, re-opened link): just rejoin.
  if (s && room.members.some((m) => m.userId === s.user.id)) return { roomId: room.id, rejoined: true };
  if (room.members.length >= 2) throw new HttpError(403, 'This room already has two players. Only invited partners can join.', 'room_full');
  if (s && !s.user.isGuest) {
    await hub.addMember(room, s.user);
    return { roomId: room.id };
  }
  // New guest identity scoped to this one room.
  if (!data.nickname || !data.avatar) throw new HttpError(400, 'Choose a nickname and avatar first', 'need_profile');
  limit(`guest:${ctx.ip}`, 15, 3600_000);
  const userId = await auth.createUser({ isGuest: true, username: data.nickname, avatar: data.avatar });
  const guest = { id: userId, username: data.nickname, avatar: { ...data.avatar, accessory: null, frame: null }, isGuest: true };
  try {
    await hub.addMember(room, guest);
  } catch (e) {
    await db.run('DELETE FROM users WHERE id = ?', [userId]);
    throw e;
  }
  if (s) await auth.destroySession(s.token);
  await startSession(ctx, userId, { roomId: room.id, ttlMs: Math.max(room.expiresAt - now(), 3600_000) + 6 * 3600_000 });
  return { roomId: room.id, guest: true };
});

r('GET', '/healthz', async () => ({ ok: true, db: db.kind, rooms: hub.rooms.size, time: now() }));

export { normalizeCode };
