// ---------------------------------------------------------------------------
// COMÚ — el que comparteixen tots els mòduls de fonts-dades/
//
//   baixa(url)        llegeix una adreça amb mida i temps màxims (S8)
//   deJson(text, qui) llegeix JSON; l'error no cita mai el text de la font (S11)
//   textPla(html)     treu etiquetes i entitats: queda text i prou (S6)
//
// Un mòdul de font fa: baixa -> interpreta, i retorna els elements tal com els
// ha entès. Si la pàgina no és la que esperava, llança un error i no retorna res:
// es conserven les últimes dades bones (S9). Que cada element sigui bo ho mira
// la porta (eines/porta.js), no el mòdul.
// ---------------------------------------------------------------------------

'use strict';

const MIDA_MAXIMA = 8 * 1024 * 1024; // 8 MB per resposta
const TEMPS_MAXIM = 20000;           // 20 s per resposta
const TEXT_MAXIM = 20000;            // caràcters que textPla arriba a mirar
const AGENT = 'clm-web (+https://clm.cat)';

/** Una adreça que en mena a una altra és un error: no se sap on aniria a parar, ni amb quina clau. */
async function baixa(url, { mida = MIDA_MAXIMA, temps = TEMPS_MAXIM, capcaleres = {} } = {}) {
  if (!url.startsWith('https://')) throw new Error(`Només https: ${url}`);
  const control = new AbortController();
  const rellotge = setTimeout(() => control.abort(), temps);
  try {
    const resposta = await fetch(url, { signal: control.signal, redirect: 'error', headers: { 'user-agent': AGENT, ...capcaleres } });
    if (!resposta.ok) throw new Error(`${url}: resposta ${resposta.status}`);
    const declarada = Number(resposta.headers.get('content-length') || 0);
    if (declarada > mida) throw new Error(`${url}: massa gran (${declarada} octets)`);
    const trossos = [];
    let total = 0;
    for await (const tros of resposta.body) {
      total += tros.length;
      if (total > mida) { control.abort(); throw new Error(`${url}: massa gran (més de ${mida} octets)`); }
      trossos.push(tros);
    }
    return Buffer.concat(trossos);
  } catch (e) {
    if (e.name === 'AbortError') throw new Error(`${url}: massa lenta (més de ${temps / 1000} s)`);
    if (e.message === 'fetch failed') throw new Error(`${url}: inaccessible (${(e.cause && (e.cause.code || e.cause.message)) || 'xarxa'})`);
    throw e;
  } finally {
    clearTimeout(rellotge);
  }
}

const baixaText = async (url, opcions) => (await baixa(url, opcions)).toString('utf8');

function deJson(text, qui) {
  try { return JSON.parse(text); } catch (e) { throw new Error(`${qui}: la resposta no és JSON`); }
}

const ENTITATS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»' };

/**
 * HTML o text de font -> text pla d'una línia, tallat a «max» caràcters. Es talla també
 * abans de començar: un sol camp de mig mega aturava la nit sencera (S8).
 */
function textPla(brut, max = 600) {
  let t = String(brut == null ? '' : brut).slice(0, Math.max(TEXT_MAXIM, max))
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^<>]*>/g, ' ')
    .replace(/&#(\d+);/g, (m, n) => safeChar(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => safeChar(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in ENTITATS ? ENTITATS[n.toLowerCase()] : m))
    .replace(/<[^<>]*>/g, ' ') // una etiqueta escrita amb entitats (&lt;b&gt;) tampoc passa
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length > max) t = t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
  return t.replace(/\p{Cs}/gu, '').trim(); // mig emoji, tallat aquí o a la font: atura encodeURIComponent
}
function safeChar(n) {
  return n > 0 && n < 0x110000 && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ';
}

module.exports = { baixa, baixaText, deJson, textPla };
