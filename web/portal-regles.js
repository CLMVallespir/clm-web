// ---------------------------------------------------------------------------
// REGLES DEL PORTAL — què es mostra (com es dibuixa és a portal.js)
//
// Només rep dades i retorna dades, sense tocar la pàgina: per això es prova
// amb node (proves/portal-regles.test.js). El navegador el carrega abans de
// portal.js, i després de calendari.js, i el troba a window.ReglesPortal.
//   dades    /portal/dades.json (capes, pobles, elements)
//   actives  { capa: true o false }
//   poble    codi INSEE, o '' per a tot el país
// ---------------------------------------------------------------------------

(function (arrel) {
  'use strict';

  var calendari = typeof module !== 'undefined' && module.exports ? require('./calendari.js') : arrel.Calendari;

  /** D-37: les capes d'avui i de demà, actives; les d'ahir, no. */
  function activesPerDefecte(capes) {
    var actives = {};
    capes.forEach(function (c) { actives[c.k] = c.grup !== 'ahir'; });
    return actives;
  }

  /** Una sola capa oberta: és on porten els enllaços «Al mapa» (/#memoria). */
  function nomesCapa(capes, k) {
    var actives = {};
    capes.forEach(function (c) { actives[c.k] = c.k === k; });
    return actives;
  }

  /** «St. Llorenç», «Saint-Laurent» i «sant llorenc» s'han de poder trobar igual. */
  function pla(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim()
      .replace(/\b(sant|saint)\b/g, 'st').replace(/\b(santa|sainte)\b/g, 'ste')
      .replace(/^(el|la|els|les|le|l) (?=.)/, '');
  }

  /**
   * Els pobles que responen a un text, en català o en francès, del més semblant
   * al menys. Un nom exacte surt sol.
   */
  function trobaPobles(dades, text) {
    var q = pla(text);
    if (!q) return [];
    var trobats = Object.keys(dades.pobles).map(function (k) {
      var p = dades.pobles[k];
      var punts = Math.min.apply(null, [p.ca, p.fr].map(function (nom) {
        var n = pla(nom);
        return n === q ? 0 : n.indexOf(q) === 0 ? 1 : (' ' + n).indexOf(' ' + q) > 0 ? 2 : 9;
      }));
      return { k: k, punts: punts, nom: p.ca };
    }).filter(function (x) { return x.punts < 9; })
      .sort(function (a, b) { return a.punts - b.punts || a.nom.localeCompare(b.nom, 'ca'); });
    if (trobats.length && trobats[0].punts === 0) trobats = trobats.filter(function (x) { return x.punts === 0; });
    return trobats.map(function (x) { return x.k; });
  }

  /** Lletres que s'han de canviar, treure o posar per anar d'un text a l'altre. */
  function lletresDeDiferencia(a, b) {
    var fila = [];
    for (var j = 0; j <= b.length; j++) fila[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var abans = fila[0]; fila[0] = i;
      for (j = 1; j <= b.length; j++) {
        var canvi = abans + (a[i - 1] === b[j - 1] ? 0 : 1);
        abans = fila[j];
        fila[j] = Math.min(canvi, fila[j] + 1, fila[j - 1] + 1);
      }
    }
    return fila[b.length];
  }

  /** «Perpinà»: els tres pobles més semblants, a una lletra (dues, si el nom és llarg). */
  function poblesSemblants(dades, text) {
    var q = pla(text); var marge = q.length < 4 ? 0 : q.length < 8 ? 1 : 2;
    return Object.keys(dades.pobles).map(function (k) {
      var p = dades.pobles[k];
      return { k: k, d: Math.min(lletresDeDiferencia(q, pla(p.ca)), lletresDeDiferencia(q, pla(p.fr))) };
    }).filter(function (x) { return marge && x.d <= marge; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, 3).map(function (x) { return x.k; });
  }

  // L'adreça del portal, darrere del #, a trossos separats per punts:
  //   66049              un poble, amb les capes de sempre
  //   memoria            una sola capa, tot el país
  //   66049.agenda.musica   un poble i unes capes; «cap» si no n'hi ha cap d'activa
  function claus(actives) { return Object.keys(actives).filter(function (k) { return actives[k]; }); }

  function escriuAdreca(capes, actives, poble) {
    var obertes = claus(actives).join('.');
    var trossos = poble ? [poble] : [];
    if (obertes !== claus(activesPerDefecte(capes)).join('.')) trossos.push(obertes || 'cap');
    return trossos.join('.');
  }

  /** { poble, actives }, o null si l'adreça diu alguna cosa que no existeix. */
  function llegeixAdreca(dades, adreca) {
    var trossos = adreca ? adreca.split('.') : [];
    var poble = Object.prototype.hasOwnProperty.call(dades.pobles, trossos[0]) ? trossos.shift() : '';
    if (!trossos.length) return { poble: poble, actives: activesPerDefecte(dades.capes) };
    var actives = nomesCapa(dades.capes, '');
    var bones = trossos.every(function (k) {
      if (k === 'cap') return trossos.length === 1;
      if (!Object.prototype.hasOwnProperty.call(actives, k)) return false;
      actives[k] = true;
      return true;
    });
    return bones ? { poble: poble, actives: actives } : null;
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

  // La vida del país: el que distingeix el portal d'una agenda turística.
  var DEL_PAIS = /catal[aà]|sardan|\brif(l|fl)|gegant|castell(s|ers)\b|\bti[oó]\b|pessebre|goigs|cobla|havaner|correfoc|gralla|aplec|cantada|caramelles|\breis\b|bressola/i;
  function delPais(e) { return DEL_PAIS.test([e.titol, e.organitza, e.descripcio_ca].filter(Boolean).join(' ')); }

  /**
   * D-21: per a tot el país, només els actes amb imatge, no periòdics i de 5 dies o menys.
   * D-59: també els que tenen imatge i no la podem ensenyar perquè no se'n sap l'autor.
   * D-36: primer la vida del país dels set dies que vénen; després, tot per ordre de data.
   */
  function properes(dades, avui) {
    var limit = new Date(Date.parse(avui + 'T00:00:00Z') + 7 * 864e5).toISOString().slice(0, 10);
    function clau(e) { return (e.data_inici < limit && delPais(e) ? '0' : '1') + e.data_inici; }
    return dades.elements.filter(function (e) {
      return e.capa === 'agenda' && !e.periodicitat && (e.imatge || e.imatge_amagada) && e.data_inici >= avui && calendari.dies(e) <= 5;
    }).sort(function (a, b) { return clau(a) < clau(b) ? -1 : clau(a) > clau(b) ? 1 : 0; });
  }

  /**
   * Les seccions de la fitxa (d'un poble, o tot el país), en l'ordre de web/capes.json:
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
            return e.capa === c.k && (!s.font || s.font === e.font) && (!poble || pobleDe(dades, e) === poble);
          }),
        });
      });
    });
    return out.filter(function (s) { return s.elements.length || s.buit; });
  }

  /** S12: el poble s'ha deduït i ningú no l'ha confirmat. */
  function aValidar(e) { return e.poble_estat === 'proposat'; }

  var regles = { activesPerDefecte: activesPerDefecte, nomesCapa: nomesCapa, trobaPobles: trobaPobles, poblesSemblants: poblesSemblants, escriuAdreca: escriuAdreca, llegeixAdreca: llegeixAdreca, compta: compta, seccions: seccions, delPais: delPais, aValidar: aValidar };
  if (typeof module !== 'undefined' && module.exports) module.exports = regles;
  else arrel.ReglesPortal = regles;
})(typeof window !== 'undefined' ? window : globalThis);
