// ---------------------------------------------------------------------------
// LLISTES — les pàgines que posen tot el portal a un clic (D-44)
//
//   pobles(…)        /pobles/: els 226 pobles, per comarca, amb els dos noms
//   activitats(…)    /activitats/: tot el que hi ha anunciat, dia per dia
//   cursos(…)        /cursos-de-catala/ i, en francès, /fr/cours-de-catalan/
//
// El mapa necessita JavaScript i no porta cap enllaç: qui no el veu (un cercador,
// un assistent d'IA, un lector de pantalla) troba aquí cada pàgina. Els textos
// fixos són a web/pagines/; aquí només hi ha el que canvia cada nit.
// ---------------------------------------------------------------------------

'use strict';

const { escapa } = require('./text');
const { diaLlegible, horariFr } = require('./dates');
const { duraDies } = require('../web/calendari.js');
const { quan } = require('./pagines-vives');

const COMARCA_FR = { 'Rosselló': 'Roussillon', Cerdanya: 'Cerdagne' }; // les altres es diuen igual
const comarcaFr = (co) => COMARCA_FR[co] || co;

const perNom = (llengua) => (a, b) => a.nom.localeCompare(b.nom, llengua);
/** Agrupa una llista: [[clau, elements]], en l'ordre en què surten les claus. */
function grups(llista, clau) {
  const m = new Map();
  for (const x of llista) m.set(clau(x), [...(m.get(clau(x)) || []), x]);
  return [...m];
}
const fila = (adreca, titol, sota) => `<li><a class="linia" href="${escapa(adreca)}"><span class="tt">${titol}</span><span class="s">${sota}</span></a></li>`;
const enFrances = (t) => `<span lang="fr">${escapa(t)}</span>`;

function pobles({ pobles: tots, elements }) {
  const n = {};
  for (const e of elements) if (tots[e.poble]) n[e.poble] = (n[e.poble] || 0) + 1;
  const llista = Object.entries(tots).map(([insee, p]) => ({ ...p, nom: p.ca, n: n[insee] || 0 })).sort(perNom('ca'));
  return grups(llista, (p) => p.co).sort(([a], [b]) => a.localeCompare(b, 'ca')).map(([co, seus]) => `<section class="index">
  <h2>${escapa(co)}</h2>${comarcaFr(co) !== co ? `<p class="fr" lang="fr">${escapa(comarcaFr(co))}</p>` : ''}
  <ul class="index-pobles">
    ${seus.map((p) => fila(p.pagina, escapa(p.ca), [p.fr !== p.ca ? enFrances(p.fr) : '', p.n ? `${p.n}\u00a0${p.n === 1 ? 'contingut' : 'continguts'}` : ''].filter(Boolean).join(' · '))).join('\n    ')}
  </ul>
</section>`).join('\n');
}

function activitats({ pobles: tots, elements, avui }) {
  const on = (e) => [tots[e.poble] ? tots[e.poble].ca : e.comarca, e.lloc].filter(Boolean).join(' · ');
  const ordre = (a, b) => ((a.data_inici || '') + (a.hora || '') < (b.data_inici || '') + (b.hora || '') ? -1 : 1);
  const actes = elements.filter((e) => e.capa === 'agenda').sort(ordre);
  const dura = (e) => !e.periodicitat && duraDies(e);
  const unDia = actes.filter((e) => !e.periodicitat && !dura(e) && e.data_inici >= avui);
  const seccio = (ca, fr, files) => (files.length ? `<section class="index">
  <h2>${escapa(ca)}</h2><p class="fr" lang="fr">${escapa(fr)}</p>
  <ul class="llista-viva">
    ${files.join('\n    ')}
  </ul>
</section>` : '');
  const ambQuan = (e) => fila(e.pagina, escapa(e.titol), escapa([quan(e, 'ca'), on(e)].filter(Boolean).join(' · ')));
  return [
    ...grups(unDia, (e) => e.data_inici).map(([dia, seus]) => seccio(diaLlegible(dia, 'ca'), diaLlegible(dia, 'fr'),
      seus.map((e) => fila(e.pagina, escapa(e.titol), escapa([e.hora, on(e)].filter(Boolean).join(' · ')))))),
    seccio('Dura uns quants dies', 'Sur plusieurs jours', actes.filter(dura).map(ambQuan)),
    seccio('Es repeteix', 'Rendez-vous réguliers', actes.filter((e) => e.periodicitat).map(ambQuan)),
  ].filter(Boolean).join('\n') || '<p class="buit">Cap activitat anunciada ara per ara.</p>';
}

const TEXTOS = {
  ca: {
    resum: (n) => `Hi ha classes de català per a adults a <strong>${n} ${n === 1 ? 'poble' : 'pobles'}</strong> de Catalunya del Nord, el departament francès dels Pirineus Orientals.`,
    cap: 'Ara mateix no hi ha cap curs anunciat. Els del curs nou surten aquí així que es publiquen, a finals d\'estiu.',
  },
  fr: {
    resum: (n) => `On peut suivre des cours de catalan pour adultes dans <strong>${n} ${n === 1 ? 'commune' : 'communes'}</strong> des Pyrénées-Orientales (Catalogne Nord).`,
    cap: "Aucun cours n'est annoncé pour l'instant. Ceux de la nouvelle année paraissent ici dès leur publication, à la fin de l'été.",
  },
};

/** Els cursos de llengua que «Què fas?» anuncia, en una sola llengua: la pàgina francesa és tota en francès. */
function cursos({ pobles: tots, elements }, llengua) {
  const fr = llengua === 'fr';
  const seus = elements.filter((e) => e.capa === 'aprendre' && e.font === 'Què fas?' && tots[e.poble])
    .map((e) => ({ e, p: tots[e.poble], nom: tots[e.poble][llengua] })).sort(perNom(llengua));
  if (!seus.length) return { resum: `<p class="entradeta">${TEXTOS[llengua].cap}</p>`, llista: '' };
  const fitxa = ({ e, p, nom }) => {
    const horari = fr ? horariFr(e.periodicitat) : e.periodicitat;
    const altre = fr && p.ca !== p.fr ? ` <span class="fr-petit" lang="ca">${escapa(p.ca)}</span>` : '';
    const parts = [
      // «Classes de català a Ceret» ja ho diu la pàgina; «… per als curistes» no.
      /^classes de català a/i.test(e.titol) ? '' : `<span lang="ca">${escapa(e.titol)}</span>`,
      horari ? escapa(horari) : `<span lang="ca">${escapa(quan(e, 'ca'))}</span>`,
      escapa(e.lloc),
    ];
    return fila(e.pagina, escapa(nom) + altre, parts.filter(Boolean).join(' · '));
  };
  return {
    resum: `<p class="entradeta">${TEXTOS[llengua].resum(new Set(seus.map(({ e }) => e.poble)).size)}</p>`,
    llista: grups(seus, ({ p }) => p.co).sort(([, a], [, b]) => b.length - a.length).map(([co, files]) => `<section class="index">
  <h3>${escapa(fr ? comarcaFr(co) : co)}</h3>
  <ul class="llista-viva">
    ${files.map(fitxa).join('\n    ')}
  </ul>
</section>`).join('\n'),
  };
}

/** Els blocs que omplen les quatre pàgines de web/pagines/. */
function llistes(dades) {
  const [ca, fr] = [cursos(dades, 'ca'), cursos(dades, 'fr')];
  return {
    'tots-els-pobles': pobles(dades),
    'totes-les-activitats': activitats(dades),
    'cursos-resum': ca.resum, 'cursos-llista': ca.llista,
    'cours-resum': fr.resum, 'cours-llista': fr.llista,
  };
}

module.exports = { llistes };
