// ---------------------------------------------------------------------------
// LES FONTS — una fitxa per font. És l'únic lloc on es declaren.
//
// Una font nova: un mòdul en aquesta carpeta, una entrada aquí i, si la seva
// capa no té cap secció per a ella, una secció a web/capes.json.
//
//   nom      fitxer dades/<nom>.json
//   credit   nom públic, citat sol al peu del portal
//   llegeix  funció de lectura: retorna elements vàlids o llança un error
//   imatges  servidors d'on es poden baixar les seves imatges (S5)
//   espera   true: no es llegeix, no es publica, no se cita, i el que hi havia
//            desat s'esborra
//   acumula  els elements se sumen d'una nit a l'altra
//   neteja   es torna a aplicar als elements desats altres nits (S11)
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
  { nom: 'quefas', credit: '«Què fas?»', llegeix: quefas.llegeix, imatges: ['res.cloudinary.com'] },
  { nom: 'oplc-ensenyament', credit: 'OPLC', llegeix: oplc.llegeix, espera: OPLC_EN_ESPERA },
  { nom: 'guiacatnord', credit: 'GuiaCatNord', llegeix: guiacatnord.llegeix, imatges: ['guiacatnord.cat'] },
  { nom: 'radioarrels-noticies', credit: 'Ràdio Arrels', llegeix: radioarrels.llegeixNoticies, imatges: ['www.radioarrels.cat'] },
  { nom: 'radioarrels-podcasts', credit: 'Ràdio Arrels', llegeix: radioarrels.llegeixPodcasts, imatges: ['www.radioarrels.cat'], acumula: true, neteja: radioarrels.amagaNoms },
  { nom: 'tvallespir', credit: 'TVallespir', llegeix: youtube.llegeixTVallespir, imatges: ['i.ytimg.com'] },
  { nom: 'singlantana', credit: 'Singlantana Sound', llegeix: youtube.llegeixSinglantana, imatges: ['i.ytimg.com'] },
];

// Noms i gentilicis dels pobles: no són elements, tenen el seu propi fitxer.
const TOPONIMIA = { nom: 'toponimia', llegeix: oplc.llegeixToponimia, espera: OPLC_EN_ESPERA };

/** Els servidors d'imatges de totes les fonts. */
const origensImatges = (fonts = FONTS) => new Set(fonts.flatMap((f) => f.imatges || []));

/** «Què fas?», GuiaCatNord i TVallespir: les fonts que es publiquen, sense repetir-ne cap. */
function credits(fonts = FONTS) {
  const noms = [...new Set(fonts.filter((f) => !f.espera).map((f) => f.credit))];
  return noms.length > 1 ? `${noms.slice(0, -1).join(', ')} i ${noms[noms.length - 1]}` : noms.join('');
}

module.exports = { FONTS, TOPONIMIA, origensImatges, credits };
