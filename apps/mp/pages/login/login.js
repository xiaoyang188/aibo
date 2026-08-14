const { completeLogin, goHomeAfterLogin } = require('../../utils/login-flow');
const { computeNavMetrics } = require('../../utils/nav');
const { shareAppMessage, shareTimeline } = require('../../utils/share');
const { isValidMobilePhone } = require('../../utils/phone');
const brand = require('../../utils/brand');

Page({
  data: {
    logoUrl: brand.logoUrl,
    brandName: brand.name,
    brandTagline: brand.tagline,
    permissionTitle: brand.login.permissionTitle,
    permissionDesc: brand.login.permissionDesc,
    trustText: brand.login.trustText,
    skipText: brand.login.skipText,
    phone: '',
    loading: false,
    tip: '',
    showManual: false,
    agreed: false,
    agreeShake: false,
    isDev: false,
    navPadTop: 48,
    heroPadTop: 96,
  },

  onLoad() {
    const nav = computeNavMetrics();
    let isDev = false;
    try {
      isDev = wx.getAccountInfoSync().miniProgram.envVersion === 'develop';
    } catch (_) {
      /* ignore */
    }
    this.setData({
      navPadTop: nav.statusBarHeight + 10,
      heroPadTop: nav.navTotalHeight + 24,
      isDev,
    });
  },

  onPhone(e) {
    const phone = String(e.detail.value || '').replace(/\D/g, '').slice(0, 11);
    this.setData({ phone });
  },

  toggleManual() {
    this.setData({ showManual: !this.data.showManual });
  },

  toggleAgree() {
    this.setData({ agreed: !this.data.agreed, tip: '' });
  },

  onSkip() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
      return;
    }
    wx.switchTab({ url: '/pages/index/index' });
  },

  onLoginTap() {
    if (this.data.agreed) return;
    this.setData({ agreeShake: true });
    wx.showToast({ title: '请先阅读并同意用户协议', icon: 'none' });
    setTimeout(() => this.setData({ agreeShake: false }), 480);
  },

  goCms(e) {
    const path = (e.currentTarget.dataset.path || '').trim();
    if (!path) return;
    wx.navigateTo({
      url: `/pages/cms-page/cms-page?path=${encodeURIComponent(path)}`,
    });
  },

  async onGetPhoneNumber(e) {
    if (!this.data.agreed) {
      this.onLoginTap();
      return;
    }
    const detail = e.detail || {};
    console.log('[login] getPhoneNumber', detail.errMsg, !!detail.code);
    if (detail.errMsg && !/ok/i.test(detail.errMsg)) {
      const denied =
        detail.errMsg.includes('deny') || detail.errMsg.includes('fail');
      this.setData({
        tip: denied ? '需要授权手机号才能登录' : detail.errMsg,
      });
      if (denied) {
        wx.showToast({ title: '需要授权手机号才能登录', icon: 'none' });
      }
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
    if (!this.data.agreed) {
      this.onLoginTap();
      return;
    }
    const phone = (this.data.phone || '').trim();
    if (!isValidMobilePhone(phone)) {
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

  onShareAppMessage() {
    return shareAppMessage({
      title: brand.shareTitle,
      path: '/pages/index/index',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: brand.shareTitle });
  },
});
