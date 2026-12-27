# CLAUDE.md — web de CLM i portal «Catalunya del Nord viva»

*Constitució del projecte per a l'agent de codi. Descriu el sistema tal com ha
de ser; la història i les decisions tancades són a `NOTES.md`; els criteris de
seguretat, a `docs/SEGURETAT.md`; el format comú de les dades, a
`docs/ESQUEMA.md`.*

---

## 1. Què és

El web de l'associació CLM (Cultures, Llengües i Memòries del Vallespir) a
`clm.cat`, que substitueix el web Framer, i el portal **«Catalunya del Nord viva»**:
un mapa dels pobles de Catalunya del Nord on cada poble té una fitxa amb el seu nom
català, el que s'hi fa avui i la seva memòria.

Propietari: Miquel, voluntari, **no és desenvolupador professional**. Tot ha de
continuar sent reparable per ell, sol, al cap de sis mesos. Mateixa filosofia
que «Què fas?» (`CLMVallespir/agenda-catalogne-nord`).

```
fonts (lectura sola)                       UNA SOLA ACTION, cada nit            GitHub Pages
  Què fas? events.json ─┐                  .github/workflows/actualitza.yml
                        ├──► fonts-dades/ ──► lloc/ ──► imatges/ ──► eines/construeix.js ──► web estàtic (clm.cat)
  GuiaCatNord           │    un mòdul        poble      miniatures    proves verdes                 │
  Ràdio Arrels          │    per font        validat    locals        o no es publica               ▼
  API YouTube ──────────┘    (clau = secret GitHub)                                          visitants, sense
                                                                                             galetes ni rastrejadors
pull request ──► content/blog/*.md ──► mateixa construcció
```

- **Cap servidor, cap base de dades, cap compte de visitant.** El web publicat
  és un conjunt de fitxers.
- **L'Action és l'única peça que llegeix les fonts i l'única que té una clau.**
- **«Què fas?» és un web a part** (`agenda.clm.cat`); aquí només se'n llegeix
  l'`events.json` públic.
- Subdominis `agenda.clm.cat` i `mm.clm.cat`: no es toquen mai des d'aquí.

## 2. Com treballar

- **Fes la cosa més simple que funcioni.** Res més enllà del que la tasca demana.
- **Abans de publicar, `docs/SEGURETAT.md`.** Els 14 criteris (S1–S14), aprovats
  pel propietari el 16/12/2026 abans d'escriure el codi, són condició de
  publicació. Un canvi que en toqui un s'hi comprova; un criteri no verificat
  bloqueja el pas de `clm.cat`.
- **Audita cada afirmació contra un resultat real d'aquesta sessió** abans
  d'informar de progrés. Si una prova falla, digues-ho amb la sortida.
- **`NOTES.md` és l'única història.** Decisions numerades (D-01…), que no es
  reobren sense una raó nova.
- **Atura't només** davant d'una acció destructiva, un canvi d'abast, o una dada
  que només el propietari pot donar (claus, DNS, comptes).

## 3. Restriccions

- JavaScript sense framework. **Cap script, full d'estil ni tipus de lletra
  carregat d'un CDN**: tot és servit pel mateix web.
- Una sola dependència prevista (Markdown del blog), versió fixada.
- Cada font té el seu mòdul a `fonts-dades/`, que retorna el que ha entès o un
  error. Tot el que entra al web, llegit avui o desat, passa per **la porta**
  (`eines/porta.js`, D-47): un element que no compleix `docs/ESQUEMA.md`
  s'aparta i la resta es publica. Una font que falla, o que es queda sense mig
  contingut, conserva les últimes dades bones (S9). Una que s'infla de cop, també (D-55).
- Un article del blog mal fet també s'aparta, i la resta es publica (D-50).
- Què s'aparta i per què surt al resum de cada execució, que és públic: només
  l'id i el motiu, mai un text de la font (S11).
- Tot text que ve d'una font es pinta com a text (S6). Un enllaç només si és
  `https:` (S7).
- Un poble proposat automàticament porta «a validar» fins que una persona el
  confirma a `lloc/validacions.json` (S12).
- Noms de lloc en català (`lloc/` porta la taula de pobles de «Què fas?»).
- Català primer, francès a sota (Figtree cursiva). Carta gràfica pròpia de CLM,
  «el teixit» (D-24, validada; la capçalera de `web/estil.css` en porta els
  colors): fons blanc (mai crema), franges de la tela catalana, Young Serif +
  Figtree + Caveat Brush. No es retoca sense el propietari.

## 4. Estructura

| Carpeta | Paper |
| --- | --- |
| `fonts-dades/` | `index.js`, la fitxa de cada font (espera, crèdit, imatges); un mòdul per font: `quefas.js`, `guiacatnord.js`, `radioarrels.js`, `youtube.js` |
| `lloc/` | taula de pobles, mots exclosos, llocs de fora (`fora.json`), estudis (`estudis.json`), `validacions.json`, noms corregits (`noms.json`, D-46), continguts retirats per sempre (`retirats.json`, S11), assignació de poble (D-41, D-42) |
| `imatges/` | miniatures generades a la construcció |
| `web/` | la portada és el portal (`pagines/inici.html`, `portal-regles.js`: què es mostra, `calendari.js`: quan s'acaba un acte (D-53), `portal.js`: com es dibuixa, `previa.js`: la finestra d'un contingut, `icones.js`: el dibuix d'un acte sense foto (D-60), `capes.json`: les capes); els projectes i l'associació, a `pagines/`; `pagines.json`: pàgines i menú |
| `content/` | `blog/`: articles en Markdown, per pull request (D-57); `setmana.json`: l'edició de la setmana (`docs/ESQUEMA.md`) |
| `eines/` | `adreca.js` (on es publica: `viu.clm.cat`, D-28), `porta.js` (què entra al web: D-47), `construeix.js`, `portada.js` (el que hi ha sota el mapa), `menu.js`, `llistes.js` (pobles, activitats i cursos: D-44), `identitat.js` (qui som, per als cercadors), `pagines-vives.js` (acte, poble, setmana: D-27), `setmana.js` (què hi surt), `kit-setmana.js` (textos i cartells per difondre-la; no publica res), `revisa-web.js` (mira el web ja construït: D-49), `informa.js` (els avisos que no aturen res: D-50), `salut.js` (què ha de mirar algú: D-52), `verifica-*.js` |
| `proves/` | un fitxer per mòdul, amb dades trampa; `mostra/`: els articles que fan servir, mai els de debò (D-49) |
| `docs/` | `SEGURETAT.md`, `ESQUEMA.md`, `PASSOS-PROPIETARI.md`, `CAPTURES.md` |

Proves: `node --test` (troba tots els `proves/*.test.js`; amb Node 22, `node --test proves/` no funciona).
Lectura de les fonts: `node eines/actualitza.js` → `dades/`, `imatges/` (en local, amb proxy: `NODE_USE_ENV_PROXY=1`).
Construcció: `node eines/construeix.js` → `_site/`; després, `node eines/revisa-web.js`.
A cada pull request: `.github/workflows/proves.yml` fa les proves, la construcció i la revisió.
