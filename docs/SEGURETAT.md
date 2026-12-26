# Criteris de seguretat — condició de publicació

Aprovats pel propietari el 16/12/2026, **abans d'escriure el codi**. El web no
passa a `clm.cat` (ni a `viu.clm.cat`, D-28) fins que els 14 criteris estan verificats, amb la prova al
costat de cadascun. La revisió final (revisió de seguretat i revisió de codi)
es fa contra aquesta llista i el resultat es registra a `NOTES.md`.

«Provat» vol dir que una prova automàtica ho vigila a cada execució; la
verificació final de cada criteri es fa igualment a la fase 5.

| Núm. | Criteri | Com es verifica | Estat |
| --- | --- | --- | --- |
| S1 | Cap secret al repositori ni al navegador: les claus només viuen als secrets de GitHub Actions | Secret scanning i push protection actius; cerca al codi publicat | verificat (22/12): cap motiu de secret a l'historial (20/12: `AIza`, `ghp_`, `github_pat_`, `BEGIN`, `sk-`) ni al portal publicat; secret scanning i push protection actius (API de GitHub) |
| S2 | Cada clau serveix per a una sola feina: la clau YouTube, limitada a YouTube Data API v3, lectura | Captura de la configuració de Google Cloud | verificat pel propietari, 17/12 (restricció: YouTube Data API v3) |
| S3 | Drets mínims de l'Action: lectura del repositori, escriptura a Pages, res més | Relectura dels workflows | provat: `eines/verifica-workflows.js`, a cada execució; des del 26/12, llista tancada de línies permeses, amb 21 trampes a `proves/verifica-workflows.test.js` |
| S4 | Les actions de GitHub fixades per empremta (SHA), no per etiqueta | `eines/verifica-workflows.js` | provat: `eines/verifica-workflows.js`, a cada execució |
| S5 | Política de seguretat del contingut estricta: scripts, estils i imatges del mateix web; marcs només `youtube-nocookie.com` i, des del 23/12, `open.spotify.com` (D-40, decisió del propietari) | Prova sobre la capçalera; cap recurs extern en obrir la pàgina | provat: `proves/construeix.test.js`, `proves/actualitza.test.js`; sobre el web de debò, `eines/revisa-web.js` abans de publicar |
| S6 | Tot text d'una font es pinta com a text, mai com a HTML | Proves amb dades trampa (`<script>`, `onerror=`) a cada mòdul | provat: `proves/markdown.test.js`, `proves/comu.test.js`, `proves/fonts.test.js`, `proves/portada.test.js` |
| S7 | Només enllaços `https:` | Proves amb `javascript:`, `data:` i `http:` | provat: `proves/text.test.js`, `proves/comu.test.js`, `proves/fonts.test.js`; sobre el web de debò, `eines/revisa-web.js` abans de publicar |
| S8 | Cada font es llegeix amb mida màxima, temps màxim i esquema verificat | Proves amb resposta massa llarga, lenta o mal formada | provat: `proves/comu.test.js`; l'esquema, element per element, a `proves/porta.test.js` |
| S9 | Una font que falla conserva les últimes dades bones i no atura la publicació | Prova que simula una font fora de línia | provat: `proves/actualitza.test.js`; un element dolent tampoc no l'atura, i una font que perd més de la meitat es reté tres nits (D-47): `proves/porta.test.js` |
| S10 | Cap rastrejador, cap galeta, cap petició a tercers sense clic; un vídeo de YouTube o un reportatge de Spotify només es carrega en clicar | Inspecció de xarxa d'una visita | verificat 20/12 i, amb la carta nova, 21/12: 9 pàgines del web construït + portal (capa, fitxa, previsualització) amb Chromium: 0 peticions a tercers i 0 galetes; després del clic ▶, només `youtube-nocookie.com`. Repetit el 23/12 amb el portal a la portada: el mateix resultat; i amb un reportatge de ràdio: 0 peticions abans del clic, i després només `open.spotify.com`. `proves/portal.test.js` a cada execució |
| S11 | Dades personals: només el que les fonts ja publiquen; noms d'informants de «Memòria» només amb l'acord de Ràdio Arrels | Llista de camps publicats, revisada pel propietari | en part: noms de «Memòria» amagats, també sense dos punts (`proves/fonts.test.js`); fitxes de «Què fas?», GuiaCatNord i Ràdio Arrels revisades pel propietari el 20/12 (`NOTES.md` §5); falten TVallespir i Singlantana. Un contingut es retira per sempre amb `lloc/retirats.json`, també el d'un acte passat (`proves/porta.test.js`), i no torna quan arriba un altre acte amb el mateix id (`proves/identitat-actes.test.js`, D-51). Des del 26/12, «Memòria» es reconeix també pel títol i l'adreça, i un pòdcast sense nom de programa no surt |
| S12 | Un poble proposat automàticament porta «a validar» fins que una persona el confirma a `lloc/validacions.json` | Prova sobre el fitxer de validació | provat: `proves/poble.test.js`, `proves/actualitza.test.js` |
| S13 | L'edició del blog (Pages CMS) només per a comptes GitHub nomenats, amb doble autenticació obligatòria | Configuració del compte i del repositori | fet segons el propietari, 22/12: doble autenticació, clau de recanvi, col·laboradors; falta connectar Pages CMS a un sol repositori: [pas a pas](PASSOS-PROPIETARI.md) |
| S14 | Domini protegit: bloqueig al registrador, domini verificat a GitHub Pages, HTTPS obligatori | Captura de la configuració | en part: domini `clm.cat` verificat a GitHub (propietari, 22/12); certificat vàlid a `viu.clm.cat` (comprovat 22/12) i HTTPS obligatori (propietari, 22/12); falta el bloqueig a Dinahosting: [pas a pas](PASSOS-PROPIETARI.md) |
