# Refer les captures de pantalla

Tres pàgines ensenyen una captura feta a mà. Envelleixen: refes-les quan el web
que mostren hagi canviat prou. Desa cada fitxer a `web/img/` **amb el mateix
nom**; no cal tocar cap altre fitxer.

| Fitxer | On surt | Què s'hi veu | Mida actual |
| --- | --- | --- | --- |
| `mm-web-pagina.jpg` | Mar i Muntanya, dins el portàtil | `mm.clm.cat` sencer, de dalt a baix | 960 × 3786 |
| `agenda-pc.jpg` | Què fas?, dins la finestra | `agenda.clm.cat` d'ordinador, fins al mapa | 1200 × 1458 |
| `tele-instagram.jpg` | TVallespir | el perfil d'Instagram al telèfon | 770 × 1600 |

1. **Pàgina sencera** (Chrome, ordinador): F12, després Ctrl+Maj+P, escriu
   «full size» i tria *Capture full size screenshot*. Tanca abans els avisos
   que tapin la pàgina.
2. **Redueix** l'amplada a la de la taula i desa en JPG, a menys de 400 kB.
   L'alçada pot canviar: la pantalla passa sola fins al final, sigui quina sigui.
   Ha de ser més alta que la pantalla que l'ensenya, si no hi quedarà un buit.
3. **`agenda-pc.jpg`**: talla-la just sota el mapa. És on s'atura.

`mm-web.jpg` (1195 × 896) és la foto del portàtil, i és l'excepció: la posició de
la pantalla dins la foto és escrita a `web/estil.css` (`.portatil .pantalla`).
Si canvies la foto, s'han de tornar a mesurar aquests quatre percentatges.
