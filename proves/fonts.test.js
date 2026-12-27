'use strict';
// Una prova per font, amb dades trampa: HTML i scripts als textos, enllaços
// javascript:/http:, imatges de fora, ids repetits, dates impossibles.
const test = require('node:test');
const assert = require('node:assert');
const quefas = require('../fonts-dades/quefas');
const guiacatnord = require('../fonts-dades/guiacatnord');
const radioarrels = require('../fonts-dades/radioarrels');
const youtube = require('../fonts-dades/youtube');
const { FONTS } = require('../fonts-dades');
const { obrePorta } = require('../eines/porta');

/** El que en surt al web: la lectura de la font, passada per la porta amb la seva fitxa. */
const passa = (nom, nous, avui = '2026-12-17') => obrePorta({ avui }).passa({ font: FONTS.find((f) => f.nom === nom), nous }).elements;

const senseScripts = (elements) => assert.ok(!/<|javascript:|http:\/\//.test(JSON.stringify(elements)), JSON.stringify(elements));

test('Què fas?: agenda, classes d\'Òmnium a «aprendre», trampes netejades', () => {
  const actes = [
    { id: 'a', titol: '<script>alert(1)</script>Concert', estat: 'publicat', data_inici: '2026-12-20', municipi: 'Ceret', font_url: 'javascript:alert(1)', origen: 'entitat', imatge_url: 'https://res.cloudinary.com/clm-agenda/image/upload/v1/a.webp' },
    { id: 'b', titol: 'Classes de català a Illa', estat: 'publicat', data_inici: '2026-09-21', data_fi: '2027-06-30', municipi: 'Illa', associacio: 'Òmnium Catalunya Nord', categoria: 'Taller' },
    { id: 'b', titol: 'Classes de català a Elna', estat: 'publicat', data_inici: '2026-09-21', data_fi: '2027-06-30', municipi: 'Elna' },
    { id: 'c', titol: 'Passat', estat: 'publicat', data_inici: '2026-01-01', municipi: 'Ceret' },
    { id: 'd', titol: 'Pendent', estat: 'pendent', data_inici: '2026-12-30', municipi: 'Ceret' },
    { id: '', titol: 'Sense id', estat: 'publicat', data_inici: '2026-12-30', municipi: 'Lloc inventat', comarca: 'Conflent' },
  ];
  const r = passa('quefas', quefas.interpreta(JSON.stringify(actes), '2026-12-17'));
  assert.strictEqual(r.length, 4);
  senseScripts(r);
  assert.strictEqual(r[0].titol, 'Concert');
  assert.strictEqual(r[0].poble, '66049');
  assert.strictEqual(r[0].poble_estat, 'font');
  assert.ok(r[0].imatge_font.includes('/upload/w_600,h_800,c_limit'));
  assert.deepStrictEqual(r.slice(1, 3).map((e) => e.capa), ['aprendre', 'aprendre']);
  assert.notStrictEqual(r[1].id, r[2].id);
  assert.strictEqual(r[3].comarca, 'Conflent');
  assert.throws(() => quefas.interpreta('{"no":"llista"}', '2026-12-17'), /no és una llista/);
});

test('Què fas?: un acte amb un camp impossible no calla els altres; cap cartell que no sigui nostre; cap persona a «organitza»', () => {
  const acte = (id, mes) => ({ id, titol: id, estat: 'publicat', data_inici: '2026-12-20', municipi: 'Ceret', ...mes });
  const estrany = { toString: 'x' };
  const r = passa('quefas', quefas.interpreta(JSON.stringify([acte('bo'), acte('imatge', { imatge_url: ['https://res.cloudinary.com/clm-agenda/image/upload/x'] }),
    acte('titol', { titol: estrany }), acte('poble', { municipi: estrany }), acte('hora', { hora: estrany })]), '2026-12-17'));
  assert.deepStrictEqual(r.map((e) => e.id.replace(/^quefas:|-66049$/g, '')), ['bo', 'imatge', 'poble', 'hora']);
  const [cartell, qui] = ['imatge_font', 'organitza'].map((camp) => (mes) => passa('quefas', quefas.interpreta(JSON.stringify([acte('a', mes)]), '2026-12-17'))[0][camp]);
  for (const u of ['https://res.cloudinary.com/altri/image/upload/x.png', 'https://res.cloudinary.com/clm-agenda/image/upload/../../../altri/x.png', 'https://res.cloudinary.com/clm-agenda/raw/upload/x']) assert.strictEqual(cartell({ imatge_url: u, origen: 'entitat' }), undefined, u);
  for (const a of ['Jean Dupont 06 12 34 56 78', 'Nom +33 6 12 34 56 78', 'nom.cognom@exemple.cat', 'Senyora Puig', 'Contacter M. Puig']) assert.strictEqual(qui({ associacio: a }), undefined, a);
  for (const a of ['Aire Nou de Bao', 'Memorial 1939-1945', 'Association Mosaïque 66']) assert.strictEqual(qui({ associacio: a }), a);
});

test('D-59: d\'un acte de l\'oficina de turisme, la foto només surt amb l\'autor, la font i la data', () => {
  const llegeix = (credits, mes = {}) => {
    const acte = { id: 'a', titol: 'Visita', estat: 'publicat', data_inici: '2026-12-20', municipi: 'Ceret', imatge_url: 'https://res.cloudinary.com/clm-agenda/image/upload/v1/castell_abc123.webp', ...mes };
    const [e] = passa('quefas', quefas.interpreta(JSON.stringify([acte]), '2026-12-17', JSON.stringify(credits)));
    return [Boolean(e.imatge_font), e.credit, e.credit_font, e.imatge_amagada];
  };
  const amb = (mes) => [{ cartell: 'castell_abc123', origen: 'datatourisme', credit: 'Vila <b>de Prova</b>', actualitzat: '2026-09-17', ...mes }];
  assert.deepStrictEqual(llegeix(amb()), [true, 'Vila de Prova', 'Pyrénées-Orientales Tourisme, DATAtourisme (Licence Ouverte 2.0), 17/09/2026', undefined]);
  assert.deepStrictEqual(llegeix(amb({ origen: 'entitat', credit: '' })), [true, undefined, undefined, undefined]);
  assert.deepStrictEqual(llegeix([], { origen: 'entitat' }), [true, undefined, undefined, undefined]);
  for (const credits of [[], [null], amb({ cartell: 'un-altre_abc123' }), amb({ credit: '' })]) assert.deepStrictEqual(llegeix(credits), [false, undefined, undefined, 'si']);
  assert.deepStrictEqual(llegeix([], { imatge_url: '' }), [false, undefined, undefined, undefined]);
  assert.throws(() => quefas.interpreta('[]', '2026-12-17', '{}'), /no és una llista/);
});

test('Llívia no és al mapa: l\'acte surt igualment, sense poble', () => {
  const [e] = passa('quefas', quefas.interpreta(JSON.stringify([{ id: 'a', titol: 'Fira', estat: 'publicat', data_inici: '2026-12-20', municipi: 'Llívia', comarca: 'Cerdanya' }]), '2026-12-17'));
  assert.deepStrictEqual([e.poble, e.comarca], [undefined, 'Cerdanya']);
});

test('GuiaCatNord: establiments, només imatges del seu web', () => {
  const marcador = (slug, n) => `<div style="display:none" class="wpv-addon-maps-marker" data-markertitle="Bar ${n} &lt;b&gt;" data-markerlat="42.49" data-markerlon="2.74"><div class="infowindow"><div class="imatge"><div class="default-image" style='background: url("${n === 0 ? 'https://dolent.example/a.jpg' : 'https://guiacatnord.cat/wp-content/uploads/2018/07/a.jpg'}")'></div></div><div class="marker-title"><a href="https://guiacatnord.cat/establiment/${slug}/">Bar</a></div><div class="marker-sector-nivell"><span class="sector mr-1">Bar</span><span class="nivell">Català nivell alt</span></div><div class="marker-adress address col"> Ceret</div></div></div>`;
  const html = Array.from({ length: 60 }, (_, i) => marcador(`bar-${i}`, i)).join('\n<a class="row elemento"></a>\n');
  const r = passa('guiacatnord', guiacatnord.interpreta(html));
  assert.strictEqual(r.length, 60);
  senseScripts(r);
  assert.strictEqual(r[0].imatge_font, undefined);
  assert.strictEqual(r[1].descripcio_ca, 'Català nivell alt');
  assert.strictEqual(r[1].poble, '66049');
  assert.throws(() => guiacatnord.interpreta(marcador('sol', 1)), /només 1/);
});

test('Ràdio Arrels: notícies amb poble proposat (a validar)', () => {
  const rss = `<rss><channel><item><title><![CDATA[Festa a Ceret <script>x</script>]]></title><link>https://www.radioarrels.cat/noticia/12/festa</link><pubDate>Wed, 16 Dec 2026 10:38:00 +0100</pubDate><description><![CDATA[<img src="https://www.radioarrels.cat/imgMini/300/200/9" />Text <a href="javascript:x">Continua llegint</a>]]></description></item><item><title>Fora</title><link>https://dolent.example/noticia/1/x</link></item></channel></rss>`;
  const r = passa('radioarrels-noticies', radioarrels.interpretaRss(rss));
  assert.strictEqual(r.length, 1);
  senseScripts(r);
  assert.deepStrictEqual([r[0].poble, r[0].poble_estat, r[0].data_inici], ['66049', 'proposat', '2026-12-16']);
  assert.strictEqual(r[0].imatge_font, 'https://www.radioarrels.cat/imgMini/300/200/9');
});

test('D-40: el reportatge de cada notícia, només si és un episodi de Spotify; una pàgina que falla no atura res', async () => {
  const id = 'a1B2c3D4e5F6g7H8i9J0kL';
  const marc = (src) => `<p>Text</p><iframe allow="autoplay" height="152" src="${src}" width="100%"></iframe>`;
  assert.strictEqual(radioarrels.audioDeLaNoticia(marc(`https://open.spotify.com/embed/episode/${id}?utm_source=generator&amp;si=1`)), `https://open.spotify.com/embed/episode/${id}`);
  for (const src of ['https://www.ivoox.com/player_ej_1.html', `https://open.spotify.com.dolent.example/embed/episode/${id}`, `https://open.spotify.com/embed/episode/${id}/../../x`]) {
    assert.strictEqual(radioarrels.audioDeLaNoticia(marc(src)), '');
  }
  const item = (n) => `<item><title>Notícia ${n}</title><link>https://www.radioarrels.cat/noticia/${n}/x</link><description>x</description></item>`;
  const original = global.fetch;
  global.fetch = async (url) => (url.endsWith('/rss') ? new Response(`<rss>${item(1)}${item(2)}</rss>`)
    : url.includes('/noticia/1/') ? new Response(marc(`https://open.spotify.com/embed/episode/${id}`)) : new Response('', { status: 500 }));
  try {
    const r = await radioarrels.llegeixNoticies();
    assert.deepStrictEqual(r.map((e) => e.audio), [`https://open.spotify.com/embed/episode/${id}`, undefined]);
  } finally { global.fetch = original; }
});

test('S11: els pòdcasts de «Memòria» no publiquen el nom de la persona', () => {
  const fila = (num, prog, titol, data) => `<a class="link-secundari" href="https://www.radioarrels.cat/podcast/${num}/x-y"><div><time class="col cell cell-1"><span>Dv</span> ${data} 12:00</time><div class="col cell cell-2">${prog}</div><div class="col cell cell-3">${titol}</div></div></a>`;
  const r = passa('radioarrels-podcasts', radioarrels.interpretaPodcasts(fila(1, 'Memòria', 'Memòria 239: Nom Cognom', '26/05/2028') + fila(2, 'Rutes amb història', 'RUTES AMB HISTÒRIA 23 - Calce', '10/12/2026'), '2026-12-17'));
  assert.strictEqual(r[0].titol, 'Memòria 239');
  assert.strictEqual(r[0].url, 'https://www.radioarrels.cat/podcast/1');
  assert.ok(!JSON.stringify(r[0]).includes('Cognom'));
  assert.strictEqual(r[0].data_inici, undefined); // 2028: un pòdcast publicat no pot tenir data futura
  assert.strictEqual(r[1].data_inici, '2026-12-10');
});

test('YouTube: vídeos privats fora, el peu d\'Elna no compta (D-08)', () => {
  const v = (id, title, description) => ({ snippet: { title, description, publishedAt: '2026-10-01T00:00:00Z', resourceId: { videoId: id }, thumbnails: { medium: { url: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` } } } });
  const tv = passa('tvallespir', youtube.interpretaTVallespir([v('a1', 'Oficis <b>de</b> Ceret', 'x'), v('a2', 'Private video', '')]));
  assert.strictEqual(tv.length, 1);
  senseScripts(tv);
  const ss = passa('singlantana', youtube.interpretaSinglantana([
    { llista: { id: 'PL1', snippet: { title: 'Grup A' } }, videos: [v('b1', 'Cançó', "Lloc de l'enregistrament: Arles\nSinglantana Sound, Elna")] },
    { llista: { id: 'PL2', snippet: { title: 'Grup B' } }, videos: [v('b2', 'Cançó', 'Singlantana Sound, Elna')] },
    { llista: { id: 'PL3', snippet: { title: 'Autopromo i premsa' } }, videos: [v('b3', 'x', '')] },
  ]));
  assert.strictEqual(ss.length, 2);
  assert.strictEqual(ss[0].poble, '66009');
  assert.strictEqual(ss[1].poble, undefined);
});

test('D-38: un vídeo de TVallespir de més de 3 minuts és un pòdcast', async () => {
  const original = global.fetch;
  const video = (id) => ({ snippet: { title: `Vídeo ${id}`, description: '', publishedAt: '2026-10-01T00:00:00Z', resourceId: { videoId: id } } });
  const respostes = {
    channels: { items: [{ contentDetails: { relatedPlaylists: { uploads: 'UU1' } } }] },
    playlistItems: { items: ['curt', 'just', 'llarg', 'hora', 'sense'].map(video) },
    videos: { items: [['curt', 'PT58S'], ['just', 'PT3M'], ['llarg', 'PT19M1S'], ['hora', 'PT1H']].map(([id, duration]) => ({ id, contentDetails: { duration } })) },
  };
  global.fetch = async (url) => new Response(JSON.stringify(respostes[new URL(url).pathname.split('/').pop()]), { status: 200 });
  try {
    const r = await youtube.llegeixTVallespir({ clau: 'x' });
    assert.deepStrictEqual(r.map((e) => e.capa), ['memoria', 'memoria', 'podcasts', 'podcasts', 'memoria']); // sense durada: curt
  } finally { global.fetch = original; }
});

test('S1: la clau de YouTube no surt mai a l\'adreça', async () => {
  const original = global.fetch;
  const vistes = [];
  global.fetch = async (url, op) => { vistes.push([String(url), op.headers]); return new Response('{"error":{"message":"API key not valid"}}', { status: 200 }); };
  try {
    await assert.rejects(youtube.llegeixTVallespir({ clau: 'CLAU-SECRETA' }), (e) => !e.message.includes('CLAU-SECRETA'));
  } finally { global.fetch = original; }
  assert.ok(vistes.every(([u]) => !u.includes('CLAU-SECRETA')));
  assert.strictEqual(vistes[0][1]['X-Goog-Api-Key'], 'CLAU-SECRETA');
  await assert.rejects(youtube.llegeixTVallespir({ clau: '' }), /falta la clau/);
});

test('Revisió fase 5: trampes S11 i D-08', () => {
  const fila = (num, prog, titol) => `<a class="link-secundari" href="https://www.radioarrels.cat/podcast/${num}/x-y"><div><time class="col cell cell-1"><span>Dv</span> 10/12/2026 12:00</time><div class="col cell cell-2">${prog}</div><div class="col cell cell-3">${titol}</div></div></a>`;
  const llegeix = (...f) => passa('radioarrels-podcasts', radioarrels.interpretaPodcasts(fila(...f), '2026-12-17'));
  const r = llegeix(3, 'Memòria', 'Nom Cognom, pastor a Serrallonga');
  assert.strictEqual(r[0].titol, 'Memòria');
  assert.strictEqual(r[0].imatge_font, 'https://www.radioarrels.cat/img/700/700/4091/force');
  assert.ok(!JSON.stringify(r[0]).includes('Cognom'));
  const abans = llegeix(4, 'MEMÒRIA oral', 'Nom Cognom: pastor a Serrallonga');
  assert.deepStrictEqual([abans[0].titol, abans[0].poble], ['Memòria', undefined]); // el nom davant dels dos punts
  const v = (id, title, description) => ({ snippet: { title, description, publishedAt: '2026-10-01T00:00:00Z', resourceId: { videoId: id }, thumbnails: { medium: { url: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` } } } });
  const ss = passa('singlantana', youtube.interpretaSinglantana([
    { llista: { id: 'PL9', snippet: { title: 'Grup C' } }, videos: [v('c1', 'Cançó', 'Gravació enregistrada a Elna, carrer de la Pau')] },
  ]));
  assert.strictEqual(ss[0].poble, undefined);
});

test('D-41: TVallespir, l\'etiqueta mana i els crèdits no compten', () => {
  const lloc = (description, title = 'Vídeo') => youtube.llocTVallespir({ title, description });
  assert.strictEqual(lloc('La Paola és de Reiners. #Vallespir #Palaldà'), '66003');
  assert.strictEqual(lloc('Som a la fira, amb un celler de Tuïr. #LaVajol'), '');
  assert.strictEqual(lloc('Un vídeo. 🎶 Música: Cobla a Perpinyà. Difusió amb finalitats divulgatives'), '');
});

test('D-42: un artista, on va cantar; si no, el poble que canta; si no, l\'estudi', () => {
  const v = (title, description = '') => ({ snippet: { title, description, resourceId: { videoId: 'x' } } });
  const poble = (videos, title = 'Grup') => passa('singlantana', youtube.interpretaSinglantana([{ llista: { id: 'PL1', snippet: { title } }, videos }]))[0].poble;
  assert.strictEqual(poble([v('Concert a Alenyà, 1984'), v('Cançó')]), '66002');
  assert.strictEqual(poble([v('Cançó', 'Lloc: La Fàbrica, Illa (Riberal)')]), '66088');
  assert.strictEqual(poble([v('Grup - Cotlliure a l\'hivern', 'Enregistrament: Studio du Moulin, Bao'), v('Grup - Cançó')]), '66053');
  assert.strictEqual(poble([v('Cançó', 'Enregistrament: Studio OK, Perpinyà')]), '66136');
  assert.strictEqual(poble([v('Cançó', 'Enregistrament. Albert Noguer, Ràdio Arrels')]), '66195');
  assert.strictEqual(poble([v('Cançó', 'Enregistrament i mescles: Odéon, París')]), undefined);
  assert.strictEqual(poble([v('Cançó')], 'Pere Figueres'), undefined);
});

test('D-42: una cançó que parla d\'un poble hi és, una sola vegada', () => {
  assert.strictEqual(youtube.llocCanco('Joan Pau Giné - Concert a Alenyà, 1984 - Bages'), '66011'); // el poble cantat, no el del concert
  assert.strictEqual(youtube.llocCanco('Joan Pau Giné - Concert a Alenyà, 1984 - Adiu, ça va?'), '66002');
  assert.strictEqual(youtube.llocCanco("Coral Santa Eulària d'Elna - Lo pardal"), ''); // Elna és el nom de la coral
  assert.strictEqual(youtube.llocCanco('Grup Guillem de Cabestany, Reinald Dedies, Minyoneta, 1971'), '');
  assert.strictEqual(youtube.llocCanco('Maties Mazarico - A la ciutat de Lleida'), '');
  const v = (id, title) => ({ snippet: { title, description: '', resourceId: { videoId: id }, thumbnails: {} } });
  const llistes = ['PL1', 'PL2'].map((id) => ({ llista: { id, snippet: { title: id } }, videos: [v('a', 'X - El pastor de Sautó (short)'), v('b', 'X - El pastor de Sautó'), v('c', 'X - Una altra')] }));
  const cancons = youtube.interpretaSinglantana(llistes).filter((e) => e.url.includes('watch'));
  assert.deepStrictEqual(cancons.map((e) => [e.id, e.poble_estat, e.descripcio_ca]), [['youtube:b', 'proposat', 'De la llista «PL1»']]);
});

test('D-43: un concert o una cançó, un sol element al poble', () => {
  const v = (id, title) => ({ snippet: { title, description: '', resourceId: { videoId: id }, thumbnails: {} } });
  const titols = ['Joan Pau Giné - Concert a Alenyà, 1984 - El grec', 'Joan Pau Giné - Concert a Alenyà, 1984 - Versió integral', 'Joan Pau Giné - Concert a Alenyà, 1984 - Bages',
    'Joan Pau Giné, concert a Pesillà de la ribera, 1990 - Bages', 'Joan Pau Giné - Fulla de tardor', "Catalanades d'Un Tal, Alà Taurinyà, 1986", 'Jordi Barre - Canta Perpinyà, 1998', 'Jordi Barre - Canta Perpinyà, 2010',
    "Ramon Malet - L'enterro d'abans - Banyuls dels Aspres", "Ramon Malet - El carnaval d'abans - Banyuls dels Aspres"];
  const r = youtube.interpretaSinglantana([{ llista: { id: 'PL1', snippet: { title: 'Joan Pau Giné' } }, videos: titols.map((t, i) => v(`v${i}`, t)) }]).filter((e) => e.url.includes('watch'));
  assert.deepStrictEqual(r.map((e) => [e.id, e.poble]).sort(), [['youtube:v1', '66002'], ['youtube:v2', '66011'], ['youtube:v6', '66136'], ['youtube:v8', '66015'], ['youtube:v9', '66015']]);
});

test('D-42: un capítol d\'una sèrie és al poble que descriu', () => {
  const c = (titol, html) => { const { poble, poble_estat } = radioarrels.situaCapitol({ titol }, html); return [poble, poble_estat]; };
  assert.deepStrictEqual(c('Tarerac amb Jean-Louis Salies'), ['66201', 'font']);
  assert.deepStrictEqual(c('RUTES AMB HISTÒRIA 23 - Calce'), ['66030', 'font']);
  assert.deepStrictEqual(c('Pobles abandonats del Conflent - Coma', "<p>Coma és un poble abandonat del municipi d’Eus, al Conflent</p>"), ['66074', 'font']);
  assert.deepStrictEqual(c('RUTES AMB HISTÒRIA 15 - El barratge de Vinçà'), ['66230', 'proposat']);
  assert.deepStrictEqual(c('RUTES AMB HISTÒRIA 05 - El Piló d’en Gil'), [undefined, undefined]); // ni a l'estudi
});

test('D-42: les sèries de pobles es llegeixen senceres, amb l\'àudio', async () => {
  const id = '5uSIA3VImh9PdzEvfSqOtR';
  const llegides = [];
  const fila = (num, prog, titol) => `<a class="link-secundari" href="https://www.radioarrels.cat/podcast/${num}/x-y"><div><time class="col cell cell-1">10/12/2025</time><div class="col cell cell-2">${prog}</div><div class="col cell cell-3">${titol}</div></div></a>`;
  const original = global.fetch;
  global.fetch = async (url) => { llegides.push(url); return new Response(url.endsWith('/podcast/2/x-y') ? `<iframe src="https://open.spotify.com/embed/episode/${id}?x"></iframe>`
    : url.includes('/programa/vilatges-del-conflent') ? '<img src="img/350/350/4784/force" alt="x">' + fila(2, 'Vilatges del Conflent', 'Escaró amb Nom')
      : url.includes('/programa/memoria') ? memoria
        : url.includes('/programa/') ? fila(3, 'Rutes amb història', 'Calce') : ''); };
  let memoria = fila(1, 'Memòria', 'Memòria 239: Nom Cognom');
  try {
    const r = await radioarrels.llegeixPodcasts({ avui: '2026-12-23' });
    assert.deepStrictEqual(r.slice(0, 2).map((e) => [e.id, e.poble]), [['radioarrels:podcast-1', undefined], ['radioarrels:podcast-2', '66068']]);
    assert.strictEqual(r[1].audio, `https://open.spotify.com/embed/episode/${id}`);
    assert.strictEqual(r[1].imatge_font, 'https://www.radioarrels.cat/img/350/350/4784/force');
    assert.ok(!llegides.some((u) => u.includes('/podcast/1/'))); // S11: el reproductor de «Memòria» ensenyaria el nom
    // S9: si la pàgina d'un programa canvia i no se n'entén res, es queden les dades d'ahir. Sense l'error, «Memòria» desapareixeria sense que ningú ho sabés.
    memoria = '<html>una pàgina nova</html>';
    await assert.rejects(radioarrels.llegeixPodcasts({ avui: '2026-12-23' }), /cap capítol a \/programa\/memoria/);
  } finally { global.fetch = original; }
});

test('D-41: els territoris que marca la redacció de Ràdio Arrels', () => {
  const marca = (...noms) => noms.map((n) => `<a href='https://www.radioarrels.cat/noticies/territori/x'>${n}</a>`).join(', ');
  assert.deepStrictEqual(radioarrels.territorisDeLaNoticia(marca('Conflent', 'Prada') + '<a href="/noticies">x</a>'), ['Conflent', 'Prada']);
  const e = { id: 'radioarrels:noticia-1', titol: 'El concert de desembre' };
  const situat = { ...e, poble: '66106', poble_estat: 'proposat' };
  assert.deepStrictEqual(radioarrels.situa(e, ['Conflent', 'Prada']), { ...e, poble: '66149', poble_estat: 'font' });
  assert.deepStrictEqual(radioarrels.situa(situat, ['Món']), e);
  // D-42: sense poble, l'estudi: Prada per al Conflent, el Soler per a tot el país
  assert.deepStrictEqual(radioarrels.situa(e, ['Catalunya Nord', 'Conflent']), { ...e, comarca: 'Conflent', poble: '66149', poble_estat: 'proposat' });
  assert.deepStrictEqual(radioarrels.situa(e, ['Catalunya Nord']), { ...e, poble: '66195', poble_estat: 'proposat' });
  assert.deepStrictEqual(radioarrels.situa(e, ['Vallespir']), { ...e, comarca: 'Vallespir' });
  const aGirona = { ...e, titol: 'Exposa a Girona' };
  assert.deepStrictEqual(radioarrels.situa(aGirona, ['Catalunya Nord']), aGirona);
  assert.deepStrictEqual(radioarrels.situa(situat, []), situat);
  const alTitol = { ...e, titol: 'Festa a Toluges', poble: '66213', poble_estat: 'proposat' };
  assert.deepStrictEqual(radioarrels.situa(alTitol, ['Perpinyà']), alTitol);
});

test('S8: una pàgina feta per encallar la lectura es llegeix de seguida', () => {
  const omple = (tros) => tros.repeat(Math.ceil(4e5 / tros.length));
  const item = (cos) => `<rss><item><link>https://www.radioarrels.cat/noticia/1/x</link>${cos}</item>`;
  const inici = Date.now(); // amb les expressions d'abans, trigava més de 30 segons
  radioarrels.interpretaRss('<rss>' + omple('<item>'));
  radioarrels.interpretaRss(item(omple('<title>')));
  radioarrels.interpretaRss(item('<description>' + omple('<a ') + '</description>'));
  radioarrels.audioDeLaNoticia(omple('<iframe '));
  radioarrels.territorisDeLaNoticia(omple("<a href='/noticies/territori/"));
  assert.throws(() => guiacatnord.interpreta(omple('<div ')), /la pàgina ha canviat/);
  assert.ok(Date.now() - inici < 2000, `ha trigat ${Date.now() - inici} ms`);
});

test('S8: una pàgina amb milers de notícies o de pòdcasts no dispara milers de lectures', () => {
  const item = (n) => `<item><title>N</title><link>https://www.radioarrels.cat/noticia/${n}/x</link></item>`;
  assert.strictEqual(radioarrels.interpretaRss(`<rss>${Array.from({ length: 5000 }, (_, n) => item(n)).join('')}</rss>`).length, 60);
  const fila = (n) => `<a class="link-secundari" href="https://www.radioarrels.cat/podcast/${n}/x"></a>`;
  assert.strictEqual(radioarrels.interpretaPodcasts(Array.from({ length: 5000 }, (_, n) => fila(n)).join(''), '2026-12-26').length, 60);
});
