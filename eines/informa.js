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

function informa(clau, titol, llista, { GITHUB_STEP_SUMMARY: resum, GITHUB_OUTPUT: sortida } = process.env) {
  if (!llista.length) return;
  const linies = llista.map((l) => `- ${textPla(l, 300).replace(/[^\p{L}\p{N} .,:;/?=&'’«»()_-]/gu, '·')}`);
  const text = [`## ${titol}`, '', ...linies, ''].join('\n');
  console.log(text);
  if (resum) fs.appendFileSync(resum, `${text}\n`);
  if (sortida) fs.appendFileSync(sortida, `${clau}=${llista.length}\n`);
}

module.exports = { informa };
