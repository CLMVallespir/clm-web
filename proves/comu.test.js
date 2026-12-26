'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { baixa, deJson, textPla } = require('../fonts-dades/comu');

test('S6: el text d\'una font queda en text pla', () => {
  assert.strictEqual(textPla('<b>Hola</b> <script>alert(1)</script>món'), 'Hola món');
  assert.strictEqual(textPla('&lt;img src=x onerror=alert(1)&gt; fi'), 'fi');
  assert.strictEqual(textPla('l&rsquo;Escletxa &amp; co&#46;'), 'l’Escletxa & co.');
  assert.ok(textPla('a '.repeat(500), 50).length <= 50);
  assert.strictEqual(textPla('Festa 🎉 \ud83c'), 'Festa 🎉'); // mig emoji
  assert.ok(textPla('🎉'.repeat(50), 20).isWellFormed());
});

function ambFetch(fals, fn) {
  const original = global.fetch;
  global.fetch = fals;
  return fn().finally(() => { global.fetch = original; });
}

test('S8: una resposta massa gran s\'atura', () => ambFetch(async () => new Response(new ReadableStream({
  pull(c) { c.enqueue(new Uint8Array(1024 * 1024)); },
}), { status: 200 }), async () => {
  await assert.rejects(baixa('https://exemple.cat/', { mida: 3 * 1024 * 1024 }), /massa gran/);
}));

test('S8: una resposta massa lenta s\'atura', () => ambFetch((url, { signal }) => new Promise((res, rej) => {
  signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })));
}), async () => {
  await assert.rejects(baixa('https://exemple.cat/', { temps: 50 }), /massa lenta/);
}));

test('S7/S8: només https, i cap redirecció', async () => {
  await assert.rejects(baixa('http://exemple.cat/'), /Només https/);
  // La clau de YouTube viatja en una capçalera: no ha de seguir mai cap a un altre lloc (S1).
  await ambFetch(async (url, { redirect }) => { assert.strictEqual(redirect, 'error'); return new Response('x'); }, () => baixa('https://exemple.cat/'));
});

test('S8: un camp enorme i malintencionat no atura la nit', () => {
  const inici = Date.now();
  for (const peca of ['<', '<a ', '<script', '&lt;', '<![CDATA[']) textPla(peca.repeat(1e6 / peca.length));
  assert.ok(Date.now() - inici < 5000, `${Date.now() - inici} ms`); // abans, minuts
});

test('S11: una resposta que no és JSON falla sense citar-ne cap tros', () => {
  assert.throws(() => deJson('{"a": Nom Cognom, tel 06', 'Font'), (e) => e.message === 'Font: la resposta no és JSON');
});
