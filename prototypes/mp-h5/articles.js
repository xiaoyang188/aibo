/**
 * 行业方案 / 帮助：分类 Tab 切换
 */
(function () {
  'use strict';

  var tabs = document.getElementById('articleTabs');
  var list = document.getElementById('articleList');
  var empty = document.getElementById('articleEmpty');
  if (!tabs || !list) return;

  var TAB_MAP = { industry: '行业方案', help: '帮助中心', about: '关于我们' };
  var currentTab = 'industry';

  function allCards() {
    return Array.prototype.slice.call(list.querySelectorAll('.article-card'));
  }

  function updateEmpty() {
    if (!empty) return;
    var hasVisible = allCards().some(function (card) { return !card.hidden; });
    empty.hidden = hasVisible;
    list.hidden = !hasVisible;
  }

  function filterTab(tab) {
    if (!TAB_MAP[tab]) tab = 'industry';
    currentTab = tab;
    tabs.querySelectorAll('.article-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    allCards().forEach(function (card) {
      card.hidden = card.dataset.category !== tab;
    });
    updateEmpty();
    if (history.replaceState) {
      var url = new URL(location.href);
      url.searchParams.set('tab', tab);
      history.replaceState(null, '', url.pathname + url.search);
    }
  }

  tabs.addEventListener('click', function (e) {
    var tab = e.target.closest('.article-tab');
    if (!tab || !tab.dataset.tab || tab.dataset.tab === currentTab) return;
    filterTab(tab.dataset.tab);
  });

  var initTab = 'industry';
  try {
    var params = new URLSearchParams(location.search);
    if (params.get('tab') && TAB_MAP[params.get('tab')]) {
      initTab = params.get('tab');
    }
  } catch (err) { /* ignore */ }

  filterTab(initTab);
})();
