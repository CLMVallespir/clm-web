// ---------------------------------------------------------------------------
// LA SETMANA — què surt a «Aquesta setmana» (/setmana/)
//
// Dos camins, i la pàgina no queda mai buida:
//   1. content/setmana.json: l'edició triada per una persona (o proposada per
//      Claude i aprovada en fusionar la PR). Val del dia «del» al dia «fins».
//   2. Si no n'hi ha cap de vigent, la tria automàtica d'aquí sota.
// Un acte triat que ja no és a l'agenda, o que ja ha passat, simplement no surt;
// els forats s'omplen amb la tria automàtica.
//
// La resta (una cançó, un lloc, un curs) gira sola cada dilluns: es dedueix de la
// data, no es guarda enlloc.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { suma, setmana, teSessio, diaAnunciat } = require('./dates');
const { acabat, dies } = require('../web/calendari.js');
const { idsDe } = require('./adreca');
const { delPais } = require('../web/portal-regles.js'); // la mateixa llista de mots que ordena la portada

const MAX_ACTES = 5;
const MAX_PER_COMARCA = 2;
const DIES = 7;

/** 4 punts si és vida del país, 2 si se sap quina entitat l'organitza, 1 si té cartell. */
function punts(e) {
  return (delPais(e) ? 4 : 0) + (e.organitza ? 2 : 0) + (e.imatge ? 1 : 0);
}

function esDeLaSetmana(e, avui) {
  return e.capa === 'agenda' && !e.periodicitat && e.data_inici >= avui && e.data_inici < suma(avui, DIES) && dies(e) <= 5;
}

const perData = (a, b) => (`${a.data_inici} ${a.hora || ''}` < `${b.data_inici} ${b.hora || ''}` ? -1 : 1);

/** Omple fins a MAX_ACTES, sense passar de MAX_PER_COMARCA ni repetir títol. */
function omple(triats, candidats, comarcaDe) {
  const out = [...triats];
  const quants = {};
  for (const e of out) quants[comarcaDe(e)] = (quants[comarcaDe(e)] || 0) + 1;
  for (const e of candidats) {
    if (out.length >= MAX_ACTES) break;
    const c = comarcaDe(e);
    if ((quants[c] || 0) >= MAX_PER_COMARCA || out.some((x) => x.titol === e.titol)) continue;
    quants[c] = (quants[c] || 0) + 1;
    out.push(e);
  }
  return out;
}

/** Llegeix content/setmana.json. Un fitxer mal fet atura la construcció. */
function llegeixEdicio(arrel) {
  const f = path.join(arrel, 'content', 'setmana.json');
  if (!fs.existsSync(f)) return null;
  const e = JSON.parse(fs.readFileSync(f, 'utf8'));
  const dia = /^\d{4}-\d{2}-\d{2}$/;
  if (!dia.test(e.del || '') || !dia.test(e.fins || '') || e.fins < e.del) throw new Error('content/setmana.json: «del» i «fins» han de ser AAAA-MM-DD, en ordre');
  if (!Array.isArray(e.actes) || e.actes.some((a) => !a || typeof a.id !== 'string')) throw new Error('content/setmana.json: cada acte ha de portar «id»');
  if (e.actes.some((a) => a.instagram && !/^[a-z0-9_](?:[a-z0-9._]{0,28}[a-z0-9_])?$/.test(a.instagram))) throw new Error('content/setmana.json: «instagram» és el nom del compte sol, en minúscules, sense @ ni adreça');
  return e;
}

const gira = (llista, avui) => (llista.length ? llista[setmana(avui) % llista.length] : null);

/**
 * @returns {{ actes, noticies, musica, lloc, curs, video, triada: boolean, del, fins, intro_ca, intro_fr }}
 *   actes: [{ e, ca, fr, organitza, instagram }] en ordre de calendari; ca i fr són el perquè,
 *   si n'hi ha; organitza i instagram, l'entitat que el post esmenta (D-62)
 */
function fesSetmana({ elements, pobles, edicio = null, avui }) {
  const comarcaDe = (e) => (pobles[e.poble] ? pobles[e.poble].co : e.comarca || '');
  const vigent = edicio && edicio.del <= avui && avui <= edicio.fins ? edicio : null;
  const perque = new Map((vigent ? vigent.actes : []).map((a) => [a.id, a]));
  const triada = (e) => perque.get(idsDe(e).find((id) => perque.has(id)));
  const triats = elements.filter((e) => triada(e) && e.data_inici && !acabat(e, avui)).slice(0, MAX_ACTES);
  const candidats = elements.filter((e) => esDeLaSetmana(e, avui) && punts(e) >= 2)
    .sort((a, b) => punts(b) - punts(a) || perData(a, b));

  const de = (capa) => elements.filter((e) => e.capa === capa);
  const fins = suma(avui, DIES - 1);
  const jaPassada = (e) => { const dia = diaAnunciat(`${e.titol} ${e.descripcio_ca || ''}`, e.data_inici); return dia !== '' && dia < avui; };
  const recents = (capa) => de(capa).filter((e) => e.data_inici).sort((a, b) => (a.data_inici < b.data_inici ? 1 : -1));
  return {
    actes: omple(triats, candidats, comarcaDe).sort(perData)
      .map((e) => {
        const t = triada(e) || {};
        return { e, ca: t.ca || '', fr: t.fr || '', organitza: t.organitza || e.organitza || '', instagram: t.instagram || '' };
      }),
    noticies: recents('actualitat').filter((e) => e.data_inici >= suma(avui, -DIES) && !jaPassada(e)).slice(0, 3),
    video: recents('memoria')[0] || null,
    musica: gira(de('musica'), avui),
    lloc: gira(de('en-catala'), avui),
    curs: gira(de('aprendre').filter((e) => e.font === 'Què fas?' && teSessio(e, avui, fins)), avui),
    triada: triats.length > 0,
    del: avui, // la pàgina diu el que ve: el que l'edició tenia d'abans ja no hi surt
    fins: vigent && vigent.fins > fins ? vigent.fins : fins,
    intro_ca: (vigent && vigent.intro_ca) || '',
    intro_fr: (vigent && vigent.intro_fr) || '',
  };
}

module.exports = { fesSetmana, llegeixEdicio, punts };
