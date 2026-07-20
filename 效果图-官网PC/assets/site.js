/**
 * 矮萝卜官网 · 全局交互（搜索 / 轮播 / Logo 墙跑马灯）
 */
(function () {
  'use strict';

  var LIST_PAGE = '02-列表页.html';

  /* —— 页头搜索 —— */
  function initHeaderSearch() {
    document.querySelectorAll('.header-search').forEach(function (wrap) {
      var input = wrap.querySelector('input');
      var btn = wrap.querySelector('button');
      if (!input || !btn) return;

      var q = new URLSearchParams(location.search).get('q');
      if (q) input.value = q;

      function runSearch() {
        var kw = (input.value || '').trim();
        if (!kw) {
          location.href = LIST_PAGE;
          return;
        }
        location.href = LIST_PAGE + '?q=' + encodeURIComponent(kw);
      }

      btn.addEventListener('click', runSearch);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          runSearch();
        }
      });
    });
  }

  /* —— 列表页：按关键词过滤 —— */
  function initListSearchFilter() {
    var grid = document.querySelector('.product-grid');
    var countEl = document.querySelector('.result-count');
    if (!grid || !countEl) return;

    var q = (new URLSearchParams(location.search).get('q') || '').trim().toLowerCase();
    if (!q) return;

    var cards = grid.querySelectorAll('.product-card');
    var visible = 0;
    cards.forEach(function (card) {
      var match = card.textContent.toLowerCase().indexOf(q) !== -1;
      card.style.display = match ? '' : 'none';
      if (match) visible += 1;
    });

    countEl.textContent = '';
    countEl.appendChild(document.createTextNode('搜索「' + q + '」共 '));
    var strong = document.createElement('strong');
    strong.textContent = String(visible);
    countEl.appendChild(strong);
    countEl.appendChild(document.createTextNode(' 件产品'));

    var existing = grid.parentElement.querySelector('.search-empty');
    if (existing) existing.remove();

    if (visible === 0) {
      var empty = document.createElement('p');
      empty.className = 'search-empty';
      empty.textContent = '未找到与「' + q + '」相关的产品，请换个关键词试试。';
      grid.parentElement.insertBefore(empty, grid.nextSibling);
    }
  }

  initHeaderSearch();
  initListSearchFilter();

  /* —— 轮播 —— */
  var carousel = document.getElementById('heroCarousel');
  if (carousel) {
    var slides = carousel.querySelectorAll('.carousel-slide');
    var dotsWrap = document.getElementById('carouselDots');
    var dots = dotsWrap ? dotsWrap.querySelectorAll('.carousel-dot') : [];
    var index = 0;
    var timer = null;
    var delay = 5000;

    function goTo(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        s.classList.toggle('active', n === index);
      });
      dots.forEach(function (d, n) {
        d.classList.toggle('active', n === index);
      });
    }

    function next() { goTo(index + 1); }

    function start() {
      stop();
      timer = setInterval(next, delay);
    }

    function stop() {
      if (timer) clearInterval(timer);
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        goTo(i);
        start();
      });
    });

    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);

    if (slides.length > 1) {
      goTo(0);
      start();
    }
  }

  /* —— Logo 墙：悬停暂停已在 CSS，触摸设备轻触暂停 —— */
  document.querySelectorAll('.trust-marquee-row').forEach(function (row) {
    row.addEventListener('touchstart', function () {
      row.classList.add('is-paused');
    }, { passive: true });
    row.addEventListener('touchend', function () {
      setTimeout(function () { row.classList.remove('is-paused'); }, 2000);
    });
  });
})();
