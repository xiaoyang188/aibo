const { request } = require('../../utils/api');
const { getAccessToken } = require('../../utils/auth');
const cart = require('../../utils/cart');

Page({
  data: {
    scene: 'list',
    devices: [],
    clearIds: [],
    companyName: '',
    contactName: '',
    phone: '',
    city: '深圳',
    submitting: false,
    success: false,
    leadCode: '',
  },

  onLoad() {
    const draft = (getApp().globalData && getApp().globalData.leadDraft) || null;
    if (!draft || !Array.isArray(draft.devices) || !draft.devices.length) {
      wx.showToast({ title: '请先选择设备', icon: 'none' });
      setTimeout(() => {
        wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/devices/devices' }) });
      }, 400);
      return;
    }
    this.setData({
      scene: draft.scene === 'device' ? 'device' : 'list',
      devices: draft.devices,
      clearIds: draft.clearIds || [],
    });
  },

  onUnload() {
    if (!this.data.success && getApp().globalData) {
      // 保留草稿以便返回修改；成功后再清
    }
  },

  onCompany(e) {
    this.setData({ companyName: e.detail.value });
  },
  onContact(e) {
    this.setData({ contactName: e.detail.value });
  },
  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },
  onCity(e) {
    this.setData({ city: e.detail.value });
  },

  onSubmit() {
    const companyName = (this.data.companyName || '').trim();
    const contactName = (this.data.contactName || '').trim();
    const phone = (this.data.phone || '').trim();
    const city = (this.data.city || '').trim() || '深圳';

    if (!companyName) {
      wx.showToast({ title: '请填写公司名称', icon: 'none' });
      return;
    }
    if (!contactName) {
      wx.showToast({ title: '请填写联系人', icon: 'none' });
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: '请填写正确手机号', icon: 'none' });
      return;
    }
    if (!this.data.devices.length) {
      wx.showToast({ title: '设备清单为空', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '提交租赁意向',
      content: '确认提交租机需求？提交后商务顾问将在 2 小时内联系您，不会直接生成订单。',
      confirmText: '确认提交',
      success: (res) => {
        if (!res.confirm) return;
        this.doSubmit({ companyName, contactName, phone, city });
      },
    });
  },

  doSubmit({ companyName, contactName, phone, city }) {
    if (this.data.submitting) return;
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中', mask: true });

    request({
      path: '/v1/mp/leads',
      method: 'POST',
      data: {
        scene: this.data.scene,
        companyName,
        contactName,
        phone,
        city,
        devices: this.data.devices.map((d) => ({
          id: d.id,
          name: d.name,
          qty: d.qty || 1,
          monthlyRent: d.monthlyRent,
        })),
      },
    })
      .then((data) => {
        const finish = () => {
          if (getApp().globalData) getApp().globalData.leadDraft = null;
          this.setData({
            success: true,
            leadCode: (data && data.code) || '',
            submitting: false,
          });
        };
        if (this.data.scene === 'list' && this.data.clearIds.length && getAccessToken()) {
          return cart.clearByIds(this.data.clearIds).then(finish).catch(finish);
        }
        finish();
      })
      .catch((e) => {
        this.setData({ submitting: false });
        wx.showToast({ title: (e && e.message) || '提交失败', icon: 'none' });
      })
      .finally(() => {
        wx.hideLoading();
      });
  },

  goService() {
    wx.switchTab({ url: '/pages/service/service' });
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onViewSubmissions() {
    if (getAccessToken()) {
      wx.navigateTo({ url: '/pages/submissions/submissions' });
      return;
    }
    getApp().globalData.loginRedirect = '/pages/submissions/submissions';
    wx.navigateTo({ url: '/pages/login/login' });
  },
});
