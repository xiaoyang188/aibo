(function () {
  var viewport = document.getElementById('dashboardViewport');
  var board = document.getElementById('dashboardBoard');
  var wrap = document.getElementById('dashboardBoardWrap');
  var btn = document.getElementById('btnDashboardFullscreen');
  if (!viewport || !board) return;

  function isFullscreen() {
    return document.fullscreenElement === viewport || viewport.classList.contains('is-pseudo-fullscreen');
  }

  function updateFullscreenBtn() {
    if (!btn) return;
    var fs = isFullscreen();
    btn.setAttribute('aria-pressed', fs ? 'true' : 'false');
    btn.setAttribute('aria-label', fs ? '退出全屏' : '全屏显示');
    var label = btn.querySelector('.btn-label');
    if (label) label.textContent = fs ? '退出全屏' : '全屏';
    var enter = btn.querySelector('.icon-enter');
    var exit = btn.querySelector('.icon-exit');
    if (enter) enter.hidden = fs;
    if (exit) exit.hidden = !fs;
  }

  function enterPseudoFullscreen() {
    viewport.classList.add('is-pseudo-fullscreen');
    document.body.classList.add('dashboard-fs-active');
    updateFullscreenBtn();
    fitDashboard();
  }

  function exitPseudoFullscreen() {
    viewport.classList.remove('is-pseudo-fullscreen');
    document.body.classList.remove('dashboard-fs-active');
    updateFullscreenBtn();
    fitDashboard();
  }

  function toggleFullscreen() {
    if (isFullscreen()) {
      if (document.fullscreenElement === viewport) {
        document.exitFullscreen();
      } else {
        exitPseudoFullscreen();
      }
      return;
    }
    if (viewport.requestFullscreen) {
      viewport.requestFullscreen().then(function () {
        setTimeout(function () {
          if (document.fullscreenElement !== viewport) {
            enterPseudoFullscreen();
          } else {
            updateFullscreenBtn();
            fitDashboard();
          }
        }, 60);
      }).catch(function () {
        enterPseudoFullscreen();
      });
    } else {
      enterPseudoFullscreen();
    }
  }

  function fitDashboard() {
    if (!wrap) return;
    board.style.transform = 'none';
    wrap.style.height = '';

    var header = viewport.querySelector('.dashboard-page-header');
    var headerH = header ? header.offsetHeight : 0;
    var gap = 8;
    var availW = viewport.clientWidth;
    var availH = viewport.clientHeight - headerH - gap;

    var prevHeight = board.style.height;
    board.style.height = 'auto';
    var contentH = board.scrollHeight;
    var contentW = board.scrollWidth;
    board.style.height = prevHeight;

    if (availW <= 0 || availH <= 0 || contentH <= 0 || contentW <= 0) return;

    var scale = Math.min(1, availH / contentH, availW / contentW);
    if (scale < 0.995) {
      board.style.transform = 'scale(' + scale + ')';
      board.style.transformOrigin = 'top center';
      wrap.style.height = Math.floor(contentH * scale) + 'px';
    }
  }

  if (btn) {
    btn.addEventListener('click', toggleFullscreen);
  }

  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement) {
      viewport.classList.remove('is-pseudo-fullscreen');
      document.body.classList.remove('dashboard-fs-active');
    }
    updateFullscreenBtn();
    requestAnimationFrame(fitDashboard);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && viewport.classList.contains('is-pseudo-fullscreen')) {
      exitPseudoFullscreen();
    }
  });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitDashboard, 80);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitDashboard);
  }
  window.addEventListener('load', function () {
    fitDashboard();
    setTimeout(fitDashboard, 100);
    setTimeout(fitDashboard, 400);
  });
  updateFullscreenBtn();
})();
