'use strict';
// La salut de la nit (eines/salut.js, D-52): què es diu per correu i què no.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { problemes } = require('../eines/salut');
const { actualitza } = require('../eines/actualitza');

const AVUI = '2026-12-26';
const bona = (dia, mes = {}) => ({ darrera_lectura_bona: `${dia}T09:00:00.000Z`, error: '', ...mes });
const salut = (estat, mes = {}) => problemes({ avui: AVUI, estat, noms: Object.keys(estat), darrerCanvi: AVUI, ...mes });

test('una nit bona no diu res, ni tampoc una font en espera o que falla des de fa menys de tres dies', () => {
  assert.deepStrictEqual(salut({ a: bona(AVUI), b: { en_espera: true }, c: bona('2026-12-24', { error: 'fora de línia' }) }), []);
});

test('una font muda tres dies es diu, i cada nit fins que torna', () => {
  for (const dia of ['2026-12-23', '2026-12-01']) {
    const [p, ...cap] = salut({ quefas: bona(dia, { error: 'fora de línia' }) });
    assert.match(p, new RegExp(`quefas.*${dia}`));
    assert.deepStrictEqual(cap, []);
  }
});

test('una font retinguda, o que falla sense tenir res desat, es diu la primera nit', () => {
  assert.match(salut({ a: bona('2026-12-25', { error: 'retinguda' }) }, { retingudes: ['a'] })[0], /massa poc/);
  assert.match(salut({ a: { error: 'fora de línia' } })[0], /no s'ha pogut llegir mai/);
});

test('es diu abans que GitHub aturi les nits, i si la memòria s\'ha perdut', () => {
  assert.deepStrictEqual(salut({}, { darrerCanvi: '2026-11-12' }), []);
  assert.match(salut({}, { darrerCanvi: '2026-11-11' })[0], /60 dies/);
  assert.match(salut({}, { darrerCanvi: '' })[0], /No s'ha pogut saber/);
  assert.match(salut({}, { oblit: true })[0], /memòria/);
});

test('nit rere nit: es publica sempre, l\'alarma sona al tercer dia i calla quan la font torna', async () => {
  const arrel = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-salut-'));
  let muda = false;
  const fonts = [{ nom: 'f', llegeix: async () => { if (muda) throw new Error('fora de línia'); return [{ id: 'prova:1', capa: 'actualitat', font: 'Prova', titol: 'U' }]; } }];
  const { log } = console;
  console.log = () => {};
  const nit = async (dies) => {
    const r = await actualitza({ arrel, fonts, toponimia: async () => ({}), avui: new Date(Date.now() + dies * 864e5).toISOString().slice(0, 10) });
    assert.strictEqual(r.elements, 1);
    return r.salut.length;
  };
  try {
    assert.strictEqual(await nit(0), 1); // la primera nit no hi ha res desat
    assert.strictEqual(await nit(0), 0);
    muda = true;
    assert.deepStrictEqual([await nit(1), await nit(2), await nit(3), await nit(4)], [0, 0, 1, 1]);
    muda = false;
    assert.strictEqual(await nit(5), 0);
  } finally { console.log = log; }
});
