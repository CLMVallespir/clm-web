// COMPARTEIX — el botó «Copia l'enllaç». WhatsApp i Facebook són enllaços normals
// i funcionen sense aquest fitxer (cap script de tercers, S10).
(function () {
  'use strict';
  document.querySelectorAll('.comparteix').forEach(function (bloc) {
    var boto = bloc.querySelector('.boto-copia');
    if (!boto || !navigator.clipboard) return;
    boto.hidden = false;
    boto.addEventListener('click', function () {
      navigator.clipboard.writeText(bloc.dataset.text + '\n' + bloc.dataset.url).then(function () {
        boto.textContent = 'Copiat ✓';
      });
    });
  });
})();
