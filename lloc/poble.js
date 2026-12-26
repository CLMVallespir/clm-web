// ---------------------------------------------------------------------------
// POBLE — a quin poble de Catalunya del Nord pertany un element
//
// Tres maneres, de la més segura a la menys:
//   1. pobleDeNom('Perpinyà')        -> la font dona el municipi      (estat «font»)
//   2. pobleDePunt(lon, lat)         -> la font dona les coordenades  (estat «font»)
//   3. proposaPoble('Concert a Ceret…') -> es dedueix d'un text lliure (estat «proposat»)
//      pobleDEtiquetes('#Ceret')         -> ídem, de les etiquetes d'un vídeo
// Un poble «proposat» surt «a validar» fins que una persona el confirma a
// lloc/validacions.json (S12). aplicaValidacio() fa aquest pas.
// ---------------------------------------------------------------------------

'use strict';

const { idsDe } = require('../eines/adreca');
const { MAPA_POBLES, ALIES_MANUALS } = require('./mapa-dades');
const CONTORNS = require('./contorns.json');
const { mots, noms } = require('./mots-exclosos.json');
const EXCLOSOS = new Set(mots);

/** «L'Albera-Sant Joan» -> «l albera sant joan»: minúscules, sense accents ni signes. */
function normalitza(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

const PER_NOM = new Map();     // nom normalitzat -> INSEE
const NOM_CATALA = new Map();  // INSEE -> primer nom (català)
const COMARCA = new Map();     // INSEE -> comarca
for (const [insee, comarca, , , noms] of MAPA_POBLES) {
  if (!insee.startsWith('66')) continue; // Llívia: a la taula de «Què fas?» sí, al nostre mapa no (lloc/fora.json)
  NOM_CATALA.set(insee, noms[0]);
  COMARCA.set(insee, comarca);
  for (const n of noms) PER_NOM.set(normalitza(n), insee);
}
for (const [alies, insee] of Object.entries(ALIES_MANUALS)) PER_NOM.set(normalitza(alies), insee);
for (const [alies, insee] of Object.entries(require('./alies.json').alies)) PER_NOM.set(normalitza(alies), insee);

// Per buscar dins un text: cada nom amb els seus mots, sense accents. Un nom que
// comença amb article («El Soler») també es troba contret: «al Soler», «du Soler».
const FORA = require('./fora.json').llocs;
const ARTICLE = /^(?:el|la|els|les|le|l) /;
const DAVANT_ARTICLE = '(?:al|als|del|dels|pel|pels|el|els|la|les|l|au|aux|du|des|le)';
const ACTE_A = /(?:^| )(?:a|al|als|au|aux)(?: la| les| l)? $/i; // «a Ceret», «al Soler», «à la Vajol»

function patro(nom, insee) {
  const curt = nom.replace(ARTICLE, '');
  const text = curt === nom || curt.length < 4 ? nom : `(?:${DAVANT_ARTICLE} )${curt}`;
  // «eus», «illa», «soler»…: curts, o també mots o cognoms: només valen darrere d'«a» o «d'»
  return { insee, dubtos: nom.length < 4 || EXCLOSOS.has(nom) || EXCLOSOS.has(curt), re: new RegExp(`(?<= )${text}(?= )`, 'gi') };
}
const PER_TEXT = [...PER_NOM.entries()].filter(([n]) => n.length >= 2).map(([n, insee]) => patro(n, insee))
  .concat(FORA.map((n) => patro(normalitza(n), null)));

// Les etiquetes: #SantCebriàDeRosselló -> «santcebriaderossello».
const junt = (t) => normalitza(t).replace(/ /g, '');
const PER_ETIQUETA = new Map([
  ...[...PER_NOM].filter(([n]) => n.length >= 3 && !EXCLOSOS.has(n)).map(([n, insee]) => [junt(n), insee]),
  ...FORA.map((n) => [junt(n), null]),
]);

// Persones i grups que porten un nom de lloc: es tapen abans de buscar.
const NOMS = new RegExp(`(?<= )(?:${noms.map(normalitza).join('|')})(?= )`, 'gi');

// Els noms corregits (D-44) només valen quan la font dona el municipi. Dins un text
// no es busquen: «l'Albera» hi sol ser la serra, no el poble.
const CORREGITS = new Map(Object.entries(require('./noms.json').noms)
  .flatMap(([insee, { ca, fr }]) => [ca, fr].filter(Boolean).map((n) => [normalitza(n), insee])));

function pobleDeNom(nom) {
  return PER_NOM.get(normalitza(nom)) || CORREGITS.get(normalitza(nom)) || '';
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

/**
 * Els llocs que un text anomena, en l'ordre en què surten: [{ insee, aqui }].
 * insee és null si el lloc és fora de Catalunya del Nord (lloc/fora.json);
 * «aqui», si el text hi situa alguna cosa («a Ceret») i no només el cita.
 * Un nom de lloc porta majúscula: «passa» no és Passà.
 */
function mencions(text) {
  const t = ` ${String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim()} `
    .replace(NOMS, (nom) => nom.replace(/[a-z]/gi, '_')); // «Pere Figueres» no és a Figueres
  const trobades = [];
  for (const { insee, dubtos, re } of PER_TEXT) {
    for (const m of t.matchAll(re)) {
      const nom = m[0].replace(new RegExp(`^${DAVANT_ARTICLE} `, 'i'), '');
      if (!/^[A-Z]/.test(nom)) continue;
      const inici = m.index + m[0].length - nom.length;
      const article = m[0].slice(0, -nom.length).trim();
      const aqui = /^(?:al|als|au|aux)$/i.test(article) || ACTE_A.test(t.slice(0, inici));
      if (dubtos && !aqui && !/ d $/i.test(t.slice(0, inici))) continue;
      trobades.push({ insee, aqui, inici, fi: m.index + m[0].length });
    }
  }
  // «Sant Llorenç de Cerdans» abans que «Cerdans»: d'un mateix tros, el nom més llarg
  return trobades
    .filter((x) => !trobades.some((y) => y !== x && y.inici <= x.inici && y.fi >= x.fi && y.fi - y.inici > x.fi - x.inici))
    .sort((x, y) => x.inici - y.inici);
}

/**
 * El poble d'un text lliure. Mana el primer text que anomena un lloc; dins
 * d'un text, el primer lloc on passa alguna cosa («a Ceret») i, si no n'hi ha,
 * el primer citat. Si aquest lloc és fora de Catalunya del Nord, cap poble:
 * val més cap poble que un de fals.
 */
function proposaPoble(...textos) {
  for (const text of textos) {
    const llocs = mencions(text);
    if (llocs.length) return (llocs.find((l) => l.aqui) || llocs[0]).insee || '';
  }
  return '';
}

/** La primera etiqueta que és un lloc: el codi INSEE, null si és fora, undefined si no n'hi ha cap. */
function pobleDEtiquetes(text) {
  for (const [, etiqueta] of String(text || '').matchAll(/#([\p{L}\p{N}_]+)/gu)) {
    const clau = junt(etiqueta);
    if (PER_ETIQUETA.has(clau)) return PER_ETIQUETA.get(clau);
  }
  return undefined;
}

/** Aplica lloc/validacions.json a un element (es crida al final de cada font). */
function aplicaValidacio(element, validacions) {
  const id = idsDe(element).find((i) => Object.prototype.hasOwnProperty.call(validacions, i));
  if (id) {
    const insee = validacions[id];
    if (insee && !NOM_CATALA.has(insee)) throw new Error(`validacions.json: «${insee}» no és un codi INSEE de Catalunya del Nord (${id})`);
    if (insee) return { ...element, poble: insee, poble_estat: 'validat' };
    const { poble, poble_estat, ...sense } = element;
    return sense;
  }
  return element;
}

module.exports = { normalitza, pobleDeNom, pobleDePunt, mencions, proposaPoble, pobleDEtiquetes, aplicaValidacio, NOM_CATALA, COMARCA };
