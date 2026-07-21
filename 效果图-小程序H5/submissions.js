/**
 * 我的提交：全部 / 待跟进 / 已签合同 Tab 切换
 */
(function () {
  'use strict';

  var tabs = document.getElementById('subTabs');
  var list = document.getElementById('subList');
  var empty = document.getElementById('subEmpty');
  if (!tabs || !list) return;

  var TAB_MAP = { all: '全部', waiting: '待跟进', signed: '已签合同' };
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
    var label = TAB_MAP[currentTab] || '';
    var tip = empty.querySelector('[data-empty-tip]');
    if (tip) {
      tip.textContent = currentTab === 'all'
        ? '暂无提交记录'
        : '暂无「' + label + '」的提交';
    }
  }

  function filterTab(tab) {
    if (!TAB_MAP[tab]) tab = 'all';
    currentTab = tab;
    tabs.querySelectorAll('.order-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    allCards().forEach(function (card) {
      var status = card.dataset.status;
      card.hidden = tab !== 'all' && status !== tab;
    });
    updateEmpty();
    if (history.replaceState) {
      var url = new URL(location.href);
      if (tab === 'all') url.searchParams.delete('tab');
      else url.searchParams.set('tab', tab);
      history.replaceState(null, '', url.pathname + url.search);
    }
  }

  tabs.addEventListener('click', function (e) {
    var tab = e.target.closest('.order-tab');
    if (!tab || !tab.dataset.tab || tab.dataset.tab === currentTab) return;
    filterTab(tab.dataset.tab);
  });

  var initTab = 'all';
  try {
    var params = new URLSearchParams(location.search);
    if (params.get('tab') && TAB_MAP[params.get('tab')]) {
      initTab = params.get('tab');
    }
  } catch (err) { /* ignore */ }

  filterTab(initTab);
})();
