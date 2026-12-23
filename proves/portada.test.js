'use strict';
// La portada feta a la construcció: menú, prestatges i fonts (D-33, D-34).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { construeix } = require('../eines/construeix');

const ARREL = path.join(__dirname, '..');
const AVUI = '2026-12-21';
const video = (id, mes = {}) => ({ id: `tvallespir:${id}`, capa: 'memoria', font: 'TVallespir', titol: `Vídeo ${id}`, data_inici: '2026-12-01', url: 'https://www.youtube.com/watch?v=abcdefghijk', ...mes });

function web(elements, canvia) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-portada-'));
  for (const d of ['web', 'content']) fs.cpSync(path.join(ARREL, d), path.join(t, d), { recursive: true });
  if (canvia) {
    const f = path.join(t, 'web', 'pagines.json');
    const p = JSON.parse(fs.readFileSync(f, 'utf8')); canvia(p); fs.writeFileSync(f, JSON.stringify(p));
  }
  fs.mkdirSync(path.join(t, 'dades'));
  fs.writeFileSync(path.join(t, 'dades', 'elements.json'), JSON.stringify({ elements }));
  construeix({ arrel: t, sortida: path.join(t, '_site'), avui: AVUI });
  return (r) => fs.readFileSync(path.join(t, '_site', r), 'utf8');
}
const part = (html, etiqueta) => new RegExp(`<${etiqueta}[ >][\\s\\S]*?</${etiqueta}>`).exec(html)[0];

test('la portada s\'obre amb el nom català sense «del Vallespir»; el nom legal és al peu', () => {
  const html = web([video('a')])('index.html');
  assert.match(part(html, 'h1'), />Cultures, Llengües i Memòries</);
  assert.ok(!part(html, 'header').includes('del Vallespir'));
  assert.ok(part(html, 'footer').includes('Cultures, Llengües i Memòries del Vallespir'));
});

test('el menú porta quatre entrades i diu on som, també dins un grup', () => {
  const llegeix = web([video('a')]);
  const menu = (r) => part(llegeix(r), 'nav');
  assert.strictEqual((menu('index.html').match(/<summary/g) || []).length, 2);
  assert.match(menu('index.html'), /href="\/" aria-current="page"/);
  assert.match(menu('poble/ceret/index.html'), /href="\/" aria-current="true"/); // un poble és dins el portal
  assert.match(menu('tele/index.html'), /<summary aria-current="true">[\s\S]*projectes[\s\S]*href="\/tele\/" aria-current="page"/);
  const germanes = llegeix('blog/index.html').split('class="seccio"')[1].split('</nav>')[0];
  for (const p of ['/associacio/', '/blog/', '/qui-sem/']) assert.ok(germanes.includes(`href="${p}"`), p);
  assert.ok(!llegeix('index.html').includes('class="seccio"'));
});

test('una adreça del menú que no és cap pàgina atura la construcció', () => {
  assert.throws(() => web([], (p) => { p.menu[1].pagina = '/setmanes/'; }), /\/setmanes\//);
});

test('S6: un títol amb HTML no surt de la targeta ni de data-previa', () => {
  const html = web([video('x', { titol: '"><img src=x onerror=alert(1)>', descripcio_ca: "' onclick='alert(2)" })])('index.html');
  assert.ok(!html.includes('<img src=x'));
  const previa = /data-previa="([^"]*)"/.exec(html)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  assert.strictEqual(JSON.parse(previa).titol, '"><img src=x onerror=alert(1)>');
});

test('els prestatges: el més recent primer, cap data futura, i cap fila buida', () => {
  const html = web([video('vell', { data_inici: '2026-01-01' }), video('nou'), video('fals', { data_inici: '2027-08-13' })])('index.html');
  const fila = html.split('prestatge-videos')[1].split('</section>')[0];
  assert.ok(fila.indexOf('Vídeo nou') < fila.indexOf('Vídeo vell') && !fila.includes('Vídeo fals'));
  assert.ok(!html.includes('prestatge-musica') && !html.includes('prestatge-actualitat')); // fonts sense res
  assert.ok(html.includes('prestatge-associacio')); // els articles del blog hi són sempre
});

test('les fonts del portal diuen què hi aporta cadascuna; els vídeos llargs també són a «Per mirar»', () => {
  const html = web([video('a'), video('b'), video('llarg', { capa: 'podcasts' })])('index.html');
  assert.ok(html.split('prestatge-videos')[1].split('</section>')[0].includes('Vídeo llarg'));
  const fonts = html.split('class="fonts"')[1].split('</ul>')[0];
  assert.match(fonts, /href="\/tele\/">TVallespir<[\s\S]*href="\/#memoria"><b>2<\/b>[\s\S]*href="\/#podcasts"><b>1<\/b>/);
  assert.ok(!fonts.includes('Ràdio Arrels') && !fonts.includes('OPLC'));
});
