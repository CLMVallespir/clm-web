'use strict';
// Construeix el web en una carpeta temporal, amb articles de mostra, i el revisa
// com ho faria un visitant: totes les pàgines hi són, res no ve de fora.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { construeix, dataLlegible } = require('../eines/construeix');
const { revisa } = require('../eines/revisa-web');
const { informa } = require('../eines/informa');
const { copiaProjecte } = require('./mostra/projecte');

const tmp = copiaProjecte();
const sortida = path.join(tmp, '_site');
const resultat = construeix({ arrel: tmp, sortida });

test('es fan totes les pàgines', () => {
  assert.strictEqual(resultat.articles, 3);
  for (const r of ['index.html', 'qui-sem/index.html', 'tele/index.html', 'mm/index.html', 'agenda/index.html', 'setmana/index.html', 'associacio/index.html', 'blog/index.html', '404.html']) {
    assert.ok(fs.existsSync(path.join(sortida, r)), r);
  }
});

test('S5, S7: el web construït passa la revisió, i cada enllaç i cada imatge existeixen', () => {
  const { pagines, errors, morts, avisos } = revisa(sortida);
  assert.ok(pagines > 230); // una per poble, i les altres
  assert.deepStrictEqual([errors, morts, avisos], [[], [], []]);
});

test('les mencions legals porten el que la llei demana, i hi ha un enllaç al peu de cada pàgina (D-58)', () => {
  const legal = fs.readFileSync(path.join(sortida, 'mencions-legals', 'index.html'), 'utf8');
  for (const dada of [/Directeur de la publication<\/h3>\s*<p>Miquel Rodrigues/, /GitHub, Inc\., 88 Colin/, /W661007263/, /mailto:contacte@clm\.cat/]) assert.match(legal, dada);
  for (const r of ['index.html', 'qui-sem/index.html', 'blog/index.html', '404.html']) {
    assert.match(fs.readFileSync(path.join(sortida, r), 'utf8'), /<footer[^]*href="\/mencions-legals\/"/, r);
  }
});

const TRAMPES = {
  'falta la política de contingut': (h) => h.replace("default-src 'self'", ''),
  'carrega un recurs de fora': (h) => h.replace('</main>', '<img src="https://dolent.example/a.jpg"></main>'),
  'un script que no és del web': (h) => h.replace('</main>', '<script>alert(1)</script></main>'),
  'un script que no és del web, ni com a mòdul': (h) => h.replace('</main>', '<script type="module">alert(1)</script></main>'),
  'codi o estil en línia': (h) => h.replace('</main>', '<p onclick="alert(1)">x</p></main>'),
  'un atribut sense cometes dobles': (h) => h.replace('</main>', "<a href='javascript:alert(1)'>x</a></main>"),
  'enllaç no permès': (h) => h.replace('</main>', '<a href="http://dolent.example/">x</a></main>'),
  'falta la imatge': (h) => h.replace('</main>', '<img src="/img/no-hi-es.jpg"></main>'),
  'enllaç mort': (h) => h.replace('</main>', '<a href="/blog/no-hi-es/">x</a></main>'),
  'enllaç mort, /blog/%': (h) => h.replace('</main>', '<a href="/blog/%/">x</a></main>'),
};
/** El web amb un sol canvi a la pàgina «Qui sem». */
function revisaAmb(canvia) {
  const f = path.join(sortida, 'qui-sem', 'index.html');
  const bo = fs.readFileSync(f, 'utf8');
  const dolent = canvia(bo);
  assert.notStrictEqual(dolent, bo);
  try { fs.writeFileSync(f, dolent); return revisa(sortida); } finally { fs.writeFileSync(f, bo); }
}
test('la revisió del web ho veu: un fitxer que podria executar codi', () => {
  const f = path.join(sortida, 'img', 'x.svg');
  try { fs.writeFileSync(f, '<svg onload="alert(1)"/>'); assert.match(revisa(sortida).errors.join(), /x\.svg: tipus de fitxer no previst/); } finally { fs.rmSync(f); }
});
for (const [motiu, canvia] of Object.entries(TRAMPES)) {
  test(`la revisió del web ho veu: ${motiu}`, () => {
    const { errors, morts } = revisaAmb(canvia);
    const vistos = [...errors, ...morts];
    assert.strictEqual(vistos.length, 1, vistos.join('\n'));
    assert.strictEqual(morts.length, /mort|imatge/.test(motiu) ? 1 : 0); // només S5 i S7 aturen la nit
    assert.ok(vistos[0].startsWith('qui-sem/index.html') && vistos[0].includes(motiu.replace(', ni com a mòdul', '')), vistos[0]);
  });
}

test('un enllaç cap a un acte que ja no hi és s\'avisa i no atura res', () => {
  const { errors, morts, avisos } = revisaAmb((h) => h.replace('</main>', '<a href="/acte/ja-no-hi-es/">x</a></main>'));
  assert.deepStrictEqual([errors, morts, avisos], [[], [], ['qui-sem/index.html: enllaç mort, /acte/ja-no-hi-es/']]);
});

test('els errors coneguts del web Framer no tornen a les pàgines nostres', () => {
  const htmls = fs.readdirSync(sortida, { recursive: true }).filter((f) => f.endsWith('.html'));
  const tot = htmls.map((f) => fs.readFileSync(path.join(sortida, f), 'utf8')).join('\n');
  for (const error of ['My Framer Site', 'Membres CML', 'llenga ', 'Prats-de-Molló-la-Preste', '18/04/22', 'framerusercontent', 'continuitat']) {
    assert.ok(!tot.includes(error), `torna a sortir «${error}»`);
  }
});

test('les adreces antigues del blog redirigeixen', () => {
  const f = path.join(sortida, 'blog', 'adreça-antiga-amb-accents-à', 'index.html');
  assert.ok(fs.readFileSync(f, 'utf8').includes('url=/blog/article-de-mostra/'));
});

test('D-33: l\'adreça antiga del portal porta a la portada', () => {
  assert.ok(fs.readFileSync(path.join(sortida, 'catalunya-nord-viva', 'index.html'), 'utf8').includes('url=/"'));
});

test('dates en català i en francès', () => {
  assert.strictEqual(dataLlegible('2026-06-12', 'ca'), '12 de juny de 2026');
  assert.strictEqual(dataLlegible('2026-04-03', 'ca'), "3 d'abril de 2026");
  assert.strictEqual(dataLlegible('2026-03-17', 'fr'), '17 mars 2026');
});

test('un article mal fet s\'aparta, es diu quin és i la resta es publica (D-50)', () => {
  const t = copiaProjecte();
  const s = path.join(t, '_site');
  const dolents = {
    'a-data.md': ['---\ntitol: "T"\nautor: "X"\ndata: 12/06/2026\n---\nText', /^a-data\.md: la data/],
    'b-enllac.md': ['---\ntitol: "T"\nautor: "X"\ndata: 2026-06-12\noriginal: "javascript:alert(1)"\n---\nText', /^b-enllac\.md: l'enllaç original/],
    'c-ratlles.md': ['---\ntitol: "T"\nresum: Un resum\n  en dues ratlles\nautor: "X"\ndata: 2026-06-12\n---\nText', /^c-ratlles\.md: línia 4/],
    'd-buit.md': ['', /^d-buit\.md: falta el bloc/],
  };
  for (const [nom, [text]] of Object.entries(dolents)) fs.writeFileSync(path.join(t, 'content', 'blog', nom), text);
  const r = construeix({ arrel: t, sortida: s });
  assert.strictEqual(r.articles, 3);
  assert.strictEqual(r.apartats.length, 4);
  Object.values(dolents).forEach(([, motiu], i) => assert.match(r.apartats[i], motiu));
  assert.ok(fs.existsSync(path.join(s, 'blog', 'article-de-mostra', 'index.html')));
  assert.ok(!fs.existsSync(path.join(s, 'blog', 'a-data')));
  assert.deepStrictEqual(revisa(s).errors.concat(revisa(s).morts), []);
});

test('l\'avís surt al resum en una sola línia, sense res que GitHub pugui executar', () => {
  const t = copiaProjecte();
  const env = { GITHUB_STEP_SUMMARY: path.join(t, 'resum'), GITHUB_OUTPUT: path.join(t, 'sortida') };
  const { log } = console;
  console.log = () => {};
  try { informa('articles', 'Apartats', ['x.md: <img src=x>\n::error::[a](b)'], env); informa('morts', 'Morts', [], env); } finally { console.log = log; }
  assert.strictEqual(fs.readFileSync(env.GITHUB_OUTPUT, 'utf8'), 'articles=1\n');
  const linies = fs.readFileSync(env.GITHUB_STEP_SUMMARY, 'utf8').trim().split('\n');
  assert.strictEqual(linies.length, 3);
  assert.ok(linies[2].startsWith('- x.md') && !/[<>[\]]/.test(linies[2]), linies[2]);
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
