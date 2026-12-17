// ---------------------------------------------------------------------------
// FONT GuiaCatNord — establiments on es pot viure en català (guiacatnord.cat)
//
// No hi ha exportació: es llegeixen els marcadors del mapa de la portada
// (WordPress + Toolset Maps), un <div data-markerlat=… data-markerlon=…> per
// establiment, amb el nom, el sector, el nivell de català i l'adreça.
// Capa «en-catala». Poble per coordenades de la font (estat «font»).
// Reutilització: pendent de l'acord de GuiaCatNord (NOTES.md).
// ---------------------------------------------------------------------------

'use strict';

const { baixaText, validaLlista, textPla } = require('./comu');
const { pobleDePunt } = require('../lloc/poble');

const URL_FONT = 'https://guiacatnord.cat/';

const atribut = (etiqueta, nom) => {
  const m = etiqueta.match(new RegExp(`${nom}="([^"]*)"`));
  return m ? m[1] : '';
};
const classe = (bloc, nom) => {
  const m = bloc.match(new RegExp(`class="(?:[^"]*\\s)?${nom}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)</(?:span|div|a)>`));
  return m ? textPla(m[1], 200) : '';
};

function interpreta(html) {
  const elements = [];
  // Cada marcador va fins al marcador següent o fins a la fila de llista següent.
  for (const m of html.matchAll(/<div[^>]*data-markerlat="[^"]*"[^>]*>/g)) {
    const etiqueta = m[0];
    const resta = html.slice(m.index + etiqueta.length, m.index + etiqueta.length + 4000);
    const fi = resta.search(/data-markerlat=|class="row elemento/);
    const bloc = fi === -1 ? resta : resta.slice(0, fi);
    const lat = Number(atribut(etiqueta, 'data-markerlat'));
    const lon = Number(atribut(etiqueta, 'data-markerlon'));
    const enllac = (bloc.match(/<a href="(https:\/\/guiacatnord\.cat\/establiment\/([a-z0-9\-]+)\/?)"/) || []);
    if (!enllac[2]) continue; // sense fitxa pròpia: no se'n pot fer un id estable
    const imatge = (bloc.match(/url\("(https:\/\/guiacatnord\.cat\/wp-content\/uploads\/[^"]+)"\)/) || [])[1] || '';
    const sector = classe(bloc, 'sector');
    const nivell = classe(bloc, 'nivell');
    const poble = pobleDePunt(lon, lat);
    elements.push({
      id: 'guiacatnord:' + enllac[2],
      capa: 'en-catala',
      font: 'GuiaCatNord',
      titol: textPla(atribut(etiqueta, 'data-markertitle'), 200),
      categoria: sector,
      descripcio_ca: nivell,
      lloc: classe(bloc, 'address'),
      url: enllac[1],
      imatge_font: imatge,
      poble,
      poble_estat: poble ? 'font' : undefined,
    });
  }
  // La portada repeteix alguns establiments: es queda el primer.
  const unics = [...new Map(elements.map((e) => [e.id, e])).values()];
  if (unics.length < 50) throw new Error(`GuiaCatNord: només ${unics.length} establiments, la pàgina ha canviat?`);
  return validaLlista(unics, 'GuiaCatNord');
}

const llegeix = async () => interpreta(await baixaText(URL_FONT));

module.exports = { llegeix, interpreta, nom: 'guiacatnord' };
