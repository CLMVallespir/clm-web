// ---------------------------------------------------------------------------
// PORTAL — prepara el que necessita la pàgina «Catalunya del Nord viva»
//
//   mapaSvg()            els 226 pobles com a camins SVG, dibuixats aquí una
//                        sola vegada (cap tesela, cap biblioteca de mapes)
//   dadesPortal(arrel)   pobles (nom català, francès, comarca, gentilicis) i
//                        elements de dades/elements.json, sense els actes passats
//                        ni els de lloc/retirats.json, i les capes i els grups
//                        de web/capes.json. A part, «passats»: els actes que
//                        conserven la seva pàgina i prou (D-45)
//
// Si dades/ no existeix (abans de la primera nit), el portal surt buit però
// la construcció no falla.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { escapa } = require('./text');
const { MAPA_POBLES } = require('../lloc/mapa-dades');
const CONTORNS = require('../lloc/contorns.json');
const { noms: CORREGITS } = require('../lloc/noms.json'); // D-44
const { grups: GRUPS, capes: CAPES } = require('../web/capes.json');

const CADUQUEN = new Set(CAPES.filter((c) => c.caduca).map((c) => c.k));

const AMPLADA = 1000;
const COS = Math.cos((42.6 * Math.PI) / 180);

function limits() {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const anells of Object.values(CONTORNS)) for (const a of anells) for (const [x, y] of a) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}

function projeccio() {
  const { x0, y0, x1, y1 } = limits();
  const escala = AMPLADA / ((x1 - x0) * COS);
  return { alcada: Math.round((y1 - y0) * escala), punt: ([x, y]) => [(x - x0) * COS * escala, (y1 - y) * escala] };
}

/** Nom català, nom francès i comarca de cada poble. */
function fitxesPobles(toponimia = {}) {
  const pobles = {};
  for (const [insee, comarca, , , noms] of MAPA_POBLES) {
    if (!CONTORNS[insee]) continue;
    const t = toponimia[insee] || {};
    const c = CORREGITS[insee] || {};
    pobles[insee] = {
      ca: c.ca || t.nom || noms[0],
      fr: c.fr || noms[1] || noms[0], // a la taula de «Què fas?», el segon nom és el francès
      co: comarca,
      gent: t.gentilicis || '',
    };
  }
  return pobles;
}

/** El mapa com a SVG, amb un camí per poble i el centre de cada poble. */
function mapaSvg(pobles) {
  const { alcada, punt } = projeccio();
  const camins = [];
  const centres = {};
  for (const [insee, anells] of Object.entries(CONTORNS)) {
    let d = '';
    let sx = 0; let sy = 0; let n = 0;
    for (const anell of anells) {
      let darrer = null;
      const punts = [];
      for (const p of anell) {
        const [x, y] = punt(p);
        if (darrer && Math.hypot(x - darrer[0], y - darrer[1]) < 0.9) continue; // detall invisible
        punts.push([x, y]);
        darrer = [x, y];
        sx += x; sy += y; n++;
      }
      if (punts.length > 2) d += 'M' + punts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
    }
    centres[insee] = [Number((sx / n).toFixed(1)), Number((sy / n).toFixed(1))];
    const nom = (pobles[insee] || {}).ca || insee;
    camins.push(`<path d="${d}" data-poble="${insee}" tabindex="0" role="button" aria-label="${escapa(nom)}"></path>`);
  }
  const svg = `<svg id="mapa" viewBox="0 0 ${AMPLADA} ${alcada}" role="group" aria-label="Mapa dels pobles de Catalunya del Nord">${camins.join('')}<g id="cercles"></g></svg>`;
  return { svg, centres };
}

const llegeixJson = (f, perDefecte) => {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return perDefecte; }
};

/** Tot el que la pàgina carrega: pobles amb el seu centre, i elements vigents. */
function dadesPortal(arrel, avui = new Date().toISOString().slice(0, 10)) {
  const toponimia = llegeixJson(path.join(arrel, 'dades', 'toponimia.json'), {});
  const pobles = fitxesPobles(toponimia);
  const { svg, centres } = mapaSvg(pobles);
  for (const [insee, c] of Object.entries(centres)) if (pobles[insee]) pobles[insee].c = c;
  // Un error d'escriptura aquí atura la publicació: el que s'ha retirat no pot tornar a sortir sense avís.
  const llista = path.join(arrel, 'lloc', 'retirats.json');
  const retirats = fs.existsSync(llista) ? JSON.parse(fs.readFileSync(llista, 'utf8')).retirats : [];
  const desats = (fitxer) => (llegeixJson(path.join(arrel, 'dades', fitxer), {}).elements || []).filter((e) => !retirats.includes(e.id));
  const elements = desats('elements.json')
    // els actes i cursos ja acabats no surten
    .filter((e) => !CADUQUEN.has(e.capa) || !e.data_inici || (e.data_fi || e.data_inici) >= avui)
    .map((e) => {
      // una miniatura que no és on ha de ser, o amb un nom estrany, no es publica
      if (e.imatge && !(/^imatges\/[0-9a-f]{16}\.(jpg|png|webp)$/.test(e.imatge) && fs.existsSync(path.join(arrel, e.imatge)))) {
        const { imatge, ...sense } = e;
        return sense;
      }
      return e;
    });
  const vigents = new Set(elements.map((e) => e.id));
  const passats = desats('passats.json').filter((e) => !vigents.has(e.id));
  return { svg, passats, json: { generat: avui, grups: GRUPS, capes: CAPES, pobles, elements } };
}

module.exports = { dadesPortal, mapaSvg, fitxesPobles };
