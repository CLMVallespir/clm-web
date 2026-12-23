'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { FONTS, TOPONIMIA, origensImatges, fontsPubliques } = require('../fonts-dades');

test('cada font té la seva fitxa completa', () => {
  assert.strictEqual(new Set(FONTS.map((f) => f.nom)).size, FONTS.length);
  for (const f of [...FONTS, TOPONIMIA]) assert.strictEqual(typeof f.llegeix, 'function', f.nom);
  for (const f of FONTS) assert.ok(f.credit, f.nom);
});

test('D-22: l\'OPLC espera sencer, i una font en espera no se cita', () => {
  const oplc = FONTS.find((f) => f.credit === 'OPLC');
  assert.strictEqual(oplc.espera, TOPONIMIA.espera);
  const noms = (fonts) => fontsPubliques(fonts).map((f) => f.credit);
  assert.strictEqual(noms().includes('OPLC'), !oplc.espera);
  const fonts = [{ credit: 'A' }, { credit: 'B', espera: true }, { credit: 'C' }, { credit: 'C' }];
  assert.deepStrictEqual(noms(fonts), ['A', 'C']);
  assert.deepStrictEqual(noms(fonts.map((f) => ({ ...f, espera: false }))), ['A', 'B', 'C']);
});

test('S5: servidors d\'imatges permesos', () => {
  assert.deepStrictEqual([...origensImatges()].sort(), ['guiacatnord.cat', 'i.ytimg.com', 'res.cloudinary.com', 'www.radioarrels.cat']);
});
