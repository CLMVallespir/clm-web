// MENÚ — tanca els desplegables en clicar a fora o amb Esc. S'obren sols, sense
// aquest fitxer: són <details>.
(function () {
  'use strict';
  var grups = document.querySelectorAll('.menu details');
  function tanca(menys) { grups.forEach(function (d) { if (d !== menys) d.open = false; }); }
  document.addEventListener('click', function (ev) { tanca(ev.target.closest('.menu details')); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    var obert = document.querySelector('.menu details[open]');
    if (obert) { tanca(); obert.querySelector('summary').focus(); }
  });
})();
