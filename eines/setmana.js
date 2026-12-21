// ---------------------------------------------------------------------------
// LA SETMANA — què surt a «Aquesta setmana» (/setmana/ i la portada)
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
const { suma, setmana } = require('./dates');

const MAX_ACTES = 5;
const MAX_PER_COMARCA = 2;
const DIES = 7;

// El que distingeix aquesta pàgina d'una agenda turística: la vida del país.
const DEL_PAIS = /catal[aà]|sardan|\brif(l|fl)|gegant|castell(s|ers)\b|\bti[oó]\b|pessebre|goigs|cobla|havaner|correfoc|gralla|aplec|cantada|caramelles|\breis\b|bressola/i;

const text = (e) => [e.titol, e.organitza, e.descripcio_ca].filter(Boolean).join(' ');
const durada = (e) => (e.data_fi ? (Date.parse(e.data_fi) - Date.parse(e.data_inici)) / 864e5 : 0);

/** 4 punts si és vida del país, 2 si se sap quina entitat l'organitza, 1 si té cartell. */
function punts(e) {
  return (DEL_PAIS.test(text(e)) ? 4 : 0) + (e.organitza ? 2 : 0) + (e.imatge ? 1 : 0);
}

function esDeLaSetmana(e, avui) {
  return e.capa === 'agenda' && !e.periodicitat && e.data_inici >= avui && e.data_inici < suma(avui, DIES) && durada(e) <= 5;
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

/** Llegeix content/setmana.json. Un fitxer mal fet atura la construcció, com un article. */
function llegeixEdicio(arrel) {
  const f = path.join(arrel, 'content', 'setmana.json');
  if (!fs.existsSync(f)) return null;
  const e = JSON.parse(fs.readFileSync(f, 'utf8'));
  const dia = /^\d{4}-\d{2}-\d{2}$/;
  if (!dia.test(e.del || '') || !dia.test(e.fins || '') || e.fins < e.del) throw new Error('content/setmana.json: «del» i «fins» han de ser AAAA-MM-DD, en ordre');
  if (!Array.isArray(e.actes) || e.actes.some((a) => !a || typeof a.id !== 'string')) throw new Error('content/setmana.json: cada acte ha de portar «id»');
  return e;
}

const gira = (llista, avui) => (llista.length ? llista[setmana(avui) % llista.length] : null);

/**
 * @returns {{ actes, noticies, musica, lloc, curs, video, triada: boolean, del, fins, intro_ca, intro_fr }}
 *   actes: [{ e, ca, fr }] en ordre de calendari; ca i fr són el perquè, si n'hi ha
 */
function fesSetmana({ elements, pobles, edicio = null, avui }) {
  const comarcaDe = (e) => (pobles[e.poble] ? pobles[e.poble].co : e.comarca || '');
  const vigent = edicio && edicio.del <= avui && avui <= edicio.fins ? edicio : null;
  const perque = new Map((vigent ? vigent.actes : []).map((a) => [a.id, a]));
  const triats = elements.filter((e) => perque.has(e.id) && e.data_inici && (e.data_fi || e.data_inici) >= avui).slice(0, MAX_ACTES);
  const candidats = elements.filter((e) => esDeLaSetmana(e, avui) && punts(e) >= 2)
    .sort((a, b) => punts(b) - punts(a) || perData(a, b));

  const de = (capa) => elements.filter((e) => e.capa === capa);
  const recents = (capa) => de(capa).filter((e) => e.data_inici).sort((a, b) => (a.data_inici < b.data_inici ? 1 : -1));
  return {
    actes: omple(triats, candidats, comarcaDe).sort(perData)
      .map((e) => ({ e, ca: (perque.get(e.id) || {}).ca || '', fr: (perque.get(e.id) || {}).fr || '' })),
    noticies: recents('actualitat').filter((e) => e.data_inici >= suma(avui, -DIES)).slice(0, 3),
    video: recents('memoria')[0] || null,
    musica: gira(de('musica'), avui),
    lloc: gira(de('en-catala'), avui),
    curs: gira(de('aprendre').filter((e) => e.font === 'Què fas?'), avui),
    triada: triats.length > 0,
    del: vigent ? vigent.del : avui,
    fins: vigent ? vigent.fins : suma(avui, DIES - 1),
    intro_ca: (vigent && vigent.intro_ca) || '',
    intro_fr: (vigent && vigent.intro_fr) || '',
  };
}

module.exports = { fesSetmana, llegeixEdicio, punts, MAX_ACTES };
