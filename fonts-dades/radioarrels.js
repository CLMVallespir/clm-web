// ---------------------------------------------------------------------------
// FONT Ràdio Arrels (radioarrels.cat) — autoritza la reutilització (NOTES.md)
//
//   llegeixNoticies()  el flux /rss (30 darreres notícies) -> capa «actualitat»;
//                      el reportatge de ràdio (camp «audio»), de la pàgina de
//                      cada notícia, perquè el flux no el porta (D-40);
//                      i els territoris que hi marca la redacció (D-41)
//   llegeixPodcasts()  «Memòria», els més recents           -> capa «podcasts»,
//                      i senceres les sèries que van de poble en poble (D-42)
//
// Els altres programes no es llegeixen: podrien dur al títol el nom d'algú (S11).
// Un pòdcast que Ràdio Arrels esborra desapareix també d'aquí la nit següent (D-55).
// El poble: el que marca la redacció (estat «font») o, si no, el del títol o el
// text (estat «proposat», a validar, S12). Una notícia que no ho diu, a l'estudi:
// Prada per al Conflent, el Soler per a la resta (propietari, 23/12). «Memòria» es
// queda sense poble fins que se sap on viu la persona (lloc/validacions.json).
//
// S11: el programa «Memòria» porta el nom de la persona entrevistada al títol.
// Mentre Ràdio Arrels no ho hagi acordat per escrit, el nom no es publica.
// ---------------------------------------------------------------------------

'use strict';

const { baixaText, textPla } = require('./comu');
const { normalitza, mencions, pobleDeNom, proposaPoble, COMARCA } = require('../lloc/poble');

const ARREL = 'https://www.radioarrels.cat';
// La imatge de /programa/memoria, amb Berenguer Ballester (propietari, 20/12).
// Si l'adreça canvia, la baixada falla i el portal hi posa un micròfon.
const IMATGE_MEMORIA = `${ARREL}/img/700/700/4091/force`;
const PAGINES_MEMORIA = 5;           // 10 pòdcasts per pàgina
const SERIES = ['vilatges-del-conflent', 'pobles-abandonats-del-conflent', 'rutes-amb-historia'];
const MAX_PAGINES_SERIE = 8;
const MAX_PER_PAGINA = 60;           // en porten 30 com a molt: si en surten més, no ens en fiem (S8)
const MIDA_PAGINA = 500 * 1024;      // en fan 50 kB: una de molt més grossa trigaria massa a llegir-se (S8)
const EL_SOLER = '66195';            // 1 carrer Léon Blum (radioarrels.cat/contacte)
const PRADA = '66149';               // d'on treballa el corresponsal del Conflent
const MEMORIA_AMB_NOMS = false;      // S11: passa a true només amb l'acord escrit de Ràdio Arrels

const MESOS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };

/** «Wed, 16 Dec 2026 10:38:00 +0100» -> «2026-12-16» */
function dataRss(text) {
  const m = String(text || '').match(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})/);
  return m && MESOS[m[2]] ? `${m[3]}-${MESOS[m[2]]}-${m[1].padStart(2, '0')}` : '';
}

const dins = (bloc, etiqueta) => {
  const [text] = (bloc.split(`<${etiqueta}>`)[1] || '').split(`</${etiqueta}>`);
  return text.trim().replace(/^<!\[CDATA\[|\]\]>$/g, '');
};

const cuaAdreca = (url) => normalitza(String(url).replace(/^.*\/podcast\/\d+/, ''));

// Els programes que es publiquen amb el títol sencer (S11). Un programa nou s'afegeix aquí i a SERIES.
const PROGRAMES = new Set(SERIES.map(normalitza));

/**
 * S11: a «Memòria», el nom de la persona entrevistada és al títol i a l'adreça llarga.
 * Del títol només en queda «Memòria 239», i de l'adreça el número. Un pòdcast de
 * qualsevol altre programa s'aparta. La porta (eines/porta.js) ho aplica als
 * pòdcasts llegits avui i als desats altres nits.
 */
function amagaNoms(e) {
  const programa = normalitza(e.categoria);
  if (MEMORIA_AMB_NOMS || PROGRAMES.has(programa)) return e;
  if (!programa.startsWith('memoria')) throw new Error('programa que no és a la llista: podria dur el nom d\'una persona (S11)');
  const [, num] = [normalitza(e.titol), cuaAdreca(e.url)].map((t) => t.match(/^memoria (\d+)/)).find(Boolean) || [];
  return {
    ...e,
    categoria: 'Memòria',
    titol: num ? `Memòria ${num}` : 'Memòria',
    url: `${ARREL}/podcast/${e.id.replace('radioarrels:podcast-', '')}`,
    imatge_font: IMATGE_MEMORIA,
  };
}

function interpretaRss(xml) {
  if (!/<rss[\s>]/.test(xml)) throw new Error('Ràdio Arrels: el flux no és RSS');
  const elements = [];
  for (const item of xml.split('<item>').slice(1)) {
    const enllac = dins(item, 'link').trim();
    const num = (enllac.match(/^https:\/\/www\.radioarrels\.cat\/noticia\/(\d+)\//) || [])[1];
    if (!num) continue;
    if (elements.length === MAX_PER_PAGINA) break;
    const descripcio = dins(item, 'description');
    const imatge = (descripcio.match(/<img src="(https:\/\/www\.radioarrels\.cat\/imgMini\/\d+\/\d+\/\d+)"/) || [])[1] || '';
    const titol = textPla(dins(item, 'title'), 200);
    const text = textPla(descripcio.replace(/<a [^<>]*>Continua llegint<\/a>/, ''), 600);
    const poble = proposaPoble(titol, text);
    elements.push({
      id: 'radioarrels:noticia-' + num,
      capa: 'actualitat',
      font: 'Ràdio Arrels',
      titol,
      data_inici: dataRss(dins(item, 'pubDate')),
      descripcio_ca: text,
      url: enllac,
      imatge_font: imatge,
      poble,
      poble_estat: poble ? 'proposat' : undefined,
    });
  }
  return elements;
}

/** Una pàgina d'un programa -> elements. «avui» serveix per descartar dates impossibles. */
function interpretaPodcasts(html, avui) {
  const elements = [];
  for (const [, url, num, cos] of [...html.matchAll(/<a class="link-secundari" href="(https:\/\/www\.radioarrels\.cat\/podcast\/(\d+)\/[a-z0-9\-]+)">([\s\S]*?)<\/a>/g)].slice(0, MAX_PER_PAGINA)) {
    const cela = (n) => textPla((cos.match(new RegExp(`cell-${n}">([\\s\\S]*?)</(?:div|time)>`)) || [])[1] || '', 200);
    const programa = cela(2);
    const titol = cela(3);
    const d = (cos.match(/(\d{2})\/(\d{2})\/(\d{4})/) || []);
    let data = d[3] ? `${d[3]}-${d[2]}-${d[1]}` : '';
    if (data > avui) data = ''; // el seu web en mostra del 2027 i del 2028: millor cap data que una de falsa
    elements.push({ // «Memòria» encara hi porta el nom: el treu amagaNoms, a la porta
      id: 'radioarrels:podcast-' + num,
      capa: 'podcasts',
      font: 'Ràdio Arrels',
      titol,
      categoria: programa,
      data_inici: data,
      url,
    });
  }
  return elements;
}

/** La pàgina d'una notícia -> l'adreça del primer reportatge de ràdio a Spotify, o ''. */
function audioDeLaNoticia(html) {
  const id = (String(html).match(/<iframe[^<>]+src="https:\/\/open\.spotify\.com\/embed\/episode\/([A-Za-z0-9]{22})[?"]/) || [])[1];
  return id ? `https://open.spotify.com/embed/episode/${id}` : '';
}

/** Els territoris que la redacció marca a la notícia: ['Conflent', 'Prada']. */
function territorisDeLaNoticia(html) {
  return [...String(html).matchAll(/<a href=['"]https:\/\/www\.radioarrels\.cat\/noticies\/territori\/[^'"]*['"]>([^<]+)<\/a>/g)].map((m) => textPla(m[1], 60));
}

const COMARQUES = new Set([...COMARCA.values(), 'Cerdanya-Capcir', 'Fenolleda']);

/**
 * Situa una notícia amb els seus territoris. Un poble marcat val si el títol no
 * en diu un altre. Si tots són de fora («Món», «P.P.C.C.»), cap poble. Sense
 * poble, almenys la comarca, si n'hi ha una de sola.
 */
function situa(e, territoris) {
  if (!territoris.length) return e;
  const { poble, poble_estat, ...sense } = e;
  const marcat = territoris.map(pobleDeNom).find(Boolean);
  if (marcat && [marcat, ''].includes(proposaPoble(e.titol))) return { ...sense, poble: marcat, poble_estat: 'font' };
  const comarques = territoris.filter((t) => COMARQUES.has(t));
  if (!marcat && !comarques.length && !territoris.includes('Catalunya Nord')) return sense;
  if (poble || mencions(e.titol).some((l) => !l.insee)) return e; // «Girona acull…»: ni a l'estudi
  const comarca = comarques.length === 1 ? { comarca: comarques[0] } : {};
  if (comarques.length && !comarques.includes('Conflent')) return { ...sense, ...comarca };
  return { ...sense, ...comarca, poble: comarques.length ? PRADA : EL_SOLER, poble_estat: 'proposat' };
}

/** De cinc en cinc. Una pàgina que falla deixa la notícia sense àudio ni territoris, i prou. */
async function llegeixNoticies() {
  const noticies = interpretaRss(await baixaText(`${ARREL}/rss`, { mida: MIDA_PAGINA }));
  for (let i = 0; i < noticies.length; i += 5) {
    await Promise.all(noticies.slice(i, i + 5).map(async (e, j) => {
      const html = await baixaText(e.url, { mida: MIDA_PAGINA, temps: 10000 }).catch(() => '');
      const audio = audioDeLaNoticia(html);
      noticies[i + j] = { ...situa(e, territorisDeLaNoticia(html)), ...(audio ? { audio } : {}) };
    }));
  }
  return noticies;
}

/**
 * El poble d'un capítol d'una sèrie. El títol que és un poble («Tarerac amb…») o
 * la pàgina que en diu el municipi («abandonat del municipi d'Eus»): estat «font».
 */
function situaCapitol(e, html = '') {
  const nom = e.titol.replace(/^.*?\s[-–]\s+/, '').split(/,? amb /)[0].replace(/^A /, '');
  const [, municipi] = textPla(html, 1e5).match(/(?:municipi|terme|comuna) (?:municipal )?(?:de |d[’'])(?!la comarca|la subcomarca)([^,.(]{2,60})/) || [];
  const poble = pobleDeNom(nom) || pobleDeNom(municipi) || proposaPoble(municipi);
  if (poble) return { ...e, poble, poble_estat: 'font' };
  const citat = proposaPoble(nom);
  return citat ? { ...e, poble: citat, poble_estat: 'proposat' } : e;
}

/** Els capítols d'un programa, pàgina per pàgina, i la seva imatge. */
async function capitolsDe(slug, pagines, avui) {
  const capitols = new Map();
  let imatge = '';
  for (let p = 1; p <= pagines; p++) {
    const html = await baixaText(`${ARREL}/programa/${slug}${p > 1 ? `/pagina/${p}` : ''}`, { mida: MIDA_PAGINA });
    const nous = interpretaPodcasts(html, avui).filter((e) => !capitols.has(e.id));
    if (!nous.length && p === 1) throw new Error(`Ràdio Arrels: cap capítol a /programa/${slug}, la pàgina ha canviat?`);
    if (!nous.length) break;
    imatge = imatge || (html.match(/<img src="(img\/350\/350\/\d+\/force)"/) || [])[1] || '';
    for (const e of nous) capitols.set(e.id, e);
  }
  return { capitols: [...capitols.values()], imatge };
}

/** Una sèrie sencera; de cada capítol, la pàgina, que diu el municipi i porta l'àudio. */
async function llegeixSerie(slug, avui) {
  const { capitols: tots, imatge } = await capitolsDe(slug, MAX_PAGINES_SERIE, avui);
  for (let i = 0; i < tots.length; i += 5) {
    await Promise.all(tots.slice(i, i + 5).map(async (e, j) => {
      const html = await baixaText(e.url, { mida: MIDA_PAGINA, temps: 10000 }).catch(() => '');
      const audio = audioDeLaNoticia(html);
      tots[i + j] = { ...situaCapitol(e, html), ...(audio ? { audio } : {}), ...(imatge ? { imatge_font: `${ARREL}/${imatge}` } : {}) };
    }));
  }
  return tots;
}

/** «Memòria» sense la pàgina de cada episodi: el reproductor de Spotify ensenyaria el nom (S11). */
async function llegeixPodcasts({ avui } = {}) {
  const tots = (await capitolsDe('memoria', PAGINES_MEMORIA, avui)).capitols;
  for (const slug of SERIES) tots.push(...await llegeixSerie(slug, avui));
  return tots;
}

module.exports = { llegeixNoticies, llegeixPodcasts, interpretaRss, interpretaPodcasts, audioDeLaNoticia, territorisDeLaNoticia, situa, situaCapitol, amagaNoms, MEMORIA_AMB_NOMS };
