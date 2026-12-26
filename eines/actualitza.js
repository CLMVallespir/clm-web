// ---------------------------------------------------------------------------
// ACTUALITZA — llegeix totes les fonts i deixa les dades a punt per al web
//
//   node eines/actualitza.js     (cada nit, des de .github/workflows/actualitza.yml)
//
// Per a cada font: llegeix -> la porta (eines/porta.js) -> desa dades/<font>.json
// -> aplica lloc/validacions.json. La porta aparta els elements dolents i, si la
// font falla o es queda sense mig contingut, retorna els de l'última lectura bona:
// la publicació continua (S9). Què ha passat queda a dades/estat.json i a la
// pàgina de la nit a GitHub; si algú ho ha de mirar (eines/salut.js), la nit surt
// en vermell després de publicar (job «avisa»), i GitHub ho diu per correu.
// Al final: miniatures locals (eines/imatges.js) i dades/elements.json, la
// llista única que farà servir el portal; i dades/passats.json, els actes ja
// acabats, perquè l'adreça que algú va compartir no digui «no existeix» (D-45).
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { FONTS, TOPONIMIA } = require('../fonts-dades');
const { aplicaValidacio } = require('../lloc/poble');
const { posaMiniatures } = require('./imatges');
const { obrePorta } = require('./porta');
const { problemes } = require('./salut');
const { informa } = require('./informa');
const { suma } = require('./dates');
const calendari = require('../web/calendari.js');

const ARREL = path.join(__dirname, '..');

// Les fonts que no es publiquen de moment: «espera: true» a fonts-dades/index.js.
const EN_ESPERA = [...FONTS, TOPONIMIA].filter((f) => f.espera).map((f) => f.nom);

const llegeixJson = (f, perDefecte) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return perDefecte; }
};

/** Un avís de GitHub: una sola línia, vingui d'on vingui el text. */
const avisa = (titol, text) => console.log(`::warning title=${titol}::${String(text).replace(/\s+/g, ' ')}`);

/** L'estat d'una font després d'una lectura; oblida si abans era en espera o retinguda. */
function nouEstat(anterior, canvis) {
  const { en_espera, retinguda_des_de, ...resta } = anterior || {};
  return { ...resta, ...canvis };
}

const DIES_PASSATS = 365; // un any: després, la pàgina d'un acte s'esborra

/**
 * Els actes i cursos que ja s'han acabat, dels coneguts fins ara. Un acte que
 * desapareix de la font abans del seu dia (anul·lat) no hi entra. Sense cartell:
 * pesaria més que tot el web.
 */
function passats(coneguts, avui, fontsEnEspera) {
  const limit = suma(avui, -DIES_PASSATS);
  const darrers = new Map(coneguts.filter((e) => ['agenda', 'aprendre'].includes(e.capa)).map((e) => [e.id, e]));
  return [...darrers.values()].filter((e) => calendari.acabat(e, avui) && !calendari.acabat(e, limit) && !fontsEnEspera.includes(e.font))
    .map(({ imatge, ...e }) => e);
}

const desaJson = (f, dades) => fs.writeFileSync(f, JSON.stringify(dades, null, 1) + '\n');

async function actualitza({ arrel = ARREL, fonts = FONTS, enEspera = EN_ESPERA, avui = calendari.avui(), toponimia = TOPONIMIA.llegeix, baixaImatge, darrerCanvi } = {}) {
  const dades = path.join(arrel, 'dades');
  fs.mkdirSync(dades, { recursive: true });
  const validacions = llegeixJson(path.join(arrel, 'lloc', 'validacions.json'), { validacions: {} }).validacions;
  const estat = llegeixJson(path.join(dades, 'estat.json'), {});
  const oblit = !Object.keys(estat).length; // la memòria cau de GitHub no ha tornat res
  const ara = new Date().toISOString();
  // Un error d'escriptura aquí atura la nit: el que s'ha retirat no pot tornar a sortir sense avís (S11).
  const llista = path.join(arrel, 'lloc', 'retirats.json');
  const { retirats } = fs.existsSync(llista) ? JSON.parse(fs.readFileSync(llista, 'utf8')) : { retirats: [] };
  if (!Array.isArray(retirats)) throw new Error('lloc/retirats.json: falta la llista «retirats»');
  const porta = obrePorta({ avui, retirats, trobats: (estat.retirats || {}).trobats });
  const tots = [];
  const retingudes = [];

  for (const font of fonts) {
    const fitxer = path.join(dades, `${font.nom}.json`);
    if (enEspera.includes(font.nom)) {
      fs.rmSync(fitxer, { force: true });
      estat[font.nom] = { en_espera: true };
      continue;
    }
    const desats = llegeixJson(fitxer, { elements: [] }).elements;
    let nous = [];
    let error = '';
    try { nous = [...await font.llegeix({ avui })]; } catch (e) { error = String(e.message || e).slice(0, 300); }
    const { retinguda_des_de } = estat[font.nom] || {};
    const r = porta.passa({ font, nous, error, desats, retinguda_des_de });
    if (r.nova) desaJson(fitxer, { font: font.nom, llegit: ara, elements: r.elements });
    if (r.retinguda) retingudes.push(font.nom);
    if (r.nota) avisa(`Font ${font.nom}`, r.nota);
    estat[font.nom] = nouEstat(estat[font.nom], {
      ...(r.nova ? { darrera_lectura_bona: ara, elements: r.elements.length, error: '' } : { error: r.nota, data_error: ara }),
      apartats: r.apartats,
      ...(r.retinguda_des_de ? { retinguda_des_de: r.retinguda_des_de } : {}),
    });
    tots.push(...r.elements);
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
      avisa('Font toponimia', String(e.message).slice(0, 300));
    }
  }

  const validats = tots.map((e) => {
    try {
      return aplicaValidacio(e, validacions);
    } catch (error) { // un codi mal escrit no atura la nit: l'element es queda «a validar»
      avisa('Validacions', error.message);
      return e;
    }
  });
  const amb = await posaMiniatures(validats, path.join(arrel, 'imatges'), baixaImatge);
  const anteriors = ['passats.json', 'elements.json'].flatMap((f) => porta.bons(llegeixJson(path.join(dades, f), { elements: [] }).elements));
  const callades = fonts.filter((f) => enEspera.includes(f.nom)).map((f) => f.credit);
  desaJson(path.join(dades, 'passats.json'), { generat: ara, elements: passats([...anteriors, ...amb], avui, callades) });
  desaJson(path.join(dades, 'elements.json'), { generat: ara, elements: amb });
  estat.retirats = { trobats: porta.retiratsTrobats() };
  desaJson(path.join(dades, 'estat.json'), estat);
  const noms = [...fonts.map((f) => f.nom), 'toponimia'];
  return { elements: amb.length, estat, retingudes, informe: porta.informe(), salut: problemes({ avui, estat, noms, retingudes, oblit, darrerCanvi }) };
}

/** El dia de l'últim canvi al repositori, o '' si git no ho sap dir. */
function diaDelDarrerCanvi() {
  try { return execFileSync('git', ['log', '-1', '--format=%cs'], { cwd: ARREL, encoding: 'utf8' }).trim(); } catch (e) { return ''; }
}

if (require.main === module) {
  actualitza({ darrerCanvi: diaDelDarrerCanvi() }).then(({ elements, informe, salut }) => {
    console.log(`Fet: ${elements} elements.\n\n${informe}`);
    informa('salut', 'Cal que algú ho miri', salut); // per al job «avisa»
    const { GITHUB_STEP_SUMMARY: resum } = process.env; // només a GitHub
    if (resum) fs.appendFileSync(resum, informe);
  }).catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { actualitza };
