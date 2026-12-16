# Criteris de seguretat — condició de publicació

Aprovats pel propietari el 16/12/2026, **abans d'escriure el codi**. El web no
passa a `clm.cat` fins que els 14 criteris estan verificats, amb la prova al
costat de cadascun. La revisió final (revisió de seguretat i revisió de codi)
es fa contra aquesta llista i el resultat es registra a `NOTES.md`.

| Núm. | Criteri | Com es verifica | Estat |
| --- | --- | --- | --- |
| S1 | Cap secret al repositori ni al navegador: les claus només viuen als secrets de GitHub Actions | Secret scanning i push protection actius; cerca al codi publicat | pendent |
| S2 | Cada clau serveix per a una sola feina: la clau YouTube, limitada a YouTube Data API v3, lectura | Captura de la configuració de Google Cloud | pendent |
| S3 | Drets mínims de l'Action: lectura del repositori, escriptura a Pages, res més | Relectura dels workflows | pendent |
| S4 | Les actions de GitHub fixades per empremta (SHA), no per etiqueta | `eines/verifica-workflows.js` | pendent |
| S5 | Política de seguretat del contingut estricta: scripts, estils i imatges del mateix web; marcs només `youtube-nocookie.com` | Prova sobre la capçalera; cap recurs extern en obrir la pàgina | pendent |
| S6 | Tot text d'una font es pinta com a text, mai com a HTML | Proves amb dades trampa (`<script>`, `onerror=`) a cada mòdul | pendent |
| S7 | Només enllaços `https:` | Proves amb `javascript:`, `data:` i `http:` | pendent |
| S8 | Cada font es llegeix amb mida màxima, temps màxim i esquema verificat | Proves amb resposta massa llarga, lenta o mal formada | pendent |
| S9 | Una font que falla conserva les últimes dades bones i no atura la publicació | Prova que simula una font fora de línia | pendent |
| S10 | Cap rastrejador, cap galeta, cap petició a tercers sense clic; un vídeo de YouTube només es carrega en clicar | Inspecció de xarxa d'una visita | pendent |
| S11 | Dades personals: només el que les fonts ja publiquen; noms d'informants de «Memòria» només amb l'acord de Ràdio Arrels | Llista de camps publicats, revisada pel propietari | pendent |
| S12 | Un poble proposat automàticament porta «a validar» fins que una persona el confirma a `lloc/validacions.json` | Prova sobre el fitxer de validació | pendent |
| S13 | L'edició del blog (Pages CMS) només per a comptes GitHub nomenats, amb doble autenticació obligatòria | Configuració del compte i del repositori | pendent |
| S14 | Domini protegit: bloqueig al registrador, domini verificat a GitHub Pages, HTTPS obligatori | Captura de la configuració | pendent |
