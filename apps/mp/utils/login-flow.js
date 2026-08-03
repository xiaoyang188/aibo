const { request } = require('./api');
const { setTokens } = require('./auth');

function wxLoginCode() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => (res.code ? resolve(res.code) : reject(new Error('无 code'))),
      fail: reject,
    });
  });
}

async function ensureWxSession() {
  let code = '';
  try {
    code = await wxLoginCode();
  } catch (e) {
    code = `dev-${Date.now()}`;
  }
  const step1 = await request({
    path: '/v1/mp/auth/wx-login',
    method: 'POST',
    data: { code },
  });
  if (!step1.needPhone) {
    setTokens(step1);
    return { alreadyBound: true, user: step1.user || (step1.tokens && step1.tokens.user) };
  }
  return { alreadyBound: false, wxSessionId: step1.wxSessionId };
}

/**
 * 处理 getPhoneNumber 回调或手动手机号登录
 * @returns {{ user?: object }}
 */
async function completeLogin({ phoneCode, encryptedData, iv, phone } = {}) {
  const session = await ensureWxSession();
  if (session.alreadyBound) {
    return { alreadyBound: true, user: session.user };
  }

  const body = { wxSessionId: session.wxSessionId };
  if (phoneCode) {
    body.phoneCode = phoneCode;
  } else if (encryptedData && iv) {
    body.encryptedData = encryptedData;
    body.iv = iv;
  } else if (phone) {
    body.phone = phone;
  } else {
    throw new Error('未取得手机号授权，请重试');
  }

  const step2 = await request({
    path: '/v1/mp/auth/bind-phone',
    method: 'POST',
    data: body,
  });
  setTokens(step2);
  return { alreadyBound: false, user: step2.user };
}

function goHomeAfterLogin() {
  const app = getApp();
  const redirect = app.globalData && app.globalData.loginRedirect;
  if (redirect) {
    app.globalData.loginRedirect = null;
    const path = String(redirect).split('?')[0].replace(/^\//, '');
    const tabPages = [
      'pages/index/index',
      'pages/devices/devices',
      'pages/cart/cart',
      'pages/service/service',
      'pages/mine/mine',
    ];
    if (tabPages.indexOf(path) >= 0) {
      wx.switchTab({
        url: `/${path}`,
        fail: () => wx.switchTab({ url: '/pages/mine/mine' }),
      });
      return;
    }
    wx.redirectTo({
      url: redirect.startsWith('/') ? redirect : `/${redirect}`,
      fail: () => wx.switchTab({ url: '/pages/mine/mine' }),
    });
    return;
  }
  wx.switchTab({ url: '/pages/mine/mine' });
}

module.exports = {
  ensureWxSession,
  completeLogin,
  goHomeAfterLogin,
};
