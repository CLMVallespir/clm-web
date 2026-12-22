'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { pobleDeNom, pobleDePunt, proposaPoble, aplicaValidacio } = require('../lloc/poble');

test('el municipi que dona la font, en català o en francès', () => {
  assert.strictEqual(pobleDeNom('Perpinyà'), '66136');
  assert.strictEqual(pobleDeNom('Perpignan'), '66136');
  assert.strictEqual(pobleDeNom('Arles'), '66009');
  assert.strictEqual(pobleDeNom('Atlantis'), '');
});

test('coordenades dins el contorn del poble', () => {
  assert.strictEqual(pobleDePunt(2.8948, 42.6986), '66136'); // Perpinyà
  assert.strictEqual(pobleDePunt(2.74, 42.49), '66049');     // Ceret
  assert.strictEqual(pobleDePunt(2.17, 41.38), '');          // Barcelona: fora
  assert.strictEqual(pobleDePunt(NaN, 42), '');
});

test('D-08: noms de persona i paraules corrents no fan caure un element en un poble', () => {
  assert.strictEqual(proposaPoble('Antoni Vives presenta el seu llibre'), '');
  assert.strictEqual(proposaPoble("L'aigua clara del riu"), '');
  assert.strictEqual(proposaPoble('Porta oberta a la via verda'), '');
  assert.strictEqual(proposaPoble('Concert a Sant Llorenç de Cerdans'), '66179');
});

test('S12: una validació humana mana sobre la proposta', () => {
  const e = { id: 'radioarrels:noticia-1', poble: '66049', poble_estat: 'proposat' };
  assert.deepStrictEqual(aplicaValidacio(e, {}), e);
  assert.deepStrictEqual(aplicaValidacio(e, { 'radioarrels:noticia-1': '66136' }), { ...e, poble: '66136', poble_estat: 'validat' });
  assert.deepStrictEqual(aplicaValidacio(e, { 'radioarrels:noticia-1': '' }), { id: 'radioarrels:noticia-1' });
});

test('S12: validacions.json només accepta codis INSEE de Catalunya del Nord', () => {
  assert.throws(() => aplicaValidacio({ id: 'x:1' }, { 'x:1': '75056' }), /INSEE/);
});
