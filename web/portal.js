// ---------------------------------------------------------------------------
// PORTAL «Catalunya Nord viva» — mapa, capes, fitxa de poble, previsualització
//
// Llegeix /portal/dades.json (fet cada nit per eines/actualitza.js i
// eines/construeix.js). Regles que no es toquen:
//   S6  tot text de les fonts entra amb textContent, MAI amb innerHTML
//   S7  un enllaç només si comença per https://
//   S10 un vídeo de YouTube només es carrega quan el visitant hi clica,
//       i des de youtube-nocookie.com
//   S12 un poble deduït automàticament porta «a validar»
// ---------------------------------------------------------------------------

(function () {
  'use strict';

  var CAPES = [
    { k: 'agenda', ca: 'Agenda', fr: 'Agenda', font: 'Què fas?', arxiu: false },
    { k: 'actualitat', ca: 'Actualitat', fr: 'Actualité', font: 'Ràdio Arrels', arxiu: false },
    { k: 'aprendre', ca: 'Aprendre', fr: 'Apprendre', font: 'cursos i escoles', arxiu: false },
    { k: 'en-catala', ca: 'En català', fr: 'En catalan', font: 'comerços', arxiu: false },
    { k: 'memoria', ca: 'Memòria', fr: 'Mémoire', font: 'TVallespir', arxiu: true },
    { k: 'podcasts', ca: 'Pòdcasts', fr: 'Podcasts', font: 'Ràdio Arrels', arxiu: true },
    { k: 'musica', ca: 'Música', fr: 'Musique', font: 'Singlantana Sound', arxiu: true },
  ];
  var MESOS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];
  var MAX = 6; // elements per secció abans de «Veure'n més»

  var actives = {};
  CAPES.forEach(function (c) { actives[c.k] = !c.arxiu; }); // D-05

  var D = null;           // dades.json
  var perPoble = {};      // INSEE -> elements
  var senseePoble = [];   // elements sense poble
  var actual = '';        // poble obert ('' = tot el país)

  var mapa = document.getElementById('mapa');
  var cercles = document.getElementById('cercles');
  var fitxa = document.getElementById('fitxa');
  var previa = document.getElementById('previa');
  var capes = document.getElementById('capes');
  var etiqueta = document.getElementById('etiqueta');
  var SVG = 'http://www.w3.org/2000/svg';

  // --- petites eines ----------------------------------------------------------
  function el(nom, classe, text) {
    var e = document.createElement(nom);
    if (classe) e.className = classe;
    if (text !== undefined && text !== null && text !== '') e.textContent = text;
    return e;
  }
  function segura(url) { return typeof url === 'string' && url.indexOf('https://') === 0 ? url : ''; }
  function avui() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function data(d) { if (!d) return ''; var p = d.split('-'); return Number(p[2]) + ' ' + MESOS[Number(p[1]) - 1]; }
  function quan(x) {
    if (x.periodicitat) return x.periodicitat;
    if (x.data_fi && x.data_fi !== x.data_inici) return data(x.data_inici) + ' → ' + data(x.data_fi);
    return data(x.data_inici) + (x.hora ? ' · ' + x.hora : '');
  }
  function nomPoble(insee) { return D.pobles[insee] ? D.pobles[insee].ca : ''; }
  function idYoutube(url) {
    var m = /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_\-]{6,20})$/.exec(url || '');
    if (m) return { tipus: 'video', id: m[1] };
    m = /^https:\/\/www\.youtube\.com\/playlist\?list=([A-Za-z0-9_\-]{10,64})$/.exec(url || '');
    return m ? { tipus: 'llista', id: m[1] } : null;
  }
  function imatge(x) {
    if (x.imatge && /^imatges\/[0-9a-f]{16}\.(jpg|png|webp)$/.test(x.imatge)) {
      var i = el('img'); i.src = '/' + x.imatge; i.alt = ''; i.loading = 'lazy'; return i;
    }
    return el('span', 'sense-imatge', x.capa === 'podcasts' ? '🎙' : '✦');
  }

  // --- capes ------------------------------------------------------------------
  function compta(k) { return D.elements.filter(function (e) { return e.capa === k; }).length; }
  function pintaCapes() {
    capes.replaceChildren();
    [['Avui', "Aujourd'hui", false], ['Arxius', 'Archives', true]].forEach(function (g) {
      var grup = el('div', 'grup-capes');
      var t = el('span', 'grup-nom', g[0]); t.appendChild(el('span', 'fr-petit', g[1])); grup.appendChild(t);
      CAPES.filter(function (c) { return c.arxiu === g[2]; }).forEach(function (c) {
        var b = el('button', 'capa'); b.type = 'button'; b.dataset.capa = c.k;
        b.setAttribute('aria-pressed', actives[c.k] ? 'true' : 'false');
        b.appendChild(el('i'));
        b.appendChild(document.createTextNode(c.ca + ' '));
        b.appendChild(el('small', '', c.font + ' · ' + compta(c.k)));
        grup.appendChild(b);
      });
      capes.appendChild(grup);
    });
  }
  capes.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-capa]');
    if (!b) return;
    actives[b.dataset.capa] = !actives[b.dataset.capa];
    pintaCapes(); pintaCercles(); obre(actual);
  });

  // --- mapa -------------------------------------------------------------------
  function punts(insee) {
    return (perPoble[insee] || []).filter(function (e) { return actives[e.capa]; }).length;
  }
  function pintaCercles() {
    cercles.replaceChildren();
    Object.keys(D.pobles).forEach(function (insee) {
      var n = punts(insee); var c = D.pobles[insee].c;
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
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.dataset && ev.target.dataset.poble) { ev.preventDefault(); obre(ev.target.dataset.poble); }
  });
  mapa.addEventListener('mousemove', function (ev) {
    var p = ev.target.closest('path[data-poble]');
    if (!p || !D) { etiqueta.hidden = true; return; }
    var r = mapa.parentNode.getBoundingClientRect(); var n = punts(p.dataset.poble);
    etiqueta.textContent = nomPoble(p.dataset.poble) + (n ? ' · ' + n : '');
    etiqueta.hidden = false;
    etiqueta.style.left = (ev.clientX - r.left + 12) + 'px';
    etiqueta.style.top = (ev.clientY - r.top + 12) + 'px';
  });
  mapa.addEventListener('mouseleave', function () { etiqueta.hidden = true; });

  // --- fitxa ------------------------------------------------------------------
  function seccio(titol, subtitol, elements, pinta, buit) {
    if (!elements.length && !buit) return null;
    var s = el('section', 'bloc-fitxa');
    var h = el('h3'); h.appendChild(el('b', '', titol)); h.appendChild(el('span', '', subtitol + ' · ' + elements.length)); s.appendChild(h);
    if (!elements.length) { s.appendChild(el('p', 'buit', buit)); return s; }
    var cos = el('div', elements[0].capa === 'agenda' || elements[0].font === 'Què fas?' ? 'llista' : 'mur');
    elements.slice(0, MAX).forEach(function (x) { cos.appendChild(pinta(x)); });
    s.appendChild(cos);
    if (elements.length > MAX) {
      var mes = el('button', 'boto-mes', "Veure'n " + (elements.length - MAX) + ' més · voir plus'); mes.type = 'button';
      mes.addEventListener('click', function () { elements.slice(MAX).forEach(function (x) { cos.appendChild(pinta(x)); }); mes.remove(); });
      s.appendChild(mes);
    }
    return s;
  }
  function avalida(x) { return x.poble_estat === 'proposat' ? el('span', 'a-validar', 'a validar') : null; }
  function cartell(x) { // estil «Què fas?»: cartell inclinat + banderola
    var b = el('button', 'cartell'); b.type = 'button';
    var p = el('span', 'cartell-imatge'); p.appendChild(imatge(x));
    if (x.categoria) p.appendChild(el('span', 'banderola-petita', x.categoria));
    b.appendChild(p);
    var t = el('span', 'cartell-text');
    t.appendChild(el('span', 'tt', x.titol));
    t.appendChild(el('span', 'pl', [nomPoble(x.poble) || x.comarca, x.lloc].filter(Boolean).join(' · ')));
    t.appendChild(el('span', 'dt', quan(x)));
    b.appendChild(t);
    b.addEventListener('click', function () { mostra(x); });
    return b;
  }
  function vinyeta(x) { // miniatura en mur
    var b = el('button', 'vinyeta'); b.type = 'button';
    var im = el('span', 'vinyeta-imatge'); im.appendChild(imatge(x)); im.appendChild(el('b', '', x.font)); b.appendChild(im);
    b.appendChild(el('span', 'tt', x.titol));
    var v = avalida(x); if (v) b.appendChild(v);
    if (x.data_inici) b.appendChild(el('span', 'dt', data(x.data_inici)));
    b.addEventListener('click', function () { mostra(x); });
    return b;
  }
  function linia(x) { // llista breu (escoles, comerços)
    var li = el('button', 'linia'); li.type = 'button';
    li.appendChild(el('span', 'tt', x.titol));
    li.appendChild(el('span', 's', [x.categoria, x.descripcio_ca].filter(Boolean).join(' · ')));
    li.addEventListener('click', function () { mostra(x); });
    return li;
  }
  function seccions(llista, general) {
    var de = function (k) { return actives[k] ? llista.filter(function (e) { return e.capa === k; }) : []; };
    var out = [];
    if (actives.agenda) out.push(seccio("Què s'hi fa", 'Què fas?', de('agenda'), cartell, general ? '' : 'Cap activitat anunciada ara per ara.'));
    if (actives.actualitat) out.push(seccio('Actualitat', 'Ràdio Arrels', de('actualitat'), vinyeta, ''));
    if (actives.aprendre) {
      var a = de('aprendre');
      out.push(seccio('Aprendre el català', 'cursos', a.filter(function (e) { return e.font === 'Què fas?'; }), cartell, ''));
      out.push(seccio('Escoles', 'ensenyament en català · OPLC', a.filter(function (e) { return e.font !== 'Què fas?'; }), linia, ''));
    }
    if (actives['en-catala']) out.push(seccio("T'atenen en català", 'GuiaCatNord', de('en-catala'), linia, ''));
    if (actives.memoria) out.push(seccio('Memòria oral', 'TVallespir', de('memoria'), vinyeta, ''));
    if (actives.podcasts) out.push(seccio('Pòdcasts', 'Ràdio Arrels', de('podcasts'), vinyeta, ''));
    if (actives.musica) out.push(seccio('Música', 'Singlantana Sound', de('musica'), vinyeta, ''));
    return out.filter(Boolean);
  }
  function obre(insee) {
    actual = D && D.pobles[insee] ? insee : '';
    marca(actual); pintaCercles();
    fitxa.replaceChildren();
    if (!actual) return tot();
    var p = D.pobles[actual];
    var torna = el('button', 'boto-mes', '← Tota Catalunya Nord'); torna.type = 'button';
    torna.addEventListener('click', function () { obre(''); });
    fitxa.appendChild(torna);
    fitxa.appendChild(el('p', 'comarca', p.co));
    fitxa.appendChild(el('h2', '', p.ca));
    var fr = el('p', 'fr', p.fr); fr.lang = 'fr'; fitxa.appendChild(fr);
    if (p.gent) { var g = el('p', 'gentilici'); g.appendChild(el('b', '', 'Gentilici · ')); g.appendChild(document.createTextNode(p.gent)); fitxa.appendChild(g); }
    var s = seccions(perPoble[actual] || [], false);
    if (!s.length) fitxa.appendChild(el('p', 'buit', 'Res a les capes actives per a aquest poble.'));
    s.forEach(function (x) { fitxa.appendChild(x); });
  }
  function tot() {
    fitxa.appendChild(el('p', 'comarca', 'Tot el país'));
    fitxa.appendChild(el('h2', '', 'Tota Catalunya Nord'));
    fitxa.appendChild(el('p', '', "Clica un poble per veure'n la fitxa. Aquí, les properes activitats i el que encara no té poble."));
    var fr = el('p', 'fr', "Cliquez sur un village. Ici, les prochaines activités et ce qui concerne tout le pays."); fr.lang = 'fr'; fitxa.appendChild(fr);
    var t = avui();
    var dies = function (x) { return x.data_fi ? (new Date(x.data_fi) - new Date(x.data_inici)) / 864e5 : 0; };
    if (actives.agenda) {
      var properes = D.elements.filter(function (x) { return x.capa === 'agenda' && !x.periodicitat && x.imatge && x.data_inici >= t && dies(x) <= 5; })
        .sort(function (a, b) { return a.data_inici < b.data_inici ? -1 : 1; });
      var s0 = seccio('Properes activitats', 'Què fas? · tot el país', properes, cartell, '');
      if (s0) fitxa.appendChild(s0);
    }
    var s = seccions(senseePoble.filter(function (x) { return x.capa !== 'agenda'; }), true);
    s.forEach(function (x) { fitxa.appendChild(x); });
    if (!actives.memoria && !actives.podcasts && !actives.musica) {
      fitxa.appendChild(el('p', 'buit', "Activa les capes d'arxiu per veure aquí la memòria, els pòdcasts i la música."));
    }
  }

  // --- previsualització (D-06) -------------------------------------------------
  function mostra(x) {
    previa.replaceChildren();
    var yt = idYoutube(x.url);
    var cap = el('div', 'previa-imatge' + (x.font === 'Què fas?' ? ' quadrada' : ''));
    cap.appendChild(imatge(x));
    if (yt) {
      var play = el('button', 'previa-play', '▶ Mira-ho aquí · Regarder ici'); play.type = 'button';
      play.addEventListener('click', function () { // S10: res de YouTube abans d'aquest clic
        var f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + (yt.tipus === 'video' ? yt.id : 'videoseries?list=' + yt.id) + '?autoplay=1';
        f.title = x.titol; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        cap.replaceChildren(f); cap.classList.add('amb-video');
      });
      cap.appendChild(play);
    }
    previa.appendChild(cap);
    var cos = el('div', 'previa-cos');
    cos.appendChild(el('p', 'comarca', [x.font, nomPoble(x.poble) || x.comarca].filter(Boolean).join(' · ')));
    cos.appendChild(el('h2', '', x.titol));
    if (x.data_inici || x.periodicitat) cos.appendChild(el('p', 'dt', quan(x)));
    if (x.lloc) cos.appendChild(el('p', 'pl', x.lloc));
    if (x.categoria && x.capa !== 'agenda') cos.appendChild(el('p', 'pl', x.categoria));
    if (x.descripcio_ca) cos.appendChild(el('p', '', x.descripcio_ca));
    if (x.descripcio_fr) { var f = el('p', 'fr', x.descripcio_fr); f.lang = 'fr'; cos.appendChild(f); }
    if (x.poble_estat === 'proposat') cos.appendChild(el('p', 'nota-validar', 'Poble proposat automàticament: a validar. · Village proposé automatiquement : à valider.'));
    var accions = el('div', 'previa-accions');
    var url = segura(x.url);
    if (url) {
      var a = el('a', 'boto boto-ple', yt ? 'Obre a YouTube ↗' : 'Veure a la font · Voir la source ↗');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      accions.appendChild(a);
    }
    var tanca = el('button', 'boto', 'Tanca · Fermer'); tanca.type = 'button';
    tanca.addEventListener('click', function () { previa.close(); });
    accions.appendChild(tanca);
    cos.appendChild(accions);
    previa.appendChild(cos);
    previa.showModal();
  }
  previa.addEventListener('click', function (ev) { if (ev.target === previa) previa.close(); });
  previa.addEventListener('close', function () { previa.replaceChildren(); }); // atura el vídeo

  // --- cerca ------------------------------------------------------------------
  var cerca = document.getElementById('cerca');
  cerca.addEventListener('change', function () {
    var v = cerca.value.trim().toLowerCase();
    var trobat = Object.keys(D.pobles).filter(function (k) { return D.pobles[k].ca.toLowerCase() === v || D.pobles[k].fr.toLowerCase() === v; })[0];
    if (trobat) obre(trobat);
  });

  // --- inici ------------------------------------------------------------------
  fetch('/portal/dades.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (dades) {
    D = dades;
    D.elements.forEach(function (e) {
      if (e.poble && D.pobles[e.poble]) (perPoble[e.poble] = perPoble[e.poble] || []).push(e);
      else senseePoble.push(e);
    });
    var noms = document.getElementById('noms-pobles');
    Object.keys(D.pobles).map(function (k) { return D.pobles[k].ca; }).sort(function (a, b) { return a.localeCompare(b, 'ca'); })
      .forEach(function (n) { var o = document.createElement('option'); o.value = n; noms.appendChild(o); });
    pintaCapes(); pintaCercles(); obre('');
  }).catch(function () {
    fitxa.replaceChildren(el('p', 'buit', "No s'han pogut carregar les dades. Torna-ho a provar més tard."));
  });
})();
