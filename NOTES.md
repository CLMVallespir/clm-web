# NOTES — història i decisions

## 1. Cronologia

- **16/12/2026.** Prototip del portal (v1–v4) a partir de dades reals; pla
  d'infraestructura i criteris de seguretat aprovats pel propietari; creació del
  repositori, privat durant el desenvolupament.

## 2. Decisions en vigor

- **D-01 · 16/12.** Web estàtic a GitHub Pages, construït cada nit per una sola
  Action. Cap servidor ni base de dades. Cost 0 €.
- **D-02 · 16/12.** Mínim privilegi: cap accés a Framer ni als recursos interns
  de l'associació. Una clau per feina, només com a secret de GitHub.
- **D-03 · 16/12.** Els 14 criteris de `docs/SEGURETAT.md`, aprovats abans del
  codi, són condició de publicació.
- **D-04 · 16/12.** Carta gràfica de «Què fas?» per a tot el web (decisió del
  propietari, que hi fa una excepció a la regla que la reservava a l'agenda).
- **D-05 · 16/12.** Capes «Avui» (agenda, actualitat, aprendre, en català)
  actives per defecte; arxius (memòria TVallespir, pòdcasts, música) inactius.
- **D-06 · 16/12.** Cada contingut s'obre primer en previsualització al web, amb
  imatge, abans d'enviar a la font.
- **D-07 · 16/12.** Les classes d'Òmnium publicades a «Què fas?» van a la capa
  «Aprendre», no a l'agenda.
- **D-08 · 16/12.** El poble es busca amb la taula de pobles de «Què fas?»
  (`mapa-dades.js`). Singlantana Sound: només el camp «Lloc de
  l'enregistrament»; el peu de les descripcions porta l'adreça de l'associació a
  Elna i no s'ha de llegir mai.
- **D-09 · 16/12.** Enllaços només `https:` (més estricte que «Què fas?», que
  accepta `http:`).

## 3. Fonts: el que se'n sap

- **Què fas?**: `events.json` públic, camp `municipi` en català; 0 actes sense
  poble amb la taula de pobles (16/12).
- **OPLC**: dues cartes Google My Maps, KML a
  `https://www.google.com/maps/d/kml?mid=<id>&forcekml=1`. Reutilització pendent
  d'acord.
- **GuiaCatNord**: WordPress + Toolset Maps, sense exportació; 168 establiments
  als marcadors de la portada. Imatges majoritàriament 2018–2022. Reutilització
  pendent d'acord.
- **Ràdio Arrels**: CMS propi; `/rss` = 30 darreres notícies (sense pòdcasts);
  `/podcasts`, `/programa/<slug>`; ids seqüencials. Autoritza la reutilització.
  Falta la taula dels 239 episodis de «Memòria» (persona, poble).
- **YouTube**: el flux RSS dona només 15 vídeos; cal l'API (clau). TVallespir
  `UCkAyRT870EK8bp9t7s8oHkA`; Singlantana Sound `UCoyHlnVLHwinxloPSnDTn2Q`
  (~1.673 vídeos, llistes = artistes).
- **Acadèmia de Montpeller** (carta qgis2web de llengües vives): el servidor
  talla les connexions des del núvol; cal el dossier `data` per una altra via.
