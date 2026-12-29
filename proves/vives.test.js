'use strict';
// Les pàgines que es poden enviar: un acte, un poble, la setmana (D-27).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { construeix } = require('../eines/construeix');
const { copiaProjecte } = require('./mostra/projecte');
const { fesSetmana, llegeixEdicio } = require('../eines/setmana');
const { posaAdreces, ics, quan } = require('../eines/pagines-vives');
const { setmana } = require('../eines/dates');
const { WEB } = require('../eines/adreca');
const { fesKit, perAlCarrusel } = require('../eines/kit-setmana');
const { iconaDe } = require('../web/icones');
const quefas = require('../fonts-dades/quefas');

const ARREL = path.join(__dirname, '..');
const AVUI = '2026-12-21'; // un dilluns
const POBLES = { 66049: { ca: 'Ceret', co: 'Vallespir' }, 66136: { ca: 'Perpinyà', co: 'Rosselló' } };
const acte = (id, mes = {}) => ({ id: `quefas:${id}`, capa: 'agenda', font: 'Què fas?', titol: `Acte ${id}`, data_inici: '2026-12-23', poble: '66049', poble_estat: 'font', ...mes });

function web(elements, edicio, cercadors = true, mes = () => {}) {
  const t = copiaProjecte();
  if (edicio) fs.writeFileSync(path.join(t, 'content', 'setmana.json'), JSON.stringify(edicio));
  fs.mkdirSync(path.join(t, 'dades')); fs.mkdirSync(path.join(t, 'imatges'));
  fs.writeFileSync(path.join(t, 'imatges', '0123456789abcdef.jpg'), Buffer.from([0xff, 0xd8, 0xff]));
  fs.writeFileSync(path.join(t, 'dades', 'elements.json'), JSON.stringify({ elements }));
  mes(t);
  construeix({ arrel: t, sortida: path.join(t, '_site'), avui: AVUI, cercadors });
  return (r) => fs.readFileSync(path.join(t, '_site', r), 'utf8');
}

test('un acte té pàgina, cartell per a WhatsApp, calendari i cap HTML de la font', () => {
  const llegeix = web([acte('Festa', {
    titol: '</script><img src=x onerror=alert(1)>', lloc: 'Sala; gran', hora: '20:30', organitza: 'Aire Nou de Bao',
    url: 'javascript:alert(1)', imatge: 'imatges/0123456789abcdef.jpg',
  })]);
  const html = llegeix('acte/festa/index.html');
  assert.ok(html.includes(`<meta property="og:image" content="${WEB}/imatges/0123456789abcdef.jpg">`));
  assert.ok(html.includes('https://wa.me/?text='));
  assert.ok(html.includes('Aire Nou de Bao'));
  assert.ok(html.includes('href="/poble/ceret/"'));
  assert.ok(!html.includes('<img src=x') && !html.includes('javascript:'));
  assert.strictEqual((html.match(/<\/script>/g) || []).length, (html.match(/<script/g) || []).length);
  const dades = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(html)[1]);
  assert.strictEqual(dades.startDate, '2026-12-23T20:30');
  const cal = llegeix('acte/festa/acte.ics');
  assert.ok(cal.includes('DTSTART:20261223T203000') && cal.includes('LOCATION:Sala\\; gran\\, Ceret'));
});

test('D-61: el calendari no diu quan s\'acaba un acte si la font no ho diu', () => {
  const cal = ics(acte('x', { hora: '20:30', pagina: '/acte/x/' }), 'Ceret');
  assert.ok(cal.includes('DTSTART:20261223T203000') && !cal.includes('DURATION') && !cal.includes('DTEND'));
});

test("D-61: l'any surt quan un acte passa d'un any a l'altre", () => {
  assert.strictEqual(quan(acte('x', { data_fi: '2027-02-14' }), 'ca'), '23 de desembre de 2026 → 14 de febrer de 2027');
  assert.strictEqual(quan(acte('x', { data_fi: '2027-02-14' }), 'fr'), 'du 23 décembre 2026 au 14 février 2027');
  assert.strictEqual(quan(acte('x', { data_fi: '2026-12-31' }), 'ca'), '23 de desembre → 31 de desembre');
});

test('sense hora, o de diversos dies, el calendari porta dies sencers', () => {
  assert.ok(ics(acte('x', { pagina: '/acte/x/' }), 'Ceret').includes('DTSTART;VALUE=DATE:20261223\r\nDTEND;VALUE=DATE:20261224'));
  assert.ok(ics(acte('x', { data_fi: '2026-12-31', hora: '20:30' }), 'Ceret').includes('DTEND;VALUE=DATE:20270101'));
});

test('cada poble té pàgina, amb actes o sense; al sitemap només hi van els que tenen contingut (D-45)', () => {
  const llegeix = web([acte('a')]);
  assert.ok(llegeix('poble/ceret/index.html').includes('href="/acte/a/"'));
  const buit = llegeix('poble/mosset/index.html');
  assert.ok(buit.includes('Cap activitat anunciada') && buit.includes('href="/poble/ceret/"')); // el veí amb actes
  const mapa = llegeix('sitemap.xml');
  assert.deepStrictEqual(mapa.match(/\/poble\/[^<]*/g), ['/poble/ceret/']);
  assert.ok(buit.includes('content="noindex"') && !llegeix('poble/ceret/index.html').includes('noindex'));
  assert.ok(mapa.includes(`${WEB}/acte/a/`));
});

test('dues adreces iguals aturen la construcció', () => {
  assert.throws(() => posaAdreces({ pobles: {}, elements: [acte('A-b'), acte('a.b')] }), /mateixa adreça/);
});

test('tria automàtica: associacions i vida del país primer, 2 per comarca, res sense motiu', () => {
  const s = fesSetmana({ avui: AVUI, pobles: POBLES, elements: [
    acte('patinatge', { titol: 'Sessions públiques de patinatge', imatge: 'i' }),
    acte('rifla', { titol: 'Rifla de Nadal', poble: '66136' }),
    acte('aire', { titol: 'Cantada', organitza: 'Aire Nou de Bao', poble: '66136', data_inici: '2026-12-24' }),
    acte('tercera', { titol: 'Pessebre vivent', poble: '66136', data_inici: '2026-12-26' }),
    acte('tard', { titol: 'Sardanes', data_inici: '2026-12-28' }),
  ] });
  assert.deepStrictEqual(s.actes.map((a) => a.e.id), ['quefas:rifla', 'quefas:aire']);
  assert.strictEqual(s.triada, false);
});

test("l'edició triada mana mentre és vigent; un acte que ja no hi és no trenca res", () => {
  const elements = [acte('patinatge', { titol: 'Patinatge' }), acte('rifla', { titol: 'Rifla', poble: '66136' })];
  const edicio = { del: '2026-12-21', fins: '2026-12-27', intro_ca: 'Hola', actes: [{ id: 'quefas:patinatge', ca: 'Perquè sí' }, { id: 'quefas:esborrat' }] };
  const s = fesSetmana({ avui: AVUI, pobles: POBLES, elements, edicio });
  assert.deepStrictEqual(s.actes.map((a) => [a.e.titol, a.ca]), [['Patinatge', 'Perquè sí'], ['Rifla', '']]);
  assert.strictEqual(s.intro_ca, 'Hola');
  assert.deepStrictEqual([s.del, s.fins], ['2026-12-21', '2026-12-27']);
  assert.deepStrictEqual(fesSetmana({ avui: '2026-12-28', pobles: POBLES, elements, edicio }).actes, []);
});

test('D-61: la setmana comença avui, i cap curs de vacances ni cap notícia d\'un dia passat', () => {
  const curs = (id, periodicitat, mes) => acte(id, { capa: 'aprendre', data_inici: '2026-09-21', data_fi: '2027-06-15', periodicitat, descripcio_ca: 'De setembre a juny fora de les vacances escolars.', ...mes });
  const noticia = (id, titol) => ({ id, capa: 'actualitat', font: 'Ràdio Arrels', titol, data_inici: '2026-12-24' });
  const elements = [curs('dijous', 'dijous, 18-19.30 h'), noticia('passada', 'Rifla aquest dissabte'), noticia('cap', 'Festa aquest cap de setmana'), noticia('dema', 'Concert aquest dimarts'), noticia('altra', 'Una marca nova')];
  const fes = (avui, mes = []) => fesSetmana({ avui, pobles: POBLES, elements: [...elements, ...mes], edicio: { del: '2026-12-22', fins: '2026-12-30', actes: [] } });
  const s = fes('2026-12-28');
  assert.deepStrictEqual([s.del, s.fins, s.curs], ['2026-12-28', '2027-01-03', null]);
  assert.deepStrictEqual(s.noticies.map((e) => e.id).sort(), ['altra', 'dema']);
  assert.strictEqual(fes('2027-01-04').curs.id, 'quefas:dijous');
  assert.strictEqual(fes('2026-12-28', [curs('sempre', 'cada setmana')]).curs.id, 'quefas:sempre'); // si no se sap el dia, no s'amaga
});

test('una edició mal feta atura la construcció i ho diu', () => {
  assert.throws(() => web([], { del: '21/12/2026', fins: '2026-12-27', actes: [] }), /setmana\.json: «del»/);
  assert.throws(() => web([], { del: '2026-12-21', fins: '2026-12-27', actes: ['quefas:a'] }), /ha de portar «id»/);
});

test("l'edició que hi ha al dipòsit és vàlida", () => { llegeixEdicio(ARREL); });

test('les recomanacions giren en dilluns', () => {
  assert.strictEqual(setmana('2026-12-20') + 1, setmana('2026-12-21'));
  assert.strictEqual(setmana('2026-12-21'), setmana('2026-12-27'));
});

test("S11: qui organitza és una entitat, mai una persona de contacte", () => {
  const fila = (associacio) => quefas.interpreta(JSON.stringify([{ id: 'a', titol: 'T', estat: 'publicat', data_inici: '2026-12-30', municipi: 'Ceret', associacio }]), AVUI)[0].organitza || undefined;
  assert.strictEqual(fila('Aire Nou de Bao'), 'Aire Nou de Bao');
  assert.strictEqual(fila('Contacter Monsieur DUPONT Jean'), undefined);
  assert.strictEqual(fila('Madame Durand'), undefined);
});

test("el kit porta el post, el WhatsApp, els cartells al carrusel i cap missatge privat", () => {
  const elements = [acte('rifla', { titol: 'Rifla', organitza: 'Aire Nou de Bao', hora: '20:30', imatge: 'imatges/a.jpg', pagina: '/acte/rifla/' }), acte('cantada', { titol: 'Cantada', poble: '66136', pagina: '/acte/cantada/' })];
  const edicio = { del: '2026-12-21', fins: '2026-12-27', intro_ca: 'Hola', intro_fr: 'Salut', actes: [{ id: 'quefas:rifla', ca: 'Perquè sí', fr: 'Parce que' }] };
  const s = fesSetmana({ avui: AVUI, pobles: POBLES, elements, edicio });
  const kit = fesKit({ setmana: s, pobles: POBLES });
  assert.ok(kit.text.includes(`${WEB}/setmana/`) && kit.text.includes('Parce que') && kit.text.includes('mercredi 23'));
  assert.ok(kit.text.includes('Ho organitza Aire Nou de Bao\n') && kit.text.includes('no etiquetis cap compte') && !kit.text.includes('Per a les entitats'));
  assert.strictEqual(perAlCarrusel('https://res.cloudinary.com/x/image/upload/w_600,h_800,c_limit/v1/a.webp'), 'https://res.cloudinary.com/x/image/upload/w_1080,h_1350,c_pad,b_white,q_85,f_jpg/v1/a.webp');
  assert.ok(!fesKit({ setmana: s, pobles: POBLES, senseWeb: true }).text.includes(WEB));
});

test('el post esmenta només qui organitza, un cop per compte, i el web no ho porta (D-62)', () => {
  const elements = [acte('a', { organitza: 'Gegants', pagina: '/acte/a/' }), acte('b', { pagina: '/acte/b/' }), acte('c', { pagina: '/acte/c/' })];
  const edicio = { del: '2026-12-21', fins: '2026-12-27', actes: [{ id: 'quefas:a', instagram: 'gegants.elna' }, { id: 'quefas:b', organitza: 'Gegants', instagram: 'gegants.elna' }, { id: 'quefas:c', instagram: 'sense_entitat' }] };
  const { text } = fesKit({ setmana: fesSetmana({ avui: AVUI, pobles: POBLES, elements, edicio }), pobles: POBLES });
  const [post, muse] = text.split('## Per a Muse');
  assert.strictEqual(post.split('@gegants.elna').length - 1, 1);
  assert.strictEqual(post.split('Ho organitza Gegants').length - 1, 2);
  assert.ok(post.includes('Organisé par Gegants\n') && muse.includes('només aquest compte: @gegants.elna.') && !text.includes('sense_entitat'));
  assert.ok(!web([acte('a')], edicio)('setmana/index.html').includes('gegants.elna'));
});

test('un compte d’Instagram mal escrit atura la construcció (D-62)', () => {
  for (const instagram of ['@gegants', 'https://www.instagram.com/gegants/', 'Gegants', 'gegants.', 'a b']) {
    assert.throws(() => web([acte('a')], { del: '2026-12-21', fins: '2026-12-27', actes: [{ id: 'quefas:a', instagram }] }), /instagram/, instagram);
  }
});

test("la frase de l'edició és per al post, no surt a la pàgina de la setmana (D-30)", () => {
  const edicio = { del: '2026-12-21', fins: '2026-12-27', intro_ca: 'Frase del post', intro_fr: 'Phrase du post', actes: [{ id: 'quefas:a', ca: 'Perquè sí', fr: 'Parce que' }] };
  const pagina = web([acte('a')], edicio)('setmana/index.html');
  assert.ok(pagina.includes('Perquè sí') && !pagina.includes('Frase del post') && !pagina.includes('Phrase du post'));
});

test('els textos del web escriuen «Catalunya del Nord» (D-31)', () => {
  const pagina = web([acte('a')]);
  assert.ok(pagina('index.html').includes('Catalunya del Nord viva')); // la portada també porta títols del blog, que no es toquen
  for (const r of ['setmana/index.html', 'agenda/index.html', 'qui-sem/index.html', 'acte/a/index.html']) assert.ok(pagina(r).includes('Catalunya del Nord') && !pagina(r).includes('Catalunya Nord'), r);
});

test('mentre és una mostra, cap pàgina no surt als cercadors i no hi ha sitemap (D-29)', () => {
  const mostra = web([acte('a')], null, false);
  for (const r of ['index.html', 'setmana/index.html', 'acte/a/index.html', 'poble/ceret/index.html', '404.html']) assert.ok(mostra(r).includes('content="noindex"'), r);
  assert.throws(() => mostra('sitemap.xml'), /ENOENT/);
  assert.ok(!web([acte('a')])('index.html').includes('noindex'));
});

test('D-59: el crèdit de la foto, a la pàgina de l\'acte, a la targeta i al post; mai sense la foto', () => {
  const credit = { credit: 'Vila <i>', credit_font: 'La font (Licence Ouverte 2.0), 17/09/2026' };
  const pagina = web([acte('amb', { ...credit, imatge: 'imatges/0123456789abcdef.jpg' }), acte('sense', { ...credit, titol: 'Un altre', imatge: 'imatges/ffffffffffffffff.jpg' })]);
  assert.ok(pagina('acte/amb/index.html').includes('Foto · Photo © Vila &lt;i&gt;. Font · Source : La font (Licence Ouverte 2.0), 17/09/2026'));
  assert.ok(pagina('poble/ceret/index.html').includes('<span class="credit">Foto · Photo © Vila &lt;i&gt;</span>'));
  assert.ok(!pagina('acte/sense/index.html').includes('Foto · Photo'));
  const e = acte('amb', { titol: 'Visita', credit: 'Vila', credit_font: 'La font', pagina: '/acte/amb/' });
  const s = fesSetmana({ avui: AVUI, pobles: POBLES, elements: [e], edicio: { del: AVUI, fins: '2026-12-27', actes: [{ id: 'quefas:amb' }] } });
  assert.ok(fesKit({ setmana: s, pobles: POBLES }).text.includes('Foto · Photo «Visita» © Vila. Font · Source : La font'));
});

test('D-60: sense foto, la icona de la categoria a la pàgina de l\'acte i a la targeta; sense categoria, un calendari', () => {
  const pagina = web([acte('ball', { categoria: 'Dansa i ball', imatge: undefined }), acte('altre', { titol: 'Un altre', categoria: undefined, imatge: undefined })]);
  const icona = iconaDe(acte('ball', { categoria: 'Dansa i ball' })).linia;
  assert.ok(pagina('acte/ball/index.html').includes(icona) && pagina('poble/ceret/index.html').includes(icona));
  const calendari = iconaDe(acte('altre', { categoria: undefined }));
  assert.ok(pagina('acte/altre/index.html').includes(calendari.linia));
  const categories = ['Música', 'Teatre', 'Dansa i ball', 'Conferència', 'Exposició', 'Mercat', 'Cinema', 'Taller', 'Activitat infantil',
    'Patrimoni i tradicions', 'Concentració', 'Esports', 'Vida associativa'];
  assert.strictEqual(new Set(categories.map((categoria) => iconaDe(acte('a', { categoria })).linia)).size, 13);
  for (const categoria of ['Nova', 'constructor']) assert.strictEqual(iconaDe(acte('a', { categoria })), calendari);
  assert.strictEqual(iconaDe({ font: 'GuiaCatNord', categoria: 'Mercat' }), null);
});

test('un acte passat conserva la pàgina, ho diu, i no surt ni al sitemap ni al mapa (D-45)', () => {
  const passats = [
    acte('vell', { titol: '<b>Rifa</b>', data_inici: '2026-12-01', poble: '66049' }),
    acte('repetit', { titol: 'El vell', data_inici: '2026-12-01' }),
    acte('Repetit', { titol: 'Mateixa adreça', data_inici: '2026-12-01' }),
  ];
  const desa = (t) => fs.writeFileSync(path.join(t, 'dades', 'passats.json'), JSON.stringify({ elements: passats }));
  const llegeix = web([acte('repetit', { titol: 'El nou' })], null, true, desa);
  const vell = llegeix('acte/vell/index.html');
  assert.ok(vell.includes('Ja ha passat') && vell.includes('href="/poble/ceret/"') && vell.includes('href="/setmana/"'));
  assert.ok(!vell.includes('acte.ics') && !vell.includes('wa.me') && !vell.includes('<b>Rifa'));
  assert.throws(() => llegeix('acte/vell/acte.ics'), /ENOENT/);
  for (const r of ['sitemap.xml', 'portal/dades.json', 'activitats/index.html', 'poble/ceret/index.html']) assert.ok(!llegeix(r).includes('vell/'), r);
  assert.ok(llegeix('acte/repetit/index.html').includes('El nou'));
});

test('dos actes amb el mateix nom tenen títols diferents, i la descripció no parteix cap paraula', () => {
  const llegeix = web([acte('a', { titol: 'Donació de sang' }), acte('b', { titol: 'Donació de sang', data_inici: '2026-12-30', descripcio_ca: 'paraula '.repeat(60) })]);
  assert.ok(llegeix('acte/a/index.html').includes('<title>Donació de sang · Ceret · 23 de desembre de 2026 · CLM</title>'));
  assert.match(llegeix('acte/b/index.html'), /<meta name="description" content="[^"]*paraula…">/);
});
