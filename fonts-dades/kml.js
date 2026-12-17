// ---------------------------------------------------------------------------
// KML — llegeix els punts d'una carta Google My Maps (exportació KML)
// Sense biblioteca XML: només ens calen carpeta, nom, descripció, dades i
// coordenades de cada <Placemark>. Si el fitxer no té aquesta forma, error.
// ---------------------------------------------------------------------------

'use strict';

const { textPla } = require('./comu');

const dinsDe = (bloc, etiqueta) => {
  const m = bloc.match(new RegExp(`<${etiqueta}>([\\s\\S]*?)</${etiqueta}>`));
  return m ? m[1] : '';
};

function punts(kml) {
  if (!/<kml[\s>]/.test(kml)) throw new Error('No és un fitxer KML');
  const resultat = [];
  const carpetes = kml.split(/<Folder>/).slice(1);
  const blocs = carpetes.length ? carpetes : [kml];
  for (const carpeta of blocs) {
    const nomCarpeta = textPla(dinsDe(carpeta.split(/<Placemark>/)[0], 'name'), 200);
    for (const [, pm] of carpeta.matchAll(/<Placemark>([\s\S]*?)<\/Placemark>/g)) {
      const coords = dinsDe(pm, 'coordinates').trim().split(',').map(Number);
      const dades = {};
      for (const [, nom, valor] of pm.matchAll(/<Data name="([^"]+)">\s*<value>([\s\S]*?)<\/value>/g)) dades[nom] = valor;
      resultat.push({
        carpeta: nomCarpeta,
        nom: textPla(dinsDe(pm, 'name'), 200),
        // la descripció conserva els salts de línia (<br>) com a «\n»
        linies: dinsDe(pm, 'description').replace(/<!\[CDATA\[|\]\]>/g, '').split(/<br\s*\/?>|\n/i).map((l) => textPla(l, 300)).filter(Boolean),
        dades,
        lon: coords[0],
        lat: coords[1],
      });
    }
  }
  if (resultat.length === 0) throw new Error('KML sense cap punt');
  return resultat;
}

module.exports = { punts };
