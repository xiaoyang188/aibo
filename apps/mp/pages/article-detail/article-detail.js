const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');

function formatTime(v) {
  if (!v) return '';
  return String(v).replace('T', ' ').slice(0, 16);
}

Page({
  data: {
    loading: true,
    item: null,
  },

  onLoad(query) {
    const id = (query && query.id) || '';
    if (!id) {
      this.setData({ loading: false });
      return;
    }
    this.load(id);
  },

  load(id) {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return request({ path: `/v1/web/articles/${encodeURIComponent(id)}` })
      .then((item) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({
            item: {
              ...item,
              content: item.content || '',
              createdAtText: formatTime(item.createdAt),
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
});
