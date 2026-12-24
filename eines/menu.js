// ---------------------------------------------------------------------------
// MENÚ — els tres llocs on surt, fets de web/pagines.json («menu» i «peu»)
//
//   menuDalt    a la capçalera: botons i desplegables (<details>, sense scripts;
//               web/menu.js només els tanca)
//   menuSeccio  sota la capçalera, dins els projectes i l'associació: les
//               pàgines germanes, per saber on som
//   menuPeu     tot el web, al peu, i les pàgines de «peu», que no són a dalt
// ---------------------------------------------------------------------------

'use strict';

const { escapa } = require('./text');

const bilingue = (x) => `<span class="menu-ca">${escapa(x.ca)}</span><span class="menu-fr" lang="fr">${escapa(x.fr)}</span>`;

/** Un nom de botó: el llarg a l'ordinador i, si n'hi ha, el curt al telèfon. */
const nomMenu = (x) => (x.curt ? `<span class="llarg">${bilingue(x)}</span><span class="curt">${bilingue(x.curt)}</span>` : bilingue(x));

/** Una adreça de dins el portal (un poble, un acte) és «Portal» al menú; un article és «Blog». */
const esAqui = (pagina, ruta) => (pagina === '/' ? /^\/($|poble\/|acte\/|pobles\/|activitats\/|cursos-de-catala\/|fr\/)/.test(ruta) : ruta.startsWith(pagina));
const actual = (pagina, ruta) => (pagina === ruta ? ' aria-current="page"' : esAqui(pagina, ruta) ? ' aria-current="true"' : '');

/** El menú de dalt, en l'ordre de «menu» a web/pagines.json. */
function menuDalt(entrades, ruta) {
  return entrades.map((m) => {
    if (!m.pagines) return `<li><a href="${m.pagina}"${actual(m.pagina, ruta)}>${nomMenu(m)}</a></li>`;
    const obert = m.pagines.some((p) => esAqui(p.pagina, ruta)) ? ' aria-current="true"' : '';
    return `<li><details name="menu"><summary${obert}>${nomMenu(m)}</summary>
          <ul class="submenu">${m.pagines.map((p) => `<li><a href="${p.pagina}"${actual(p.pagina, ruta)}>${p.logo ? `<img src="${escapa(p.logo)}" alt="">` : ''}${bilingue(p)}</a></li>`).join('')}</ul></details></li>`;
  }).join('\n        ');
}

/** Dins un grup (projectes, associació), les pàgines germanes sota la capçalera. */
function menuSeccio(entrades, ruta) {
  const grup = entrades.find((m) => m.pagines && m.pagines.some((p) => esAqui(p.pagina, ruta)));
  return grup ? `  <nav class="seccio" aria-label="${escapa(grup.ca)}"><ul class="contingut-ample">${grup.pagines.map((p) => `<li><a href="${p.pagina}"${actual(p.pagina, ruta)}>${escapa(p.ca)}</a></li>`).join('')}</ul></nav>` : '';
}

/** Tot el web al peu, amb els mateixos grups. */
function menuPeu(entrades, peu = []) {
  const llista = (pagines) => `<ul>${pagines.map((p) => `<li><a href="${p.pagina}"${p.ca ? '' : ' lang="fr"'}>${escapa(p.ca || p.fr)}</a></li>`).join('')}</ul>`;
  const soltes = entrades.filter((m) => !m.pagines);
  return [{ ca: 'Catalunya del Nord viva', fr: 'Catalogne Nord vivante', pagines: [...soltes, ...peu] }, ...entrades.filter((m) => m.pagines)]
    .map((g) => `<div><p class="peu-grup">${bilingue(g)}</p>${llista(g.pagines)}</div>`).join('\n      ');
}

module.exports = { menuDalt, menuSeccio, menuPeu };
