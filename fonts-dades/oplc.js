// ---------------------------------------------------------------------------
// FONT OPLC — les dues cartes Google My Maps de l'Office public de la langue catalane
//
//   llegeix()          carta de l'ensenyament del català -> capa «aprendre»
//   llegeixToponimia() carta dels noms de lloc i gentilicis -> fitxa de cada poble
//
// El poble surt de les coordenades que dona la font (estat «font»).
// Reutilització: pendent de l'acord de l'OPLC (NOTES.md).
// ---------------------------------------------------------------------------

'use strict';

const crypto = require('crypto');
const { baixaText, validaLlista, textPla } = require('./comu');
const { punts } = require('./kml');
const { pobleDePunt } = require('../lloc/poble');

const KML = (mid) => `https://www.google.com/maps/d/kml?mid=${mid}&forcekml=1`;
const ENSENYAMENT = '1ca4KqCd9yVJCHWu7BkyY7xrf4_vNisk';
const TOPONIMIA = '1wF066QVf2Av72JUFm_Q5mOC8AM5wmlo';

const empremta = (p) => crypto.createHash('sha1').update(`${p.nom}|${p.lon.toFixed(4)}|${p.lat.toFixed(4)}`).digest('hex').slice(0, 10);

/** «Primària / primaire» -> ['Primària', 'primaire'] */
const parteix = (linia) => {
  const [ca, fr] = linia.split(' / ');
  return [ca || '', fr || ''];
};

function interpretaEnsenyament(kml) {
  const elements = punts(kml).map((p) => {
    const poble = pobleDePunt(p.lon, p.lat);
    const parts = p.linies.map(parteix);
    return {
      id: 'oplc:' + empremta(p),
      capa: 'aprendre',
      font: 'OPLC',
      titol: p.nom,
      categoria: parteix(p.carpeta)[0],
      descripcio_ca: parts.map(([ca]) => ca).filter(Boolean).join(' · '),
      descripcio_fr: parts.map(([, fr]) => fr).filter(Boolean).join(' · '),
      poble,
      poble_estat: poble ? 'font' : undefined,
    };
  });
  return validaLlista(elements, 'OPLC ensenyament');
}

/** Retorna { INSEE: { nom, gentilicis } } amb el nom català del municipi. */
function interpretaToponimia(kml) {
  const pobles = {};
  for (const p of punts(kml)) {
    if (/\(municipi/i.test(p.nom)) continue; // fitxes repetides de nivell municipal
    const insee = pobleDePunt(p.lon, p.lat);
    if (!insee || pobles[insee]) continue;
    pobles[insee] = {
      nom: textPla(p.nom, 80),
      gentilicis: textPla(String(p.dades.Gentilicis || '').replace(/\n/g, ', ').replace(/,\s*,/g, ','), 200).replace(/,\s*$/, ''),
    };
  }
  if (Object.keys(pobles).length < 100) throw new Error('OPLC toponímia: massa pocs pobles, lectura dubtosa');
  return pobles;
}

const llegeix = async () => interpretaEnsenyament(await baixaText(KML(ENSENYAMENT)));
const llegeixToponimia = async () => interpretaToponimia(await baixaText(KML(TOPONIMIA)));

module.exports = { llegeix, llegeixToponimia, interpretaEnsenyament, interpretaToponimia, nom: 'oplc' };
