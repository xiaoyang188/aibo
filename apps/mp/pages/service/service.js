const { request } = require('../../utils/api');

Page({
  data: {
    hotline: '400-888-6688',
    hours: '工作日 9:00 – 18:00',
  },

  onShow() {
    request({ path: '/v1/web/site-config' })
      .then((site) => {
        this.setData({
          hotline: (site && site.bizHotline) || '400-888-6688',
          hours: (site && site.serviceHours) || '工作日 9:00 – 18:00',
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

  goHelp() {
    wx.navigateTo({ url: '/pages/help/help' });
  },

  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },

  goFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  },
});
