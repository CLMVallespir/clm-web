'use strict';
// Un projecte per a les proves, en una carpeta temporal: el web/ de debò amb els
// articles de mostra. Els de debò no hi són, perquè un article nou no pugui fer
// fallar una prova del codi (D-49); els revisa eines/revisa-web.js.
const fs = require('fs');
const os = require('os');
const path = require('path');

const ARREL = path.join(__dirname, '..', '..');

function copiaProjecte() {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'clm-'));
  fs.cpSync(path.join(ARREL, 'web'), path.join(t, 'web'), { recursive: true });
  fs.cpSync(path.join(__dirname, 'content'), path.join(t, 'content'), { recursive: true });
  return t;
}

module.exports = { copiaProjecte };
