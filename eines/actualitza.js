// ---------------------------------------------------------------------------
// ACTUALITZA — llegeix totes les fonts i deixa les dades a punt per al web
//
//   node eines/actualitza.js     (cada nit, des de .github/workflows/actualitza.yml)
//
// Per a cada font: llegeix -> valida -> aplica lloc/validacions.json -> desa
// dades/<font>.json. Si una font falla, es conserven les dades de l'última
// lectura bona i la publicació continua (S9); l'error queda a dades/estat.json
// i surt com a avís a GitHub.
// Al final: miniatures locals (eines/imatges.js) i dades/elements.json, la
// llista única que farà servir el portal.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { FONTS, TOPONIMIA } = require('../fonts-dades');
const { aplicaValidacio } = require('../lloc/poble');
const { posaMiniatures } = require('./imatges');

const ARREL = path.join(__dirname, '..');

// Les fonts que no es publiquen de moment: «espera: true» a fonts-dades/index.js.
const EN_ESPERA = [...FONTS, TOPONIMIA].filter((f) => f.espera).map((f) => f.nom);

const llegeixJson = (f, perDefecte) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return perDefecte; }
};

/** L'estat d'una font després d'una lectura; oblida si abans era en espera. */
function nouEstat(anterior, canvis) {
  const { en_espera, ...resta } = anterior || {};
  return { ...resta, ...canvis };
}
const desaJson = (f, dades) => fs.writeFileSync(f, JSON.stringify(dades, null, 1) + '\n');

async function actualitza({ arrel = ARREL, fonts = FONTS, enEspera = EN_ESPERA, avui = new Date().toISOString().slice(0, 10), toponimia = TOPONIMIA.llegeix, baixaImatge } = {}) {
  const dades = path.join(arrel, 'dades');
  fs.mkdirSync(dades, { recursive: true });
  const validacions = llegeixJson(path.join(arrel, 'lloc', 'validacions.json'), { validacions: {} }).validacions;
  const estat = llegeixJson(path.join(dades, 'estat.json'), {});
  const ara = new Date().toISOString();
  const tots = [];

  for (const font of fonts) {
    const fitxer = path.join(dades, `${font.nom}.json`);
    if (enEspera.includes(font.nom)) {
      fs.rmSync(fitxer, { force: true });
      estat[font.nom] = { en_espera: true };
      continue;
    }
    const anterior = llegeixJson(fitxer, null);
    try {
      let elements = await font.llegeix({ avui });
      if (font.acumula && anterior) {
        const junts = new Map(anterior.elements.map((e) => [e.id, e]));
        for (const e of elements) junts.set(e.id, e);
        elements = [...junts.values()];
      }
      if (font.neteja) elements = elements.map(font.neteja);
      desaJson(fitxer, { font: font.nom, llegit: ara, elements });
      estat[font.nom] = nouEstat(estat[font.nom], { darrera_lectura_bona: ara, elements: elements.length, error: '' });
    } catch (e) {
      estat[font.nom] = nouEstat(estat[font.nom], { error: String(e.message).slice(0, 300), data_error: ara });
      console.log(`::warning title=Font ${font.nom}::${String(e.message).slice(0, 300)} (es conserven les dades del ${anterior ? anterior.llegit.slice(0, 10) : 'cap dia: no n\'hi ha'})`);
    }
    const actual = llegeixJson(fitxer, null);
    // també si avui la lectura ha fallat i es fan servir les dades desades
    if (actual) tots.push(...(font.neteja ? actual.elements.map(font.neteja) : actual.elements));
  }

  // Noms i gentilicis de cada poble (OPLC), amb la mateixa regla S9.
  if (enEspera.includes('toponimia')) {
    fs.rmSync(path.join(dades, 'toponimia.json'), { force: true });
    estat.toponimia = { en_espera: true };
  } else {
    try {
      desaJson(path.join(dades, 'toponimia.json'), await toponimia());
      estat.toponimia = { darrera_lectura_bona: ara, error: '' };
    } catch (e) {
      estat.toponimia = nouEstat(estat.toponimia, { error: String(e.message).slice(0, 300), data_error: ara });
      console.log(`::warning title=Font toponimia::${String(e.message).slice(0, 300)}`);
    }
  }

  const validats = tots.map((e) => {
    try {
      return aplicaValidacio(e, validacions);
    } catch (error) { // un codi mal escrit no atura la nit: l'element es queda «a validar»
      console.log(`::warning title=Validacions::${error.message}`);
      return e;
    }
  });
  const amb = await posaMiniatures(validats, path.join(arrel, 'imatges'), baixaImatge);
  desaJson(path.join(dades, 'elements.json'), { generat: ara, elements: amb });
  desaJson(path.join(dades, 'estat.json'), estat);
  return { elements: amb.length, estat };
}

if (require.main === module) {
  actualitza().then(({ elements, estat }) => {
    console.log(`Fet: ${elements} elements.`);
    for (const [nom, e] of Object.entries(estat)) console.log(e.en_espera ? `  ⏸ ${nom}: en espera, no es publica` : `  ${e.error ? "✗" : "✓"} ${nom}${e.error ? ": " + e.error : ` (${e.elements ?? ""})`}`);
  }).catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { actualitza };
