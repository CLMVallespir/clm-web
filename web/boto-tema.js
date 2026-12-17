// ---------------------------------------------------------------------------
// BOTÓ DE TEMA — canvia entre clar i fosc i ho recorda (localStorage)
// El tema desat s'aplica abans de pintar, a tema.js. Aquí només hi ha el botó.
// ---------------------------------------------------------------------------

(function () {
  var boto = document.querySelector('.boto-tema');
  if (!boto) return;

  function etiqueta() {
    var fosc = document.documentElement.getAttribute('data-tema') === 'fosc';
    boto.querySelector('.tema-ca').textContent = fosc ? 'Clar' : 'Fosc';
    boto.querySelector('.tema-fr').textContent = fosc ? 'Clair' : 'Sombre';
  }

  boto.addEventListener('click', function () {
    var nou = document.documentElement.getAttribute('data-tema') === 'fosc' ? 'clar' : 'fosc';
    document.documentElement.setAttribute('data-tema', nou);
    try { localStorage.setItem('tema', nou); } catch (e) { /* sense localStorage: només dura la visita */ }
    etiqueta();
  });

  etiqueta();
})();
