const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');

function formatTime(v) {
  if (!v) return '';
  return String(v).replace('T', ' ').slice(0, 16);
}

Page({
  data: {
    list: [],
    loading: true,
    empty: false,
  },

  onLoad() {
    this.load();
  },

  onPullDownRefresh() {
    this.load().finally(() => wx.stopPullDownRefresh());
  },

  load() {
    const startedAt = Date.now();
    this.setData({ loading: true, list: [], empty: false });
    return request({ path: '/v1/web/articles?category=help&page=1&pageSize=50' })
      .then((data) => {
        const raw = (data && data.list) || [];
        const list = raw.map((item) => ({
          ...item,
          createdAtText: formatTime(item.createdAt || item.publishedAt),
        }));
        return waitMinLoading(startedAt).then(() => {
          this.setData({ list, empty: list.length === 0, loading: false });
        });
      })
      .catch((e) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({ loading: false, empty: true, list: [] });
          wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
        })
      );
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/article-detail/article-detail?id=${id}` });
  },
});
