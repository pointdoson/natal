// Armazenamento: Upstash Redis (Vercel) ou arquivo JSON local (desenvolvimento).
import fs from 'node:fs';
import path from 'node:path';

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = Boolean(REDIS_URL && REDIS_TOKEN);

async function redis(cmd) {
  const r = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error('Redis: ' + j.error);
  return j.result;
}

// ---------- local (arquivo) ----------
const FILE = path.join(process.cwd(), 'data', 'db.json');
function readLocal() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return { kv: {}, hashes: {} }; }
}
function writeLocal(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

export const storeKind = useRedis ? 'redis' : (process.env.VERCEL ? 'none' : 'local');

export async function get(key) {
  if (useRedis) { const v = await redis(['GET', key]); return v ? JSON.parse(v) : null; }
  const db = readLocal(); const e = db.kv[key];
  if (!e) return null;
  if (e.exp && e.exp < Date.now()) return null;
  return e.v;
}

export async function set(key, value, ttlSec) {
  if (useRedis) {
    const cmd = ['SET', key, JSON.stringify(value)];
    if (ttlSec) cmd.push('EX', String(ttlSec));
    return redis(cmd);
  }
  const db = readLocal();
  db.kv[key] = { v: value, exp: ttlSec ? Date.now() + ttlSec * 1000 : 0 };
  writeLocal(db);
}

export async function hset(hash, field, value) {
  if (useRedis) return redis(['HSET', hash, field, JSON.stringify(value)]);
  const db = readLocal();
  (db.hashes[hash] ||= {})[field] = value;
  writeLocal(db);
}

export async function hget(hash, field) {
  if (useRedis) { const v = await redis(['HGET', hash, field]); return v ? JSON.parse(v) : null; }
  return readLocal().hashes[hash]?.[field] ?? null;
}

export async function hdel(hash, field) {
  if (useRedis) return redis(['HDEL', hash, field]);
  const db = readLocal();
  if (db.hashes[hash]) delete db.hashes[hash][field];
  writeLocal(db);
}

export async function hvals(hash) {
  if (useRedis) { const arr = await redis(['HVALS', hash]); return (arr || []).map((s) => JSON.parse(s)); }
  return Object.values(readLocal().hashes[hash] || {});
}
