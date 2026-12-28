// ---------------------------------------------------------------------------
// PORTAL «Catalunya del Nord viva» — mapa, capes, fitxa de poble, cerca
// Aquí només es dibuixa; què es mostra ho decideix portal-regles.js, i la
// finestra de cada contingut és a previa.js.
//
// Llegeix /portal/dades.json (fet cada nit per eines/actualitza.js i
// eines/construeix.js). L'adreça diu què hi ha obert:
//   /#66049     la fitxa d'un poble
//   /#memoria   una sola capa (les claus de web/capes.json)
//   /#66049.agenda.musica   un poble i les capes que s'han triat
// Cada poble obert és un pas enrere del navegador; canviar de capa, no.
// Regles que no es toquen:
//   S6  tot text de les fonts entra amb textContent, MAI amb innerHTML
//   S12 un poble deduït automàticament porta «a validar»
// ---------------------------------------------------------------------------

(function () {
  'use strict';

  var R = window.ReglesPortal; // què es mostra: portal-regles.js
  var P = window.Previa;       // la finestra i les peces comunes: previa.js
  var el = P.el; var data = P.data; var quan = P.quan; var imatge = P.imatge;
  var MAX = 6; // elements per secció abans de «Veure'n més»

  var avui = window.Calendari.avui(); // el dia de la visita, no el de la construcció
  var actives = {};

  var D = null;           // dades.json
  var quants = {};        // INSEE -> elements actius
  var actual = '';        // poble obert ('' = tot el país)

  var mapa = document.getElementById('mapa');
  var cercles = document.getElementById('cercles');
  var fitxa = document.getElementById('fitxa');
  var portal = document.getElementById('portal');
  var capes = document.getElementById('capes');
  var etiqueta = document.getElementById('etiqueta');
  var SVG = 'http://www.w3.org/2000/svg';

  function nomPoble(insee) { return D.pobles[insee] ? D.pobles[insee].ca : ''; }
  function mostra(x) { P.mostra(x, nomPoble(x.poble)); }

  // --- capes ------------------------------------------------------------------
  function compta(k) { return D.elements.filter(function (e) { return e.capa === k; }).length; }
  function enFrances(text) { var f = el('span', 'fr-petit', text); f.lang = 'fr'; return f; }
  function pintaCapes() { // una sola vegada; després, marcaCapes
    D.grups.forEach(function (g) {
      var grup = el('div', 'grup-capes'); grup.setAttribute('role', 'group'); grup.setAttribute('aria-label', g.ca);
      var t = el('p', 'grup-nom', g.ca + ' '); t.appendChild(enFrances(g.fr)); grup.appendChild(t);
      D.capes.filter(function (c) { return c.grup === g.k; }).forEach(function (c) {
        var b = el('button', 'capa'); b.type = 'button'; b.dataset.capa = c.k;
        b.appendChild(el('i'));
        var nom = el('span', 'capa-nom', c.ca + ' '); nom.appendChild(enFrances(c.fr)); b.appendChild(nom);
        var n = el('small', '', compta(c.k) + ' '); if (c.credit) n.appendChild(el('span', '', c.credit)); b.appendChild(n);
        grup.appendChild(b);
      });
      capes.appendChild(grup);
    });
    marcaCapes();
  }
  function marcaCapes() {
    capes.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', actives[b.dataset.capa] ? 'true' : 'false'); });
  }
  capes.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-capa]');
    if (!b) return;
    actives[b.dataset.capa] = !actives[b.dataset.capa];
    marcaCapes(); pinta(); desaAdreca(false);
  });

  // --- mapa -------------------------------------------------------------------
  function pintaCercles() {
    cercles.replaceChildren();
    quants = R.compta(D, actives);
    Object.keys(D.pobles).forEach(function (insee) {
      var n = quants[insee]; var c = D.pobles[insee].c;
      if (!n || !c) return;
      var k = document.createElementNS(SVG, 'circle');
      k.setAttribute('cx', c[0]); k.setAttribute('cy', c[1]);
      k.setAttribute('r', (3 + 3 * Math.sqrt(n)).toFixed(1));
      if (insee === actual) k.setAttribute('class', 'triat');
      cercles.appendChild(k);
    });
  }
  function marca(insee) {
    mapa.querySelectorAll('path').forEach(function (p) { p.classList.toggle('triat', p.dataset.poble === insee); });
  }
  mapa.addEventListener('click', function (ev) {
    var p = ev.target.closest('path[data-poble]');
    obre(p ? p.dataset.poble : '');
    if (p && window.innerWidth < 860) fitxa.scrollIntoView({ behavior: 'smooth' });
  });
  mapa.addEventListener('keydown', function (ev) {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.dataset && ev.target.dataset.poble) { ev.preventDefault(); obre(ev.target.dataset.poble); alaFitxa(); }
  });
  document.getElementById('salta-mapa').addEventListener('click', function (ev) { ev.preventDefault(); alaFitxa(); }); // sense tocar l'adreça
  mapa.addEventListener('mousemove', function (ev) {
    var p = ev.target.closest('path[data-poble]');
    if (!p || !D) { etiqueta.hidden = true; return; }
    var r = mapa.parentNode.getBoundingClientRect(); var n = quants[p.dataset.poble];
    etiqueta.textContent = nomPoble(p.dataset.poble) + (n ? ' · ' + n : '');
    etiqueta.hidden = false;
    etiqueta.style.left = (ev.clientX - r.left + 12) + 'px';
    etiqueta.style.top = (ev.clientY - r.top + 12) + 'px';
  });
  mapa.addEventListener('mouseleave', function () { etiqueta.hidden = true; });

  // --- fitxa ------------------------------------------------------------------
  function seccio(x, plegada) {
    var elements = x.elements; var pinta = TARGETES[x.targeta];
    var s = el(plegada ? 'details' : 'section', 'bloc-fitxa');
    var h = el(plegada ? 'summary' : 'h3'); h.appendChild(el('b', '', x.titol)); h.appendChild(el('span', '', x.subtitol + ' · ' + elements.length)); s.appendChild(h);
    if (!elements.length) { s.appendChild(el('p', 'buit', x.buit)); return s; }
    var cos = el('div', x.targeta === 'cartell' ? 'llista' : 'mur');
    elements.slice(0, MAX).forEach(function (x) { cos.appendChild(pinta(x)); });
    s.appendChild(cos);
    if (elements.length > MAX) {
      var mes = el('button', 'boto-mes'); mes.type = 'button';
      var desplegada = false;
      var retol = function () {
        mes.textContent = desplegada ? 'Plega la llista · replier' : "Veure'n " + (elements.length - MAX) + ' més · voir plus';
        mes.setAttribute('aria-expanded', desplegada ? 'true' : 'false');
      };
      mes.addEventListener('click', function () {
        desplegada = !desplegada; retol();
        if (desplegada) {
          elements.slice(MAX).forEach(function (x) { cos.appendChild(pinta(x)); });
          cos.children[MAX].focus({ preventScroll: true }); // el teclat continua pel primer de nou
        } else {
          while (cos.children.length > MAX) cos.lastChild.remove();
          mes.scrollIntoView({ block: 'center' });
        }
      });
      retol();
      s.appendChild(mes);
    }
    return s;
  }
  function on(x) { return actual ? '' : nomPoble(x.poble); } // a la fitxa d'un poble, ja se sap
  function credit(x) { return x.credit ? el('span', 'credit', 'Foto · Photo © ' + x.credit) : ''; } // D-59
  function avalida(x) { return R.aValidar(x) ? el('span', 'a-validar', 'poble a validar · village à valider') : null; }
  function cartell(x) { // estil «Què fas?»: cartell inclinat + banderola
    var b = el('button', 'cartell'); b.type = 'button';
    var p = el('span', 'cartell-imatge'); p.appendChild(imatge(x));
    if (x.categoria) p.appendChild(el('span', 'banderola-petita', x.categoria));
    b.appendChild(p);
    var t = el('span', 'cartell-text');
    t.appendChild(el('span', 'tt', x.titol));
    t.appendChild(el('span', 'pl', [nomPoble(x.poble) || x.comarca, x.lloc].filter(Boolean).join(' · ')));
    t.appendChild(el('span', 'dt', quan(x)));
    t.append(credit(x));
    b.appendChild(t);
    b.addEventListener('click', function () { mostra(x); });
    return b;
  }
  function vinyeta(x) { // miniatura en mur
    var b = el('button', 'vinyeta'); b.type = 'button';
    var im = el('span', 'vinyeta-imatge'); im.appendChild(imatge(x)); im.appendChild(el('b', '', x.font)); b.appendChild(im);
    b.appendChild(el('span', 'tt', x.titol));
    if (on(x)) b.appendChild(el('span', 'pl', on(x)));
    var v = avalida(x); if (v) b.appendChild(v);
    if (x.data_inici) b.appendChild(el('span', 'dt', data(x.data_inici)));
    b.append(credit(x));
    b.addEventListener('click', function () { mostra(x); });
    return b;
  }
  function linia(x) { // llista breu (escoles, comerços)
    var li = el('button', 'linia'); li.type = 'button';
    li.appendChild(el('span', 'tt', x.titol));
    li.appendChild(el('span', 's', [on(x), x.categoria, x.descripcio_ca].filter(Boolean).join(' · ')));
    li.addEventListener('click', function () { mostra(x); });
    return li;
  }
  var TARGETES = { cartell: cartell, vinyeta: vinyeta, linia: linia };
  function alaFitxa() { fitxa.focus(); }
  /** Obre un poble, o tot el país amb '', com un pas nou: el botó «enrere» torna al d'abans. */
  function obre(insee) {
    if (!D) return;
    var nou = D.pobles[insee] ? insee : '';
    var canvia = nou !== actual;
    actual = nou;
    if (canvia) { respostes.replaceChildren(); cerca.value = nomPoble(actual); } // el camp diu sempre el poble que es veu
    pinta(); desaAdreca(canvia);
  }
  /** L'adreça diu el poble i les capes: es pot copiar i recarregar. */
  function desaAdreca(pas) {
    var h = R.escriuAdreca(D.capes, actives, actual);
    history[pas ? 'pushState' : 'replaceState']({ portal: true }, '', h ? '#' + h : location.pathname);
  }
  function capCapa() { return !D.capes.some(function (c) { return actives[c.k]; }); }
  function pinta() {
    marca(actual); pintaCercles();
    fitxa.replaceChildren();
    if (!actual) return tot();
    var p = D.pobles[actual];
    var torna = el('button', 'boto-mes', '← Tota Catalunya del Nord'); torna.type = 'button';
    torna.addEventListener('click', function () { obre(''); alaFitxa(); });
    fitxa.appendChild(torna);
    fitxa.appendChild(el('p', 'comarca', p.co));
    fitxa.appendChild(el('h2', '', p.ca));
    var fr = el('p', 'fr', p.fr); fr.lang = 'fr'; fitxa.appendChild(fr);
    var s = R.seccions(D, actives, actual, avui);
    if (capCapa()) fitxa.appendChild(avisCapes());
    else if (!s.length) fitxa.appendChild(el('p', 'buit', 'Res a les capes actives per a aquest poble. · Rien pour ce village.'));
    s.forEach(function (x) { fitxa.appendChild(seccio(x)); });
  }
  function avisCapes() { return el('p', 'buit', "Cap capa activa: tria'n una als botons d'Ahir, Avui o Demà. · Aucune couche active : choisissez-en une."); }
  function resta(mostrats) { // el botó compta tots els actes; la llista de tot el país, no (D-21)
    var n = compta('agenda') - mostrats;
    if (n <= 0) return null;
    var p = el('p', 'buit', 'I ' + n + ' més, de llarga durada, que es repeteixen o sense cartell: ');
    var a = el('a', '', 'totes les activitats · toutes les activités'); a.href = '/activitats/';
    p.appendChild(a);
    return p;
  }
  function tot() { // la primera secció oberta; les altres, plegades: les darreres novetats ja són als prestatges de sota
    fitxa.appendChild(el('h2', 'fitxa-pais', 'Tota Catalunya del Nord'));
    var ajuda = el('p', 'buit', 'Tria un poble al mapa. '); var fr = el('span', '', 'Choisissez un village sur la carte.'); fr.lang = 'fr';
    ajuda.appendChild(fr); fitxa.appendChild(ajuda);
    if (capCapa()) fitxa.appendChild(avisCapes());
    R.seccions(D, actives, '', avui).forEach(function (x, i) {
      var s = seccio(x, i > 0); fitxa.appendChild(s);
      var nota = i === 0 && actives.agenda ? resta(x.elements.length) : null;
      if (nota) s.appendChild(nota);
    });
  }

  // --- cerca ------------------------------------------------------------------
  var cerca = document.getElementById('cerca');
  var respostes = document.getElementById('cerca-respostes');
  function ves(insee) { // del camp de cerca al que s'ha trobat
    obre(insee);
    respostes.replaceChildren(); cerca.value = nomPoble(insee); // també si ja era el poble obert
    fitxa.focus({ preventScroll: true });
    (window.innerWidth < 860 ? fitxa : portal).scrollIntoView({ behavior: 'smooth' });
  }
  function busca() {
    if (!D) return;
    var text = cerca.value;
    if (!text.trim()) return respostes.replaceChildren(el('span', '', "Escriu el nom d'un poble · Écrivez le nom d'un village"));
    var trobats = R.trobaPobles(D, text);
    if (trobats.length === 1) return ves(trobats[0]);
    if (trobats.length) {
      respostes.replaceChildren(el('span', '', trobats.length > MAX ? trobats.length + ' pobles. Quin? · ' + trobats.length + ' villages. Lequel ?' : 'Quin? · Lequel ?'));
      proposa(trobats.slice(0, MAX));
      if (trobats.length > MAX) {
        var tots = el('button', '', 'Tots · Tous'); tots.type = 'button';
        tots.addEventListener('click', function () { tots.remove(); proposa(trobats.slice(MAX)); respostes.children[MAX + 1].focus(); }); // després del text i dels primers
        respostes.appendChild(tots);
      }
      return;
    }
    obre(''); cerca.value = text; // el poble d'abans no respon al que s'ha buscat
    var semblants = R.poblesSemblants(D, text);
    respostes.replaceChildren(el('span', '', 'Cap poble amb aquest nom · Aucun village de ce nom' + (semblants.length ? '. Potser · Peut-être :' : '')));
    proposa(semblants);
  }
  function proposa(pobles) {
    pobles.forEach(function (insee) {
      var b = el('button', '', nomPoble(insee)); b.type = 'button';
      b.addEventListener('click', function () { ves(insee); });
      respostes.appendChild(b);
    });
  }
  cerca.form.addEventListener('submit', function (ev) { ev.preventDefault(); busca(); });
  cerca.addEventListener('change', function () { // triat a la llista del navegador: el nom és exacte
    var t = R.trobaPobles(D || { pobles: {} }, cerca.value);
    if (t.length === 1 && nomPoble(t[0]) === cerca.value) ves(t[0]);
  });

  // --- l'adreça: el poble i les capes (com s'escriu: portal-regles.js) -----------
  function segonsAdreca() {
    var h = location.hash.slice(1);
    var diu = R.llegeixAdreca(D, h);
    actual = diu ? diu.poble : '';
    actives = diu ? diu.actives : R.activesPerDefecte(D.capes);
    respostes.replaceChildren(); cerca.value = nomPoble(actual);
    marcaCapes(); pinta(); desaAdreca(false);
    if (!diu) fitxa.prepend(el('p', 'buit', "Aquesta adreça no porta a cap poble del mapa. · Cette adresse ne mène à aucun village de la carte."));
    return h !== '';
  }
  /** «#principal» i companyia porten a un lloc de la pàgina, no són del portal. */
  function esDeLaPagina() { return location.hash.length > 1 && document.getElementById(location.hash.slice(1)) !== null; }
  // Enrere i endavant, o un enllaç «Al mapa» d'aquesta pàgina. L'enllaç no porta estat, i cal baixar fins al mapa.
  window.addEventListener('popstate', function (ev) {
    if (!D || esDeLaPagina()) return;
    segonsAdreca();
    if (!ev.state) portal.scrollIntoView();
  });

  // --- inici ------------------------------------------------------------------
  fetch('/portal/dades.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (dades) {
    D = dades;
    D.elements = window.Calendari.vigents(D.elements, D.capes, avui); // els cercles, els nombres i les fitxes surten d'aquí
    var noms = document.getElementById('noms-pobles');
    Object.keys(D.pobles).map(function (k) { return D.pobles[k].ca; }).sort(function (a, b) { return a.localeCompare(b, 'ca'); })
      .forEach(function (n) { var o = document.createElement('option'); o.value = n; noms.appendChild(o); });
    pintaCapes();
    if (esDeLaPagina()) { actives = R.activesPerDefecte(D.capes); marcaCapes(); pinta(); }
    else if (segonsAdreca()) portal.scrollIntoView();
  }).catch(function () {
    fitxa.replaceChildren(el('p', 'buit', "No s'han pogut carregar les dades. Torna-ho a provar més tard."));
  });
})();
