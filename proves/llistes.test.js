'use strict';
// Les pàgines de llista, els noms dels pobles i el que llegeixen els cercadors (D-44 a D-46).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { construeix } = require('../eines/construeix');
const { fitxesPobles } = require('../eines/portal');
const { horariFr } = require('../eines/dates');
const { talla } = require('../eines/text');
const { WEB } = require('../eines/adreca');
const { pobleDeNom, proposaPoble } = require('../lloc/poble');

const ARREL = path.join(__dirname, '..');
const AVUI = '2026-12-21';
const acte = (id, mes = {}) => ({ id: `quefas:${id}`, capa: 'agenda', font: 'Què fas?', titol: `Acte ${id}`, data_inici: '2026-12-23', poble: '66049', poble_estat: 'font', ...mes });
const curs = (id, mes = {}) => acte(id, { capa: 'aprendre', titol: 'Classes de català a Ceret', data_inici: '2026-09-21', data_fi: '2027-06-15', periodicitat: 'dilluns, 18-19.30 h', ...mes });

function web(elements, cercadors = true) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-llistes-'));
  for (const d of ['web', 'content']) fs.cpSync(path.join(ARREL, d), path.join(t, d), { recursive: true });
  fs.mkdirSync(path.join(t, 'dades'));
  fs.writeFileSync(path.join(t, 'dades', 'elements.json'), JSON.stringify({ elements }));
  construeix({ arrel: t, sortida: path.join(t, '_site'), avui: AVUI, cercadors });
  return (r) => fs.readFileSync(path.join(t, '_site', r), 'utf8');
}
const principal = (html) => /<main[\s\S]*<\/main>/.exec(html)[0];

test('/pobles/ enllaça els 226 pobles, i cada pàgina del web porta a les llistes des del peu', () => {
  const llegeix = web([acte('a')]);
  const html = principal(llegeix('pobles/index.html'));
  assert.strictEqual(new Set(html.match(/href="\/poble\/[^"]+"/g)).size, 226);
  assert.ok(html.includes('1\u00a0contingut<'));
  for (const r of ['index.html', 'acte/a/index.html', 'poble/ceret/index.html', '404.html']) {
    for (const p of ['/pobles/', '/activitats/', '/cursos-de-catala/', '/fr/cours-de-catalan/']) assert.ok(llegeix(r).includes(`href="${p}"`), `${r} ${p}`);
  }
});

test('/activitats/ les porta totes, per dia, i pinta el text de la font com a text (S6)', () => {
  const html = principal(web([
    acte('tard', { titol: '<img src=x onerror=alert(1)>', data_inici: '2026-12-24', lloc: '<i>Sala</i>' }), acte('abans'),
    acte('fira', { data_inici: '2026-12-10', data_fi: '2026-12-31' }), acte('taller', { periodicitat: 'cada dilluns' }), curs('classes'),
  ])('activitats/index.html'));
  const ordre = ['dimecres 23 de desembre', '/acte/abans/', 'dijous 24 de desembre', '/acte/tard/', 'Dura uns quants dies', '/acte/fira/', 'Es repeteix', '/acte/taller/'].map((t) => html.indexOf(t));
  assert.deepStrictEqual(ordre, [...ordre].sort((a, b) => a - b));
  assert.ok(ordre[0] > 0 && !html.includes('<img') && !html.includes('<i>') && !html.includes('/acte/classes/'));
  assert.ok(web([])('activitats/index.html').includes('Cap activitat anunciada'));
});

test('la pàgina dels cursos respon amb xifres del dia, una en català i una en francès que es citen', () => {
  const llegeix = web([curs('a'), curs('b'), curs('c', { poble: '66136', titol: 'Classes de català per a Tothom <b>', lloc: 'Casal' })]);
  const [ca, fr] = [llegeix('cursos-de-catala/index.html'), llegeix('fr/cours-de-catalan/index.html')];
  assert.ok(ca.includes('<strong>2 pobles</strong>') && ca.includes('dilluns, 18-19.30 h') && ca.includes('<html lang="ca">'));
  assert.ok(fr.includes('<strong>2 communes</strong>') && fr.includes('lundi, 18h-19h30') && fr.includes('<html lang="fr">'));
  assert.ok(principal(fr).includes('>Perpignan <') && principal(fr).includes('Roussillon') && !fr.includes('Tothom <b>'));
  for (const html of [ca, fr]) for (const [l, r] of [['ca', '/cursos-de-catala/'], ['fr', '/fr/cours-de-catalan/']]) assert.ok(html.includes(`<link rel="alternate" hreflang="${l}" href="${WEB}${r}">`));
});

test('sense cap curs anunciat, la pàgina ho diu i no compta res', () => {
  const llegeix = web([]);
  assert.ok(llegeix('cursos-de-catala/index.html').includes('no hi ha cap curs anunciat'));
  assert.ok(llegeix('fr/cours-de-catalan/index.html').includes("Aucun cours n'est annoncé"));
});

test("l'horari en francès: sencer o res", () => {
  assert.strictEqual(horariFr('dimarts, 17.30-19 h (nivell C) i dijous, 9-10.30 h'), 'mardi, 17h30-19h (niveau C) et jeudi, 9h-10h30');
  assert.strictEqual(horariFr('dijous, 12.15-13.45 h (nivell 1, Micro-folie)'), '');
  assert.strictEqual(talla('Una frase, curta', 11), 'Una frase…');
  assert.strictEqual(talla('Curta', 11), 'Curta');
});

test('els noms corregits: català i francès a cada poble, adreça nova i la vella que hi porta (D-46)', () => {
  const pobles = fitxesPobles();
  assert.deepStrictEqual([pobles['66228'].ca, pobles['66228'].fr], ['Vilanova de la Ribera', 'Villeneuve-la-Rivière']);
  assert.deepStrictEqual([pobles['66049'].ca, pobles['66049'].fr], ['Ceret', 'Céret']);
  assert.strictEqual(pobleDeNom('Vilanova de la Ribera'), '66228');
  assert.deepStrictEqual([pobles['66094'].ca, pobles['66203'].ca, pobles['66203'].fr], ["La Torre d'Elna", 'Taulís', 'Taulis']); // tria del propietari
  assert.strictEqual(pobleDeNom('Osséja'), '66130');
  assert.strictEqual(proposaPoble("Una caminada a l'Albera"), ''); // la serra, no el poble
  const llegeix = web([]);
  const redireccions = JSON.parse(fs.readFileSync(path.join(ARREL, 'content', 'redireccions.json'), 'utf8'));
  for (const [vella, nova] of Object.entries(redireccions).filter(([v]) => v.startsWith('/poble/'))) {
    assert.ok(llegeix(`${vella.slice(1)}/index.html`).includes(`url=${nova}"`), vella);
    assert.ok(llegeix(`${nova.slice(1)}index.html`).includes('<h1>'), nova);
  }
});

test("la portada diu qui som, i robots.txt només hi és quan el web s'obre als cercadors", () => {
  const llegeix = web([]);
  const [associacio, lloc] = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(llegeix('index.html'))[1])['@graph'];
  const plantilla = fs.readFileSync(path.join(ARREL, 'web', 'plantilla.html'), 'utf8');
  for (const t of [associacio.name, associacio.email, associacio.address.postalCode, associacio.identifier[0].value, ...associacio.brand.sameAs]) assert.ok(plantilla.includes(t), t);
  assert.strictEqual(lloc.publisher['@id'], associacio['@id']);
  assert.ok(llegeix('robots.txt').includes(`Sitemap: ${WEB}/sitemap.xml`));
  assert.throws(() => web([], false)('robots.txt'), /ENOENT/);
});
