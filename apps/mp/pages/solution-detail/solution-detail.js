const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { waitMinLoading } = require('../../utils/loading');

Page({
  data: {
    loading: true,
    item: null,
  },

  onLoad(query) {
    const id = (query && query.id) || '';
    if (!id) {
      this.setData({ loading: false });
      wx.showToast({ title: '方案不存在', icon: 'none' });
      return;
    }
    this.load(id);
  },

  load(id) {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return request({ path: `/v1/web/solutions/${encodeURIComponent(id)}` })
      .then((item) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({
            item: {
              ...item,
              coverUrl: absUrl(item.coverUrl),
              content: item.content || '',
            },
            loading: false,
          });
        })
      )
      .catch((e) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({ loading: false, item: null });
          wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
        })
      );
  },

  goService() {
    wx.switchTab({ url: '/pages/service/service' });
  },
});
