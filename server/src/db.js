import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

function resolveRootDir() {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'supabase', 'schema.sql'))) return cwd;
  if (fs.existsSync(path.join(cwd, '..', 'supabase', 'schema.sql'))) return path.resolve(cwd, '..');
  try {
    if (typeof __dirname === 'string' && __dirname) return path.resolve(__dirname, '..', '..');
  } catch {
    /* ignore */
  }
  return cwd;
}

const ROOT_DIR = resolveRootDir();
const SERVER_DIR = fs.existsSync(path.join(ROOT_DIR, 'server'))
  ? path.join(ROOT_DIR, 'server')
  : ROOT_DIR;

// Load .env from project root first, then server/ as fallback (only needed locally).
try {
  dotenv.config({ path: path.join(ROOT_DIR, '.env') });
  dotenv.config({ path: path.join(SERVER_DIR, '.env') });
} catch {
  /* ignore in serverless bundles */
}

function env(key) {
  return globalThis.Netlify?.env?.get?.(key) ?? process.env[key];
}

const IS_SERVERLESS = Boolean(env('NETLIFY') || env('AWS_LAMBDA_FUNCTION_NAME'));

// Parse PostgreSQL BIGINT (OID 20, e.g. COUNT(*)) as JS numbers instead of strings.
pg.types.setTypeParser(20, (value) => (value === null ? null : Number(value)));

/**
 * Runtime metadata directory for port.txt / runtime.json used by the Vite dev proxy
 * (and fallback SQLite file when DATABASE_URL is not configured yet).
 */
export const DATA_DIR = env('ABELLA_DATA_DIR')
  ? path.resolve(env('ABELLA_DATA_DIR'))
  : path.join(SERVER_DIR, 'data');

const connectionString = (env('DATABASE_URL') || '').trim();
export const DB_MODE = connectionString ? 'supabase-postgres' : 'local-sqlite';

function shouldUseSsl(uri) {
  if (env('DATABASE_SSL') === 'false') return false;
  if (env('DATABASE_SSL') === 'true') return true;
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname.toLowerCase();
    return host !== 'localhost' && host !== '127.0.0.1';
  } catch {
    return true;
  }
}

export const pool = connectionString
  ? new pg.Pool({
      connectionString,
      ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
      max: Number(env('PG_POOL_MAX')) || 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    })
  : null;

let sqliteDb = null;

function assertDbReady() {
  if (pool || sqliteDb) return;
  if (IS_SERVERLESS) {
    throw new Error(
      'DATABASE_URL is not configured in Netlify Environment Variables (scope: Functions). Add it and redeploy.'
    );
  }
  throw new Error('Database not initialized. Call initDb() first.');
}

/**
 * Converts SQLite-style `?` parameter placeholders into PostgreSQL `$1, $2, ...`
 * while ignoring `?` inside single-quoted SQL string literals.
 */
function toPgSql(sql) {
  let out = '';
  let index = 0;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        out += sql[++i];
      } else {
        inSingleQuote = !inSingleQuote;
      }
    } else if (ch === '?' && !inSingleQuote) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function toSqliteSql(sql) {
  return sql.replace(/\bILIKE\b/gi, 'LIKE');
}

const SCHEMA_FILE = path.join(ROOT_DIR, 'supabase', 'schema.sql');

/** Applies the idempotent schema to Supabase Postgres (or local SQLite fallback if DATABASE_URL is empty). */
export async function initDb() {
  const ddl = fs.readFileSync(SCHEMA_FILE, 'utf8');

  if (pool) {
    await pool.query(ddl);
    return;
  }

  const { DatabaseSync } = await import('node:sqlite');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const dbFile = path.join(DATA_DIR, 'abella.db');
  sqliteDb = new DatabaseSync(dbFile);
  sqliteDb.exec('PRAGMA journal_mode = WAL');
  sqliteDb.exec('PRAGMA foreign_keys = ON');

  const sqliteDdl = ddl
    .replace(/\bpublic\./g, '')
    .replace(/^ALTER TABLE .*ENABLE ROW LEVEL SECURITY;\s*$/gm, '');
  sqliteDb.exec(sqliteDdl);
}

export async function closeDb() {
  if (pool) {
    await pool.end();
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}

export const now = () => new Date().toISOString();

export const uid = (prefix = '') => {
  const raw = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return prefix ? `${prefix}_${raw}` : raw;
};

export async function all(sql, params = [], client = pool) {
  assertDbReady();
  if (pool) {
    const res = await client.query(toPgSql(sql), params);
    return res.rows;
  }
  return sqliteDb.prepare(toSqliteSql(sql)).all(...params).map((r) => ({ ...r }));
}

export async function get(sql, params = [], client = pool) {
  assertDbReady();
  if (pool) {
    const res = await client.query(toPgSql(sql), params);
    return res.rows[0];
  }
  const row = sqliteDb.prepare(toSqliteSql(sql)).get(...params);
  return row ? { ...row } : undefined;
}

export async function run(sql, params = [], client = pool) {
  assertDbReady();
  if (pool) {
    const res = await client.query(toPgSql(sql), params);
    return { changes: res.rowCount ?? 0 };
  }
  const res = sqliteDb.prepare(toSqliteSql(sql)).run(...params);
  return { changes: Number(res.changes) };
}

export async function tx(fn) {
  assertDbReady();
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const out = await fn(client);
      await client.query('COMMIT');
      return out;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
  sqliteDb.exec('BEGIN');
  try {
    const out = await fn(null);
    sqliteDb.exec('COMMIT');
    return out;
  } catch (err) {
    sqliteDb.exec('ROLLBACK');
    throw err;
  }
}
