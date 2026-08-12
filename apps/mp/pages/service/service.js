const { request } = require('../../utils/api');
const { computeNavMetrics } = require('../../utils/nav');
const brand = require('../../utils/brand');
const { shareAppMessage, shareTimeline } = require('../../utils/share');

Page({
  data: {
    navPadTop: 48,
    logoUrl: brand.logoUrl,
    brandTagline: brand.tagline,
    hotline: '400-888-6688',
    hours: '工作日 9:00 – 18:00',
    qrcodeUrl: '',
    qrcodeHint: '扫码添加企业客服',
  },

  onLoad() {
    const nav = computeNavMetrics();
    this.setData({ navPadTop: nav.navTotalHeight + 12 });
  },

  onShow() {
    request({ path: '/v1/web/site-config' })
      .then((site) => {
        this.setData({
          hotline: (site && site.bizHotline) || '400-888-6688',
          hours: (site && site.serviceHours) || '工作日 9:00 – 18:00',
          qrcodeUrl: (site && site.qrcodeUrl) || '',
          qrcodeHint: (site && site.qrcodeHint) || '扫码添加企业客服',
        });
      })
      .catch(() => {});
  },

  onCall() {
    const phone = this.data.hotline || '400-888-6688';
    wx.makePhoneCall({
      phoneNumber: phone.replace(/[^\d]/g, ''),
      fail: () => {
        wx.setClipboardData({ data: phone });
        wx.showToast({ title: '热线已复制', icon: 'none' });
      },
    });
  },

  onCopy() {
    const phone = this.data.hotline || '400-888-6688';
    wx.setClipboardData({
      data: phone,
      success: () => wx.showToast({ title: '号码已复制', icon: 'none' }),
    });
  },

  goHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  },

  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },

  goFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  },

  goDevices() {
    wx.switchTab({ url: '/pages/devices/devices' });
  },

  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜客服 · 欢迎咨询租赁方案',
      path: '/pages/service/service',
    });
  },

  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜客服 · 欢迎咨询租赁方案' });
  },
});
