// ---------------------------------------------------------------------------
// DATES — com s'escriuen les dates al web, en català i en francès
//
//   dataLlegible('2026-12-26', 'ca')   26 de desembre de 2026
//   diaLlegible('2026-12-26', 'ca')    dissabte 26 de desembre
//   horariFr('dilluns i dimecres, 18-19.30 h')   lundi et mercredi, 18h-19h30
//   suma('2026-12-26', 7)              2027-01-02
//   esData('2026-12-32')               false
//   setmana('2026-12-26')              número que canvia cada dilluns: fa girar
//                                      les recomanacions sense guardar res
// ---------------------------------------------------------------------------

'use strict';

const MESOS_CA = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];
const MESOS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const DIES_CA = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const DIES_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const DIA = 864e5;

function diaIMes(iso, llengua) {
  const [, m, d] = iso.split('-').map(Number);
  if (llengua === 'fr') return `${d === 1 ? '1er' : d} ${MESOS_FR[m - 1]}`;
  const mes = MESOS_CA[m - 1];
  return `${d} ${/^[aeiou]/.test(mes) ? "d'" : 'de '}${mes}`;
}

function dataLlegible(iso, llengua) {
  const any = iso.slice(0, 4);
  return llengua === 'fr' ? `${diaIMes(iso, 'fr')} ${any}` : `${diaIMes(iso, 'ca')} de ${any}`;
}

function diaLlegible(iso, llengua) {
  const dia = new Date(iso + 'T00:00:00Z').getUTCDay();
  return `${(llengua === 'fr' ? DIES_FR : DIES_CA)[dia]} ${diaIMes(iso, llengua)}`;
}

// Els horaris dels cursos només venen en català. Amb un mot que no és aquí, val
// més l'horari català sencer que un de mig traduït: retorna ''.
const MOTS_HORARI = { i: 'et', de: 'de', a: 'à', nivell: 'niveau', principiants: 'débutants', 'avançat': 'avancé', 'avançats': 'avancés',
  ...Object.fromEntries(DIES_CA.map((d, i) => [d, DIES_FR[i]])) };

function horariFr(text) {
  let sencer = true;
  const paraules = String(text || '')
    .replace(/(\d{1,2})(?:\.(\d{2}))?-(\d{1,2})(?:\.(\d{2}))? h\b/g, (_, h1, m1, h2, m2) => `${h1}H${m1 || ''}-${h2}H${m2 || ''}`)
    .replace(/\p{Ll}+/gu, (mot) => { if (!(mot in MOTS_HORARI)) sencer = false; return MOTS_HORARI[mot]; });
  return sencer ? paraules.replace(/H/g, 'h') : '';
}

/** Un dia que existeix, escrit AAAA-MM-DD: ni «31/12/2026» ni «2027-02-31». */
const esData = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(Date.parse(t + 'T00:00:00Z')) && suma(t, 0) === t;

/** L'últim dia d'un element, o '' si no en té. */
const dataFinal = (e) => e.data_fi || e.data_inici || '';

const suma = (iso, dies) => new Date(Date.parse(iso + 'T00:00:00Z') + dies * DIA).toISOString().slice(0, 10);

// L'1 de gener de 1970 era dijous: amb 3 dies de més, el número canvia en dilluns.
const setmana = (iso) => Math.floor((Date.parse(iso + 'T00:00:00Z') / DIA + 3) / 7);

module.exports = { dataLlegible, diaLlegible, diaIMes, horariFr, esData, dataFinal, suma, setmana };
