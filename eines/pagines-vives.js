// ---------------------------------------------------------------------------
// PÀGINES VIVES — el que es pot enviar a algú (D-27)
//
//   /acte/<id>/        una pàgina per acte: cartell, dades, «Hi anem?», calendari;
//                      quan ha passat, ho diu i porta al que ve (D-45)
//   /poble/<nom>/      una pàgina per poble (les 226, adreça estable)
//   /setmana/          el resum de la setmana
//
// Per què pàgines i no finestres del mapa: WhatsApp i Facebook només ensenyen
// el cartell si l'adreça té el seu propi HTML amb les etiquetes og:, i un
// cercador només troba el que té adreça.
//
// Tot text de les fonts passa per escapa() (S6) i tot enllaç per urlSegura() (S7).
// ---------------------------------------------------------------------------

'use strict';

const { escapa, urlSegura, talla } = require('./text');
const { dataLlegible, diaLlegible, diaIMes, suma } = require('./dates');
const { WEB, aAdreca, adrecaActe, idsDe } = require('./adreca');
const { duraDies } = require('../web/calendari.js');
const regles = require('../web/portal-regles.js');
const { iconaDe } = require('../web/icones.js');

// El formulari de Brevo, el mateix que obre el botó de subscripció de «Què fas?».
const SUBSCRIPCIO = 'https://f9bc9f9d.sibforms.com/serve/MUIFAIHaD39NvG-rdtk3KHbiOT8uomU70pKPAwSySNFopL0TP21ej-amyakMTRfRIZmEYViaWiNHGFsAiiePTf3WUMX8D6PxtcoyWRkMz6QoGUQXswZYmfRv5rjr5lnv2buIcSoHnQ7kco6LzNVrEK4cNv-hlb8tl14B9oFlprB3EeFcaGQiUZt_bauL5EuyRUkHY1iQFTLIZZm-ng==';
const MAX_SECCIO = 12;

/**
 * Posa «pagina» a cada acte i curs, i «pagina» a cada poble. Dues adreces iguals: error
 * (d'actes, no n'hi pot arribar cap: eines/porta.js).
 * Retorna:
 *   passats   els que conserven la seva: si un acte nou la fa servir, mana el nou
 *   mogudes   [adreça vella, adreça d'ara] dels actes que havien tingut un altre id (D-51)
 */
function posaAdreces({ elements, pobles }, passats = []) {
  const vistes = new Set();
  const nova = (ruta) => {
    if (vistes.has(ruta)) throw new Error(`Dues pàgines amb la mateixa adreça: ${ruta}`);
    vistes.add(ruta);
    return ruta;
  };
  for (const p of Object.values(pobles)) p.pagina = nova(`/poble/${aAdreca(p.ca)}/`);
  for (const e of elements) if (adrecaActe(e)) e.pagina = nova(adrecaActe(e));
  const lliure = (ruta) => !vistes.has(ruta) && vistes.add(ruta);
  const velles = (llista) => llista.flatMap((e) => idsDe(e).slice(1).map((id) => [adrecaActe({ ...e, id }), e.pagina])).filter(([vella]) => vella && lliure(vella));
  const mogudes = velles(elements); // abans que els passats: un acte ajornat és viu, i mana
  const conservats = passats.map((e) => ({ ...e, pagina: adrecaActe(e) })).filter((e) => lliure(e.pagina));
  return { passats: conservats, mogudes: [...mogudes, ...velles(conservats)] };
}

// --- peces ------------------------------------------------------------------

function quan(e, llengua) {
  if (e.periodicitat) return e.periodicitat;
  if (!e.data_inici) return '';
  if (duraDies(e)) {
    const dia = e.data_inici.slice(0, 4) === e.data_fi.slice(0, 4) ? diaIMes : dataLlegible; // l'any, només si en canvia
    return llengua === 'fr' ? `du ${dia(e.data_inici, 'fr')} au ${dia(e.data_fi, 'fr')}` : `${dia(e.data_inici, 'ca')} → ${dia(e.data_fi, 'ca')}`;
  }
  return diaLlegible(e.data_inici, llengua) + (e.hora ? ` · ${e.hora}` : '');
}

const fr = (t, classe = 'fr') => (t ? `<p class="${classe}" lang="fr">${escapa(t)}</p>` : '');
const dibuix = (icona) => (icona ? `<svg viewBox="0 0 24 24"><path class="icona-linia" d="${icona.linia}"/><path class="icona-ple" d="${icona.ple}"/></svg>` : '✦');
const imatge = (e, alt = '') => (e.imatge ? `<img src="/${escapa(e.imatge)}" alt="${escapa(alt)}" loading="lazy">` : `<span class="sense-imatge" aria-hidden="true">${dibuix(iconaDe(e))}</span>`);
const fora = (url) => ` href="${escapa(urlSegura(url))}" rel="noopener noreferrer" target="_blank"`;

/** Compartir sense cap script de tercers: enllaços normals, i /comparteix.js per copiar. */
function comparteix(ruta, missatge) {
  const url = WEB + ruta;
  return `<div class="comparteix" data-url="${escapa(url)}" data-text="${escapa(missatge)}">
    <a class="boto boto-ple"${fora('https://wa.me/?text=' + encodeURIComponent(`${missatge}\n${url}`))}>Envia-ho per WhatsApp <span lang="fr">· Envoyer</span></a>
    <a class="boto"${fora('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url))}>Facebook</a>
    <button class="boto boto-copia" type="button" hidden>Copia l'enllaç <span lang="fr">· Copier le lien</span></button>
  </div>`;
}

/** Targeta d'un acte: la mateixa que la fitxa del mapa, però és un enllaç. */
function targetaActe(e, pobles, perque = {}) {
  const lloc = [pobles[e.poble] ? pobles[e.poble].ca : e.comarca, e.lloc].filter(Boolean).join(' · ');
  return `<li><a class="cartell" href="${escapa(e.pagina)}">
      <span class="cartell-imatge">${imatge(e)}</span>
      <span class="cartell-text"><span class="tt">${escapa(e.titol)}</span><span class="pl">${escapa(lloc)}</span><span class="dt">${escapa(quan(e, 'ca'))}</span>${
  e.credit ? `<span class="credit">Foto · Photo © ${escapa(e.credit)}</span>` : ''}${
  perque.ca ? `<span class="perque">${escapa(perque.ca)}</span>` : ''}${perque.fr ? `<span class="perque" lang="fr">${escapa(perque.fr)}</span>` : ''}</span>
    </a></li>`;
}

/** Targeta del que és en un altre web (notícia, vídeo, comerç…). */
function targetaFora(e) {
  const cos = `<span class="tt">${escapa(e.titol)}</span><span class="s">${escapa([e.font, e.categoria, e.data_inici && !e.periodicitat ? diaIMes(e.data_inici, 'ca') : ''].filter(Boolean).join(' · '))}</span>${
    regles.aValidar(e) ? '<span class="a-validar">poble a validar <span lang="fr">· village à valider</span></span>' : ''}`;
  return `<li>${urlSegura(e.url) ? `<a class="linia"${fora(e.url)}>${cos}</a>` : `<span class="linia">${cos}</span>`}</li>`;
}

const targeta = (e, pobles) => (e.pagina ? targetaActe(e, pobles) : targetaFora(e));

// --- pàgina d'un acte -------------------------------------------------------

/** La data al títol: «Donació de sang» n'hi ha sis, i cada pàgina ha de tenir el seu. */
const dataTitol = (e) => (e.periodicitat || !e.data_inici ? ''
  : duraDies(e) ? `${diaIMes(e.data_inici, 'ca')} → ${dataLlegible(e.data_fi, 'ca')}` : dataLlegible(e.data_inici, 'ca'));

function paginaActe(e, pobles, passat = false) {
  const p = pobles[e.poble];
  const nom = p ? p.ca : e.comarca || 'Catalunya del Nord';
  const missatge = `Hi anem? · On y va ?\n${e.titol}\n${[quan(e, 'ca'), nom].filter(Boolean).join(' · ')}`;
  const calendari = !passat && e.data_inici && !e.periodicitat;
  const cos = `<article class="contingut-ample acte">
  ${passat ? '' : `<div class="acte-cartell">${imatge(e, `Cartell: ${e.titol}`)}${
    e.credit ? `<p class="credit">Foto · Photo © ${escapa(e.credit)}. Font · Source : ${escapa(e.credit_font)}</p>` : ''}</div>`}
  <div class="acte-cos">
    ${e.categoria ? `<p class="banderola">${escapa(e.categoria)}</p>` : ''}
    <h1>${escapa(e.titol)}</h1>
    ${passat ? '<p><strong>Ja ha passat.</strong> <span lang="fr">Cet événement est passé.</span></p>' : ''}
    <p class="acte-quan">${escapa(quan(e, 'ca'))}</p>
    ${e.periodicitat ? '' : fr(quan(e, 'fr'))}
    <p class="acte-lloc">${e.lloc ? escapa(e.lloc) + ' · ' : ''}${p ? `<a href="${escapa(p.pagina)}">${escapa(p.ca)}</a>` : escapa(nom)}</p>
    ${e.organitza ? `<p class="acte-organitza">Organitza <span lang="fr">· Organise</span>: <strong>${escapa(e.organitza)}</strong></p>` : ''}
    ${e.descripcio_ca ? `<p>${escapa(e.descripcio_ca)}</p>` : ''}
    ${fr(e.descripcio_fr)}
    ${passat ? '' : comparteix(e.pagina, missatge)}
    <p class="acte-accions">${calendari ? `<a href="${escapa(e.pagina)}acte.ics">Afegeix-ho al calendari <span lang="fr">· Ajouter au calendrier</span></a>` : ''}${
  urlSegura(e.url) ? `<a${fora(e.url)}>Veure a la font <span lang="fr">· Voir la source</span> ↗</a>` : ''}</p>
    ${passat ? '' : '<p class="s">Hi ha un error? Escriu-nos i digues-nos quin acte és <span lang="fr">· Une erreur ? Écrivez-nous</span>: <a href="mailto:contacte@clm.cat">contacte@clm.cat</a></p>'}
  </div>
</article>
<p class="contingut-ample centrat bloc"><a class="boto" href="/setmana/">Què més hi ha aquesta setmana <span lang="fr">· Cette semaine</span></a></p>
${dadesEstructurades(e, nom)}
<script src="/comparteix.js" defer></script>`;
  return {
    ruta: e.pagina, cos,
    titol: [e.titol, nom, dataTitol(e)].filter(Boolean).join(' · '),
    descripcio: talla([quan(e, 'ca'), nom, e.descripcio_ca || e.descripcio_fr].filter(Boolean).join(' · '), 200),
    imatge: e.imatge ? '/' + e.imatge : '',
    ics: calendari ? ics(e, nom) : '',
  };
}

const horaIso = (h) => { const m = /^(\d{1,2})\s*[:h.]\s*(\d{2})?/.exec(h || ''); return m && m[1] < 24 && (m[2] || 0) < 60 ? `${m[1].padStart(2, '0')}:${m[2] || '00'}` : ''; };

/** schema.org Event, perquè els cercadors entenguin l'acte. Són dades, no codi: la CSP no hi té res a dir. */
function dadesEstructurades(e, nom) {
  if (!e.data_inici || e.periodicitat) return '';
  const h = horaIso(e.hora);
  const dades = {
    '@context': 'https://schema.org', '@type': 'Event', name: e.titol, inLanguage: ['ca', 'fr'],
    startDate: e.data_inici + (h ? `T${h}` : ''), endDate: e.data_fi || undefined,
    description: e.descripcio_fr || e.descripcio_ca, image: e.imatge ? `${WEB}/${e.imatge}` : undefined, url: WEB + e.pagina,
    location: { '@type': 'Place', name: e.lloc || nom, address: { '@type': 'PostalAddress', addressLocality: nom, addressCountry: 'FR' } },
    organizer: e.organitza ? { '@type': 'Organization', name: e.organitza } : undefined,
  };
  return `<script type="application/ld+json">${JSON.stringify(dades).replace(/</g, '\\u003c')}</script>`;
}

/** Fitxer de calendari. Sense final, perquè les fonts no el diuen. Sense zona: l'hora és la del lloc, que és la del telèfon de qui hi va. */
function ics(e, nom) {
  const net = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, ' ');
  const dia = (d) => d.replace(/-/g, '');
  const h = horaIso(e.hora).replace(':', '');
  const dates = h && !duraDies(e)
    ? [`DTSTART:${dia(e.data_inici)}T${h}00`]
    : [`DTSTART;VALUE=DATE:${dia(e.data_inici)}`, `DTEND;VALUE=DATE:${dia(suma(e.data_fi || e.data_inici, 1))}`];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CLM//Catalunya del Nord viva//CA', 'BEGIN:VEVENT', `UID:${net(e.id)}@clm.cat`,
    `DTSTAMP:${dia(e.data_inici)}T000000Z`, ...dates, `SUMMARY:${net(e.titol)}`, `LOCATION:${net([e.lloc, nom].filter(Boolean).join(', '))}`,
    `URL:${WEB}${e.pagina}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

// --- pàgina d'un poble ------------------------------------------------------

/** Els pobles més propers que tenen actes: una pàgina de poble no és mai un cul-de-sac. */
function veins(insee, pobles, ambActes) {
  const [x, y] = pobles[insee].c || [];
  if (x === undefined) return [];
  const lluny = (k) => Math.hypot(pobles[k].c[0] - x, pobles[k].c[1] - y);
  return [...ambActes].filter((k) => k !== insee && pobles[k].c).sort((a, b) => lluny(a) - lluny(b)).slice(0, 4);
}

/** El que té dia, primer i en ordre; el que es repeteix o dura, després. Les notícies ja venen ordenades. */
function enOrdre(elements) {
  if (!elements.length || elements[0].capa !== 'agenda') return elements;
  const clau = (e) => (e.periodicitat || duraDies(e) ? '9' : '0') + (e.data_inici || '') + (e.hora || '');
  return [...elements].sort((a, b) => (clau(a) < clau(b) ? -1 : 1));
}

function paginaPoble(insee, dades, avui, ambActes) {
  const p = dades.pobles[insee];
  const totes = Object.fromEntries(dades.capes.map((c) => [c.k, true]));
  const seccions = regles.seccions(dades, totes, insee, avui);
  const seus = dades.elements.filter((e) => e.poble === insee);
  const actes = seus.filter((e) => e.capa === 'agenda').length;
  const cos = `<section class="contingut-ample portal-cap">
  <p class="comarca">${escapa(p.co)}</p>
  <h1>${escapa(p.ca)}</h1>
  ${p.fr !== p.ca ? fr(p.fr) : ''}
</section>
<div class="contingut-ample poble-seccions">
${seccions.map((s) => `<section class="bloc-fitxa"><h2>${escapa(s.titol)}</h2><p class="s">${escapa(s.subtitol)}</p>
  ${s.elements.length ? `<ul class="llista-viva">${enOrdre(s.elements).slice(0, MAX_SECCIO).map((e) => targeta(e, dades.pobles)).join('\n')}</ul>` : `<p class="buit">${escapa(s.buit)}</p>`}</section>`).join('\n')}
</div>
<div class="contingut-ample">${comparteix(p.pagina, `${p.ca}: què s'hi fa · ce qui s'y passe`)}</div>
<section class="contingut-ample bloc">
  <h2>A prop</h2><p class="fr" lang="fr">À côté</p>
  <ul class="veins">${veins(insee, dades.pobles, ambActes).map((k) => `<li><a class="boto" href="${escapa(dades.pobles[k].pagina)}">${escapa(dades.pobles[k].ca)}</a></li>`).join('')}
  <li><a class="boto boto-ple" href="/#${insee}">Al mapa <span lang="fr">· Sur la carte</span></a></li></ul>
</section>
<script src="/comparteix.js" defer></script>`;
  const noms = p.fr !== p.ca ? `${p.ca} · ${p.fr}` : p.ca;
  return {
    ruta: p.pagina, cos, titol: `${noms}: què s'hi fa, que faire`, imatge: '',
    amagada: !seus.length, // sense cap contingut, no val la pena que un cercador hi porti algú
    descripcio: `${noms} (${p.co}): ${actes ? `${actes} ${actes === 1 ? 'activitat' : 'activitats'}, ` : ''}actualitat, cursos de català i memòria. Agenda, actualité, cours de catalan.`,
  };
}

// --- la setmana -------------------------------------------------------------

const llistaSetmana = (s, pobles) => `<ul class="llista-viva">${s.actes.map((a) => targetaActe(a.e, pobles, a)).join('\n')}</ul>`;

function paginaSetmana(s, pobles) {
  const mes = [['Per aprendre', 'Pour apprendre', s.curs], ['Per escoltar', 'À écouter', s.musica], ['Per mirar', 'À regarder', s.video], ["Un lloc on t'atenen en català", 'Une adresse où l\'on parle catalan', s.lloc]].filter((x) => x[2]);
  const missatge = `Aquesta setmana a Catalunya del Nord · Cette semaine en Catalogne Nord\n${s.actes.map((a) => `• ${a.e.titol} (${pobles[a.e.poble] ? pobles[a.e.poble].ca : a.e.comarca || ''}, ${diaIMes(a.e.data_inici, 'ca')})`).join('\n')}`;
  const primera = s.actes.find((a) => a.e.imatge);
  return {
    ruta: '/setmana/',
    imatge: primera ? '/' + primera.e.imatge : '',
    cos: `<section class="contingut-ample portal-cap">
  <p class="banderola">${escapa(diaIMes(s.del, 'ca'))} → ${escapa(diaIMes(s.fins, 'ca'))}</p>
  <h1>Aquesta setmana</h1>
  <p class="fr" lang="fr">Cette semaine en Catalogne Nord</p>
</section>
<section class="contingut-ample">
  <h2>Per sortir de casa</h2><p class="fr" lang="fr">Pour sortir</p>
  ${s.actes.length ? llistaSetmana(s, pobles) : '<p class="buit">Cap acte triat aquesta setmana.</p>'}
  ${comparteix('/setmana/', missatge)}
</section>
${s.noticies.length ? `<section class="contingut-ample bloc"><h2>Per saber què passa</h2><p class="fr" lang="fr">L'actualité, avec Ràdio Arrels</p>
  <ul class="llista-viva">${s.noticies.map(targetaFora).join('\n')}</ul></section>` : ''}
${mes.length ? `<section class="contingut-ample bloc mes-setmana">${mes.map(([ca, f, e]) => `<div><h3>${escapa(ca)}</h3><p class="fr" lang="fr">${escapa(f)}</p><ul class="llista-viva">${targeta(e, pobles)}</ul></div>`).join('')}</section>` : ''}
<section class="contingut-ample bloc"><div class="participa"><div>
  <h3>Rep-ho cada setmana</h3><p>L'agenda de la teva comarca, cada dimarts al correu.</p><p class="fr" lang="fr">L'agenda de votre comarca, chaque mardi par courriel.</p>
  </div><a class="boto"${fora(SUBSCRIPCIO)}>Subscriu-t'hi <span lang="fr">· S'abonner</span></a></div></section>
<script src="/comparteix.js" defer></script>`,
  };
}

module.exports = { posaAdreces, paginaActe, paginaPoble, paginaSetmana, targetaActe, ics, quan };
