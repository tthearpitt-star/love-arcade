import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { db, json, isUniqueViolation } from './db/index.js';
import { config } from './config.js';
import { newId, randomToken, sha256, now, HttpError } from './util.js';

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const SESSION_COOKIE = 'la_sid';

// ---------- passwords (scrypt, async so the game loop never blocks) ----------
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(pw, stored) {
  if (!stored) return false;
  const [algo, N, r, p, saltB64, keyB64] = stored.split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64');
  const key = await scrypt(pw, Buffer.from(saltB64, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: SCRYPT.maxmem });
  return crypto.timingSafeEqual(key, expected);
}

// A dummy hash lets failed logins for unknown emails take the same time.
let dummyHash;
export async function burnPasswordCheck(pw) {
  dummyHash ||= await hashPassword('not-a-real-password');
  await verifyPassword(pw, dummyHash);
}

// ---------- sessions ----------
const cache = new Map(); // tokenHash -> { value, at }
const CACHE_MS = 30_000;

export async function createSession(userId, { roomId = null, ttlMs, userAgent = '' } = {}) {
  const token = randomToken(32);
  const t = now();
  await db.run(
    'INSERT INTO sessions (id, user_id, room_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)',
    [sha256(token), userId, roomId, t, t + (ttlMs || config.sessionDays * 86400_000), String(userAgent).slice(0, 200)],
  );
  return token;
}

export async function destroySession(token) {
  if (!token) return;
  const id = sha256(token);
  cache.delete(id);
  await db.run('DELETE FROM sessions WHERE id = ?', [id]);
}

export async function destroyUserSessions(userId, exceptToken) {
  const keep = exceptToken ? sha256(exceptToken) : '';
  for (const [k, v] of cache) if (v.value?.user.id === userId && k !== keep) cache.delete(k);
  await db.run('DELETE FROM sessions WHERE user_id = ? AND id <> ?', [userId, keep]);
}

export function invalidateUserCache(userId) {
  for (const [k, v] of cache) if (v.value?.user.id === userId) cache.delete(k);
}

export function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function sessionCookie(token, maxAgeSec) {
  const parts = [`${SESSION_COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSec}`];
  if (config.isProd) parts.push('Secure');
  return parts.join('; ');
}

export const clearCookie = () => `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${config.isProd ? '; Secure' : ''}`;

// Resolve the session (user + profile) for a request or websocket upgrade.
export async function getSession(req) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!token || token.length > 100) return null;
  const id = sha256(token);
  const hit = cache.get(id);
  if (hit && now() - hit.at < CACHE_MS) {
    if (hit.value && hit.value.expiresAt < now()) { cache.delete(id); return null; }
    return hit.value ? { ...hit.value, token } : null;
  }
  const row = await db.get(
    `SELECT s.user_id, s.room_id, s.expires_at, u.email, u.is_guest, p.username, p.avatar, p.theme, p.bio
       FROM sessions s JOIN users u ON u.id = s.user_id JOIN profiles p ON p.user_id = u.id
      WHERE s.id = ?`, [id]);
  let value = null;
  if (row && row.expires_at > now()) {
    value = {
      user: {
        id: row.user_id, email: row.email, isGuest: !!row.is_guest,
        username: row.username, avatar: json.parse(row.avatar, {}), theme: row.theme, bio: row.bio,
      },
      guestRoomId: row.is_guest ? row.room_id : null,
      expiresAt: row.expires_at,
    };
  }
  cache.set(id, { value, at: now() });
  return value ? { ...value, token } : null;
}

setInterval(() => {
  const t = now();
  for (const [k, v] of cache) if (t - v.at > CACHE_MS) cache.delete(k);
}, 60_000).unref();

// ---------- users ----------
export async function createUser({ email = null, passwordHash = null, isGuest = false, username, avatar }) {
  const id = newId('u_');
  const t = now();
  await db.run('INSERT INTO users (id, email, password_hash, is_guest, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, email, passwordHash, isGuest ? 1 : 0, t, t]);
  try {
    await db.run(
      'INSERT INTO profiles (user_id, username, username_lower, avatar, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, username, isGuest ? null : username.toLowerCase(), json.str({ ...avatar, accessory: null, frame: null }), t, t],
    );
  } catch (e) {
    await db.run('DELETE FROM users WHERE id = ?', [id]);
    if (isUniqueViolation(e)) throw new HttpError(409, 'That username is taken — try another one 💭', 'username_taken');
    throw e;
  }
  await db.run('INSERT INTO player_progress (user_id, coins, updated_at) VALUES (?, ?, ?)', [id, isGuest ? 0 : 50, t]);
  return id;
}

export async function signup({ email, password, username, avatar }) {
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) throw new HttpError(409, 'An account with that email already exists', 'email_taken');
  const taken = await db.get('SELECT user_id FROM profiles WHERE username_lower = ?', [username.toLowerCase()]);
  if (taken) throw new HttpError(409, 'That username is taken — try another one 💭', 'username_taken');
  try {
    return await createUser({ email, passwordHash: await hashPassword(password), username, avatar });
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, 'An account with that email already exists', 'email_taken');
    throw e;
  }
}

export async function login({ email, password }) {
  const row = await db.get('SELECT id, password_hash FROM users WHERE email = ? AND is_guest = 0', [email]);
  if (!row) { await burnPasswordCheck(password); throw new HttpError(401, 'Wrong email or password', 'bad_credentials'); }
  if (!(await verifyPassword(password, row.password_hash))) throw new HttpError(401, 'Wrong email or password', 'bad_credentials');
  await db.run('UPDATE users SET last_seen_at = ? WHERE id = ?', [now(), row.id]);
  return row.id;
}

// Turn a guest into a registered player, keeping their XP, coins and history.
export async function upgradeGuest(userId, { email, password, username }) {
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) throw new HttpError(409, 'An account with that email already exists', 'email_taken');
  const taken = await db.get('SELECT user_id FROM profiles WHERE username_lower = ? AND user_id <> ?', [username.toLowerCase(), userId]);
  if (taken) throw new HttpError(409, 'That username is taken — try another one 💭', 'username_taken');
  const hash = await hashPassword(password);
  try {
    await db.run('UPDATE profiles SET username = ?, username_lower = ?, updated_at = ? WHERE user_id = ?', [username, username.toLowerCase(), now(), userId]);
    await db.run('UPDATE users SET email = ?, password_hash = ?, is_guest = 0 WHERE id = ?', [email, hash, userId]);
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, 'Email or username already in use', 'taken');
    throw e;
  }
  await db.run('UPDATE player_progress SET coins = coins + 50 WHERE user_id = ?', [userId]);
  invalidateUserCache(userId);
}

export async function createPasswordReset(userId) {
  const token = randomToken(32);
  const t = now();
  await db.run('UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL', [t, userId]);
  await db.run('INSERT INTO password_resets (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)', [sha256(token), userId, t, t + 3600_000]);
  return token;
}

export async function consumePasswordReset(token, password) {
  const row = await db.get('SELECT id, user_id, expires_at, used_at FROM password_resets WHERE id = ?', [sha256(token)]);
  if (!row || row.used_at || row.expires_at < now()) throw new HttpError(400, 'This reset link is invalid or has expired. Request a new one.', 'reset_invalid');
  await db.run('UPDATE password_resets SET used_at = ? WHERE id = ?', [now(), row.id]);
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [await hashPassword(password), row.user_id]);
  await destroyUserSessions(row.user_id);
  return row.user_id;
}
