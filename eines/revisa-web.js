// ---------------------------------------------------------------------------
// REVISA-WEB — mira el web ja construït com ho faria un visitant
//
//   node eines/revisa-web.js              -> revisa _site/, després de construeix.js
//   node eines/revisa-web.js --estricte   -> i falla també per un enllaç mort
//
// Les proves (proves/) jutgen el codi amb articles de mostra; això jutja el web
// de debò, amb els articles i les dades del dia (D-49):
//   S5  cada pàgina porta la política de contingut i no carrega res de fora
//       i no conté cap codi que no sigui un fitxer .js del web, ni cap fitxer
//       d'un tipus que no esperem (un .svg o un .htm podrien executar codi)
//   S7  cada enllaç és https:, del web o el correu de contacte
//       cada imatge i cada pàgina citades existeixen
// Els dos criteris de seguretat (S5, S7) aturen sempre la publicació. Un enllaç o
// una imatge que no hi són, només a la pull request; a la nit es publica i s'avisa
// (D-50).
// Un enllaç mort cap a un acte només s'avisa: les pàgines dels actes venen de
// les fonts i un dia desapareixen, i això no ha d'aturar cap publicació.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { informa } = require('./informa');

const TIPUS = /\.(html|css|js|json|ics|txt|xml|jpg|jpeg|png|webp|woff2)$/;
const ETIQUETES = /<[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>/gi;
const SCRIPT = /^<script (src="\/[a-z-]+\.js"( defer)?|type="application\/ld\+json")>$/;

/** Què té de dolent una etiqueta, o ''. Els valors, sempre entre cometes dobles: les altres regles compten amb això. */
function codiAmagat(etiqueta) {
  const nua = etiqueta.replace(/"[^"]*"/g, '""');
  if (/=(?!"")/.test(nua)) return 'un atribut sense cometes dobles';
  if (/\s(on\w+|style|srcdoc)=/i.test(nua) || /^<style/i.test(nua)) return 'codi o estil en línia';
  if (/^<script/i.test(nua) && !SCRIPT.test(etiqueta)) return 'un script que no és del web';
  return '';
}

function revisa(sortida) {
  const errors = [];
  const morts = [];
  const avisos = [];
  const fitxers = fs.readdirSync(sortida, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(sortida, path.join(f.parentPath, f.name)));
  for (const f of fitxers) if (!TIPUS.test(f)) errors.push(`${f}: tipus de fitxer no previst (S5)`);
  const pagines = fitxers.filter((f) => f.endsWith('.html'));
  for (const f of pagines) {
    const html = fs.readFileSync(path.join(sortida, f), 'utf8');
    const troba = (regla) => [...html.matchAll(regla)].map((m) => m[1] || m[2]);

    if (!html.includes('http-equiv="refresh"')) { // una redirecció no carrega cap recurs
      if (!html.includes("default-src 'self'")) errors.push(`${f}: falta la política de contingut (S5)`);
      for (const u of troba(/\s(?:src|srcset)="([^"]*)"|<link(?![^>]*rel="(?:canonical|alternate)")[^>]+href="(https?:[^"]*)"/g)) {
        if (/^(https?:)?\/\//.test(u)) errors.push(`${f}: carrega un recurs de fora, ${u} (S5)`);
      }
    }
    for (const mal of new Set((html.match(ETIQUETES) || []).map(codiAmagat).filter(Boolean))) errors.push(`${f}: ${mal} (S5)`);
    for (const href of troba(/<a [^>]*href="([^"]*)"/g)) {
      if (!/^(https:\/\/|\/(?!\/)|#|mailto:contacte@clm\.cat$)/.test(href)) errors.push(`${f}: enllaç no permès, ${href} (S7)`);
    }
    for (const src of troba(/src="(\/img\/[^"]+)"/g)) {
      if (!fs.existsSync(path.join(sortida, src))) morts.push(`${f}: falta la imatge ${src}`);
    }
    for (const href of troba(/<a [^>]*href="(\/(?!\/)[^"#]*)/g)) {
      if (existeix(sortida, href)) continue;
      (href.startsWith('/acte/') ? avisos : morts).push(`${f}: enllaç mort, ${href}`);
    }
  }
  return { pagines: pagines.length, errors, morts, avisos };
}

function existeix(sortida, href) {
  let ruta;
  try { ruta = decodeURIComponent(href.split('?')[0]); } catch { return false; } // «%» mal escrit
  return fs.existsSync(path.join(sortida, ruta, ruta.endsWith('/') ? 'index.html' : ''));
}

if (require.main === module) {
  const { pagines, errors, morts, avisos } = revisa(path.join(__dirname, '..', '_site'));
  for (const a of avisos) console.log(`Avís: ${a}`);
  informa('morts', 'Enllaços morts i imatges que falten', morts);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  if (morts.length && process.argv.includes('--estricte')) process.exit(1);
  console.log(`Web revisat: ${pagines} pàgines, ${morts.length} enllaços morts o imatges que falten.`);
}

module.exports = { revisa };
