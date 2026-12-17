'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { verifica, verificaCarpeta } = require('../eines/verifica-workflows');

test('S3/S4: el workflow del projecte compleix', () => {
  assert.deepStrictEqual(verificaCarpeta(path.join(__dirname, '..', '.github', 'workflows')), []);
});

test('S3/S4: les trampes es detecten', () => {
  const dolent = `on: pull_request_target
permissions: write-all
jobs:
  a:
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
      - run: echo \${{ secrets.ALTRA_CLAU }}
`;
  const errors = verifica(dolent, 'dolent.yml').join('\n');
  for (const esperat of [/permissions: \{\}/, /pull_request_target/, /no està fixat per SHA/, /ALTRA_CLAU/, /contents: write/, /write-all/, /persist-credentials/]) {
    assert.match(errors, esperat);
  }
});
