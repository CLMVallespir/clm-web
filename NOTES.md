# NOTES — història i decisions

## 1. Cronologia

- **16/12/2026.** Prototip del portal (v1–v4) a partir de dades reals; pla
  d'infraestructura i criteris de seguretat aprovats pel propietari; creació del
  repositori, privat durant el desenvolupament.
- **16/12/2026 · fase 2 (aparador).** Imatges de Framer baixades (67 originals
  arxivats fora del repositori; 36 al web, reduïdes a 1.600 px). Les 6 pàgines i
  els 11 articles, refets amb la seva estructura. Construcció
  (`eines/construeix.js`), proves S5/S6/S7 amb dades trampa, configuració de
  Pages CMS (`.pages.yml`). Vista prèvia enviada al propietari.
- **17/12/2026 · fase 3 (fonts).** Clau YouTube posada pel propietari com a
  secret `YOUTUBE_API_KEY`. Un mòdul per font, orquestrador
  `eines/actualitza.js`, miniatures locals, Action nocturna
  (`.github/workflows/actualitza.yml`). 43 proves verdes. Primera lectura
  real des del núvol de desenvolupament: OPLC 86, Ràdio Arrels 30 + 45;
  «Què fas?» i YouTube no es poden provar des d'aquí (host bloquejat, clau
  només a GitHub), GuiaCatNord no responia el 17/12 al matí. Primera
  execució de l'Action el 17/12 (fusió de la PR 1): verda, cap avís.
- **17/12/2026 · fase 4 (portal).** Pàgina `/catalunya-nord-viva/` a partir
  del prototip v4: mapa SVG dibuixat a la construcció, capes, fitxa de poble,
  previsualització, vídeo només en clicar. 47 proves verdes.
- **20/12/2026 · fase 5 (revisió).** Logotips de «Què fas?» i Mar i Muntanya
  retallats (eren minúsculs a l'Inici). Revisió de codi en dos eixos (§6),
  4 correccions amb prova trampa, 49 proves verdes. S10 verificat (inspecció de
  xarxa). Pas a pas S1/S13/S14 per al propietari (`docs/PASSOS-PROPIETARI.md`).
  El propietari reobre D-04 (carta gràfica): brief nou en espera de validació.

- **21/12/2026 · carta gràfica i segona revisió.** Maqueta «el teixit» validada
  pel propietari i integrada (D-24). Revisió del codi en tres lectures (errors,
  normes, especificació) i de l'arquitectura (§7); correccions amb prova.
  69 proves verdes. S10 tornat a verificar amb la carta nova.
- **21/12/2026 · pàgines vives.** Una pàgina per acte i per poble, «Aquesta
  setmana», compartir i calendari (D-27); el kit de difusió setmanal
  (`eines/kit-setmana.js`). 80 proves verdes. Navegador (mòbil i escriptori, 6
  pàgines): 0 errors, 0 peticions a tercers, cap desbordament.
- **23/12/2026 · el portal és la portada.** La portada passa a ser el mapa, i
  l'associació té el seu menú (D-33 a D-36). 93 proves verdes. Navegador (320,
  390, 820 i 1280 px, clar i fosc): 0 errors, 0 peticions a tercers abans del
  clic ▶, cap desbordament. Publicat a `viu.clm.cat` el mateix dia; el
  propietari hi ha comprovat que els vídeos es reprodueixen.
- **23/12/2026 · ahir, avui, demà.** Les capes del mapa en tres columnes, amb
  verbs (D-37); els formats llargs de TVallespir, amb els pòdcasts (D-38).
- **24/12/2026 · abans d'obrir als cercadors.** El propietari tria arreglar primer
  i obrir una sola vegada, a `clm.cat`. Repàs de `viu.clm.cat` seguint els enllaços
  des de la portada: s'arribava a 51 pobles de 226, alguns a 8 clics; 24 pàgines
  tenien el títol repetit; les 6 adreces d'actes passats provades deien «no
  existeix». Ara, amb les mateixes dades, tot és a 2 clics i cap títol no es
  repeteix (D-44 a D-46).

## 2. Decisions en vigor

- **D-01 · 16/12.** Web estàtic a GitHub Pages, construït cada nit per una sola
  Action. Cap servidor ni base de dades. Cost 0 €.
- **D-02 · 16/12.** Mínim privilegi: cap accés a Framer ni als recursos interns
  de l'associació. Una clau per feina, només com a secret de GitHub.
- **D-03 · 16/12.** Els 14 criteris de `docs/SEGURETAT.md`, aprovats abans del
  codi, són condició de publicació.
- **D-04 · 16/12 · substituïda per D-24.** Carta gràfica de «Què fas?» per a tot el web (decisió del
  propietari, que hi fa una excepció a la regla que la reservava a l'agenda).
- **D-05 · 16/12 · substituïda per D-37.** Capes «Avui» (agenda, actualitat, aprendre, en català)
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
- **D-10 · 16/12.** Les pàgines de l'aparador són fragments HTML a
  `web/pagines/`, pintats dins `web/plantilla.html`. ~~Només el blog passa per
  Pages CMS: és l'únic contingut que canvia sovint~~ (D-57).
- **D-11 · 16/12.** Adreces del blog sense accents (`/blog/memoria-…/`). Les
  adreces antigues de Framer redirigeixen (`content/redireccions.json`).
  L'adreça d'un article surt del nom del fitxer, normalitzat.
- **D-12 · 16/12.** La capçalera d'article només entén «clau: valor» en una
  línia (`eines/frontmatter.js`), sense segona dependència YAML. Un article
  mal fet aturava la construcció; des de D-50, s'aparta.
- **D-13 · 16/12.** Nom de l'associació en català a les pàgines catalanes; el
  nom registrat en francès, l'adreça registrada (Prats-de-Mollo-la-Preste),
  RNA i SIREN només al peu.
- **D-14 · 17/12.** Poble segons la font: municipi o coordenades de la font
  → «font»; deduït d'un text (títol, descripció) → «proposat», a validar.
- **D-15 · 17/12.** Les dades viuen entre nits a la memòria cau de l'Action,
  no al dipòsit: l'Action no té dret d'escriptura al codi (S3).
- **D-16 · 17/12 · substituïda per D-55.** Pòdcasts de Ràdio Arrels: cada nit les 3 primeres pàgines
  (45), acumulades amb les anteriors; no es recorren les 228 pàgines.
- **D-17 · 17/12.** S11: «Memòria» es publica com a «Memòria N», amb l'enllaç
  curt `/podcast/<núm>`, fins a l'acord escrit de Ràdio Arrels
  (`MEMORIA_AMB_NOMS` a `fonts-dades/radioarrels.js`).
- **D-18 · 17/12.** ~~«Què fas?» repeteix ids (33 classes d'Òmnium) o en deixa de
  buits: el mòdul hi afegeix una empremta estable del títol i el municipi~~ (D-51).
  Formes catalanes que falten a la taula de pobles: `lloc/alies.json`.

- **D-19 · 17/12.** ~~El portal és a `/catalunya-nord-viva/`, entrada pròpia al
  menú~~ (D-33). El mapa és un SVG fet a la construcció (`eines/portal.js`); el navegador
  només hi posa els cercles i la fitxa (`web/portal.js`, sense `innerHTML`).
- **D-20 · 17/12.** Miniatures: 4 baixades alhora; un origen que falla 3 cops
  seguits es deixa per a la nit següent (GuiaCatNord mut el 17/12 hauria
  allargat la nit més de 40 minuts).
- **D-21 · 20/12.** Al portal, un acte de «Què fas?» només surt si té poble, o
  a «Properes activitats» si té imatge, no és periòdic i dura 5 dies o menys.
  La resta queda a `agenda.clm.cat`. Publicació (repositori públic, DNS) en
  espera: el propietari no té pressa.
- **D-22 · 20/12 · codi tret, D-56.** OPLC (escoles, noms i gentilicis) en espera fins a l'acord
  escrit: no es llegeix ni es publica, i les dades desades s'esborren
  (`OPLC_EN_ESPERA` a `fonts-dades/index.js`). GuiaCatNord i Singlantana
  Sound: D-29.
- **D-23 · 20/12.** «Memòria» porta la imatge del programa (Berenguer Ballester,
  `/programa/memoria` de Ràdio Arrels); un pòdcast sense imatge porta un
  micròfon.
- **D-24 · 21/12.** Carta gràfica pròpia de CLM, «el teixit», validada pel
  propietari (maqueta v2). Substitueix D-04. Fons blanc, franges de la tela
  catalana, Young Serif + Figtree + Caveat Brush, icones de les xarxes (Simple
  Icons), pantalles que passen soles a Mar i Muntanya i Què fas? (captures del
  20/12). «Què fas?» conserva la seva carta al seu propi web.
  Tres retocs de llegibilitat aprovats el mateix dia: noms de poble de Mar i
  Muntanya més foscos, mapa del portal blau nit en tema fosc, francès sempre en
  cursiva.
- **D-25 · 21/12.** Les capes del portal es defineixen en un sol lloc,
  `web/capes.json`. Un element d'una font sense secció a la seva capa és un
  error de lectura d'aquella font, no un element invisible.
- **D-26 · 21/12.** Una fitxa per font a `fonts-dades/index.js` (espera, crèdit,
  servidors d'imatges). Una pàgina i el seu lloc al menú, a `web/pagines.json`.
  Què mostra el portal, a `web/portal-regles.js`, provat sense navegador.
- **D-27 · 21/12 (proposta; en vigor si el propietari fusiona la PR).** El que es
  comparteix és un acte, un poble o una setmana, no «una agenda»: cada un té la
  seva adreça i la seva imatge a WhatsApp i Facebook. ~~La portada s'obre amb la
  setmana~~ (D-33). L'edició es tria a `content/setmana.json` (5 actes, un perquè en una
  frase); si ningú no la fa, la tria automàtica omple la pàgina. Vida del país
  primer, 2 actes per comarca com a màxim. La raó: 282 dels 321 actes vénen del
  flux turístic (21/12) i, sense tria, les entitats no s'hi veuen.
  Les pàgines són en aquest web i no a «Què fas?», que les té descartades.
- **D-28 · 21/12.** Primer en un subdomini, `viu.clm.cat`; `clm.cat` continua a
  Framer (decisió del propietari; el nom del subdomini és una proposta). Les
  pàgines que es comparteixen no serveixen de res mentre no siguin públiques.
  L'adreça és en un sol lloc, `eines/adreca.js`. En passar a `clm.cat`, els
  enllaços ja enviats s'han de redirigir des del DNS.
- **D-29 · 22/12.** `viu.clm.cat` és una mostra per ensenyar als socis: no
  s'enllaça enlloc i demana no sortir als cercadors (`CERCADORS: false` a
  `eines/adreca.js`; sense sitemap). GuiaCatNord i Singlantana Sound decidiran
  sobre el web fet. Si un diu que no: `espera: true` a `fonts-dades/index.js`.
  Es torna a `true` quan el web s'obri de debò al públic (propietari, 22/12).
- **D-30 · 22/12.** Sense frase d'introducció sota el títol de «Catalunya Nord
  viva» ni d'«Aquesta setmana» (propietari). La de l'edició queda per al post.
- **D-31 · 22/12.** El web escriu «Catalunya del Nord», i el portal es diu
  «Catalunya del Nord viva» (propietari). No es toquen els noms propis (Òmnium
  Cultural Catalunya Nord), els textos de les fonts, els articles del blog ni
  l'adreça `/catalunya-nord-viva/`. En francès, «Catalogne Nord».
- **D-32 · 22/12.** Un article del blog amb data futura es comprova però no surt:
  la construcció de cada nit el publica quan arriba el dia. El fitxer es pot
  llegir abans al repositori, que és públic.
- **D-33 · 23/12.** El portal és la portada (propietari): és el projecte que
  reuneix els altres i el que fa venir gent. S'obre amb «Cultures, Llengües i
  Memòries», sense «del Vallespir» ni el logotip de TVallespir; el nom legal
  sencer queda al peu, a L'associació i a Qui sem?. La setmana surt de la portada
  i conserva la seva pàgina. `/catalunya-nord-viva/` redirigeix a `/` (un poble
  escrit a l'adreça, `#66049`, s'hi perd). Sota el mapa, una fila per flux, i
  les notícies de l'associació hi entren com un flux més (`eines/portada.js`).
- **D-34 · 23/12.** Menú (propietari): Portal, Aquesta setmana, Els nostres
  projectes (Què fas?, TVallespir, Mar i Muntanya), La nostra associació
  (L'associació, Blog, Qui sem?). Temàtiques, publicacions i col·laboracions
  passen de la portada a `/associacio/`, sense canviar-ne cap text. Tot surt de
  «menu» a `web/pagines.json`, també el peu; una adreça que no és cap pàgina
  atura la construcció.
- **D-35 · 23/12.** Els vídeos de TVallespir, actius al mapa per defecte: són un
  dels fluxos propis que el portal ha de portar. Els llargs: D-38.
- **D-36 · 23/12.** Sense la
  tria de la setmana, la portada s'obria amb el flux turístic (una donació de
  sang, una *murder party*). A «Properes activitats», la vida del país dels set
  dies que vénen va primer; després, tot per ordre de data (`delPais` a
  `web/portal-regles.js`, els mateixos mots que la tria de la setmana).
- **D-37 · 23/12.** Les capes del mapa es llegeixen d'ahir a demà (propietari).
  Ahir: Pòdcasts i Música, inactives per defecte. Avui: Espiar (els vídeos;
  «espiar» és mirar en rossellonès), Escoltar (les notícies de Ràdio Arrels) i
  Aprendre. Demà: Gaudir (l'agenda) i Comprar (els comerços que atenen en
  català). El sentit, segons el propietari: el català s'aprèn avui, i comprar en
  català és un pla per a demà. El francès, sota cada nom, perquè els verbs no
  s'endevinen. Al telèfon, els botons van sota el mapa. Substitueix D-05. Els
  noms i les columnes, a `web/capes.json`; les claus (`agenda`, `memoria`…) no
  canvien, perquè són a les adreces.
- **D-38 · 23/12.** Els formats llargs de TVallespir van a Pòdcasts, a Ahir
  (propietari). Llarg vol dir més de 3 minuts, el màxim d'un Short de YouTube:
  el 23/12 n'hi ha 3 de 56, de 15 a 23 minuts. La llista de «Tota Catalunya del
  Nord» porta ara també el que té poble (abans només es veia al cercle): si no,
  «Pòdcasts» no n'hauria ensenyat cap. A «Per mirar» i a la pàgina de
  TVallespir hi surten tots, curts i llargs.
- **D-39 · 23/12.** La icona de la pestanya torna a ser la muntanya de TVallespir
  (propietari): les franges de la tela no s'hi llegeixen. El logotip continua
  fora de la capçalera (D-33).
- **D-40 · 23/12.** «Escoltar» es queda (propietari): 28 de les 30 notícies de
  Ràdio Arrels porten el reportatge dins la pàgina, 27 a Spotify i una a iVoox.
  La finestra del portal el fa sonar amb un botó ▶, i per això S5 permet també
  els marcs d'`open.spotify.com`. Spotify només es carrega després del clic; un
  cop carregat, pot posar les seves galetes. El flux RSS no porta l'àudio:
  cada nit es llegeixen les 30 pàgines, de cinc en cinc. iVoox queda fora per
  no obrir el web a un altre servidor per una sola notícia: s'escolta a la font.
- **D-41 · 23/12.** On és cada contingut (propietari: «Un sol català, mil sabors»
  sortia a Passà i és a Sant Cebrià). Causes: el verb «passa» es llegia com el
  poble Passà; «Sant Cebrià» no era a la taula; els crèdits i els títols de
  cançons comptaven com a lloc. Ara:
  un nom de lloc ha de portar majúscula; mana on passa la cosa («a Ceret») i no
  el primer poble citat; si és a la Vajol, a Rabós o a Girona, cap poble
  (`lloc/fora.json`). A TVallespir mana l'etiqueta (#SantCebriàDeRosselló): una
  etiqueta de poble a cada vídeo basta perquè caigui bé. A Ràdio Arrels, el
  poble o la comarca que marca la redacció. A Singlantana, només el camp «Lloc»
  o «Concert a…», i si almenys un de cada quatre vídeos de la llista hi és.
  Val més cap poble que un de fals. Els casos que el text no resol són a
  `lloc/validacions.json`, amb la font de cada un a la PR; fusionar-la els
  confirma (S12).
- **D-42 · 23/12.** El propietari corregeix D-41: una cançó que parla d'un poble
  serveix per situar-la, perquè si no tot cau on hi ha l'estudi. Cada cançó (o
  concert, o conversa) de Singlantana que diu un poble al títol té el seu
  element en aquest poble; les versions curtes i per parts no es repeteixen. La
  fitxa de l'artista, per ordre: on va cantar, el poble que canta, l'estudi dels
  crèdits (`lloc/estudis.json`), i si no, cap. A Ràdio Arrels, quan res no diu
  el lloc, l'estudi: Prada per al Conflent, el Soler per a tot el país. No hi
  van els fets de fora, ni els d'una altra comarca, ni «Memòria». S'hi afegeixen
  senceres tres sèries: Vilatges del Conflent, Pobles abandonats del Conflent
  (les dues amb botó d'escolta) i Rutes amb història. «El Piló
  d'en Gil» és a Illa (propietari).
  «Memòria»: el poble que l'entrevistador diu en començar («Soc a Ceret, a casa
  de…»), escoltat als 45 episodis i posat a `lloc/validacions.json`, sense cap
  nom de persona (S11).
- **26/12/2026 · la porta.** Revisió de l'arquitectura després de les PR 9 a 14. El
  primer punt, aplicat: un sol element dolent podia aturar tota la publicació o
  callar tota una font (D-47). Provat amb les dades del dia: les 530 pàgines
  surten idèntiques. I amb 200 nits simulades on 4 elements de cada 10 porten
  camps trencats: totes es publiquen.
- **D-43 · 23/12.** Vist al web amb tots els vídeos (de 65 cançons a 230): els
  talls d'un concert omplien el poble on es va fer. Ara un concert és un sol
  element, el vídeo sencer si hi és, i una cançó també, encara que es repeteixi
  en quatre concerts. «Fulla de tardor» no és Fullà, ni Alà Taurinyà, Taurinyà.
- **D-44 · 24/12.** El mapa no porta enllaços: quatre pàgines de llista posen tot
  el portal a l'abast de qui no el veu (`eines/llistes.js`). `/pobles/`,
  `/activitats/`, `/cursos-de-catala/` i, tota en francès, `/fr/cours-de-catalan/`.
  Són al peu de cada pàgina; el menú de dalt no canvia (D-34). A `/activitats/`
  hi ha també els actes periòdics o sense imatge: D-21 val per al mapa i la
  portada. Els 168 comerços de GuiaCatNord no tenen llista fins que la
  Plataforma per la Llengua hi estigui d'acord. La portada diu qui som en dades
  schema.org (`eines/identitat.js`), i `robots.txt` només s'escriu quan
  `CERCADORS` és `true`.
- **D-45 · 24/12.** Un acte acabat conserva la pàgina un any, amb «Ja ha passat»,
  sense cartell, calendari ni botons d'enviar; no surt ni al mapa, ni a les
  llistes, ni al sitemap. Viu a `dades/passats.json`, a la memòria cau de
  l'Action: si es perd, es perden aquestes pàgines i prou. Un acte que la font
  treu abans del seu dia no s'hi guarda. Per esborrar-ne un (S11):
  `lloc/retirats.json`. Un poble sense cap contingut continua tenint pàgina i
  enllaç, però demana als cercadors que no la guardin fins que en tingui.
- **D-46 · 24/12.** Noms de poble: `lloc/noms.json` corregeix els que la taula de
  «Què fas?» portava només en francès (Villeneuve-la-Rivière, Saleilles…) o només
  en català (Ceret, sense Céret). Francès: IGN. Català: Institut d'Estudis
  Catalans (apèndix de municipis, 2019) i UPF. L'adreça vella porta a la nova. On les
  fonts no van d'acord, tria del propietari (24/12): la Torre d'Elna (IEC: la
  Torre del Bisbe), Taulís (UPF: Teulís, que a la taula ja és Théza), i es queden
  com eren Rodès, Real, Sansa i Valmanya.
- **D-47 · 26/12.** «Mai una lectura a mitges» es reobre (propietari): un element
  dolent s'aparta i la resta es publica. Comprovat abans: un acte del
  «2026-12-32», mig emoji en un títol, un id massa llarg o dos ids amb la mateixa
  adreça aturaven la construcció, també la nit següent; un títol buit, una hora
  escrita com a número o dues sessions el mateix dia deixaven «Què fas?» sencera
  sense actualitzar; i una lectura d'1 acte en lloc de 250 s'acceptava. Ara tot
  passa per la porta (`eines/porta.js`; les regles, a `docs/ESQUEMA.md`).
  Decidit pel propietari: una font que perd més de la meitat es reté tres nits i
  després s'accepta; els apartats, al resum de cada execució, i correu només quan
  es reté una font; un pòdcast que sembla de «Memòria» es publica sense el nom, i
  un sense nom de programa s'aparta. Dues sessions del mateix espectacle el mateix
  dia surten totes dues: la primera conserva l'id de sempre.
- **D-48 · 26/12.** El control dels workflows (S3, S4) deixa de buscar errors
  coneguts i passa a ser una llista tancada: un comentari, unes cometes o una
  altra manera d'escriure el mateix el deixaven passar.
- **D-49 · 26/12.** El codi i el contingut es jutgen per separat (propietari). Les
  proves (`proves/`) fan servir articles de mostra; el web de debò el mira
  `eines/revisa-web.js`, un cop construït. Abans, un article correcte podia aturar
  cada publicació: només calia la paraula «continuitat» o un enllaç a un acte
  nostre. Les proves i la revisió corren també a cada pull request
  (`.github/workflows/proves.yml`), sense cap secret i sense publicar res.
- **D-50 · 26/12.** Un article mal fet s'aparta i la resta es publica (propietari;
  reobre D-12). Quin fitxer i per què: al resum de l'execució, i GitHub n'envia el
  correu després de publicar. Un article ja publicat que s'espatlla desapareix del
  web fins que es corregeix: el propietari ho sap. Un enllaç mort o una imatge que
  falta tampoc no atura la nit, i s'avisa igual; S5 i S7 sí que l'aturen. A la pull
  request tot això fa fallar la prova (`--estricte`).
- **D-51 · 26/12.** L'id d'un acte surt de l'acte mateix: el de «Què fas?» i el
  codi del poble (`2026-12-30-rifa-66049`). Substitueix D-18, que hi afegia una
  empremta només mentre dos actes compartien l'id: quan n'arribava un d'igual,
  l'id canviava, i amb ell l'adreça enviada, la retirada (S11) i la tria de la
  setmana. Va passar el 21/12 amb dos actes de Cap d'Any. No s'hi posa el títol,
  perquè corregir-ne una falta mouria l'adreça. Mateix id i mateix poble: el
  primer que va entrar a «Què fas?» (`data_entrada`) conserva el seu, i els altres
  porten una empremta. Els ids d'abans es continuen reconeixent (`abans`), i les
  adreces velles porten a la nova. Límit: si a «Què fas?» es canvia el poble d'un
  acte, o el títol o el dia en refan l'id, és un acte nou per al web. La cura de
  debò és un id únic i fix a «Què fas?».
- **D-52 · 26/12.** Una nit diu ella mateixa si està bé (`eines/salut.js`). Abans,
  una font podia callar tres setmanes amb totes les nits en verd. Ara GitHub
  n'envia un correu, sempre després de publicar, si: una font fa tres dies que no
  s'ha pogut llegir, o no s'ha llegit mai; una font és retinguda (D-47); s'ha
  perdut la memòria d'altres nits; o fa 45 dies que el repositori no canvia (als
  60, GitHub atura les nits d'un repositori públic). El correu arriba cada nit
  fins que es resol. Els elements apartats, només al resum, com va triar el
  propietari. Descartat: un «senyal de vida» automàtic cada mes, que demanaria
  donar a l'Action dret d'escriptura (S3). Límit: si les nits s'aturen del tot, no
  hi ha res que ho digui; ni si «Què fas?» contesta però ja no hi entra cap acte.
- **D-53 · 26/12.** Quan s'acaba un acte ho decideix un sol fitxer,
  `web/calendari.js`, a la construcció i al navegador. Abans ho deien vuit, i el mapa
  no ho mirava: com que la nit arriba cap a les deu del matí, fins llavors comptava
  els actes d'ahir. Ara el mapa els treu en el moment de la visita. «Avui» és el dia
  de Perpinyà, no el del servidor ni el del visitant. Límit: les pàgines fetes a la
  nit (`/activitats/`, `/setmana/`, les de cada poble i cada acte) encara esperen la
  publicació del matí.
- **D-54 · 26/12.** La tria del poble es queda a cada font. La revisió proposava
  un sol mòdul que tornés a situar cada nit també els pòdcasts desats. Comprovat: les
  99 fitxes de Ràdio Arrels es tornen a llegir totes cada nit, cap ve només de
  l'arxiu, i `lloc/validacions.json` ja arriba a tot. Es reobre si un pòdcast que no
  és de cap sèrie ni de «Memòria» queda a l'arxiu amb un poble dolent que una regla
  nova hauria corregit, o si entra una font nova amb regles pròpies. De passada:
  «Corbera la Cabana» és Corbera les Cabanes, no Corbera (`lloc/alies.json`).
- **D-55 · 26/12.** Revisió de seguretat i de simplicitat abans d'ensenyar més el web
  (el propietari accepta perdre funcions si això redueix l'exposició). Atacat amb
  dades hostils: cap text d'una font no arriba a executar res. El que fallava:
  - un sol camp de mig mega ple de `<` encallava la nit, i cada nit següent
    (`textPla` ara mira 20.000 caràcters com a màxim);
  - un JSON mal fet deixava un tros de la font al registre públic (S11);
  - cap límit per dalt: 12.000 actes feien un web de 188 MB, i un flux RSS inflat,
    milers de lectures a Ràdio Arrels. Ara, 1.500 elements per font i 60 per pàgina;
  - un acte amb un camp impossible callava tot «Què fas?»;
  - una adreça podia redirigir a qualsevol lloc, amb la clau de YouTube a la
    capçalera. Ara una redirecció és un error, i la font conserva el que tenia;
  - els cartells es podien baixar de qualsevol compte de Cloudinary: ara només del nostre;
  - un acte a Llívia es perdia sencer: ara surt sense poble;
  - una pàgina de Ràdio Arrels o de GuiaCatNord feta expressament podia encallar la
    lectura: les expressions ja no tornen enrere, i una pàgina de Ràdio Arrels de més
    de 500 kB no es llegeix (la més grossa en fa 50).
  Pòdcasts: es deixa d'acumular (D-16) i de llegir `/podcasts`. Només «Memòria» (les 5
  primeres pàgines) i les tres sèries (D-42): un programa que no és a la llista s'aparta,
  i el que Ràdio Arrels esborra desapareix. Amb les dades del dia no es perd res; més
  endavant, cada episodi nou de «Memòria» en farà sortir el més antic dels 50. Si la
  pàgina d'un programa canvia i no se n'entén cap capítol, la font falla i es queda
  el d'ahir (S9): sense això, «Memòria» desapareixeria sense cap avís.
  Límit acceptat: es mira que una imatge ho sigui i que no passi de 800 kB, però no
  quants píxels fa. Una de feta expressament per una font assaltada podria alentir un
  telèfon; no pot executar res. Llegir-ho demanaria més codi que el risc que treu.
  Un vídeo retirat de Singlantana ja no deixa el títol a la fitxa de l'artista.
- **D-58 · 27/12.** Pàgina de mencions legals (`web/pagines/mencions-legals.html`), amb
  enllaç al peu: editor, director de la publicació, allotjador, origen dels continguts,
  com demanar una retirada, dades personals, i els reproductors de YouTube i de Spotify.
  Perquè una retirada es pugui fer de seguida sense perdre l'acte, `lloc/retirats.json`
  té una segona llista, `sense_imatge`: el contingut surt i la imatge no. La mateixa
  imatge s'ha de treure també de «Què fas?» (allà, `cartells-retirats.js`).
- **D-59 · 27/12.** Una foto de Pyrénées-Orientales Tourisme només surt amb l'autor
  (propietari). «Què fas?» diu quins cartells es poden ensenyar i amb quin crèdit
  (`credits-cartells.json`, allà D-30), i `fonts-dades/quefas.js` el llegeix amb
  l'agenda: si no arriba, la font falla i es queda el d'ahir (S9). El crèdit surt a la
  targeta, a la finestra, a la pàgina de l'acte i al text del kit de la setmana. La
  resta d'actes surten sense foto, i a «Properes activitats» també (D-21 demana
  imatge: s'hi val la que tenim i no ensenyem). El dia de fer-ho, amb foto i crèdit, 24 dels
  actes de «Què fas?»; amb el cartell de l'entitat, 39. La foto torna sola quan DATAtourisme en dona l'autor.
- **D-60 · 27/12.** Un acte sense foto porta la icona de la seva categoria, la mateixa que
  a «Què fas?», en lloc de l'estrella (propietari). Els dibuixos són a
  `web/icones.js`, i no en un fitxer SVG: S5 no en deixa publicar cap. Un acte
  sense categoria, o d'una de nova, porta un calendari, com allà.
- **D-56 · 26/12.** El codi de l'OPLC es treu (escoles, noms i gentilicis): no s'havia
  publicat mai (D-22) i calia mantenir-lo. Si un dia hi ha l'acord escrit, és a
  l'historial: `git show edb8787:fonts-dades/oplc.js` i `kml.js`. «espera: true» continua
  sent l'interruptor de qualsevol altra font (D-29).
- **D-57 · 27/12.** Es renuncia a Pages CMS (propietari). Demanava permís per escriure
  a tot el repositori, i el que arriba a `main` es publica: era una porta més per
  protegir, només per estalviar una pull request per article. No s'havia connectat
  mai. Els articles es continuen escrivint a `content/blog/`, per pull request; els
  camps són a la capçalera d'`eines/frontmatter.js`.

- **D-61 · 28/12.** Correccions després de fer provar el web a un visitant extern.
  *La setmana*: comença sempre avui, encara que l'edició sigui d'abans; no recomana cap curs
  que no es faci aquests set dies (`lloc/vacances.json`, que cal allargar cada estiu) ni
  cap notícia que anunciï «aquest dissabte» quan ja ha passat. Si dubta, ho ensenya.
  *El mapa*: el camp de cerca diu sempre el poble que es veu; una cerca sense resposta
  tanca el poble d'abans; cada poble obert és un pas enrere del navegador; l'adreça
  guarda també les capes (`#66049.agenda.musica`, a `web/portal-regles.js`); amb el
  teclat es poden saltar els 226 pobles. *Un acte*: el fitxer de calendari ja no
  s'inventa dues hores de durada, perquè cap font no diu quan s'acaba.
- **D-62 · 29/12.** El post de la setmana diu qui organitza cada acte i n'esmenta el compte
  d'Instagram, perquè les entitats descobreixin l'agenda (propietari). Per no semblar correu
  brossa: només qui organitza l'acte, només un compte comprovat, un sol cop per post. Sense
  compte comprovat, el nom sol. El kit ja no porta missatges privats per a les entitats.

## 3. Fonts: el que se'n sap

- **Què fas?**: `events.json` públic, camp `municipi` en català; 0 actes sense
  poble amb la taula de pobles (16/12).
- **OPLC**: dues cartes Google My Maps, KML a
  `https://www.google.com/maps/d/kml?mid=<id>&forcekml=1`. Reutilització pendent
  d'acord.
- **GuiaCatNord** (la porta Plataforma per la Llengua): WordPress + Toolset
  Maps, sense exportació; 168 establiments als marcadors de la portada. Imatges
  majoritàriament 2018–2022. Reutilització pendent d'acord.
- **Ràdio Arrels**: CMS propi; `/rss` = 30 darreres notícies (sense pòdcasts);
  `/podcasts`, `/programa/<slug>`; ids seqüencials. Autoritza la reutilització.
  Falta la taula dels 239 episodis de «Memòria» (persona, poble).
- **YouTube**: el flux RSS dona només 15 vídeos; cal l'API (clau). TVallespir
  `UCkAyRT870EK8bp9t7s8oHkA`; Singlantana Sound `UCoyHlnVLHwinxloPSnDTn2Q`
  (~1.673 vídeos, llistes = artistes).
- **Acadèmia de Montpeller** (carta qgis2web de llengües vives): el servidor
  talla les connexions des del núvol; cal el dossier `data` per una altra via.

## 4. Aparador: punts revisats pel propietari (16/12, aplicats el 17/12)

El 17/12 el propietari va aprovar totes les correccions: dates 2025-12-06 i
2024-11-02 (dia i mes invertits a Framer), «Dos anys», «Lluny», nom canònic del
CCCV i «Ceret» a la Mémoire, nom català a les pàgines, subtítols francesos.
Punts inicials:

- Dates d'articles dubtoses, conservades tal com eren a Framer: «Le CCCV passe
  sur les ondes» (12/06/2025, però l'enllaç de L'Indépendant és del
  06/12/2025); «TVallespir, un mitjà col·laboratiu a Instagram» (11/02/2024,
  abans del començament de TVallespir, maig 2024).
- «TVallespir s'integra a Escat Mèdia» diu «Fa tres anys»; TVallespir va
  començar el maig del 2024.
- Mémoire 2024-2025 (fr): «Centre Culturel Catalan du Vallespir» (forma
  canònica: Centre Cultural Català del Vallespir) i «Céret» (Ceret).
- «Luny de veure-ho» (Escat Mèdia): probablement «Lluny».
- Una imatge dins «Política municipal… Part 2» no s'havia pujat mai a Framer
  (marcador d'error): suprimida.
- Logotip de «La Padrina de l'Empordà» = el de Contraban a Framer.
- Traduccions franceses dels títols de secció: proposades, per revisar.

## 5. S11 · Camps publicats per font

El 20/12 el propietari ha revisat les fitxes (captures) de «Què fas?»,
GuiaCatNord i Ràdio Arrels: correctes. OPLC en espera (D-22). TVallespir i
Singlantana no s'han pogut mostrar des del núvol (YouTube).

Res més que el que la font ja publica. `imatge` és sempre una miniatura local.

| Font | Capa | Camps publicats | Dades de persones |
| --- | --- | --- | --- |
| Què fas? | agenda, aprendre | títol, dates, hora, periodicitat, categoria, lloc, descripció ca/fr, enllaç, imatge, poble o comarca | les que l'organitzador hi ha escrit |
| GuiaCatNord | en català | nom del comerç, sector, nivell de català, adreça, enllaç, imatge, poble | nom del comerç (sovint el del titular) |
| Ràdio Arrels | actualitat | títol, data, resum, enllaç, imatge, poble proposat | les de la notícia publicada |
| Ràdio Arrels | pòdcasts | títol, programa, data, enllaç curt, imatge del programa (D-23) | «Memòria»: cap nom (D-17) |
| TVallespir | memòria, pòdcasts | títol, data, **descripció sencera del vídeo**, enllaç, imatge, poble proposat | noms citats a la descripció (canal propi) |
| Singlantana Sound | música | nom de la llista (artista), nombre de vídeos, enllaç, imatge, poble proposat | nom artístic |

## 6. Revisió de codi, fase 5 (20/12)

Des del primer commit fins a `54604e2`, en dos eixos separats.

**Normes (CLAUDE.md, SEGURETAT.md).** Cap infracció dura: res d'`innerHTML`,
totes les interpolacions escapades, cap recurs de tercers, una sola dependència
fixada. Corregit en aquesta revisió:
- YouTube: arribar a `MAX_PAGINES` tornava una llista a mitges; ara és un error.
- S11: un títol de «Memòria» sense dos punts hauria publicat el nom; ara «Memòria».
- S12: `validacions.json` acceptava qualsevol codi; ara només `66xxx`.

**Especificació (D-01…D-20, ESQUEMA).** Corregit: Singlantana llegia també
«enregistrada a …» a tota la descripció, contra D-08 (el peu d'Elna podia
comptar). Queda el títol del vídeo com a segon recurs. Obert:
- ~~Un acte de «Què fas?» sense poble, sense imatge o periòdic no surt enlloc
  del portal~~: el propietari ho vol així (D-21).
- ~~D-18: el sufix d'empremta només s'afegeix mentre l'id és repetit; quan els
  repetits caduquen, l'id del que queda canvia.~~ Corregit el 26/12 (D-51).
- D-20: amb 4 baixades alhora, un origen mort pot rebre fins a ~6 intents, no 3.
- Imatges: una redirecció pot portar a un altre host https (els bytes es
  comproven igualment).

**Arquitectura (propostes, cap refosa).** Criteri: el propietari ho ha de poder
reparar sol.
1. La llista de capes viu en 3 llocs (`comu.js`, `web/portal.js` ×2) i a
   ESQUEMA: un sol `capes.json` llegit per la construcció i injectat a la pàgina.
2. Dues comprovacions `https:` diferents (`text.js`, `web/portal.js`) i la
   mateixa expressió d'imatge dues vegades: la construcció ja filtra (S7); el
   navegador pot quedar com a segona barrera, però amb el mateix codi comentat.
3. `eines/portal.js` endevina el nom francès amb una expressió regular: millor
   una columna explícita a la taula de pobles.
4. El text `'Què fas?'` decideix la presentació a `web/portal.js`: millor la capa.
5. Els mòduls de `fonts-dades/` no tenen la mateixa forma (`nom` a tres, no a
   dos): una forma única `{ nom, llegeix }` faria d'una font nova un fitxer i una
   línia a `actualitza.js`.
6. `llegeixJson` duplicat (`actualitza.js`, `eines/portal.js`); `dins`/`dinsDe`.

## 7. Segona revisió, 21/12 (carta gràfica inclosa)

**Corregit, amb prova que fallava abans:**
- S11: un nom de «Memòria» desat a la memòria cau abans del 20/12 s'hauria
  continuat publicant (els pòdcasts s'acumulen); i un títol «Nom: tema» deixava
  passar el nom. `amagaNoms` s'aplica ara a tot, llegit avui o desat.
- Un codi mal escrit a `validacions.json` aturava tota la nit; ara avisa i
  l'element es queda «a validar».
- Una font que sortia de l'espera continuava constant «en espera» als registres.
- Nom francès de Matemale (sortia «Matemala»).

**Corregit a l'estil, verificat al navegador:** pàgines impreses o en PDF gairebé
buides (l'animació d'entrada les deixava transparents); títols `####` d'un
article amb una altra lletra; captures de pantalla tallades per a qui té les
animacions desactivades; regles CSS que no feia servir ningú.

**Arquitectura.** Aplicat tot el que es proposava: §6.1, §6.3 i §6.4 (D-25),
§6.5 i les quatre propostes d'aquesta revisió (D-26 i `docs/CAPTURES.md`).
Descartat: ajuntar `llegeixJson` o `dins`/`dinsDe` (només mou codi), i les icones
de les xarxes repetides al peu i a TVallespir (dues còpies d'HTML simple).

**Límit conegut.** 76 pobles surten amb el mateix nom en francès que en català
(«Ceret»): la taula de «Què fas?» només en porta un. Corregit aquí el 24/12
(D-46); a «Què fas?» encara s'ha de fer.
