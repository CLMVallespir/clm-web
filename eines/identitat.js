// ---------------------------------------------------------------------------
// IDENTITAT — qui fa el web, dit als cercadors (schema.org), només a la portada
//
// El nom de l'associació és llarg i se'l disputen altres «CLM»: les sigles, el
// registre i la marca TVallespir junts diuen que som els mateixos. Són les dades
// del peu de web/plantilla.html: si allà canvien, també aquí.
// ---------------------------------------------------------------------------

'use strict';

const { WEB } = require('./adreca');

const ASSOCIACIO = {
  '@type': 'Organization',
  '@id': `${WEB}/#associacio`,
  name: 'Cultures, Llengües i Memòries del Vallespir',
  alternateName: ['CLM', 'Cultures, Langues et Mémoires du Vallespir'],
  url: `${WEB}/`,
  email: 'contacte@clm.cat',
  address: { '@type': 'PostalAddress', streetAddress: "Place d'Armes, 1", postalCode: '66230', addressLocality: 'Prats-de-Mollo-la-Preste', addressCountry: 'FR' },
  areaServed: ['Vallespir', 'Catalunya del Nord', 'Catalogne Nord', 'Pyrénées-Orientales'],
  identifier: [
    { '@type': 'PropertyValue', propertyID: 'RNA', value: 'W661007263' },
    { '@type': 'PropertyValue', propertyID: 'SIREN', value: '101221711' },
  ],
  brand: {
    '@type': 'Brand', name: 'TVallespir', url: `${WEB}/tele/`, logo: `${WEB}/img/tvallespir.jpg`,
    sameAs: ['https://www.facebook.com/televallespir', 'https://www.instagram.com/televallespir/', 'https://www.youtube.com/channel/UCkAyRT870EK8bp9t7s8oHkA', 'https://www.tiktok.com/@tvallespir'],
  },
};

const LLOC_WEB = {
  '@type': 'WebSite', '@id': `${WEB}/#web`, name: 'CLM · Catalunya del Nord viva', url: `${WEB}/`,
  inLanguage: ['ca', 'fr'], publisher: { '@id': ASSOCIACIO['@id'] },
};

/** Són dades, no codi: la CSP no hi té res a dir. */
const identitat = () => `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [ASSOCIACIO, LLOC_WEB] }).replace(/</g, '\\u003c')}</script>`;

module.exports = { identitat };
