// A small, dependency-free PostgreSQL client (protocol v3).
// Supports: TLS (sslmode), SCRAM-SHA-256 / MD5 / cleartext auth, parameterised
// queries via the extended protocol, multi-statement simple queries for
// migrations, and a tiny connection pool. Tested against PostgreSQL 16.
import net from 'node:net';
import tls from 'node:tls';
import crypto from 'node:crypto';

const INT_TYPES = new Set([20, 21, 23, 26]); // int8, int2, int4, oid
const FLOAT_TYPES = new Set([700, 701, 1700]); // float4, float8, numeric
const JSON_TYPES = new Set([114, 3802]);

function parseUrl(url) {
  const u = new URL(url);
  const params = Object.fromEntries(u.searchParams.entries());
  return {
    host: u.hostname,
    port: Number(u.port || 5432),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.replace(/^\//, '')) || decodeURIComponent(u.username),
    sslmode: params.sslmode || process.env.PGSSLMODE || 'prefer',
  };
}

class Writer {
  constructor() { this.parts = []; }
  str(s) { this.parts.push(Buffer.from(s + '\0', 'utf8')); return this; }
  i32(n) { const b = Buffer.alloc(4); b.writeInt32BE(n); this.parts.push(b); return this; }
  i16(n) { const b = Buffer.alloc(2); b.writeInt16BE(n); this.parts.push(b); return this; }
  bytes(buf) { this.parts.push(buf); return this; }
  msg(type) {
    const body = Buffer.concat(this.parts);
    const head = Buffer.alloc(type ? 5 : 4);
    if (type) { head.write(type, 0, 'ascii'); head.writeInt32BE(body.length + 4, 1); }
    else head.writeInt32BE(body.length + 4, 0);
    return Buffer.concat([head, body]);
  }
}

function parseError(buf) {
  const fields = {};
  let i = 0;
  while (i < buf.length && buf[i] !== 0) {
    const code = String.fromCharCode(buf[i]);
    const end = buf.indexOf(0, i + 1);
    fields[code] = buf.toString('utf8', i + 1, end);
    i = end + 1;
  }
  const err = new Error(fields.M || 'PostgreSQL error');
  err.code = fields.C; err.detail = fields.D; err.severity = fields.S;
  err.constraint = fields.n;
  return err;
}

function encodeParam(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return Buffer.from(v ? 't' : 'f');
  if (typeof v === 'number' || typeof v === 'bigint') return Buffer.from(String(v));
  if (Buffer.isBuffer(v)) return v;
  if (typeof v === 'object') return Buffer.from(JSON.stringify(v));
  return Buffer.from(String(v), 'utf8');
}

function decodeValue(typeOid, raw) {
  if (raw === null) return null;
  const s = raw.toString('utf8');
  if (INT_TYPES.has(typeOid) || FLOAT_TYPES.has(typeOid)) return Number(s);
  if (typeOid === 16) return s === 't';
  if (JSON_TYPES.has(typeOid)) { try { return JSON.parse(s); } catch { return s; } }
  return s;
}

export class PgConnection {
  constructor(cfg) {
    this.cfg = cfg;
    this.socket = null;
    this.buffer = Buffer.alloc(0);
    this.queue = [];
    this.current = null;
    this.ready = false;
    this.dead = false;
  }

  async connect() {
    const { host, port, sslmode } = this.cfg;
    let sock = await new Promise((resolve, reject) => {
      const s = net.connect({ host, port });
      s.once('connect', () => resolve(s));
      s.once('error', reject);
    });
    if (sslmode !== 'disable') {
      sock.write(new Writer().i32(80877103).msg());
      const answer = await new Promise((resolve, reject) => {
        sock.once('data', (d) => resolve(String.fromCharCode(d[0])));
        sock.once('error', reject);
      });
      if (answer === 'S') {
        const verify = sslmode === 'verify-full' || sslmode === 'verify-ca';
        sock = await new Promise((resolve, reject) => {
          const t = tls.connect({ socket: sock, servername: net.isIP(host) ? undefined : host, rejectUnauthorized: verify });
          t.once('secureConnect', () => resolve(t));
          t.once('error', reject);
        });
      } else if (sslmode === 'require' || sslmode.startsWith('verify')) {
        sock.destroy();
        throw new Error('PostgreSQL server does not support SSL but sslmode=' + sslmode);
      }
    }
    this.socket = sock;
    sock.on('data', (d) => this._onData(d));
    sock.on('error', (e) => this._fail(e));
    sock.on('close', () => this._fail(new Error('PostgreSQL connection closed')));

    await new Promise((resolve, reject) => {
      this.current = { kind: 'startup', resolve, reject };
      const w = new Writer().i32(196608)
        .str('user').str(this.cfg.user)
        .str('database').str(this.cfg.database)
        .str('client_encoding').str('UTF8')
        .str('application_name').str('love-arcade');
      w.parts.push(Buffer.from([0]));
      sock.write(w.msg());
    });
    this.ready = true;
    return this;
  }

  _fail(err) {
    if (this.dead) return;
    this.dead = true;
    const pending = [this.current, ...this.queue].filter(Boolean);
    this.current = null; this.queue = [];
    for (const p of pending) p.reject(err);
    try { this.socket?.destroy(); } catch {}
  }

  _onData(chunk) {
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
    while (this.buffer.length >= 5) {
      const type = String.fromCharCode(this.buffer[0]);
      const len = this.buffer.readInt32BE(1);
      if (this.buffer.length < len + 1) break;
      const body = this.buffer.subarray(5, len + 1);
      this.buffer = this.buffer.subarray(len + 1);
      try { this._onMessage(type, body); } catch (e) { this._fail(e); return; }
    }
  }

  _onMessage(type, body) {
    const cur = this.current;
    switch (type) {
      case 'R': return this._onAuth(body);
      case 'S': case 'K': case 'N': case 'A': return; // parameter status, key data, notice, notify
      case 'E': {
        const err = parseError(body);
        if (cur) { cur.error = err; if (cur.kind === 'startup') { this.current = null; cur.reject(err); this._fail(err); } }
        return;
      }
      case 'T': {
        const n = body.readInt16BE(0); let i = 2; const fields = [];
        for (let k = 0; k < n; k++) {
          const end = body.indexOf(0, i);
          const name = body.toString('utf8', i, end); i = end + 1;
          const typeOid = body.readInt32BE(i + 6);
          i += 18;
          fields.push({ name, typeOid });
        }
        if (cur) cur.fields = fields;
        return;
      }
      case 'D': {
        if (!cur) return;
        const n = body.readInt16BE(0); let i = 2; const row = {};
        for (let k = 0; k < n; k++) {
          const len = body.readInt32BE(i); i += 4;
          const raw = len === -1 ? null : body.subarray(i, i + len);
          if (len > 0) i += len;
          const f = cur.fields[k];
          row[f.name] = decodeValue(f.typeOid, raw);
        }
        cur.rows.push(row);
        return;
      }
      case 'C': {
        if (!cur) return;
        const tag = body.toString('utf8', 0, body.length - 1);
        const m = tag.match(/(\d+)$/);
        cur.rowCount = (cur.rowCount || 0) + (m ? Number(m[1]) : 0);
        return;
      }
      case 'Z': {
        if (!cur) return;
        if (cur.kind === 'startup') { this.current = null; cur.resolve(); return; }
        this.current = null;
        if (cur.error) cur.reject(cur.error); else cur.resolve({ rows: cur.rows, rowCount: cur.rowCount || 0 });
        this._next();
        return;
      }
      default: return; // '1','2','3','n','I','s','t' — not needed
    }
  }

  _onAuth(body) {
    const code = body.readInt32BE(0);
    const { user, password } = this.cfg;
    if (code === 0) return; // AuthenticationOk
    if (code === 3) { this.socket.write(new Writer().str(password).msg('p')); return; }
    if (code === 5) {
      const salt = body.subarray(4, 8);
      const inner = crypto.createHash('md5').update(password + user).digest('hex');
      const outer = crypto.createHash('md5').update(Buffer.concat([Buffer.from(inner), salt])).digest('hex');
      this.socket.write(new Writer().str('md5' + outer).msg('p'));
      return;
    }
    if (code === 10) {
      const mechs = body.toString('utf8', 4).split('\0');
      if (!mechs.includes('SCRAM-SHA-256')) throw new Error('Unsupported SASL mechanisms: ' + mechs.join(','));
      this.scram = { nonce: crypto.randomBytes(18).toString('base64') };
      this.scram.clientFirstBare = 'n=*,r=' + this.scram.nonce;
      const data = Buffer.from('n,,' + this.scram.clientFirstBare);
      this.socket.write(new Writer().str('SCRAM-SHA-256').i32(data.length).bytes(data).msg('p'));
      return;
    }
    if (code === 11) {
      const serverFirst = body.toString('utf8', 4);
      const attrs = Object.fromEntries(serverFirst.split(',').map((p) => [p[0], p.slice(2)]));
      if (!attrs.r?.startsWith(this.scram.nonce)) throw new Error('SCRAM nonce mismatch');
      const salted = crypto.pbkdf2Sync(password.normalize('NFKC'), Buffer.from(attrs.s, 'base64'), Number(attrs.i), 32, 'sha256');
      const clientKey = crypto.createHmac('sha256', salted).update('Client Key').digest();
      const storedKey = crypto.createHash('sha256').update(clientKey).digest();
      const finalNoProof = 'c=biws,r=' + attrs.r;
      const authMessage = `${this.scram.clientFirstBare},${serverFirst},${finalNoProof}`;
      const sig = crypto.createHmac('sha256', storedKey).update(authMessage).digest();
      const proof = Buffer.alloc(clientKey.length);
      for (let i = 0; i < proof.length; i++) proof[i] = clientKey[i] ^ sig[i];
      const serverKey = crypto.createHmac('sha256', salted).update('Server Key').digest();
      this.scram.expected = crypto.createHmac('sha256', serverKey).update(authMessage).digest('base64');
      this.socket.write(new Writer().bytes(Buffer.from(`${finalNoProof},p=${proof.toString('base64')}`)).msg('p'));
      return;
    }
    if (code === 12) {
      const v = body.toString('utf8', 4).split(',').find((p) => p.startsWith('v='))?.slice(2);
      if (v !== this.scram.expected) throw new Error('SCRAM server signature mismatch');
      return;
    }
    throw new Error('Unsupported PostgreSQL auth method: ' + code);
  }

  _next() {
    if (this.current || !this.queue.length || this.dead) return;
    this.current = this.queue.shift();
    this.socket.write(this.current.payload);
  }

  query(sql, params = []) {
    if (this.dead) return Promise.reject(new Error('PostgreSQL connection is closed'));
    let payload;
    if (params === null) {
      payload = new Writer().str(sql).msg('Q');
    } else {
      const bind = new Writer().str('').str('').i16(0).i16(params.length);
      for (const p of params) {
        const enc = encodeParam(p);
        if (enc === null) bind.i32(-1); else bind.i32(enc.length).bytes(enc);
      }
      bind.i16(0);
      payload = Buffer.concat([
        new Writer().str('').str(sql).i16(0).msg('P'),
        bind.msg('B'),
        new Writer().bytes(Buffer.from('P')).str('').msg('D'),
        new Writer().str('').i32(0).msg('E'),
        new Writer().msg('S'),
      ]);
    }
    return new Promise((resolve, reject) => {
      this.queue.push({ kind: 'query', payload, rows: [], fields: [], resolve, reject });
      this._next();
    });
  }

  close() {
    if (this.dead) return;
    try { this.socket.write(new Writer().msg('X')); } catch {}
    this._fail(new Error('closed'));
  }
}

export class PgPool {
  constructor(url, size = 4) {
    this.cfg = parseUrl(url);
    this.size = size;
    this.conns = [];
    this.rr = 0;
  }
  async _conn() {
    this.conns = this.conns.filter((c) => !c.dead);
    // Prefer an idle connection; otherwise open a new one up to the pool size; otherwise round-robin.
    const idle = this.conns.find((c) => c.ready && !c.current && !c.queue.length);
    if (idle) return idle;
    if (this.conns.length < this.size) {
      const c = new PgConnection(this.cfg);
      this.conns.push(c);
      try { await c.connect(); } catch (e) { c.dead = true; throw e; }
      return c;
    }
    const live = this.conns.filter((c) => c.ready);
    return live[this.rr++ % live.length];
  }
  async query(sql, params = []) {
    // Idle connections closed by the server are detected via the socket 'close'
    // event and dropped before reuse, so no blind retries (which could double-apply writes).
    const c = await this._conn();
    return c.query(sql, params);
  }
  async end() { for (const c of this.conns) c.close(); this.conns = []; }
}
