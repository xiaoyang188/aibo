/**
 * 设备列表：分类筛选 + 排序
 */
(function () {
  'use strict';

  var catTabs = document.getElementById('deviceCatTabs');
  var sortBar = document.getElementById('deviceSortBar');
  var list = document.getElementById('deviceList');
  var empty = document.getElementById('deviceEmpty');
  if (!catTabs || !sortBar || !list) return;

  var CAT_MAP = { all: '全部', laser: '激光', inkjet: '喷墨', aio: '一体机' };
  var currentCat = 'all';
  var currentSort = 'default';

  function allCards() {
    return Array.prototype.slice.call(list.querySelectorAll('.device-list-card'));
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

  function sortCards() {
    var cards = allCards();
    cards.sort(function (a, b) {
      var orderA = Number(a.dataset.order) || 0;
      var orderB = Number(b.dataset.order) || 0;
      var priceA = Number(a.dataset.price) || 0;
      var priceB = Number(b.dataset.price) || 0;
      if (currentSort === 'price-asc') return priceA - priceB;
      if (currentSort === 'price-desc') return priceB - priceA;
      return orderA - orderB;
    });
    cards.forEach(function (card) {
      list.appendChild(card);
    });
  }

  function applyFilter() {
    allCards().forEach(function (card) {
      var cat = card.dataset.category;
      card.hidden = currentCat !== 'all' && cat !== currentCat;
    });
    sortCards();
    updateEmpty();
    syncUrl();
  }

  function syncUrl() {
    if (!history.replaceState) return;
    var url = new URL(location.href);
    if (currentCat === 'all') url.searchParams.delete('cat');
    else url.searchParams.set('cat', currentCat);
    if (currentSort === 'default') url.searchParams.delete('sort');
    else url.searchParams.set('sort', currentSort);
    history.replaceState(null, '', url.pathname + url.search);
  }

  function setCategory(cat) {
    if (!CAT_MAP[cat]) cat = 'all';
    if (cat === currentCat) return;
    currentCat = cat;
    catTabs.querySelectorAll('.pill').forEach(function (p) {
      p.classList.toggle('active', p.dataset.cat === cat);
    });
    applyFilter();
  }

  function setSort(sort) {
    if (!sort) sort = 'default';
    if (sort === currentSort) return;
    currentSort = sort;
    sortBar.querySelectorAll('.sort-item').forEach(function (s) {
      s.classList.toggle('active', s.dataset.sort === sort);
    });
    applyFilter();
  }

  catTabs.addEventListener('click', function (e) {
    var pill = e.target.closest('.pill');
    if (!pill || !pill.dataset.cat) return;
    setCategory(pill.dataset.cat);
  });

  sortBar.addEventListener('click', function (e) {
    var item = e.target.closest('.sort-item');
    if (!item || !item.dataset.sort) return;
    setSort(item.dataset.sort);
  });

  try {
    var params = new URLSearchParams(location.search);
    if (params.get('cat') && CAT_MAP[params.get('cat')]) {
      currentCat = params.get('cat');
      catTabs.querySelectorAll('.pill').forEach(function (p) {
        p.classList.toggle('active', p.dataset.cat === currentCat);
      });
    }
    if (params.get('sort')) {
      currentSort = params.get('sort');
      sortBar.querySelectorAll('.sort-item').forEach(function (s) {
        s.classList.toggle('active', s.dataset.sort === currentSort);
      });
    }
  } catch (err) { /* ignore */ }

  applyFilter();
})();
