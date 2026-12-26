// ---------------------------------------------------------------------------
// CALENDARI — s'ha acabat? dura uns quants dies? quin dia és avui? (D-53)
//
// L'únic lloc que ho decideix. El fan servir la construcció, amb node, i el mapa,
// al navegador, on és window.Calendari i es carrega el primer. La publicació de la
// nit arriba cap a les deu del matí: mentrestant, el mapa ja amaga sol el que es
// va acabar ahir.
//   e       un element (docs/ESQUEMA.md)
//   avui    AAAA-MM-DD
// ---------------------------------------------------------------------------

(function (arrel) {
  'use strict';

  /** El dia que és a Catalunya del Nord, sigui on sigui l'ordinador que ho pregunta. */
  function avui(ara) {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(ara || new Date()).split('/').reverse().join('-');
  }

  /** L'últim dia d'un element, o '' si no en té cap. */
  function dataFinal(e) { return e.data_fi || e.data_inici || ''; }

  /** L'últim dia encara compta sencer; sense cap dia, no s'acaba mai. */
  function acabat(e, avui) { return dataFinal(e) !== '' && dataFinal(e) < avui; }

  /** Dies entre el primer i l'últim: 0 si és d'un sol dia. */
  function dies(e) { return e.data_fi ? (Date.parse(e.data_fi) - Date.parse(e.data_inici)) / 864e5 : 0; }

  function duraDies(e) { return Boolean(e.data_fi) && e.data_fi !== e.data_inici; }

  /** El que encara val. Només caduquen les capes que ho diuen a web/capes.json: una notícia d'ahir no s'acaba. */
  function vigents(elements, capes, avui) {
    var caduca = {};
    capes.forEach(function (c) { caduca[c.k] = c.caduca; });
    return elements.filter(function (e) { return !caduca[e.capa] || !acabat(e, avui); });
  }

  var calendari = { avui: avui, dataFinal: dataFinal, acabat: acabat, dies: dies, duraDies: duraDies, vigents: vigents };
  if (typeof module !== 'undefined' && module.exports) module.exports = calendari;
  else arrel.Calendari = calendari;
})(typeof window !== 'undefined' ? window : globalThis);
