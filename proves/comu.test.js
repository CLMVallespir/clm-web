'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { baixa, textPla, validaElement, validaLlista } = require('../fonts-dades/comu');

const base = { id: 'prova:1', capa: 'agenda', font: 'Prova', titol: 'Títol' };

test('S6: el text d\'una font queda en text pla', () => {
  assert.strictEqual(textPla('<b>Hola</b> <script>alert(1)</script>món'), 'Hola món');
  assert.strictEqual(textPla('&lt;img src=x onerror=alert(1)&gt; fi'), 'fi');
  assert.strictEqual(textPla('l&rsquo;Escletxa &amp; co&#46;'), 'l’Escletxa & co.');
  assert.ok(textPla('a '.repeat(500), 50).length <= 50);
});

test('S6/S7: validaElement neteja i refusa', () => {
  const e = validaElement({ ...base, titol: '<img src=x onerror=a()>Festa', url: 'javascript:alert(1)', imatge_font: 'http://x.cat/a.jpg', descripcio_ca: '<p>Text</p>', camp_estrany: 'no' });
  assert.deepStrictEqual(e, { ...base, titol: 'Festa', descripcio_ca: 'Text' });
  assert.throws(() => validaElement({ ...base, capa: 'secreta' }), /capa desconeguda/);
  assert.throws(() => validaElement({ ...base, id: 'prova:<script>' }), /id invàlid/);
  assert.throws(() => validaElement({ ...base, data_inici: '16/12/2026' }), /AAAA-MM-DD/);
  assert.throws(() => validaElement({ ...base, poble: '75056', poble_estat: 'font' }), /INSEE/);
  assert.throws(() => validaElement({ ...base, poble: '66136' }), /poble_estat/);
  assert.throws(() => validaElement({ ...base, titol: '<b></b>' }), /falta el títol/);
});

test('una font sense secció a la seva capa és un error, no un element invisible', () => {
  assert.throws(() => validaElement({ ...base, capa: 'aprendre', font: 'Acadèmia' }), /cap secció per a la font/);
  assert.ok(validaElement({ ...base, capa: 'aprendre', font: 'OPLC' }));
});

test('S9: una lectura buida o amb ids repetits és un error, no una llista a mitges', () => {
  assert.throws(() => validaLlista([], 'Prova'), /cap element/);
  assert.throws(() => validaLlista([base, base], 'Prova'), /id repetit/);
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
