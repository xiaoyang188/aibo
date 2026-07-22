(function () {
  var tabs = document.querySelectorAll('.page-tab[data-tab]');
  var panels = document.querySelectorAll('.ad-panel[data-panel]');
  if (!tabs.length) return;

  function showTab(name) {
    tabs.forEach(function (tab) {
      var active = tab.getAttribute('data-tab') === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute('data-panel') !== name;
    });
    if (location.hash !== '#' + name) {
      history.replaceState(null, '', '#' + name);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      showTab(tab.getAttribute('data-tab'));
    });
  });

  var initial = (location.hash || '#slots').replace('#', '');
  if (initial !== 'slots' && initial !== 'images') initial = 'slots';
  showTab(initial);

  var slotReset = document.getElementById('slotReset');
  var slotNameFilter = document.getElementById('slotNameFilter');
  if (slotReset && slotNameFilter) {
    slotReset.addEventListener('click', function () {
      slotNameFilter.value = '';
    });
  }
})();
