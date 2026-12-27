// ---------------------------------------------------------------------------
// FONT «Què fas?» — l'agenda d'agenda.clm.cat (events.json i credits-cartells.json, públics)
//
// Capa «agenda». Les classes de català d'Òmnium, que «Què fas?» publica com a
// activitats permanents, van a la capa «aprendre» (D-07).
// El poble el dona la font (camp «municipi»): estat «font».
// Només els actes que no han acabat abans d'avui. Un acte sense dia no surt: la
// porta (eines/porta.js) l'aparta i el posa a la llista.
// Un cartell surt amb la mateixa regla que a «Què fas?» (D-59): el de l'entitat de
// l'acte, o la foto que té l'autor conegut, i llavors amb el crèdit.
// ---------------------------------------------------------------------------

'use strict';

const crypto = require('crypto');
const { baixaText, deJson } = require('./comu');
const { aAdreca } = require('../eines/adreca');
const { esData } = require('../eines/dates');
const { urlSegura } = require('../eines/text');
const { dataFinal, acabat } = require('../web/calendari.js');
const { pobleDeNom } = require('../lloc/poble');

const URL_FONT = 'https://agenda.clm.cat/events.json';
const URL_CREDITS = 'https://agenda.clm.cat/credits-cartells.json'; // el refà «Què fas?» cada nit
const CARTELLS = 'https://res.cloudinary.com/clm-agenda/image/upload/'; // el nostre compte: Cloudinary n'allotja milers d'altres

function esClasseDeCatala(e) {
  return /^Classes de català/i.test(e.titol || '') || (/Òmnium/i.test(e.associacio || '') && e.categoria === 'Taller');
}

/** Còpia lleugera a Cloudinary, amb el cartell sencer: la pàgina de l'acte l'ensenya sense tallar. */
function miniaturaCloudinary(url) {
  const u = urlSegura(url);
  return u.startsWith(CARTELLS) ? u.replace(CARTELLS, `${CARTELLS}w_600,h_800,c_limit,q_70,f_jpg/`) : '';
}

/** El nom del fitxer d'un cartell, sense l'extensió: la clau de credits-cartells.json. */
const nomDeCartell = (url) => String(url || '').split('/').pop().replace(/\.[a-z0-9]+$/i, '');

/**
 * La imatge d'un acte. De l'entitat, tal com és. De Pyrénées-Orientales Tourisme, només si
 * DATAtourisme en dona l'autor, i amb la font i la data que demana la Licence Ouverte 2.0.
 * Si no, `imatge_amagada`: l'acte té cartell, però no es pot ensenyar.
 */
function imatgeDe(e, credits) {
  const imatge_font = miniaturaCloudinary(e.imatge_url);
  const c = credits.get(nomDeCartell(e.imatge_url));
  if (!imatge_font || e.origen === 'entitat' || (c && c.origen === 'entitat')) return { imatge_font };
  if (!c || !c.credit) return { imatge_amagada: 'si' };
  const data = String(c.actualitzat || '').split('-').reverse().join('/');
  return { imatge_font, credit: c.credit, credit_font: ['Pyrénées-Orientales Tourisme, DATAtourisme (Licence Ouverte 2.0)', data].filter(Boolean).join(', ') };
}

/**
 * Qui organitza. «Contacter Monsieur X», un correu o un telèfon són d'una persona, no d'una
 * entitat: no es publiquen (S11). Un nom i cognom sols no es poden distingir d'una entitat.
 */
function organitzador(nom) {
  return /^contact|\b(monsieur|madame|mme|mr?|senyora?|sra?)\b|@|(\+33|\b0)[ .]?\d([ .-]?\d{2}){4}/i.test(String(nom || '').trim()) ? '' : nom;
}

/** Un camp que no és text ni número no es llegeix: un de sol callava tota la font. */
const textual = (e) => Object.fromEntries(Object.entries(e).filter(([, v]) => typeof v !== 'object'));

/**
 * L'id de cada acte, tret només de l'acte mateix: el de «Què fas?» i el codi del
 * poble («2026-12-30-rifa-66049»). «Què fas?» repeteix ids (cinc revetlles, 33
 * classes d'Òmnium): si l'id depengués dels altres actes, canviaria quan n'arriba
 * o se'n va un, i amb ell l'adreça enviada, la retirada i la tria de la setmana (D-51).
 *
 * Dos actes amb el mateix id i el mateix poble: el que va entrar primer a «Què
 * fas?» el conserva, i els altres hi afegeixen una empremta. Es compta amb
 * l'adreça, que és el que no es pot repetir: «Rifla.1» i «rifla-1» fan la mateixa.
 *
 * «abans»: els ids que l'acte havia tingut fins al 26/12/2026, perquè es continuï
 * reconeixent. Cada un és d'un sol acte, el que va entrar primer.
 */
function identifica(actes) {
  const empremta = (...camps) => crypto.createHash('sha1').update(camps.join('|')).digest('hex').slice(0, 8);
  const ids = new Map();
  const donats = new Map(); // adreça -> la sessió que la té
  const reconeguts = new Set();
  const quants = new Map(); // només els que repetien l'id portaven empremta
  for (const e of actes) quants.set(aAdreca(e.id), (quants.get(aAdreca(e.id)) || 0) + 1);
  const perEntrada = [...actes].sort((a, b) => { // sense data_entrada, al final
    const [x, y] = [a, b].map((e) => String(e.data_entrada || '9'));
    return x < y ? -1 : x > y ? 1 : 0;
  });
  for (const e of perEntrada) {
    const seu = String(e.id || '').replace(/[^A-Za-z0-9_.\-]/g, '-');
    const amb = (cua) => [seu, cua].filter(Boolean).join('-');
    const acte = empremta(e.titol, e.municipi, e.data_inici);
    const sessio = empremta(`${e.titol}|${e.municipi}|${e.data_inici}`, e.hora, e.lloc, e.periodicitat, e.data_fi);
    let id = seu ? amb(pobleDeNom(e.municipi)) : acte;
    const primera = donats.get(aAdreca(id));
    if (primera === undefined) donats.set(aAdreca(id), sessio);
    else if (primera !== sessio) id = `${id}-${sessio}`; // si és la mateixa, és un duplicat: la porta l'aparta
    const vells = quants.get(aAdreca(e.id)) > 1 ? [seu, amb(acte), amb(sessio)] : [seu];
    const abans = vells.filter((v) => v && v !== id && !reconeguts.has(aAdreca(v)));
    abans.forEach((v) => reconeguts.add(aAdreca(v)));
    ids.set(e, { id: `quefas:${id}`, abans: abans.map((v) => `quefas:${v}`) });
  }
  return ids;
}

function interpreta(text, avui, textCredits = '[]') {
  const dades = deJson(text, 'Què fas?');
  if (!Array.isArray(dades)) throw new Error('Què fas?: events.json no és una llista');
  const llistaCredits = deJson(textCredits, 'Què fas?');
  if (!Array.isArray(llistaCredits)) throw new Error('Què fas?: credits-cartells.json no és una llista');
  const credits = new Map(llistaCredits.filter((c) => c && typeof c === 'object').map((c) => [c.cartell, c]));
  // Una data mal escrita no vol dir que hagi passat: segueix, i la porta l'aparta i ho diu.
  const passat = (e) => esData(dataFinal(e)) && acabat(e, avui);
  const publicats = dades.filter((e) => e && e.estat === 'publicat').map(textual);
  const ids = identifica(publicats); // també els passats: que un acabi no ha de canviar l'id d'un altre
  return publicats
    .filter((e) => !passat(e))
    .map((e) => {
      const poble = pobleDeNom(e.municipi);
      return {
        ...ids.get(e),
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
        ...imatgeDe(e, credits),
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

/** Sense els crèdits no se sap què es pot ensenyar: la font falla, i es queda el d'ahir (S9). */
async function llegeix({ avui, url = URL_FONT, urlCredits = URL_CREDITS } = {}) {
  const [actes, credits] = await Promise.all([url, urlCredits].map((u) => baixaText(u)));
  return interpreta(actes, avui, credits);
}

module.exports = { llegeix, interpreta, exigeixDia };
