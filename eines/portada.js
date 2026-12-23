// ---------------------------------------------------------------------------
// PORTADA — el que hi ha sota el mapa, i el que surt a les pàgines de projecte
//
//   prestatges(…)      una fila per flux: el que TVallespir, Ràdio Arrels i
//                      Singlantana Sound han publicat, i les notícies de
//                      l'associació, que hi entren com un flux més
//   fonts(…)           «Les fonts del portal»: qui l'alimenta i amb què
//   darrersVideos(…)   per a /tele/
//   properesActivitats(…)  per a /agenda/
//
// Tot es fa a la construcció: sense JavaScript es veu igual. Una targeta amb
// data-previa s'obre aquí mateix (web/previa.js, D-06) en lloc d'anar a la font.
// Un flux buit (una font que no s'ha llegit mai) no deixa cap fila buida.
// ---------------------------------------------------------------------------

'use strict';

const { escapa, urlSegura } = require('./text');
const { diaIMes, setmana } = require('./dates');
const { fontsPubliques } = require('../fonts-dades');
const regles = require('../web/portal-regles.js');
const { targetaActe } = require('./pagines-vives');

const PER_FILA = 8; // al telèfon es fan córrer amb el dit; a l'ordinador n'hi ha 4 a la vista

const alMapa = (capa) => `<a href="/#${capa}">Al mapa <span lang="fr">· Sur la carte</span></a>`;

/** El nom d'una font, que porta on viu: una pàgina nostra, un altre web o enlloc. */
function nomFont({ credit, web }) {
  if (!web) return escapa(credit);
  return web.startsWith('/') ? `<a href="${escapa(web)}">${escapa(credit)}</a>`
    : `<a href="${escapa(urlSegura(web))}" rel="noopener noreferrer" target="_blank">${escapa(credit)} ↗</a>`;
}

/** El més recent primer. Una data que encara no ha arribat és un error de la font: fora. */
const recents = (elements, quins, avui) => elements.filter((e) => quins(e) && e.data_inici && e.data_inici <= avui)
  .sort((a, b) => (a.data_inici < b.data_inici ? 1 : -1));

// Curts i llargs junts: al mapa són dues capes (D-38), aquí és el mateix canal.
const deTVallespir = (e) => e.font === 'TVallespir';

function vinyeta(e, pobles) {
  const on = pobles[e.poble] ? pobles[e.poble].ca : '';
  const peu = [e.data_inici ? diaIMes(e.data_inici, 'ca') : '', regles.aValidar(e) ? '' : on].filter(Boolean).join(' · ');
  return `<li><a class="vinyeta" href="${escapa(urlSegura(e.url))}" rel="noopener noreferrer" target="_blank" data-previa="${escapa(JSON.stringify(e))}"${on ? ` data-on="${escapa(on)}"` : ''}>
      <span class="vinyeta-imatge">${e.imatge ? `<img src="/${escapa(e.imatge)}" alt="" loading="lazy">` : '<span class="sense-imatge" aria-hidden="true">✦</span>'}</span>
      <span class="tt">${escapa(e.titol)}</span>${peu ? `<span class="dt">${escapa(peu)}</span>` : ''}
    </a></li>`;
}

const vinyetaArticle = (a) => `<li><a class="vinyeta" href="/blog/${a.slug}/"${a.llengua === 'fr' ? ' lang="fr"' : ''}>
      <span class="vinyeta-imatge">${a.imatge ? `<img src="${escapa(a.imatge)}" alt="" loading="lazy">` : '<span class="sense-imatge" aria-hidden="true">✦</span>'}</span>
      <span class="tt">${escapa(a.titol)}</span><span class="dt">${escapa(diaIMes(a.data, a.llengua))}</span>
    </a></li>`;

function prestatge({ clau, ca, fr, targetes, enllacos }) {
  if (!targetes.length) return '';
  return `<section class="prestatge prestatge-${clau}">
  <header>
    <h2>${escapa(ca)}</h2>
    <p class="fr" lang="fr">${escapa(fr)}</p>
    <p class="prestatge-enllacos">${enllacos.join('')}</p>
  </header>
  <ul class="prestatge-fila">
    ${targetes.join('\n    ')}
  </ul>
</section>`;
}

function prestatges({ elements, articles, pobles, avui }) {
  const fila = (llista) => llista.slice(0, PER_FILA).map((e) => vinyeta(e, pobles));
  const font = (credit) => nomFont(fontsPubliques().find((f) => f.credit === credit) || { credit });
  // La música no té data: cada dilluns en surten uns altres.
  const musica = elements.filter((e) => e.capa === 'musica' && e.imatge);
  const inici = musica.length ? (setmana(avui) * PER_FILA) % musica.length : 0;
  return [
    { clau: 'videos', ca: 'Per mirar', fr: 'À regarder', targetes: fila(recents(elements, deTVallespir, avui)),
      enllacos: [font('TVallespir'), alMapa('memoria')] },
    { clau: 'actualitat', ca: 'Per saber què passa', fr: "L'actualité", targetes: fila(recents(elements, (e) => e.capa === 'actualitat', avui)),
      enllacos: [font('Ràdio Arrels'), alMapa('actualitat')] },
    { clau: 'musica', ca: 'Per escoltar', fr: 'À écouter', targetes: fila([...musica.slice(inici), ...musica.slice(0, inici)]),
      enllacos: [font('Singlantana Sound'), alMapa('musica')] },
    { clau: 'associacio', ca: "Notícies de l'associació", fr: "L'actualité de l'association", targetes: articles.slice(0, 4).map(vinyetaArticle),
      enllacos: ['<a href="/blog/">Tots els articles <span lang="fr">· Tous les articles</span></a>'] },
  ].map(prestatge).join('\n');
}

/** Qui alimenta el portal i amb què. Cada xifra obre el mapa amb aquella sola capa. */
function fonts({ elements, capes }) {
  const nostra = (f) => (f.web.startsWith('/') ? 0 : 1); // els projectes propis, primer
  const files = fontsPubliques().sort((a, b) => nostra(a) - nostra(b)).map((f) => {
    const seus = elements.filter((e) => e.font === f.credit);
    const que = capes.map((c) => [c, seus.filter((e) => e.capa === c.k).length]).filter(([, n]) => n);
    if (!que.length) return '';
    return `<li><h3>${nomFont(f)}</h3>${que.map(([c, n]) => `<p><a href="/#${c.k}"><b>${n}</b> ${escapa(c.unitat[0])} <span lang="fr">${escapa(c.unitat[1])}</span></a></p>`).join('')}</li>`;
  }).join('\n      ');
  return files ? `<ul class="fonts">\n      ${files}\n    </ul>` : '';
}

const darrersVideos = ({ elements, pobles, avui }) => {
  const videos = recents(elements, deTVallespir, avui).slice(0, 12);
  return videos.length ? `<section class="contingut-ample bloc">
  <h2>Els darrers vídeos</h2>
  <p class="fr" lang="fr">Les dernières vidéos</p>
  <ul class="mur-videos">
    ${videos.map((e) => vinyeta(e, pobles)).join('\n    ')}
  </ul>
  <p class="accions-fila"><a class="boto boto-ple" href="/#memoria">Tots els vídeos al mapa <span lang="fr">· Sur la carte</span></a></p>
</section>` : '';
};

function properesActivitats({ elements, capes, pobles, avui }) {
  const [propers] = regles.seccions({ elements, capes, pobles }, { agenda: true }, '', avui);
  return propers ? `<section class="contingut-ample bloc">
  <h2>Les properes activitats</h2>
  <p class="fr" lang="fr">Les prochains événements</p>
  <ul class="llista-viva">
    ${propers.elements.slice(0, 6).map((e) => targetaActe(e, pobles)).join('\n    ')}
  </ul>
  <p class="accions-fila"><a class="boto boto-ple" href="/#agenda">L'agenda al mapa <span lang="fr">· Sur la carte</span></a>
  <a class="boto" href="/setmana/">Aquesta setmana <span lang="fr">· Cette semaine</span></a></p>
</section>` : '';
}

module.exports = { prestatges, fonts, darrersVideos, properesActivitats };
