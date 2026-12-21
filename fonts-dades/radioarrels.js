// ---------------------------------------------------------------------------
// FONT Ràdio Arrels (radioarrels.cat) — autoritza la reutilització (NOTES.md)
//
//   llegeixNoticies()  el flux /rss (30 darreres notícies) -> capa «actualitat»
//   llegeixPodcasts()  les primeres pàgines de /podcasts    -> capa «podcasts»
//
// Els pòdcasts s'acumulen d'una nit a l'altra (eines/actualitza.js): cada nit
// es llegeixen només les pàgines més recents, sense recórrer les 228 pàgines.
// El poble es dedueix del títol o del text: estat «proposat», a validar (S12).
//
// S11: el programa «Memòria» porta el nom de la persona entrevistada al títol.
// Mentre Ràdio Arrels no ho hagi acordat per escrit, el nom no es publica.
// ---------------------------------------------------------------------------

'use strict';

const { baixaText, validaLlista, textPla } = require('./comu');
const { proposaPoble } = require('../lloc/poble');

const ARREL = 'https://www.radioarrels.cat';
const IMATGE_MEMORIA = `${ARREL}/img/700/700/4091/force`; // imatge de /programa/memoria
const PAGINES_PODCASTS = 3;          // 15 pòdcasts per pàgina
const MEMORIA_AMB_NOMS = false;      // S11: passa a true només amb l'acord escrit de Ràdio Arrels

const MESOS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };

/** «Wed, 16 Dec 2026 10:38:00 +0100» -> «2026-12-16» */
function dataRss(text) {
  const m = String(text || '').match(/(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})/);
  return m && MESOS[m[2]] ? `${m[3]}-${MESOS[m[2]]}-${m[1].padStart(2, '0')}` : '';
}

const dins = (bloc, etiqueta) => {
  const m = bloc.match(new RegExp(`<${etiqueta}>([\\s\\S]*?)</${etiqueta}>`));
  return m ? m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '') : '';
};

/**
 * S11: el nom de la persona entrevistada és al títol i a l'adreça llarga.
 * Del títol només en queda «Memòria 239», i de l'adreça el número. S'aplica
 * als pòdcasts llegits avui i també als desats altres nits (eines/actualitza.js).
 */
function amagaNoms(e) {
  if (e.categoria !== 'Memòria' || MEMORIA_AMB_NOMS) return e;
  const num = (String(e.titol).match(/^Memòria\s+(\d+)/) || [])[1];
  return {
    ...e,
    titol: num ? `Memòria ${num}` : 'Memòria',
    url: `${ARREL}/podcast/${e.id.replace('radioarrels:podcast-', '')}`,
    imatge_font: IMATGE_MEMORIA,
  };
}

function interpretaRss(xml) {
  if (!/<rss[\s>]/.test(xml)) throw new Error('Ràdio Arrels: el flux no és RSS');
  const elements = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const enllac = dins(item, 'link').trim();
    const num = (enllac.match(/^https:\/\/www\.radioarrels\.cat\/noticia\/(\d+)\//) || [])[1];
    if (!num) continue;
    const descripcio = dins(item, 'description');
    const imatge = (descripcio.match(/<img src="(https:\/\/www\.radioarrels\.cat\/imgMini\/\d+\/\d+\/\d+)"/) || [])[1] || '';
    const titol = textPla(dins(item, 'title'), 200);
    const text = textPla(descripcio.replace(/<a [^>]*>Continua llegint<\/a>/, ''), 600);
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
  return validaLlista(elements, 'Ràdio Arrels notícies');
}

/** Una pàgina de /podcasts -> elements. «avui» serveix per descartar dates impossibles. */
function interpretaPodcasts(html, avui) {
  const elements = [];
  const limit = `${Number(avui.slice(0, 4)) + 1}${avui.slice(4)}`;
  for (const [, url, num, cos] of html.matchAll(/<a class="link-secundari" href="(https:\/\/www\.radioarrels\.cat\/podcast\/(\d+)\/[a-z0-9\-]+)">([\s\S]*?)<\/a>/g)) {
    const cela = (n) => textPla((cos.match(new RegExp(`cell-${n}">([\\s\\S]*?)</(?:div|time)>`)) || [])[1] || '', 200);
    const programa = cela(2);
    const titol = cela(3);
    const d = (cos.match(/(\d{2})\/(\d{2})\/(\d{4})/) || []);
    let data = d[3] ? `${d[3]}-${d[2]}-${d[1]}` : '';
    if (data > limit) data = ''; // la web mostra algunes dates del 2028: millor cap data que una de falsa
    const poble = programa === 'Memòria' ? '' : proposaPoble(titol);
    elements.push(amagaNoms({
      id: 'radioarrels:podcast-' + num,
      capa: 'podcasts',
      font: 'Ràdio Arrels',
      titol,
      categoria: programa,
      data_inici: data,
      url,
      // «Memòria»: la imatge del programa, amb Berenguer Ballester (propietari, 20/12).
      // Si l'adreça canvia, la baixada falla i el portal hi posa un micròfon.
      imatge_font: programa === 'Memòria' ? IMATGE_MEMORIA : undefined,
      poble,
      poble_estat: poble ? 'proposat' : undefined,
    }));
  }
  return elements;
}

const llegeixNoticies = async () => interpretaRss(await baixaText(`${ARREL}/rss`));

async function llegeixPodcasts({ avui, pagines = PAGINES_PODCASTS } = {}) {
  const tots = [];
  for (let p = 1; p <= pagines; p++) {
    const html = await baixaText(p === 1 ? `${ARREL}/podcasts` : `${ARREL}/podcasts/pagina/${p}`);
    tots.push(...interpretaPodcasts(html, avui));
  }
  return validaLlista([...new Map(tots.map((e) => [e.id, e])).values()], 'Ràdio Arrels pòdcasts');
}

module.exports = { llegeixNoticies, llegeixPodcasts, interpretaRss, interpretaPodcasts, dataRss, amagaNoms, MEMORIA_AMB_NOMS };
