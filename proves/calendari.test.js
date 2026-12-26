'use strict';
// Quan s'acaba un acte (web/calendari.js, D-53): la mateixa regla a la construcció i al mapa.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');
const calendari = require('../web/calendari');
const { capes } = require('../web/capes.json');

const AVUI = '2026-12-26';

test('un acte s\'acaba l\'endemà del seu últim dia; sense cap dia, no s\'acaba', () => {
  const acabat = (data_inici, data_fi) => calendari.acabat({ data_inici, data_fi }, AVUI);
  assert.deepStrictEqual([acabat('2026-12-25'), acabat('2026-12-26'), acabat('2026-12-27')], [true, false, false]);
  assert.deepStrictEqual([acabat('2026-12-01', '2026-12-25'), acabat('2026-12-01', '2026-12-26')], [true, false]);
  assert.deepStrictEqual([acabat(undefined, '2026-12-25'), acabat()], [true, false]);
});

test('els dies que dura', () => {
  const e = (data_fi) => ({ data_inici: '2026-12-24', data_fi });
  assert.deepStrictEqual([e(), e('2026-12-24'), e('2026-12-29')].map((x) => [calendari.dies(x), calendari.duraDies(x)]), [[0, false], [0, false], [5, true]]);
});

test('avui és el dia de Perpinyà, també a la nit i amb el rellotge d\'un altre lloc', () => {
  const dia = (t) => calendari.avui(new Date(t));
  assert.deepStrictEqual([dia('2026-12-25T22:59:00Z'), dia('2026-12-25T23:01:00Z')], ['2026-12-25', '2026-12-26']);
  assert.strictEqual(dia('2026-07-01T22:01:00Z'), '2026-07-02'); // hora d'estiu
});

test('només caduquen les capes que ho diuen: una notícia o un vídeo d\'ahir, no', () => {
  const elements = capes.map((c) => ({ id: c.k, capa: c.k, data_inici: '2026-12-25' }));
  const queden = calendari.vigents(elements, capes, AVUI).map((e) => e.id);
  assert.deepStrictEqual(queden, capes.filter((c) => !c.caduca).map((c) => c.k));
  assert.ok(!queden.includes('agenda') && !queden.includes('aprendre') && queden.includes('actualitat'));
});

test('al navegador, es carrega abans que les regles i dona el mateix', () => {
  const web = (f) => fs.readFileSync(path.join(__dirname, '..', 'web', f), 'utf8');
  for (const p of ['inici.html', 'tele.html']) {
    assert.deepStrictEqual(web(`pagines/${p}`).match(/src="\/[a-z-]+\.js"/g).slice(0, 2), ['src="/calendari.js"', 'src="/portal-regles.js"'], p);
  }
  const window = {};
  vm.runInNewContext(web('calendari.js') + web('portal-regles.js'), { window });
  assert.strictEqual(window.Calendari.acabat({ data_inici: '2026-12-25' }, AVUI), true);
  const elements = [{ capa: 'agenda', data_inici: AVUI, imatge: 'x' }, { capa: 'agenda', data_inici: AVUI, data_fi: '2027-03-01', imatge: 'x' }];
  assert.strictEqual(window.ReglesPortal.seccions({ capes, pobles: {}, elements }, { agenda: true }, '', AVUI)[0].elements.length, 1);
});
