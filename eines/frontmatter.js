// ---------------------------------------------------------------------------
// CAPÇALERA D'ARTICLE — llegeix el bloc «---» del començament d'un .md
//
// Un article de content/blog/ comença així:
//
//   ---
//   titol: "El canvi de nom…"
//   data: 2026-06-12
//   ---
//   Text de l'article en Markdown…
//
// Obligatoris: titol, autor i data (si és futura, l'article surt aquell dia).
// Si cal: resum, imatge (/img/…), llengua (ca o fr) i original (https://…).
//
// Només entenem «clau: valor» en una línia, amb el valor entre cometes o sense.
// Qualsevol altra cosa aparta l'article, amb un missatge clar, en lloc de
// publicar-lo a mitges (D-50).
// ---------------------------------------------------------------------------

'use strict';

function llegeixCapcalera(contingut, nomFitxer) {
  const text = String(contingut).replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${nomFitxer}: falta el bloc «---» del començament`);

  const camps = {};
  m[1].split('\n').forEach((linia, i) => {
    if (linia.trim() === '' || linia.trim().startsWith('#')) return;
    const parell = linia.match(/^([a-z_]+):\s*(.*)$/);
    if (!parell) throw new Error(`${nomFitxer}: línia ${i + 2} no s'entén: «${linia}»`);
    camps[parell[1]] = valor(parell[2], nomFitxer, i + 2);
  });
  return { camps, cos: m[2] };
}

function valor(brut, nomFitxer, linia) {
  const v = brut.trim();
  if (v.startsWith('"')) {
    if (!/^"(?:[^"\\]|\\.)*"$/.test(v)) throw new Error(`${nomFitxer}: línia ${linia}, cometes mal tancades`);
    return v.slice(1, -1).replace(/\\(.)/g, '$1');
  }
  if (v.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(v)) throw new Error(`${nomFitxer}: línia ${linia}, cometes mal tancades`);
    return v.slice(1, -1).replace(/''/g, "'");
  }
  return v;
}

module.exports = { llegeixCapcalera };
