'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { baixa, textPla } = require('../fonts-dades/comu');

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

test('S7/S8: només https, i res redirigit cap a http', async () => {
  await assert.rejects(baixa('http://exemple.cat/'), /Només https/);
  await ambFetch(async () => Object.assign(new Response('x'), {}) , async () => {
    const r = new Response('x'); Object.defineProperty(r, 'url', { value: 'http://exemple.cat/' });
    global.fetch = async () => r;
    await assert.rejects(baixa('https://exemple.cat/'), /fora d'https/);
  });
});
