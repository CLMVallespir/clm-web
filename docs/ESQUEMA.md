# Esquema comú d'un element

Cada mòdul de `fonts-dades/` retorna una llista d'elements amb aquests camps, o
un error. Res més: un camp que no és aquí no arriba al web. Qui ho comprova és
la porta (més avall).

| Camp | Tipus | Obligatori | Exemple |
| --- | --- | --- | --- |
| `id` | text estable, `<font>:<id de la font>`, màx. 200 caràcters | sí | `radioarrels:noticia-5916` |
| `abans` | llista d'`id` que l'element havia tingut (D-51). Tot el que cita un id a mà (`retirats.json`, `validacions.json`, `setmana.json`) val també amb aquests; no va al navegador | no | `["quefas:2026-12-30-rifa"]` |
| `capa` | `agenda` · `actualitat` · `aprendre` · `en-catala` · `memoria` · `podcasts` · `musica` | sí | `actualitat` |
| `font` | nom públic de la font | sí | `Ràdio Arrels` |
| `titol` | text pla, màx. 200 caràcters | sí | `Inèdit: visita de les muralles…` |
| `data_inici`, `data_fi` | `AAAA-MM-DD`, un dia que existeixi | als de «Què fas?», una de les dues | `2026-12-16` |
| `hora` | text pla | no | `20:30` |
| `periodicitat` | text pla | no | `dimarts, 18.30-20 h` |
| `categoria` | text pla | no | `Taller` |
| `lloc` | text pla (sala, adreça) | no | `Halle polyvalente` |
| `organitza` | text pla: l'entitat que ho organitza. Un tractament (Monsieur, Senyora…), un correu o un telèfon el buiden (S11); un nom i cognom sols no es poden distingir d'una entitat | no | `Aire Nou de Bao` |
| `descripcio_ca`, `descripcio_fr` | text pla, màx. 600 caràcters | no | |
| `url` | adreça `https:` (S7) | no | |
| `audio` | reproductor de Spotify, `https://open.spotify.com/embed/episode/<id>`; cap altra adreça no passa (D-40) | no | |
| `imatge` | camí local d'una miniatura generada | no | `imatges/a1b2c3.jpg` |
| `credit`, `credit_font` | text pla, màx. 120: l'autor de la imatge, i la font, la llicència i la data que s'hi han de citar (D-59). Sense `imatge` no hi són | no | `Ville de Perpignan` |
| `imatge_amagada` | `si`: la font en té una, però no se'n sap l'autor i no s'ensenya (D-59) | no | `si` |
| `poble` | codi INSEE, o buit si no n'hi ha | no | `66136` |
| `comarca` | quan no hi ha poble però sí comarca | no | `Conflent` |
| `poble_estat` | `font` (el dona la font) · `proposat` (deduït, a validar) · `validat` | sí si hi ha `poble` | `proposat` |

Les capes es defineixen en un sol lloc, `web/capes.json`: nom, ordre,
grup (ahir, avui o demà), si caduca, com es compten (`unitat`, a «Les fonts del portal») i les
seccions de la fitxa. Un element d'una font sense secció a
la seva capa s'aparta: no és un cercle buit al mapa.

Al mapa (D-37): Ahir, `podcasts` (els de Ràdio Arrels i els vídeos de TVallespir
de més de 3 minuts) i `musica`, inactives per defecte; Avui, `memoria` (Espiar,
els vídeos curts de TVallespir), `actualitat` (Escoltar) i `aprendre`; Demà,
`agenda` (Gaudir) i `en-catala` (Comprar). `/#musica` obre el mapa amb aquella sola
capa; `/#66049`, amb la fitxa d'un poble.

## La porta: `eines/porta.js`

Tot el que entra al web hi passa, element per element: el que s'ha llegit avui i
el que era desat d'altres nits (D-47).

- **Apartat**: un element que no compleix aquest esquema, que repeteix un id o
  una adreça, o que la regla pròpia de la seva font refusa (`neteja`). No surt;
  la resta, sí.
- **Retinguda**: una font sencera que ha contestat, però de la qual no ens en
  fiem: n'arriba menys de la meitat del que teníem i encara no s'ha acabat (a
  partir de 10 elements), o no n'hi ha cap de bo. Es publica el que ja teníem. En
  el primer cas, tres nits com a màxim; després val la llista nova.
- **Fallada**: una font que no contesta, que torna buida o que porta més de 1.500 elements (D-55). Es publica el que ja
  teníem, els dies que calgui, amb un avís (S9).
- **Retirat**: un id de `lloc/retirats.json`, el d'ara o un d'`abans`. No surt mai, ni
  es diu (S11).

On es veu: pestanya *Actions* del repositori, l'execució de la nit, *Summary*. Si
hi ha una font retinguda, o una que fa tres dies que falla (`eines/salut.js`, D-52),
el job «avisa» surt en vermell quan el web ja és publicat, i GitHub n'envia un
correu. Si una font retinguda ha perdut contingut de debò, no
cal fer res: passades tres nits s'accepta sola.

## Camp de la construcció: `pagina`

`eines/construeix.js` afegeix `pagina` a cada acte i curs (`/acte/…/`) i a cada
poble (`/poble/…/`): l'adreça que es pot enviar a algú (D-27). Les adreces dels ids
`abans` hi porten.

## Fitxers de `lloc/` que corregeixen les fonts

- `validacions.json`: `{ "<id>": "<codi INSEE>" }`, el poble confirmat d'un element (S12).
- `noms.json`: `{ "<codi INSEE>": { "ca": "…", "fr": "…" } }`, només el nom que cal
  corregir (D-46). Si un nom català canvia, l'adreça vella va a
  `content/redireccions.json`.
- `retirats.json`: dues llistes d'`id`. `retirats`, els que no han de sortir més al web
  (S11, D-45). `sense_imatge`, els que surten sense la seva imatge (D-58). Un id que
  no s'ha trobat mai surt al resum de la nit: segurament és mal escrit.

## L'edició de la setmana: `content/setmana.json`

Un sol fitxer, que se substitueix cada setmana (l'historial guarda les anteriors).
Si no hi és o ha caducat, `eines/setmana.js` tria sol.

| Camp | Exemple |
| --- | --- |
| `del`, `fins` | `2026-12-24`, `2026-12-30` |
| `intro_ca`, `intro_fr` | una frase, opcional; només surt al kit (post i WhatsApp), no al web (D-30) |
| `actes` | de 1 a 5: `{ "id": "quefas:…", "ca": "per què val la pena", "fr": "…" }` |
| `actes[].organitza` | opcional: l'entitat que diu el cartell, si l'acte no la porta. Només surt al kit (D-62) |
| `actes[].instagram` | opcional: el compte de l'entitat, comprovat, sol i en minúscules (`gegants.elna`). Només surt al kit (D-62) |

## Camp de pas: `imatge_font`

Els mòduls de `fonts-dades/` no baixen imatges: posen l'adreça `https:` de la
imatge original a `imatge_font`. `eines/imatges.js` la converteix en una
miniatura local (`imatge`) i esborra `imatge_font`; aquest camp no arriba mai
a `dades/elements.json` ni al web.

## On queden les dades

`node eines/actualitza.js` escriu `dades/<font>.json` (una per font),
`dades/elements.json` (la llista única per al portal), `dades/passats.json` (els
actes i cursos acabats fa menys d'un any, sense `imatge`, D-45) i `dades/estat.json`
(última lectura bona, error i nombre d'apartats de cada font, des de quin dia és
retinguda, o `en_espera`). `dades/` i `imatges/` no van al
dipòsit: l'Action les guarda d'una nit a l'altra a la memòria cau de GitHub.
