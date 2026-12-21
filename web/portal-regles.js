// ---------------------------------------------------------------------------
// REGLES DEL PORTAL — què es mostra (com es dibuixa és a portal.js)
//
// Només rep dades i retorna dades, sense tocar la pàgina: per això es prova
// amb node (proves/portal-regles.test.js). El navegador el carrega abans de
// portal.js i el troba a window.ReglesPortal.
//   dades    /portal/dades.json (capes, pobles, elements)
//   actives  { capa: true o false }
//   poble    codi INSEE, o '' per a tot el país
// ---------------------------------------------------------------------------

(function (arrel) {
  'use strict';

  /** D-05: les capes d'avui, actives; els arxius, no. */
  function activesPerDefecte(capes) {
    var actives = {};
    capes.forEach(function (c) { actives[c.k] = !c.arxiu; });
    return actives;
  }

  /** El poble d'un element, o '' si no en té o no és al mapa. */
  function pobleDe(dades, e) { return e.poble && dades.pobles[e.poble] ? e.poble : ''; }

  /** Quants elements actius té cada poble: la mida dels cercles. */
  function compta(dades, actives) {
    var n = {};
    dades.elements.forEach(function (e) {
      var p = pobleDe(dades, e);
      if (p && actives[e.capa]) n[p] = (n[p] || 0) + 1;
    });
    return n;
  }

  function dies(e) { return e.data_fi ? (new Date(e.data_fi) - new Date(e.data_inici)) / 864e5 : 0; }

  /** D-21: per a tot el país, només els actes amb imatge, no periòdics i de 5 dies o menys. */
  function properes(dades, avui) {
    return dades.elements.filter(function (e) {
      return e.capa === 'agenda' && !e.periodicitat && e.imatge && e.data_inici >= avui && dies(e) <= 5;
    }).sort(function (a, b) { return a.data_inici < b.data_inici ? -1 : a.data_inici > b.data_inici ? 1 : 0; });
  }

  /**
   * Les seccions de la fitxa, en l'ordre de web/capes.json:
   * [{ titol, subtitol, targeta, elements, buit }]. Una secció buida només
   * surt si porta un text per dir-ho («buit»), i mai a la fitxa de tot el país.
   */
  function seccions(dades, actives, poble, avui) {
    var out = [];
    if (!poble && actives.agenda) {
      out.push({ titol: 'Properes activitats', subtitol: 'Què fas? · tot el país', targeta: 'cartell', elements: properes(dades, avui), buit: '' });
    }
    dades.capes.forEach(function (c) {
      if (!actives[c.k] || (!poble && c.k === 'agenda')) return;
      c.seccions.forEach(function (s) {
        out.push({
          titol: s.titol, subtitol: s.subtitol, targeta: s.targeta, buit: (poble && s.buit) || '',
          elements: dades.elements.filter(function (e) {
            return e.capa === c.k && (!s.font || s.font === e.font) && pobleDe(dades, e) === poble;
          }),
        });
      });
    });
    return out.filter(function (s) { return s.elements.length || s.buit; });
  }

  /** S12: el poble s'ha deduït i ningú no l'ha confirmat. */
  function aValidar(e) { return e.poble_estat === 'proposat'; }

  var regles = { activesPerDefecte: activesPerDefecte, compta: compta, seccions: seccions, aValidar: aValidar };
  if (typeof module !== 'undefined' && module.exports) module.exports = regles;
  else arrel.ReglesPortal = regles;
})(typeof window !== 'undefined' ? window : globalThis);
