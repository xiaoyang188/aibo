const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    path: '',
    loading: true,
    title: '详情',
    content: '',
  },

  onLoad(query) {
    let path = (query && query.path) || '';
    try {
      path = decodeURIComponent(path);
    } catch (e) {
      /* ignore */
    }
    if (!path.startsWith('/')) path = '/' + path;
    this.setData({ path });
    this.load(path);
  },

  load(path) {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return request({ path: `/v1/web/pages?path=${encodeURIComponent(path)}` })
      .then((page) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({
            title: (page && page.title) || '详情',
            content: (page && page.content) || '',
            loading: false,
          });
        })
      )
      .catch((e) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({ loading: false, content: '' });
          wx.showToast({ title: (e && e.message) || '加载失败', icon: 'none' });
        })
      );
  },

  onShareAppMessage() {
    const pagePath = this.data.path || '';
    const title = this.data.title || '矮萝卜';
    return shareAppMessage({
      title: title + ' · 矮萝卜',
      path: pagePath
        ? '/pages/cms-page/cms-page?path=' + encodeURIComponent(pagePath)
        : '/pages/index/index',
    });
  },
  onShareTimeline() {
    const pagePath = this.data.path || '';
    const title = this.data.title || '矮萝卜';
    return shareTimeline({
      title: title + ' · 矮萝卜',
      query: pagePath ? 'path=' + encodeURIComponent(pagePath) : '',
    });
  },
});
