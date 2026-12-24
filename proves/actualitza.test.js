'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { actualitza } = require('../eines/actualitza');
const { tipus } = require('../eines/imatges');

function projecte(validacions = {}) {
  const arrel = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-dades-'));
  fs.mkdirSync(path.join(arrel, 'lloc'));
  fs.writeFileSync(path.join(arrel, 'lloc', 'validacions.json'), JSON.stringify({ validacions }));
  return arrel;
}
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const el = (id, extra = {}) => ({ id, capa: 'actualitat', font: 'Prova', titol: id, ...extra });
const llegeix = (arrel, f) => JSON.parse(fs.readFileSync(path.join(arrel, 'dades', f), 'utf8'));
const silenci = (fn) => async () => { const l = console.log; console.log = () => {}; try { await fn(); } finally { console.log = l; } };

test('S9: una font que falla conserva l\'última lectura bona i no atura res', silenci(async () => {
  const arrel = projecte();
  let falla = false;
  const fonts = [
    { nom: 'a', llegeix: async () => { if (falla) throw new Error('fora de línia'); return [el('prova:1')]; } },
    { nom: 'b', llegeix: async () => [el('prova:2')] },
  ];
  const opcions = { arrel, fonts, toponimia: async () => ({}), baixaImatge: async () => JPG };
  await actualitza(opcions);
  falla = true;
  const r = await actualitza(opcions);
  assert.strictEqual(r.elements, 2);
  assert.match(r.estat.a.error, /fora de línia/);
  assert.ok(r.estat.a.darrera_lectura_bona);
  assert.deepStrictEqual(llegeix(arrel, 'elements.json').elements.map((e) => e.id), ['prova:1', 'prova:2']);
}));

test('les fonts acumulatives sumen elements nit rere nit', silenci(async () => {
  const arrel = projecte();
  let nit = 1;
  const fonts = [{ nom: 'p', acumula: true, llegeix: async () => [el(`prova:${nit}`)] }];
  await actualitza({ arrel, fonts, toponimia: async () => ({}) });
  nit = 2;
  await actualitza({ arrel, fonts, toponimia: async () => ({}) });
  assert.deepStrictEqual(llegeix(arrel, 'p.json').elements.map((e) => e.id), ['prova:1', 'prova:2']);
}));

test('S12: les validacions humanes s\'apliquen', silenci(async () => {
  const arrel = projecte({ 'prova:1': '66136' });
  const fonts = [{ nom: 'v', llegeix: async () => [el('prova:1', { poble: '66049', poble_estat: 'proposat' })] }];
  await actualitza({ arrel, fonts, toponimia: async () => ({}) });
  const [e] = llegeix(arrel, 'elements.json').elements;
  assert.deepStrictEqual([e.poble, e.poble_estat], ['66136', 'validat']);
}));

test('S5: miniatures locals, només d\'orígens coneguts i només imatges de veritat', silenci(async () => {
  const arrel = projecte();
  const fonts = [{ nom: 'i', llegeix: async () => [
    el('prova:1', { imatge_font: 'https://i.ytimg.com/vi/x/mqdefault.jpg' }),
    el('prova:2', { imatge_font: 'https://dolent.example/a.jpg' }),
    el('prova:3', { imatge_font: 'https://res.cloudinary.com/a/image/upload/b.jpg' }),
  ] }];
  const baixaImatge = async (url) => (url.includes('cloudinary') ? Buffer.from('<svg onload=alert(1)>') : JPG);
  await actualitza({ arrel, fonts, toponimia: async () => ({}), baixaImatge });
  const els = llegeix(arrel, 'elements.json').elements;
  assert.match(els[0].imatge, /^imatges\/[0-9a-f]{16}\.jpg$/);
  assert.strictEqual(els[1].imatge, undefined);
  assert.strictEqual(els[2].imatge, undefined);
  assert.ok(els.every((e) => !('imatge_font' in e)));
  assert.deepStrictEqual(fs.readdirSync(path.join(arrel, 'imatges')).length, 1);
  assert.strictEqual(tipus(Buffer.from('GIF89a')), '');
}));

test('S8: un origen d\'imatges mut no alenteix la nit (es deixa després de 3 errors)', silenci(async () => {
  const arrel = projecte();
  const elements = Array.from({ length: 40 }, (_, i) => el(`prova:${i}`, { imatge_font: `https://guiacatnord.cat/wp-content/uploads/${i}.jpg` }));
  let intents = 0;
  const baixaImatge = async () => { intents++; throw new Error('mut'); };
  await actualitza({ arrel, fonts: [{ nom: 'm', llegeix: async () => elements }], toponimia: async () => ({}), baixaImatge });
  assert.ok(intents <= 3 + 4, `${intents} intents`); // 3 errors + les baixades ja començades
}));

test('Fonts en espera (OPLC): no es llegeixen i les dades desades s\'esborren', async () => {
  const fs = require('node:fs'); const path = require('node:path'); const os = require('node:os');
  const { actualitza } = require('../eines/actualitza');
  const arrel = fs.mkdtempSync(path.join(os.tmpdir(), 'espera-'));
  fs.mkdirSync(path.join(arrel, 'dades'));
  fs.writeFileSync(path.join(arrel, 'dades', 'oplc-ensenyament.json'), JSON.stringify({ font: 'oplc-ensenyament', llegit: '2026-12-17T00:00:00Z', elements: [{ id: 'oplc:1' }] }));
  fs.writeFileSync(path.join(arrel, 'dades', 'toponimia.json'), '{"66049":{"gentilicis":"ceretans"}}');
  let llegida = false;
  await actualitza({ arrel, fonts: [{ nom: 'oplc-ensenyament', llegeix: async () => { llegida = true; return []; } }], toponimia: async () => { llegida = true; return {}; } });
  assert.strictEqual(llegida, false);
  assert.ok(!fs.existsSync(path.join(arrel, 'dades', 'oplc-ensenyament.json')));
  assert.ok(!fs.existsSync(path.join(arrel, 'dades', 'toponimia.json')));
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(arrel, 'dades', 'elements.json'))).elements, []);
});

test('S11: un nom de «Memòria» desat una altra nit no surt, ni si avui la font falla', silenci(async () => {
  const { amagaNoms } = require('../fonts-dades/radioarrels');
  for (const llegeixAvui of [async () => [el('radioarrels:podcast-9')], async () => { throw new Error('mut'); }]) {
    const arrel = projecte();
    fs.mkdirSync(path.join(arrel, 'dades'));
    fs.writeFileSync(path.join(arrel, 'dades', 'p.json'), JSON.stringify({ llegit: '2026-12-17T00:00:00Z', elements: [
      { id: 'radioarrels:podcast-1', capa: 'podcasts', font: 'Ràdio Arrels', categoria: 'Memòria', titol: 'Nom Cognom, pastor', url: 'https://www.radioarrels.cat/podcast/1/nom-cognom' },
    ] }));
    await actualitza({ arrel, fonts: [{ nom: 'p', acumula: true, neteja: amagaNoms, llegeix: llegeixAvui }], toponimia: async () => ({}), baixaImatge: async () => JPG });
    const text = fs.readFileSync(path.join(arrel, 'dades', 'elements.json'), 'utf8');
    assert.ok(text.includes('podcast-1'));
    assert.ok(!/cognom/i.test(text), text);
  }
}));

test('S11: la font real de pòdcasts passa pel filtre de noms', () => {
  const { FONTS } = require('../fonts-dades');
  assert.strictEqual(typeof FONTS.find((f) => f.nom === 'radioarrels-podcasts').neteja, 'function');
});

test('un codi mal escrit a validacions.json avisa, però no atura la nit', silenci(async () => {
  const arrel = projecte({ 'prova:1': '6649' });
  const fonts = [{ nom: 'v', llegeix: async () => [el('prova:1', { poble: '66049', poble_estat: 'proposat' })] }];
  await actualitza({ arrel, fonts, toponimia: async () => ({}) });
  assert.strictEqual(llegeix(arrel, 'elements.json').elements[0].poble_estat, 'proposat');
}));

test('una font que surt de l\'espera torna a tenir un estat normal', silenci(async () => {
  const arrel = projecte();
  const opcions = { arrel, fonts: [{ nom: 'f', llegeix: async () => [el('prova:1')] }], toponimia: async () => ({}) };
  const espera = await actualitza({ ...opcions, enEspera: ['f'] });
  assert.strictEqual(espera.estat.f.en_espera, true);
  const despres = await actualitza({ ...opcions, enEspera: [] });
  assert.strictEqual(despres.estat.f.en_espera, undefined);
  assert.strictEqual(despres.elements, 1);
}));

test('un acte acabat passa a passats.json un any; un d\'anul·lat, un de retornat i una font en espera, no (D-45)', silenci(async () => {
  const arrel = projecte();
  const acte = (id, dia, mes = {}) => el(`quefas:${id}`, { capa: 'agenda', font: 'F', data_inici: dia, ...mes });
  let avui; let llista;
  const opcions = { arrel, fonts: [{ nom: 'f', credit: 'F', llegeix: async () => { if (!llista) throw new Error('muda'); return llista; } }], toponimia: async () => ({}), baixaImatge: async () => JPG };
  const nit = async (dia, elements, mes = {}) => {
    [avui, llista] = [dia, elements];
    await actualitza({ ...opcions, avui, ...mes });
    return llegeix(arrel, 'passats.json').elements;
  };
  assert.deepStrictEqual(await nit('2026-12-20', [acte('ahir', '2026-12-20', { imatge_font: 'https://res.cloudinary.com/a.jpg' }), acte('anullat', '2026-12-28'), acte('ajornat', '2026-12-20')]), []);
  const passats = await nit('2026-12-21', [acte('ajornat', '2026-12-30')]);
  assert.deepStrictEqual(passats.map((e) => [e.id, 'imatge' in e]), [['quefas:ahir', false]]);
  assert.deepStrictEqual((await nit('2026-12-31', null)).map((e) => e.id).sort(), ['quefas:ahir', 'quefas:ajornat']); // la font és muda, però el dia ha passat
  assert.deepStrictEqual((await nit('2027-12-25', [])).map((e) => e.id), ['quefas:ajornat']);
  assert.deepStrictEqual(await nit('2027-12-26', [], { enEspera: ['f'] }), []);
}));
