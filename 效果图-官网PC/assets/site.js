/**
 * 矮萝卜官网 · 全局交互（搜索 / 轮播 / 无产品隐藏 / Logo 墙）
 */
(function () {
  'use strict';

  var LIST_PAGE = '02-列表页.html';
  /* 官网纯展示模式：不展示设备列表与产品详情 */
  var OFFICIAL_SITE_ONLY = true;

  function hide(el) {
    if (el) el.classList.add('is-hidden');
  }

  function initOfficialSiteMode() {
    if (!OFFICIAL_SITE_ONLY) return;

    document.documentElement.classList.add('official-site-only');

    document.querySelectorAll(
      '[data-nav-products], [data-products-root], [data-product-section], [data-list-page], .header-search'
    ).forEach(hide);

    var path = (location.pathname || '').split('/').pop() || '';
    if (path === '02-列表页.html' || path === '05-产品详情.html' || path === 'list.html') {
      location.replace('01-首页.html');
    }
  }

  /* —— 无产品：隐藏分类区块；全部为空则隐藏导航与相关入口 —— */
  function initProductVisibility() {
    var sections = document.querySelectorAll('[data-product-section]');
    var root = document.querySelector('[data-products-root]');
    var listGrid = document.querySelector('[data-list-products]');
    var canJudge = sections.length > 0 || !!root || !!listGrid;
    if (!canJudge) return;

    var totalVisible = 0;

    sections.forEach(function (section) {
      var cards = section.querySelectorAll('.product-card');
      if (cards.length === 0) {
        hide(section);
      } else {
        totalVisible += cards.length;
      }
    });

    if (root && totalVisible === 0) {
      hide(root);
    }

    if (listGrid) {
      var listCards = listGrid.querySelectorAll('.product-card');
      if (listCards.length === 0) {
        var listMain = document.querySelector('[data-list-page]');
        hide(listMain || listGrid);
        totalVisible = 0;
      } else {
        totalVisible = Math.max(totalVisible, listCards.length);
      }
    }

    if (totalVisible === 0) {
      document.querySelectorAll('[data-nav-products]').forEach(hide);
    }
  }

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

  initOfficialSiteMode();
  initProductVisibility();
  initHeaderSearch();
  initListSearchFilter();

  function initPeekCarousel(root) {
    var viewport = root.querySelector('.ad-banner-viewport');
    var track = root.querySelector('.ad-banner-track');
    if (!viewport || !track) return;

    var slides = track.querySelectorAll('[data-ad-slide]');
    if (slides.length < 1) return;

    var prevBtn = root.querySelector('.ad-banner-arrow--prev');
    var nextBtn = root.querySelector('.ad-banner-arrow--next');
    var index = 0;

    function updateArrows() {
      if (prevBtn) prevBtn.classList.toggle('is-hidden', index === 0);
      if (nextBtn) nextBtn.classList.toggle('is-hidden', index >= slides.length - 1);
    }

    function goTo(i) {
      index = Math.max(0, Math.min(i, slides.length - 1));
      var offset = slides[index].offsetLeft;
      var maxOffset = Math.max(0, track.scrollWidth - viewport.clientWidth);
      if (index === slides.length - 1) offset = Math.min(offset, maxOffset);

      track.style.transform = 'translateX(-' + offset + 'px)';
      updateArrows();
    }

    function next() { goTo(index + 1); }
    function prev() { goTo(index - 1); }

    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);

    window.addEventListener('resize', function () { goTo(index); });
    goTo(0);
  }

  function initCarousel(root, slideSelector, dotSelector, delay) {
    if (!root) return;
    var slides = root.querySelectorAll(slideSelector);
    if (slides.length < 1) return;

    var dotsWrap = null;
    if (dotSelector) {
      dotsWrap = dotSelector.charAt(0) === '#'
        ? document.querySelector(dotSelector)
        : root.querySelector(dotSelector);
    }
    var dots = dotsWrap ? dotsWrap.querySelectorAll('.carousel-dot') : [];
    var prevBtn = root.querySelector('.ad-banner-arrow--prev');
    var nextBtn = root.querySelector('.ad-banner-arrow--next');
    var index = 0;
    var timer = null;
    var interval = delay || 5000;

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
    function prev() { goTo(index - 1); }

    function start() {
      stop();
      timer = setInterval(next, interval);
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

    if (prevBtn) prevBtn.addEventListener('click', function () { prev(); start(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { next(); start(); });

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);

    goTo(0);
    start();
  }

  /* —— 首页 Banner 轮播 —— */
  initCarousel(
    document.getElementById('heroCarousel'),
    '.hero-slide, .carousel-slide',
    '#carouselDots',
    5000
  );

  /* —— 横向广告位：peek 轮播（首张全显 + 次张露 1/3） —— */
  document.querySelectorAll('[data-ad-peek]').forEach(initPeekCarousel);

  /* —— 横向广告位：淡入轮播 —— */
  document.querySelectorAll('[data-ad-carousel]:not([data-ad-peek])').forEach(function (el) {
    initCarousel(el, '[data-ad-slide]', '.ad-banner-dots', 6000);
  });

  document.querySelectorAll('.trust-marquee-row').forEach(function (row) {
    row.addEventListener('touchstart', function () {
      row.classList.add('is-paused');
    }, { passive: true });
    row.addEventListener('touchend', function () {
      setTimeout(function () { row.classList.remove('is-paused'); }, 2000);
    });
  });

  if (window.SolutionScenes) {
    window.SolutionScenes.init();
  }
})();
