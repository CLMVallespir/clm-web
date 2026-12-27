'use strict';
// La porta (eines/porta.js): un element dolent s'aparta i la resta es publica (D-47).
// Les proves passen per on passa la nit: la font, eines/actualitza.js i la construcció.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { actualitza } = require('../eines/actualitza');
const { construeix } = require('../eines/construeix');
const { copiaProjecte } = require('./mostra/projecte');
const { obrePorta } = require('../eines/porta');
const quefas = require('../fonts-dades/quefas');
const { amagaNoms } = require('../fonts-dades/radioarrels');

const AVUI = '2026-12-26';
const acte = (id, mes = {}) => ({ id, titol: `Acte ${id}`, estat: 'publicat', data_inici: '2026-12-30', municipi: 'Ceret', ...mes });
const molts = (n, mes) => Array.from({ length: n }, (_, i) => acte(`acte-${i}`, mes));

/** Un projecte de debò en una carpeta temporal: cada «nit» llegeix, desa i construeix. */
function projecte({ retirats, font = {} } = {}) {
  const arrel = copiaProjecte();
  fs.mkdirSync(path.join(arrel, 'lloc'));
  const retira = (ids) => fs.writeFileSync(path.join(arrel, 'lloc', 'retirats.json'), typeof ids === 'string' ? ids : JSON.stringify({ retirats: ids }));
  if (retirats) retira(retirats);
  const hiEs = (r) => fs.existsSync(path.join(arrel, '_site', r, 'index.html'));
  const nit = async (files, avui = AVUI) => {
    const fonts = [{ nom: 'quefas', credit: 'Què fas?', neteja: quefas.exigeixDia, llegeix: async () => { if (!files) throw new Error('muda'); return quefas.interpreta(JSON.stringify(files), avui); }, ...font }];
    const { log } = console;
    console.log = () => {};
    try {
      const r = await actualitza({ arrel, fonts, avui });
      construeix({ arrel, sortida: path.join(arrel, '_site'), avui });
      const { elements } = JSON.parse(fs.readFileSync(path.join(arrel, 'dades', 'elements.json'), 'utf8'));
      // L'id de cada acte acaba amb el codi del poble, aquí sempre Ceret (D-51).
      return { ...r, ids: elements.map((e) => e.id.replace(/^quefas:|-66049$/g, '')) };
    } finally { console.log = log; }
  };
  return { arrel, nit, hiEs, retira };
}

const TRAMPES = {
  'un dia que no existeix': { data_inici: '2026-12-32' },
  'un mes que no existeix': { data_inici: '2027-13-01' },
  'un 31 de febrer com a final': { data_fi: '2027-02-31' },
  'una data escrita d\'una altra manera': { data_inici: '16/12/2026' },
  'sense cap dia': { data_inici: '' },
  'un curs sense cap dia': { titol: 'Classes de català a Ceret', data_inici: '' },
  'sense títol': { titol: '' },
  'un títol que només és HTML': { titol: '<b></b>' },
  'l\'hora com a número': { hora: 20 },
  'un id massa llarg': { id: 'a'.repeat(300) },
};
for (const [nom, mes] of Object.entries(TRAMPES)) {
  test(`S9: ${nom} s'aparta, i la resta es publica`, async () => {
    const { nit, hiEs } = projecte();
    const r = await nit([acte('bo'), acte('dolent', mes)]);
    assert.deepStrictEqual(r.ids, ['bo']);
    assert.ok(hiEs('acte/bo'));
    assert.strictEqual(r.estat.quefas.apartats, 1);
    assert.match(r.informe, mes.id ? /quefas:aaaa/ : /quefas:dolent/);
  });
}

test('S6/S7: el que passa surt net; el que no compleix docs/ESQUEMA.md diu per què', () => {
  const base = { id: 'prova:1', capa: 'actualitat', font: 'Prova', titol: 'Títol' };
  const passa = (mes) => {
    const porta = obrePorta({ avui: AVUI });
    const { elements } = porta.passa({ font: { nom: 'prova' }, nous: [{ ...base, ...mes }] });
    return elements[0] || porta.informe();
  };
  assert.deepStrictEqual(passa({ titol: '<img src=x onerror=a()>Festa', url: 'javascript:alert(1)', imatge_font: 'http://x.cat/a.jpg', descripcio_ca: '<p>Text</p>', camp_estrany: 'no' }), { ...base, titol: 'Festa', descripcio_ca: 'Text' });
  assert.match(passa({ capa: 'secreta' }), /capa desconeguda/);
  assert.match(passa({ id: 'prova:<script>' }), /id invàlid/);
  assert.match(passa({ poble: '75056', poble_estat: 'font' }), /INSEE/);
  assert.match(passa({ poble: '66136' }), /poble_estat/);
  assert.match(passa({ capa: 'aprendre', font: 'Acadèmia' }), /cap secció per a la seva font/); // si no, seria un element invisible
  assert.ok(passa({ capa: 'aprendre', font: 'Què fas?' }).id);
});

test('mig emoji al títol es treu, i l\'acte surt', async () => {
  const { nit, hiEs } = projecte();
  assert.deepStrictEqual((await nit([acte('festa', { titol: 'Festa major \ud83c' })])).ids, ['festa']);
  assert.ok(hiEs('acte/festa'));
});

test('dues sessions del mateix espectacle el mateix dia surten totes dues; una fila repetida, una vegada', async () => {
  const { nit } = projecte();
  const sessio = (hora) => acte('teatre', { titol: 'Teatre', hora });
  const r = await nit([sessio('15:00'), sessio('18:00'), sessio('20:30')]);
  assert.strictEqual(new Set(r.ids).size, 3);
  const repetida = await projecte().nit([sessio('15:00'), sessio('15:00')]);
  assert.strictEqual(repetida.ids.length, 1);
  assert.match(repetida.informe, /repetit/);
});

test('dos ids que farien la mateixa adreça tenen dues pàgines', async () => {
  const { nit, arrel } = projecte();
  assert.strictEqual((await nit([acte('Rifla.1'), acte('rifla-1')])).ids.length, 2);
  const carpeta = path.join(arrel, '_site', 'acte');
  const pagines = fs.readdirSync(carpeta).filter((d) => !fs.readFileSync(path.join(carpeta, d, 'index.html'), 'utf8').includes('http-equiv="refresh"'));
  assert.strictEqual(pagines.length, 2); // a més de les adreces velles, que hi porten
});

test('una font que perd més de la meitat es reté tres nits, i després val la llista nova', async () => {
  const { nit } = projecte();
  await nit(molts(20));
  for (const dia of ['2026-12-27', '2026-12-28', '2026-12-28', '2026-12-29']) { // el 28, dues vegades: compten els dies
    const r = await nit(molts(3), dia);
    assert.strictEqual(r.ids.length, 20, dia);
    assert.deepStrictEqual(r.retingudes, ['quefas']);
    assert.match(r.informe, /retinguda/i);
  }
  const despres = await nit(molts(3), '2026-12-30');
  assert.strictEqual(despres.ids.length, 3);
  assert.deepStrictEqual(despres.retingudes, []);
  assert.strictEqual(despres.estat.quefas.retinguda_des_de, undefined);
});

test('una font retinguda que es refà surt de seguida, i el compte torna a començar', async () => {
  const { nit } = projecte();
  await nit(molts(20));
  await nit(molts(3), '2026-12-27');
  assert.strictEqual((await nit(molts(18), '2026-12-28')).ids.length, 18);
  assert.strictEqual((await nit(molts(3), '2026-12-30')).ids.length, 18);
});

test('S8: una font que s\'infla de cop no es publica, i es diu', async () => {
  const { nit } = projecte();
  await nit(molts(20));
  const r = await nit(molts(1501), '2026-12-27');
  assert.strictEqual(r.ids.length, 20);
  assert.match(r.informe, /1501, i el màxim és 1500/);
});

test('els actes que s\'han acabat no compten com a perduts', async () => {
  const { nit } = projecte();
  await nit([...molts(20, { data_inici: AVUI }), acte('a'), acte('b')]);
  const r = await nit([acte('a'), acte('b')], '2026-12-27');
  assert.deepStrictEqual([r.ids, r.retingudes], [['a', 'b'], []]);
});

test('una lectura on tot és dolent no buida mai la font, ni passades tres nits', async () => {
  const { nit } = projecte();
  await nit(molts(20));
  for (const dia of ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30']) {
    const r = await nit(molts(20, { hora: 20 }), dia);
    assert.deepStrictEqual([r.ids.length, r.retingudes], [20, ['quefas']], dia);
  }
});

test('el que ja era desat també passa la porta, encara que avui la font falli', async () => {
  const { nit, arrel } = projecte();
  await nit([acte('bo'), acte('altre')]);
  const f = path.join(arrel, 'dades', 'quefas.json');
  const desat = JSON.parse(fs.readFileSync(f, 'utf8'));
  desat.elements[1].data_inici = '2026-12-32';
  fs.writeFileSync(f, JSON.stringify(desat));
  fs.writeFileSync(path.join(arrel, 'dades', 'passats.json'), JSON.stringify({ elements: [
    { id: 'quefas:vell', capa: 'agenda', font: 'Què fas?', titol: 'Vell', data_inici: '2026-12-01' },
    { id: 'quefas:trencat', capa: 'agenda', font: 'Què fas?', titol: 'Trencat', data_inici: '2026-11-31' }] }));
  assert.deepStrictEqual((await nit(null)).ids, ['bo']);
  const passats = JSON.parse(fs.readFileSync(path.join(arrel, 'dades', 'passats.json'), 'utf8')).elements;
  assert.deepStrictEqual(passats.map((e) => e.id), ['quefas:vell']);
});

test('S11: un contingut retirat no surt enlloc, ni vigent, ni desat, ni passat', async () => {
  const { nit, hiEs, arrel, retira } = projecte();
  await nit([acte('a'), acte('b'), acte('ahir', { data_inici: AVUI })]);
  retira(['quefas:b', 'quefas:ahir']);
  const r = await nit(null, '2026-12-27');
  assert.deepStrictEqual([r.ids.includes('b'), hiEs('acte/a'), hiEs('acte/b'), hiEs('acte/ahir')], [false, true, false, false]);
  assert.ok(!fs.readFileSync(path.join(arrel, '_site', 'portal', 'dades.json'), 'utf8').includes('quefas:b'));
  retira('{ "retirats": ["quefas:b" ');
  await assert.rejects(nit(null, '2026-12-27'), SyntaxError); // mal escrit: no es publica
  retira('{ "retirat": ["quefas:b"] }');
  await assert.rejects(nit(null, '2026-12-27'), /falta la llista/);
});

test('D-58: «sense_imatge» treu la imatge i deixa l\'acte, avui, desat i amb un id que havia tingut', async () => {
  const amb = (id, mes) => ({ id: `quefas:${id}`, capa: 'agenda', font: 'Què fas?', titol: id, data_inici: '2026-12-30', imatge_font: 'https://res.cloudinary.com/clm-agenda/image/upload/a.webp', ...mes });
  const llista = [amb('a'), amb('b'), amb('c', { abans: ['quefas:vell'] })];
  const senseImatge = ['quefas:b', 'quefas:vell', 'quefas:mal-escrit'];
  for (const lectura of [{ nous: llista }, { error: 'muda', desats: llista }]) {
    const porta = obrePorta({ avui: AVUI, senseImatge });
    const { elements } = porta.passa({ font: { nom: 'quefas' }, ...lectura });
    assert.deepStrictEqual(elements.map((e) => [e.titol, Boolean(e.imatge_font)]), [['a', true], ['b', false], ['c', false]]);
    assert.match(porta.informe(), /no s'han trobat mai[^]*mal-escrit/);
    assert.doesNotMatch(porta.informe(), /quefas:b`/);
  }
  const { nit, arrel, retira } = projecte();
  retira('{ "retirats": [], "sense_imatge": ["quefas:b-66049"] }');
  assert.deepStrictEqual((await nit([acte('b')])).ids, ['b']);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(arrel, 'dades', 'estat.json'), 'utf8')).retirats, { trobats: ['quefas:b-66049'] });
  retira('{ "retirats": [], "sense_imatge": "quefas:b" }');
  await assert.rejects(nit([acte('b')]), /no és una llista/);
});

test('S11: un nom de «Memòria» no surt amb cap etiqueta, i un pòdcast d\'un altre programa s\'aparta sense dir-ne el títol', async () => {
  const podcast = (num, categoria, titol, cua = 'x') => ({ id: `radioarrels:podcast-${num}`, capa: 'podcasts', font: 'Ràdio Arrels', categoria, titol, url: `https://www.radioarrels.cat/podcast/${num}/${cua}` });
  const { nit, arrel } = projecte({ font: { nom: 'p', credit: 'Ràdio Arrels', neteja: amagaNoms, llegeix: async () => [
    podcast(1, 'Memòria', 'Memòria 240: Nom Cognom'), podcast(2, 'MEMÒRIA', 'Memòria 241: Nom Cognom'), podcast(3, 'Memòria oral', 'Nom Cognom, pastor'),
    podcast(4, 'Ressona', 'Memòria 243: Nom Cognom'), podcast(5, 'Ressona', 'Nom Cognom', 'memoria-244-nom-cognom'),
    podcast(6, '', 'Nom Cognom'), podcast(7, 'Mémoire', 'Nom Cognom'), podcast(8, 'Rutes amb història', 'Una ruta'),
  ] } });
  const r = await nit([]);
  const elements = JSON.parse(fs.readFileSync(path.join(arrel, 'dades', 'elements.json'), 'utf8')).elements;
  assert.deepStrictEqual(elements.map((e) => e.titol), ['Memòria 240', 'Memòria 241', 'Memòria', 'Una ruta']);
  for (const n of [4, 5, 6, 7]) assert.match(r.informe, new RegExp(`podcast-${n}.*programa`));
  for (const text of [r.informe, ...['elements.json', 'p.json'].map((f) => fs.readFileSync(path.join(arrel, 'dades', f), 'utf8'))]) assert.ok(!/cognom/i.test(text), text);
});

test('el resum de la nit no deixa passar ni ordres ni format d\'una font', async () => {
  const { nit } = projecte({ font: { llegeix: async () => [
    { id: 'x:1\n::error::fals', capa: 'agenda', font: 'F', titol: 'T' }, { id: 'x:<img src=x>|`a`', capa: 'agenda', font: 'F', titol: 'T' }, null,
    { id: 'x:bo', capa: 'agenda', font: 'F', titol: 'T', data_inici: '2026-12-30' }] } });
  const { informe, ids } = await nit([]);
  assert.deepStrictEqual(ids, ['x:bo']);
  assert.ok(!/^::|<img|`a`/m.test(informe), informe);
});
