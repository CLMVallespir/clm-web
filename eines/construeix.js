// ---------------------------------------------------------------------------
// CONSTRUEIX — fa el web estàtic a partir de web/ i content/
//
//   node eines/construeix.js              -> escriu el web a _site/
//   node eines/construeix.js --estricte   -> i falla si ha apartat cap article
//
// Què fa, per ordre:
//   1. llegeix els articles de content/blog/*.md i en comprova els camps;
//      un article amb data futura espera i surt sol la nit del seu dia
//   2. pinta cada pàgina de web/pagines/ dins de web/plantilla.html
//   3. pinta el blog (llista + un fitxer per article)
//   4. escriu les redireccions de les adreces antigues de Framer
//   5. pinta les pàgines vives: un acte, un poble, la setmana (pagines-vives.js)
//      i, si el web és obert als cercadors, el sitemap i robots.txt
//   6. copia estil, scripts, tipus de lletra i imatges
// Un article amb un error s'aparta, es diu quin fitxer i quin camp, i la resta es
// publica (D-50). Un error a web/ o a content/*.json sí que atura la construcció.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');
const { escapa, urlSegura, imatgeSegura } = require('./text');
const { llegeixCapcalera } = require('./frontmatter');
const { markdownAHtml } = require('./markdown');
const { dataLlegible } = require('./dates');
const calendari = require('../web/calendari.js');
const { dadesPortal } = require('./portal');
const { WEB, CERCADORS, aAdreca } = require('./adreca');
const { fesSetmana, llegeixEdicio } = require('./setmana');
const vives = require('./pagines-vives');
const portada = require('./portada');
const { llistes } = require('./llistes');
const { identitat } = require('./identitat');
const { informa } = require('./informa');
const { menuDalt, menuSeccio, menuPeu } = require('./menu');

const ARREL = path.join(__dirname, '..');

// --- 1. Articles ------------------------------------------------------------

function llegeixArticles(carpeta) {
  const apartats = [];
  const articles = [];
  for (const nom of fs.readdirSync(carpeta).filter((f) => f.endsWith('.md')).sort()) {
    // L'adreça de l'article surt del nom del fitxer, sense accents ni espais.
    const slug = aAdreca(nom.slice(0, -3));
    try {
      if (!slug) throw new Error(`${nom}: el nom del fitxer no fa una adreça vàlida`);
      if (articles.some((a) => a.slug === slug)) throw new Error(`${nom}: ja hi ha un article amb l'adreça /blog/${slug}/`);
      const { camps, cos } = llegeixCapcalera(fs.readFileSync(path.join(carpeta, nom), 'utf8'), nom);
      if (!camps.titol) throw new Error(`${nom}: falta el títol`);
      if (!camps.autor) throw new Error(`${nom}: falta l'autor`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(camps.data || '') || isNaN(Date.parse(camps.data))) throw new Error(`${nom}: la data ha de ser AAAA-MM-DD`);
      if (camps.imatge && !imatgeSegura(camps.imatge)) throw new Error(`${nom}: la imatge ha de ser un fitxer del web (/img/…)`);
      if (camps.original && !urlSegura(camps.original).startsWith('https://')) throw new Error(`${nom}: l'enllaç original ha de començar per https://`);
      const llengua = camps.llengua === 'fr' ? 'fr' : 'ca';
      articles.push({
        slug,
        titol: camps.titol,
        resum: camps.resum || '',
        autor: camps.autor,
        data: camps.data,
        imatge: camps.imatge || '',
        llengua,
        original: camps.original || '',
        html: markdownAHtml(cos),
      });
    } catch (e) {
      apartats.push(e.message);
    }
  }
  // Més recent primer; el mateix dia, el català abans que el francès.
  articles.sort((a, b) => (a.data !== b.data ? (a.data < b.data ? 1 : -1) : (a.llengua === 'ca' ? -1 : 0) - (b.llengua === 'ca' ? -1 : 0)));
  return { articles, apartats };
}

// --- Peces de pàgina ----------------------------------------------------------

function omple(plantilla, valors) {
  return plantilla.replace(/\{\{([a-z-]+)\}\}/g, (tot, clau) => {
    if (!(clau in valors)) throw new Error(`Falta el valor «${clau}» per a la plantilla`);
    return valors[clau];
  });
}

function targeta(a) {
  const img = a.imatge
    ? `<img src="${escapa(a.imatge)}" alt="" loading="lazy">`
    : '<span class="targeta-sense-imatge" aria-hidden="true"></span>';
  return `<li class="targeta-article"${a.llengua === 'fr' ? ' lang="fr"' : ''}>
  <a href="/blog/${a.slug}/">
    <span class="targeta-imatge">${img}</span>
    <span class="targeta-text">
      <time datetime="${a.data}">${escapa(dataLlegible(a.data, a.llengua))}</time>
      <span class="targeta-titol">${escapa(a.titol)}</span>
      ${a.resum ? `<span class="targeta-resum">${escapa(a.resum)}</span>` : ''}
    </span>
  </a>
</li>`;
}

function llistaArticles(articles) {
  return `<ul class="llista-articles">\n${articles.map(targeta).join('\n')}\n</ul>`;
}

function paginaArticle(a) {
  const fr = a.llengua === 'fr';
  return `<article class="article"${fr ? ' lang="fr"' : ''}>
  <header class="article-capcalera contingut-estret">
    <p class="article-tornar"><a href="/blog/">← ${fr ? 'Tous les articles' : 'Tots els articles'}</a></p>
    <h1>${escapa(a.titol)}</h1>
    ${a.resum ? `<p class="article-resum">${escapa(a.resum)}</p>` : ''}
    <p class="article-signatura">${escapa(a.autor)} · <time datetime="${a.data}">${escapa(dataLlegible(a.data, a.llengua))}</time></p>
  </header>
  ${a.imatge ? `<figure class="article-imatge"><img src="${escapa(a.imatge)}" alt=""></figure>` : ''}
  <div class="article-cos contingut-estret">
${a.html}
  </div>
  ${a.original ? `<p class="contingut-estret article-original"><a class="boto" href="${escapa(urlSegura(a.original))}" rel="noopener noreferrer" target="_blank">${fr ? 'Lire la publication originale' : 'Llegeix la publicació original'} ↗</a></p>` : ''}
</article>`;
}

// --- Escriptura -------------------------------------------------------------

function escriu(sortida, ruta, html) {
  const fitxer = ruta.endsWith('.html') ? path.join(sortida, ruta) : path.join(sortida, ruta, 'index.html');
  fs.mkdirSync(path.dirname(fitxer), { recursive: true });
  fs.writeFileSync(fitxer, html);
}

function construeix({ arrel = ARREL, sortida = path.join(ARREL, '_site'), avui = calendari.avui(), cercadors = CERCADORS } = {}) {
  const web = path.join(arrel, 'web');
  const plantilla = fs.readFileSync(path.join(web, 'plantilla.html'), 'utf8');
  const { pagines, menu: entrades, peu: nomesPeu = [] } = JSON.parse(fs.readFileSync(path.join(web, 'pagines.json'), 'utf8'));
  for (const { pagina } of [...entrades.flatMap((m) => m.pagines || [m]), ...nomesPeu]) {
    if (!pagines.some((p) => p.ruta === pagina)) throw new Error(`web/pagines.json: el menú porta a ${pagina}, que no és cap pàgina`);
  }
  // Es comproven tots; només es pinten els que ja han arribat a la seva data.
  const { articles: tots, apartats } = llegeixArticles(path.join(arrel, 'content', 'blog'));
  const articles = tots.filter((a) => a.data <= avui);
  const redireccions = JSON.parse(fs.readFileSync(path.join(arrel, 'content', 'redireccions.json'), 'utf8'));

  if (path.basename(sortida) !== '_site') throw new Error('La carpeta de sortida ha de dir-se _site');
  fs.rmSync(sortida, { recursive: true, force: true });
  fs.mkdirSync(sortida, { recursive: true });

  const peu = menuPeu(entrades, nomesPeu);
  // «imatge» és la que ensenyen WhatsApp i Facebook quan algú envia l'adreça.
  // «amagada» demana als cercadors que no la guardin.
  const pinta = (ruta, titol, descripcio, cos, { imatge, llengua = 'ca', versions = {}, amagada = false } = {}) => omple(plantilla, {
    titol: escapa(titol),
    imatge: escapa(WEB + (imatge || '/img/portada.jpg')),
    descripcio: escapa(descripcio),
    web: WEB,
    llengua,
    versions: Object.entries(versions).map(([l, r]) => `  <link rel="alternate" hreflang="${escapa(l)}" href="${escapa(WEB + r)}">\n`).join(''),
    cercadors: cercadors && !amagada ? '' : '  <meta name="robots" content="noindex">\n',
    ruta: escapa(ruta),
    menu: menuDalt(entrades, ruta),
    'menu-seccio': menuSeccio(entrades, ruta),
    'menu-peu': peu,
    cos,
  });

  // 2. Pàgines de l'aparador i del portal
  const portal = dadesPortal(arrel, avui);
  const { pobles, elements } = portal.json;
  const { passats, mogudes } = vives.posaAdreces(portal.json, portal.passats);
  const setmana = fesSetmana({ elements, pobles, edicio: llegeixEdicio(arrel), avui });
  const paginaSetmana = vives.paginaSetmana(setmana, pobles);
  const dades = { elements, pobles, capes: portal.json.capes, articles, avui };
  const blocs = {
    prestatges: portada.prestatges(dades),
    fonts: portada.fonts(dades),
    'darrers-videos': portada.darrersVideos(dades),
    'properes-activitats': portada.properesActivitats(dades),
    ...llistes(dades),
  };
  for (const p of pagines) {
    const fragment = fs.readFileSync(path.join(web, 'pagines', p.fitxer), 'utf8');
    const cos = omple(fragment, {
      'darrers-articles': llistaArticles(articles.slice(0, 3)),
      'tots-els-articles': llistaArticles(articles),
      mapa: portal.svg,
      setmana: paginaSetmana.cos,
      ...blocs,
    });
    escriu(sortida, p.ruta === '/404.html' ? '404.html' : p.ruta, pinta(p.ruta, p.titol, p.descripcio, p.ruta === '/' ? cos + identitat() : cos, {
      imatge: p.ruta === paginaSetmana.ruta ? paginaSetmana.imatge : '', llengua: p.llengua, versions: p.versions,
    }));
  }

  // 3. Un fitxer per article
  for (const a of articles) {
    const ruta = `/blog/${a.slug}/`;
    escriu(sortida, ruta, pinta(ruta, `${a.titol} · CLM`, a.resum || a.titol, paginaArticle(a), { imatge: a.imatge, llengua: a.llengua }));
  }

  // 4. Redireccions de les adreces antigues: Framer, pobles i actes que han canviat d'id (D-51)
  for (const [vella, nova] of [...Object.entries(redireccions), ...mogudes]) {
    if (!urlSegura(nova).startsWith('/')) throw new Error(`Redirecció cap a fora refusada: ${nova}`);
    if (decodeURIComponent(vella).replace(/\/?$/, '/') === nova) throw new Error(`Redirecció cap a ella mateixa: ${vella}`);
    const desti = escapa(nova);
    escriu(sortida, decodeURIComponent(vella), `<!doctype html><html lang="ca"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${desti}"><link rel="canonical" href="${desti}"><title>Redirecció</title></head><body><p><a href="${desti}">${desti}</a></p></body></html>\n`);
  }

  // 5. Pàgines vives: una per acte i una per poble
  const ambActes = new Set(elements.filter((e) => e.capa === 'agenda' && pobles[e.poble]).map((e) => e.poble));
  const fetes = [
    ...elements.filter((e) => e.pagina).map((e) => vives.paginaActe(e, pobles)),
    ...passats.map((e) => ({ ...vives.paginaActe(e, pobles, true), passat: true })),
    ...Object.keys(pobles).map((insee) => vives.paginaPoble(insee, portal.json, avui, ambActes)),
  ];
  for (const v of fetes) {
    escriu(sortida, v.ruta, pinta(v.ruta, `${v.titol} · CLM`, v.descripcio, v.cos, v));
    if (v.ics) fs.writeFileSync(path.join(sortida, v.ruta, 'acte.ics'), v.ics);
  }
  const rutes = [...pagines.map((p) => p.ruta).filter((r) => r !== '/404.html'), ...articles.map((a) => `/blog/${a.slug}/`), ...fetes.filter((v) => !v.passat && !v.amagada).map((v) => v.ruta)];
  if (cercadors) fs.writeFileSync(path.join(sortida, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${WEB}/sitemap.xml\n`);
  if (cercadors) fs.writeFileSync(path.join(sortida, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rutes.map((r) => `<url><loc>${escapa(WEB + r)}</loc></url>`).join('\n')}\n</urlset>\n`);

  // 6. Fitxers estàtics
  for (const f of ['estil.css', 'tema.js', 'boto-tema.js', 'menu.js', 'calendari.js', 'portal-regles.js', 'previa.js', 'portal.js', 'comparteix.js']) fs.copyFileSync(path.join(web, f), path.join(sortida, f));
  for (const d of ['fonts', 'img']) fs.cpSync(path.join(web, d), path.join(sortida, d), { recursive: true });

  // 7. Dades del portal i miniatures (fetes cada nit per eines/actualitza.js)
  fs.mkdirSync(path.join(sortida, 'portal'), { recursive: true });
  fs.writeFileSync(path.join(sortida, 'portal', 'dades.json'), JSON.stringify(portal.json, (camp, v) => (camp === 'abans' ? undefined : v))); // el navegador no en fa res
  const usades = new Set(portal.json.elements.map((e) => e.imatge).filter(Boolean));
  if (usades.size) fs.mkdirSync(path.join(sortida, 'imatges'), { recursive: true });
  for (const im of usades) fs.copyFileSync(path.join(arrel, im), path.join(sortida, im));

  return { vives: fetes.length, pagines: pagines.length, articles: articles.length, redireccions: Object.keys(redireccions).length, elements: portal.json.elements.length, apartats };
}

if (require.main === module) {
  try {
    const r = construeix();
    console.log(`Fet: ${r.pagines} pàgines, ${r.vives} pàgines vives, ${r.articles} articles, ${r.redireccions} redireccions, ${r.elements} elements al portal -> _site/`);
    informa('articles', 'Articles apartats: no surten al web fins que es corregeixin', r.apartats);
    if (r.apartats.length && process.argv.includes('--estricte')) process.exit(1);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

module.exports = { construeix, llegeixArticles, dataLlegible };
