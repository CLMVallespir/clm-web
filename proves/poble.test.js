'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { pobleDeNom, pobleDePunt, proposaPoble, pobleDEtiquetes, aplicaValidacio, NOM_CATALA } = require('../lloc/poble');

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

test('D-41: un nom de lloc porta majúscula, i val on passa la cosa, no el primer que se cita', () => {
  // frases reals que el 23/12 queien al poble equivocat
  assert.strictEqual(proposaPoble('Un sol català, mil sabors', 'Seguim a Sant Cebrià amb la Mithé Pull. A taula passa igual: aquí fem l\'ollada.'), '66171');
  assert.strictEqual(proposaPoble('A Arles, la Maria Teresa ens mostra els vestits, un patrimoni que passa de generació en generació'), '66009');
  assert.strictEqual(proposaPoble('L\'Alegria porta una veritat'), '');
  assert.strictEqual(proposaPoble('universitats de les Illes Balears, Catalunya i Occitània'), '');
  assert.strictEqual(proposaPoble('La sala Martin Vivès al Soler acull una exposició'), '66195');
  assert.strictEqual(proposaPoble('Tornem amb en Lluís, de Perpinyà, a Ceret'), '66049');
  assert.strictEqual(proposaPoble('Salvador Illa visita la fira'), '');
  assert.strictEqual(proposaPoble('El mercat d\'Illa'), '66088');
  assert.strictEqual(proposaPoble('Corbera la Cabana'), '66056'); // no és Corbera (26/12)
});

test('D-41: un contingut situat fora de Catalunya del Nord no cau en cap poble', () => {
  assert.strictEqual(proposaPoble('A Rabós, un logo amb les teles de Sant Llorenç de Cerdans'), '');
  assert.strictEqual(proposaPoble('Una pintora de Ceret exposa a la galeria Mosaic Art, a Girona'), '');
});

test('D-41: les etiquetes d\'un vídeo', () => {
  assert.strictEqual(pobleDEtiquetes('#Vallespir #Català #SantCebriàDeRosselló #Llengua'), '66171');
  assert.strictEqual(pobleDEtiquetes('#PratsDeMollo'), '66150');
  assert.strictEqual(pobleDEtiquetes('#ArlesSurTech'), '66009');
  assert.strictEqual(pobleDEtiquetes('#Baó'), '66012');
  assert.strictEqual(pobleDEtiquetes('#LaVajol #Ceret'), null);
  assert.strictEqual(pobleDEtiquetes('#Vallespir a Ceret'), undefined);
});

test('S12: tots els codis de validacions.json són pobles de Catalunya del Nord', () => {
  for (const [id, insee] of Object.entries(require('../lloc/validacions.json').validacions)) {
    assert.ok(insee === '' || NOM_CATALA.has(insee), `${id}: ${insee}`);
  }
});
