'use strict';
// L'id d'un acte surt de l'acte mateix (D-51): l'adreça enviada, la retirada i la
// tria de la setmana no poden dependre de quins altres actes hi ha.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const quefas = require('../fonts-dades/quefas');
const { obrePorta } = require('../eines/porta');
const { posaAdreces } = require('../eines/pagines-vives');
const { fesSetmana } = require('../eines/setmana');
const { aplicaValidacio } = require('../lloc/poble');
const { actualitza } = require('../eines/actualitza');
const { construeix } = require('../eines/construeix');
const { copiaProjecte } = require('./mostra/projecte');

const AVUI = '2026-12-26';
const rifa = (municipi, entrada, mes = {}) => ({ id: '2026-12-30-rifa', titol: 'Rifa', estat: 'publicat', data_inici: '2026-12-30', municipi, data_entrada: `2026-12-${entrada}T10:00:00.000Z`, ...mes });
const llegeix = (actes, avui = AVUI) => quefas.interpreta(JSON.stringify(actes), avui);
const ids = (actes, avui) => llegeix(actes, avui).map((e) => e.id);
const CERET = rifa('Ceret', 20);
const PRADA = rifa('Prada', 21);

test('l\'id no canvia quan arriba o se\'n va un altre acte amb el mateix id', () => {
  const [sol] = ids([CERET]);
  assert.strictEqual(sol, 'quefas:2026-12-30-rifa-66049');
  assert.deepStrictEqual(ids([PRADA, CERET]), ['quefas:2026-12-30-rifa-66149', sol]);
});

test('ni quan se\'n corregeix el títol o l\'hora', () => {
  assert.deepStrictEqual(ids([{ ...CERET, titol: 'Rifa de Nadal', hora: '18:00' }]), ids([CERET]));
});

test('mateix id i mateix poble: el que va entrar primer conserva el seu, vingui en l\'ordre que vingui', () => {
  const tard = rifa('Ceret', 22, { hora: '20:30' });
  const [, primer] = ids([tard, CERET]);
  assert.strictEqual(primer, ids([CERET])[0]);
  assert.deepStrictEqual(ids([CERET, tard]), ids([tard, CERET]).reverse());
  assert.strictEqual(new Set(ids([CERET, tard])).size, 2);
});

test('un acte que s\'acaba no canvia l\'id del que continua', () => {
  const curt = rifa('Ceret', 20, { hora: '9:00' });
  const llarg = rifa('Ceret', 21, { data_fi: '2027-01-10' });
  assert.deepStrictEqual(ids([curt, llarg], '2027-01-02'), [ids([curt, llarg])[1]]);
});

test('sense id, o amb un poble desconegut, l\'acte també en té un de fix', () => {
  const [buit, nou] = [rifa('Ceret', 20, { id: '' }), rifa('Vilaxica', 20)];
  assert.match(ids([buit])[0], /^quefas:[0-9a-f]{8}$/);
  assert.strictEqual(ids([nou])[0], 'quefas:2026-12-30-rifa');
});

test('els ids d\'abans són d\'un sol acte, el que va entrar primer', () => {
  const [prada, ceret] = llegeix([PRADA, CERET]);
  assert.ok(ceret.abans.includes('quefas:2026-12-30-rifa'));
  assert.ok(!prada.abans.includes('quefas:2026-12-30-rifa'));
});

test('S11: el que s\'ha retirat no torna quan n\'arriba un d\'igual, ni amb l\'id vell ni amb el nou', () => {
  for (const id of ['quefas:2026-12-30-rifa', 'quefas:2026-12-30-rifa-66049']) {
    const porta = obrePorta({ avui: AVUI, retirats: [id] });
    const { elements } = porta.passa({ font: { nom: 'quefas' }, nous: llegeix([PRADA, CERET]) });
    assert.deepStrictEqual(elements.map((e) => e.poble), ['66149'], id);
    assert.deepStrictEqual(porta.retiratsTrobats(), [id]);
    assert.ok(!porta.informe().includes('retirats.json'));
  }
});

test('S11: un id retirat que no s\'ha trobat mai es diu; el que es va trobar una altra nit, no', () => {
  const informe = (trobats) => obrePorta({ avui: AVUI, retirats: ['quefas:mal-escrit'], trobats }).informe();
  assert.match(informe([]), /retirats\.json[^]*quefas:mal-escrit/);
  assert.doesNotMatch(informe(['quefas:mal-escrit']), /retirats\.json/);
});

test('la tria de la setmana i el poble validat també reconeixen l\'id vell', () => {
  const elements = llegeix([CERET]);
  const s = fesSetmana({ elements, pobles: {}, avui: AVUI, edicio: { del: AVUI, fins: '2026-12-31', actes: [{ id: 'quefas:2026-12-30-rifa', ca: 'Perquè sí' }] } });
  assert.deepStrictEqual([s.triada, s.actes[0].ca], [true, 'Perquè sí']);
  assert.strictEqual(aplicaValidacio(elements[0], { 'quefas:2026-12-30-rifa': '66136' }).poble, '66136');
});

test('una adreça vella no trepitja mai la pàgina d\'un altre acte', () => {
  const e = (id, abans) => ({ id: `quefas:${id}`, capa: 'agenda', ...(abans ? { abans: abans.map((a) => `quefas:${a}`) } : {}) });
  const { passats, mogudes } = posaAdreces({ pobles: {}, elements: [e('a-1', ['a', 'b']), e('b')] }, [e('a'), e('c-1', ['c', 'a-1'])]);
  assert.deepStrictEqual(mogudes, [['/acte/a/', '/acte/a-1/'], ['/acte/c/', '/acte/c-1/']]);
  assert.deepStrictEqual(passats.map((x) => x.pagina), ['/acte/c-1/']);
});

test('de punta a punta: l\'enllaç vell porta a l\'acte, també quan ja ha passat, i el navegador no carrega els ids vells', async () => {
  const arrel = copiaProjecte();
  const llegit = (r) => fs.readFileSync(path.join(arrel, '_site', r), 'utf8');
  const nit = async (avui) => {
    const { log } = console;
    console.log = () => {};
    try {
      await actualitza({ arrel, avui, toponimia: async () => ({}), fonts: [{ nom: 'quefas', credit: 'Què fas?', llegeix: async () => llegeix([PRADA, CERET, rifa('Tuïr', 22, { id: '2027-01-20-altre', data_inici: '2027-01-20' })], avui) }] });
      construeix({ arrel, sortida: path.join(arrel, '_site'), avui });
    } finally { console.log = log; }
  };
  for (const dia of [AVUI, '2026-12-31']) {
    await nit(dia);
    assert.match(llegit('acte/2026-12-30-rifa/index.html'), /refresh" content="0; url=\/acte\/2026-12-30-rifa-66049\/"/, dia);
    assert.match(llegit('acte/2026-12-30-rifa-66049/index.html'), /<h1>Rifa/, dia);
    assert.ok(!llegit('portal/dades.json').includes('"abans"'));
  }
});
