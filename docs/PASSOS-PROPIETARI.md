# Passos que només pot fer el propietari (S1, S13, S14)

*Fase 5, 20/12/2026. Cada pas acaba amb una captura o una frase al fil; llavors
es marca «verificat pel propietari» a `SEGURETAT.md`. Els noms dels menús de
GitHub canvien de tant en tant: si un no hi és, cerca'l amb la lupa dels
paràmetres.*

## Ordre per publicar a viu.clm.cat (D-28)

`clm.cat`, `agenda.clm.cat` i `mm.clm.cat` no canvien en cap d'aquests passos.

1. ✓ Doble autenticació, clau de recanvi i col·laboradors (S13, 1 a 3): fets, 22/12.
2. ✓ Domini `clm.cat` verificat a GitHub (S14, punt 2): fet, 22/12.
3. ✓ PR 5 fusionada, 22/12. La construcció corre, però encara no publica res.
4. ✓ Repositori públic, amb *Secret Protection* i *Push protection* (S1): fet, 22/12.
5. ✓ *Settings* → *Pages* (*GitHub Actions*, `viu.clm.cat`), registre `CNAME`
   `viu` → `clmvallespir.github.io` a Cloudflare amb el núvol en gris, i *Enforce
   HTTPS*: fet, 22/12. Els DNS són a Cloudflare, **no a Dinahosting**: activar els
   de Dinahosting trencaria l'agenda, `mm` i el correu.

Si *Enforce HTTPS* queda bloquejat més d'una hora: a *Settings* → *Pages*, treu el
domini (*Remove*), torna'l a escriure i desa. GitHub torna a demanar el certificat.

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
4. **Connecta Pages CMS** (només cal per escriure al blog; no atura la
   publicació). Entra a `app.pagescms.org` amb GitHub, instal·la-hi la seva
   aplicació al compte `CLMVallespir`, tria *Only select repositories* i marca
   només `clm-web`. Després obre `clm-web` des de Pages CMS.
   És una *GitHub App*: surt a *Settings* (del compte) → *Applications* →
   *Installed GitHub Apps*, no a *Authorized OAuth Apps*. Demana escriptura al
   contingut i a les Actions: per això, un sol repositori.
5. **Repassa les tres pestanyes** d'*Applications* i revoca el que no reconeguis.

Captura a enviar: la pàgina *Two-factor authentication* (Enabled) i la llista de
*Collaborators*.

## S14 · Domini clm.cat

Fes-ho **abans** de canviar el DNS; res d'això afecta `agenda.clm.cat` ni
`mm.clm.cat`.

1. **Bloqueig al registrador.** A Dinahosting, on `clm.cat` és registrat, cerca
   *Transfer lock* / *Bloqueig de transferència* i activa'l. Activa també la doble autenticació del compte del
   registrador. Captura de l'estat «bloquejat».
2. **Domini verificat a GitHub.** github.com → foto → *Settings* (del compte, no
   del repositori) → *Pages*. `agenda.clm.cat` ja hi és: deixa'l com és. Només
   protegeix aquella adreça, i per això cal afegir el domini sencer:
   *Add a domain* → `clm.cat`, sense res al davant. GitHub dona un registre TXT
   (`_github-pages-challenge-CLMVallespir`): afegeix-lo al DNS de `clm.cat`,
   espera que es propagui (fins a 24 h) i clica *Verify*. No esborris mai el
   registre. `clm.cat` verificat cobreix també `viu`, `agenda` i `mm`; el web de
   Framer no canvia.
3. **HTTPS obligatori.** Només després del canvi de DNS: repositori →
   *Settings* → *Pages* → *Custom domain* → quan el certificat és
   llest, marca *Enforce HTTPS*. Captura de la casella marcada.

## S1 · En passar el repositori a públic

Repositori → *Settings* → *Advanced Security* (abans *Code security*):
activa *Secret Protection* i *Push protection*. Captura de les dues
caselles actives.

## L'alarma de les nits (D-52)

**Prova-la una vegada.** Repositori → *Actions* → *Actualitza i publica* → *Run
workflow* → marca «Prova l'alarma» → *Run workflow*. En uns dos minuts el web es
publica com sempre, l'execució surt en vermell i t'ha d'arribar un correu de GitHub.
Si no arriba: foto → *Settings* → *Notifications* → *Actions*, i activa *Email*.

**Si un dia arriba de debò**, el web continua publicat. Obre l'enllaç del correu i,
al resum de l'execució, llegeix «Cal que algú ho miri».

## Cada setembre · Els cursos de català

La llista de pobles i horaris es fa sola amb el que publica «Què fas?». Els preus,
les dates i les inscripcions són escrits a mà: repassa `web/pagines/cursos.html` i
`web/pagines/cours.html` (la mateixa pàgina en francès) amb la pàgina de les
classes d'Òmnium.
