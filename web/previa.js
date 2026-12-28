// ---------------------------------------------------------------------------
// PRÈVIA — la finestra que ensenya un contingut abans d'enviar a la font (D-06)
//
// La fan servir el mapa (portal.js) i qualsevol targeta feta a la construcció
// amb data-previa: l'element sencer hi va escrit, no cal carregar res més. Sense
// aquest fitxer, la targeta és un enllaç normal a la font.
//   S6  tot text de les fonts entra amb textContent, MAI amb innerHTML
//   S7  un enllaç només si comença per https://
//   S10 un vídeo de YouTube o un reportatge de ràdio de Spotify només es carrega
//       quan el visitant hi clica; YouTube, des de youtube-nocookie.com
// ---------------------------------------------------------------------------

(function () {
  'use strict';

  var MESOS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.'];
  var finestra = null;

  function el(nom, classe, text) {
    var e = document.createElement(nom);
    if (classe) e.className = classe;
    if (text !== undefined && text !== null && text !== '') e.textContent = text;
    return e;
  }
  function segura(url) { return typeof url === 'string' && url.indexOf('https://') === 0 ? url : ''; }
  function data(d) { if (!d) return ''; var p = d.split('-'); return Number(p[2]) + ' ' + MESOS[Number(p[1]) - 1]; }
  function quan(x) {
    if (x.periodicitat) return x.periodicitat;
    if (window.Calendari.duraDies(x)) {
      var anys = [x.data_inici.slice(0, 4), x.data_fi.slice(0, 4)]; // l'any, només si en canvia
      if (anys[0] === anys[1]) return data(x.data_inici) + ' → ' + data(x.data_fi);
      return data(x.data_inici) + ' ' + anys[0] + ' → ' + data(x.data_fi) + ' ' + anys[1];
    }
    return data(x.data_inici) + (x.hora ? ' · ' + x.hora : '');
  }
  function idYoutube(url) {
    var m = /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_\-]{6,20})$/.exec(url || '');
    if (m) return { tipus: 'video', id: m[1] };
    m = /^https:\/\/www\.youtube\.com\/playlist\?list=([A-Za-z0-9_\-]{10,64})$/.exec(url || '');
    return m ? { tipus: 'llista', id: m[1] } : null;
  }
  function idSpotify(url) {
    var m = /^https:\/\/open\.spotify\.com\/embed\/episode\/([A-Za-z0-9]{22})$/.exec(url || '');
    return m ? m[1] : '';
  }
  /** El botó ▶. S10: cap petició a YouTube ni a Spotify abans d'aquest clic. */
  function reproductor(text, titol, adreca, posa) {
    var play = el('button', 'previa-play', text); play.type = 'button';
    play.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = adreca; f.title = titol;
      f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      posa(f, play);
    });
    return play;
  }
  function dibuix(icona) {
    var SVG = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    ['linia', 'ple'].forEach(function (com) {
      var p = document.createElementNS(SVG, 'path');
      p.setAttribute('class', 'icona-' + com); p.setAttribute('d', icona[com]); s.appendChild(p);
    });
    return s;
  }
  function imatge(x) {
    if (x.imatge && /^imatges\/[0-9a-f]{16}\.(jpg|png|webp)$/.test(x.imatge)) {
      var i = el('img'); i.src = '/' + x.imatge; i.alt = ''; i.loading = 'lazy'; return i;
    }
    var icona = window.Icones.iconaDe(x);
    var buit = el('span', 'sense-imatge', icona ? '' : x.capa === 'podcasts' ? '🎙' : '✦');
    if (icona) buit.appendChild(dibuix(icona));
    return buit;
  }

  function obreFinestra() {
    if (finestra) return finestra;
    finestra = el('dialog'); finestra.id = 'previa'; finestra.setAttribute('aria-label', 'Previsualització');
    finestra.addEventListener('click', function (ev) { if (ev.target === finestra) finestra.close(); });
    finestra.addEventListener('close', function () { finestra.replaceChildren(); }); // atura el que sona
    document.body.appendChild(finestra);
    return finestra;
  }

  /** x: un element de docs/ESQUEMA.md; on: el nom del poble, si en té. */
  function mostra(x, on) {
    var previa = obreFinestra();
    previa.replaceChildren();
    var yt = idYoutube(x.url);
    var cap = el('div', 'previa-imatge' + (x.font === 'Què fas?' ? ' quadrada' : ''));
    cap.appendChild(imatge(x));
    if (yt) cap.appendChild(reproductor('▶ Mira-ho aquí · Regarder ici', x.titol,
      'https://www.youtube-nocookie.com/embed/' + (yt.tipus === 'video' ? yt.id : 'videoseries?list=' + yt.id) + '?autoplay=1',
      function (marc) { cap.replaceChildren(marc); cap.classList.add('amb-video'); }));
    var so = idSpotify(x.audio);
    if (so) cap.appendChild(reproductor('▶ Escolta-ho aquí · Écouter ici', x.titol, 'https://open.spotify.com/embed/episode/' + so,
      function (marc, boto) { marc.className = 'previa-so'; boto.remove(); cap.after(marc); }));
    previa.appendChild(cap);
    var cos = el('div', 'previa-cos');
    cos.appendChild(el('p', 'comarca', [x.font, on || x.comarca].filter(Boolean).join(' · ')));
    cos.appendChild(el('h2', '', x.titol));
    if (x.data_inici || x.periodicitat) cos.appendChild(el('p', 'dt', quan(x)));
    if (x.lloc) cos.appendChild(el('p', 'pl', x.lloc));
    if (x.organitza) cos.appendChild(el('p', 'pl', 'Organitza: ' + x.organitza));
    if (x.categoria && x.capa !== 'agenda') cos.appendChild(el('p', 'pl', x.categoria));
    if (x.descripcio_ca) cos.appendChild(el('p', '', x.descripcio_ca));
    if (x.descripcio_fr) { var f = el('p', 'fr', x.descripcio_fr); f.lang = 'fr'; cos.appendChild(f); }
    if (x.credit) cos.appendChild(el('p', 'credit', 'Foto · Photo © ' + x.credit + '. Font · Source : ' + x.credit_font));
    if (window.ReglesPortal.aValidar(x)) cos.appendChild(el('p', 'nota-validar', 'Poble proposat automàticament: a validar. · Village proposé automatiquement : à valider.'));
    var accions = el('div', 'previa-accions');
    var url = segura(x.url);
    if (x.pagina) {
      var pag = el('a', 'boto boto-ple', 'Comparteix-ho · Partager'); pag.href = x.pagina;
      accions.appendChild(pag);
    }
    if (url) {
      var a = el('a', x.pagina ? 'boto' : 'boto boto-ple', yt ? 'Obre a YouTube ↗' : 'Veure a la font · Voir la source ↗');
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

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[data-previa]');
    if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; // obrir en una pestanya nova continua funcionant
    ev.preventDefault();
    mostra(JSON.parse(a.dataset.previa), a.dataset.on);
  });

  window.Previa = { el: el, data: data, quan: quan, imatge: imatge, mostra: mostra };
})();
