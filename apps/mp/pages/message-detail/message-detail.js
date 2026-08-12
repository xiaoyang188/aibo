const { request } = require('../../utils/api');
const { waitMinLoading } = require('../../utils/loading');
const { formatTime } = require('../../utils/time');

const { shareAppMessage, shareTimeline } = require('../../utils/share');

const CAT_ICONS = {
  platform: '/assets/icons/msg-platform.png',
  system: '/assets/icons/msg-system.png',
  order: '/assets/icons/msg-order.png',
};

function splitContent(text) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  if (raw.includes('\n')) {
    return raw.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  }
  return raw
    .split(/(?<=[。！？])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

Page({
  data: {
    id: '',
    loading: true,
    item: null,
    contentLines: [],
    catIcon: CAT_ICONS.platform,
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
          const category = item.category || 'platform';
          this.setData({
            item: {
              ...item,
              content: item.content || '',
              sentAtText: formatTime(item.sentAt),
              category,
            },
            contentLines: splitContent(item.content),
            catIcon: CAT_ICONS[category] || CAT_ICONS.platform,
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

  goOrder() {
    const item = this.data.item;
    if (!item || item.refType !== 'order' || !item.refId) return;
    wx.navigateTo({
      url: `/pages/order-detail/order-detail?id=${encodeURIComponent(item.refId)}`,
    });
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

  onShareAppMessage() {
    return shareAppMessage({
      title: '矮萝卜 · 企业 IT 设备租赁',
      path: '/pages/index/index',
    });
  },
  onShareTimeline() {
    return shareTimeline({ title: '矮萝卜 · 企业 IT 设备租赁' });
  },
});
