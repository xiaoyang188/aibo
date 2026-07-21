/**
 * 我的订单：全部 / 待装机 / 已装机 Tab 切换
 */
(function () {
  'use strict';

  var tabs = document.getElementById('orderTabs');
  var list = document.getElementById('orderList');
  var empty = document.getElementById('orderEmpty');
  if (!tabs || !list) return;

  var currentTab = 'all';

  function allCards() {
    return Array.prototype.slice.call(list.querySelectorAll('.order-card'));
  }

  function visibleCards() {
    return allCards().filter(function (card) {
      return !card.hidden;
    });
  }

  function updateEmpty() {
    if (!empty) return;
    var hasVisible = visibleCards().length > 0;
    empty.hidden = hasVisible;
    list.hidden = !hasVisible;
  }

  function filterTab(tab) {
    currentTab = tab;
    tabs.querySelectorAll('.order-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    allCards().forEach(function (card) {
      var status = card.dataset.status;
      card.hidden = tab !== 'all' && status !== tab;
    });
    updateEmpty();
  }

  tabs.addEventListener('click', function (e) {
    var tab = e.target.closest('.order-tab');
    if (!tab || !tab.dataset.tab || tab.dataset.tab === currentTab) return;
    filterTab(tab.dataset.tab);
  });

  filterTab('all');
})();
