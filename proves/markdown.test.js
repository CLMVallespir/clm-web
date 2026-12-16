'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { markdownAHtml } = require('../eines/markdown');

test('S6: l\'HTML escrit dins un article surt com a text', () => {
  const html = markdownAHtml('Hola <script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\n<iframe src="https://dolent.example"></iframe>');
  assert.ok(!/<script|<img|<iframe/i.test(html), html);
  assert.ok(html.includes('&lt;script&gt;'));
});

test('S7: enllaços perillosos perden l\'enllaç però conserven el text', () => {
  const html = markdownAHtml('[a](javascript:alert(1)) [b](data:text/html,x) [c](http://clm.cat) [d](https://clm.cat) [e](/blog/)');
  assert.ok(!/javascript:|data:|http:\/\//.test(html), html);
  assert.ok(html.includes('<a href="https://clm.cat/" rel="noopener noreferrer" target="_blank">d</a>'));
  assert.ok(html.includes('<a href="/blog/">e</a>'));
  assert.ok(/>a<|\ba\b/.test(html));
});

test('S7: un enllaç automàtic http: no es converteix en enllaç', () => {
  assert.ok(!markdownAHtml('Mira http://dolent.example ara').includes('<a'));
});

test('S5: imatges de fora no es carreguen', () => {
  const html = markdownAHtml('![foto](https://framerusercontent.com/a.jpg) ![bona](/img/blog/a.jpg)');
  assert.ok(!html.includes('framerusercontent'), html);
  assert.ok(html.includes('<img src="/img/blog/a.jpg" alt="bona" loading="lazy">'));
});

test('el format habitual es manté (títols, cursiva, cites, llistes)', () => {
  const html = markdownAHtml('### Títol\n\n**fort** i *cursiva*\n\n> cita\n\n- un\n- dos');
  for (const peça of ['<h3>Títol</h3>', '<strong>fort</strong>', '<em>cursiva</em>', '<blockquote>', '<li>un</li>']) assert.ok(html.includes(peça), peça);
});
