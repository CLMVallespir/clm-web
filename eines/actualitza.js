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
const quefas = require('../fonts-dades/quefas');
const oplc = require('../fonts-dades/oplc');
const guiacatnord = require('../fonts-dades/guiacatnord');
const radioarrels = require('../fonts-dades/radioarrels');
const youtube = require('../fonts-dades/youtube');
const { aplicaValidacio } = require('../lloc/poble');
const { posaMiniatures } = require('./imatges');

const ARREL = path.join(__dirname, '..');

// nom del fitxer, funció de lectura, i si els elements s'acumulen d'una nit a l'altra
// Fonts que no es publiquen fins a l'acord escrit de reutilització. Per tornar
// a publicar-ne una, treu-la d'aquesta llista. Les seves dades desades s'esborren.
const EN_ESPERA = ['oplc-ensenyament', 'toponimia']; // OPLC (decisió del propietari, 20/12/2026)

const FONTS = [
  { nom: 'quefas', llegeix: quefas.llegeix },
  { nom: 'oplc-ensenyament', llegeix: oplc.llegeix },
  { nom: 'guiacatnord', llegeix: guiacatnord.llegeix },
  { nom: 'radioarrels-noticies', llegeix: radioarrels.llegeixNoticies },
  { nom: 'radioarrels-podcasts', llegeix: radioarrels.llegeixPodcasts, acumula: true },
  { nom: 'tvallespir', llegeix: youtube.llegeixTVallespir },
  { nom: 'singlantana', llegeix: youtube.llegeixSinglantana },
];

const llegeixJson = (f, perDefecte) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return perDefecte; }
};
const desaJson = (f, dades) => fs.writeFileSync(f, JSON.stringify(dades, null, 1) + '\n');

async function actualitza({ arrel = ARREL, fonts = FONTS, enEspera = EN_ESPERA, avui = new Date().toISOString().slice(0, 10), toponimia = oplc.llegeixToponimia, baixaImatge } = {}) {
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
      desaJson(fitxer, { font: font.nom, llegit: ara, elements });
      estat[font.nom] = { ...(estat[font.nom] || {}), darrera_lectura_bona: ara, elements: elements.length, error: '' };
    } catch (e) {
      estat[font.nom] = { ...(estat[font.nom] || {}), error: String(e.message).slice(0, 300), data_error: ara };
      console.log(`::warning title=Font ${font.nom}::${String(e.message).slice(0, 300)} (es conserven les dades del ${anterior ? anterior.llegit.slice(0, 10) : 'cap dia: no n\'hi ha'})`);
    }
    const actual = llegeixJson(fitxer, null);
    if (actual) tots.push(...actual.elements);
  }

  // Noms i gentilicis de cada poble (OPLC), amb la mateixa regla S9.
  if (enEspera.includes('toponimia')) {
    fs.rmSync(path.join(dades, 'toponimia.json'), { force: true });
    estat.toponimia = { en_espera: true };
  } else try {
    desaJson(path.join(dades, 'toponimia.json'), await toponimia());
    estat.toponimia = { darrera_lectura_bona: ara, error: '' };
  } catch (e) {
    estat.toponimia = { ...(estat.toponimia || {}), error: String(e.message).slice(0, 300), data_error: ara };
    console.log(`::warning title=Font toponimia::${String(e.message).slice(0, 300)}`);
  }

  const validats = tots.map((e) => aplicaValidacio(e, validacions));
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

module.exports = { actualitza, FONTS, EN_ESPERA };
