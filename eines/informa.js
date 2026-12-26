// ---------------------------------------------------------------------------
// INFORMA — diu què no ha anat bé sense aturar la publicació (D-50)
//
// Escriu la llista al registre i, a GitHub, al resum de l'execució; i en deixa
// el nombre per al job «avisa» del workflow, que fa arribar el correu.
// Només es crida des de la línia d'ordres, mai des d'una funció que provin les
// proves: hi deixarien avisos falsos. El resum és públic.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const { textPla } = require('../fonts-dades/comu');

/** Els ids i els errors poden venir de fora: una línia, sense format ni enllaços. El registre és públic. */
const perAlRegistre = (t, max = 300) => textPla(t, max).replace(/[^\p{L}\p{N} .,:;/?=&'’«»()_-]/gu, '·');

function informa(clau, titol, llista, { GITHUB_STEP_SUMMARY: resum, GITHUB_OUTPUT: sortida } = process.env) {
  if (!llista.length) return;
  const linies = llista.map((l) => `- ${perAlRegistre(l)}`);
  const text = [`## ${titol}`, '', ...linies, ''].join('\n');
  console.log(text);
  if (resum) fs.appendFileSync(resum, `${text}\n`);
  if (sortida) fs.appendFileSync(sortida, `${clau}=${llista.length}\n`);
}

module.exports = { informa, perAlRegistre };
