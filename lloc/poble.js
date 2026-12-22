// ---------------------------------------------------------------------------
// POBLE — a quin poble de Catalunya del Nord pertany un element
//
// Tres maneres, de la més segura a la menys:
//   1. pobleDeNom('Perpinyà')        -> la font dona el municipi      (estat «font»)
//   2. pobleDePunt(lon, lat)         -> la font dona les coordenades  (estat «font»)
//   3. proposaPoble('Concert a Ceret…') -> es dedueix d'un text lliure (estat «proposat»)
// Un poble «proposat» surt «a validar» fins que una persona el confirma a
// lloc/validacions.json (S12). aplicaValidacio() fa aquest pas.
// ---------------------------------------------------------------------------

'use strict';

const { MAPA_POBLES, ALIES_MANUALS } = require('./mapa-dades');
const CONTORNS = require('./contorns.json');
const EXCLOSOS = new Set(require('./mots-exclosos.json').mots);

/** «L'Albera-Sant Joan» -> «l albera sant joan»: minúscules, sense accents ni signes. */
function normalitza(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const PER_NOM = new Map();     // nom normalitzat -> INSEE
const NOM_CATALA = new Map();  // INSEE -> primer nom (català)
const COMARCA = new Map();     // INSEE -> comarca
for (const [insee, comarca, , , noms] of MAPA_POBLES) {
  NOM_CATALA.set(insee, noms[0]);
  COMARCA.set(insee, comarca);
  for (const n of noms) PER_NOM.set(normalitza(n), insee);
}
for (const [alies, insee] of Object.entries(ALIES_MANUALS)) PER_NOM.set(normalitza(alies), insee);
for (const [alies, insee] of Object.entries(require('./alies.json').alies)) PER_NOM.set(normalitza(alies), insee);

// Per buscar dins un text: els noms més llargs primer («Sant Llorenç de Cerdans» abans que «Cerdans»).
const PER_TEXT = [...PER_NOM.entries()]
  .filter(([n]) => n.length >= 4 && !EXCLOSOS.has(n))
  .sort((a, b) => b[0].length - a[0].length);

function pobleDeNom(nom) {
  return PER_NOM.get(normalitza(nom)) || '';
}

function dinsPoligon(lon, lat, anell) {
  let dins = false;
  for (let i = 0, j = anell.length - 1; i < anell.length; j = i++) {
    const [xi, yi] = anell[i];
    const [xj, yj] = anell[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dins = !dins;
  }
  return dins;
}

function pobleDePunt(lon, lat) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return '';
  for (const [insee, anells] of Object.entries(CONTORNS)) {
    if (anells.some((a) => dinsPoligon(lon, lat, a))) return insee;
  }
  return '';
}

function proposaPoble(...textos) {
  for (const text of textos) {
    const t = ` ${normalitza(text)} `;
    if (t.trim() === '') continue;
    for (const [nom, insee] of PER_TEXT) if (t.includes(` ${nom} `)) return insee;
  }
  return '';
}

/** Aplica lloc/validacions.json a un element (es crida al final de cada font). */
function aplicaValidacio(element, validacions) {
  if (Object.prototype.hasOwnProperty.call(validacions, element.id)) {
    const insee = validacions[element.id];
    if (insee && !NOM_CATALA.has(insee)) throw new Error(`validacions.json: «${insee}» no és un codi INSEE de Catalunya del Nord (${element.id})`);
    if (insee) return { ...element, poble: insee, poble_estat: 'validat' };
    const { poble, poble_estat, ...sense } = element;
    return sense;
  }
  return element;
}

module.exports = { normalitza, pobleDeNom, pobleDePunt, proposaPoble, aplicaValidacio, NOM_CATALA, COMARCA };
