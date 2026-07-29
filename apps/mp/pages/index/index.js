const { request } = require('../../utils/api');
const { getAccessToken, clearTokens } = require('../../utils/auth');

Page({
  data: {
    healthOk: false,
    healthText: '检测中…',
    profile: null,
  },

  onShow() {
    this.checkHealth();
    this.loadProfile();
  },

  async checkHealth() {
    try {
      const data = await request({ path: '/v1/common/health' });
      const ok = data && data.status === 'ok';
      this.setData({
        healthOk: ok,
        healthText: ok
          ? `ok · mysql ${data.checks?.mysql?.status} · redis ${data.checks?.redis?.status}`
          : '异常',
      });
    } catch (e) {
      this.setData({
        healthOk: false,
        healthText: '不可达（检查 API 与合法域名）',
      });
    }
  },

  async loadProfile() {
    const token = getAccessToken();
    if (!token) {
      this.setData({ profile: null });
      return;
    }
    try {
      const profile = await request({
        path: '/v1/mp/user/profile',
        token,
      });
      this.setData({ profile });
    } catch (e) {
      clearTokens();
      this.setData({ profile: null });
    }
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },
});
