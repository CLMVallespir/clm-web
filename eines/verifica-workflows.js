// ---------------------------------------------------------------------------
// VERIFICA-WORKFLOWS — comprova S3 i S4 sobre .github/workflows/*.yml
//
//   node eines/verifica-workflows.js
//
// S4: cada «uses:» porta l'empremta SHA de 40 caràcters (una etiqueta com @v4
//     es pot moure; una empremta no).
// S3: «permissions: {}» a dalt de tot, i cada job demana els seus drets.
// I a més: cap disparador pull_request_target, cap secret que no sigui
// YOUTUBE_API_KEY, checkout sense guardar credencials.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');

const SECRETS_PERMESOS = new Set(['YOUTUBE_API_KEY']);
const DRETS_PERMESOS = new Set(['contents: read', 'pages: write', 'id-token: write']);

function verifica(text, nom) {
  const errors = [];
  const linies = text.split('\n');
  if (!/^permissions:\s*\{\}\s*$/m.test(text)) errors.push(`${nom}: falta «permissions: {}» a dalt de tot (S3)`);
  if (/pull_request_target/.test(text)) errors.push(`${nom}: pull_request_target no està permès`);
  linies.forEach((l, i) => {
    const uses = l.match(/^\s*-?\s*uses:\s*([^\s#]+)/);
    if (uses && !/^[\w.\-]+\/[\w.\-]+(\/[\w.\-\/]+)?@[0-9a-f]{40}$/.test(uses[1])) errors.push(`${nom}:${i + 1}: «${uses[1]}» no està fixat per SHA (S4)`);
    for (const [, s] of l.matchAll(/secrets\.([A-Za-z0-9_]+)/g)) if (!SECRETS_PERMESOS.has(s)) errors.push(`${nom}:${i + 1}: secret no previst ${s} (S1)`);
    const dret = l.match(/^\s{6}([a-z\-]+:\s*(?:read|write))\s*$/);
    if (dret && !DRETS_PERMESOS.has(dret[1].replace(/\s+/g, ' '))) errors.push(`${nom}:${i + 1}: dret no previst «${dret[1]}» (S3)`);
    const global = l.match(/^\s*permissions:\s*(write-all|read-all)/);
    if (global) errors.push(`${nom}:${i + 1}: drets globals «${global[1]}» no permesos (S3)`);
  });
  if (/actions\/checkout@/.test(text) && !/persist-credentials:\s*false/.test(text)) errors.push(`${nom}: checkout sense «persist-credentials: false»`);
  return errors;
}

function verificaCarpeta(carpeta) {
  if (!fs.existsSync(carpeta)) return [];
  return fs.readdirSync(carpeta).filter((f) => /\.ya?ml$/.test(f))
    .flatMap((f) => verifica(fs.readFileSync(path.join(carpeta, f), 'utf8'), f));
}

if (require.main === module) {
  const errors = verificaCarpeta(path.join(__dirname, '..', '.github', 'workflows'));
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('Workflows correctes (S3, S4).');
}

module.exports = { verifica, verificaCarpeta };
