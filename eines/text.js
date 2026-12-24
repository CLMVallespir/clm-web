// ---------------------------------------------------------------------------
// TEXT — les dues regles que protegeixen el web (docs/SEGURETAT.md)
//
// S6: tot text que no hem escrit nosaltres es pinta com a text  -> escapa()
// S7: un enllaç només si és https: (o una ruta del mateix web)   -> urlSegura()
//
// Tota la resta del codi passa per aquí. Si algun dia cal afinar una regla,
// es canvia en aquest fitxer i les proves de proves/text.test.js ho vigilen.
// ---------------------------------------------------------------------------

'use strict';

const ENTITATS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Converteix un text qualsevol en HTML inofensiu. */
function escapa(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, (c) => ENTITATS[c]);
}

/**
 * Retorna l'adreça si és segura, o '' si no ho és.
 * Accepta: https://… i rutes del mateix web que comencen per una sola barra (/blog/).
 * Refusa: http:, javascript:, data:, mailto:, //altre-web, rutes relatives, adreces mal formades.
 */
function urlSegura(adreca) {
  const u = String(adreca == null ? '' : adreca).trim();
  if (u === '') return '';
  if (u.startsWith('/') && !u.startsWith('//') && !u.includes('\\')) return u;
  let analitzada;
  try {
    analitzada = new URL(u);
  } catch (e) {
    return '';
  }
  return analitzada.protocol === 'https:' ? analitzada.href : '';
}

/** Una imatge només pot ser un fitxer del mateix web, dins de /img/. */
function imatgeSegura(adreca) {
  const u = String(adreca == null ? '' : adreca).trim();
  return /^\/img\/[A-Za-z0-9/_.\-]+\.(jpg|jpeg|png|webp|svg)$/i.test(u) && !u.includes('..') ? u : '';
}

/** Escurça un text sense partir cap paraula. */
function talla(text, llarg) {
  const t = String(text || '');
  return t.length <= llarg ? t : `${t.slice(0, llarg).replace(/\s+\S*$/, '').replace(/[\s,;:·.]+$/, '')}…`;
}

module.exports = { talla, escapa, urlSegura, imatgeSegura };
