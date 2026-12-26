// ---------------------------------------------------------------------------
// LES FONTS — una fitxa per font. És l'únic lloc on es declaren.
//
// Una font nova: un mòdul en aquesta carpeta, una entrada aquí i, si la seva
// capa no té cap secció per a ella, una secció a web/capes.json.
//
//   nom      fitxer dades/<nom>.json
//   credit   nom públic, el mateix que porten els seus elements (camp «font»)
//   web      on viu: la porta de «Les fonts del portal» (una pàgina nostra o https:; opcional)
//   llegeix  funció de lectura: retorna els elements tal com els ha entès, o
//            llança un error; els mira la porta (eines/porta.js)
//   imatges  servidors d'on es poden baixar les seves imatges (S5)
//   espera   true: no es llegeix, no es publica, no se cita, i el que hi havia
//            desat s'esborra
//   acumula  els elements se sumen d'una nit a l'altra
//   neteja   la regla pròpia de la font, element per element: el retorna net o
//            llança un error, i llavors s'aparta (S11)
// ---------------------------------------------------------------------------

'use strict';

const quefas = require('./quefas');
const oplc = require('./oplc');
const guiacatnord = require('./guiacatnord');
const radioarrels = require('./radioarrels');
const youtube = require('./youtube');

// D-22: tot l'OPLC (escoles, noms i gentilicis) espera l'acord escrit.
// El dia que hi sigui, posa-hi false. No cal tocar res més.
const OPLC_EN_ESPERA = true;

const FONTS = [
  { nom: 'quefas', credit: 'Què fas?', web: '/agenda/', llegeix: quefas.llegeix, imatges: ['res.cloudinary.com'], neteja: quefas.exigeixDia },
  { nom: 'oplc-ensenyament', credit: 'OPLC', llegeix: oplc.llegeix, espera: OPLC_EN_ESPERA },
  { nom: 'guiacatnord', credit: 'GuiaCatNord', web: 'https://guiacatnord.cat/', llegeix: guiacatnord.llegeix, imatges: ['guiacatnord.cat'] },
  { nom: 'radioarrels-noticies', credit: 'Ràdio Arrels', web: 'https://www.radioarrels.cat/', llegeix: radioarrels.llegeixNoticies, imatges: ['www.radioarrels.cat'] },
  { nom: 'radioarrels-podcasts', credit: 'Ràdio Arrels', web: 'https://www.radioarrels.cat/', llegeix: radioarrels.llegeixPodcasts, imatges: ['www.radioarrels.cat'], acumula: true, neteja: radioarrels.amagaNoms },
  { nom: 'tvallespir', credit: 'TVallespir', web: '/tele/', llegeix: youtube.llegeixTVallespir, imatges: ['i.ytimg.com'] },
  { nom: 'singlantana', credit: 'Singlantana Sound', web: 'https://www.youtube.com/@SinglantanaSound', llegeix: youtube.llegeixSinglantana, imatges: ['i.ytimg.com'] },
];

// Noms i gentilicis dels pobles: no són elements, tenen el seu propi fitxer.
const TOPONIMIA = { nom: 'toponimia', llegeix: oplc.llegeixToponimia, espera: OPLC_EN_ESPERA };

/** Els servidors d'imatges de totes les fonts. */
const origensImatges = (fonts = FONTS) => new Set(fonts.flatMap((f) => f.imatges || []));

/** Les fonts que es publiquen, sense repetir-ne cap: [{ credit, web }]. */
const fontsPubliques = (fonts = FONTS) => [...new Map(fonts.filter((f) => !f.espera).map((f) => [f.credit, { credit: f.credit, web: f.web || '' }])).values()];

module.exports = { FONTS, TOPONIMIA, origensImatges, fontsPubliques };
