# Passos que només pot fer el propietari (S1, S13, S14)

*Fase 5, 20/12/2026. Cada pas acaba amb una captura o una frase al fil; llavors
es marca «verificat pel propietari» a `SEGURETAT.md`. Els noms dels menús de
GitHub canvien de tant en tant: si un no hi és, cerca'l amb la lupa dels
paràmetres.*

## Ordre per publicar a viu.clm.cat (D-28)

`clm.cat`, `agenda.clm.cat` i `mm.clm.cat` no canvien en cap d'aquests passos.

1. Doble autenticació i col·laboradors: S13, aquí sota.
2. Domini `clm.cat` verificat a GitHub: S14, punt 2. Val també per a `viu.clm.cat`.
3. Fusiona la PR. La construcció corre, però encara no publica res.
4. Repositori → *Settings* → *General* → *Danger Zone* → *Change visibility* →
   *Public*. **No té tornada enrere real**: tothom pot llegir i copiar el codi,
   `NOTES.md`, l'historial i les PR.
5. Tot seguit, S1: *Secret Protection* i *Push protection*.
6. *Settings* → *Pages*: a *Source*, tria *GitHub Actions*; a *Custom domain*,
   escriu `viu.clm.cat` i desa. **Primer això, i després el DNS**: a l'inrevés,
   algú altre podria ocupar l'adreça.
7. Al DNS de `clm.cat`, un registre nou: tipus `CNAME`, nom `viu`, destí
   `clmvallespir.github.io`. Si el DNS és a Cloudflare, en gris (*DNS only*).
8. *Actions* → *Actualitza i publica* → *Run workflow*.
9. Quan GitHub ho permeti (fins a 24 h), marca *Enforce HTTPS*.

El bloqueig al registrador (S14, punt 1) no depèn del subdomini, però fes-lo igualment.

## S13 · Qui pot editar el blog

Pages CMS escriu al repositori amb el compte GitHub de qui hi entra. Protegir
el blog és, doncs, protegir els comptes GitHub que tenen accés al repositori.

1. **Doble autenticació al teu compte.** github.com → foto (dalt a la dreta) →
   *Settings* → *Password and authentication* → *Two-factor authentication*.
   Si ja hi diu *Enabled*, fes-ne la captura. Si no, activa-la amb una app
   (Google Authenticator, 2FAS…) i **desa els codis de recuperació** fora del
   telèfon.
2. **Una clau d'accés de recanvi.** A la mateixa pàgina, *Passkeys* → afegeix
   l'ordinador a més del telèfon. Si perds el telèfon, no perds el web.
3. **Col·laboradors nomenats.** Repositori `clm-web` → *Settings* →
   *Collaborators*. Hi ha d'haver només persones que coneixes pel nom, cadascuna
   amb doble autenticació (demana-los la captura del pas 1). Ningú amb
   *Admin* si no cal: *Write* basta per escriure articles.
4. **Aplicacions autoritzades.** *Settings* (del compte) → *Applications* →
   *Authorized OAuth Apps*: Pages CMS hi ha de ser; revoca el que no reconeguis.

Captura a enviar: la pàgina *Two-factor authentication* (Enabled) i la llista de
*Collaborators*.

## S14 · Domini clm.cat

Fes-ho **abans** de canviar el DNS; res d'això afecta `agenda.clm.cat` ni
`mm.clm.cat`.

1. **Bloqueig al registrador.** A l'espai client del registrador de `clm.cat`
   ([per completar]: quin registrador?), cerca *Transfer lock* / *Bloqueig de
   transferència* i activa'l. Activa també la doble autenticació del compte del
   registrador. Captura de l'estat «bloquejat».
2. **Domini verificat a GitHub.** github.com → *Settings* (del compte) →
   *Pages* → *Add a domain* → `clm.cat`. GitHub dona un registre TXT
   (`_github-pages-challenge-…`): afegeix-lo a la zona DNS de `clm.cat`, espera
   que es propagui i clica *Verify*. Així ningú altre no pot fer servir
   `clm.cat` a GitHub Pages.
3. **HTTPS obligatori.** Només després del canvi de DNS: repositori →
   *Settings* → *Pages* → *Custom domain* → quan el certificat és
   llest, marca *Enforce HTTPS*. Captura de la casella marcada.

## S1 · En passar el repositori a públic

Repositori → *Settings* → *Advanced Security* (abans *Code security*):
activa *Secret Protection* i *Push protection*. Captura de les dues
caselles actives.
