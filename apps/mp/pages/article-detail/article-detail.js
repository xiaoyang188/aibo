const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');

const { formatTime } = require('../../utils/time');

const { shareAppMessage, shareTimeline } = require('../../utils/share');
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

  onShareAppMessage() {
    const item = this.data.item;
    const id = (item && item.id) || '';
    return shareAppMessage({
      title: (item && item.title) || '矮萝卜 · 帮助文章',
      path: id
        ? '/pages/article-detail/article-detail?id=' + id
        : '/pages/help/help',
    });
  },
  onShareTimeline() {
    const item = this.data.item;
    const id = (item && item.id) || '';
    return shareTimeline({
      title: (item && item.title) || '矮萝卜 · 帮助文章',
      query: id ? 'id=' + id : '',
    });
  },
});
