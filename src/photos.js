import { json } from './http.js';

const MAX_BYTES = 1.8e6;
const JPEG = [0xff, 0xd8, 0xff];

export async function savePhoto(req, env) {
  const bytes = await req.arrayBuffer();
  if (bytes.byteLength > MAX_BYTES) return json({ error: 'size' }, 413);
  const start = new Uint8Array(bytes, 0, Math.min(3, bytes.byteLength));
  if (!JPEG.every((byte, i) => start[i] === byte)) return json({ error: 'type' }, 415);
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO photos (id, data) VALUES (?, ?)').bind(id, bytes).run();
  return json({ id });
}

export async function readPhoto(id, env) {
  const row = await env.DB.prepare('SELECT data FROM photos WHERE id = ?').bind(id).first();
  if (!row) return new Response('', { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' }
  });
}

export async function deletePhoto(id, env) {
  await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
