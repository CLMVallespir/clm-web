'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { verifica, verificaCarpeta } = require('../eines/verifica-workflows');

test('S3/S4: el workflow del projecte compleix', () => {
  assert.deepStrictEqual(verificaCarpeta(path.join(__dirname, '..', '.github', 'workflows')), []);
});

// El workflow de debò, amb una sola línia canviada: cada canvi s'ha de veure.
const BO = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'actualitza.yml'), 'utf8');
const drets = '    permissions:\n      contents: read\n';
const TRAMPES = {
  'un dret d\'escriptura': [drets, '    permissions:\n      contents: write\n'],
  'un dret de més': [drets, `${drets}      issues: write\n`],
  'amb un comentari al darrere': [drets, '    permissions:\n      contents: write # cal\n'],
  'en una sola línia': [drets, '    permissions: { contents: write }\n'],
  'amb cometes': [drets, '    "permissions":\n      "contents": write\n'],
  'amb un altre sagnat': [drets, '    permissions:\n        contents: write\n'],
  'tots de cop': [drets, '    permissions: write-all\n'],
  'després d\'una línia buida': [drets, `${drets}\n      issues: write\n`],
  'després d\'un comentari': [drets, `${drets}# x\n      issues: write\n`],
  'sense el tancament de dalt': ['\npermissions: {}\n', '\n'],
  'amb una lletra amagada': [drets, '    "p\\u0065rmissions":\n      contents: write\n'],
  'un altre secret': ['secrets.YOUTUBE_API_KEY', 'secrets.ALTRA_CLAU'],
  'un secret entre claudàtors': ['secrets.YOUTUBE_API_KEY', "secrets['ALTRA_CLAU']"],
  'tots els secrets': ['secrets.YOUTUBE_API_KEY', 'toJSON(secrets)'],
  'una action per etiqueta': [/actions\/checkout@\w+/, 'actions/checkout@v7'],
  'una action amb cometes': [/uses: actions\/checkout@\w+/, '"uses": "actions/checkout@v7"'],
  'una action en una línia': [/- uses: actions\/checkout@\w+.*/, '- { uses: actions/checkout@v7 }'],
  'credencials guardades': ['persist-credentials: false', 'persist-credentials: true'],
  'un segon checkout sense dir-ho': ['      - name: Construeix el web\n', '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1\n      - name: Construeix el web\n'],
  'codi de fora amb drets': ['  workflow_dispatch:\n', '  workflow_dispatch:\n  pull_request_target:\n'],
  'un disparador que obre qualsevol': ['  workflow_dispatch:\n', '  workflow_dispatch:\n  issue_comment:\n'],
  'un contenidor de fora': ['    runs-on: ubuntu-latest\n', '    runs-on: ubuntu-latest\n    container: dolent/imatge:latest\n'],
  'els disparadors en una línia': [/\non:\n[^]*?\n\n/, '\non: [push, issue_comment]\n\n'],
  'codi de fora, en dos temps': ['  workflow_dispatch:\n', '  workflow_dispatch:\n  workflow_run:\n'],
};
for (const [nom, [de, a]] of Object.entries(TRAMPES)) {
  test(`S1/S3/S4: es veu un canvi ${nom}`, () => {
    const dolent = BO.replace(de, a);
    assert.notStrictEqual(dolent, BO);
    assert.notDeepStrictEqual(verifica(dolent, 'x.yml'), []);
  });
}

test('l\'avís d\'una font retinguda ve després de publicar, i no pot tocar res', () => {
  const avisa = BO.slice(BO.indexOf('\n  avisa:'));
  assert.match(avisa, /needs: \[construeix, publica\]/);
  assert.match(avisa, /permissions: \{\}/);
  assert.ok(!/run:[^$]*\$\{\{/.test(avisa)); // el nom de la font, per «env», mai dins de l'ordre
});
