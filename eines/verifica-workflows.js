// ---------------------------------------------------------------------------
// VERIFICA-WORKFLOWS — comprova S3 i S4 sobre .github/workflows/*.yml
//
//   node eines/verifica-workflows.js
//
// Per als drets, els secrets, les actions i els disparadors és una llista tancada:
// el que no s'escriu exactament d'una de les maneres previstes és un error,
// comentaris inclosos. Si un dia cal una línia nova, s'afegeix aquí, i aquell canvi
// es veu. El que no mira són les ordres («run:»): això s'ha de llegir a la pull request.
//
// S4: cada «uses:» porta l'empremta SHA de 40 caràcters (una etiqueta com @v4
//     es pot moure; una empremta no).
// S3: «permissions: {}» a dalt de tot, i cada job demana els seus drets.
// S1: cap secret que no sigui YOUTUBE_API_KEY.
// I a més: cap disparador que doni drets a codi de fora, i checkout sense
// guardar credencials.
// ---------------------------------------------------------------------------

'use strict';

const fs = require('fs');
const path = require('path');

const DRETS = ['permissions: {}', '    permissions: {}', '    permissions:\n      contents: read', '    permissions:\n      pages: write\n      id-token: write'];
const DISPARADORS = ['schedule', 'workflow_dispatch', 'push', 'pull_request'];
const SECRET = '${{ secrets.YOUTUBE_API_KEY }}';
const USES = /^\s*(- )?uses: [\w.-]+(\/[\w.-]+)+@[0-9a-f]{40}( # v[\d.]+)?$/;

function verifica(text, nom) {
  const errors = [];
  const linies = text.split('\n');
  const quants = (peca) => text.split(peca).length - 1;
  if (!linies.includes('permissions: {}')) errors.push(`${nom}: falta «permissions: {}» a dalt de tot (S3)`);
  const [, quan = ''] = /^on:\n((?:(?: .*)?\n)+)/m.exec(text) || [];
  const disparadors = [...quan.matchAll(/^ {1,2}([^\s#].*)$/gm)].map(([, l]) => l.replace(/:\s*$/, ''));
  if (!disparadors.length || !disparadors.every((d) => DISPARADORS.includes(d))) errors.push(`${nom}: disparador no previst a «on:»`);
  if (/^\s*["']?(container|services)\b/m.test(text)) errors.push(`${nom}: cap contenidor de fora`);
  linies.forEach((l, i) => {
    const falla = (que) => errors.push(`${nom}:${i + 1}: ${que}: «${l.trim()}»`);
    // El bloc sencer de drets: la línia i les que hi pengen, fins a la primera que ja no;
    // una línia buida o un comentari no l'acaben.
    const despres = linies.slice(i + 1).filter((m) => !/^\s*(#.*)?$/.test(m));
    const fi = despres.findIndex((m) => !/^ {5}/.test(m));
    const bloc = [l, ...(fi < 0 ? despres : despres.slice(0, fi))].join('\n');
    if (/permissions/i.test(l) && !DRETS.includes(bloc)) falla('drets no previstos (S3)');
    if (/secrets/i.test(l.replace(SECRET, ''))) falla('secret no previst (S1)');
    if (/uses/i.test(l) && !USES.test(l)) falla('no està fixat per SHA (S4)');
  });
  if (quants('actions/checkout@') !== quants('\n          persist-credentials: false\n')) errors.push(`${nom}: checkout sense «persist-credentials: false»`);
  if (/\\[ux]/i.test(text)) errors.push(`${nom}: una lletra escrita amb codi (\\u, \\x) pot amagar una d'aquestes paraules`);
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
