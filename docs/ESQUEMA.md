# Esquema comú d'un element

Cada mòdul de `fonts-dades/` retorna una llista d'elements amb aquests camps, o
un error. Res més: un camp que no és aquí no arriba al web.

| Camp | Tipus | Obligatori | Exemple |
| --- | --- | --- | --- |
| `id` | text estable, `<font>:<id de la font>` | sí | `radioarrels:noticia-5916` |
| `capa` | `agenda` · `actualitat` · `aprendre` · `en-catala` · `memoria` · `podcasts` · `musica` | sí | `actualitat` |
| `font` | nom públic de la font | sí | `Ràdio Arrels` |
| `titol` | text pla, màx. 200 caràcters | sí | `Inèdit: visita de les muralles…` |
| `data_inici`, `data_fi` | `AAAA-MM-DD` | no | `2026-12-16` |
| `hora` | text pla | no | `20:30` |
| `periodicitat` | text pla | no | `dimarts, 18.30-20 h` |
| `categoria` | text pla | no | `Taller` |
| `lloc` | text pla (sala, adreça) | no | `Halle polyvalente` |
| `descripcio_ca`, `descripcio_fr` | text pla, màx. 600 caràcters | no | |
| `url` | adreça `https:` (S7) | no | |
| `imatge` | camí local d'una miniatura generada | no | `imatges/a1b2c3.jpg` |
| `poble` | codi INSEE, o buit si no n'hi ha | no | `66136` |
| `comarca` | quan no hi ha poble però sí comarca | no | `Conflent` |
| `poble_estat` | `font` (el dona la font) · `proposat` (deduït, a validar) · `validat` | sí si hi ha `poble` | `proposat` |

Les capes `agenda`, `actualitat`, `aprendre` i `en-catala` són actives per
defecte («Avui»); `memoria`, `podcasts` i `musica` són arxius, inactives per
defecte (decisió del propietari, 16/12/2026).
