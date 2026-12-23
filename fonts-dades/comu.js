// ---------------------------------------------------------------------------
// COMÚ — el que comparteixen tots els mòduls de fonts-dades/
//
//   baixa(url)        llegeix una adreça amb mida i temps màxims (S8)
//   textPla(html)     treu etiquetes i entitats: queda text i prou (S6)
//   validaElement(e)  comprova l'esquema de docs/ESQUEMA.md; si no, error
//
// Un mòdul de font fa: baixa -> interpreta -> validaElement per a cada
// element. Si res d'això falla, el mòdul llança un error i no retorna res:
// eines/actualitza.js conserva aleshores les últimes dades bones (S9).
// ---------------------------------------------------------------------------

'use strict';

const { urlSegura } = require('../eines/text');
const { capes } = require('../web/capes.json');

const MIDA_MAXIMA = 8 * 1024 * 1024; // 8 MB per resposta
const TEMPS_MAXIM = 20000;           // 20 s per resposta
const AGENT = 'clm-web (+https://clm.cat)';

async function baixa(url, { mida = MIDA_MAXIMA, temps = TEMPS_MAXIM, capcaleres = {} } = {}) {
  if (!url.startsWith('https://')) throw new Error(`Només https: ${url}`);
  const control = new AbortController();
  const rellotge = setTimeout(() => control.abort(), temps);
  try {
    const resposta = await fetch(url, { signal: control.signal, redirect: 'follow', headers: { 'user-agent': AGENT, ...capcaleres } });
    if (!resposta.ok) throw new Error(`${url}: resposta ${resposta.status}`);
    if (resposta.url && !resposta.url.startsWith('https://')) throw new Error(`${url}: redirigit fora d'https`);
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

const ENTITATS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»' };

/** HTML o text de font -> text pla d'una línia, tallat a «max» caràcters. */
function textPla(brut, max = 600) {
  let t = String(brut == null ? '' : brut)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (m, n) => safeChar(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => safeChar(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in ENTITATS ? ENTITATS[n.toLowerCase()] : m))
    .replace(/<[^>]*>/g, ' ') // una etiqueta escrita amb entitats (&lt;b&gt;) tampoc passa
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length > max) t = t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
  return t;
}
function safeChar(n) {
  return n > 0 && n < 0x110000 && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ';
}

const CAPES = new Map(capes.map((c) => [c.k, c]));
const ESTATS = new Set(['font', 'proposat', 'validat']);
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const AUDIO = /^https:\/\/open\.spotify\.com\/embed\/episode\/[A-Za-z0-9]{22}$/; // l'únic reproductor permès (S5)
const CAMPS = ['id', 'capa', 'font', 'titol', 'data_inici', 'data_fi', 'hora', 'periodicitat', 'categoria', 'lloc', 'organitza',
  'descripcio_ca', 'descripcio_fr', 'url', 'audio', 'imatge_font', 'poble', 'comarca', 'poble_estat'];

/**
 * Retorna un element net amb només els camps de l'esquema, o llança un error.
 * `imatge_font` és l'adreça https de la imatge original: eines/imatges.js la
 * converteix en una miniatura local (`imatge`) i l'esborra.
 */
function validaElement(e) {
  const nom = e && e.id ? e.id : '(sense id)';
  const falla = (motiu) => { throw new Error(`Element ${nom}: ${motiu}`); };
  if (!e || typeof e !== 'object') falla('no és un objecte');
  if (!/^[a-z]+:[A-Za-z0-9_.\-]+$/.test(e.id || '')) falla('id invàlid');
  if (!CAPES.has(e.capa)) falla(`capa desconeguda «${e.capa}»`);
  if (!e.font) falla('falta la font');
  // Sense secció, l'element comptaria al mapa però no sortiria a cap fitxa.
  if (!CAPES.get(e.capa).seccions.some((s) => !s.font || s.font === e.font)) falla(`la capa «${e.capa}» no té cap secció per a la font «${e.font}» (web/capes.json)`);
  const net = {};
  for (const camp of CAMPS) {
    const v = e[camp];
    if (v === undefined || v === null || v === '') continue;
    if (typeof v !== 'string') falla(`${camp} no és text`);
    net[camp] = v;
  }
  net.titol = textPla(net.titol, 200);
  if (!net.titol) falla('falta el títol');
  for (const camp of ['hora', 'periodicitat', 'categoria', 'lloc', 'organitza', 'comarca']) if (net[camp]) net[camp] = textPla(net[camp], 120);
  for (const camp of ['descripcio_ca', 'descripcio_fr']) if (net[camp]) net[camp] = textPla(net[camp], 600);
  for (const camp of ['data_inici', 'data_fi']) if (net[camp] && !DATA.test(net[camp])) falla(`${camp} no és AAAA-MM-DD`);
  for (const camp of ['url', 'imatge_font']) {
    if (net[camp] && !urlSegura(net[camp]).startsWith('https://')) delete net[camp]; // S7: fora, sense aturar res
  }
  if (net.audio && !AUDIO.test(net.audio)) delete net.audio;
  if (net.poble && !/^66\d{3}$/.test(net.poble)) falla('poble ha de ser un codi INSEE dels Pirineus Orientals');
  if (net.poble && !ESTATS.has(net.poble_estat)) falla('falta poble_estat');
  if (!net.poble) delete net.poble_estat;
  return net;
}

/** Valida tota la llista; si hi ha ids repetits o cap element, error. */
function validaLlista(elements, font) {
  if (!Array.isArray(elements) || elements.length === 0) throw new Error(`${font}: cap element (lectura buida, es conserven les dades anteriors)`);
  const vistos = new Set();
  return elements.map((e) => {
    const net = validaElement(e);
    if (vistos.has(net.id)) throw new Error(`${font}: id repetit ${net.id}`);
    vistos.add(net.id);
    return net;
  });
}

module.exports = { baixa, baixaText, textPla, validaElement, validaLlista };
