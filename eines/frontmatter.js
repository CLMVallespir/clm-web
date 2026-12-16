// ---------------------------------------------------------------------------
// CAPÇALERA D'ARTICLE — llegeix el bloc «---» del començament d'un .md
//
// Pages CMS escriu els articles així:
//
//   ---
//   titol: "El canvi de nom…"
//   data: 2026-06-12
//   ---
//   Text de l'article en Markdown…
//
// Només entenem «clau: valor» en una línia, amb el valor entre cometes o sense.
// Res més: si Pages CMS escrivís una altra cosa, la construcció s'atura amb
// un missatge clar en lloc de publicar un article a mitges.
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
