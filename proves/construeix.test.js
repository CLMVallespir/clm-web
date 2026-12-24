'use strict';
// Construeix el web de debò en una carpeta temporal i el revisa com ho faria
// un visitant: totes les pàgines hi són, res no ve de fora, cap error conegut.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { construeix, dataLlegible } = require('../eines/construeix');

const ARREL = path.join(__dirname, '..');

function copiaProjecte() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-'));
  for (const d of ['web', 'content']) fs.cpSync(path.join(ARREL, d), path.join(tmp, d), { recursive: true });
  return tmp;
}

function htmls(carpeta) {
  return fs.readdirSync(carpeta, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => path.join(carpeta, f));
}

const tmp = copiaProjecte();
const sortida = path.join(tmp, '_site');
const resultat = construeix({ arrel: tmp, sortida });
const pagines = htmls(sortida);

test('es fan totes les pàgines', () => {
  assert.ok(resultat.articles >= 11);
  for (const r of ['index.html', 'qui-sem/index.html', 'tele/index.html', 'mm/index.html', 'agenda/index.html', 'setmana/index.html', 'associacio/index.html', 'blog/index.html', '404.html']) {
    assert.ok(fs.existsSync(path.join(sortida, r)), r);
  }
});

test('S5: cada pàgina duu la política de contingut i no carrega res de fora', () => {
  for (const f of pagines) {
    const html = fs.readFileSync(f, 'utf8');
    if (html.includes('http-equiv="refresh"')) continue; // redireccions: cap recurs
    assert.ok(html.includes("default-src 'self'"), `${f}: falta la CSP`);
    const fora = [...html.matchAll(/\s(?:src|srcset)="([^"]*)"|<link(?![^>]*rel="(?:canonical|alternate)")[^>]+href="(https?:[^"]*)"/g)].map((m) => m[1] || m[2]).filter((u) => /^(https?:)?\/\//.test(u));
    assert.deepStrictEqual(fora, [], `${f} carrega recursos de fora`);
    assert.ok(!/\sstyle="|<style|<script>(?!<\/script>)/.test(html.replace(/<script src="[^"]+"( defer)?><\/script>/g, '')), `${f}: codi o estil en línia`);
  }
});

test('S7: tots els enllaços són https:, del web o el correu de contacte', () => {
  for (const f of pagines) {
    for (const [, href] of fs.readFileSync(f, 'utf8').matchAll(/<a [^>]*href="([^"]*)"/g)) {
      assert.ok(/^(https:\/\/|\/(?!\/)|#|mailto:contacte@clm\.cat$)/.test(href), `${f}: enllaç ${href}`);
    }
  }
});

test('cada imatge citada existeix', () => {
  for (const f of pagines) {
    for (const [, src] of fs.readFileSync(f, 'utf8').matchAll(/src="(\/img\/[^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(sortida, src)), `${f}: falta ${src}`);
    }
  }
});

test('cada enllaç intern porta a una pàgina que existeix', () => {
  for (const f of pagines) {
    for (const [, href] of fs.readFileSync(f, 'utf8').matchAll(/<a [^>]*href="(\/[^"#]*)/g)) {
      const desti = path.join(sortida, decodeURIComponent(href));
      assert.ok(fs.existsSync(href.endsWith('/') ? path.join(desti, 'index.html') : desti), `${f}: enllaç mort ${href}`);
    }
  }
});

test('els errors coneguts del web Framer no hi tornen', () => {
  const tot = pagines.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  for (const error of ['My Framer Site', 'Membres CML', 'llenga ', 'Prats-de-Molló-la-Preste', '18/04/22', 'framerusercontent', 'continuitat']) {
    assert.ok(!tot.includes(error), `torna a sortir «${error}»`);
  }
});

test('les adreces antigues del blog redirigeixen', () => {
  const f = path.join(sortida, 'blog', 'memòria-d-activitats-2024-2025', 'index.html');
  assert.ok(fs.readFileSync(f, 'utf8').includes('url=/blog/memoria-d-activitats-2024-2025/'));
});

test('D-33: l\'adreça antiga del portal porta a la portada', () => {
  assert.ok(fs.readFileSync(path.join(sortida, 'catalunya-nord-viva', 'index.html'), 'utf8').includes('url=/"'));
});

test('dates en català i en francès', () => {
  assert.strictEqual(dataLlegible('2026-06-12', 'ca'), '12 de juny de 2026');
  assert.strictEqual(dataLlegible('2026-04-03', 'ca'), "3 d'abril de 2026");
  assert.strictEqual(dataLlegible('2026-03-17', 'fr'), '17 mars 2026');
});

test('un article mal fet atura la construcció i diu quin és', () => {
  const t = copiaProjecte();
  fs.writeFileSync(path.join(t, 'content', 'blog', 'trampa.md'), '---\ntitol: "<script>x</script>"\nautor: "X"\ndata: 12/06/2026\n---\nText');
  assert.throws(() => construeix({ arrel: t, sortida: path.join(t, '_site') }), /trampa\.md: la data/);
  fs.writeFileSync(path.join(t, 'content', 'blog', 'trampa.md'), '---\ntitol: "T"\nautor: "X"\ndata: 2026-06-12\noriginal: "javascript:alert(1)"\n---\nText');
  assert.throws(() => construeix({ arrel: t, sortida: path.join(t, '_site') }), /trampa\.md: l'enllaç original/);
});

test('S6: un títol amb HTML surt com a text', () => {
  const t = copiaProjecte();
  fs.writeFileSync(path.join(t, 'content', 'blog', 'trampa.md'), '---\ntitol: "<img src=x onerror=alert(1)>"\nautor: "X"\ndata: 2026-06-12\n---\nText');
  construeix({ arrel: t, sortida: path.join(t, '_site') });
  const html = fs.readFileSync(path.join(t, '_site', 'blog', 'trampa', 'index.html'), 'utf8');
  assert.ok(!html.includes('<img src=x'), 'el títol s\'ha pintat com a HTML');
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
});

test('un article amb data futura no surt fins al seu dia', () => {
  const t = copiaProjecte();
  fs.writeFileSync(path.join(t, 'content', 'blog', 'dema.md'), '---\ntitol: "Article de demà"\nautor: "X"\ndata: 2030-01-12\n---\nText');
  const s = path.join(t, '_site');
  const surt = () => fs.existsSync(path.join(s, 'blog', 'dema')) || fs.readFileSync(path.join(s, 'blog', 'index.html'), 'utf8').includes('Article de demà');
  construeix({ arrel: t, sortida: s, avui: '2030-01-11' });
  assert.ok(!surt(), 'ha sortit abans d\'hora');
  construeix({ arrel: t, sortida: s, avui: '2030-01-12' });
  assert.ok(surt(), 'no ha sortit el seu dia');
});
