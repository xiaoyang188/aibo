const { request } = require('../../utils/api');
const { getAccessToken } = require('../../utils/auth');
const cart = require('../../utils/cart');
const { isValidMobilePhone } = require('../../utils/phone');

const { shareAppMessage, shareTimeline } = require('../../utils/share');

Page({
  data: {
    scene: 'list',
    devices: [],
    clearIds: [],
    companyName: '',
    contactName: '',
    phone: '',
    city: '',
    monthlyVolume: '',
    volumeOptions: [],
    submitting: false,
    success: false,
    leadCode: '',
  },

  onLoad() {
    if (!getAccessToken()) {
      getApp().globalData.loginRedirect = '/pages/lead-form/lead-form';
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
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
    this.loadVolumeOptions();
  },

  loadVolumeOptions() {
    request({ path: '/v1/web/monthly-volume-options' })
      .then((data) => {
        const list = (data && data.list) || [];
        this.setData({ volumeOptions: list });
      })
      .catch(() => {
        this.setData({
          volumeOptions: ['5-10包纸', '10-20包纸', '20-30包纸', '30包纸以上'],
        });
      });
  },

  onUnload() {
    if (!this.data.success && getApp().globalData) {
      // 保留草稿以便返回修改；成功后再清
    }
  },

  onCompany(e) {
    this.setData({ companyName: String(e.detail.value || '').slice(0, 128) });
  },
  onContact(e) {
    this.setData({ contactName: String(e.detail.value || '').slice(0, 64) });
  },
  onPhone(e) {
    const raw = String(e.detail.value || '');
    const phone = raw.replace(/\D/g, '').slice(0, 11);
    this.setData({ phone });
  },
  onCity(e) {
    this.setData({ city: String(e.detail.value || '').slice(0, 64) });
  },

  onVolume(e) {
    const value = e.currentTarget.dataset.value;
    if (!value) return;
    this.setData({ monthlyVolume: value });
  },

  onSubmit() {
    const companyName = (this.data.companyName || '').trim().slice(0, 128);
    const contactName = (this.data.contactName || '').trim().slice(0, 64);
    const phone = (this.data.phone || '').trim();
    const city = (this.data.city || '').trim().slice(0, 64);
    const monthlyVolume = (this.data.monthlyVolume || '').trim();

    if (!companyName) {
      wx.showToast({ title: '请填写公司名称', icon: 'none' });
      return;
    }
    if (!contactName) {
      wx.showToast({ title: '请填写联系人', icon: 'none' });
      return;
    }
    if (!isValidMobilePhone(phone)) {
      wx.showToast({ title: '请填写正确的11位手机号', icon: 'none' });
      return;
    }
    if (!city) {
      wx.showToast({ title: '请填写企业所在城市', icon: 'none' });
      return;
    }
    if (!monthlyVolume) {
      wx.showToast({ title: '请选择月打印量', icon: 'none' });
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
        this.doSubmit({ companyName, contactName, phone, city, monthlyVolume });
      },
    });
  },

  doSubmit({ companyName, contactName, phone, city, monthlyVolume }) {
    if (this.data.submitting) return;
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中', mask: true });

    request({
      path: '/v1/mp/leads',
      method: 'POST',
      auth: !!getAccessToken(),
      data: {
        scene: this.data.scene,
        companyName,
        contactName,
        phone,
        city,
        monthlyVolume,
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

  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜 · 企业 IT 设备租赁',
      path: '/pages/index/index',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 企业 IT 设备租赁' });
  },
});
