const { request } = require('../../utils/api');
const { absUrl } = require('../../utils/url');
const { waitMinLoading } = require('../../utils/loading');

const PAGE_SIZE = 20;

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    list: [],
    page: 1,
    loading: true,
    loadingMore: false,
    hasMore: true,
    empty: false,
  },

  onLoad() {
    this.reload();
  },

  onPullDownRefresh() {
    this.reload()
      .catch(() => {})
      .finally(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (!this.data.hasMore || this.data.loading || this.data.loadingMore) return;
    this.loadList({ append: true });
  },

  reload() {
    this.setData({ page: 1, list: [], hasMore: true, empty: false, loading: true });
    return this.loadList({ append: false });
  },

  loadList({ append }) {
    const page = append ? this.data.page + 1 : 1;
    const key = append ? 'loadingMore' : 'loading';
    const startedAt = Date.now();
    this.setData({ [key]: true });
    return request({
      path: `/v1/web/solutions?page=${page}&pageSize=${PAGE_SIZE}`,
    })
      .then((data) => {
        const raw = (data && data.list) || [];
        const mapped = raw.map((item) => ({
          ...item,
          coverUrl: absUrl(item.coverUrl),
        }));
        const list = append ? this.data.list.concat(mapped) : mapped;
        const total = Number((data && data.total) || 0);
        return waitMinLoading(startedAt, append ? 280 : undefined).then(() => {
          this.setData({
            list,
            page,
            hasMore: list.length < total,
            empty: list.length === 0,
            [key]: false,
          });
        });
      })
      .catch((e) =>
        waitMinLoading(startedAt, append ? 280 : undefined).then(() => {
          this.setData({ [key]: false });
          if (!append) this.setData({ empty: true, list: [] });
          wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
        })
      );
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/solution-detail/solution-detail?id=${id}` });
  },

  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜 · 行业解决方案',
      path: '/pages/solutions/solutions',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 行业解决方案' });
  },
});
