'use strict';
// Què mostra el portal per a un poble i unes capes, sense navegador.
const test = require('node:test');
const assert = require('node:assert');
const { capes } = require('../web/capes.json');
const { activesPerDefecte, nomesCapa, trobaPobles, poblesSemblants, escriuAdreca, llegeixAdreca, compta, seccions, aValidar } = require('../web/portal-regles');

const AVUI = '2026-12-21';
const acte = (id, extra) => ({ id, capa: 'agenda', font: 'Què fas?', titol: id, data_inici: '2026-12-24', imatge: 'imatges/x.jpg', ...extra });
const dades = (elements) => ({ capes, pobles: { 66049: { ca: 'Ceret' }, 66136: { ca: 'Perpinyà' } }, elements });
const totes = Object.fromEntries(capes.map((c) => [c.k, true]));
const titols = (s) => s.map((x) => x.titol);

test('D-37: les capes d\'avui i de demà, actives; les d\'ahir, no', () => {
  const a = activesPerDefecte(capes);
  assert.deepStrictEqual(Object.keys(a).filter((k) => a[k]), ['agenda', 'memoria', 'actualitat', 'aprendre', 'en-catala']);
  const grup = (g) => capes.filter((c) => c.grup === g).map((c) => c.ca);
  assert.deepStrictEqual(grup('avui'), ['Espiar', 'Escoltar', 'Aprendre']);
  assert.deepStrictEqual(grup('dema'), ['Gaudir', 'Comprar']);
  const una = nomesCapa(capes, 'musica');
  assert.deepStrictEqual(Object.keys(una).filter((k) => una[k]), ['musica']);
});

test('D-21: a «Properes activitats», només amb imatge, no periòdics, de 5 dies o menys i no passats', () => {
  const d = dades([
    acte('despres', { data_inici: '2026-12-30', poble: '66049' }),
    acte('abans'),
    acte('cinc-dies', { data_inici: '2026-12-26', data_fi: '2026-12-31' }),
    acte('sis-dies', { data_fi: '2026-12-30' }),
    acte('sense-imatge', { imatge: undefined }),
    acte('periodic', { periodicitat: 'dimarts' }),
    acte('passat', { data_inici: '2026-12-20' }),
  ]);
  const [s] = seccions(d, totes, '', AVUI);
  assert.strictEqual(s.titol, 'Properes activitats');
  assert.deepStrictEqual(s.elements.map((e) => e.id), ['abans', 'cinc-dies', 'despres']);
});

test('D-59: un acte que té imatge i no la podem ensenyar surt igualment a «Properes activitats»', () => {
  const d = dades([acte('amagada', { imatge: undefined, imatge_amagada: 'si' }), acte('sense', { imatge: undefined })]);
  assert.deepStrictEqual(seccions(d, totes, '', AVUI)[0].elements.map((e) => e.id), ['amagada']);
});

test('D-36: la vida del país dels set dies que vénen va primer; després, per ordre de data', () => {
  const d = dades([
    acte('Donació de sang', { data_inici: '2026-12-21' }),
    acte('Rifle dels gegants', { data_inici: '2026-12-27' }),
    acte('Sardanes de cap d\'any', { data_inici: '2026-12-28' }), // ja és d'aquí a set dies: al seu lloc
    acte('Mercat', { data_inici: '2026-12-22' }),
    acte('Pessebre vivent', { data_inici: '2026-12-23' }),
  ]);
  assert.deepStrictEqual(seccions(d, totes, '', AVUI)[0].elements.map((e) => e.id),
    ['Pessebre vivent', 'Rifle dels gegants', 'Donació de sang', 'Mercat', 'Sardanes de cap d\'any']);
});

test('trobar un poble: en català o en francès, sense accents, amb Sant, Saint o St', () => {
  const d = { pobles: { 1: { ca: 'Sant Cebrià de Rosselló', fr: 'Saint-Cyprien' }, 2: { ca: 'Prats de Molló', fr: 'Prats-de-Mollo-la-Preste' }, 3: { ca: 'Prats-de-Sournia', fr: 'Prats-de-Sournia' }, 4: { ca: 'El Voló', fr: 'Le Boulou' }, 5: { ca: 'Elna', fr: 'Elne' } } };
  assert.deepStrictEqual(['St Cyprien', 'sant cebria', 'boulou', 'el volo', 'MOLLO'].map((t) => trobaPobles(d, t)), [['1'], ['1'], ['4'], ['4'], ['2']]);
  assert.deepStrictEqual(trobaPobles(d, 'prats'), ['2', '3']);
  assert.deepStrictEqual([trobaPobles(d, ''), trobaPobles(d, '  -'), trobaPobles(d, 'xyz')], [[], [], []]);
});

test('trobar un poble: els dona tots, i una lletra de més o de menys en proposa de semblants', () => {
  const pobles = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i, { ca: `Sant Nom ${i}`, fr: `Saint-Nom ${i}` }]));
  assert.strictEqual(trobaPobles({ pobles }, 'sant').length, 9);
  const d = { pobles: { a: { ca: 'Perpinyà', fr: 'Perpignan' }, b: { ca: 'Ur', fr: 'Ur' }, c: { ca: 'Prada', fr: 'Prades' } } };
  assert.deepStrictEqual(['Perpinà', 'Perpinan', 'Prda', 'Us', 'xyzxyz'].map((t) => poblesSemblants(d, t)), [['a'], ['a'], ['c'], [], []]);
});

test("D-61: l'adreça guarda el poble i les capes, i el que s'escriu es torna a llegir igual", () => {
  const d = dades([]);
  const sempre = activesPerDefecte(capes);
  const cap = nomesCapa(capes, '');
  for (const [actives, poble, adreca] of [[sempre, '', ''], [sempre, '66049', '66049'], [nomesCapa(capes, 'memoria'), '', 'memoria'],
    [{ ...cap, agenda: true, musica: true }, '66049', '66049.agenda.musica'], [cap, '66049', '66049.cap'], [nomesCapa(capes, 'en-catala'), '', 'en-catala']]) {
    assert.strictEqual(escriuAdreca(capes, actives, poble), adreca);
    assert.deepStrictEqual(llegeixAdreca(d, adreca), { poble, actives });
  }
  for (const dolenta of ['99999', '66049.res', 'constructor', '66049.cap.agenda', '66049.', '66049.toString']) assert.strictEqual(llegeixAdreca(d, dolenta), null, dolenta);
});

test('la fitxa d\'un poble porta tots els seus actes i res dels altres', () => {
  const d = dades([acte('a', { poble: '66049', imatge: undefined }), acte('b', { poble: '66136' }), acte('c')]);
  const s = seccions(d, activesPerDefecte(capes), '66049', AVUI);
  assert.deepStrictEqual(s.map((x) => x.elements.map((e) => e.id)), [['a']]);
});

test('un poble sense actes ho diu; tot el país no', () => {
  assert.match(seccions(dades([]), totes, '66049', AVUI)[0].buit, /Cap activitat/);
  assert.deepStrictEqual(seccions(dades([]), totes, '', AVUI), []);
});

test('una capa inactiva no surt a la fitxa ni compta al cercle', () => {
  const d = dades([acte('a', { poble: '66049' }), { id: 'm', capa: 'musica', font: 'Singlantana Sound', poble: '66049' }]);
  const a = activesPerDefecte(capes);
  assert.deepStrictEqual(compta(d, a), { 66049: 1 });
  assert.deepStrictEqual(compta(d, totes), { 66049: 2 });
  assert.ok(!titols(seccions(d, a, '66049', AVUI)).includes('Música'));
  assert.ok(titols(seccions(d, totes, '66049', AVUI)).includes('Música'));
});

test('el que compta al cercle surt sempre a la fitxa, per a cada capa i font', () => {
  const elements = capes.flatMap((c) => c.seccions.map((s, i) => ({ id: c.k + i, capa: c.k, font: s.font || 'X', poble: '66049' })));
  const d = dades(elements);
  const visibles = seccions(d, totes, '66049', AVUI).reduce((n, s) => n + s.elements.length, 0);
  assert.strictEqual(visibles, compta(d, totes)[66049]);
});

test('tot el país ho porta tot, amb poble o sense: la llista i el nombre del botó són el mateix', () => {
  const d = dades([
    { id: 'l', capa: 'podcasts', font: 'TVallespir', poble: '66049' }, { id: 'r', capa: 'podcasts', font: 'Ràdio Arrels' },
  ]);
  assert.deepStrictEqual(seccions(d, nomesCapa(capes, 'podcasts'), '', AVUI).map((s) => [s.subtitol, s.elements.length]), [['TVallespir', 1], ['Ràdio Arrels', 1]]);
});

test('un poble desconegut no es perd: surt a tot el país', () => {
  const d = dades([{ id: 'n', capa: 'actualitat', font: 'Ràdio Arrels', poble: '66999' }]);
  assert.deepStrictEqual(compta(d, totes), {});
  assert.deepStrictEqual(titols(seccions(d, totes, '', AVUI)), ['Actualitat']);
});

test('S12: només un poble proposat porta «a validar»', () => {
  assert.deepStrictEqual(['proposat', 'font', 'validat', undefined].map((e) => aValidar({ poble_estat: e })), [true, false, false, false]);
});
