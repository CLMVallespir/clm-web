'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { escapa, urlSegura, imatgeSegura } = require('../eines/text');

test('S6: escapa converteix l\'HTML en text', () => {
  assert.strictEqual(escapa('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.strictEqual(escapa('<img src=x onerror="a()">'), '&lt;img src=x onerror=&quot;a()&quot;&gt;');
  assert.strictEqual(escapa("l'Escletxa & co"), 'l&#39;Escletxa &amp; co');
  assert.strictEqual(escapa(null), '');
});

test('S7: només https: o rutes del web', () => {
  assert.strictEqual(urlSegura('https://agenda.clm.cat/'), 'https://agenda.clm.cat/');
  assert.strictEqual(urlSegura('/blog/'), '/blog/');
  for (const dolenta of ['http://clm.cat', 'javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,<b>', 'mailto:a@b.c',
    '//dolent.example', '/\\dolent.example', 'blog/', 'vbscript:x', '', null]) {
    assert.strictEqual(urlSegura(dolenta), '', `hauria de refusar ${dolenta}`);
  }
});

test('S5: imatges només de /img/ del mateix web', () => {
  assert.strictEqual(imatgeSegura('/img/blog/a.jpg'), '/img/blog/a.jpg');
  for (const dolenta of ['https://framerusercontent.com/a.jpg', '/img/../secret.jpg', '/img/a.jpg?x=1', 'img/a.jpg', '/img/a.html']) {
    assert.strictEqual(imatgeSegura(dolenta), '', `hauria de refusar ${dolenta}`);
  }
});
