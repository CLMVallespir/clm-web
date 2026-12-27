// ---------------------------------------------------------------------------
// ICONES — el dibuix que va al lloc de la foto d'un acte que no en té (D-60)
//
// Són les icones de categoria de «Què fas?» (allà, a app.js), en una quadrícula
// de 24 × 24: `linia` es dibuixa amb traç i `ple` s'omple (web/estil.css).
// Les fan servir previa.js al navegador, que el troba a window.Icones, i
// eines/pagines-vives.js a la construcció.
// ---------------------------------------------------------------------------

(function (arrel) {
  'use strict';

  var PER_CATEGORIA = {
    'Música': { linia: 'M9 18V6l10-2v12', ple: 'M4 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0zM14 16a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0z' },
    'Teatre': { linia: 'M5 4h14v6a7 7 0 0 1-14 0zM9 13c1.2 1.2 4.8 1.2 6 0', ple: 'M8.5 9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0zM13.5 9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0z' },
    'Dansa i ball': { linia: 'M14 6.5l-2.5 5.5 3.5 2.5-2 5.5M11.5 12L6 9.5M14 8.5l5 1.5', ple: 'M12 4.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z' },
    'Conferència': { linia: 'M12 3h0a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3h0a3 3 0 0 1 -3 -3v-5a3 3 0 0 1 3 -3zM5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7', ple: '' },
    'Exposició': { linia: 'M4.5 4h15a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1 -1.5 1.5h-15a1.5 1.5 0 0 1 -1.5 -1.5v-13a1.5 1.5 0 0 1 1.5 -1.5zM4 17l5-5 4 4 3-3 4 4', ple: 'M7 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z' },
    'Mercat': { linia: 'M4 8h16l-1.5 11.5H5.5L4 8zM8.5 8l3-4.5M15.5 8l-3-4.5M9 12v4M15 12v4', ple: '' },
    'Cinema': { linia: 'M4.5 8h15a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1 -1.5 1.5h-15a1.5 1.5 0 0 1 -1.5 -1.5v-9a1.5 1.5 0 0 1 1.5 -1.5zM4 8l3.5-3.5 3 3M10 4.2l3 3M16 4l3 3', ple: '' },
    'Taller': { linia: 'M14 6l4 4M16 4l4 4-2 2-4-4zM14 8l-9 9 1.5 1.5 9-9', ple: '' },
    'Activitat infantil': { linia: 'M12 3c3 0 5 2.5 5 6s-2 6-5 6-5-2.5-5-6 2-6 5-6zM12 15v3M10.5 21c0-1.5 3-1.5 3-3', ple: '' },
    'Patrimoni i tradicions': { linia: 'M4 9l8-5 8 5zM6 9v8M10 9v8M14 9v8M18 9v8M4 20h16M5 17h14', ple: '' },
    'Concentració': { linia: 'M7.5 19v-2.5a4.5 4.5 0 0 1 9 0V19M2 19v-1.6a3.6 3.6 0 0 1 3.5-3.6M22 19v-1.6a3.6 3.6 0 0 0-3.5-3.6', ple: 'M9.6 6a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0zM3.5 8.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0zM16.5 8.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z' },
    'Esports': { linia: 'M8 3l3 5.5M16 3l-3 5.5M6.5 14.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0z', ple: 'M10.1 14.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0 -3.8 0z' },
    'Vida associativa': { linia: 'M7.8 12a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0z', ple: 'M10.2 3.8a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0zM18.4 12a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0zM10.2 20.2a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0zM2 12a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0z' }
  };

  // Un full de calendari: un acte sense categoria, o d'una categoria nova que encara no té dibuix.
  var PER_DEFECTE = { linia: 'M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2zM4 9h16M8.5 3v4M15.5 3v4', ple: '' };

  /** { linia, ple }, o null si l'element no és de «Què fas?». */
  function iconaDe(e) {
    if (e.font !== 'Què fas?') return null;
    return Object.prototype.hasOwnProperty.call(PER_CATEGORIA, e.categoria) ? PER_CATEGORIA[e.categoria] : PER_DEFECTE;
  }

  var icones = { iconaDe: iconaDe };
  if (typeof module !== 'undefined' && module.exports) module.exports = icones;
  else arrel.Icones = icones;
})(typeof window !== 'undefined' ? window : globalThis);
