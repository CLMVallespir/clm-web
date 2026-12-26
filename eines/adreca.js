// On es publica el web, i si els cercadors l'han de trobar. És l'únic lloc on
// s'escriu: les targetes de WhatsApp i Facebook, el calendari, el sitemap i el kit
// de la setmana prenen l'adreça d'aquí. El dia que el web passi a clm.cat, es
// canvien aquestes dues línies (D-28, D-29).
//
// I com es fa l'adreça d'una pàgina a partir d'un nom:
//   aAdreca('Vilatges d’Aragó')   vilatges-d-arago
//   adrecaActe(element)           /acte/<id sense la font>/, o '' si no té pàgina
//   idsDe(element)                 el seu id i els que havia tingut (D-51): tot fitxer
//                                  escrit a mà que cita un id s'ha de comparar amb aquests
'use strict';

const aAdreca = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const adrecaActe = (e) => (e.capa === 'agenda' || e.capa === 'aprendre' ? `/acte/${aAdreca(e.id.replace(/^[^:]*:/, ''))}/` : '');

const idsDe = (e) => [e.id, ...(e.abans || [])];

module.exports = {
  aAdreca,
  adrecaActe,
  idsDe,
  WEB: 'https://viu.clm.cat',
  CERCADORS: false, // false: mostra per ensenyar; cada pàgina demana no sortir a Google
};
