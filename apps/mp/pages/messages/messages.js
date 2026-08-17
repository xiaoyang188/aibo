const { request } = require('../../utils/api');
const { getAccessToken } = require('../../utils/auth');
const { waitMinLoading } = require('../../utils/loading');
const { formatTime } = require('../../utils/time');

const PAGE_SIZE = 20;

const CAT_ICONS = {
  platform: '/assets/icons/msg-platform.png',
  system: '/assets/icons/msg-system.png',
  order: '/assets/icons/msg-order.png',
};

const { shareAppMessage, shareTimeline } = require('../../utils/share');
Page({
  data: {
    loggedIn: false,
    category: 'all',
    list: [],
    page: 1,
    loading: false,
    loadingMore: false,
    hasMore: true,
    empty: false,
    hasUnread: false,
    readingAll: false,
  },

  onShow() {
    this.bootstrap();
  },

  onPullDownRefresh() {
    this.reload()
      .catch(() => {})
      .finally(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (!this.data.loggedIn || !this.data.hasMore || this.data.loading || this.data.loadingMore) {
      return;
    }
    this.loadList({ append: true });
  },

  bootstrap() {
    const loggedIn = !!getAccessToken();
    if (!loggedIn) {
      this.setData({
        loggedIn: false,
        list: [],
        empty: true,
        hasMore: false,
        loading: false,
        hasUnread: false,
      });
      return;
    }
    this.setData({ loggedIn: true, loading: true, empty: false });
    this.reload();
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
    const cat = this.data.category || 'all';
    const query =
      cat === 'all'
        ? `/v1/mp/messages?page=${page}&pageSize=${PAGE_SIZE}`
        : `/v1/mp/messages?category=${encodeURIComponent(cat)}&page=${page}&pageSize=${PAGE_SIZE}`;
    return request({
      path: query,
      auth: true,
    })
      .then((data) => {
        const raw = (data && data.list) || [];
        const mapped = raw.map((item) => ({
          ...item,
          sentAtText: formatTime(item.sentAt),
          iconSrc: CAT_ICONS[item.category] || CAT_ICONS.platform,
        }));
        const list = append ? this.data.list.concat(mapped) : mapped;
        const total = Number((data && data.total) || 0);
        return waitMinLoading(startedAt, append ? 280 : undefined).then(() => {
          this.setData({
            list,
            page,
            hasMore: list.length < total,
            empty: list.length === 0,
            hasUnread: list.some((item) => item.unread),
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

  onTab(e) {
    const category = e.currentTarget.dataset.category || 'all';
    if (category === this.data.category) return;
    this.setData({ category });
    if (this.data.loggedIn) this.reload();
  },

  onTap(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: `/pages/message-detail/message-detail?id=${id}` });
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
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
            this.reload();
          })
          .catch((err) => {
            wx.showToast({ title: (err && err.message) || '删除失败', icon: 'none' });
          });
      },
    });
  },

  onReadAll() {
    if (!this.data.loggedIn || this.data.readingAll || !this.data.hasUnread) return;
    this.setData({ readingAll: true });
    request({
      path: '/v1/mp/messages/read-all',
      method: 'POST',
      auth: true,
      data: { category: this.data.category === 'all' ? 'all' : this.data.category },
    })
      .then(() => {
        wx.showToast({ title: '已全部已读', icon: 'none' });
        this.reload();
      })
      .catch((e) => {
        wx.showToast({ title: (e && e.message) || '操作失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ readingAll: false });
      });
  },

  goLogin() {
    getApp().globalData.loginRedirect = '/pages/messages/messages';
    wx.navigateTo({ url: '/pages/login/login' });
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
