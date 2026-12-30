// Web push with no dependencies: RFC 8291 encryption for each device and RFC 8292 signatures.
import { json, readJson } from './http.js';

const encoder = new TextEncoder();
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const ECDSA = { name: 'ECDSA', namedCurve: 'P-256' };

export const toBase64Url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export const fromBase64Url = (value) => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

function concat(...parts) {
  const all = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** `fixed` sets the salt and key pair, so a test can compare against the example in the RFC. */
export async function encrypt(message, p256dh, auth, fixed) {
  const theirs = fromBase64Url(p256dh);
  const pair = fixed?.pair || (await crypto.subtle.generateKey(ECDH, true, ['deriveBits']));
  const salt = fixed?.salt || crypto.getRandomValues(new Uint8Array(16));
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const theirKey = await crypto.subtle.importKey('raw', theirs, ECDH, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, pair.privateKey, 256));

  const secret = await hkdf(fromBase64Url(auth), shared, concat(encoder.encode('WebPush: info\0'), theirs, ours), 32);
  const key = await hkdf(salt, secret, encoder.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, secret, encoder.encode('Content-Encoding: nonce\0'), 12);

  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const padded = concat(encoder.encode(message), new Uint8Array([2]));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, padded));
  return concat(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, cipher);
}

export async function createVapidKeys() {
  const pair = await crypto.subtle.generateKey(ECDSA, true, ['sign', 'verify']);
  return {
    pub: toBase64Url(await crypto.subtle.exportKey('raw', pair.publicKey)),
    jwk: await crypto.subtle.exportKey('jwk', pair.privateKey)
  };
}

export async function authorization(endpoint, keys, site) {
  const part = (value) => toBase64Url(encoder.encode(JSON.stringify(value)));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: site };
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part(claims)}`;
  const key = await crypto.subtle.importKey('jwk', keys.jwk, ECDSA, false, ['sign']);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(unsigned));
  return `vapid t=${unsigned}.${toBase64Url(signature)}, k=${keys.pub}`;
}

/** Only known push services, so nobody can point the server at another address. */
export function isPushService(endpoint) {
  try {
    const url = new URL(endpoint);
    const known = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
    return url.protocol === 'https:' && !url.port && known.test(url.hostname);
  } catch {
    return false;
  }
}

export async function vapidKeys(db) {
  const read = () => db.prepare("SELECT value FROM settings WHERE name = 'vapid'").first();
  let row = await read();
  if (!row) {
    await db
      .prepare("INSERT INTO settings (name, value) VALUES ('vapid', ?) ON CONFLICT(name) DO NOTHING")
      .bind(JSON.stringify(await createVapidKeys()))
      .run();
    row = await read();
  }
  return JSON.parse(row.value);
}

/** Sends { title, body, url } to every subscribed device. Returns how many accepted it. */
export async function notify(db, site, message) {
  const { results } = await db.prepare('SELECT endpoint, p256dh, auth FROM subscriptions').all();
  if (!results.length) return 0;
  const keys = await vapidKeys(db);
  const deliver = async (device) => {
    try {
      const res = await fetch(device.endpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          authorization: await authorization(device.endpoint, keys, site),
          'content-encoding': 'aes128gcm',
          'content-type': 'application/octet-stream',
          ttl: '86400',
          urgency: 'high'
        },
        body: await encrypt(JSON.stringify(message), device.p256dh, device.auth)
      });
      if (res.status === 404 || res.status === 410)
        await remove(db, device.endpoint); // the device unsubscribed
      else if (!res.ok) console.error('push', res.status, (await res.text()).slice(0, 200));
      return res.ok;
    } catch (error) {
      console.error('push', error.message);
      return false;
    }
  };
  return (await Promise.all(results.map(deliver))).filter(Boolean).length;
}

const remove = (db, endpoint) => db.prepare('DELETE FROM subscriptions WHERE endpoint = ?').bind(endpoint).run();

export async function subscribe(req, url, env) {
  const device = await readJson(req, 4000);
  const { p256dh, auth } = device?.keys || {};
  if (!isPushService(device?.endpoint) || !/^[\w-]{87}=?$/.test(p256dh) || !/^[\w-]{22}(==)?$/.test(auth))
    return json({ error: 'data' }, 400);
  await env.DB.prepare(
    'INSERT INTO subscriptions (endpoint, p256dh, auth) VALUES (?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth'
  )
    .bind(device.endpoint, p256dh, auth)
    .run();
  const test = { title: 'Notifications are on', body: 'Your expenses will arrive like this.', url: '/#finance' };
  return json({ push: await notify(env.DB, url.origin, test) });
}

export async function unsubscribe(req, env) {
  const device = await readJson(req, 4000);
  if (!isPushService(device?.endpoint)) return json({ error: 'data' }, 400);
  await remove(env.DB, device.endpoint);
  return json({ ok: true });
}
