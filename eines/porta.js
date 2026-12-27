// ---------------------------------------------------------------------------
// LA PORTA — què entra al web, element per element (D-47)
//
//   const porta = obrePorta({ avui, retirats })   una per nit
//   porta.passa({ font, nous, desats, … })        els elements bons d'una font
//   porta.bons(llista)                            els bons d'una llista ja publicada
//   porta.informe()                               què s'ha apartat i per què
//   porta.retiratsTrobats()                       per recordar-ho la nit següent
//
// Tot hi passa: el que s'ha llegit avui i el que era desat d'altres nits. Un
// element dolent s'aparta i la resta es publica: 250 actes no callen per un
// dia mal escrit. La construcció es pot refiar del que en surt: dates que
// existeixen, text sencer i una adreça per a cada pàgina.
//
// Una font sencera només es reté, i es publica el que ja teníem, si:
//   - avui no s'ha pogut llegir, o la lectura és buida (S9)
//   - n'arriben més de MAXIM: cap font no en té tants
//   - n'arriba menys de la meitat del que teníem i encara no s'ha acabat; com a
//     màxim NITS nits, i després val la llista nova, si té res de bo
// ---------------------------------------------------------------------------

'use strict';

const { textPla } = require('../fonts-dades/comu');
const { perAlRegistre: pla } = require('./informa');
const { urlSegura } = require('./text');
const { esData, suma } = require('./dates');
const { vigents } = require('../web/calendari.js');
const { adrecaActe, idsDe } = require('./adreca');
const { capes } = require('../web/capes.json');

const NITS = 3;
const ID = /^[a-z]+:[A-Za-z0-9_.\-]{1,200}$/;
const MAXIM = 1500; // la més gran en té 250; cada acte és una pàgina, i un web inflat no es podria publicar (S8)
const MINIM = 10; // amb menys elements, perdre'n la meitat no vol dir res

const CAPES = new Map(capes.map((c) => [c.k, c]));
const ESTATS = new Set(['font', 'proposat', 'validat']);
const AUDIO = /^https:\/\/open\.spotify\.com\/embed\/episode\/[A-Za-z0-9]{22}$/; // l'únic reproductor permès (S5)
const CAMPS = ['id', 'capa', 'font', 'titol', 'data_inici', 'data_fi', 'hora', 'periodicitat', 'categoria', 'lloc', 'organitza',
  'descripcio_ca', 'descripcio_fr', 'url', 'audio', 'imatge_font', 'credit', 'credit_font', 'imatge_amagada', 'poble', 'comarca', 'poble_estat'];
const LLARGS = { titol: 200, hora: 120, periodicitat: 120, categoria: 120, lloc: 120, organitza: 120, comarca: 120, credit: 120, credit_font: 120, imatge_amagada: 2, descripcio_ca: 600, descripcio_fr: 600 };

/**
 * Un element net, amb només els camps de docs/ESQUEMA.md, o un error que diu què
 * li passa. L'error surt en una pàgina pública de GitHub: no cita mai cap text de
 * la font (S11). `imatge_font` és la imatge original: eines/imatges.js la converteix.
 */
function valida(e) {
  const falla = (motiu) => { throw new Error(motiu); };
  if (!e || typeof e !== 'object') falla('no és un objecte');
  if (!ID.test(e.id || '')) falla('id invàlid o massa llarg');
  if (!CAPES.has(e.capa)) falla('capa desconeguda');
  if (!e.font) falla('falta la font');
  // Sense secció, l'element comptaria al mapa però no sortiria a cap fitxa.
  if (!CAPES.get(e.capa).seccions.some((s) => !s.font || s.font === e.font)) falla(`la capa «${e.capa}» no té cap secció per a la seva font (web/capes.json)`);
  const net = {};
  for (const camp of CAMPS) {
    const v = e[camp];
    if (v === undefined || v === null || v === '') continue;
    if (typeof v !== 'string') falla(`${camp} no és text`);
    const text = camp in LLARGS ? textPla(v, LLARGS[camp]) : v;
    if (text) net[camp] = text;
  }
  if (!net.titol) falla('falta el títol');
  for (const camp of ['data_inici', 'data_fi']) if (net[camp] && !esData(net[camp])) falla(`${camp} no és un dia que existeixi, escrit AAAA-MM-DD`);
  for (const camp of ['url', 'imatge_font']) {
    if (net[camp] && !urlSegura(net[camp]).startsWith('https://')) delete net[camp]; // S7: fora, sense aturar res
  }
  if (net.audio && !AUDIO.test(net.audio)) delete net.audio;
  if (net.poble && !/^66\d{3}$/.test(net.poble)) falla('poble ha de ser un codi INSEE dels Pirineus Orientals');
  if (net.poble && !ESTATS.has(net.poble_estat)) falla('falta poble_estat');
  if (!net.poble) delete net.poble_estat;
  const abans = Array.isArray(e.abans) ? e.abans.filter((id) => typeof id === 'string' && ID.test(id)) : [];
  if (abans.length) net.abans = abans; // els ids que havia tingut (D-51)
  return net;
}

/**
 * @param retirats   els ids de lloc/retirats.json (S11)
 * @param senseImatge  els ids del mateix fitxer que surten, però sense la imatge (D-58)
 * @param trobats    els que ja s'havien trobat altres nits: un id que no s'ha trobat mai és mal escrit
 */
function obrePorta({ avui, retirats = [], senseImatge = [], trobats = [] }) {
  const triats = [...retirats, ...senseImatge]; // tot el que una persona hi ha escrit
  const vistos = new Set(trobats);
  const adreces = new Set(); // de tota la nit: dues fonts no poden fer la mateixa pàgina
  const files = [];          // una per font, per a l'informe

  /** És en una llista que ha escrit una persona, amb l'id d'ara o amb un que havia tingut. */
  const es = (llista, e) => {
    const seus = idsDe(e).filter((id) => llista.includes(id));
    seus.forEach((id) => vistos.add(id));
    return seus.length > 0;
  };
  const retirat = (e) => es(retirats, e);

  /** Els bons d'una llista; els altres, a «apartats» amb el motiu. */
  function tria(llista, regla, apartats) {
    const bons = new Map();
    const seves = new Set();
    for (const cru of llista) {
      try {
        if (cru && retirat(cru)) continue; // S11: no cal dir-ho cada nit
        const e = regla ? regla(valida(cru)) : valida(cru);
        const adreca = adrecaActe(e);
        if (adreca === '/acte//') throw new Error('l\'id no fa cap adreça');
        if (bons.has(e.id)) throw new Error('id repetit');
        if (adreca && (adreces.has(adreca) || seves.has(adreca))) throw new Error('un altre acte ja té la mateixa adreça');
        if (adreca) seves.add(adreca);
        if (es(senseImatge, e)) delete e.imatge_font;
        bons.set(e.id, e);
      } catch (error) {
        apartats.push({ id: String((cru && cru.id) || 'sense id'), motiu: error.message });
      }
    }
    return [...bons.values()];
  }

  /**
   * @param font     { nom, neteja }, de fonts-dades/index.js
   * @param nous     el que la font ha retornat avui, sense mirar; si ha fallat, res, i «error» diu per què
   * @param desats   el que hi havia desat de l'última lectura bona
   * @param retinguda_des_de  el dia que es va començar a retenir, si ja ho estava
   * @returns { elements, nova, retinguda, retinguda_des_de, apartats, nota }
   *   nova: els elements són la lectura d'avui, i s'han de desar
   *   retinguda: la font ha contestat, però no ens en fiem: algú ho ha de mirar
   *   nota: què cal saber de la font aquesta nit, o ''
   */
  function passa({ font, nous = [], error = '', desats = [], retinguda_des_de = '' }) {
    if (nous.length > MAXIM) [nous, error] = [[], `n'arriben ${nous.length}, i el màxim és ${MAXIM}`];
    const [dAvui, dAbans] = [[], []]; // apartats
    const bons = tria(nous, font.neteja, dAvui);
    const vells = tria(desats, font.neteja, dAbans);
    const coneguts = vigents(vells, capes, avui).length;
    const recompte = `n'han arribat ${bons.length} de bons, i en teníem ${coneguts} de vigents`;
    let nota = error || (nous.length ? '' : 'cap element: la lectura és buida');
    let retinguda = !nota && (!bons.length || (coneguts >= MINIM && bons.length < coneguts / 2));
    const desDe = retinguda_des_de || avui;
    if (retinguda && bons.length && avui >= suma(desDe, NITS)) {
      retinguda = false;
      nota = `s'accepta la llista nova després de ${NITS} nits: ${recompte}`;
    } else if (retinguda) nota = `retinguda des del ${desDe}: ${recompte}`;

    const nova = Boolean(nous.length) && !retinguda;
    const elements = nova ? bons : vells;
    for (const e of elements) adreces.add(adrecaActe(e));
    const apartats = [...dAvui, ...(nova ? [] : dAbans)];
    files.push({ nom: font.nom, publicats: elements.length, apartats, nota: nova ? nota : `${nota}. ${elements.length ? 'Es publica el que ja teníem.' : 'No teníem res desat.'}` });
    // Una nit que la font no contesta no torna a posar el compte a zero.
    return { elements, nova, retinguda, retinguda_des_de: nova ? '' : retinguda ? desDe : retinguda_des_de, apartats: apartats.length, nota };
  }

  /** El que ja era publicat i es torna a fer servir (els actes passats). No reserva cap adreça. */
  const bons = (llista) => llista.filter((e) => { try { return !retirat(e) && Boolean(valida(e)); } catch (_) { return false; } });

  /** En Markdown, per a la pàgina de la nit a GitHub. */
  function informe() {
    const apartats = files.flatMap((f) => f.apartats);
    const perduts = triats.filter((id) => !vistos.has(id));
    return [`## La porta · ${avui}`, '', '| Font | Publicats | Apartats | |', '| --- | ---: | ---: | --- |',
      ...files.map((f) => `| ${f.nom} | ${f.publicats} | ${f.apartats.length} | ${f.nota ? `⚠ ${pla(f.nota)}` : ''} |`), '',
      ...(apartats.length ? ['Apartats: no surten al web fins que es corregeixin a la font.', '', ...apartats.map((a) => `- \`${pla(a.id, 220)}\`: ${pla(a.motiu)}`)] : ['Cap element apartat.']), '',
      ...(perduts.length ? ['⚠ Ids de `lloc/retirats.json` que no s\'han trobat mai: són mal escrits, o el contingut ja no hi era.', '', ...perduts.map((id) => `- \`${pla(id, 220)}\``), ''] : [])].join('\n');
  }

  /** Els ids de lloc/retirats.json que s'han trobat, avui o una altra nit. */
  const retiratsTrobats = () => triats.filter((id) => vistos.has(id));

  return { passa, bons, informe, retiratsTrobats };
}

module.exports = { obrePorta };
