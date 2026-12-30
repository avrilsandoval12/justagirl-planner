// The planner is a set of small JSON documents, each with a revision number.
import { json, readJson } from './http.js';

const TABLES = [
  'CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, data BLOB NOT NULL)',
  'CREATE TABLE IF NOT EXISTS subscriptions (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS attempts (at INTEGER NOT NULL, ip TEXT NOT NULL)'
];

let ready;
export function createTables(db) {
  ready ??= db.batch(TABLES.map((sql) => db.prepare(sql))).catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function readDoc(db, id) {
  const row = await db.prepare('SELECT data, rev FROM docs WHERE id = ?').bind(id).first();
  return row ? { data: JSON.parse(row.data), rev: row.rev } : { data: null, rev: 0 };
}

/** Writes only if nobody changed the document since `rev`. Returns the new revision, or null. */
export async function writeDoc(db, id, data, rev) {
  const row = await db
    .prepare(
      `INSERT INTO docs (id, data, rev)
       SELECT ?1, ?2, (SELECT COALESCE(MAX(rev), 0) + 1 FROM docs)
       WHERE ?3 = COALESCE((SELECT rev FROM docs WHERE id = ?1), 0)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, rev = excluded.rev
       RETURNING rev`
    )
    .bind(id, JSON.stringify(data), rev)
    .first();
  return row ? row.rev : null;
}

/** Reads, changes and writes a document, trying again if another device got there first. */
export async function updateDoc(db, id, empty, change) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, rev } = await readDoc(db, id);
    const doc = data || structuredClone(empty);
    if (change(doc) === false) return doc;
    if (await writeDoc(db, id, doc, rev)) return doc;
  }
  throw new Error(`Too many simultaneous writes to ${id}`);
}

export async function readChanges(url, env) {
  const since = +url.searchParams.get('since') || 0;
  const { results } = await env.DB.prepare('SELECT id, data, rev FROM docs WHERE rev > ? ORDER BY rev').bind(since).all();
  return json({
    rev: results.at(-1)?.rev || 0,
    docs: results.map((row) => ({ id: row.id, rev: row.rev, data: JSON.parse(row.data) }))
  });
}

export async function saveDoc(id, req, env) {
  const body = await readJson(req, 1e6);
  const valid = body && body.data && typeof body.data === 'object' && !Array.isArray(body.data) && Number.isInteger(body.rev);
  if (!valid) return json({ error: 'data' }, 400);
  const rev = await writeDoc(env.DB, id, body.data, body.rev);
  if (rev) return json({ rev });
  const current = await readDoc(env.DB, id);
  return json({ rev: current.rev, data: current.data || {} }, 409);
}
