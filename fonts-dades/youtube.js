// ---------------------------------------------------------------------------
// FONT YouTube — API de dades v3, amb la clé YOUTUBE_API_KEY (secret de GitHub)
//
//   TVallespir        un element per vídeo            -> capa «memoria», o
//                     «podcasts» si és un format llarg, de més de 3 minuts (D-38)
//   Singlantana Sound un element per llista (artista) -> capa «musica»,
//                     i un per cançó que parla d'un poble (D-42)
//
// La clau només viatja en una capçalera (X-Goog-Api-Key), mai a l'adreça:
// així no surt mai en un missatge d'error ni en un registre (S1).
// Cost aproximat: menys de 300 unitats per nit, d'un quota gratuït de 10.000.
// Poble deduït: estat «proposat» (S12, D-41).
//   TVallespir: l'etiqueta de poble de la descripció (#SantCebriàDeRosselló);
//   si no n'hi ha, el títol i el text, sense els crèdits de música i de mapes.
//   Singlantana, una cançó: el poble que diu el títol. Un artista: on es va
//   enregistrar el concert; si no, el poble que més canta; si no, l'estudi.
//   El peu de les descripcions porta l'adreça de l'associació: no es llegeix
//   mai (D-08).
// ---------------------------------------------------------------------------

'use strict';

const { baixaText, validaLlista, textPla } = require('./comu');
const { normalitza, mencions, pobleDeNom, proposaPoble, pobleDEtiquetes } = require('../lloc/poble');
const { estudis } = require('../lloc/estudis.json');

const API = 'https://www.googleapis.com/youtube/v3';
const TVALLESPIR = 'UCkAyRT870EK8bp9t7s8oHkA';
const SINGLANTANA = 'UCoyHlnVLHwinxloPSnDTn2Q';
const MAX_PAGINES = 60; // 60 × 50 = 3.000 vídeos com a màxim per llista

async function crida(cami, parametres, clau) {
  if (!clau) throw new Error('YouTube: falta la clau YOUTUBE_API_KEY');
  const qs = new URLSearchParams(parametres).toString();
  const text = await baixaText(`${API}/${cami}?${qs}`, { capcaleres: { 'X-Goog-Api-Key': clau } });
  const dades = JSON.parse(text);
  if (dades.error) throw new Error(`YouTube: ${textPla(dades.error.message, 200)}`);
  return dades;
}

async function totesLesPagines(cami, parametres, clau) {
  const items = [];
  let pageToken = '';
  for (let i = 0; i < MAX_PAGINES; i++) {
    const d = await crida(cami, { ...parametres, maxResults: '50', ...(pageToken ? { pageToken } : {}) }, clau);
    items.push(...(d.items || []));
    if (!d.nextPageToken) break;
    pageToken = d.nextPageToken;
    if (i === MAX_PAGINES - 1) throw new Error(`YouTube: més de ${MAX_PAGINES} pàgines, lectura incompleta`);
  }
  return items;
}

const esVisible = (s) => s && s.title && !/^(Private|Deleted) video$/.test(s.title);
const miniatura = (s) => ((s.thumbnails || {}).medium || (s.thumbnails || {}).default || {}).url || '';
const idVideo = (s) => ((s.resourceId || {}).videoId || '').replace(/[^A-Za-z0-9_\-]/g, '');

// El màxim d'un Short de YouTube: un vídeo més llarg s'escolta com un pòdcast.
const MAX_CURT = 180;

/** «PT19M1S» -> 1141 segons. */
function segons(durada) {
  const [, h, m, s] = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(durada || '') || [];
  return (Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0);
}

/** On passa un vídeo de TVallespir: el poble de l'etiqueta mana sobre el text. */
function llocTVallespir(s) {
  const etiqueta = pobleDEtiquetes(s.description);
  if (etiqueta !== undefined) return etiqueta || ''; // null: un lloc de fora, com #LaVajol
  return proposaPoble(s.title, String(s.description || '').split(/🎶\s*Música|🎼|🗺️\s*Mapa|Mapes:|Difusió amb/)[0]);
}

/** TVallespir: items de playlistItems, i les durades { id de vídeo: «PT…» } -> elements. */
function interpretaTVallespir(items, durades = {}) {
  const elements = items.map((it) => it.snippet).filter(esVisible).map((s) => {
    const v = idVideo(s);
    const poble = llocTVallespir(s);
    return {
      id: 'youtube:' + v,
      capa: segons(durades[v]) > MAX_CURT ? 'podcasts' : 'memoria',
      font: 'TVallespir',
      titol: s.title,
      data_inici: String(s.publishedAt || '').slice(0, 10),
      descripcio_ca: s.description,
      url: `https://www.youtube.com/watch?v=${v}`,
      imatge_font: miniatura(s),
      poble,
      poble_estat: poble ? 'proposat' : undefined,
    };
  });
  return validaLlista(elements, 'TVallespir');
}

/**
 * On es va enregistrar un vídeo de Singlantana: el camp «Lloc» de la descripció
 * (res més, D-08) o, si no hi és, un títol que ho digui («Concert a Alenyà»).
 * De les cançons («Canta Perpinyà») se n'encarrega llocCanco.
 */
function llocSinglantana(s) {
  const camp = String(s.description || '').match(/^\s*Lloc(?: de l.enregistrament)?\s*:\s*([^/\n]+)/im);
  if (camp) return proposaPoble(camp[1]) || camp[1].split(/[,()]/).map(pobleDeNom).find(Boolean) || '';
  const lloc = /actuaci|concert|recital/i.test(s.title) && mencions(s.title).find((l) => l.aqui);
  return lloc ? lloc.insee || '' : '';
}

const CONCERT = /concert|recital|actuaci/i;
const ACTE = /concert|recital|actuaci|entrevista|homenatge/i;

/**
 * El poble d'una cançó: el que diu el títol, sense comptar qui la canta
 * («Artista - Cotlliure a l'hivern»). Mana el poble cantat sobre el del concert:
 * «Concert a Alenyà, 1984 - Bages» és una cançó de Bages.
 */
function llocCanco(titol) {
  const resta = senseInterpret(titol);
  return proposaPoble(...resta.filter((t) => !ACTE.test(t)), ...resta.filter((t) => ACTE.test(t)));
}

/** Els trossos d'un títol, sense el primer si només diu qui canta. */
function senseInterpret(titol) {
  const trossos = String(titol).split(/\s+[-–—]\s+/);
  return trossos.length > 1 && !mencions(trossos[0]).some((l) => l.aqui) ? trossos.slice(1) : trossos;
}

/**
 * Dos vídeos amb la mateixa clau són el mateix per al mapa: una cançó, encara
 * que l'hagi cantada en quatre concerts; o un concert, encara que sigui tallat
 * cançó per cançó. Si no, un sol concert ompliria el poble.
 */
function clauCanco(titol) {
  const lloc = llocCanco(titol);
  const cantat = senseInterpret(titol).filter((t) => !ACTE.test(t)).join(' ');
  if (mencions(cantat).length) return 'canco ' + normalitza(cantat.replace(/[[(][^\])]*[\])]|,? (?:anys )?(?:19|20)\d\d\b/g, ''));
  if (CONCERT.test(titol)) return `concert ${lloc} ${(titol.match(/(?:19|20)\d\d/) || [''])[0]}`;
  return normalitza(titol);
}

/** L'estudi dels crèdits: un poble escrit («Studio OK, Perpinyà») o un estudi de lloc/estudis.json. */
function llocEstudi(s) {
  for (const [, credit] of String(s.description || '').matchAll(/^\s*(?:Enregistrament|Realització|Gravació|Enginyer|Segell|Editor)[^:.\n]{0,40}[:.]([^\n]+)/gim)) {
    const [, insee] = Object.entries(estudis).find(([nom]) => credit.includes(nom)) || [];
    const lloc = proposaPoble(credit) || insee;
    if (lloc) return lloc;
  }
  return '';
}

/** El valor més repetit, si surt almenys «minim» vegades; si no, ''. */
function mesVotat(valors, minim = 1) {
  const vots = new Map();
  for (const v of valors) if (v) vots.set(v, (vots.get(v) || 0) + 1);
  const [guanyador] = [...vots].sort((a, b) => b[1] - a[1]);
  return guanyador && guanyador[1] >= minim ? guanyador[0] : '';
}

const VERSIO = /\s*[[(][^\])]*(?:short|clip|part \d)[^\])]*[\])]|,? (?:capítol|part) [IVX\d]+\b|,? versió integral|/gi;
/** Les versions d'una mateixa cançó (curta, clip, per parts) en fan una de sola: la sencera, si hi és. */
function senseVersions(videos) {
  const pes = (s) => (/short/i.test(s.title) ? 2 : /\b(?:part|capítol)\b/i.test(s.title) ? 1 : 0);
  const unes = new Map();
  for (const s of videos) {
    const clau = normalitza(s.title.replace(VERSIO, ''));
    if (!unes.has(clau) || pes(s) < pes(unes.get(clau))) unes.set(clau, s);
  }
  return [...unes.values()];
}

/** Singlantana: [{ llista, videos }] -> un element per artista i un per cançó que parla d'un poble. */
function interpretaSinglantana(llistes) {
  const artistes = [];
  const cancons = new Map();
  for (const { llista, videos } of llistes) {
    const visibles = videos.map((it) => it.snippet).filter(esVisible);
    if (!visibles.length || /autopromo|premsa/i.test(llista.snippet.title)) continue;
    const poble = mesVotat(visibles.map(llocSinglantana), visibles.length / 4)
      || mesVotat(senseVersions(visibles).map((s) => llocCanco(s.title)))
      || mesVotat(visibles.map(llocEstudi))
      || estudis[llista.snippet.title] || mesVotat(visibles.map(llocSinglantana));
    artistes.push({
      id: 'youtube:' + String(llista.id).replace(/[^A-Za-z0-9_\-]/g, ''),
      capa: 'musica',
      font: 'Singlantana Sound',
      titol: llista.snippet.title,
      descripcio_ca: `${visibles.length} ${visibles.length === 1 ? 'vídeo' : 'vídeos'} · ${visibles[0].title}`,
      url: `https://www.youtube.com/playlist?list=${llista.id}`,
      imatge_font: miniatura(visibles[0]),
      poble,
      poble_estat: poble ? 'proposat' : undefined,
    });
    const situades = senseVersions(visibles).filter((s) => llocCanco(s.title) && idVideo(s))
      .sort((a, b) => /integral/i.test(b.title) - /integral/i.test(a.title)); // d'un concert, el vídeo sencer
    for (const s of new Map(situades.reverse().map((x) => [clauCanco(x.title), x])).values()) {
      const lloc = llocCanco(s.title);
      const v = idVideo(s);
      if (cancons.has(v)) continue; // un vídeo pot ser a dues llistes
      cancons.set(v, {
        id: 'youtube:' + v,
        capa: 'musica',
        font: 'Singlantana Sound',
        titol: s.title,
        descripcio_ca: `De la llista «${llista.snippet.title}»`,
        url: `https://www.youtube.com/watch?v=${v}`,
        imatge_font: miniatura(s),
        poble: lloc,
        poble_estat: 'proposat',
      });
    }
  }
  return validaLlista([...artistes, ...cancons.values()], 'Singlantana Sound');
}

async function llegeixTVallespir({ clau = process.env.YOUTUBE_API_KEY } = {}) {
  const canal = await crida('channels', { part: 'contentDetails', id: TVALLESPIR }, clau);
  const pujades = (((canal.items || [])[0] || {}).contentDetails || {}).relatedPlaylists || {};
  if (!pujades.uploads) throw new Error('TVallespir: no es troba la llista de vídeos del canal');
  const items = await totesLesPagines('playlistItems', { part: 'snippet', playlistId: pujades.uploads }, clau);
  const ids = items.map((it) => idVideo(it.snippet || {})).filter(Boolean);
  const durades = {};
  for (let i = 0; i < ids.length; i += 50) { // 50 per crida, el màxim de l'API
    const d = await crida('videos', { part: 'contentDetails', id: ids.slice(i, i + 50).join(',') }, clau);
    for (const v of d.items || []) durades[v.id] = (v.contentDetails || {}).duration;
  }
  return interpretaTVallespir(items, durades);
}

async function llegeixSinglantana({ clau = process.env.YOUTUBE_API_KEY } = {}) {
  const llistes = await totesLesPagines('playlists', { part: 'snippet', channelId: SINGLANTANA }, clau);
  const resultat = [];
  for (const llista of llistes) {
    resultat.push({ llista, videos: await totesLesPagines('playlistItems', { part: 'snippet', playlistId: llista.id }, clau) });
  }
  return interpretaSinglantana(resultat);
}

module.exports = { llegeixTVallespir, llegeixSinglantana, interpretaTVallespir, interpretaSinglantana, llocTVallespir, llocSinglantana, llocCanco, llocEstudi };
