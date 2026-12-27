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
  const opcions = { arrel, fonts, baixaImatge: async () => JPG };
  await actualitza(opcions);
  falla = true;
  const r = await actualitza(opcions);
  assert.strictEqual(r.elements, 2);
  assert.match(r.estat.a.error, /fora de línia/);
  assert.ok(r.estat.a.darrera_lectura_bona);
  assert.deepStrictEqual(llegeix(arrel, 'elements.json').elements.map((e) => e.id), ['prova:1', 'prova:2']);
}));

test('S12: les validacions humanes s\'apliquen', silenci(async () => {
  const arrel = projecte({ 'prova:1': '66136' });
  const fonts = [{ nom: 'v', llegeix: async () => [el('prova:1', { poble: '66049', poble_estat: 'proposat' })] }];
  await actualitza({ arrel, fonts });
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
  await actualitza({ arrel, fonts, baixaImatge });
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
  await actualitza({ arrel, fonts: [{ nom: 'm', llegeix: async () => elements }], baixaImatge });
  assert.ok(intents <= 3 + 4, `${intents} intents`); // 3 errors + les baixades ja començades
}));

test('S11: un nom de «Memòria» desat una altra nit no surt, ni si avui la font falla', silenci(async () => {
  const { amagaNoms } = require('../fonts-dades/radioarrels');
  for (const llegeixAvui of [async () => [], async () => { throw new Error('mut'); }]) {
    const arrel = projecte();
    fs.mkdirSync(path.join(arrel, 'dades'));
    fs.writeFileSync(path.join(arrel, 'dades', 'p.json'), JSON.stringify({ llegit: '2026-12-17T00:00:00Z', elements: [
      { id: 'radioarrels:podcast-1', capa: 'podcasts', font: 'Ràdio Arrels', categoria: 'Memòria', titol: 'Nom Cognom, pastor', url: 'https://www.radioarrels.cat/podcast/1/nom-cognom' },
    ] }));
    await actualitza({ arrel, fonts: [{ nom: 'p', neteja: amagaNoms, llegeix: llegeixAvui }], baixaImatge: async () => JPG });
    const text = fs.readFileSync(path.join(arrel, 'dades', 'elements.json'), 'utf8');
    assert.ok(text.includes('podcast-1'));
    assert.ok(!/cognom/i.test(text), text);
  }
}));

test('una font en espera no es llegeix, i el que hi havia desat s\'esborra', silenci(async () => {
  const arrel = projecte();
  let llegida = false;
  const font = { nom: 'f', credit: 'F', llegeix: async () => { llegida = true; return [el('prova:1')]; } };
  await actualitza({ arrel, fonts: [font] });
  llegida = false;
  const r = await actualitza({ arrel, fonts: [{ ...font, espera: true }] });
  assert.deepStrictEqual([llegida, r.elements, fs.existsSync(path.join(arrel, 'dades', 'f.json'))], [false, 0, false]);
}));

test('S11: la font real de pòdcasts passa pel filtre de noms', () => {
  const { FONTS } = require('../fonts-dades');
  assert.strictEqual(typeof FONTS.find((f) => f.nom === 'radioarrels-podcasts').neteja, 'function');
});

test('un codi mal escrit a validacions.json avisa, però no atura la nit', silenci(async () => {
  const arrel = projecte({ 'prova:1': '6649' });
  const fonts = [{ nom: 'v', llegeix: async () => [el('prova:1', { poble: '66049', poble_estat: 'proposat' })] }];
  await actualitza({ arrel, fonts });
  assert.strictEqual(llegeix(arrel, 'elements.json').elements[0].poble_estat, 'proposat');
}));

test('una font que surt de l\'espera torna a tenir un estat normal', silenci(async () => {
  const arrel = projecte();
  const nit = (espera) => actualitza({ arrel, fonts: [{ nom: 'f', espera, llegeix: async () => [el('prova:1')] }] });
  const espera = await nit(true);
  assert.strictEqual(espera.estat.f.en_espera, true);
  const despres = await nit(false);
  assert.strictEqual(despres.estat.f.en_espera, undefined);
  assert.strictEqual(despres.elements, 1);
}));

test('un acte acabat passa a passats.json un any; un d\'anul·lat, un de retornat i una font en espera, no (D-45)', silenci(async () => {
  const arrel = projecte();
  const acte = (id, dia, mes = {}) => el(`quefas:${id}`, { capa: 'agenda', font: 'F', data_inici: dia, ...mes });
  let avui; let llista;
  const font = { nom: 'f', credit: 'F', llegeix: async () => { if (!llista) throw new Error('muda'); return llista; } };
  const nit = async (dia, elements, espera) => {
    [avui, llista] = [dia, elements];
    await actualitza({ arrel, avui, fonts: [{ ...font, espera }], baixaImatge: async () => JPG });
    return llegeix(arrel, 'passats.json').elements;
  };
  assert.deepStrictEqual(await nit('2026-12-20', [acte('ahir', '2026-12-20', { imatge_font: 'https://res.cloudinary.com/a.jpg' }), acte('anullat', '2026-12-28'), acte('ajornat', '2026-12-20')]), []);
  const passats = await nit('2026-12-21', [acte('ajornat', '2026-12-30')]);
  assert.deepStrictEqual(passats.map((e) => [e.id, 'imatge' in e]), [['quefas:ahir', false]]);
  assert.deepStrictEqual((await nit('2026-12-31', null)).map((e) => e.id).sort(), ['quefas:ahir', 'quefas:ajornat']); // la font és muda, però el dia ha passat
  assert.deepStrictEqual((await nit('2027-12-25', [])).map((e) => e.id), ['quefas:ajornat']);
  assert.deepStrictEqual(await nit('2027-12-26', [], true), []);
}));
