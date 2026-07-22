(function () {
  var sendTimer = null;
  var sendLeft = 0;
  var mode = 'password';
  var pendingAction = null;

  var form = document.getElementById('loginForm');
  var accountInput = document.getElementById('accountInput');
  var passwordField = document.getElementById('passwordField');
  var smsField = document.getElementById('smsField');
  var smsInput = document.getElementById('smsInput');
  var btnSendCode = document.getElementById('btnSendCode');
  var loginError = document.getElementById('loginError');
  var modal = document.getElementById('sliderCaptchaModal');
  var puzzleBg = document.getElementById('puzzleBg');
  var puzzlePiece = document.getElementById('puzzlePiece');
  var track = document.getElementById('sliderTrack');
  var thumb = document.getElementById('sliderThumb');
  var fill = document.getElementById('sliderFill');
  var hint = document.getElementById('sliderHint');
  var panel = modal && modal.querySelector('.slider-captcha-panel');

  if (!form || !modal || !puzzleBg || !puzzlePiece || !track || !thumb) return;

  var bgCtx = puzzleBg.getContext('2d');
  var pieceCtx = puzzlePiece.getContext('2d');
  var puzzleSize = 44;
  var targetX = 0;
  var dragging = false;
  var startX = 0;
  var thumbX = 0;
  var maxThumb = 0;
  var verified = false;

  function showError(msg) {
    if (!loginError) return;
    loginError.textContent = msg;
    loginError.hidden = !msg;
  }

  function setMode(next) {
    mode = next;
    document.querySelectorAll('.login-tab').forEach(function (tab) {
      var active = tab.getAttribute('data-mode') === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    passwordField.hidden = mode !== 'password';
    smsField.hidden = mode !== 'sms';
    showError('');
  }

  function validateForm() {
    var account = (accountInput.value || '').trim();
    if (!account) {
      showError('请输入账号');
      accountInput.focus();
      return false;
    }
    if (mode === 'password') {
      if (!document.getElementById('passwordInput').value) {
        showError('请输入密码');
        return false;
      }
    } else {
      var code = (smsInput.value || '').trim();
      if (!code) {
        showError('请输入短信验证码');
        smsInput.focus();
        return false;
      }
      if (code !== '888888') {
        showError('短信验证码错误（演示码：888888）');
        smsInput.focus();
        return false;
      }
    }
    showError('');
    return true;
  }

  function drawPuzzlePath(ctx, x, y, size) {
    var r = 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size / 2 - r, y);
    ctx.arc(x + size / 2, y - r / 2, r / 2, Math.PI, 0, true);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size, y + size / 2 - r);
    ctx.arc(x + size + r / 2, y + size / 2, r / 2, -Math.PI / 2, Math.PI / 2, false);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x, y + size);
    ctx.closePath();
  }

  function renderPuzzle() {
    var w = puzzleBg.width;
    var h = puzzleBg.height;
    targetX = Math.floor(w * 0.45 + Math.random() * (w * 0.35 - puzzleSize));
    var targetY = Math.floor(h / 2 - puzzleSize / 2);

    bgCtx.clearRect(0, 0, w, h);
    var grad = bgCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#E8F1F5');
    grad.addColorStop(0.5, '#FDF3EE');
    grad.addColorStop(1, '#E6F2EC');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, w, h);

    for (var i = 0; i < 18; i++) {
      bgCtx.fillStyle = 'rgba(201,76,26,' + (0.06 + Math.random() * 0.08) + ')';
      bgCtx.beginPath();
      bgCtx.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 16, 0, Math.PI * 2);
      bgCtx.fill();
    }

    bgCtx.save();
    drawPuzzlePath(bgCtx, targetX, targetY, puzzleSize);
    bgCtx.fillStyle = 'rgba(18,20,26,0.35)';
    bgCtx.fill();
    bgCtx.strokeStyle = 'rgba(255,255,255,0.8)';
    bgCtx.lineWidth = 2;
    bgCtx.stroke();
    bgCtx.restore();

    pieceCtx.clearRect(0, 0, puzzlePiece.width, puzzlePiece.height);
    pieceCtx.save();
    drawPuzzlePath(pieceCtx, 0, 0, puzzleSize);
    pieceCtx.clip();
    pieceCtx.drawImage(puzzleBg, targetX, targetY, puzzleSize, puzzleSize, 0, 0, puzzleSize, puzzleSize);
    pieceCtx.restore();
    pieceCtx.save();
    drawPuzzlePath(pieceCtx, 0, 0, puzzleSize);
    pieceCtx.strokeStyle = '#fff';
    pieceCtx.lineWidth = 2;
    pieceCtx.shadowColor = 'rgba(0,0,0,0.25)';
    pieceCtx.shadowBlur = 4;
    pieceCtx.stroke();
    pieceCtx.restore();

    puzzlePiece.style.top = targetY + 'px';
    resetThumb();
  }

  function resetThumb() {
    thumbX = 0;
    thumb.style.transform = 'translateX(0)';
    fill.style.width = '0';
    puzzlePiece.style.left = '0';
    thumb.classList.remove('success');
    track.classList.remove('success', 'fail');
    hint.textContent = '向右拖动滑块完成拼图';
    verified = false;
  }

  function openSlider(action) {
    pendingAction = action;
    modal.hidden = false;
    document.body.classList.add('slider-captcha-open');
    maxThumb = track.clientWidth - thumb.offsetWidth;
    renderPuzzle();
  }

  function closeSlider() {
    modal.hidden = true;
    document.body.classList.remove('slider-captcha-open');
    pendingAction = null;
    resetThumb();
  }

  function onVerifySuccess() {
    verified = true;
    thumb.classList.add('success');
    track.classList.add('success');
    hint.textContent = '验证成功';
    setTimeout(function () {
      var action = pendingAction;
      closeSlider();
      if (action) action();
    }, 450);
  }

  function onVerifyFail() {
    track.classList.add('fail');
    hint.textContent = '验证失败，请重试';
    setTimeout(function () {
      renderPuzzle();
    }, 500);
  }

  function setThumbPosition(x) {
    thumbX = Math.max(0, Math.min(x, maxThumb));
    thumb.style.transform = 'translateX(' + thumbX + 'px)';
    fill.style.width = (thumbX + thumb.offsetWidth / 2) + 'px';
    puzzlePiece.style.left = thumbX + 'px';
  }

  function onPointerDown(e) {
    if (verified) return;
    dragging = true;
    startX = e.clientX - thumbX;
    thumb.setPointerCapture(e.pointerId);
    track.classList.remove('fail');
  }

  function onPointerMove(e) {
    if (!dragging || verified) return;
    setThumbPosition(e.clientX - startX);
  }

  function onPointerUp(e) {
    if (!dragging || verified) return;
    dragging = false;
    try { thumb.releasePointerCapture(e.pointerId); } catch (err) {}

    var pieceLeft = thumbX;
    if (Math.abs(pieceLeft - targetX) <= 6) {
      setThumbPosition(targetX);
      onVerifySuccess();
    } else {
      onVerifyFail();
    }
  }

  document.querySelectorAll('.login-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      setMode(tab.getAttribute('data-mode'));
    });
  });

  btnSendCode.addEventListener('click', function () {
    var account = (accountInput.value || '').trim();
    if (!account) {
      showError('请先输入手机号或邮箱');
      accountInput.focus();
      return;
    }
    openSlider(function () {
      btnSendCode.disabled = true;
      sendLeft = 60;
      btnSendCode.textContent = '60s 后重发';
      sendTimer = setInterval(function () {
        if (sendLeft <= 0) {
          btnSendCode.disabled = false;
          btnSendCode.textContent = '获取验证码';
          clearInterval(sendTimer);
          sendTimer = null;
          return;
        }
        btnSendCode.textContent = sendLeft + 's 后重发';
        sendLeft -= 1;
      }, 1000);
      var tip = document.getElementById('smsTip');
      if (tip) {
        tip.hidden = false;
        tip.textContent = '验证码已发送至 ' + account + '（演示：输入 888888）';
      }
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validateForm()) return;
    openSlider(function () {
      location.href = 'index.html';
    });
  });

  modal.querySelector('.slider-captcha-mask').addEventListener('click', closeSlider);
  modal.querySelector('.slider-captcha-close').addEventListener('click', closeSlider);
  modal.querySelector('.slider-captcha-refresh').addEventListener('click', renderPuzzle);

  thumb.addEventListener('pointerdown', onPointerDown);
  thumb.addEventListener('pointermove', onPointerMove);
  thumb.addEventListener('pointerup', onPointerUp);
  thumb.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('resize', function () {
    if (!modal.hidden) {
      maxThumb = track.clientWidth - thumb.offsetWidth;
      renderPuzzle();
    }
  });
})();
