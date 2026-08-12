const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    loading: true,
    title: '关于矮萝卜',
    content: '',
    stats: [],
  },

  onLoad() {
    this.load();
  },

  load() {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return Promise.all([
      request({ path: '/v1/web/pages?path=' + encodeURIComponent('/about') }).catch(() => null),
      request({ path: '/v1/web/site-config' }).catch(() => ({})),
    ])
      .then(([page, site]) =>
        waitMinLoading(startedAt).then(() => {
          const stats = (site && site.aboutStats) || [];
          this.setData({
            title: (page && page.title) || '关于矮萝卜',
            content: (page && page.content) || '',
            stats: Array.isArray(stats) ? stats : [],
            loading: false,
          });
        })
      )
      .catch(() =>
        waitMinLoading(startedAt).then(() => {
          this.setData({ loading: false });
        })
      );
  },

  goCms(e) {
    const path = e.currentTarget.dataset.path;
    if (!path) return;
    wx.navigateTo({
      url: `/pages/cms-page/cms-page?path=${encodeURIComponent(path)}`,
    });
  },

  onShareAppMessage() {
    return shareAppMessage({
      title: '关于矮萝卜 · 企业 IT 设备租赁',
      path: '/pages/about/about',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '关于矮萝卜 · 企业 IT 设备租赁' });
  },
});
