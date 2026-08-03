const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');

function formatTime(v) {
  if (!v) return '';
  return String(v).replace('T', ' ').slice(0, 16);
}

Page({
  data: {
    id: '',
    loading: true,
    item: null,
  },

  onLoad(query) {
    const id = (query && query.id) || '';
    if (!id) {
      this.setData({ loading: false });
      return;
    }
    this.setData({ id });
    this.load(id);
  },

  load(id) {
    const startedAt = Date.now();
    this.setData({ loading: true });
    return request({
      path: `/v1/mp/messages/${encodeURIComponent(id)}`,
      auth: true,
    })
      .then((item) =>
        waitMinLoading(startedAt).then(() => {
          this.setData({
            item: {
              ...item,
              content: item.content || '',
              sentAtText: formatTime(item.sentAt),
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

  onDelete() {
    const id = this.data.id;
    wx.showModal({
      title: '删除消息',
      content: '确认删除该消息？',
      success: (res) => {
        if (!res.confirm) return;
        request({
          path: `/v1/mp/messages/${encodeURIComponent(id)}/delete`,
          method: 'POST',
          auth: true,
        })
          .then(() => {
            wx.showToast({ title: '已删除', icon: 'none' });
            setTimeout(() => wx.navigateBack({ fail: () => {} }), 400);
          })
          .catch((e) => {
            wx.showToast({ title: (e && e.message) || '删除失败', icon: 'none' });
          });
      },
    });
  },
});
