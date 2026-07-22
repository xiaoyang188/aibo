/**
 * 我的：登录态展示 / 退出登录
 */
(function () {
  'use strict';

  var guest = document.getElementById('profileGuest');
  var user = document.getElementById('profileUser');
  var logoutBtn = document.getElementById('profileLogout');
  if (!guest || !user) return;

  function toast(msg) {
    if (window.MpApp && window.MpApp.toast) window.MpApp.toast(msg);
  }

  function renderProfile() {
    var loggedIn = window.MpApp && window.MpApp.isLoggedIn && window.MpApp.isLoggedIn();
    guest.hidden = loggedIn;
    user.hidden = !loggedIn;
    if (logoutBtn) logoutBtn.hidden = !loggedIn;

    document.querySelectorAll('.profile-menu-badge').forEach(function (badge) {
      badge.hidden = !loggedIn;
    });

    if (!loggedIn) return;

    var info = window.MpApp.getUser() || {};
    var nameEl = document.getElementById('profileName');
    var phoneEl = document.getElementById('profilePhone');
    var idEl = document.getElementById('profileId');
    var initialEl = document.getElementById('profileInitial');

    if (nameEl) nameEl.textContent = info.nickname || '微信用户';
    if (phoneEl) {
      phoneEl.textContent = window.MpApp.maskPhone
        ? window.MpApp.maskPhone(info.phone)
        : (info.phone || '');
    }
    if (idEl) idEl.textContent = info.id ? 'ID: ' + info.id : '';
    if (initialEl) {
      var name = info.nickname || '微';
      initialEl.textContent = name.charAt(0);
    }
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', function () {
      if (!window.MpApp || !window.MpApp.confirm) return;
      window.MpApp.confirm({
        title: '退出登录',
        message: '确认退出当前账号？退出后需重新登录才能查看订单与提交记录。',
        okText: '确认退出',
        callback: function () {
          window.MpApp.logout();
          toast('已退出登录');
          renderProfile();
        }
      });
    });
  }

  renderProfile();
})();
