'use strict';
// El portal: dades netes, cap HTML venut des de les fonts, cap recurs de fora.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { construeix } = require('../eines/construeix');

const ARREL = path.join(__dirname, '..');
const CAMPS = new Set(['id', 'capa', 'font', 'titol', 'data_inici', 'data_fi', 'hora', 'periodicitat', 'categoria', 'lloc',
  'descripcio_ca', 'descripcio_fr', 'url', 'imatge', 'poble', 'comarca', 'poble_estat', 'organitza', 'pagina']);

function ambDades(elements) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-portal-'));
  for (const d of ['web', 'content']) fs.cpSync(path.join(ARREL, d), path.join(t, d), { recursive: true });
  fs.mkdirSync(path.join(t, 'dades')); fs.mkdirSync(path.join(t, 'imatges'));
  fs.writeFileSync(path.join(t, 'imatges', '0123456789abcdef.jpg'), Buffer.from([0xff, 0xd8, 0xff]));
  fs.writeFileSync(path.join(t, 'dades', 'elements.json'), JSON.stringify({ elements }));
  fs.writeFileSync(path.join(t, 'dades', 'toponimia.json'), JSON.stringify({ 66049: { nom: 'Ceret', gentilicis: 'ceretans' } }));
  construeix({ arrel: t, sortida: path.join(t, '_site') });
  return t;
}

test('el portal es fa amb mapa, dades i miniatures', () => {
  const t = ambDades([
    { id: 'a:1', capa: 'agenda', font: 'Què fas?', titol: 'Festa', data_inici: '2099-01-01', poble: '66049', poble_estat: 'font', imatge: 'imatges/0123456789abcdef.jpg' },
    { id: 'a:2', capa: 'agenda', font: 'Què fas?', titol: 'Passada', data_inici: '2001-01-01' },
    { id: 'a:3', capa: 'memoria', font: 'TVallespir', titol: 'Vídeo', imatge: 'imatges/../../secret.jpg' },
    { id: 'a:4', capa: 'memoria', font: 'TVallespir', titol: 'Sense fitxer', imatge: 'imatges/fedcba9876543210.jpg' },
  ]);
  const html = fs.readFileSync(path.join(t, '_site', 'index.html'), 'utf8');
  assert.strictEqual((html.match(/<path d="M[^"]*" data-poble=/g) || []).length, 226); // els municipis (no les icones del peu)
  assert.ok(html.includes('aria-label="Ceret"'));
  const d = JSON.parse(fs.readFileSync(path.join(t, '_site', 'portal', 'dades.json'), 'utf8'));
  assert.deepStrictEqual(d.elements.map((e) => e.id), ['a:1', 'a:3', 'a:4']); // l'acte passat no hi és
  assert.strictEqual(d.elements[1].imatge, undefined);
  assert.strictEqual(d.elements[2].imatge, undefined);
  assert.ok(fs.existsSync(path.join(t, '_site', 'imatges', '0123456789abcdef.jpg')));
  assert.deepStrictEqual(d.grups.map((g) => g.ca), ['Ahir', 'Avui', 'Demà']);
  assert.strictEqual(d.pobles['66049'].gent, 'ceretans');
  for (const e of d.elements) for (const k of Object.keys(e)) assert.ok(CAMPS.has(k), `camp no previst ${k}`);
});

test('el portal es construeix encara que no hi hagi dades (abans de la primera nit)', () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-buit-'));
  for (const d of ['web', 'content']) fs.cpSync(path.join(ARREL, d), path.join(t, d), { recursive: true });
  construeix({ arrel: t, sortida: path.join(t, '_site') });
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(t, '_site', 'portal', 'dades.json'), 'utf8')).elements, []);
});

test('S6/S10: el portal i la prèvia no fan servir HTML i només carrega YouTube sense galetes i Spotify, després d\'un clic', () => {
  const codi = ['portal.js', 'previa.js', 'portal-regles.js', 'menu.js'].map((f) => fs.readFileSync(path.join(ARREL, 'web', f), 'utf8')).join('\n').replace(/(^|\s)\/\/\s.*$/gm, '');
  for (const perill of ['.innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function', 'setAttribute(\'style']) {
    assert.ok(!codi.includes(perill), `un script del portal conté ${perill}`);
  }
  const adreces = codi.match(/https:\/\/[a-z0-9.\-]+/g) || [];
  assert.deepStrictEqual([...new Set(adreces)].sort(), ['https://open.spotify.com', 'https://www.youtube-nocookie.com']);
  // L'únic iframe del web neix dins el clic a ▶.
  assert.strictEqual(codi.split("createElement('iframe')").length, 2);
  assert.match(codi, /play\.addEventListener\('click', function \(\) \{\s*var f = document\.createElement\('iframe'\)/);
});

test('capes.json: cada capa té seccions que portal.js sap pintar', () => {
  const { grups, capes } = require('../web/capes.json');
  const codi = fs.readFileSync(path.join(ARREL, 'web', 'portal.js'), 'utf8');
  for (const c of capes) {
    assert.ok(c.k && c.ca && c.fr && grups.some((g) => g.k === c.grup) && typeof c.caduca === 'boolean' && c.unitat.length === 2, c.k);
    assert.ok(c.seccions.length > 0, c.k);
    for (const s of c.seccions) assert.ok(s.titol && codi.includes(`${s.targeta}: ${s.targeta}`), `${c.k}: ${s.targeta}`);
  }
});

test('nom francès dels pobles', () => {
  const { fitxesPobles } = require('../eines/portal');
  const p = fitxesPobles();
  assert.deepStrictEqual([p['66105'].fr, p['66136'].fr, p['66150'].fr], ['Matemale', 'Perpignan', 'Prats-de-Mollo-la-Preste']);
});
