// Database facade. Uses PostgreSQL when DATABASE_URL is set (recommended on
// Render), otherwise the built-in SQLite driver (great for local dev).
// All SQL in the app is portable: `?` placeholders, BIGINT ms timestamps,
// TEXT JSON columns and `INSERT ... ON CONFLICT` upserts work on both engines.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';
import { PgPool } from './pgwire.js';

const here = path.dirname(fileURLToPath(import.meta.url));

function toPg(sql) {
  let n = 0;
  return sql.replace(/\?/g, () => '$' + (++n));
}

function normParams(params) {
  return params.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
}

class SqliteDb {
  constructor(file) {
    this.kind = 'sqlite';
    this.file = file;
  }
  async init() {
    const { DatabaseSync } = await import('node:sqlite');
    if (this.file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(this.file)), { recursive: true });
    this.db = new DatabaseSync(this.file);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');
    this.stmts = new Map();
  }
  _stmt(sql) {
    let s = this.stmts.get(sql);
    if (!s) { s = this.db.prepare(sql); this.stmts.set(sql, s); }
    return s;
  }
  async all(sql, params = []) { return this._stmt(sql).all(...normParams(params)); }
  async get(sql, params = []) { return this._stmt(sql).get(...normParams(params)); }
  async run(sql, params = []) { const r = this._stmt(sql).run(...normParams(params)); return { changes: Number(r.changes) }; }
  async exec(sql) { this.db.exec(sql); }
  async close() { this.db?.close(); }
}

class PostgresDb {
  constructor(url) {
    this.kind = 'postgres';
    this.pool = new PgPool(url, Number(process.env.PG_POOL_SIZE || 5));
  }
  async init() { await this.pool.query('SELECT 1', []); }
  async all(sql, params = []) { return (await this.pool.query(toPg(sql), normParams(params))).rows; }
  async get(sql, params = []) { return (await this.pool.query(toPg(sql), normParams(params))).rows[0]; }
  async run(sql, params = []) { const r = await this.pool.query(toPg(sql), normParams(params)); return { changes: r.rowCount }; }
  async exec(sql) { await this.pool.query(sql, null); }
  async close() { await this.pool.end(); }
}

export let db = null;

export function isUniqueViolation(err) {
  return err?.code === '23505' || /UNIQUE constraint failed/i.test(err?.message || '');
}

export async function openDb() {
  db = config.databaseUrl ? new PostgresDb(config.databaseUrl) : new SqliteDb(config.sqlitePath);
  await db.init();
  await migrate(db);
  return db;
}

export async function migrate(target = db) {
  await target.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at BIGINT NOT NULL)');
  const done = new Set((await target.all('SELECT version FROM schema_migrations')).map((r) => r.version));
  const dir = path.join(here, 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), 'utf8');
    await target.exec(sql);
    await target.run('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [f, Date.now()]);
    console.log(`[db] applied migration ${f} (${target.kind})`);
  }
}

export const json = {
  parse(v, fallback) { if (v == null || v === '') return fallback; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch { return fallback; } },
  str(v) { return JSON.stringify(v ?? null); },
};
