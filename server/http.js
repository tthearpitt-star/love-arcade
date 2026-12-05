import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { config } from './config.js';
import { HttpError } from './util.js';

// Render sits behind Cloudflare, which sets True-Client-IP / CF-Connecting-IP.
// Render *appends* to X-Forwarded-For rather than replacing it, so the first
// XFF entry is client-controlled — we use the last (proxy-appended) entry instead.
export function clientIp(req) {
  const h = req.headers;
  const direct = h['true-client-ip'] || h['cf-connecting-ip'];
  if (typeof direct === 'string' && direct) return direct.trim();
  const fwd = h['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) { const parts = fwd.split(',').map((s) => s.trim()).filter(Boolean); if (parts.length) return parts[parts.length - 1]; }
  return req.socket.remoteAddress || 'unknown';
}

export function baseUrl(req) {
  if (config.appUrl) return config.appUrl;
  const proto = (req.headers['x-forwarded-proto'] || '').split(',')[0] || (req.socket.encrypted ? 'https' : 'http');
  return `${proto}://${req.headers.host}`;
}

export function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser clients still need a valid session cookie
  try {
    const o = new URL(origin);
    if (o.host === req.headers.host) return true;
    if (config.appUrl && origin === config.appUrl) return true;
    return config.allowedOrigins.includes(origin);
  } catch { return false; }
}

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob:",
    "connect-src 'self' ws: wss:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

export function send(res, status, body, headers = {}) {
  const isJson = typeof body !== 'string' && !Buffer.isBuffer(body);
  const payload = isJson ? JSON.stringify(body) : body;
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(payload);
}

export async function readJson(req, limit = 32 * 1024) {
  if (req.method === 'GET' || req.method === 'HEAD') return {};
  const type = req.headers['content-type'] || '';
  if (!type.includes('application/json')) throw new HttpError(415, 'Expected JSON', 'bad_content_type');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'Request too large', 'too_large');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400, 'Invalid JSON', 'bad_json'); }
}

// Tiny router: add('GET', '/api/rooms/:id', handler)
export class Router {
  constructor() { this.routes = []; }
  add(method, pattern, handler) {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    this.routes.push({ method, re, keys, handler });
  }
  match(method, pathname) {
    for (const r of this.routes) {
      if (r.method !== method) continue;
      const m = pathname.match(r.re);
      if (m) return { handler: r.handler, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
    }
    return null;
  }
}

// ---------- static files (precompressed, ETag'd) ----------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json', '.webmanifest', '.txt']);
const fileCache = new Map();

function loadFile(full) {
  const cached = fileCache.get(full);
  const stat = fs.statSync(full);
  if (cached && cached.mtime === stat.mtimeMs) return cached;
  const buf = fs.readFileSync(full);
  const ext = path.extname(full);
  const entry = {
    buf, mtime: stat.mtimeMs, type: TYPES[ext] || 'application/octet-stream',
    etag: '"' + crypto.createHash('sha1').update(buf).digest('base64url').slice(0, 16) + '"',
    br: COMPRESSIBLE.has(ext) && buf.length > 512 ? zlib.brotliCompressSync(buf) : null,
    gz: COMPRESSIBLE.has(ext) && buf.length > 512 ? zlib.gzipSync(buf, { level: 9 }) : null,
    ext,
  };
  fileCache.set(full, entry);
  return entry;
}

export function serveStatic(req, res, root, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return false; }
  const full = path.join(root, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!full.startsWith(root)) return false;
  let st;
  try { st = fs.statSync(full); } catch { return false; }
  if (!st.isFile()) return false;
  const f = loadFile(full);
  const headers = {
    ...SECURITY_HEADERS, 'Content-Type': f.type, ETag: f.etag, Vary: 'Accept-Encoding',
    // Code must never be served stale by a CDN after a deploy (ETags keep revalidation cheap);
    // images rarely change and can be cached for a day.
    'Cache-Control': ['.png', '.svg', '.ico', '.woff2'].includes(f.ext) ? 'public, max-age=86400' : 'no-cache',
  };
  if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, headers); res.end(); return true; }
  const ae = req.headers['accept-encoding'] || '';
  let body = f.buf;
  if (f.br && /\bbr\b/.test(ae)) { body = f.br; headers['Content-Encoding'] = 'br'; }
  else if (f.gz && /\bgzip\b/.test(ae)) { body = f.gz; headers['Content-Encoding'] = 'gzip'; }
  headers['Content-Length'] = body.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}
