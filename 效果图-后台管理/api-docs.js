(function () {
  var tabs = document.querySelectorAll('[data-api-tab]');
  var panels = document.querySelectorAll('[data-api-panel]');
  if (!tabs.length) return;

  function showTab(name) {
    tabs.forEach(function (tab) {
      var active = tab.getAttribute('data-api-tab') === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-api-panel') !== name;
    });
    if (location.hash !== '#api-' + name) {
      history.replaceState(null, '', '#api-' + name);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      showTab(tab.getAttribute('data-api-tab'));
    });
  });

  var hash = (location.hash || '').replace('#api-', '');
  var valid = ['mp', 'app', 'web', 'common', 'admin'];
  showTab(valid.indexOf(hash) >= 0 ? hash : 'mp');
})();
