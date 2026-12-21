'use strict';
// Què mostra el portal per a un poble i unes capes, sense navegador.
const test = require('node:test');
const assert = require('node:assert');
const { capes } = require('../web/capes.json');
const { activesPerDefecte, compta, seccions, aValidar } = require('../web/portal-regles');

const AVUI = '2026-12-21';
const acte = (id, extra) => ({ id, capa: 'agenda', font: 'Què fas?', titol: id, data_inici: '2026-12-24', imatge: 'imatges/x.jpg', ...extra });
const dades = (elements) => ({ capes, pobles: { 66049: { ca: 'Ceret' }, 66136: { ca: 'Perpinyà' } }, elements });
const totes = Object.fromEntries(capes.map((c) => [c.k, true]));
const titols = (s) => s.map((x) => x.titol);

test('D-05: les capes d\'avui actives, els arxius no', () => {
  const a = activesPerDefecte(capes);
  assert.deepStrictEqual(Object.keys(a).filter((k) => a[k]), ['agenda', 'actualitat', 'aprendre', 'en-catala']);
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
  const d = dades([acte('a', { poble: '66049' }), { id: 'v', capa: 'memoria', font: 'TVallespir', poble: '66049' }]);
  const a = activesPerDefecte(capes);
  assert.deepStrictEqual(compta(d, a), { 66049: 1 });
  assert.deepStrictEqual(compta(d, totes), { 66049: 2 });
  assert.ok(!titols(seccions(d, a, '66049', AVUI)).includes('Memòria oral'));
  assert.ok(titols(seccions(d, totes, '66049', AVUI)).includes('Memòria oral'));
});

test('el que compta al cercle surt sempre a la fitxa, per a cada capa i font', () => {
  const elements = capes.flatMap((c) => c.seccions.map((s, i) => ({ id: c.k + i, capa: c.k, font: s.font || 'X', poble: '66049' })));
  const d = dades(elements);
  const visibles = seccions(d, totes, '66049', AVUI).reduce((n, s) => n + s.elements.length, 0);
  assert.strictEqual(visibles, compta(d, totes)[66049]);
});

test('un poble desconegut no es perd: surt a tot el país', () => {
  const d = dades([{ id: 'n', capa: 'actualitat', font: 'Ràdio Arrels', poble: '66999' }]);
  assert.deepStrictEqual(compta(d, totes), {});
  assert.deepStrictEqual(titols(seccions(d, totes, '', AVUI)), ['Actualitat']);
});

test('S12: només un poble proposat porta «a validar»', () => {
  assert.deepStrictEqual(['proposat', 'font', 'validat', undefined].map((e) => aValidar({ poble_estat: e })), [true, false, false, false]);
});
