import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authorization, createVapidKeys, encrypt, fromBase64Url, isPushService, toBase64Url } from '../src/push.js';

test('encryption matches the example in RFC 8291, appendix A', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
  const receiver = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
  const curve = { name: 'ECDH', namedCurve: 'P-256' };
  const point = fromBase64Url(pub);
  const jwk = {
    kty: 'EC',
    crv: 'P-256',
    x: toBase64Url(point.slice(1, 33)),
    y: toBase64Url(point.slice(33)),
    d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'
  };
  const pair = {
    publicKey: await crypto.subtle.importKey('raw', point, curve, true, []),
    privateKey: await crypto.subtle.importKey('jwk', jwk, curve, true, ['deriveBits'])
  };
  const salt = fromBase64Url('DGv6ra1nlYgDCS1FRnbzlw');
  const body = await encrypt('When I grow up, I want to be a watermelon', receiver, 'BTBZMqHH6r4Tts7J_aSIgg', { pair, salt });
  assert.equal(
    toBase64Url(body),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
  );
});

test('the signature can be verified with the public key', async () => {
  const keys = await createVapidKeys();
  const header = await authorization('https://web.push.apple.com/device', keys, 'https://planner.example');
  const [head, claims, signature] = header.match(/t=([^,]+)/)[1].split('.');
  const key = await crypto.subtle.importKey('raw', fromBase64Url(keys.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const signed = new TextEncoder().encode(`${head}.${claims}`);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromBase64Url(signature), signed));
});

test('only known push services are contacted', () => {
  assert.ok(isPushService('https://web.push.apple.com/abc'));
  for (const url of ['http://web.push.apple.com/abc', 'https://web.push.apple.com.evil.com/abc', 'https://localhost/abc', 'nonsense'])
    assert.ok(!isPushService(url));
});
