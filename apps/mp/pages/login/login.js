const { completeLogin, goHomeAfterLogin } = require('../../utils/login-flow');

Page({
  data: {
    phone: '',
    loading: false,
    tip: '',
    showManual: false,
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  toggleManual() {
    this.setData({ showManual: !this.data.showManual });
  },

  goCms(e) {
    const path = (e.currentTarget.dataset.path || '').trim();
    if (!path) return;
    wx.navigateTo({
      url: `/pages/cms-page/cms-page?path=${encodeURIComponent(path)}`,
    });
  },

  async onGetPhoneNumber(e) {
    const detail = e.detail || {};
    console.log('[login] getPhoneNumber', detail.errMsg, !!detail.code);
    if (detail.errMsg && !/ok/i.test(detail.errMsg)) {
      this.setData({
        tip: detail.errMsg.includes('deny') || detail.errMsg.includes('fail')
          ? '需要授权手机号才能登录'
          : detail.errMsg,
      });
      return;
    }

    this.setData({ loading: true, tip: '正在登录…' });
    try {
      await completeLogin({
        phoneCode: detail.code,
        encryptedData: detail.encryptedData,
        iv: detail.iv,
      });
      this.setData({ tip: '登录成功' });
      setTimeout(() => goHomeAfterLogin(), 250);
    } catch (err) {
      console.error('[login]', err);
      this.setData({ tip: err.message || String(err) });
      wx.showToast({ title: err.message || '登录失败', icon: 'none', duration: 2500 });
    } finally {
      this.setData({ loading: false });
    }
  },

  async onManualLogin() {
    const phone = (this.data.phone || '').trim();
    if (!/^1\d{10}$/.test(phone)) {
      this.setData({ tip: '请输入 11 位手机号' });
      return;
    }
    this.setData({ loading: true, tip: '正在登录…' });
    try {
      await completeLogin({ phone });
      this.setData({ tip: '登录成功' });
      setTimeout(() => goHomeAfterLogin(), 250);
    } catch (err) {
      console.error('[login]', err);
      this.setData({ tip: err.message || String(err) });
      wx.showToast({ title: err.message || '登录失败', icon: 'none', duration: 2500 });
    } finally {
      this.setData({ loading: false });
    }
  },
});
