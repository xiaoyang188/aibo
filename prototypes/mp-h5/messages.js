/**
 * 消息中心：左滑删除、批量删除、批量已读
 */
(function () {
  'use strict';

  var page = document.getElementById('msgPage');
  var list = document.getElementById('msgList');
  if (!page || !list) return;

  var tabs = document.getElementById('msgTabs');
  var empty = document.getElementById('msgEmpty');
  var batchBar = document.getElementById('msgBatchBar');
  var headerActions = document.getElementById('msgHeaderActions');
  var btnReadAll = document.getElementById('msgReadAll');
  var btnEdit = document.getElementById('msgEdit');
  var btnDone = document.getElementById('msgDone');
  var btnBatchRead = document.getElementById('msgBatchRead');
  var btnBatchDelete = document.getElementById('msgBatchDelete');
  var selectAll = document.getElementById('msgSelectAll');
  var selectAllCheck = document.getElementById('msgSelectAllCheck');

  var currentTab = 'platform';
  var editMode = false;
  var openSwipe = null;
  var DELETE_W = 72;
  var CHECK_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>';

  function toast(msg) {
    if (window.MpApp && window.MpApp.toast) window.MpApp.toast(msg);
  }

  function confirm(opts) {
    if (window.MpApp && window.MpApp.confirm) window.MpApp.confirm(opts);
  }

  function allWraps() {
    return Array.prototype.slice.call(list.querySelectorAll('.msg-swipe-wrap'));
  }

  function visibleWraps() {
    return allWraps().filter(function (w) {
      return w.dataset.category === currentTab && !w.hidden;
    });
  }

  function getTitle(wrap) {
    var t = wrap.querySelector('.msg-title');
    return t ? t.textContent : '该消息';
  }

  function closeSwipe(except) {
    allWraps().forEach(function (w) {
      if (w !== except) {
        w.classList.remove('swiped');
        var inner = w.querySelector('.msg-swipe-inner');
        if (inner) inner.style.transform = '';
      }
    });
    if (!except) openSwipe = null;
  }

  function setUnread(wrap, unread) {
    var item = wrap.querySelector('.msg-item');
    if (!item) return;
    if (unread) {
      wrap.dataset.unread = '1';
      item.classList.add('unread');
    } else {
      delete wrap.dataset.unread;
      item.classList.remove('unread');
    }
    updateTabDots();
  }

  function updateTabDots() {
    ['platform', 'system', 'order'].forEach(function (cat) {
      var dot = tabs.querySelector('[data-dot="' + cat + '"]');
      if (!dot) return;
      var hasUnread = allWraps().some(function (w) {
        return w.dataset.category === cat && w.dataset.unread === '1';
      });
      dot.hidden = !hasUnread;
    });
  }

  function updateEmpty() {
    var hasVisible = visibleWraps().length > 0;
    empty.hidden = hasVisible;
    list.hidden = !hasVisible;
  }

  function filterTab(tab) {
    currentTab = tab;
    tabs.querySelectorAll('.msg-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    allWraps().forEach(function (w) {
      w.hidden = w.dataset.category !== tab;
    });
    closeSwipe();
    clearSelection();
    updateEmpty();
    updateSelectAllState();
  }

  function setEditMode(on) {
    editMode = on;
    page.classList.toggle('msg-edit-mode', on);
    document.getElementById('msgScreen').classList.toggle('msg-edit-mode', on);
    batchBar.hidden = !on;
    headerActions.hidden = on;
    btnDone.hidden = !on;
    closeSwipe();
    if (!on) clearSelection();
    updateSelectAllState();
  }

  function clearSelection() {
    allWraps().forEach(function (w) {
      var c = w.querySelector('.msg-check');
      if (c) {
        c.classList.remove('checked');
        c.innerHTML = '';
      }
    });
    if (selectAllCheck) {
      selectAllCheck.classList.remove('checked');
      selectAllCheck.innerHTML = '';
    }
  }

  function selectedWraps() {
    return visibleWraps().filter(function (w) {
      var c = w.querySelector('.msg-check');
      return c && c.classList.contains('checked');
    });
  }

  function updateSelectAllState() {
    var vis = visibleWraps();
    var sel = selectedWraps();
    if (!selectAllCheck) return;
    var allOn = vis.length > 0 && sel.length === vis.length;
    selectAllCheck.classList.toggle('checked', allOn);
    selectAllCheck.innerHTML = allOn ? CHECK_SVG : '';
  }

  function toggleCheck(check) {
    check.classList.toggle('checked');
    check.innerHTML = check.classList.contains('checked') ? CHECK_SVG : '';
    updateSelectAllState();
  }

  function markReadWraps(wraps) {
    wraps.forEach(function (w) { setUnread(w, false); });
  }

  function removeWraps(wraps) {
    wraps.forEach(function (w) { w.remove(); });
    updateEmpty();
    updateTabDots();
    updateSelectAllState();
    if (editMode && visibleWraps().length === 0) setEditMode(false);
  }

  function deleteWraps(wraps, label) {
    if (!wraps.length) {
      toast('请先选择消息');
      return;
    }
    var count = wraps.length;
    confirm({
      title: '删除消息',
      message: count === 1
        ? '确认删除「' + getTitle(wraps[0]) + '」？'
        : '确认删除选中的 ' + count + ' 条消息？',
      okText: '确认删除',
      callback: function () {
        removeWraps(wraps);
        toast('已删除 ' + count + ' 条消息');
      }
    });
  }

  /* Tab 切换 */
  tabs.addEventListener('click', function (e) {
    var tab = e.target.closest('.msg-tab');
    if (!tab) return;
    filterTab(tab.dataset.tab);
  });

  /* 顶栏操作 */
  btnEdit.addEventListener('click', function () { setEditMode(true); });
  btnDone.addEventListener('click', function () { setEditMode(false); });

  btnReadAll.addEventListener('click', function () {
    var unread = visibleWraps().filter(function (w) { return w.dataset.unread === '1'; });
    if (!unread.length) {
      toast('当前分类暂无未读消息');
      return;
    }
    confirm({
      title: '全部已读',
      message: '将当前分类下 ' + unread.length + ' 条未读消息标为已读？',
      okText: '确认',
      callback: function () {
        markReadWraps(unread);
        toast('已全部标为已读');
      }
    });
  });

  /* 批量底栏 */
  selectAll.addEventListener('click', function () {
    var vis = visibleWraps();
    var sel = selectedWraps();
    var turnOn = sel.length < vis.length;
    vis.forEach(function (w) {
      var c = w.querySelector('.msg-check');
      if (!c) return;
      c.classList.toggle('checked', turnOn);
      c.innerHTML = turnOn ? CHECK_SVG : '';
    });
    updateSelectAllState();
  });

  btnBatchRead.addEventListener('click', function () {
    var sel = selectedWraps();
    if (!sel.length) {
      toast('请先选择消息');
      return;
    }
    markReadWraps(sel);
    toast('已标记 ' + sel.length + ' 条为已读');
    clearSelection();
    updateSelectAllState();
  });

  btnBatchDelete.addEventListener('click', function () {
    deleteWraps(selectedWraps());
  });

  /* 点击：勾选 / 删除 / 导航 */
  list.addEventListener('click', function (e) {
    if (e.target.closest('.msg-swipe-delete')) {
      e.preventDefault();
      var wrap = e.target.closest('.msg-swipe-wrap');
      if (wrap) deleteWraps([wrap]);
      return;
    }

    if (editMode) {
      var check = e.target.closest('.msg-check');
      if (check) {
        e.preventDefault();
        toggleCheck(check);
        return;
      }
      var wrapEdit = e.target.closest('.msg-swipe-wrap');
      if (wrapEdit) {
        e.preventDefault();
        var c = wrapEdit.querySelector('.msg-check');
        if (c) toggleCheck(c);
      }
      return;
    }

    if (e.target.closest('a.msg-item')) closeSwipe();
  });

  /* 左滑删除 */
  var touch = { x: 0, y: 0, wrap: null, inner: null, moved: false };

  function onTouchStart(e) {
    if (editMode) return;
    var wrap = e.target.closest('.msg-swipe-wrap');
    if (!wrap || wrap.hidden) return;
    var inner = wrap.querySelector('.msg-swipe-inner');
    if (!inner) return;
    touch.wrap = wrap;
    touch.inner = inner;
    touch.moved = false;
    touch.x = e.touches[0].clientX;
    touch.y = e.touches[0].clientY;
    if (openSwipe && openSwipe !== wrap) closeSwipe();
  }

  function onTouchMove(e) {
    if (!touch.wrap || !touch.inner) return;
    var dx = e.touches[0].clientX - touch.x;
    var dy = e.touches[0].clientY - touch.y;
    if (!touch.moved && Math.abs(dy) > Math.abs(dx)) {
      touch.wrap = null;
      touch.inner = null;
      return;
    }
    if (Math.abs(dx) < 8) return;
    touch.moved = true;
    e.preventDefault();
    var offset = Math.max(-DELETE_W, Math.min(0, dx));
    touch.inner.style.transform = 'translateX(' + offset + 'px)';
    touch.inner.style.transition = 'none';
  }

  function onTouchEnd() {
    if (!touch.wrap || !touch.inner) return;
    var wrap = touch.wrap;
    var inner = touch.inner;
    inner.style.transition = '';
    var tx = 0;
    var m = inner.style.transform.match(/-?\d+/);
    if (m) tx = parseInt(m[0], 10);
    if (tx < -DELETE_W / 2) {
      inner.style.transform = 'translateX(-' + DELETE_W + 'px)';
      wrap.classList.add('swiped');
      openSwipe = wrap;
    } else {
      inner.style.transform = '';
      wrap.classList.remove('swiped');
      if (openSwipe === wrap) openSwipe = null;
    }
    touch.wrap = null;
    touch.inner = null;
  }

  list.addEventListener('touchstart', onTouchStart, { passive: true });
  list.addEventListener('touchmove', onTouchMove, { passive: false });
  list.addEventListener('touchend', onTouchEnd);
  list.addEventListener('touchcancel', onTouchEnd);

  /* 桌面预览：鼠标拖拽左滑 */
  var mouse = { active: false };
  function startDrag(clientX, clientY, wrap) {
    if (editMode || !wrap || wrap.hidden) return;
    var inner = wrap.querySelector('.msg-swipe-inner');
    if (!inner) return;
    mouse.active = true;
    touch.wrap = wrap;
    touch.inner = inner;
    touch.moved = false;
    touch.x = clientX;
    touch.y = clientY;
    if (openSwipe && openSwipe !== wrap) closeSwipe();
  }
  function moveDrag(clientX, clientY, prevent) {
    if (!mouse.active || !touch.wrap || !touch.inner) return;
    var dx = clientX - touch.x;
    var dy = clientY - touch.y;
    if (!touch.moved && Math.abs(dy) > Math.abs(dx)) {
      mouse.active = false;
      touch.wrap = null;
      touch.inner = null;
      return;
    }
    if (Math.abs(dx) < 4) return;
    touch.moved = true;
    if (prevent) prevent();
    var offset = Math.max(-DELETE_W, Math.min(0, dx));
    touch.inner.style.transform = 'translateX(' + offset + 'px)';
    touch.inner.style.transition = 'none';
  }
  function endDrag() {
    if (!mouse.active) return;
    mouse.active = false;
    onTouchEnd();
  }
  list.addEventListener('mousedown', function (e) {
    if (e.button !== 0 || editMode) return;
    startDrag(e.clientX, e.clientY, e.target.closest('.msg-swipe-wrap'));
  });
  document.addEventListener('mousemove', function (e) {
    if (!mouse.active) return;
    moveDrag(e.clientX, e.clientY, function () { e.preventDefault(); });
  });
  document.addEventListener('mouseup', endDrag);

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.msg-swipe-wrap') && !editMode) closeSwipe();
  });

  filterTab('platform');
})();
