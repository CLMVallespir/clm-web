'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { llegeixCapcalera } = require('../eines/frontmatter');

test('llegeix els camps amb cometes i sense', () => {
  const { camps, cos } = llegeixCapcalera('---\ntitol: "Un \\"títol\\""\ndata: 2026-06-12\nautor: \'L\'\'Indépendant\'\n---\n\nText', 'a.md');
  assert.deepStrictEqual(camps, { titol: 'Un "títol"', data: '2026-06-12', autor: "L'Indépendant" });
  assert.strictEqual(cos.trim(), 'Text');
});

test('accepta finals de línia de Windows', () => {
  assert.strictEqual(llegeixCapcalera('---\r\ntitol: x\r\n---\r\nText', 'a.md').camps.titol, 'x');
});

test('refusa una capçalera que no entén, amb el nom del fitxer', () => {
  assert.throws(() => llegeixCapcalera('Sense capçalera', 'b.md'), /b\.md: falta el bloc/);
  assert.throws(() => llegeixCapcalera('---\ntitol: "obert\n---\n', 'c.md'), /c\.md: línia 2, cometes/);
  assert.throws(() => llegeixCapcalera('---\n  - llista\n---\n', 'd.md'), /d\.md: línia 2/);
});
