// ---------------------------------------------------------------------------
// IMATGES — converteix la imatge de cada element en una miniatura del mateix web
//
// El visitant no carrega mai res d'un altre web (S5, S10): la construcció
// baixa la imatge una sola vegada, la guarda a imatges/<empremta>.<ext> i
// l'element passa a dur `imatge` (local) en lloc d'`imatge_font`.
// Només de les fonts conegudes, només JPEG/PNG/WebP de veritat (es mira el
// contingut, no el nom), màxim 800 kB. Si una imatge falla, l'element es
// queda sense imatge i prou.
// ---------------------------------------------------------------------------

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { baixa } = require('../fonts-dades/comu');
const { origensImatges } = require('../fonts-dades');

const ORIGENS = origensImatges(); // «imatges» de cada font, a fonts-dades/index.js
const MIDA = 800 * 1024;

function tipus(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (bytes.slice(0, 4).toString('latin1') === 'RIFF' && bytes.slice(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return '';
}

const empremta = (url) => crypto.createHash('sha1').update(url).digest('hex').slice(0, 16);

const FALLADES_MAX = 3; // després de 3 errors seguits, un origen es deixa per a la nit següent

/** Retorna el camí local («imatges/…») o '' si no s'ha pogut. */
async function miniatura(url, carpeta, baixaFn = baixa, fallades = new Map()) {
  let origen;
  try { origen = new URL(url); } catch (e) { return ''; }
  if (origen.protocol !== 'https:' || !ORIGENS.has(origen.hostname)) return '';
  const base = empremta(url);
  const existent = ['jpg', 'png', 'webp'].map((x) => `${base}.${x}`).find((f) => fs.existsSync(path.join(carpeta, f)));
  if (existent) return `imatges/${existent}`;
  if ((fallades.get(origen.hostname) || 0) >= FALLADES_MAX) return '';
  try {
    const bytes = await baixaFn(url, { mida: MIDA, temps: 15000 });
    fallades.set(origen.hostname, 0);
    const ext = tipus(bytes);
    if (!ext) return '';
    fs.writeFileSync(path.join(carpeta, `${base}.${ext}`), bytes);
    return `imatges/${base}.${ext}`;
  } catch (e) {
    fallades.set(origen.hostname, (fallades.get(origen.hostname) || 0) + 1);
    return '';
  }
}

/** Posa `imatge` a cada element (sense imatge, tampoc el crèdit), treu `imatge_font` i esborra les miniatures que ja no fa servir ningú. */
async function posaMiniatures(elements, carpeta, baixaFn = baixa) {
  fs.mkdirSync(carpeta, { recursive: true });
  const usades = new Set();
  const fallades = new Map();
  const resultat = new Array(elements.length);
  let seguent = 0;
  // 4 baixades alhora, com a màxim
  async function treballa() {
    while (seguent < elements.length) {
      const i = seguent++;
      const { imatge_font, credit, credit_font, ...net } = elements[i];
      if (imatge_font) {
        const local = await miniatura(imatge_font, carpeta, baixaFn, fallades);
        if (local) { Object.assign(net, { imatge: local }, credit && { credit, credit_font }); usades.add(path.basename(local)); }
      }
      resultat[i] = net;
    }
  }
  await Promise.all([1, 2, 3, 4].map(treballa));
  for (const f of fs.readdirSync(carpeta)) if (!usades.has(f)) fs.rmSync(path.join(carpeta, f));
  return resultat;
}

module.exports = { posaMiniatures, miniatura, tipus };
