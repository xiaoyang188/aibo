const { request } = require('../../utils/api');
const { setTokens } = require('../../utils/auth');

Page({
  data: {
    phone: '13800138000',
    loading: false,
    tip: '',
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  async onLogin() {
    const phone = (this.data.phone || '').trim();
    if (!/^1\d{10}$/.test(phone)) {
      this.setData({ tip: '请输入 11 位手机号' });
      return;
    }

    this.setData({ loading: true, tip: 'wx.login…' });
    try {
      let code = '';
      try {
        code = await new Promise((resolve, reject) => {
          wx.login({
            success: (res) => (res.code ? resolve(res.code) : reject(new Error('无 code'))),
            fail: reject,
          });
        });
      } catch (e) {
        code = `dev-${Date.now()}`;
      }

      const step1 = await request({
        path: '/v1/mp/auth/wx-login',
        method: 'POST',
        data: { code },
      });

      if (!step1.needPhone && step1.accessToken) {
        setTokens(step1);
        this.setData({ tip: '已登录（已绑手机）' });
        setTimeout(() => wx.navigateBack(), 400);
        return;
      }

      // 兼容 tokens 嵌套
      if (!step1.needPhone && step1.tokens) {
        setTokens(step1.tokens);
        this.setData({ tip: '已登录（已绑手机）' });
        setTimeout(() => wx.navigateBack(), 400);
        return;
      }

      this.setData({ tip: '绑定手机号…' });
      const step2 = await request({
        path: '/v1/mp/auth/bind-phone',
        method: 'POST',
        data: {
          wxSessionId: step1.wxSessionId,
          phone,
        },
      });
      setTokens(step2);
      this.setData({ tip: '登录成功' });
      setTimeout(() => wx.navigateBack(), 400);
    } catch (e) {
      this.setData({ tip: e.message || String(e) });
    } finally {
      this.setData({ loading: false });
    }
  },
});
