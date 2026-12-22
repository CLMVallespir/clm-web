// ---------------------------------------------------------------------------
// FONT «Què fas?» — l'agenda d'agenda.clm.cat (events.json públic)
//
// Capa «agenda». Les classes de català d'Òmnium, que «Què fas?» publica com a
// activitats permanents, van a la capa «aprendre» (D-07).
// El poble el dona la font (camp «municipi»): estat «font».
// Només els actes que no han acabat abans d'avui.
// ---------------------------------------------------------------------------

'use strict';

const crypto = require('crypto');
const { baixaText, validaLlista } = require('./comu');
const { pobleDeNom } = require('../lloc/poble');

const URL_FONT = 'https://agenda.clm.cat/events.json';

function esClasseDeCatala(e) {
  return /^Classes de català/i.test(e.titol || '') || (/Òmnium/i.test(e.associacio || '') && e.categoria === 'Taller');
}

/** Còpia lleugera a Cloudinary, amb el cartell sencer: la pàgina de l'acte l'ensenya sense tallar. */
function miniaturaCloudinary(url) {
  return /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url || '')
    ? url.replace('/image/upload/', '/image/upload/w_600,h_800,c_limit,q_70,f_jpg/')
    : url || '';
}

/** Qui organitza. «Contacter Monsieur X» és una persona, no una entitat: no es publica (S11). */
function organitzador(nom) {
  return /^contact|\b(monsieur|madame|mme|mr?)\b/i.test(String(nom || '').trim()) ? '' : nom;
}

function interpreta(text, avui) {
  const dades = JSON.parse(text);
  if (!Array.isArray(dades)) throw new Error('Què fas?: events.json no és una llista');
  const vigents = dades.filter((e) => e && e.estat === 'publicat' && (e.data_fi || e.data_inici || '') >= avui);
  // «Què fas?» repeteix de vegades un id (les 33 classes d'Òmnium del 21/09/2026
  // en comparteixen un) o el deixa buit: llavors s'hi afegeix una empremta del
  // títol i el municipi, que no canvia d'una nit a l'altra.
  const quants = new Map();
  for (const e of vigents) quants.set(e.id || '', (quants.get(e.id || '') || 0) + 1);
  const elements = vigents
    .map((e) => {
      const poble = pobleDeNom(e.municipi);
      let id = String(e.id || '').replace(/[^A-Za-z0-9_.\-]/g, '-');
      if (!id || quants.get(e.id || '') > 1) {
        id = (id ? id + '-' : '') + crypto.createHash('sha1').update(`${e.titol}|${e.municipi}|${e.data_inici}`).digest('hex').slice(0, 8);
      }
      return {
        id: 'quefas:' + id,
        capa: esClasseDeCatala(e) ? 'aprendre' : 'agenda',
        font: 'Què fas?',
        titol: e.titol,
        data_inici: e.data_inici,
        data_fi: e.data_fi,
        hora: e.hora,
        periodicitat: e.periodicitat,
        categoria: e.categoria,
        lloc: e.lloc,
        organitza: organitzador(e.associacio),
        descripcio_ca: e.descripcio_ca,
        descripcio_fr: e.descripcio_fr,
        url: e.font_url,
        imatge_font: miniaturaCloudinary(e.imatge_url),
        poble,
        poble_estat: poble ? 'font' : undefined,
        comarca: poble ? undefined : e.comarca,
      };
    });
  return validaLlista(elements, 'Què fas?');
}

async function llegeix({ avui, url = URL_FONT } = {}) {
  return interpreta(await baixaText(url), avui);
}

module.exports = { llegeix, interpreta, nom: 'quefas' };
