import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { openDb, db } from './db/index.js';
import { seedStatic } from './progress.js';
import { getSession } from './auth.js';
import { hub } from './rooms.js';
import { router } from './api.js';
import { send, readJson, serveStatic, clientIp, originAllowed, SECURITY_HEADERS } from './http.js';
import { serviceWorkerScript } from './sw.js';
import { HttpError } from './util.js';
import { rateLimit } from './ratelimit.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(here, '..', 'public');

export async function createServer() {
  await openDb();
  await seedStatic();

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;
    try {
      if (pathname.startsWith('/api/') || pathname === '/healthz') {
        if (!['GET', 'HEAD'].includes(req.method) && !originAllowed(req)) throw new HttpError(403, 'Cross-site request blocked', 'bad_origin');
        const match = router.match(req.method, pathname);
        if (!match) throw new HttpError(404, 'Not found', 'not_found');
        const cookies = [];
        const ctx = {
          req, res, params: match.params, query: url.searchParams, ip: clientIp(req),
          session: await getSession(req), body: await readJson(req),
          setCookie: (c) => cookies.push(c),
        };
        const out = await match.handler(ctx);
        send(res, 200, out ?? { ok: true }, cookies.length ? { 'Set-Cookie': cookies } : {});
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed');
      if (pathname === '/sw.js') {
        res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' });
        res.end(req.method === 'HEAD' ? undefined : serviceWorkerScript(PUBLIC));
        return;
      }
      if (serveStatic(req, res, PUBLIC, pathname)) return;
      if (path.extname(pathname)) throw new HttpError(404, 'Not found');
      // SPA fallback: client-side router handles the page.
      serveStatic(req, res, PUBLIC, '/index.html');
    } catch (e) {
      if (e instanceof HttpError) {
        const headers = e.retryAfter ? { 'Retry-After': String(e.retryAfter) } : {};
        return send(res, e.status, { error: e.message, code: e.code }, headers);
      }
      console.error('[http] unhandled', req.method, pathname, e);
      if (!res.headersSent) send(res, 500, { error: 'Something went wrong on our side. Please try again.', code: 'server_error' });
    }
  });

  // ---------------- realtime (WebSocket) ----------------
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  server.on('upgrade', async (req, socket, head) => {
    const url = new URL(req.url, 'http://localhost');
    const reject = (code, text) => { socket.write(`HTTP/1.1 ${code} ${text}\r\nConnection: close\r\n\r\n`); socket.destroy(); };
    if (url.pathname !== '/ws') return reject(404, 'Not Found');
    if (!originAllowed(req)) return reject(403, 'Forbidden');
    if (!rateLimit(`ws-connect:${clientIp(req)}`, 60, 60_000).ok) return reject(429, 'Too Many Requests');
    let session, room, failure;
    try {
      session = await getSession(req);
      if (!session) failure = { code: 4401, message: 'Please sign in again.' };
      else room = await hub.getForMember(url.searchParams.get('room') || '', session);
    } catch (e) {
      failure = { code: e.status === 410 ? 4410 : e.status === 404 ? 4404 : 4403, message: e.message || 'Not allowed' };
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      if (failure) {
        ws.send(JSON.stringify({ t: 'denied', code: failure.code, message: failure.message }));
        ws.close(failure.code, 'denied');
        return;
      }
      const user = { id: session.user.id, username: session.user.username, avatar: session.user.avatar, isGuest: session.user.isGuest };
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });
      ws.on('message', (data, isBinary) => { if (!isBinary) hub.onMessage(room, user, ws, data.toString()).catch((e) => console.error('[ws]', e)); });
      ws.on('close', () => hub.detach(room, user.id, ws));
      ws.on('error', () => {});
      hub.attach(room, user, ws).catch((e) => console.error('[ws] attach', e));
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      try { ws.ping(); } catch {}
    }
  }, 25_000);

  const sweeper = setInterval(() => hub.sweep().catch((e) => console.error('[sweep]', e)), 60_000);

  server.on('close', () => { clearInterval(heartbeat); clearInterval(sweeper); });
  server.keepAliveTimeout = 65_000; // longer than Render's proxy idle timeout
  server.headersTimeout = 66_000;
  return { server, wss };
}

// Start when run directly (not when imported by tests).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { server, wss } = await createServer();
  server.listen(config.port, () => {
    console.log(`💗 LOVE ARCADE listening on :${config.port} (db: ${db.kind}${config.isProd ? ', production' : ''})`);
  });
  const shutdown = async (sig) => {
    console.log(`[server] ${sig} received — saving rooms and shutting down`);
    for (const ws of wss.clients) { try { ws.close(1012, 'Server restarting'); } catch {} }
    await hub.shutdown();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export { SECURITY_HEADERS };
