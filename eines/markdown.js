// ---------------------------------------------------------------------------
// MARKDOWN — converteix el text d'un article en HTML, sense deixar passar res
//
// L'única dependència del projecte és «marked» (versió fixada a package.json).
// Li canviem tres peces perquè compleixi docs/SEGURETAT.md:
//   - HTML escrit dins l'article  -> es mostra com a text (S6)
//   - enllaços                    -> només https: o rutes del web (S7);
//                                    si no, queda el text sense enllaç
//   - imatges                     -> només fitxers del web (/img/…) (S5)
// Els enllaços cap a fora s'obren en una pestanya nova, sense «referer».
// ---------------------------------------------------------------------------

'use strict';

const { Marked } = require('marked');
const { escapa, urlSegura, imatgeSegura } = require('./text');

const marked = new Marked({
  gfm: true,
  renderer: {
    html(token) {
      return escapa(token.text);
    },
    link(token) {
      const text = this.parser.parseInline(token.tokens);
      const href = urlSegura(token.href);
      if (!href) return text;
      const fora = href.startsWith('https://');
      return `<a href="${escapa(href)}"${fora ? ' rel="noopener noreferrer" target="_blank"' : ''}>${text}</a>`;
    },
    image(token) {
      const src = imatgeSegura(token.href);
      if (!src) return escapa(token.text || '');
      return `<img src="${escapa(src)}" alt="${escapa(token.text || '')}" loading="lazy">`;
    },
  },
});

function markdownAHtml(text) {
  return marked.parse(String(text || ''));
}

module.exports = { markdownAHtml };
