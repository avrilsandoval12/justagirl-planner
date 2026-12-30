// One password, no accounts. Sessions and widget keys are derived from it, so changing
// the password signs every device out and replaces every key.
import { signInPage } from './pages.js';

const SESSION_DAYS = 180;
const HOUR = 36e5;
const encoder = new TextEncoder();

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares in constant time, whatever the lengths. */
async function same(a, b) {
  const [x, y] = await Promise.all([hmac('compare', a), hmac('compare', b)]);
  let difference = 0;
  for (let i = 0; i < x.length; i++) difference |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return difference === 0;
}

export const keyFor = (env, scope) => hmac(env.PASSWORD, `key:${scope}`);

export const hasKey = async (req, env, scope) => same(req.headers.get('authorization') || '', `Bearer ${await keyFor(env, scope)}`);

export async function isSignedIn(req, env) {
  const cookie = (req.headers.get('cookie') || '').match(/(?:^|;\s*)planner=(\d+)\.([0-9a-f]{64})/);
  return !!cookie && +cookie[1] > Date.now() && same(cookie[2], await hmac(env.PASSWORD, `session:${cookie[1]}`));
}

export async function signIn(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || '-';
  const now = Date.now();
  await env.DB.prepare('DELETE FROM attempts WHERE at < ?')
    .bind(now - HOUR)
    .run();
  const count = await env.DB.prepare('SELECT COUNT(*) AS everyone, SUM(ip = ?1 AND at > ?2) AS mine FROM attempts')
    .bind(ip, now - HOUR / 4)
    .first();
  if (count.mine >= 8 || count.everyone >= 200) return signInPage('Too many attempts. Try again in a while.');

  const form = await req.formData();
  // Recorded before checking, so attempts sent at the same time count too.
  await env.DB.prepare('INSERT INTO attempts (at, ip) VALUES (?, ?)').bind(now, ip).run();
  if (!(await same(String(form.get('password') || ''), env.PASSWORD))) return signInPage('That password is not right.');
  await env.DB.prepare('DELETE FROM attempts WHERE ip = ?').bind(ip).run();

  const expires = now + SESSION_DAYS * 24 * HOUR;
  const cookie = `planner=${expires}.${await hmac(env.PASSWORD, `session:${expires}`)}`;
  return new Response(null, {
    status: 303,
    headers: {
      location: '/',
      'set-cookie': `${cookie}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`
    }
  });
}
