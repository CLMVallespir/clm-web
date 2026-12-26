// ---------------------------------------------------------------------------
// FONT «Què fas?» — l'agenda d'agenda.clm.cat (events.json públic)
//
// Capa «agenda». Les classes de català d'Òmnium, que «Què fas?» publica com a
// activitats permanents, van a la capa «aprendre» (D-07).
// El poble el dona la font (camp «municipi»): estat «font».
// Només els actes que no han acabat abans d'avui. Un acte sense dia no surt: la
// porta (eines/porta.js) l'aparta i el posa a la llista.
// ---------------------------------------------------------------------------

'use strict';

const crypto = require('crypto');
const { baixaText } = require('./comu');
const { aAdreca } = require('../eines/adreca');
const { esData, dataFinal } = require('../eines/dates');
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
  // Una data mal escrita no vol dir que hagi passat: segueix, i la porta l'aparta i ho diu.
  const passat = (dia) => esData(dia) && dia < avui;
  const vigents = dades.filter((e) => e && e.estat === 'publicat' && !passat(e.data_fi || e.data_inici));
  // «Què fas?» repeteix de vegades un id (les 33 classes d'Òmnium del 21/09/2026
  // en comparteixen un) o el deixa buit: llavors s'hi afegeix una empremta del
  // títol i el municipi, que no canvia d'una nit a l'altra. Es compta amb l'adreça,
  // que és el que no es pot repetir: «Rifla.1» i «rifla-1» fan la mateixa.
  const quants = new Map();
  for (const e of vigents) quants.set(aAdreca(e.id), (quants.get(aAdreca(e.id)) || 0) + 1);
  const sessions = new Map(); // el mateix acte, el mateix dia, a una altra hora: l'empremta hi afegeix la resta
  return vigents
    .map((e) => {
      const poble = pobleDeNom(e.municipi);
      let id = String(e.id || '').replace(/[^A-Za-z0-9_.\-]/g, '-');
      if (!id || quants.get(aAdreca(e.id)) > 1) {
        const amb = (text) => (id ? id + '-' : '') + crypto.createHash('sha1').update(text).digest('hex').slice(0, 8);
        const acte = `${e.titol}|${e.municipi}|${e.data_inici}`;
        const sessio = `${acte}|${e.hora}|${e.lloc}|${e.periodicitat}|${e.data_fi}`;
        const primera = sessions.get(amb(acte)) || sessio;
        sessions.set(amb(acte), primera);
        id = amb(sessio === primera ? acte : sessio);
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
}

/** Sense dia, un acte o un curs no caducaria mai. La porta aplica aquesta regla (fonts-dades/index.js). */
function exigeixDia(e) {
  if (!dataFinal(e)) throw new Error('sense dia: no se sabria quan s\'acaba');
  return e;
}

async function llegeix({ avui, url = URL_FONT } = {}) {
  return interpreta(await baixaText(url), avui);
}

module.exports = { llegeix, interpreta, exigeixDia, nom: 'quefas' };
