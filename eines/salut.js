// ---------------------------------------------------------------------------
// LA SALUT DE LA NIT — hi ha res que una persona hagi de mirar? (D-52)
//
//   problemes({ avui, estat, noms, … })   una frase per problema; cap: tot va bé
//
// El web es publica sempre amb les últimes dades bones (S9), i per això una font
// pot callar setmanes sense que es noti. Aquí es decideix quan cal dir-ho; ho fa
// arribar el job «avisa» de .github/workflows/actualitza.yml, un cop publicat.
// Els elements apartats no hi són: el propietari els vol només al resum (D-47).
// ---------------------------------------------------------------------------

'use strict';

const { suma } = require('./dates');

const DIES_MUDA = 3;       // una font pot fallar una nit o dues: no cal cap correu
const DIES_SENSE_CANVIS = 45; // GitHub atura les nits als 60 dies sense cap canvi al repositori

/**
 * @param estat         dades/estat.json, després de la lectura d'avui
 * @param noms          les fonts que es llegeixen
 * @param retingudes    les que avui han contestat, però no ens en fiem (eines/porta.js)
 * @param oblit         true: no hi havia res desat d'altres nits
 * @param darrerCanvi   dia de l'últim canvi al repositori; '' si no s'ha pogut saber
 */
function problemes({ avui, estat, noms, retingudes = [], oblit = false, darrerCanvi }) {
  const llista = [];
  for (const nom of noms) {
    const { error, darrera_lectura_bona: bona } = estat[nom] || {};
    if (!error) continue;
    const dia = (bona || '').slice(0, 10);
    if (retingudes.includes(nom)) llista.push(`${nom}: ha contestat, però n'arriba massa poc. Es publica el que ja teníem.`);
    else if (!dia) llista.push(`${nom}: no s'ha pogut llegir mai, i no en tenim res desat. No surt al web.`);
    else if (dia <= suma(avui, -DIES_MUDA)) llista.push(`${nom}: cap lectura bona des del ${dia}. Es publica el d'aquell dia.`);
  }
  if (oblit) llista.push('La memòria d\'altres nits s\'ha perdut: falten els actes passats i els pòdcasts antics.');
  if (darrerCanvi === '') llista.push('No s\'ha pogut saber quan es va canviar el repositori per última vegada.');
  else if (darrerCanvi && darrerCanvi <= suma(avui, -DIES_SENSE_CANVIS)) {
    llista.push(`Cap canvi al repositori des del ${darrerCanvi}. Als 60 dies, GitHub deixa d'actualitzar el web cada nit: fusiona qualsevol canvi, encara que sigui petit.`);
  }
  return llista;
}

module.exports = { problemes };
