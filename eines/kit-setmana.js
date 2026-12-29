// ---------------------------------------------------------------------------
// KIT DE LA SETMANA — tot el que cal per difondre l'edició, a punt d'enganxar
//
//   node eines/kit-setmana.js <carpeta> [--sense-web]
//
// Llegeix content/setmana.json i dades/elements.json i deixa a <carpeta>:
//   kit.md      text del post (català i francès) amb qui organitza cada acte,
//               l'encàrrec per a Muse i el missatge de WhatsApp
//   1.jpg …     els cartells sencers sobre blanc, 1080 × 1350 (carrusel
//               d'Instagram), en ordre de calendari
//
// No publica ni envia res: ho fa una persona. «--sense-web» fa servir l'adreça
// de l'agenda mentre el web no estigui publicat; és automàtic
// mentre és una mostra (CERCADORS a eines/adreca.js, D-29).
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { fesSetmana, llegeixEdicio } = require('./setmana');
const { baixa } = require('../fonts-dades/comu');
const { dadesPortal } = require('./portal');
const { posaAdreces, quan } = require('./pagines-vives');
const { WEB, CERCADORS, idsDe } = require('./adreca');

const AGENDA = 'https://agenda.clm.cat/';

/** Els cartells de «Què fas?» són a Cloudinary: el mateix, sencer, a la mida del carrusel. */
const perAlCarrusel = (url) => url.replace(/\/image\/upload\/[^/]*,[^/]*\//, '/image/upload/w_1080,h_1350,c_pad,b_white,q_85,f_jpg/');

/** @returns {{ text: string }} */
function fesKit({ setmana, pobles, senseWeb = false }) {
  const actes = setmana.actes;
  const on = (e) => (pobles[e.poble] ? pobles[e.poble].ca : e.comarca || '');
  // Un compte s'esmenta un sol cop, al text català: repetir-lo sembla correu brossa (D-62).
  const primers = actes.filter((a, i) => a.organitza && a.instagram && actes.findIndex((x) => x.organitza && x.instagram === a.instagram) === i);
  const comptes = primers.map((a) => `@${a.instagram}`);
  const qui = (a, l) => {
    if (!a.organitza) return '';
    return l === 'fr' ? `\n  Organisé par ${a.organitza}` : `\n  Ho organitza ${a.organitza}${primers.includes(a) ? ` (@${a.instagram})` : ''}`;
  };
  const linia = (a, l) => `• ${a.e.titol}, ${on(a.e)}, ${quan(a.e, l)}${a[l] ? `\n  ${a[l]}` : ''}${qui(a, l)}`;
  const setmanal = senseWeb ? AGENDA : `${WEB}/setmana/`;
  // La font i la data de cada foto amb crèdit: la llicència les demana també a les xarxes (D-59).
  const fotos = actes.filter((a) => a.e.credit).map((a) => `Foto · Photo «${a.e.titol}» © ${a.e.credit}. Font · Source : ${a.e.credit_font}`);
  const post = [
    setmana.intro_ca, '', ...actes.map((a) => linia(a, 'ca')), '',
    "Amb qui hi vas? Envia-l'hi.", '', '—', '',
    setmana.intro_fr, '', ...actes.map((a) => linia(a, 'fr')), '',
    'Tu y vas avec qui ? Envoie-lui.', '', setmanal, ...(fotos.length ? ['', ...fotos] : []),
  ].join('\n');
  const whatsapp = [setmana.intro_ca, `_${setmana.intro_fr}_`, '', ...actes.map((a) => `• *${a.e.titol}*, ${on(a.e)}, ${quan(a.e, 'ca')}`), '', setmanal].join('\n');
  const muse = [
    "Prepara un carrusel d'Instagram i una publicació de Facebook amb aquests cartells, en aquest ordre, i el text d'aquí dalt. No canviïs cap paraula ni cap imatge.",
    comptes.length
      ? `A Instagram, etiqueta a la imatge només ${comptes.length === 1 ? 'aquest compte' : 'aquests comptes'}: ${comptes.join(', ')}. No n'afegeixis cap altre.`
      : 'A Instagram, no etiquetis cap compte.',
    "A Facebook, treu els parèntesis amb @, que són comptes d'Instagram: és l'únic canvi. Esmenta la pàgina d'una entitat només si la trobes i n'estàs segur que és la seva; si no, deixa el nom sense enllaç.",
    "Ensenya-m'ho tot abans de programar o publicar res.",
  ].join('\n');
  return {
    text: `# Kit de la setmana · ${setmana.del} → ${setmana.fins}\n\n## Post (Instagram i Facebook)\n\n${post}\n\n## Per a Muse (adjunta-hi els cartells i enganxa-hi el text d'aquí dalt)\n\n${muse}\n\n## WhatsApp\n\n${whatsapp}\n`,
  };
}

async function principal(args) {
  const [carpeta] = args.filter((a) => !a.startsWith('--'));
  if (!carpeta) throw new Error('Falta la carpeta: node eines/kit-setmana.js <carpeta>');
  const arrel = path.join(__dirname, '..');
  const edicio = llegeixEdicio(arrel);
  if (!edicio) throw new Error('No hi ha content/setmana.json');
  const { elements, pobles } = dadesPortal(arrel, edicio.del).json;
  const setmana = fesSetmana({ elements, pobles, edicio, avui: edicio.del });
  const falten = edicio.actes.filter((a) => !setmana.actes.some((x) => idsDe(x.e).includes(a.id))).map((a) => a.id);
  if (falten.length) throw new Error(`Actes triats que no són a l'agenda: ${falten.join(', ')}`);
  posaAdreces({ elements, pobles });
  const kit = fesKit({ setmana, pobles, senseWeb: args.includes('--sense-web') || !CERCADORS });
  fs.mkdirSync(carpeta, { recursive: true });
  fs.writeFileSync(path.join(carpeta, 'kit.md'), kit.text);
  const originals = new Map(JSON.parse(fs.readFileSync(path.join(arrel, 'dades', 'quefas.json'), 'utf8')).elements.map((e) => [e.id, e.imatge_font]));
  const baixades = await Promise.allSettled(setmana.actes.map(async (a, i) => {
    const url = originals.get(a.e.id);
    if (!url) throw new Error('no en té');
    fs.writeFileSync(path.join(carpeta, `${i + 1}.jpg`), await baixa(perAlCarrusel(url), { mida: 5 * 1024 * 1024, temps: 30000 }));
  }));
  baixades.forEach((b, i) => { if (b.status === 'rejected') console.error(`Sense cartell: ${setmana.actes[i].e.titol} (${b.reason.message})`); });
  console.log(`Fet: kit.md i ${baixades.filter((b) => b.status === 'fulfilled').length} cartells a ${carpeta}`);
}

if (require.main === module) {
  principal(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
}

module.exports = { fesKit, perAlCarrusel };
