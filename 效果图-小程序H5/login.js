/**
 * 登录页：微信一键登录（模拟 getPhoneNumber 授权）
 */
(function () {
  'use strict';

  var btnWx = document.getElementById('loginWxBtn');
  var authMask = document.getElementById('wxAuthMask');
  var authAllow = document.getElementById('wxAuthAllow');
  var authCancel = document.getElementById('wxAuthCancel');

  if (!btnWx || !authMask) return;

  function toast(msg) {
    if (window.MpApp && window.MpApp.toast) window.MpApp.toast(msg);
  }

  function finishLogin() {
    if (window.MpApp && window.MpApp.setUser) {
      window.MpApp.setUser({
        nickname: '微信用户',
        phone: '13812346688',
        id: 'U20260720'
      });
    }
    toast('登录成功');
    setTimeout(function () {
      location.href = 'mine.html';
    }, 900);
  }

  function openWxAuth() {
    authMask.hidden = false;
    requestAnimationFrame(function () {
      authMask.classList.add('show');
    });
  }

  function closeWxAuth() {
    authMask.classList.remove('show');
    setTimeout(function () {
      authMask.hidden = true;
    }, 220);
  }

  btnWx.addEventListener('click', openWxAuth);
  authCancel.addEventListener('click', closeWxAuth);
  authMask.addEventListener('click', function (e) {
    if (e.target === authMask) closeWxAuth();
  });

  authAllow.addEventListener('click', function () {
    authAllow.disabled = true;
    authAllow.textContent = '登录中…';
    closeWxAuth();
    setTimeout(function () {
      authAllow.disabled = false;
      authAllow.textContent = '允许';
      finishLogin();
    }, 600);
  });
})();
