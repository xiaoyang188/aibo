/**
 * 矮萝卜小程序 H5 · 全局交互（二次确认 / Toast / 清单勾选）
 */
(function () {
  'use strict';

  var maskEl = null;
  var pendingAction = null;

  /* 状态栏示意 + 胶囊避让自检 */
  document.querySelectorAll('.phone-notch').forEach(function (notch) {
    if (notch.querySelector('.phone-notch-time')) return;
    notch.innerHTML =
      '<span class="phone-notch-time">9:41</span>' +
      '<span class="phone-notch-icons" aria-hidden="true">' +
        '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="0.5"/><rect x="4.5" y="5" width="3" height="6" rx="0.5"/><rect x="9" y="3" width="3" height="8" rx="0.5"/><rect x="13.5" y="0" width="3" height="11" rx="0.5"/></svg>' +
        '<svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor"><path d="M8 2.2C10.4 2.2 12.6 3.1 14.2 4.5L15.6 3C13.6 1.2 10.9 0 8 0 5.1 0 2.4 1.2 0.4 3L1.8 4.5C3.4 3.1 5.6 2.2 8 2.2ZM8 5.8C9.4 5.8 10.7 6.3 11.7 7.1L13.1 5.6C11.7 4.5 9.9 3.8 8 3.8 6.1 3.8 4.3 4.5 2.9 5.6L4.3 7.1C5.3 6.3 6.6 5.8 8 5.8ZM8 9.4C9 9.4 9.9 9.8 10.6 10.4L8 13 5.4 10.4C6.1 9.8 7 9.4 8 9.4Z"/></svg>' +
        '<svg width="25" height="12" viewBox="0 0 25 12" fill="currentColor"><rect x="0.5" y="0.5" width="21" height="11" rx="2.5" stroke="currentColor" fill="none" stroke-width="1"/><rect x="2" y="2" width="16" height="8" rx="1.5"/><path d="M23 4.5V7.5C23.8 7.1 24.5 6.3 24.5 6 24.5 5.7 23.8 4.9 23 4.5Z"/></svg>' +
      '</span>';
  });

  /* 导航标题居中自检（开发调试用） */
  function auditNavTitles() {
    document.querySelectorAll('.top-bar .top-bar-title').forEach(function (title) {
      var screen = title.closest('.phone-screen');
      if (!screen) return;
      var tr = title.getBoundingClientRect();
      var sr = screen.getBoundingClientRect();
      var diff = Math.abs((tr.left + tr.width / 2) - (sr.left + sr.width / 2));
      if (diff > 1) {
        console.warn('[矮萝卜 nav] 标题未居中:', title.textContent.trim(), '偏移', diff.toFixed(1) + 'px');
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', auditNavTitles);
  } else {
    auditNavTitles();
  }

  function toast(msg) {
    var el = document.getElementById('mp-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mp-toast';
      el.className = 'mp-toast';
      (document.querySelector('.phone-screen') || document.body).appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  function ensureConfirm() {
    if (maskEl) return;
    var host = document.querySelector('.phone-screen') || document.body;
    maskEl = document.createElement('div');
    maskEl.className = 'mp-confirm-mask';
    maskEl.innerHTML =
      '<div class="mp-confirm-sheet" role="dialog" aria-modal="true">' +
        '<div class="mp-confirm-title" id="mpConfirmTitle">请确认</div>' +
        '<p class="mp-confirm-msg" id="mpConfirmMsg"></p>' +
        '<div class="mp-confirm-actions">' +
          '<button type="button" class="btn btn-ghost mp-confirm-cancel">取消</button>' +
          '<button type="button" class="btn btn-primary mp-confirm-ok">确认</button>' +
        '</div>' +
      '</div>';
    host.appendChild(maskEl);

    maskEl.addEventListener('click', function (e) {
      if (e.target === maskEl) closeConfirm();
    });
    maskEl.querySelector('.mp-confirm-cancel').addEventListener('click', closeConfirm);
    maskEl.querySelector('.mp-confirm-ok').addEventListener('click', function () {
      var action = pendingAction;
      closeConfirm();
      if (!action) return;
      if (action.callback) action.callback();
      else if (action.href) location.href = action.href;
      else if (action.toast) toast(action.toast);
    });
  }

  function openConfirm(opts) {
    ensureConfirm();
    pendingAction = opts;
    document.getElementById('mpConfirmTitle').textContent = opts.title || '请确认';
    document.getElementById('mpConfirmMsg').textContent = opts.message || '';
    maskEl.querySelector('.mp-confirm-ok').textContent = opts.okText || '确认';
    maskEl.classList.add('show');
  }

  function closeConfirm() {
    if (maskEl) maskEl.classList.remove('show');
    pendingAction = null;
  }

  function runConfirmFromEl(el) {
    var message = el.getAttribute('data-confirm');
    if (!message) return;
    var opts = {
      title: el.getAttribute('data-confirm-title') || '请确认',
      message: message,
      okText: el.getAttribute('data-confirm-ok-text') || '确认',
      href: el.getAttribute('data-href') || '',
      toast: el.getAttribute('data-confirm-ok') || ''
    };
    var handler = el.getAttribute('data-on-confirm');
    if (handler && typeof window[handler] === 'function') {
      opts.callback = function () { window[handler](el); };
      opts.href = '';
    } else if (!opts.href && opts.toast) {
      opts.callback = function () { toast(opts.toast); };
    }
    openConfirm(opts);
  }

  document.addEventListener('click', function (e) {
    var confirmEl = e.target.closest('[data-confirm]');
    if (confirmEl) {
      e.preventDefault();
      e.stopPropagation();
      runConfirmFromEl(confirmEl);
      return;
    }

    var check = e.target.closest('.cart-check');
    if (check && !check.hasAttribute('data-static')) {
      e.preventDefault();
      check.classList.toggle('checked');
      var svg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>';
      if (check.classList.contains('checked')) {
        check.innerHTML = svg;
      } else {
        check.innerHTML = '';
      }
      if (check.closest('.select-all')) {
        var on = check.classList.contains('checked');
        document.querySelectorAll('.cart-item .cart-check').forEach(function (c) {
          c.classList.toggle('checked', on);
          c.innerHTML = on ? svg : '';
        });
      }
      return;
    }

    var del = e.target.closest('.cart-delete');
    if (del) {
      e.preventDefault();
      var item = del.closest('.cart-item');
      var name = item && item.querySelector('.cart-name');
      openConfirm({
        title: '删除设备',
        message: '确认从清单中移除「' + (name ? name.textContent : '该设备') + '」？',
        okText: '确认删除',
        callback: function () {
          if (item) item.remove();
          toast('已从清单移除');
        }
      });
    }
  });

  window.MpApp = { toast: toast, confirm: openConfirm };

  /* 登录态（localStorage 模拟） */
  var AUTH_KEY = 'mp_user';

  function getUser() {
    try {
      var raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setUser(user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  }

  function logout() {
    localStorage.removeItem(AUTH_KEY);
  }

  function isLoggedIn() {
    return !!getUser();
  }

  function maskPhone(phone) {
    if (!phone) return '';
    var s = String(phone).replace(/\D/g, '');
    if (s.length < 7) return phone;
    return s.slice(0, 3) + '****' + s.slice(-4);
  }

  MpApp.getUser = getUser;
  MpApp.setUser = setUser;
  MpApp.logout = logout;
  MpApp.isLoggedIn = isLoggedIn;
  MpApp.maskPhone = maskPhone;
})();
