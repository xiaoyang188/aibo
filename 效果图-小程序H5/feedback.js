/**
 * 意见反馈
 */
(function () {
  'use strict';

  var types = document.getElementById('feedbackTypes');
  var content = document.getElementById('feedbackContent');
  var count = document.getElementById('feedbackCount');
  var contact = document.getElementById('feedbackContact');
  var submit = document.getElementById('feedbackSubmit');
  var formView = document.getElementById('feedbackFormView');
  var successView = document.getElementById('feedbackSuccessView');
  if (!types || !content || !submit) return;

  var currentType = 'feature';

  function toast(msg) {
    if (window.MpApp && window.MpApp.toast) window.MpApp.toast(msg);
  }

  function updateCount() {
    if (count) count.textContent = String(content.value.length);
  }

  types.addEventListener('click', function (e) {
    var btn = e.target.closest('.feedback-type');
    if (!btn || !btn.dataset.type) return;
    currentType = btn.dataset.type;
    types.querySelectorAll('.feedback-type').forEach(function (t) {
      t.classList.toggle('active', t.dataset.type === currentType);
    });
  });

  content.addEventListener('input', updateCount);

  if (window.MpApp && window.MpApp.isLoggedIn && window.MpApp.isLoggedIn() && contact) {
    var user = window.MpApp.getUser();
    if (user && user.phone) {
      contact.value = window.MpApp.maskPhone ? window.MpApp.maskPhone(user.phone) : user.phone;
    }
  }

  submit.addEventListener('click', function () {
    var text = content.value.trim();
    if (!text) {
      toast('请填写反馈内容');
      content.focus();
      return;
    }
    if (text.length < 5) {
      toast('反馈内容至少 5 个字');
      content.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = '提交中…';
    setTimeout(function () {
      submit.disabled = false;
      submit.textContent = '提交反馈';
      if (formView) formView.classList.add('hidden');
      if (successView) successView.classList.remove('hidden');
    }, 700);
  });

  updateCount();
})();
